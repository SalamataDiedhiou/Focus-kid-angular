import { Routes } from '@angular/router';
import { AccueilComponent } from './pages/accueil/accueil.component';
import { Niveau1Component } from './pages/niveau1/niveau1.component';
import { Niveau2Component } from './pages/niveau2/niveau2.component';
import { ConfigurationComponent } from './pages/configuration/configuration.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { StatsComponent } from './pages/stats/stats.component';

export const routes: Routes = [
  { path: '', redirectTo: 'accueil', pathMatch: 'full' },
  { path: 'accueil', component: AccueilComponent },
  { path: 'niveau1', component: Niveau1Component },
  { path: 'niveau2', component: Niveau2Component },
  { path: 'configuration', component: ConfigurationComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'stats', component: StatsComponent },
  { path: '**', redirectTo: 'accueil' }
];
