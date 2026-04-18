import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShapeItemComponent } from '../shape-item/shape-item.component';

@Component({
  selector: 'app-info-bar',
  standalone: true,
  imports: [CommonModule, ShapeItemComponent],
  template: `
    <div class="top-bar">
      <div class="instruction-box">
        <span class="instruction-icon">👁️</span>
        <div class="instruction-text">Trouve&nbsp;:</div>
        <div class="target-preview" id="targetPreview">
          <app-shape-item *ngIf="shape" [type]="shape" [color]="color" [size]="60"></app-shape-item>
        </div>
        <div class="target-label-wrap" id="targetLabelWrap">
          <span class="instruction-highlight" id="targetLabel" [style.color]="color">{{ text }}</span>
          <div *ngIf="isNoGo" id="nogoBadge" class="nogo-badge">🚫 Elle n'est peut-être pas là !</div>
        </div>
      </div>

      <div class="timer-container" id="timerContainer" [style.visibility]="timerVisible ? 'visible' : 'hidden'">
        <div class="timer-circle">
          <svg class="timer-svg" viewBox="0 0 80 80">
            <circle class="timer-bg" cx="40" cy="40" r="30"/>
            <circle class="timer-arc" id="timerArc" cx="40" cy="40" r="30"
                    [style.strokeDashoffset]="strokeDashoffset"
                    [style.stroke]="strokeColor" />
          </svg>
          <div class="timer-text" id="timerText">{{ timerValue }}</div>
        </div>
        <div class="timer-label">secondes</div>
      </div>
    </div>
  `,
  styleUrl: './info-bar.component.css'
})
export class InfoBarComponent implements OnChanges {
  @Input() text: string = '…';
  @Input() color: string = '#000';
  @Input() shape: string = '';
  @Input() isNoGo: boolean = false;
  
  @Input() timerVisible: boolean = false;
  @Input() timerValue: number = 20;
  @Input() timerMax: number = 20;

  strokeDashoffset: number = 0;
  strokeColor: string = 'var(--caramel)';

  ngOnChanges() {
    const CIRC = 2 * Math.PI * 30;
    const pct = this.timerValue / this.timerMax;
    this.strokeDashoffset = CIRC * (1 - pct);
    this.strokeColor = pct > 0.5 ? 'var(--caramel)' : pct > 0.25 ? 'var(--orange)' : '#e8635a';
  }
}
