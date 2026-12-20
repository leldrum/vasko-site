import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * - Server : rendu à chaque requête (données à jour depuis l'API, lisible par Google)
 * - Prerender : page statique générée au build
 * - Client : pages privées, rendues uniquement dans le navigateur
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'concert', renderMode: RenderMode.Server },
  { path: 'concert/:slug', renderMode: RenderMode.Server },
  { path: 'galerie', renderMode: RenderMode.Server },
  { path: 'groupe/histoire', renderMode: RenderMode.Prerender },
  { path: 'groupe/membres', renderMode: RenderMode.Prerender },
  { path: 'contact', renderMode: RenderMode.Prerender },
  { path: 'login', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: 'creation/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server, status: 404 }
];
