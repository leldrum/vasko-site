// Retire l'attribut autofocus que PrimeNG ajoute à tous les boutons des pages pré-rendues :
// sans cela, le navigateur place le focus sur un bouton au chargement et peut faire défiler la page.
// Usage : node scripts/strip-autofocus.mjs [dossier dist]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const browserDir = join(process.argv[2] ?? 'dist/vasko-site', 'browser');
let count = 0;
for (const name of readdirSync(browserDir, { recursive: true })) {
  if (!name.endsWith('.html')) {
    continue;
  }
  const file = join(browserDir, name);
  const html = readFileSync(file, 'utf8');
  const clean = html.replace(/ autofocus="true"/g, () => (count++, ''));
  if (clean !== html) {
    writeFileSync(file, clean);
  }
}
console.log(`autofocus : ${count} attribut(s) retiré(s)`);
