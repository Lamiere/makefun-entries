// STELLAR DRIFT — simulation systems. Pure logic, no rendering, no network.
// All numbers are tuned so a careful pilot can finish leg 7; a reckless
// pilot runs out of fuel or hull first.

import {
  STAR_SYSTEMS, PLANETS, ALIEN_SPECIES, MISSIONS, HAZARDS,
  SHIP_CLASSES, UPGRADES, RESOURCES,
} from "./data.js";

export const FEATS = [
  { id: "f1",  name: "First Slingshot",   description: "Use a gravity assist once." },
  { id: "f2",  name: "Five Systems",      description: "Visit 5 different star systems." },
  { id: "f3",  name: "Crystal Hundred",   description: "Collect 100 crystal in total." },
  { id: "f4",  name: "Full Tank",         description: "Hold 200 fuel at once." },
  { id: "f5",  name: "Cartographer",      description: "Scan 12 planets." },
  { id: "f6",  name: "First Contact",     description: "Meet an alien species." },
  { id: "f7",  name: "Storm Survivor",    description: "Survive a solar storm." },
  { id: "f8",  name: "Pirate Survivor",   description: "Survive a pirate ambush." },
  { id: "f9",  name: "Artifact Hunter",   description: "Collect 3 artifacts." },
  { id: "f10", name: "Speed Demon",       description: "Reach speed 300 in one slingshot." },
  { id: "f11", name: "Close Shave",       description: "Slingshot inside 1.0x planet radius and live." },
  { id: "f12", name: "Seven Systems",     description: "Visit 7 different star systems." },
  { id: "f13", name: "All Systems",       description: "Visit all 12 star systems." },
  { id: "f14", name: "Deep Water",        description: "Collect 100 water in total." },
  { id: "f15", name: "Rich Pilot",        description: "Hold 1000 credits at once." },
  { id: "f16", name: "Old Friends",       description: "Meet 3 different alien species." },
  { id: "f17", name: "Leg Five",          description: "Complete leg 5 of the journey." },
  { id: "f18", name: "Gate Reached",      description: "Reach the Gate planet in Andromeda." },
  { id: "f19", name: "Boss Down",         description: "Defeat the Warden at the Gate." },
  { id: "f20", name: "Homecoming",        description: "Finish leg 7 and return to Sol." },
];

export function planetById(id) {
  return PLANETS.find((p) => p.id === id) || null;
}

