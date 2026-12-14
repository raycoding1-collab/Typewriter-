// Inlines the typeface into src/film.html and writes the self-contained index.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = w => readFileSync(join(root, 'assets', `courier-prime-${w}.woff2`)).toString('base64');
const html = readFileSync(join(root, 'src', 'film.html'), 'utf8')
  .replace('__F400__', font(400))
  .replace('__F700__', font(700));
writeFileSync(join(root, 'index.html'), html);
console.log(`index.html written (${(html.length / 1024).toFixed(0)} KB)`);
