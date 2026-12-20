import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { authGuard, guestGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: '', component: Home, title: 'VASKO | Tribute rock italien à Vasco Rossi' },
  {
    path: 'contact',
    title: 'Contact | VASKO',
    loadComponent: () => import('./components/contact/contact').then(m => m.Contact)
  },
  {
    path: 'concert',
    title: 'Concerts | VASKO',
    loadComponent: () => import('./components/concert/concert').then(m => m.Concert)
  },
  {
    path: 'concert/:slug',
    title: 'Concert | VASKO',
    loadComponent: () => import('./components/concert-detail/concert-detail').then(m => m.ConcertDetail)
  },
  {
    path: 'groupe/histoire',
    title: 'Notre histoire | VASKO',
    loadComponent: () => import('./components/histoire/histoire').then(m => m.Histoire)
  },
  {
    path: 'groupe/membres',
    title: 'Les membres | VASKO',
    loadComponent: () => import('./components/membres/membres').then(m => m.Membres)
  },
  {
    path: 'galerie',
    title: 'Galerie | VASKO',
    loadComponent: () => import('./components/galerie/galerie').then(m => m.Galerie)
  },
  {
    path: 'login',
    title: 'Connexion | VASKO',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/form/login-form/login-form').then(m => m.LoginForm)
  },
  {
    path: 'admin',
    title: 'Administration | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./data-modal/data-modal').then(m => m.DataModal)
  },
  {
    path: 'creation/concert',
    title: 'Nouveau concert | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./components/form/concert-form/concert-form').then(m => m.ConcertForm)
  },
  {
    path: 'creation/repette',
    title: 'Nouvelle répétition | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./components/form/reahearsal-form/reahearsal-form').then(m => m.ReahearsalForm)
  },
  {
    path: 'creation/media',
    title: 'Nouveau média | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./components/form/media-form/media-form').then(m => m.MediaForm)
  },
  {
    path: 'admin/setlist',
    title: 'Setlist | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./components/setlist/setlist').then(m => m.Setlist)
  },
  {
    path: '**',
    title: 'Page introuvable | VASKO',
    loadComponent: () => import('./components/not-found/not-found').then(m => m.NotFound)
  }
];
