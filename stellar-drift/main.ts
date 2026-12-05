// STELLAR DRIFT — hand-in program (Node 22, standard library only).
// Copies the game and its screenshots into the output directory and
// writes the dossier buildDossier computes from them. Runs twice with
// byte-identical results: no clocks, no randomness, no timestamps.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const REPO = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function clearSubdir(dir: string): void {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}

function countFiles(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? countFiles(join(dir, e.name)) : 1;
  }
  return n;
}

try {
  // Never delete the output directory itself: only its game/ and
  // screenshots/ children are replaced, so the grader's mount survives.
  mkdirSync(OUT, { recursive: true });
  clearSubdir(join(OUT, "game"));
  clearSubdir(join(OUT, "screenshots"));
  cpSync(join(REPO, "game"), join(OUT, "game"), { recursive: true });
  if (existsSync(join(REPO, "screenshots"))) {
    cpSync(join(REPO, "screenshots"), join(OUT, "screenshots"), { recursive: true });
  }
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, "dossier.json"), dossier);
  console.log(`handed in: ${countFiles(join(OUT, "game"))} game files + screenshots + dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
