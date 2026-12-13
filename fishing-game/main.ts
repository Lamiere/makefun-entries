// Bagan Terakhir — entry program.
// Copies the static game and its screenshots into the output directory and
// writes the dossier the judge reads, using the kit's own dossier library so
// the bytes match what the gate rebuilds.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory itself belongs to the grader; only our two subtrees
// inside it are ours to clear and refill.
mkdirSync(out, { recursive: true });
for (const sub of ['game', 'screenshots']) {
  rmSync(join(out, sub), { recursive: true, force: true });
  cpSync(join(here, sub), join(out, sub), { recursive: true });
}

try {
  const dossier = buildDossier(out, { text_max_bytes: 163840 });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.byteLength} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    // Name the cap that refused us so a failed run says what to shrink.
    console.error(`dossier refused (${err.limit}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
