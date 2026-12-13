// Decodifica os ícones do Planejamento Pedagógico (logo enviada pelo José)
// a partir dos arquivos base64 em scripts/logo-assets/ para public/.
//
// Motivo: o push pelo conector GitHub só transporta texto UTF-8, então os
// PNGs/ICO não podem ser commitados como binário por aqui. Os .b64 são
// texto e o build gera os arquivos reais antes do Vite copiar public/.
// Roda automaticamente via `prebuild` e `predev` do package.json.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = join(root, 'scripts', 'logo-assets');
const publicDir = join(root, 'public');

mkdirSync(publicDir, { recursive: true });

for (const file of readdirSync(assetsDir)) {
  if (!file.endsWith('.b64')) continue;
  const outName = basename(file, '.b64');
  const b64 = readFileSync(join(assetsDir, file), 'utf8').trim();
  writeFileSync(join(publicDir, outName), Buffer.from(b64, 'base64'));
  console.log(`[logo] ${outName} gerado a partir de ${file}`);
}
