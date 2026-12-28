import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { adminGuard, authGuard, guestGuard } from './guards/auth-guard';

/**
 * Les pages publiques définissent leur titre et leurs balises SEO avec SeoService
 * (pas de `title` ici : il écraserait celui du composant).
 */
export const routes: Routes = [
  { path: '', component: Home },
  {
    path: 'contact',
    loadComponent: () => import('./components/contact/contact').then(m => m.Contact)
  },
  {
    path: 'reserver',
    loadComponent: () => import('./components/reserver/reserver').then(m => m.Reserver)
  },
  {
    path: 'concert',
    loadComponent: () => import('./components/concert/concert').then(m => m.Concert)
  },
  {
    path: 'concert/:slug',
    loadComponent: () => import('./components/concert-detail/concert-detail').then(m => m.ConcertDetail)
  },
  {
    path: 'groupe/histoire',
    loadComponent: () => import('./components/histoire/histoire').then(m => m.Histoire)
  },
  {
    path: 'groupe/membres',
    loadComponent: () => import('./components/membres/membres').then(m => m.Membres)
  },
  {
    path: 'galerie',
    loadComponent: () => import('./components/galerie/galerie').then(m => m.Galerie)
  },
  {
    path: 'mentions-legales',
    loadComponent: () => import('./components/legal/mentions-legales/mentions-legales').then(m => m.MentionsLegales)
  },
  {
    path: 'politique-confidentialite',
    loadComponent: () => import('./components/legal/confidentialite/confidentialite').then(m => m.Confidentialite)
  },
  {
    path: 'gestion-cookies',
    loadComponent: () => import('./components/legal/cookies/cookies').then(m => m.Cookies)
  },
  {
    path: 'newsletter/confirmer',
    title: 'Alertes concerts | VASKO',
    data: { action: 'confirmer' },
    loadComponent: () => import('./components/newsletter/newsletter-token/newsletter-token').then(m => m.NewsletterToken)
  },
  {
    path: 'newsletter/desinscription',
    title: 'Désinscription | VASKO',
    data: { action: 'desinscription' },
    loadComponent: () => import('./components/newsletter/newsletter-token/newsletter-token').then(m => m.NewsletterToken)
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
    canActivate: [adminGuard],
    loadComponent: () => import('./data-modal/data-modal').then(m => m.DataModal)
  },
  {
    path: 'creation/concert',
    title: 'Nouveau concert | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/concert-form/concert-form').then(m => m.ConcertForm)
  },
  {
    path: 'creation/repette',
    title: 'Nouvelle répétition | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/reahearsal-form/reahearsal-form').then(m => m.ReahearsalForm)
  },
  {
    path: 'creation/media',
    title: 'Nouveau média | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/media-form/media-form').then(m => m.MediaForm)
  },
  {
    path: 'modification/concert/:id',
    title: 'Modifier un concert | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/concert-form/concert-form').then(m => m.ConcertForm)
  },
  {
    path: 'modification/repette/:id',
    title: 'Modifier une répétition | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/reahearsal-form/reahearsal-form').then(m => m.ReahearsalForm)
  },
  {
    path: 'modification/media/:id',
    title: 'Modifier un média | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/form/media-form/media-form').then(m => m.MediaForm)
  },
  {
    path: 'admin/setlist',
    title: 'Setlists | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/setlist/setlist').then(m => m.Setlist)
  },
  {
    path: 'admin/setlist/:id',
    title: 'Setlist | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/setlist/setlist-detail/setlist-detail').then(m => m.SetlistDetail)
  },
  {
    path: 'admin/publications',
    title: 'Publications | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/publications/publications').then(m => m.Publications)
  },
  {
    path: 'admin/comptes',
    title: 'Comptes | VASKO',
    canActivate: [adminGuard],
    loadComponent: () => import('./components/accounts/accounts').then(m => m.Accounts)
  },
  {
    path: 'compte/mot-de-passe',
    title: 'Mot de passe | VASKO',
    canActivate: [authGuard],
    loadComponent: () => import('./components/change-password/change-password').then(m => m.ChangePassword)
  },
  {
    path: '**',
    loadComponent: () => import('./components/not-found/not-found').then(m => m.NotFound)
  }
];
