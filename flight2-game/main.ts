// Punggung Angin — entrypoint.
// Copies the finished game and its screenshots into the output directory the
// grader names, then writes the dossier the judges read. Deterministic: the
// same repo always produces byte-identical output, and a rerun into the same
// output directory cleans up after itself without ever removing that
// directory (the grader container owns it).

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : dirname(fileURLToPath(import.meta.url));

const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : process.argv[2]
    ? resolve(process.argv[2])
    : join(repoDir, 'out');

const PARTS = ['game', 'screenshots'] as const;

function fail(message: string): never {
  console.error(`punggung-angin: ${message}`);
  process.exit(1);
}

// The entry must ship 3-4 screenshots; refuse early with a clear message
// rather than letting the dossier builder discover it.
function checkScreenshots(): string[] {
  const dir = join(repoDir, 'screenshots');
  if (!existsSync(dir)) fail('screenshots/ is missing from the repo');
  const shots = readdirSync(dir)
    .filter((name) => /\.(jpe?g|png)$/i.test(name))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    fail(`expected 3-4 screenshots, found ${shots.length}`);
  }
  for (const name of shots) {
    const bytes = statSync(join(dir, name)).size;
    if (bytes > 256 * 1024) fail(`screenshot ${name} is ${bytes} bytes, over the 256 KiB cap`);
  }
  return shots;
}

// Copies inherit the repo mount's modes, which can be read-only; make every
// copied file owner-writable so a rerun can clean and overwrite them.
function makeWritable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeWritable(path);
    else chmodSync(path, 0o644);
  }
}

function copyPart(part: string): void {
  const from = join(repoDir, part);
  const to = join(outDir, part);
  if (!existsSync(from)) fail(`${part}/ is missing from the repo`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  makeWritable(to);
}

// Read every copied file back and compare it byte for byte with the repo, so
// a truncated or stale copy fails here instead of in front of the judges.
function verifyPart(part: string): void {
  const walk = (rel: string): void => {
    const src = join(repoDir, part, rel);
    const dst = join(outDir, part, rel);
    if (statSync(src).isDirectory()) {
      for (const name of readdirSync(src).sort()) walk(join(rel, name));
      return;
    }
    const a = readFileSync(src);
    const b = readFileSync(dst);
    if (!a.equals(b)) fail(`verify: ${part}/${rel} differs after copy`);
  };
  walk('.');
}

function main(): void {
  checkScreenshots();
  mkdirSync(outDir, { recursive: true });
  for (const part of PARTS) copyPart(part);
  for (const part of PARTS) verifyPart(part);

  const dossierPath = join(outDir, 'dossier.json');
  rmSync(dossierPath, { force: true });
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, { text_max_bytes: 163840 });
  } catch (err) {
    fail(`dossier: ${err instanceof Error ? err.message : String(err)}`);
  }
  writeFileSync(dossierPath, dossier);
  const shots = checkScreenshots();
  console.log(
    `punggung-angin: wrote game, ${shots.length} screenshots (${shots.join(', ')}) ` +
      `and dossier (${dossier.length} bytes) to ${outDir}`,
  );
}

main();
