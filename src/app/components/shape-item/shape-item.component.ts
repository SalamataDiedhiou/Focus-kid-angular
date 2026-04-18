import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-shape-item',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 100 100">
      <ng-container [ngSwitch]="type">
        <circle *ngSwitchCase="'circle'" cx="50" cy="50" r="44" [attr.fill]="color" />
        <rect *ngSwitchCase="'square'" x="8" y="8" width="84" height="84" rx="14" [attr.fill]="color" />
        <polygon *ngSwitchCase="'triangle'" points="50,6 94,92 6,92" [attr.fill]="color" />
        <polygon *ngSwitchCase="'star'" [attr.points]="starPoints" [attr.fill]="color" />
        <polygon *ngSwitchCase="'diamond'" points="50,4 96,50 50,96 4,50" [attr.fill]="color" />
        <polygon *ngSwitchCase="'pentagon'" [attr.points]="pentagonPoints" [attr.fill]="color" />
        <!-- Default to circle -->
        <circle *ngSwitchDefault cx="50" cy="50" r="44" [attr.fill]="color" />
      </ng-container>
    </svg>
  `,
  styleUrl: './shape-item.component.css'
})
export class ShapeItemComponent implements OnChanges {
  @Input() type: string = 'circle';
  @Input() color: string = '#e8635a';
  @Input() size: number = 100;

  starPoints: string = '';
  pentagonPoints: string = '';

  ngOnChanges() {
    this.starPoints = this._starPoints(50, 50, 44, 18, 5);
    this.pentagonPoints = this._polygonPoints(50, 52, 44, 5, -90);
  }

  private _starPoints(cx: number, cy: number, outerR: number, innerR: number, points: number): string {
    const pts = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
    }
    return pts.join(' ');
  }

  private _polygonPoints(cx: number, cy: number, r: number, sides: number, offsetDeg: number): string {
    const pts = [];
    const offset = (offsetDeg * Math.PI) / 180;
    for (let i = 0; i < sides; i++) {
      const angle = (2 * Math.PI * i) / sides + offset;
      pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
    }
    return pts.join(' ');
  }
}
