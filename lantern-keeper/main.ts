// The Lantern Keeper's Last Night — entry program (main.ts).
// Copies game/ and screenshots/ from this repository to the output directory
// (MAKEFUN_OUTPUT_DIR, or /output) and writes dossier.json there with
// buildDossier from vendor/makefun-game.ts (the kit's copy, unchanged).
// It never deletes the output directory itself: only the game/ and
// screenshots/ subdirectories inside it are cleared before copying.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(repo, 'screenshots'))) {
  cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('wrote ' + join(out, 'dossier.json') + ' (' + dossier.length + ' bytes)');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier error: ' + err.message);
    process.exit(1);
  }
  throw err;
}
