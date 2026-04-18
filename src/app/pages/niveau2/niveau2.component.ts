import { Component, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppHeaderComponent } from '../../components/app-header/app-header.component';
import { ShapeItemComponent } from '../../components/shape-item/shape-item.component';
import { FeedbackBoxComponent } from '../../components/feedback-box/feedback-box.component';
import { InstructionCardComponent } from '../../components/instruction-card/instruction-card.component';

const SHAPES = ['circle', 'square', 'triangle'];
const COLORS: any = {
  rouge: '#e8635a', bleu: '#5a9de8', jaune: '#f5c842',
  vert: '#6dc47a', violet: '#9b72c8', orange: '#f08a3e', rose: '#e87ea8',
};
const COLOR_NAMES = Object.keys(COLORS);
const SHAPE_LABELS: any = { circle: 'cercle', square: 'carré', triangle: 'triangle' };

const STEPS_CONFIG = [
  { id: 1, icon: '🕵️', label: 'Étape 1 — Une forme manquante', seqLen: 3, gapCount: 1, memorizeMs: 8000, scoreBase: 10, mode: 'gaps' },
  { id: 2, icon: '🔎', label: 'Étape 2 — Deux formes manquantes', seqLen: 4, gapCount: 2, memorizeMs: 9000, scoreBase: 15, mode: 'gaps' },
  { id: 3, icon: '🎯', label: 'Étape 3 — Reconnais la séquence', seqLen: 4, gapCount: 0, memorizeMs: 10000, scoreBase: 20, mode: 'multi-choice' },
  { id: 4, icon: '🏗️', label: 'Étape 4 — Reconstruis la séquence', seqLen: 4, gapCount: 0, memorizeMs: 10000, scoreBase: 25, mode: 'reconstruct' },
];

const ROUNDS_PER_STEP = 3;
const AUTO_PAUSE_EVERY = 5;
const TOTAL_ROUNDS = 12;

const PAUSE_MESSAGES = [
  { icon: '🌟', title: 'Super travail !', sub: 'Tu mérites bien une pause.' },
];

@Component({
  selector: 'app-niveau2',
  standalone: true,
  imports: [CommonModule, AppHeaderComponent, ShapeItemComponent, FeedbackBoxComponent, InstructionCardComponent],
  templateUrl: './niveau2.component.html',
  styleUrl: './niveau2.component.css'
})
export class Niveau2Component implements OnInit, OnDestroy {
  @ViewChild('feedbackBox') feedbackBox!: FeedbackBoxComponent;

  stepsConfig = STEPS_CONFIG;
  shapeLabels = SHAPE_LABELS;
  colorMap = COLORS; // expose pour le template

  state: any = {
    score: 0, correct: 0, wrong: 0, streak: 0,
    correctSinceLastPause: 0, paused: false,
    step: 0, correctThisStep: 0,
    sequence: [], gapIndices: [], filledGaps: {},
    slotContents: [], selectedPieceIdx: null, pieceUsed: [],
    progress: 0, totalRounds: TOTAL_ROUNDS, autoPauseEvery: AUTO_PAUSE_EVERY
  };

  bestStreak = 0;
  pauseMessageIndex = 0;

  currentPhase: 'memorize' | 'answer' = 'memorize';
  currentStepConfig = STEPS_CONFIG[0];
  countdownPct = 100;
  countdownText = 'Mémorise...';
  
  isReadyBtnVisible = false;
  isReadyBtnEnabled = false;

  answerInstruction = '';
  gapChoices: any[] = [];
  areChoicesDisabled = false;

  multiOptions: any[] = [];
  reconstructBankOrder: number[] = [];
  reconstructResult: Record<number, string> = {};

  isPauseVisible = false;
  currentPauseMessage = PAUSE_MESSAGES[0];
  isEndVisible = false;
  endConfettis: any[] = [];

  private countdownInterval: any;
  private readyBtnEnableTimer: any;

  ngOnInit() {
    this.startRound();
  }

  ngOnDestroy() {
    clearInterval(this.countdownInterval);
    clearTimeout(this.readyBtnEnableTimer);
  }

