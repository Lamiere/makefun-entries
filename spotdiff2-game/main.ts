// Dua Dermaga — entry program.
//
// Copies the finished game and its screenshots into the output directory and
// writes the dossier the scorer rebuilds and compares byte for byte.
// Deterministic: same repository in, same bytes out, every run.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? join(here, 'output');

// The output directory itself belongs to the grader; never remove it.
// Only the two subdirectories this program owns are refreshed.
mkdirSync(out, { recursive: true });
for (const sub of ['game', 'screenshots']) {
  rmSync(join(out, sub), { recursive: true, force: true });
}

for (const sub of ['game', 'screenshots']) {
  const src = join(here, sub);
  if (!existsSync(src)) {
    throw new Error(`missing ${sub}/ beside main.ts — nothing to ship`);
  }
  cpSync(src, join(out, sub), { recursive: true });
}

// Fail loudly here rather than at the scorer if the shipped tree is hollow:
// the game must boot from game/index.html and carry its four screenshots.
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('game/index.html missing after copy — entry would not boot');
}
for (const shot of ['1-hunt.jpg', '2-scenes.jpg', '3-hard.jpg', '4-win.jpg']) {
  if (!existsSync(join(out, 'screenshots', shot))) {
    throw new Error(`screenshots/${shot} missing — cover set incomplete`);
  }
}

let dossier: Uint8Array;
try {
  dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
} catch (err) {
  const why = err instanceof Error ? err.message : String(err);
  throw new Error(`dossier build failed for ${out}: ${why}`);
}

// Raw bytes, exactly as buildDossier produced them — no re-encoding.
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dossier.json ${dossier.byteLength} bytes -> ${out}`);
