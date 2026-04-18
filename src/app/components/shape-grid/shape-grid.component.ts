import { Component, ElementRef, HostBinding, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShapeItemComponent } from '../shape-item/shape-item.component';

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon'];
export const COLORS: any = {
  rouge:  '#f04438', bleu:   '#3b82f6', jaune:  '#fbbf24',
  vert:   '#22c55e', violet: '#a855f7', orange: '#f97316', rose:   '#ec4899',
};
export const COLOR_NAMES  = Object.keys(COLORS);
export const SHAPE_LABELS: any = {
  circle: 'cercle', square: 'carré', triangle: 'triangle',
  star: 'étoile',   diamond: 'losange', pentagon: 'pentagone',
};

const STAGES = [
  { minRound: 0, count:  3, size: 120, spread: 0.70 },
  { minRound: 3, count:  5, size: 100, spread: 0.78 },
  { minRound: 6, count:  7, size:  82, spread: 0.88 },
  { minRound: 9, count: 10, size:  65, spread: 1.00 },
];

function getStage(roundIndex: number) {
  let stage = STAGES[0];
  for (const s of STAGES) { if (roundIndex >= s.minRound) stage = s; }
  return stage;
}

export interface ShapeData {
  id: number;
  shape: string;
  colorName: string;
  color: string;
  size: number;
  x: number;
  y: number;
  isTarget: boolean;
  zIndex: string;
  pointerEvents: string;
  classes: string[];
  transform: string;
}

@Component({
  selector: 'app-shape-grid',
  standalone: true,
  imports: [CommonModule, ShapeItemComponent],
  host: { 'class': 'game-area', 'id': 'gameArea' },
  template: `
    <ng-content></ng-content>
    <app-shape-item *ngFor="let s of shapes"
                    [type]="s.shape"
                    [color]="s.color"
                    [size]="s.size"
                    class="shape"
                    [ngClass]="s.classes"
                    [style.left.px]="s.x"
                    [style.top.px]="s.y"
                    [style.zIndex]="s.zIndex"
                    [style.pointerEvents]="s.pointerEvents"
                    [style.transform]="s.transform"
                    [style.transition]="s.classes.includes('target-highlight') ? 'left 0.5s ease, top 0.5s ease, transform 0.5s ease' : ''"
                    (click)="onShapeClick(s)">
    </app-shape-item>

    <div *ngFor="let c of confettis" class="confetti-piece"
         [style.left.px]="c.x" [style.top.px]="c.y"
         [style.background]="c.bg"
         [style.animationDuration]="c.dur"
         [style.animationDelay]="c.del"
         [style.borderRadius]="c.br">
    </div>
  `,
  styleUrl: './shape-grid.component.css'
})
export class ShapeGridComponent {
  shapes: ShapeData[] = [];
  confettis: any[] = [];
  private shapeIdCounter = 0;

  private onCorrectCb: ((s: ShapeData) => void) | null = null;
  private onWrongCb: ((s: ShapeData) => void) | null = null;

  constructor(private el: ElementRef) {}

