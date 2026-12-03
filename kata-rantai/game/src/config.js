// config.js — satu tempat untuk semua angka dan aturan Kata Rantai.
export const CONFIG = {
  title: 'Kata Rantai',
  tagline: 'Ubah satu huruf, sambung rantainya.',
  levels: 60,
  timedSeconds: 60,
  hintCost: 15,
  stepPoints: 10,
  levelBonus: 50,
  anagramBonus: 40,
  anagramEvery: 5,
  anagramSeconds: 30,
  minLadderSteps: 3,
  maxLadderSteps: 6,
};

// PRNG deterministik (mulberry32) supaya level dan daily word bisa diulang.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 12 pencapaian yang tampil di layar.
export const ACHIEVEMENTS = [
  { id: 'first', name: 'Rantai Pertama', desc: 'Selesaikan 1 tangga kata.' },
  { id: 'five', name: 'Lima Beruntun', desc: 'Selesaikan 5 level tanpa salah langkah.' },
  { id: 'ten', name: 'Sepuluh Tangga', desc: 'Selesaikan 10 level.' },
  { id: 'twentyfive', name: 'Seperempat Rantai', desc: 'Selesaikan 25 level.' },
  { id: 'sixty', name: 'Rantai Penuh', desc: 'Selesaikan 60 level Classic.' },
  { id: 'anagram', name: 'Pengacak Kata', desc: 'Pecahkan 1 ronde anagram.' },
  { id: 'anagram3', name: 'Ahli Anagram', desc: 'Pecahkan 3 ronde anagram.' },
  { id: 'nohint', name: 'Tanpa Bantuan', desc: 'Selesaikan 1 level tanpa hint.' },
  { id: 'streak10', name: 'Streak 10', desc: 'Raih streak 10 langkah benar.' },
  { id: 'timed200', name: 'Blitz 200', desc: 'Raih 200 poin di mode Timed.' },
  { id: 'daily', name: 'Kata Harian', desc: 'Selesaikan Daily Word.' },
  { id: 'thousand', name: 'Seribu Poin', desc: 'Raih 1.000 poin total.' },
];
