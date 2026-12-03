'use strict';
/* AI — a simple CPU opponent: close in, strike in range, block sometimes. */

function aiInput(me, opp, rng) {
  const inp = { left: false, right: false, down: false, jump: false, punch: false, kick: false, fireball: false };
  if (me.ko || me.winPose || me.stun > 0 || me.atk) return inp;
  const dist = Math.abs(opp.x - me.x);
  const dir = opp.x > me.x ? 1 : -1;

  // Sometimes block an incoming attack.
  if (opp.atk && dist < 150 && rng() < 0.3) { inp.down = true; return inp; }
  // Sometimes block a projectile from afar.
  if (opp.atk && opp.atk.kind === 'fireball' && dist > 200 && rng() < 0.35) { inp.down = true; return inp; }

  if (dist > 105) {
    if (dir > 0) inp.right = true; else inp.left = true;
    if (dist > 420 && me.meter >= MOVES.fireball.cost && rng() < 0.03) inp.fireball = true;
    if (rng() < 0.004) inp.jump = true;
    if (dist > 260 && rng() < 0.002) inp.jump = true; // hop forward now and then
  } else {
    const r = rng();
    if (r < 0.34) inp.punch = true;
    else if (r < 0.58) inp.kick = true;
    else if (r < 0.68) inp.down = true;              // hold block a beat
    else if (r < 0.74 && me.meter >= MOVES.fireball.cost) inp.fireball = true;
    else if (r < 0.78) inp.jump = true;
    else if (r < 0.84) { if (dir > 0) inp.left = true; else inp.right = true; } // step back
  }
  return inp;
}