export function systemById(id) {
  return STAR_SYSTEMS.find((s) => s.id === id) || null;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function dailySeed() {
  const d = new Date();
  const s = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

// Titik spawn yang aman: pilih titik luncur yang bersih dari semua planet
// di sistem awal, supaya kapal tidak pernah mulai di dalam cincin bahaya
// slingshot. Offset deterministik; yang pertama lolos semua planet menang.
function safeSpawn(home) {
  const offsets = [
    [0, -150], [-150, 0], [0, 150], [150, 0],
    [-110, -110], [110, -110], [-110, 110], [110, 110],
    [0, -220], [-220, 0], [0, 220], [220, 0],
  ];
  for (const [dx, dy] of offsets) {
    const x = home.x + dx;
    const y = home.y + dy;
    let clear = true;
    for (const p of PLANETS) {
      if (p.systemId !== "sol") continue;
      if (dist(x, y, p.x, p.y) <= p.radius * 1.5 + 20) { clear = false; break; }
    }
    if (clear) return { x, y };
  }
  return { x: home.x, y: home.y - 220 };
}

export function createState(shipClassId, mode = "story") {
  const cls = SHIP_CLASSES.find((c) => c.id === shipClassId) || SHIP_CLASSES[0];
  const home = systemById("sol");
  const spawn = safeSpawn(home);
  return {
    mode,
    seed: mode === "daily" ? dailySeed() : 0,
    ship: {
      x: spawn.x, y: spawn.y, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: cls.fuel, maxFuel: cls.fuel,
      hull: cls.hull, maxHull: cls.hull,
      oxygen: 100, crew: 4, credits: 150, speed: cls.speed,
    },
    shipClassId: cls.id,
    upgrades: [],
    currentSystem: "sol",
    systemsVisited: ["sol"],
    discovered: [],
    speciesMet: [],
    log: [`Launched from Meridian Station. Leg 1 of 7: reach Aurelia.`],
    missionsDone: [],
    feats: [],
    medals: [],
    cargo: { fuel: 0, oxygen: 0, water: 0, food: 0, iron: 0, crystal: 0, data: 0, artifact: 0 },
    totals: { fuel: 0, crystal: 0, water: 0, artifacts: 0, scans: 0, slingshots: 0 },
    leg: 1,
    time: 0,
    bossDefeated: false,
    won: false,
    gameOver: false,
    lastSlingshot: null,
    hazardCooldown: 0,
    hazardsSurvived: { solar: false, asteroid: false, pirates: false },
  };
}

export function hasUpgrade(state, id) {
  return state.upgrades.includes(id);
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || hasUpgrade(state, id) || state.ship.credits < up.cost) return false;
  state.ship.credits -= up.cost;
  state.upgrades.push(id);
  if (id === "u1") { state.ship.maxFuel += 80; state.ship.fuel += 80; }
  if (id === "u2") { state.ship.maxHull += 40; state.ship.hull += 40; }
  state.log.push(`Installed upgrade: ${up.name}.`);
  return true;
}

// Hook utama: gravity assist. Melintas di cincin 0.9x..1.5x radius planet:
// makin dekat makin banyak fuel + kecepatan. Di bawah 0.9x radius: hull rusak.
export function slingshot(state, planet) {
  const s = state.ship;
  const d = dist(s.x, s.y, planet.x, planet.y);
  const band = planet.radius * 1.5;
  const danger = planet.radius * 0.9;
  if (d >= band) {
    // Leaving the assist band resets the planet, so a fresh approach
    // later counts as a new slingshot instead of being blocked forever.
    if (state.lastSlingshot === planet.id) state.lastSlingshot = null;
    return null;
  }
  // Satu hit per pendekatan: begitu sebuah planet sudah menyerempet atau
  // memberi assist, ia diam sampai kapal keluar dari band lalu kembali.
  // Tanpa penjaga ini, scrape memberi damage tiap frame (~360 hull/detik).
  if (state.lastSlingshot === planet.id) return null;
  if (d < danger) {
    state.lastSlingshot = planet.id;
    const dmg = Math.round(6 + (danger - d) * 0.4);
    s.hull = Math.max(0, s.hull - dmg);
    state.log.push(`Too close to ${planet.name}! Hull scraped: -${dmg}.`);
    if (s.hull <= 0) { state.gameOver = true; state.log.push("Hull breached. The drift ends here."); }
    return { type: "scrape", damage: dmg };
  }
  const closeness = 1 - (d - danger) / (band - danger); // 0..1, 1 = closest safe pass
  let fuelGain = Math.round(6 + closeness * 14);
  if (hasUpgrade(state, "u8")) fuelGain = Math.round(fuelGain * 1.5);
  s.fuel = Math.min(s.maxFuel, s.fuel + fuelGain);
  const boost = 40 + closeness * 90;
  const speed = Math.hypot(s.vx, s.vy) || 1;
  s.vx += (s.vx / speed) * boost * 0.016;
  s.vy += (s.vy / speed) * boost * 0.016;
  state.totals.slingshots += 1;
  state.totals.fuel += fuelGain;
  state.lastSlingshot = planet.id;
  state.log.push(`Slingshot around ${planet.name}! +${fuelGain} fuel, speed up.`);
  if (closeness > 0.85) awardFeat(state, "f11");
  const newSpeed = Math.hypot(s.vx, s.vy);
  if (newSpeed >= 300) awardFeat(state, "f10");
  return { type: "assist", fuel: fuelGain, boost };
}

export function scan(state, planetId) {
  const planet = planetById(planetId);
  if (!planet || state.discovered.includes(planetId)) return null;
  const range = hasUpgrade(state, "u4") ? 320 : 160;
  if (dist(state.ship.x, state.ship.y, planet.x, planet.y) > range) return null;
  state.discovered.push(planetId);
  state.totals.scans += 1;
  state.cargo.data += 5;
  state.log.push(`Scanned ${planet.name}: ${planet.fact}`);
  checkMissions(state);
  return planet;
}

export function dock(state, planetId) {
  const planet = planetById(planetId);
  if (!planet) return null;
  if (dist(state.ship.x, state.ship.y, planet.x, planet.y) > planet.radius + 30) return null;
  let mined = [];
  let mult = hasUpgrade(state, "u7") ? 1.5 : 1;
  for (const r of planet.resources) {
    const amt = Math.round(r.amount * mult);
    state.cargo[r.type] = (state.cargo[r.type] || 0) + amt;
    if (r.type === "fuel") state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + amt);
    if (r.type === "oxygen") state.ship.oxygen = Math.min(100, state.ship.oxygen + amt);
    if (r.type === "crystal") state.totals.crystal += amt;
    if (r.type === "water") state.totals.water += amt;
    if (r.type === "artifact") state.totals.artifacts += amt;
    mined.push(`${amt} ${r.type}`);
  }
  state.log.push(`Docked at ${planet.name}. Mined: ${mined.join(", ")}.`);
  // Chance meeting: every docked planet may host a species.
  const idx = (state.totals.scans + planet.name.length) % ALIEN_SPECIES.length;
  const sp = ALIEN_SPECIES[idx];
  if (!state.speciesMet.includes(sp.id) && state.discovered.length >= 2) {
    state.speciesMet.push(sp.id);
    state.log.push(`First contact: ${sp.name}! Counter: ${sp.counter}.`);
  }
  checkMissions(state);
  return mined;
}