  getDummyArray(n: number) {
    return new Array(n);
  }

  private makeSequence(len: number) {
    const seq: any[] = [];
    for (let i = 0; i < len; i++) {
      let shape, color;
      do {
        shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        color = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
      } while (i > 0 && seq[i - 1].shape === shape && seq[i - 1].color === color);
      seq.push({ shape, color });
    }
    return seq;
  }

  private makeDifferentSequence(ref: any[]) {
    for (let t = 0; t < 80; t++) {
      const s = this.makeSequence(ref.length);
      if (s.some((x, i) => x.shape !== ref[i].shape || x.color !== ref[i].color)) return s;
    }
    const s = ref.map(x => ({ shape: x.shape, color: x.color }));
    const i = Math.floor(Math.random() * (s.length - 1));
    [s[i], s[i + 1]] = [s[i + 1], s[i]];
    return s;
  }

  private shuffle(arr: any[]) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  startRound() {
    if (this.state.paused) return;

    clearInterval(this.countdownInterval);
    clearTimeout(this.readyBtnEnableTimer);

    if (this.state.correctThisStep >= ROUNDS_PER_STEP && this.state.step < 3) {
      this.state.step++;
      this.state.correctThisStep = 0;
    }

    if (this.state.correct >= TOTAL_ROUNDS) {
      this.showEndScreen();
      return;
    }

    this.currentStepConfig = STEPS_CONFIG[Math.min(this.state.step, 3)];
    const cfg = this.currentStepConfig;

    this.state.sequence = this.makeSequence(cfg.seqLen);
    this.state.gapIndices = [];
    this.state.filledGaps = {};
    this.state.slotContents = new Array(cfg.seqLen).fill(null);
    this.state.selectedPieceIdx = null;
    this.state.pieceUsed = new Array(cfg.seqLen).fill(false);
    this.reconstructResult = {};
    this.areChoicesDisabled = false;

    this.state = { ...this.state };
    this.showMemorizePhase(cfg);
  }

  showMemorizePhase(cfg: any) {
    this.currentPhase = 'memorize';
    this.isReadyBtnVisible = true;
    this.isReadyBtnEnabled = false;

    this.readyBtnEnableTimer = setTimeout(() => {
      this.isReadyBtnEnabled = true;
    }, 2000);

    let elapsed = 0;
    const total = cfg.memorizeMs;
    this.countdownPct = 100;
    this.countdownText = 'Mémorise bien !';

    this.countdownInterval = setInterval(() => {
      if (this.state.paused) return;
      elapsed += 100;
      const pct = Math.max(0, 1 - elapsed / total);
      const secLeft = Math.ceil((total - elapsed) / 1000);
      this.countdownPct = pct * 100;
      this.countdownText = secLeft > 0 ? secLeft + 's...' : "C'est parti !";

      if (elapsed >= total) {
        clearInterval(this.countdownInterval);
        clearTimeout(this.readyBtnEnableTimer);
        this.isReadyBtnVisible = false;
        this.showAnswerPhase(cfg);
      }
    }, 100);
  }

  onReadyClick() {
    if (!this.isReadyBtnEnabled) return;
    clearInterval(this.countdownInterval);
    clearTimeout(this.readyBtnEnableTimer);
    this.isReadyBtnVisible = false;
    this.showAnswerPhase(this.currentStepConfig);
  }

  showAnswerPhase(cfg: any) {
    if (this.state.paused) return;
    this.currentPhase = 'answer';

    if (cfg.mode === 'gaps') this.buildGapsMode(cfg);
    else if (cfg.mode === 'multi-choice') this.buildMultiChoiceMode(cfg);
    else if (cfg.mode === 'reconstruct') this.buildReconstructMode(cfg);
  }

