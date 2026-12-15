// Dua Pasar — entrypoint: salin game + screenshots ke output, bangun dossier.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = new URL(".", import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
for (const dir of ["game", "screenshots"]) {
  rmSync(join(out, dir), { recursive: true, force: true });
  cpSync(join(root, dir), join(out, dir), { recursive: true });
}

try {
  const dossier = buildDossier(out, { text_max_bytes: 163840 });
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("dossier.json:", dossier.length, "bytes");
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier ditolak cap 163840 byte teks:", err.message);
    process.exit(1);
  }
  throw err;
}
