import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../environments/environment';
import { Concert } from './models/concert-model';
import { ARCHIVE_CONCERTS } from './data/concerts-archive';
import { buildConcertViews } from './utils/concerts';

/** Délai max pour lire la liste des concerts au build. */
const BUILD_API_TIMEOUT = 8000;

/**
 * Adresses des pages concert à générer : API + archives.
 * Si l'API ne répond pas, seules les archives sont générées ; les autres
 * concerts restent accessibles grâce au rendu dans le navigateur (repli nginx).
 */
async function concertSlugs(): Promise<{ slug: string }[]> {
  let api: Concert[] = [];
  try {
    const response = await fetch(`${environment.apiUrl}/concerts`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(BUILD_API_TIMEOUT)
    });
    if (response.ok) {
      const body: unknown = await response.json();
      api = Array.isArray(body) ? (body as Concert[]) : [];
    } else {
      console.warn(`[prerender] API concerts : HTTP ${response.status}, archives seules`);
    }
  } catch (e) {
    console.warn(`[prerender] API concerts injoignable (${(e as Error).message}), archives seules`);
  }
  return buildConcertViews(api, ARCHIVE_CONCERTS).map(c => ({ slug: c.slug }));
}

/**
 * Site 100 % statique (outputMode "static") : aucune application Node en production.
 * - Prerender : page HTML générée au build, servie telle quelle par nginx
 * - Client : page privée ou dépendante de l'URL, rendue dans le navigateur (index.csr.html)
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'concert', renderMode: RenderMode.Prerender },
  {
    path: 'concert/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: concertSlugs,
    // Concert ajouté après le build : rendu dans le navigateur
    fallback: PrerenderFallback.Client
  },
  { path: 'galerie', renderMode: RenderMode.Prerender },
  { path: 'groupe/histoire', renderMode: RenderMode.Prerender },
  { path: 'groupe/membres', renderMode: RenderMode.Prerender },
  { path: 'contact', renderMode: RenderMode.Prerender },
  { path: 'reserver', renderMode: RenderMode.Prerender },
  { path: 'mentions-legales', renderMode: RenderMode.Prerender },
  { path: 'politique-confidentialite', renderMode: RenderMode.Prerender },
  { path: 'gestion-cookies', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client }
];
