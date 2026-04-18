import { Component, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppHeaderComponent } from '../../components/app-header/app-header.component';
import { InfoBarComponent } from '../../components/info-bar/info-bar.component';
import { ShapeGridComponent, ShapeData, COLORS, SHAPES, SHAPE_LABELS } from '../../components/shape-grid/shape-grid.component';
import { FeedbackBoxComponent } from '../../components/feedback-box/feedback-box.component';
import { InstructionCardComponent } from '../../components/instruction-card/instruction-card.component';

const TIMER_MAX = 20;
const TOTAL_ROUNDS = 40;
const ROUNDS_PER_STAGE = 10;
const AUTO_PAUSE_EVERY = 5;
const TIMER_VISIBLE_STAGE = 2;
const WRONG_BEFORE_HINT = 1;
const NOGO_START_STAGE = 1;
const NOGO_FREQUENCY = 4;
const CONFIG = { sizeMin: 60, sizeMax: 130 };

const PAUSE_MESSAGES = [
  { icon: '🏆', title: 'Un champion mérite une pause !',         sub: "Les plus grands sportifs s'arrêtent pour mieux repartir. C'est ce que tu fais là 💪" },
  { icon: '🧠', title: 'Ton cerveau travaille dur !',            sub: "Donner du repos à ton cerveau, c'est le secret des gens intelligents. Tu es malin(e) 🌟" },
  { icon: '🚀', title: 'Les astronautes font des pauses aussi !', sub: "Même en mission, on s'arrête pour être au top. Prépare-toi pour la suite ! 🌍" },
  { icon: '⚡', title: 'Recharge tes super-pouvoirs !',          sub: "Chaque héros recharge son énergie avant de reprendre. C'est ton moment 🦸" },
  { icon: '🌟', title: 'Tu as mérité cette pause !',             sub: "5 bonnes réponses d'affilée, c'est impressionnant. Profite de ce moment 😊" },
  { icon: '🎯', title: 'Quelle concentration !',                 sub: "Tu te concentres comme un pro. Les pros savent aussi quand s'arrêter 🏅" },
  { icon: '🌈', title: 'Tu avances à grands pas !',              sub: "Chaque pause te rend plus fort(e). Tu reviens toujours encore meilleur(e) 💫" },
];

@Component({
  selector: 'app-niveau1',
  standalone: true,
  imports: [
    CommonModule,
    AppHeaderComponent,
    InfoBarComponent,
    ShapeGridComponent,
    FeedbackBoxComponent,
    InstructionCardComponent
  ],
  templateUrl: './niveau1.component.html',
  styleUrl: './niveau1.component.css'
})
export class Niveau1Component implements OnInit, OnDestroy {
  @ViewChild('shapeGrid') shapeGrid!: ShapeGridComponent;
  @ViewChild('feedbackBox') feedbackBox!: FeedbackBoxComponent;

  timerMax = TIMER_MAX;
  state = {
    score: 0, correct: 0, wrong: 0, streak: 0,
    progress: 0, totalRounds: TOTAL_ROUNDS,
    timerVal: TIMER_MAX,
    paused: false, stage: 0,
    currentTarget: null as any, consigneCorrect: 0,
    correctSinceLastPause: 0, autoPauseEvery: AUTO_PAUSE_EVERY,
    wrongThisRound: 0, isNoGo: false, roundCount: 0,
  };
  bestStreak = 0;
  pauseMessageIndex = 0;
  
  currentInstructionText = '…';
  currentInstructionColor = '#000';
  currentInstructionShape = '';
  isTimerVisible = false;
  isNoGoActive = false;
  
  isPauseVisible = false;
  currentPauseMessage = PAUSE_MESSAGES[0];
  isEndVisible = false;
  endConfettis: any[] = [];
  
  private timerInterval: any;
  private roundLocked = false;

  ngOnInit() {
    setTimeout(() => this.newRound(), 100);
  }

  ngOnDestroy() {
    clearInterval(this.timerInterval);
  }

  private computeStage() {
    return Math.min(Math.floor(this.state.correct / ROUNDS_PER_STAGE), 3);
  }

  private getConsigneRepeat() {
    return this.state.stage <= 1 ? 2 : 1;
  }

