import { Component } from '@angular/core';

@Component({
  selector: 'app-logo-header',
  standalone: true,
  template: `
    <div class="logo-wrap">
      <div class="logo-icon"></div>
      <div class="logo-text">
        <span class="logo-focus">Focus</span><span class="logo-kid">Kid</span>
      </div>
    </div>
  `,
  styleUrl: './logo-header.component.css'
})
export class LogoHeaderComponent {}
