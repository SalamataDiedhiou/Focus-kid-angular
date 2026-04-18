import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LogoHeaderComponent } from '../../components/logo-header/logo-header.component';
import { ShapesShowcaseComponent } from '../../components/shapes-showcase/shapes-showcase.component';

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [CommonModule, RouterModule, LogoHeaderComponent, ShapesShowcaseComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.css'
})
export class AccueilComponent {}