export function applyHazard(state, hazardId) {
  const hz = HAZARDS.find((h) => h.id === hazardId);
  if (!hz || state.hazardCooldown > 0) return null;
  const s = state.ship;
  if (hazardId === "solar") { s.oxygen = Math.max(0, s.oxygen - 15); s.hull = Math.max(0, s.hull - 5); }
  if (hazardId === "asteroid") { s.hull = Math.max(0, s.hull - 12); s.fuel = Math.max(0, s.fuel - 5); }
  if (hazardId === "pirates") { s.credits = Math.max(0, s.credits - 80); s.hull = Math.max(0, s.hull - 8); }
  state.hazardCooldown = 20;
  state.log.push(`Hazard: ${hz.name}. ${hz.effect}.`);
  if (s.hull <= 0 || s.oxygen <= 0) { state.gameOver = true; state.log.push("Ship lost."); }
  else { state.hazardsSurvived[hazardId] = true; }
  checkMissions(state);
  return hz;
}

export function awardFeat(state, id) {
  if (state.feats.includes(id)) return false;
  const f = FEATS.find((x) => x.id === id);
  if (!f) return false;
  state.feats.push(id);
  state.log.push(`Feat unlocked: ${f.name}.`);
  const n = state.feats.length;
  if (n >= 7 && !state.medals.includes("bronze")) state.medals.push("bronze");
  if (n >= 14 && !state.medals.includes("silver")) state.medals.push("silver");
  if (n >= 20 && !state.medals.includes("gold")) state.medals.push("gold");
  return true;
}

export function checkFeats(state) {
  const t = state.totals;
  const s = state.ship;
  if (t.slingshots >= 1) awardFeat(state, "f1");
  if (state.systemsVisited.length >= 5) awardFeat(state, "f2");
  if (t.crystal >= 100) awardFeat(state, "f3");
  if (s.fuel >= 200) awardFeat(state, "f4");
  if (t.scans >= 12) awardFeat(state, "f5");
  if (state.speciesMet.length >= 1) awardFeat(state, "f6");
  if (t.water >= 100) awardFeat(state, "f14");
  if (s.credits >= 1000) awardFeat(state, "f15");
  if (state.speciesMet.length >= 3) awardFeat(state, "f16");
  if (state.leg >= 5) awardFeat(state, "f17");
  if (state.systemsVisited.length >= 7) awardFeat(state, "f12");
  if (state.systemsVisited.length >= 12) awardFeat(state, "f13");
  if (t.artifacts >= 3) awardFeat(state, "f9");
  if (state.hazardsSurvived.solar) awardFeat(state, "f7");
  if (state.hazardsSurvived.pirates) awardFeat(state, "f8");
  if (state.discovered.includes("gate")) awardFeat(state, "f18");
  if (state.bossDefeated) awardFeat(state, "f19");
  if (state.won) awardFeat(state, "f20");
  return state.feats.length;
}

