// Mercusuar Terakhir — entry program.
// Copies the static game and its screenshots into the output directory,
// then writes the dossier the grader reads.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  rmSync(join(out, part), { recursive: true, force: true });
  cpSync(join(here, part), join(out, part), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, { text_max_bytes: 163840 }));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
console.log('Mercusuar Terakhir: 60 cards, 15 foes, 3 acts — dossier written.');
