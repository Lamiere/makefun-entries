// Emberfall Vale — main.ts
// Entry program: copies game/ and screenshots/ into the output directory and
// writes dossier.json with buildDossier from vendor/makefun-game.ts.
// Runs twice; both runs must write the same bytes. Standard library only.
import { mkdirSync, rmSync, cpSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
// Never remove /output itself (it may be a grader mount): only its game/
// and screenshots/ subdirectories are replaced.
for (const sub of ['game', 'screenshots']) {
  const p = join(out, sub);
  if (existsSync(p)) rmSync(p, { recursive: true, force: true });
}
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (e) {
  if (e instanceof DossierError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
console.log('wrote', out);