  private resolveTarget() {
    const repeat = this.getConsigneRepeat();
    if (!this.state.currentTarget || this.state.consigneCorrect >= repeat) {
      let shape, colorName, attempts = 0;
      do {
        shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        colorName = Object.keys(COLORS)[Math.floor(Math.random() * Object.keys(COLORS).length)];
        attempts++;
      } while (
        attempts < 10 && this.state.currentTarget &&
        shape === this.state.currentTarget.shape &&
        colorName === this.state.currentTarget.color
      );
      this.state.currentTarget = { shape, color: colorName };
      this.state.consigneCorrect = 0;
    }
    return this.state.currentTarget;
  }

  private isNoGoRound(distractorMode: string) {
    if (this.state.stage < NOGO_START_STAGE) return false;
    if (distractorMode === 'same-shape-same-color') return false;
    return this.state.roundCount % NOGO_FREQUENCY === 0;
  }

  private getRoundConfig(correct: number) {
    if (correct < 6) {
      return { count: 3, distractorMode: 'same-shape-diff-color', fixedSize: CONFIG.sizeMax, sameSize: true };
    } else if (correct < 12) {
      const mod = ((correct - 6) % 2);
      return { count: 4, distractorMode: mod === 0 ? 'same-shape-diff-color' : 'same-shape-same-color', fixedSize: null, sameSize: false };
    } else if (correct < 18) {
      const mod = ((correct - 12) % 3);
      return { count: 5, distractorMode: mod === 0 ? 'same-shape-diff-color' : mod === 1 ? 'same-shape-same-color' : 'diff-shape-same-color', fixedSize: null, sameSize: false };
    } else {
      return { count: 6, distractorMode: 'random', fixedSize: null, sameSize: false, allowOcclusion: correct >= 20, occlusionChance: correct >= 20 ? 0.85 : 0 };
    }
  }

  newRound() {
    if (this.state.paused) return;
    this.roundLocked = false;

    this.state.stage = this.computeStage();
    this.state.wrongThisRound = 0;
    this.state.roundCount++;

    const cfg = this.getRoundConfig(this.state.correct);
    const { distractorMode, fixedSize, sameSize, allowOcclusion } = cfg;

    this.state.isNoGo = this.isNoGoRound(distractorMode);
    this.isTimerVisible = this.state.stage >= TIMER_VISIBLE_STAGE;

    const target = this.resolveTarget();
    const targetIsLarge = Math.floor(this.state.correct / 2) % 2 === 0;
    let forcedTargetSize, forcedDistractorSize;

    if (sameSize) {
      forcedTargetSize = CONFIG.sizeMax;
      forcedDistractorSize = CONFIG.sizeMax;
    } else if (fixedSize !== null) {
      forcedTargetSize = fixedSize;
      forcedDistractorSize = fixedSize;
    } else {
      forcedTargetSize = targetIsLarge ? CONFIG.sizeMax : CONFIG.sizeMin;
      forcedDistractorSize = targetIsLarge ? CONFIG.sizeMin : CONFIG.sizeMax;
    }

    const sizeLabel = (distractorMode === 'same-shape-same-color' && !sameSize)
      ? (targetIsLarge ? 'grand(e) ' : 'petit(e) ') : '';

    this.currentInstructionText = `${sizeLabel}${SHAPE_LABELS[target.shape]} ${target.color}`;
    this.currentInstructionColor = COLORS[target.color];
    this.currentInstructionShape = target.shape;

    setTimeout(() => {
      if (this.state.isNoGo) {
        this.shapeGrid.placeShapesNoGo(
          (s) => this.onWrongNoGo(s),
          this.state.correct, target, distractorMode, forcedDistractorSize, CONFIG.sizeMin, CONFIG.sizeMax, cfg.count
        );
      } else {
        this.shapeGrid.placeShapes(
          (s) => this.onCorrect(s),
          (s) => this.onWrong(s),
          this.state.correct, target, distractorMode, forcedDistractorSize, CONFIG.sizeMin, CONFIG.sizeMax, forcedTargetSize, allowOcclusion, cfg.count, cfg.occlusionChance
        );
      }

      this.isNoGoActive = true;
      if (this.isTimerVisible) this.startTimer();
      else clearInterval(this.timerInterval);
      
      this.state = { ...this.state }; // trigger change detection for input
    });
  }

  private startTimer() {
    clearInterval(this.timerInterval);
    this.state.timerVal = TIMER_MAX;
    this.timerInterval = setInterval(() => {
      if (this.state.paused) return;
      this.state.timerVal--;
      if (this.state.timerVal <= 0) {
        clearInterval(this.timerInterval);
        this.state.wrong++; this.state.streak = 0;
        this.feedbackBox.show('go-error');
        this.isNoGoActive = false;
        setTimeout(() => this.newRound(), 1400);
      }
    }, 1000);
  }