  placeShapes(
    onCorrect: (s: ShapeData) => void,
    onWrong: (s: ShapeData) => void,
    roundIndex: number = 0,
    forcedTarget: any = null,
    distractorMode: string = 'random',
    shapeSize: number | null = null,
    sizeMin: number = 60,
    sizeMax: number = 130,
    targetSize: number | null = null,
    allowOcclusion: boolean = false,
    forcedCount?: number,
    occlusionChance: number = 0.6
  ): any {
    this.onCorrectCb = onCorrect;
    this.onWrongCb = onWrong;
    this.shapes = [];

    const stage = getStage(roundIndex);
    const count = forcedCount ?? stage.count;
    const spread = stage.spread;
    const zone = this._zone(spread);

    const targetShape = forcedTarget ? forcedTarget.shape : SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const targetColorName = forcedTarget ? forcedTarget.color : COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
    const targetColor = COLORS[targetColorName];

    const used: any[] = [];
    let targetPlaced = false;
    let twinPlaced = false;

    for (let i = 0; i < count; i++) {
      const forceTarget = (!targetPlaced && i === Math.floor(count / 2)) || (!targetPlaced && i === count - 1);
      let shape, colorName, color;

      if (forceTarget) {
        shape = targetShape; colorName = targetColorName; color = targetColor;
        targetPlaced = true;
      } else if (distractorMode === 'same-shape-same-color' && !twinPlaced) {
        shape = targetShape; colorName = targetColorName; color = targetColor;
        twinPlaced = true;
      } else {
        const mode = distractorMode === 'same-shape-same-color' ? 'random' : distractorMode;
        const d = this._pickDistractor(targetShape, targetColorName, mode);
        shape = d.shape; colorName = d.colorName; color = COLORS[colorName];
      }

      let size;
      if (forceTarget) {
        size = targetSize !== null ? targetSize : sizeMax;
      } else if (distractorMode === 'same-shape-same-color' && shape === targetShape && colorName === targetColorName && twinPlaced && !forceTarget) {
        size = (targetSize === sizeMax) ? sizeMin : sizeMax;
      } else {
        size = Math.random() > 0.5 ? sizeMax : sizeMin;
      }

      const pos = this._findPosition(size, zone.zoneX, zone.zoneY, zone.zoneW, zone.zoneH, used);
      used.push(pos);

      const isTarget = forceTarget;
      this.shapes.push({
        id: ++this.shapeIdCounter, shape, colorName, color, size, x: pos.x, y: pos.y, isTarget,
        zIndex: '2', pointerEvents: 'auto', classes: [], transform: ''
      });
    }

    if (allowOcclusion && Math.random() < occlusionChance) {
      const targetEl = this.shapes.find(s => s.isTarget);
      const distractors = this.shapes.filter(s => !s.isTarget);
      if (targetEl && distractors.length > 0) {
        const tx = targetEl.x; const ty = targetEl.y; const ts = targetEl.size;
        const pick = distractors[Math.floor(Math.random() * distractors.length)];
        const overlap = ts * 0.45;
        const offsets = [
          { dx: overlap, dy: 0 }, { dx: -overlap, dy: 0 }, { dx: 0, dy: overlap },
          { dx: 0, dy: -overlap }, { dx: overlap * 0.7, dy: overlap * 0.7 }
        ];
        const off = offsets[Math.floor(Math.random() * offsets.length)];
        
        pick.x = tx + off.dx; pick.y = ty + off.dy;
        pick.zIndex = '4'; targetEl.zIndex = '5';
        targetEl.pointerEvents = 'auto'; pick.pointerEvents = 'none';
        setTimeout(() => pick.pointerEvents = 'auto', 50);
      }
    }

    return { shape: targetShape, color: targetColorName };
  }

  placeShapesNoGo(
    onWrong: (s: ShapeData) => void,
    roundIndex: number = 0,
    target: any,
    distractorMode: string = 'random',
    shapeSize: number | null = null,
    sizeMin: number = 60,
    sizeMax: number = 130,
    forcedCount?: number
  ) {
    this.onCorrectCb = null;
    this.onWrongCb = onWrong;
    this.shapes = [];

    const stage = getStage(roundIndex);
    const count = forcedCount ?? stage.count;
    const spread = stage.spread;
    const zone = this._zone(spread);
    const used: any[] = [];

    for (let i = 0; i < count; i++) {
      let shape, colorName, color, tries = 0;
      do {
        const d = this._pickDistractor(target.shape, target.color, distractorMode);
        shape = d.shape; colorName = d.colorName; color = COLORS[colorName];
        tries++;
      } while (shape === target.shape && colorName === target.color && tries < 20);

      const size = shapeSize !== null ? shapeSize : (Math.random() > 0.5 ? sizeMax : sizeMin);
      const pos = this._findPosition(size, zone.zoneX, zone.zoneY, zone.zoneW, zone.zoneH, used);
      used.push(pos);

      this.shapes.push({
        id: ++this.shapeIdCounter, shape, colorName, color, size, x: pos.x, y: pos.y, isTarget: false,
        zIndex: '2', pointerEvents: 'auto', classes: [], transform: ''
      });
    }
  }

  onShapeClick(s: ShapeData) {
    if (s.isTarget) {
      this.shapes.forEach(sh => { if (sh !== s) sh.pointerEvents = 'none'; });
      if (this.onCorrectCb) this.onCorrectCb(s);
    } else {
      if (this.onWrongCb) this.onWrongCb(s);
    }
  }

