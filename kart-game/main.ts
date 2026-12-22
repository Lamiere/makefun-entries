// Roda Copot — program penyerahan entri kart racer make.fun.
//
// Tugasnya sempit dan harus membosankan: menyalin game/ dan screenshots/ dari
// repo ini ke direktori output, lalu menulis dossier.json dengan buildDossier
// dari vendor/makefun-game.ts. Tidak ada cap waktu, tidak ada acak, tidak ada
// jaringan — dua run dari repo yang sama menulis byte yang sama persis.
//
// Direktori output dibaca PERTAMA, sebelum argv atau nilai bawaan apa pun:
// grader memberi MAKEFUN_OUTPUT_DIR segar, dan di luar grader variabel yang
// sama menggantikan /output (mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts).

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// Batas scorer bounty ini: teks dossier 160 KiB, 3-4 screenshot masing-masing
// paling besar 256 KiB, game/ paling banyak 993 entri dan 48 MiB, path paling
// panjang 1000 byte. Melewati salah satunya berarti entri ditolak, jadi
// program ini gagal lebih dulu dengan pesan yang jelas.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const maxScreenshotBytes = 262144;

function fail(message: string): never {
  console.error(`Roda Copot: ${message}`);
  process.exit(1);
}

// Semua file reguler di bawah dir, path relatif POSIX, urut kode-unit supaya
// urutan salin sama di mesin mana pun. Symlink dan file khusus ditolak:
// game/ dan screenshots/ hanya boleh berisi file dan direktori biasa.
function listFiles(dir: string, shown: string): string[] {
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) {
    fail(`${shown}/ hilang atau bukan direktori`);
  }
  const found: string[] = [];
  const walk = (rel: string): void => {
    const entries = readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const stat = lstatSync(join(dir, path));
      if (stat.isDirectory()) walk(path);
      else if (stat.isFile()) found.push(path);
      else fail(`${shown}/${path} adalah symlink atau file khusus, bukan file biasa`);
    }
  };
  walk('');
  return found.sort();
}

// Salin satu pohon file, lalu baca ulang tiap hasil salinan dan pastikan
// byte-nya identik dengan sumbernya. Salinan yang tidak identik adalah
// kegagalan, bukan peringatan.
function copyTree(name: string): number {
  const sourceDir = join(here, name);
  const files = listFiles(sourceDir, name);
  if (files.length === 0) fail(`${name}/ kosong, tidak ada yang bisa diserahkan`);
  for (const path of files) {
    const bytes = readFileSync(join(sourceDir, path));
    const target = join(outputDir, name, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    const copied = readFileSync(target);
    if (!copied.equals(bytes)) fail(`salinan ${name}/${path} tidak identik byte-per-byte dengan sumbernya`);
  }
  return files.length;
}

// Screenshot diperiksa sebelum menyalin apa pun: jumlahnya 3 atau 4, tiap
// file PNG atau JPEG, dan tidak ada yang melewati 256 KiB.
function checkScreenshots(): string[] {
  const dir = join(here, 'screenshots');
  const files = listFiles(dir, 'screenshots').filter((name) => !name.startsWith('.'));
  if (files.length < 3 || files.length > 4) {
    fail(`screenshots/ berisi ${files.length} file, harus 3 atau 4 (yang pertama menurut nama adalah cover)`);
  }
  for (const name of files) {
    if (name.includes('/')) fail(`screenshots/${name} bersarang di subdirektori, screenshot harus di screenshots/ langsung`);
    const bytes = readFileSync(join(dir, name));
    if (bytes.length > maxScreenshotBytes) {
      fail(`screenshots/${name} sebesar ${bytes.length} byte, melewati batas ${maxScreenshotBytes} byte (256 KiB)`);
    }
    const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) fail(`screenshots/${name} bukan PNG dan bukan JPEG`);
  }
  return files;
}

function main(): void {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    fail('game/index.html hilang, halaman yang dibuka browser harus ada di akar game/');
  }
  const screenshots = checkScreenshots();

  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTree('game');
  copyTree('screenshots');

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outputDir, caps);
  } catch (err) {
    fail(`buildDossier menolak entri ini: ${err instanceof Error ? err.message : String(err)}`);
  }
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);

  // Dossier yang tertulis harus sama persis dengan yang buildDossier tulis
  // dari output yang sama — itulah yang scorer periksa byte-per-byte.
  const written = readFileSync(dossierPath);
  const rebuilt = Buffer.from(buildDossier(outputDir, caps));
  if (!written.equals(rebuilt)) fail('dossier.json yang tertulis tidak identik dengan hasil buildDossier dari output yang sama');

  console.log(
    `Roda Copot: ${gameFiles} file game, ${screenshots.length} screenshot (${screenshots.join(', ')}), ` +
      `dossier.json ${written.length} byte -> ${outputDir}`,
  );
}

main();
