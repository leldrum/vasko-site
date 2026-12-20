import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express, { NextFunction, Request, Response } from 'express';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { environment } from './environments/environment';
import { ARCHIVE_CONCERTS } from './app/data/concerts-archive';
import { buildConcertViews } from './app/utils/concerts';
import { isoDay } from './app/utils/slug';
import { Concert } from './app/models/concert-model';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.disable('x-powered-by');
// Derrière le reverse proxy de Dokploy (Traefik)
app.set('trust proxy', 1);

/**
 * Empreintes des scripts inline fixes que le build Angular insère dans le
 * gabarit serveur : on les autorise un par un plutôt que 'unsafe-inline'.
 */
function inlineScriptHashes(): string[] {
  const template = join(import.meta.dirname, 'index.server.html');
  if (!existsSync(template)) {
    return [];
  }
  const html = readFileSync(template, 'utf-8');
  const hashes: string[] = [];
  for (const match of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    if (match[1].trim()) {
      hashes.push(`'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`);
    }
  }
  return hashes;
}

/** En-têtes de sécurité HTTP, appliqués à toutes les réponses. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  ["script-src 'self'", ...inlineScriptHashes()].join(' '),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  `connect-src 'self' ${environment.apiUrl}`,
  'frame-src https://www.youtube-nocookie.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(environment.production ? ['upgrade-insecure-requests'] : [])
].join('; ');

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (environment.production) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  next();
});

/** Sitemap : pages publiques + une entrée par concert (API + archives). */
let sitemapCache: { xml: string; expires: number } | null = null;
const SITEMAP_TTL = 10 * 60 * 1000;

async function fetchApiConcerts(): Promise<Concert[]> {
  try {
    const res = await fetch(`${environment.apiUrl}/concerts`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) {
      return [];
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

app.get('/sitemap.xml', async (_req: Request, res: Response) => {
  if (!sitemapCache || sitemapCache.expires < Date.now()) {
    const site = environment.siteUrl;
    const concerts = buildConcertViews(await fetchApiConcerts(), ARCHIVE_CONCERTS);
    const today = isoDay(new Date());
    const urls = [
      { loc: `${site}/`, priority: '1.0', changefreq: 'weekly', lastmod: today },
      { loc: `${site}/concert`, priority: '0.9', changefreq: 'weekly', lastmod: today },
      { loc: `${site}/galerie`, priority: '0.7', changefreq: 'monthly' },
      { loc: `${site}/groupe/histoire`, priority: '0.6', changefreq: 'yearly' },
      { loc: `${site}/groupe/membres`, priority: '0.6', changefreq: 'yearly' },
      { loc: `${site}/contact`, priority: '0.6', changefreq: 'yearly' },
      ...concerts.map(c => ({
        loc: `${site}/concert/${c.slug}`,
        priority: c.date.getTime() > Date.now() ? '0.9' : '0.5',
        changefreq: c.date.getTime() > Date.now() ? 'weekly' : 'yearly'
      }))
    ];
    const body = urls
      .map(u =>
        `  <url><loc>${xmlEscape(u.loc)}</loc>` +
        ('lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '') +
        `<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
      )
      .join('\n');
    sitemapCache = {
      xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
      expires: Date.now() + SITEMAP_TTL
    };
  }
  res.type('application/xml').setHeader('Cache-Control', 'public, max-age=600');
  res.send(sitemapCache.xml);
});

/**
 * Fichiers statiques : cache long pour les fichiers avec hash (JS, CSS, polices),
 * cache court pour les images et le reste. Les fichiers cachés ne sont jamais servis.
 */
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    dotfiles: 'ignore',
    setHeaders: (res, path) => {
      if (/-[A-Z0-9]{8}\.(js|css)$/.test(path) || /\.(woff2?|ttf|eot)$/.test(path)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  }),
);

/** Toutes les autres requêtes : rendu Angular (serveur, pré-rendu ou client). */
app.use((req: Request, res: Response, next: NextFunction) => {
  angularApp
    .handle(req)
    .then((response) => {
      if (!response) {
        return next();
      }
      response.headers.set('Cache-Control', 'no-cache');
      return writeResponseToNodeResponse(response, res);
    })
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Serveur VASKO démarré sur le port ${port}`);
  });
}

/** Gestionnaire utilisé par le CLI Angular (dev-server et build). */
export const reqHandler = createNodeRequestHandler(app);