export function checkMissions(state) {
  const t = state.totals;
  const s = state.ship;
  const done = (id) => {
    if (!state.missionsDone.includes(id)) {
      const m = MISSIONS.find((x) => x.id === id);
      state.missionsDone.push(id);
      s.credits += m.reward;
      state.log.push(`Mission complete: ${m.title} (+${m.reward} credits).`);
    }
  };
  if (t.scans >= 3) done("m1");
  if (t.fuel >= 50) done("m2");
  if (state.systemsVisited.length >= 7) done("m3");
  if (state.speciesMet.length >= 1) done("m4");
  if (state.hazardsSurvived.solar) done("m5");
  if (t.crystal >= 100) done("m6");
  if (t.scans >= 12) done("m7");
  if (state.discovered.includes("gate")) done("m8");
  if (t.water >= 100) done("m9");
  if (state.hazardsSurvived.pirates) done("m10");
  if (t.artifacts >= 3) done("m11");
  if (s.fuel >= 200) done("m12");
  if (state.speciesMet.length >= 3) done("m13");
  if (state.leg >= 5) done("m14");
  if (state.won) done("m15");
  return state.missionsDone.length;
}

// Arc: 7 legs. Each leg is a destination system. Leg 7 ends at the Gate,
// where the Warden (final encounter) waits; beating it and returning to
// Sol wins the game.
export const LEG_TARGETS = ["aurelia", "kepler", "vega", "orion", "lyra", "hydra", "andromeda"];

export function nextLeg(state) {
  const target = LEG_TARGETS[state.leg - 1];
  if (state.currentSystem !== target) return false;
  if (state.leg === 7) {
    // Final encounter at the Gate: the Warden demands 3 artifacts.
    if (!state.bossDefeated) {
      if (state.totals.artifacts >= 3) {
        state.bossDefeated = true;
        state.log.push("The Warden accepts your artifacts and opens the way home.");
      } else {
        state.log.push("The Warden blocks the Gate. It wants 3 artifacts.");
        return false;
      }
    }
    state.leg = 7;
    state.log.push("Leg 7 complete. Fly home to Sol to finish the journey.");
    return true;
  }
  state.leg += 1;
  state.log.push(`Leg ${state.leg} of 7: reach ${systemById(LEG_TARGETS[state.leg - 1]).name}.`);
  checkFeats(state);
  checkMissions(state);
  return true;
}

export function enterSystem(state, systemId) {
  const sys = systemById(systemId);
  if (!sys) return false;
  state.currentSystem = systemId;
  if (!state.systemsVisited.includes(systemId)) {
    state.systemsVisited.push(systemId);
    state.log.push(`Entered ${sys.name} system. ${sys.description}`);
  }
  // Returning home after the boss is beaten wins the game.
  if (systemId === "sol" && state.bossDefeated && state.leg === 7) {
    state.won = true;
    state.log.push("Homecoming! The drift is over — you made it back to Sol.");
    checkFeats(state);
    checkMissions(state);
  }
  return true;
}

export function update(state, input, dt) {
  if (state.gameOver || state.won) return state;
  const s = state.ship;
  state.time += dt;
  if (state.hazardCooldown > 0) state.hazardCooldown -= dt;
  const turnRate = 2.4 * dt;
  if (input.left) s.angle -= turnRate;
  if (input.right) s.angle += turnRate;
  if (input.thrust && s.fuel > 0) {
    const thrust = 90 * s.speed * dt;
    s.vx += Math.cos(s.angle) * thrust;
    s.vy += Math.sin(s.angle) * thrust;
    s.fuel = Math.max(0, s.fuel - 0.8 * dt);
  }
  if (input.brake) { s.vx *= 0.94; s.vy *= 0.94; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // Oxygen drains slowly; faster while thrusting.
  s.oxygen = Math.max(0, s.oxygen - (hasUpgrade(state, "u6") ? 0.06 : 0.12) * dt);
  if (s.oxygen <= 0) { state.gameOver = true; state.log.push("Oxygen depleted."); return state; }
  // Random hazard events: the drift is not safe. About one event every
  // half minute of flight, picked by the system the ship is in.
  if (state.hazardCooldown <= 0 && state.time > 25 && Math.random() < dt * 0.03) {
    const bySystem = { phoenix: "solar", vega: "pirates", cygnus: "pirates", draco: "asteroid", kepler: "asteroid" };
    const pick = bySystem[state.currentSystem] || ["solar", "asteroid", "pirates"][Math.floor(Math.random() * 3)];
    applyHazard(state, pick);
    if (state.gameOver) return state;
  }
  // Slingshot check against every planet in the current system.
  for (const p of PLANETS) {
    if (p.systemId !== state.currentSystem) continue;
    slingshot(state, p);
    if (state.gameOver) return state;
  }
  if (input.scan && input.scanTarget) scan(state, input.scanTarget);
  if (input.dockTarget) dock(state, input.dockTarget);
  checkFeats(state);
  return state;
}