  onCorrect(s: ShapeData) {
    if (this.state.paused || this.roundLocked) return;
    this.roundLocked = true;
    clearInterval(this.timerInterval);
    this.isNoGoActive = false;

    this.state.correct++; this.state.streak++; this.state.consigneCorrect++;
    this.state.correctSinceLastPause++;
    this.state.score += this.timerBonus();
    this.state.progress = Math.min(this.state.correct, this.state.totalRounds);
    if (this.state.streak > this.bestStreak) this.bestStreak = this.state.streak;

    this.shapeGrid.animateCorrect(s);
    this.shapeGrid.spawnConfettiOnShape(s);
    this.feedbackBox.show('go-success');

    this.checkNextStep();
  }

  onWrong(s: ShapeData) {
    if (this.state.paused) return;
    this.state.wrongThisRound++; this.state.wrong++; this.state.streak = 0;
    this.shapeGrid.animateWrong(s);
    if (this.state.wrongThisRound > WRONG_BEFORE_HINT) {
      this.feedbackBox.show('go-error');
      if (this.state.wrongThisRound >= 2) this.shapeGrid.moveTarget();
      if (this.state.wrongThisRound >= 3) this.shapeGrid.highlightTarget();
    }
  }

  onWrongNoGo(s: ShapeData) {
    if (this.state.paused) return;
    this.state.wrongThisRound++; this.state.wrong++; this.state.streak = 0;
    this.shapeGrid.animateWrong(s);
    if (this.state.wrongThisRound > WRONG_BEFORE_HINT) this.feedbackBox.show('nogo-error');
  }

  onNoGoClick() {
    if (this.state.paused || this.roundLocked) return;
    if (this.state.isNoGo) {
      this.roundLocked = true;
      clearInterval(this.timerInterval);
      this.state.correct++; this.state.streak++; this.state.consigneCorrect++;
      this.state.correctSinceLastPause++;
      this.state.score += 15 + (this.state.stage >= TIMER_VISIBLE_STAGE ? this.state.timerVal : 0);
      this.state.progress = Math.min(this.state.correct, this.state.totalRounds);
      if (this.state.streak > this.bestStreak) this.bestStreak = this.state.streak;

      this.feedbackBox.show('nogo-success');
      this.shapeGrid.spawnConfettiCenter();
      this.isNoGoActive = false;

      this.checkNextStep(2600);
    } else {
      this.state.wrong++; this.state.streak = 0;
      this.feedbackBox.show('go-error');
    }
  }

  private timerBonus() {
    return this.state.stage >= TIMER_VISIBLE_STAGE ? 10 + this.state.timerVal : 10;
  }

  private checkNextStep(delay: number = 2600) {
    if (this.state.correct >= TOTAL_ROUNDS) {
      setTimeout(() => this.showEndScreen(), 2700);
    } else if (this.state.correctSinceLastPause >= AUTO_PAUSE_EVERY) {
      setTimeout(() => this.triggerAutoPause(), 2700);
    } else {
      setTimeout(() => this.newRound(), delay);
    }
  }

  private triggerAutoPause() {
    clearInterval(this.timerInterval);
    this.state.paused = true;
    this.state.correctSinceLastPause = 0;
    this.isNoGoActive = false;

    this.currentPauseMessage = PAUSE_MESSAGES[this.pauseMessageIndex % PAUSE_MESSAGES.length];
    this.pauseMessageIndex++;
    this.isPauseVisible = true;
  }

  resumeFromPause() {
    this.state.paused = false;
    this.isPauseVisible = false;
    this.newRound();
  }

  private showEndScreen() {
    clearInterval(this.timerInterval);
    this.state.paused = true;
    this.isNoGoActive = false;

    const colors = ['#e8635a','#5a9de8','#f5c842','#6dc47a','#9b72c8','#f08a3e','#e87ea8'];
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
    clearInterval(this.timerInterval);
    this.state.paused = false;
    this.bestStreak = 0;
    this.pauseMessageIndex = 0;
    this.isPauseVisible = false;
    this.isEndVisible = false;
    this.isNoGoActive = false;

    Object.assign(this.state, {
      score: 0, correct: 0, wrong: 0, streak: 0,
      progress: 0, timerVal: TIMER_MAX, stage: 0,
      currentTarget: null, consigneCorrect: 0,
      correctSinceLastPause: 0, wrongThisRound: 0,
      isNoGo: false, roundCount: 0,
    });
    this.state = { ...this.state };
    
    this.newRound();
  }
}
