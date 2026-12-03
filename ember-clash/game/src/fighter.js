'use strict';
/* Fighter — one combatant: physics, state, attacks, damage. */

class Fighter {
  constructor(kind, x, facing) {
    this.kind = kind;
    this.def = FIGHTER_DEFS[kind];
    this.x = x;
    this.y = CFG.FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;          // 1 = faces right, -1 = faces left
    this.onGround = true;
    this.hp = CFG.MAX_HP;
    this.meter = 0;
    this.rounds = 0;
    this.state = 'idle';           // idle | walk | jump | crouch | attack | hit | block | ko | win
    this.stun = 0;
    this.atk = null;               // { kind, frame, hasHit, spawned }
    this.pendingProjectile = false;
    this.blocking = false;
    this.crouching = false;
    this.ko = false;
    this.winPose = false;
    this.walkCycle = 0;
    this.flash = 0;                // white flash frames after a hit
    this.displayHp = CFG.MAX_HP;   // lags behind hp for the draining bar
  }

  reset(x, facing) {
    this.x = x; this.y = CFG.FLOOR_Y;
    this.vx = 0; this.vy = 0; this.facing = facing;
    this.onGround = true; this.hp = CFG.MAX_HP; this.meter = 0;
    this.state = 'idle'; this.stun = 0; this.atk = null;
    this.pendingProjectile = false; this.blocking = false;
    this.crouching = false; this.ko = false; this.winPose = false;
    this.flash = 0; this.displayHp = CFG.MAX_HP;
  }

  height() { return this.crouching ? CFG.CROUCH_H : CFG.FIGHTER_H; }

  hurtbox() {
    const h = this.height();
    return { x: this.x - CFG.FIGHTER_W / 2, y: this.y - h, w: CFG.FIGHTER_W, h };
  }

  startAttack(kind) {
    const m = MOVES[kind];
    if (kind === 'fireball') this.meter -= m.cost;
    this.atk = { kind, frame: 0, hasHit: false, spawned: false };
    this.state = 'attack';
    this.vx = 0;
  }

  /* Apply one hit. Returns 'hit' or 'block'. */
  takeHit(move, fromX) {
    const dir = this.x < fromX ? -1 : 1;
    if (this.blocking && this.onGround) {
      this.hp = Math.max(1, this.hp - CFG.CHIP_DAMAGE);
      this.vx = dir * 2.2;
      this.meter = Math.min(CFG.MAX_METER, this.meter + 2);
      this.state = 'block';
      this.flash = 4;
      return 'block';
    }
    this.hp = Math.max(0, this.hp - move.dmg);
    this.stun = move.stun;
    this.vx = dir * move.kb;
    this.meter = Math.min(CFG.MAX_METER, this.meter + 4);
    this.atk = null;
    this.state = 'hit';
    this.flash = 7;
    if (this.hp <= 0) {
      this.ko = true;
      this.state = 'ko';
      this.stun = 0;
      this.vy = -6;
      this.onGround = false; // let gravity bring the body back to the floor
    }
    return 'hit';
  }

  physics() {
    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) {
      this.vy += CFG.GRAVITY;
      if (this.y >= CFG.FLOOR_Y) { this.y = CFG.FLOOR_Y; this.vy = 0; this.onGround = true; }
    }
    if (this.x < CFG.MIN_X) this.x = CFG.MIN_X;
    if (this.x > CFG.MAX_X) this.x = CFG.MAX_X;
  }

  update(inp, opp) {
    if (this.flash > 0) this.flash--;
    if (this.displayHp > this.hp) this.displayHp = Math.max(this.hp, this.displayHp - 0.6);
    if (this.ko || this.winPose) { this.physics(); this.vx *= 0.86; return; }

    // Face the opponent whenever free.
    if (!this.atk) this.facing = opp.x >= this.x ? 1 : -1;

    if (this.stun > 0) {
      this.stun--;
      this.vx *= 0.86;
      this.state = 'hit';
      this.physics();
      return;
    }

    if (this.atk) {
      const m = MOVES[this.atk.kind];
      this.atk.frame++;
      if (this.atk.kind === 'fireball' && !this.atk.spawned && this.atk.frame >= m.startup) {
        this.atk.spawned = true;
        this.pendingProjectile = true;
      }
      if (this.atk.frame >= m.startup + m.active + m.recover) this.atk = null;
      this.physics();
      return;
    }

    this.blocking = false;
    this.crouching = false;
    if (inp.down && this.onGround) {
      this.crouching = true;
      this.blocking = true;
      this.vx = 0;
      this.state = 'crouch';
    } else {
      let moving = false;
      if (inp.left) { this.vx = -CFG.WALK_SPEED; moving = true; }
      else if (inp.right) { this.vx = CFG.WALK_SPEED; moving = true; }
      else this.vx = 0;
      if (moving && this.onGround) { this.state = 'walk'; this.walkCycle += 1; }
      else if (this.onGround) this.state = 'idle';
      else this.state = 'jump';
    }

    if (inp.jump && this.onGround) {
      this.vy = CFG.JUMP_V;
      this.onGround = false;
      this.state = 'jump';
    }
    if (inp.punch) this.startAttack(this.onGround ? 'jab' : 'air');
    else if (inp.kick) this.startAttack(this.onGround ? 'kick' : 'air');
    else if (inp.fireball && this.meter >= MOVES.fireball.cost) this.startAttack('fireball');

    this.physics();
  }
}