  moveTarget() {
    const targetEl = this.shapes.find(s => s.isTarget);
    if (!targetEl) return;
    const size = targetEl.size;
    const zone = this._zone(0.90);
    const used = this.shapes.map(sh => ({ x: sh.x, y: sh.y }));

    const pos = this._findPosition(size, zone.zoneX, zone.zoneY, zone.zoneW, zone.zoneH, used);
    targetEl.x = pos.x; targetEl.y = pos.y;
    targetEl.zIndex = '5';
  }

  highlightTarget() {
    const targetEl = this.shapes.find(s => s.isTarget);
    if (!targetEl) return;
    const size = targetEl.size;
    const cx = (this.el.nativeElement.clientWidth - size * 1.5) / 2;
    const cy = (this.el.nativeElement.clientHeight - size * 1.5) / 2;

    targetEl.x = cx; targetEl.y = cy;
    targetEl.transform = 'scale(1.5)';
    targetEl.zIndex = '10';
    targetEl.classes.push('target-highlight');
  }

  animateCorrect(s: ShapeData) {
    s.classes.push('correct-flash');
  }

  animateWrong(s: ShapeData) {
    s.classes.push('wrong-flash');
    setTimeout(() => {
      s.classes = s.classes.filter(c => c !== 'wrong-flash');
    }, 400);
  }

  spawnConfetti(cx: number, cy: number) {
    const palette = ['#e8635a','#5a9de8','#f5c842','#6dc47a','#9b72c8','#f08a3e','#e87ea8'];
    for (let i = 0; i < 20; i++) {
      const c = {
        id: Math.random(),
        x: cx + (Math.random() - 0.5) * 80,
        y: cy,
        bg: palette[Math.floor(Math.random() * palette.length)],
        dur: (0.6 + Math.random() * 0.8) + 's',
        del: (Math.random() * 0.3) + 's',
        br: Math.random() > 0.5 ? '50%' : '2px'
      };
      this.confettis.push(c);
      setTimeout(() => { this.confettis = this.confettis.filter(cf => cf.id !== c.id); }, 2000);
    }
  }

  spawnConfettiOnShape(s: ShapeData) {
    const el = this.el.nativeElement;
    this.spawnConfetti(s.x + s.size/2, s.y + s.size/2);
  }

  spawnConfettiCenter() {
    this.spawnConfetti(this.el.nativeElement.clientWidth / 2, this.el.nativeElement.clientHeight / 2);
  }

  private _pickDistractor(targetShape: string, targetColorName: string, mode: string) {
    let shape, colorName;
    if (mode === 'same-shape-same-color') {
      shape = targetShape; colorName = targetColorName;
    } else if (mode === 'diff-shape-same-color') {
      colorName = targetColorName;
      const otherShapes = SHAPES.filter(s => s !== targetShape);
      shape = otherShapes[Math.floor(Math.random() * otherShapes.length)];
    } else if (mode === 'same-shape-diff-color') {
      shape = targetShape;
      const otherColors = COLOR_NAMES.filter(c => c !== targetColorName);
      colorName = otherColors[Math.floor(Math.random() * otherColors.length)];
    } else {
      let attempts = 0;
      do {
        shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        colorName = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
        attempts++;
      } while (shape === targetShape && colorName === targetColorName && attempts < 20);
    }
    return { shape, colorName };
  }

  private _zone(spread: number) {
    const W = this.el.nativeElement.clientWidth || 800;
    const H = this.el.nativeElement.clientHeight || 500;
    const zoneW = W * spread;
    const zoneH = H * spread;
    return { zoneX: (W - zoneW) / 2, zoneY: (H - zoneH) / 2, zoneW, zoneH };
  }

  private _findPosition(size: number, zoneX: number, zoneY: number, zoneW: number, zoneH: number, used: any[]) {
    const pad = 16;
    const W = this.el.nativeElement.clientWidth || 800;
    const H = this.el.nativeElement.clientHeight || 500;
    const left = Math.max(pad, zoneX);
    const top = Math.max(pad, zoneY);
    const right = Math.min(W - size - pad, zoneX + zoneW - size);
    const bottom = Math.min(H - size - pad, zoneY + zoneH - size);

    let x: number = 0, y: number = 0, attempts = 0;
    do {
      x = left + Math.random() * Math.max(0, right - left);
      y = top + Math.random() * Math.max(0, bottom - top);
      attempts++;
    } while (
      attempts < 60 &&
      used.some(u => Math.abs(u.x - x) < size + 20 && Math.abs(u.y - y) < size + 20)
    );
    return { x, y };
  }
}
