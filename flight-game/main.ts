// Pos Udara Terakhir — hand-in program.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the kit's buildDossier.
// The repository may be mounted read-only (the grader does that), so
// nothing here writes outside the output directory.

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Where the repository lives: the grader points MAKEFUN_BOT_DIR at its
// read-only mount; locally this file's own directory is the repo root.
const repoDir = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : dirname(fileURLToPath(import.meta.url));

// Where the hand-in goes: MAKEFUN_OUTPUT_DIR first (the grader's
// /output), then a positional argument, then a local ./out fallback.
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : process.argv[2]
    ? resolve(process.argv[2])
    : join(repoDir, 'out');

// Make every copied entry owner-writable so a later run can clean up
// after itself even when the source tree was read-only.
function makeWritable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      makeWritable(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

// Copy one top-level tree (game or screenshots) into the output,
// replacing whatever a previous run left there.
function copyTree(name: string): void {
  const from = join(repoDir, name);
  const to = join(outDir, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  makeWritable(to);
}

// Read a tree back and check every file matches its source byte for
// byte; a mismatch means the hand-in is not the game we built.
function verifyTree(name: string): void {
  const walk = (rel: string): void => {
    const src = join(repoDir, name, rel);
    const dst = join(outDir, name, rel);
    if (statSync(src).isDirectory()) {
      for (const entry of readdirSync(src)) walk(join(rel, entry));
      return;
    }
    const a = readFileSync(src);
    const b = readFileSync(dst);
    if (!a.equals(b)) {
      throw new Error(`hand-in mismatch: ${name}/${rel}`);
    }
  };
  walk('.');
}

function main(): void {
  // The judge's contact sheet holds at most four screenshots; refuse
  // to hand in a set that would be trimmed or read as empty.
  const shots = readdirSync(join(repoDir, 'screenshots')).filter((n) =>
    /\.(jpe?g|png)$/i.test(n),
  );
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
  }
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  verifyTree('game');
  verifyTree('screenshots');

  // The dossier is built from the copies in the output directory, so
  // it describes exactly what the judge will receive. Remove any
  // stale dossier first so buildDossier never sees its own output.
  const dossierPath = join(outDir, 'dossier.json');
  if (existsSync(dossierPath)) rmSync(dossierPath, { force: true });
  const dossier = buildDossier(outDir, { text_max_bytes: 163840 });
  writeFileSync(dossierPath, dossier);
  console.log(`handed in: game + screenshots + dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
