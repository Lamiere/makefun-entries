// Pasar Malam — entrypoint: salin game/ + screenshots/ ke output, tulis dossier.
// Dijalankan grader sebagai `node main.ts` dengan MAKEFUN_OUTPUT_DIR menunjuk
// folder output (di grader: /output).
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Folder output dibuat dulu; hanya subfolder game/ dan screenshots/ yang
// dibersihkan supaya file lain milik grader tidak ikut terhapus.
mkdirSync(out, { recursive: true });
for (const sub of ["game", "screenshots"]) {
  rmSync(join(out, sub), { recursive: true, force: true });
  cpSync(join(root, sub), join(out, sub), { recursive: true });
}

// Dossier dibangun sinkron dari salinan yang baru saja ditulis, jadi isinya
// selalu cocok byte-per-byte dengan game/ dan screenshots/ di output.
try {
  const dossier = buildDossier(out, { text_max_bytes: 163840 });
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`dossier.json: ${dossier.byteLength} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier gagal (${err.limit ?? "umum"}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
