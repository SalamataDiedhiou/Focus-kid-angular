import { Component } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './configuration.component.html',
  styleUrl: './configuration.component.css'
})
export class ConfigurationComponent {
  config: any = {
    niveau: 'niveau1',
    mode: 'libre',
    tempsReponse: 5,
    dureePartie: 5,
    tailleElements: 4,
    nbParties: 3,
    nbElements: 5,
    nbTriangles: 1,
    nbCercles: 1,
    nbRectangles: 2,
    vitesse: 'moyenne',
    audioConsigne: true,
    texteVisible: true,
    sonSucces: true,
    sonErreur: false,
    volumeGeneral: 70,
    grandePolice: true,
    fortContraste: false,
    animationsReduites: false
  };

  toastMsg = '';
  isSaved = false;

  constructor(private router: Router, private location: Location) {
    const saved = localStorage.getItem('focuskid-config');
    if (saved) {
      try {
        this.config = { ...this.config, ...JSON.parse(saved) };
      } catch (e) {}
    }
  }

  get totalFormes() {
    return Number(this.config.nbTriangles) + Number(this.config.nbCercles) + Number(this.config.nbRectangles);
  }

  get isRepartitionValid() {
    return this.totalFormes <= Number(this.config.nbElements);
  }

  getPct(val: number, min: number, max: number) {
    return ((val - min) / (max - min)) * 100;
  }

  get summaryNiveau() {
    const labels: any = { 'niveau1': 'Niveau 1', 'niveau2': 'Niveau 2', 'niveau3': 'Niveau 3' };
    return labels[this.config.niveau] || this.config.niveau;
  }

  get summaryMode() {
    const labels: any = { 'libre': 'Mode libre', 'progressif': 'Mode progressif' };
    return labels[this.config.mode] || this.config.mode;
  }

  get summaryVitesse() {
    return this.config.vitesse.charAt(0).toUpperCase() + this.config.vitesse.slice(1);
  }

  save() {
    localStorage.setItem('focuskid-config', JSON.stringify(this.config));
    this.showToast('✅ Configuration enregistrée !');
    this.isSaved = true;
    setTimeout(() => this.isSaved = false, 2000);
  }

  launch() {
    if (!this.isRepartitionValid) {
      this.showToast('⚠️ Total des formes dépasse les éléments simultanés !');
      return;
    }
    this.save();
    this.showToast('🎮 Lancement de la séance…');
    setTimeout(() => {
      if (this.config.niveau === 'niveau2') {
        this.router.navigate(['/niveau2']);
      } else {
        this.router.navigate(['/niveau1']);
      }
    }, 800);
  }

  showToast(msg: string) {
    this.toastMsg = msg;
    setTimeout(() => this.toastMsg = '', 2200);
  }

  goBack() {
    this.location.back();
  }
}
