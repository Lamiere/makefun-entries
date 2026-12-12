// Mercusuar Terakhir II — entry packager.
// Copies the static game and its screenshots into the output directory and
// writes the dossier the judges read. Everything is synchronous and local:
// no network, no randomness, no timestamps, so two runs are byte-identical.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(output, { recursive: true });

// Clear only the two trees this packager owns, never anything else that
// might already live in the output directory.
for (const tree of ['game', 'screenshots']) {
  rmSync(join(output, tree), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(output, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(output, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(output, { text_max_bytes: 163840 });
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`packed game + screenshots + dossier.json (${dossier.length} bytes) into ${output}`);
} catch (err) {
  console.error(`dossier build failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
