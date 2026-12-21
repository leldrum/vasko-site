// Génère dist/vasko-site/browser/sitemap.xml à partir des pages pré-rendues par `ng build`.
// Usage : node scripts/generate-sitemap.mjs [dossier dist]   (SITE_URL pour changer le domaine)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist/vasko-site';
const siteUrl = (process.env.SITE_URL ?? 'https://vasko-music.fr').replace(/\/+$/, '');

/** Pages pré-rendues mais à ne pas proposer aux moteurs de recherche. */
const EXCLUDED = [/^\/(admin|login|creation|modification|compte|newsletter)(\/|$)/];

const { routes } = JSON.parse(readFileSync(join(dist, 'prerendered-routes.json'), 'utf8'));
const paths = Object.keys(routes)
  .filter(p => !EXCLUDED.some(re => re.test(p)))
  .sort((a, b) => a.localeCompare(b));

const priority = p => (p === '/' ? '1.0' : p === '/concert' ? '0.9' : p.startsWith('/concert/') ? '0.6' : '0.7');
const escapeXml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...paths.map(p => `  <url><loc>${escapeXml(siteUrl + p)}</loc><priority>${priority(p)}</priority></url>`),
  '</urlset>',
  ''
].join('\n');

writeFileSync(join(dist, 'browser', 'sitemap.xml'), xml);
console.log(`sitemap.xml : ${paths.length} pages`);
