import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="app-header">
      <div class="logo" routerLink="/accueil" style="cursor: pointer;">Focus<span class="logo-dot">Kid</span> </div>
      <div class="header-center">
        <div class="level-badge">Niveau {{ level }}</div>
        <div class="score-display">⭐ Score : <span id="scoreDisplay">{{ score }}</span></div>
      </div>
      <div class="header-tagline">Bonne chance ! 🌟</div>
    </header>
  `,
  styleUrl: './app-header.component.css'
})
export class AppHeaderComponent {
  @Input() level: number | string = 1;
  @Input() score: number | string = 0;
}
