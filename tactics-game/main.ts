// Barisan Bambu — entrypoint. Menyalin game/ dan screenshots/ ke direktori
// output, lalu membangun dossier dari hasil salinan itu.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = import.meta.dirname;
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
for (const part of ["game", "screenshots"]) {
  const target = join(out, part);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(root, part), target, { recursive: true });
}

try {
  const dossier = buildDossier(out, { text_max_bytes: 163840 });
  // buildDossier mengembalikan byte dossier apa adanya; tulis mentah.
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("dossier.json written to", out);
} catch (err) {
  if (err instanceof DossierError) {
    // DossierError berarti dossier melewati cap teks 163840 byte atau cap
    // gate lain; laporkan cap yang menolak supaya mudah diperbaiki.
    console.error("dossier refused (text cap 163840 bytes):", err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
