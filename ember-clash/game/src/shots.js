'use strict';
/* Shots — deterministic staged scenes for screenshots.
   ?shot=menu|fight|ko|special&seed=N freezes the game on one staged frame
   and sets window.__shotReady once it has been drawn. */

function applyShot(G) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return false;
  const seed = Number(q.get('seed') || String(CFG.SHOT_DEFAULT_SEED));
  G.rng = mulberry32(seed);
  G.shot = shot;
  G.frozen = true;

  const stageFight = (f1hp, f2hp, timerSec) => {
    G.state = 'fight';
    G.round = 1;
    G.timer = timerSec * 60;
    G.f1.reset(430, 1);
    G.f2.reset(850, -1);
    G.f1.hp = f1hp; G.f2.hp = f2hp;
    G.f1.displayHp = f1hp; G.f2.displayHp = f2hp;
    G.f1.meter = 55; G.f2.meter = 40;
  };

  if (shot === 'menu') {
    G.state = 'title';
    G.menuIndex = 0; // CPU mode highlighted
    G.f1.reset(430, 1);
    G.f2.reset(850, -1);
  } else if (shot === 'fight') {
    stageFight(88, 82, 43);
    // Mid-clash: Ember's jab is active, Frost is reeling.
    G.f1.atk = { kind: 'jab', frame: MOVES.jab.startup + 1, hasHit: false, spawned: false };
    G.f1.state = 'attack';
    G.f2.stun = 8;
    G.f2.state = 'hit';
    G.f2.flash = 0; // keep Frost blue: the lean-back pose already sells the hit
    // A fireball already flying across the arena.
    G.projectiles.push({ x: 830, y: 522, vx: 7.5, owner: G.f1, kind: 'ember', dmg: 12, stun: 18, kb: 7, r: 17, life: 200 });
    FX.burst(G.particles, 700, 540, '#ffb347', 14, 3);
  } else if (shot === 'special') {
    stageFight(100, 94, 51);
    // Ember has just cast; the fireball is big and bright mid-flight.
    G.f1.atk = { kind: 'fireball', frame: MOVES.fireball.startup, hasHit: false, spawned: true };
    G.f1.state = 'attack';
    G.projectiles.push({ x: 700, y: 522, vx: 7.5, owner: G.f1, kind: 'ember', dmg: 12, stun: 18, kb: 7, r: 17, life: 200 });
    // Frost leaps to dodge it — clearly mid-air, above the floor, below the gate beam.
    G.f2.y = 530; G.f2.vy = -6; G.f2.onGround = false; G.f2.state = 'jump';
    FX.burst(G.particles, 486, 522, '#ff9d00', 16, 3.5);
    FX.burst(G.particles, 700, 522, '#ffb347', 8, 2);
  } else if (shot === 'ko') {
    G.state = 'matchEnd';
    G.round = 3;
    G.timer = 0;
    G.f1.reset(560, 1);
    G.f2.reset(800, -1);
    G.f1.hp = 64; G.f1.displayHp = 64; G.f1.meter = 80;
    G.f2.hp = 0; G.f2.displayHp = 0;
    G.f1.rounds = 2; G.f2.rounds = 1;
    G.f2.ko = true; G.f2.state = 'ko';
    G.f1.winPose = true; G.f1.state = 'idle';
    G.winner = G.f1;
    FX.burst(G.particles, 800, 600, '#7fd4ff', 20, 4);
  }
  return true;
}
