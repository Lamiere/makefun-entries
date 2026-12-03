// Bloomkeeper — pests: aphids chew leaves, snails eat growth, crows steal
// ripe crops. They must be dealt with in time; a scarecrow keeps crows off.
import { plantById } from './plants.js';
import { neighbors } from './garden.js';

export const PEST_KINDS = {
  aphid: { name: 'Aphid', damage: 20, color: '#7a4a21', eats: 'health' },
  snail: { name: 'Snail', damage: 0.2, color: '#8d6e63', eats: 'growth' },
  crow: { name: 'Crow', damage: 1, color: '#212121', eats: 'ripe' },
};

export function newPests() {
  return [];
}

// Spawn 0-2 pests on random cropped plots. Called once per new day.
export function spawnPests(pests, plots, state, rng) {
  const cropped = plots.map((p, i) => (p.crop && p.health > 0 ? i : -1)).filter((i) => i >= 0);
  if (cropped.length === 0) return 0;
  // Pests are a threat, not a certainty: most mornings bring none.
  if (rng() < 0.5) return 0;
  let n = 0;
  const rolls = 1 + (rng() < 0.3 ? 1 : 0);
  for (let k = 0; k < rolls; k++) {
    const idx = cropped[Math.floor(rng() * cropped.length)];
    if (pests.some((pe) => pe.plot === idx)) continue;
    const ripe = plots[idx].progress >= 1;
    let kind = rng() < 0.55 ? 'aphid' : 'snail';
    if (ripe && rng() < 0.4) kind = 'crow';
    if (kind === 'crow' && state.upgrades.scarecrow && rng() < 0.8) continue;
    pests.push({ plot: idx, kind, age: 0 });
    n++;
  }
  return n;
}

// Pests act overnight: aphids drain health, snails eat growth, crows steal
// one ripe crop outright. Returns a summary for the morning log.
export function pestsAct(pests, plots, state) {
  let eaten = 0;
  let damaged = 0;
  for (const pe of pests) {
    const p = plots[pe.plot];
    pe.age += 1;
    if (!p || !p.crop) continue;
    const kind = PEST_KINDS[pe.kind];
    if (pe.kind === 'aphid') {
      p.health -= kind.damage;
      damaged++;
    } else if (pe.kind === 'snail') {
      // Snails slow growth but never un-ripen a ripe crop (crows do that).
      if (p.progress < 1) p.progress = Math.max(0, p.progress - kind.damage);
      damaged++;
    } else if (pe.kind === 'crow') {
      if (p.progress >= 1) {
        const plant = plantById(p.crop);
        p.crop = null;
        p.progress = 0;
        p.health = 100;
        eaten++;
        state.log.push(`A crow stole a ripe ${plant.name}!`);
      }
    }
    if (p.health <= 0) p.health = 0;
  }
  // Old pests wander off after two nights.
  for (let i = pests.length - 1; i >= 0; i--) {
    if (pests[i].age >= 2) pests.splice(i, 1);
  }
  return { eaten, damaged };
}

// Clicking a pest with the spray (or any tool) chases it off.
export function shooPest(pests, plotIndex) {
  const i = pests.findIndex((pe) => pe.plot === plotIndex);
  if (i < 0) return null;
  const [gone] = pests.splice(i, 1);
  return PEST_KINDS[gone.kind].name;
}

export function pestOnPlot(pests, plotIndex) {
  return pests.find((pe) => pe.plot === plotIndex) || null;
}

export function countPests(pests) {
  return pests.length;
}

// Aphids multiply onto a neighbouring cropped plot if left alone.
export function pestsSpread(pests, plots, rng) {
  for (const pe of [...pests]) {
    if (pe.kind !== 'aphid' || rng() > 0.3) continue;
    const targets = neighbors(pe.plot).filter(
      (n) => plots[n].crop && !pests.some((q) => q.plot === n),
    );
    if (targets.length > 0) {
      pests.push({ plot: targets[Math.floor(rng() * targets.length)], kind: 'aphid', age: 0 });
    }
  }
}
