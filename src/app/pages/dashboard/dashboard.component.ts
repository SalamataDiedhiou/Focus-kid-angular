import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

const PROFILE_STYLES: any = {
  "Inattention":   { bg:"#ecfeff", border:"#a5f3fc", text:"#0891b2",  avatarBg:"#cffafe", avatarText:"#0e7490" },
  "Hyperactivité": { bg:"#fff7ed", border:"#fed7aa", text:"#ea580c",  avatarBg:"#ffedd5", avatarText:"#c2410c" },
  "Mixte":         { bg:"#f5f3ff", border:"#ddd6fe", text:"#7c3aed",  avatarBg:"#ede9fe", avatarText:"#6d28d9" },
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  patients = [
    { prenom:"Adam",    nom:"Moreau",   age:8,  classe:"CE2", profil:"Inattention",   objectif:"Améliorer l'attention visuelle et réduire les erreurs impulsives.", seances:14, score:78, erreurs:6,  derniereSeance:"05/03/2026" },
    { prenom:"Léa",     nom:"Bernard",  age:10, classe:"CM1", profil:"Hyperactivité", objectif:"Travailler le contrôle des impulsions et la régulation motrice.",   seances:9,  score:65, erreurs:11, derniereSeance:"04/03/2026" },
    { prenom:"Thomas",  nom:"Petit",    age:7,  classe:"CE1", profil:"Mixte",         objectif:"Développer la concentration soutenue sur des exercices courts.",    seances:21, score:83, erreurs:4,  derniereSeance:"03/03/2026" },
    { prenom:"Camille", nom:"Durand",   age:11, classe:"CM2", profil:"Inattention",   objectif:"Réduire les omissions et améliorer la vitesse de traitement.",      seances:6,  score:55, erreurs:15, derniereSeance:"28/02/2026" },
    { prenom:"Nathan",  nom:"Lambert",  age:9,  classe:"CM1", profil:"Mixte",         objectif:"Améliorer la mémoire de travail et réduire l'impulsivité.",         seances:17, score:71, erreurs:8,  derniereSeance:"01/03/2026" },
    { prenom:"Inès",    nom:"Moreau",   age:8,  classe:"CE2", profil:"Hyperactivité", objectif:"Stabiliser l'attention sur des séquences de jeu longues.",          seances:3,  score:49, erreurs:19, derniereSeance:"06/03/2026" },
  ];

  currentFilter = "all";
  searchQuery = "";
  selectedIndex = -1;

  isProfileOpen = false;
  isFormOpen = false;
  isDeleteOpen = false;
  
  toastMsg = "";

  formData: any = { prenom: '', nom: '', age: '', classe: '', profil: 'Inattention', objectif: '' };

  constructor(private router: Router) {}

  ngOnInit() {}

  get filteredPatients() {
    const q = this.searchQuery.toLowerCase().trim();
    return this.patients.map((p, i) => ({ ...p, _idx: i })).filter(p => {
      const matchF = this.currentFilter === "all" || p.profil === this.currentFilter;
      const matchS = (p.prenom + " " + p.nom).toLowerCase().includes(q);
      return matchF && matchS;
    });
  }

  get selectedPatient() {
    return this.selectedIndex >= 0 ? this.patients[this.selectedIndex] : null;
  }

  get selectedPatientStyles() {
    return this.selectedPatient ? PROFILE_STYLES[this.selectedPatient.profil] || PROFILE_STYLES["Inattention"] : null;
  }

  initials(p: any) { return (p.prenom[0] + p.nom[0]).toUpperCase(); }
  scoreColor(s: number) { return s >= 75 ? "#16a34a" : s >= 55 ? "#d97706" : "#dc2626"; }
  getStyles(profil: string) { return PROFILE_STYLES[profil] || PROFILE_STYLES["Inattention"]; }

  openProfile(idx: number) {
    this.selectedIndex = idx;
    this.isProfileOpen = true;
  }

  closeProfile() { this.isProfileOpen = false; }

  showToast(msg: string) {
    this.toastMsg = msg;
    setTimeout(() => this.toastMsg = '', 2400);
  }

  openAddForm() {
    this.selectedIndex = -1;
    this.formData = { prenom: '', nom: '', age: '', classe: '', profil: 'Inattention', objectif: '' };
    this.isFormOpen = true;
  }

  openEditForm() {
    this.isProfileOpen = false;
    const p = this.selectedPatient;
    if (p) {
      this.formData = { ...p };
      this.isFormOpen = true;
    }
  }

  saveForm() {
    if (!this.formData.prenom || !this.formData.nom || !this.formData.age || !this.formData.classe) {
      this.showToast("⚠️ Merci de remplir tous les champs obligatoires");
      return;
    }

    if (this.selectedIndex >= 0) {
      this.patients[this.selectedIndex] = { ...this.patients[this.selectedIndex], ...this.formData };
      this.showToast(`✅ ${this.formData.prenom} ${this.formData.nom} mis à jour`);
    } else {
      this.patients.push({
        ...this.formData,
        seances: 0, score: 0, erreurs: 0, derniereSeance: "—"
      });
      this.showToast(`✅ ${this.formData.prenom} ${this.formData.nom} ajouté(e)`);
    }

    this.isFormOpen = false;
  }

  confirmDelete() {
    this.isProfileOpen = false;
    this.isDeleteOpen = true;
  }

  doDelete() {
    if (this.selectedIndex >= 0) {
      const p = this.selectedPatient;
      this.patients.splice(this.selectedIndex, 1);
      this.showToast(`🗑️ ${p?.prenom} ${p?.nom} supprimé(e)`);
      this.selectedIndex = -1;
    }
    this.isDeleteOpen = false;
  }

  goToConfig() {
    if (this.selectedPatient) {
      localStorage.setItem("fk_patient", JSON.stringify(this.selectedPatient));
      this.router.navigate(['/configuration']);
    }
  }

  goToStats() {
    if (this.selectedPatient) {
      localStorage.setItem("fk_patient", JSON.stringify(this.selectedPatient));
      this.router.navigate(['/stats']);
    }
  }
}
