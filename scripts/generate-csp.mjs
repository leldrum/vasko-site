// Construit les en-têtes de sécurité nginx de l'image à partir de docker/security-headers.conf :
// chaque script inline présent dans les pages générées est autorisé par son empreinte sha256
// (calculée ici, au build). 'unsafe-inline' n'est jamais ajouté.
// Usage : node scripts/generate-csp.mjs [dossier dist]
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist/vasko-site';
const browserDir = join(dist, 'browser');
const template = 'docker/security-headers.conf';
const output = join(dist, 'nginx', 'security-headers.conf');

/** Types de <script> exécutés par le navigateur (les blocs JSON ne le sont pas). */
const isJavaScript = type => !type || /^(text|application)\/(java|ecma)script$|^module$/i.test(type.trim());

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const path = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(path) : e.name.endsWith('.html') ? [path] : [];
  });
}

const hashes = new Set();
const problems = [];
for (const file of htmlFiles(browserDir)) {
  const html = readFileSync(file, 'utf8');
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/i.test(attrs)) {
      continue;
    }
    const type = attrs.match(/\stype\s*=\s*["']?([^"'\s>]+)/i)?.[1];
    if (isJavaScript(type) && body.length > 0) {
      hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
  }
  // Gestionnaires d'événements inline (onload=...) : impossibles à autoriser proprement
  const handler = html.match(/<[a-z][^>]*\son[a-z]+\s*=/i);
  if (handler) {
    problems.push(`${file} : attribut d'événement inline (${handler[0].slice(0, 80)})`);
  }
}

if (problems.length) {
  console.error('CSP : contenu inline non autorisable sans unsafe-inline :\n' + problems.join('\n'));
  process.exit(1);
}

const conf = readFileSync(template, 'utf8');
if (!/script-src 'self'/.test(conf) || /script-src[^;]*'unsafe-inline'/.test(conf)) {
  console.error(`CSP : ${template} doit contenir "script-src 'self'" sans 'unsafe-inline'`);
  process.exit(1);
}
const scriptSrc = ["'self'", ...[...hashes].sort()].join(' ');
mkdirSync(join(dist, 'nginx'), { recursive: true });
writeFileSync(output, conf.replace(/script-src 'self'/, `script-src ${scriptSrc}`));
console.log(`CSP : ${hashes.size} script(s) inline autorisé(s) par empreinte -> ${output}`);