  buildGapsMode(cfg: any) {
    this.answerInstruction = cfg.gapCount === 1 ? 'Quelle forme manque ?' : 'Quelles formes manquent ?';
    const allIndices = Array.from({ length: cfg.seqLen }, (_, i) => i);
    this.state.gapIndices = this.shuffle(allIndices).slice(0, cfg.gapCount).sort((a: number, b: number) => a - b);
    this.state.filledGaps = {};

    const correctItems = this.state.gapIndices.map((i: number) => this.state.sequence[i]);
    this.gapChoices = this.buildChoicePool(correctItems).map((c: any) => ({
      ...c,
      label: SHAPE_LABELS[c.shape] + ' ' + c.color,
      correctClicked: false,
      wrongClicked: false,
      disabled: false
    }));
  }

  buildChoicePool(correctItems: any[]) {
    const key = (x: any) => x.shape + '|' + x.color;
    const pool: any[] = [];
    const seen: any = {};

    correctItems.forEach(c => {
      const k = key(c);
      if (!seen[k]) { pool.push({ shape: c.shape, color: c.color }); seen[k] = true; }
    });

    let tries = 0;
    while (pool.length < Math.min(correctItems.length + 3, 6) && tries < 200) {
      const c = { shape: SHAPES[Math.floor(Math.random() * SHAPES.length)], color: COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)] };
      const k = key(c);
      if (!seen[k]) { pool.push(c); seen[k] = true; }
      tries++;
    }
    return this.shuffle(pool);
  }

  onGapChoiceClick(choice: any) {
    if (this.state.paused || choice.disabled || this.areChoicesDisabled) return;

    const key = (x: any) => x.shape + '|' + x.color;
    const itemKey = key(choice);

    let matchIdx = -1;
    for (let g = 0; g < this.state.gapIndices.length; g++) {
      const gi = this.state.gapIndices[g];
      if (!(gi in this.state.filledGaps) && key(this.state.sequence[gi]) === itemKey) {
        matchIdx = gi;
        break;
      }
    }

    if (matchIdx !== -1) {
      this.state.filledGaps[matchIdx] = true;
      choice.correctClicked = true;
      choice.disabled = true;

      const remaining = this.state.gapIndices.filter((gi: number) => !(gi in this.state.filledGaps));
      if (remaining.length === 0) {
        this.areChoicesDisabled = true;
        this.onRoundSuccess(this.currentStepConfig);
      } else {
        this.feedbackBox.show('partial');
      }
    } else {
      choice.wrongClicked = true;
      setTimeout(() => choice.wrongClicked = false, 500);
      this.onRoundFail(this.currentStepConfig);
    }
  }

  buildMultiChoiceMode(cfg: any) {
    this.answerInstruction = 'Quelle est la bonne séquence ?';
    const ref = this.state.sequence;
    const options = this.shuffle([
      { seq: ref, correct: true },
      { seq: this.makeDifferentSequence(ref), correct: false },
      { seq: this.makeDifferentSequence(ref), correct: false },
      { seq: this.makeDifferentSequence(ref), correct: false },
    ]);

    this.multiOptions = options.map((opt: any) => ({
      ...opt,
      showCorrect: false,
      showWrong: false
    }));
  }

  onMultiOptionClick(opt: any) {
    if (this.state.paused || this.areChoicesDisabled) return;
    this.areChoicesDisabled = true;

    if (opt.correct) {
      opt.showCorrect = true;
      this.onRoundSuccess(this.currentStepConfig);
    } else {
      opt.showWrong = true;
      this.multiOptions.forEach(o => { if (o.correct) o.showCorrect = true; });
      this.onRoundFail(this.currentStepConfig);
    }
  }

  buildReconstructMode(cfg: any) {
    this.answerInstruction = 'Replace les formes dans le bon ordre !';
    const seqLen = cfg.seqLen;
    this.state.slotContents = new Array(seqLen).fill(null);
    this.state.selectedPieceIdx = null;
    this.state.pieceUsed = new Array(seqLen).fill(false);
    this.reconstructBankOrder = this.shuffle(Array.from({ length: seqLen }, (_, i) => i));
  }

  onBankPieceClick(seqIdx: number) {
    if (this.state.paused || this.state.pieceUsed[seqIdx] || this.areChoicesDisabled) return;

    if (this.state.selectedPieceIdx === seqIdx) {
      this.state.selectedPieceIdx = null;
    } else {
      this.state.selectedPieceIdx = seqIdx;
    }
  }

  onSlotClick(slotIdx: number) {
    if (this.state.paused || this.areChoicesDisabled) return;

    if (this.state.selectedPieceIdx !== null) {
      const seqIdx = this.state.selectedPieceIdx;

      if (this.state.slotContents[slotIdx] !== null) {
        const oldIdx = this.state.slotContents[slotIdx];
        this.state.pieceUsed[oldIdx] = false;
      }

      this.state.slotContents[slotIdx] = seqIdx;
      this.state.pieceUsed[seqIdx] = true;
      this.state.selectedPieceIdx = null;
    } else if (this.state.slotContents[slotIdx] !== null) {
      const freedIdx = this.state.slotContents[slotIdx];
      this.state.pieceUsed[freedIdx] = false;
      this.state.slotContents[slotIdx] = null;
    }
  }

  get canValidateReconstruct() {
    return this.state.slotContents.every((c: any) => c !== null);
  }

  onValidateReconstruct() {
    if (this.state.paused || this.areChoicesDisabled) return;
    this.areChoicesDisabled = true;

    let allCorrect = true;
    this.state.slotContents.forEach((seqIdx: number, slotIdx: number) => {
      if (seqIdx === slotIdx) {
        this.reconstructResult[slotIdx] = 'correct';
      } else {
        this.reconstructResult[slotIdx] = 'wrong';
        allCorrect = false;
      }
    });

    if (allCorrect) {
      this.onRoundSuccess(this.currentStepConfig);
    } else {
      this.onRoundFail(this.currentStepConfig);
    }
  }

  onRoundSuccess(cfg: any) {
    this.state.correct++;
    this.state.streak++;
    this.state.correctThisStep++;
    this.state.correctSinceLastPause++;
    this.state.score += cfg.scoreBase + (this.state.streak > 1 ? this.state.streak * 2 : 0);
    this.state.progress = Math.min(this.state.correct, this.state.totalRounds);

    if (this.state.streak > this.bestStreak) this.bestStreak = this.state.streak;

    this.feedbackBox.show('success');
    this.state = { ...this.state };

    if (this.state.correct >= TOTAL_ROUNDS) {
      setTimeout(() => this.showEndScreen(), 2800);
    } else if (this.state.correctSinceLastPause >= AUTO_PAUSE_EVERY) {
      setTimeout(() => this.triggerAutoPause(), 2800);
    } else {
      setTimeout(() => this.startRound(), 2600);
    }
  }

  onRoundFail(cfg: any) {
    this.state.wrong++;
    this.state.streak = 0;
    this.feedbackBox.show('error');
    this.state = { ...this.state };
    setTimeout(() => this.startRound(), 2600);
  }

  triggerAutoPause() {
    this.state.paused = true;
    this.state.correctSinceLastPause = 0;
    this.isPauseVisible = true;
  }

  resumeFromPause() {
    this.state.paused = false;
    this.isPauseVisible = false;
    this.startRound();
  }

  showEndScreen() {
    this.state.paused = true;
    const colors = ['#e8635a', '#5a9de8', '#f5c842', '#6dc47a', '#9b72c8', '#f08a3e', '#e87ea8'];
    this.endConfettis = [];
    for (let i = 0; i < 30; i++) {
      this.endConfettis.push({
        left: Math.random() * 100,
        bg: colors[i % colors.length],
        dur: (0.8 + Math.random() * 1.2) + 's',
        del: (Math.random() * 0.8) + 's',
        br: Math.random() > 0.5 ? '50%' : '2px'
      });
    }
    this.isEndVisible = true;
  }

  resetGame() {
    this.state.paused = false;
    this.bestStreak = 0;
    this.pauseMessageIndex = 0;
    this.isPauseVisible = false;
    this.isEndVisible = false;
    
    Object.assign(this.state, {
      score: 0, correct: 0, wrong: 0, streak: 0,
      correctSinceLastPause: 0, step: 0, correctThisStep: 0,
      progress: 0
    });
    this.state = { ...this.state };

    this.startRound();
  }
}
