// Kampung Kickoff — main.ts
// Menyerahkan game ke direktori output: salin game/ + screenshots/
// lalu tulis dossier.json lewat buildDossier dari vendor/makefun-game.ts.
// Node 22, stdlib saja. TIDAK PERNAH menghapus direktori output itu
// sendiri — hanya subdirektori game/ dan screenshots/ di dalamnya yang
// dibersihkan sebelum disalin ulang, supaya dua run menghasilkan
// byte yang identik.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const repo = dirname(fileURLToPath(import.meta.url));

// Opsi untuk buildDossier: batas byte teks sumber di dalam dossier
// (160 KiB, sesuai RULES.txt).
const caps = { text_max_bytes: 163840 };

mkdirSync(out, { recursive: true });

// Bersihkan hanya isi lama di dalam out; out sendiri tidak pernah dihapus.
for (const sub of ['game', 'screenshots']) {
  const p = join(out, sub);
  if (existsSync(p)) rmSync(p, { recursive: true, force: true });
}

cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(repo, 'screenshots'))) {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  const dossierPath = join(out, 'dossier.json');
  // buildDossier ada yang menulis filenya sendiri, ada yang
  // mengembalikan isinya: tulis hanya bila filenya belum ada.
  if (!existsSync(dossierPath)) {
    if (typeof dossier === 'string') {
      writeFileSync(dossierPath, dossier);
    } else if (dossier instanceof Uint8Array) {
      // buildDossier mengembalikan byte mentah dossier: tulis apa adanya.
      writeFileSync(dossierPath, dossier);
    } else if (dossier !== undefined && dossier !== null) {
      writeFileSync(dossierPath, JSON.stringify(dossier, null, 2) + '\n');
    }
  }
} catch (e) {
  if (e instanceof DossierError) {
    console.error('DossierError: ' + e.message);
    process.exit(1);
  }
  throw e;
}
