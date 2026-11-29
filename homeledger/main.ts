// main.ts — HomeLedger's hand-in program (Node 22, standard library only).
//
// It takes the site in app/ and its screenshots in screenshots/, both
// sitting beside this file, and lays them out in /output exactly as the
// grader expects: the two folders copied whole, plus a dossier.json that
// the vendored make.fun library writes from them. The dossier is the
// summary the judge reads — the screenshots, the first load's files and
// bytes, and the site's own source.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice and both runs must write the same bytes. It
// does: copying files and writing the dossier are both deterministic, and
// nothing here reads the clock or the network.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The repository root: the folder this file lives in.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// Where the hand-in goes. The grader gives us /output; a local run can
// point somewhere else with MAKEFUN_OUTPUT_DIR.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the gate holds the entry to. They are the same numbers the
// competition's rules name: a dossier text of at most 160 KiB, at most
// four screenshots of 256 KiB each, and an app of at most 993 files and
// 16 MiB in all.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function handIn() {
  mkdirSync(outDir, { recursive: true });

  // The site itself, plain files with no build step.
  cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });

  // The screenshots, when they are there. An entry without any is
  // refused by the gate, so a missing folder is a loud failure, not a
  // quiet empty one.
  const shotsDir = join(repoRoot, "screenshots");
  if (!existsSync(shotsDir)) {
    throw new Error("screenshots/ is missing: take the screenshots first");
  }
  mkdirSync(join(outDir, "screenshots"), { recursive: true });
  cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });

  // The dossier, written by the vendored library from what is now in
  // the output folder, so it describes exactly what was handed in.
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, "dossier.json"), dossier);

  console.log(`handed in ${dossier.length} bytes of dossier to ${outDir}`);
}

handIn();
