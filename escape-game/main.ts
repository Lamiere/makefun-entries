// Kamar Terakhir di Losmen Melati — entrypoint.
// Copies the finished game and its screenshots into the grader output
// directory and writes the dossier the judges read. Deterministic:
// the same repo always produces byte-identical output.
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

const here = dirname(fileURLToPath(import.meta.url));
const repo = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : here;
const out = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : process.argv[2]
    ? resolve(process.argv[2])
    : join(repo, 'out');

const MAX_SHOT_BYTES = 256 * 1024;
const DOSSIER_TEXT_CAP = 163840;

function fail(message: string): never {
  console.error(`losmen-melati: ${message}`);
  process.exit(1);
}

function makeWritable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) makeWritable(path);
    else chmodSync(path, 0o644);
  }
}

function copyTree(name: string): string[] {
  const src = join(repo, name);
  if (!existsSync(src)) fail(`missing ${name}/ in the repository`);
  const dest = join(out, name);
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
  makeWritable(dest);
  const files: string[] = [];
  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir).sort()) {
      const path = join(dir, entry);
      const rel = prefix ? `${prefix}/${entry}` : entry;
      if (statSync(path).isDirectory()) walk(path, rel);
      else files.push(rel);
    }
  };
  walk(src, '');
  return files;
}

function verifyTree(name: string, files: string[]): void {
  for (const rel of files) {
    const original = readFileSync(join(repo, name, rel));
    const copied = readFileSync(join(out, name, rel));
    if (!original.equals(copied)) {
      fail(`copied ${name}/${rel} differs from the repository file`);
    }
  }
}

mkdirSync(out, { recursive: true });

const gameFiles = copyTree('game');
const shotFiles = copyTree('screenshots');

const shots = shotFiles.filter((f) => /\.(jpe?g|png)$/i.test(f));
if (shots.length < 3 || shots.length > 4) {
  fail(`expected 3-4 screenshots, found ${shots.length}`);
}
for (const shot of shots) {
  const size = statSync(join(out, 'screenshots', shot)).size;
  if (size > MAX_SHOT_BYTES) {
    fail(`screenshot ${shot} is ${size} bytes, over the 256 KiB cap`);
  }
}

verifyTree('game', gameFiles);
verifyTree('screenshots', shotFiles);

const dossierPath = join(out, 'dossier.json');
rmSync(dossierPath, { force: true });
try {
  const dossier = buildDossier(out, { text_max_bytes: DOSSIER_TEXT_CAP });
  writeFileSync(dossierPath, dossier);
  const back = readFileSync(dossierPath);
  if (!back.equals(Buffer.from(dossier))) {
    fail('dossier.json read back differs from what was written');
  }
} catch (error) {
  if (error instanceof Error && error.message.startsWith('losmen-melati')) {
    throw error;
  }
  fail(`dossier build failed: ${error instanceof Error ? error.message : error}`);
}

console.log(
  `losmen-melati: wrote ${gameFiles.length} game files, ${shots.length} screenshots and dossier.json to ${out}`,
);
