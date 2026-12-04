// Config: modes, scoring, achievements for Word Chain.
export const MODES = {
  classic: { label: 'Classic', time: 0, desc: 'No timer. Think it through.' },
  timed: { label: 'Timed 60s', time: 60, desc: '60 seconds per level. Beat the clock!' },
  daily: { label: 'Daily Word', time: 0, desc: 'One fresh chain every day, seeded by the date.' },
};
export const POINTS = { step: 10, level: 100, anagram: 150, hintCost: 15 };
export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Link', desc: 'Finish level 1' },
  { id: 'streak5', name: 'Hot Streak', desc: '5 correct in a row' },
  { id: 'streak10', name: 'On Fire', desc: '10 correct in a row' },
  { id: 'ten', name: 'Chain Master', desc: 'Finish 10 levels' },
  { id: 'twentyfive', name: 'Word Smith', desc: 'Finish 25 levels' },
  { id: 'fifty', name: 'Chain Legend', desc: 'Finish 50 levels' },
  { id: 'all', name: 'Grand Chain', desc: 'Finish all 60 levels' },
  { id: 'anagram', name: 'Unscrambler', desc: 'Solve an anagram level' },
  { id: 'nohint', name: 'Pure Brain', desc: 'Finish a level without a hint' },
  { id: 'timed', name: 'Beat the Clock', desc: 'Finish a level in Timed mode' },
  { id: 'daily', name: 'Daily Player', desc: 'Play the Daily Word' },
  { id: 'score500', name: '500 Club', desc: 'Reach 500 points' },
];
export function dailySeed() {
  const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
