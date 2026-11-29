// Tidebound Isle's entry point. It owns the renderer and the camera, pumps the frame loop, and wires
// the pieces together: the seeded World, the Player body, the Input, the Tide clock, the HUD, the
// sounds and the particles. Every rule lives in one of those; this file is the stage they stand on.
//
// One URL, four deterministic showcases: ?shot=start|play|low|end&seed=N. When a shot is asked for,
// shots.js poses the scene instead of a title screen, and sets window.__shotReady once painted.

import { WORLD, ISLAND, PLAYER, LOOK, SKY, TIDE, COLORS } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { SoundBoard } from './audio.js';
import { Effects } from './effects.js';
import { Tide } from './tide.js';
import { stageShot, markReady } from './shots.js';
import { HOTBAR, LEAVES, TIDEGLASS, SUNSTONE, SAND, WOOD, isBreakable, isSolid } from './blocks.js';
import { buildAtlas } from './textures.js';

const AIR = 0;

export class Game {
  constructor() {
    const params = new URLSearchParams(window.location.search);
    this.shotMode = params.get('shot');
    const asked = Number(params.get('seed'));
    this.seed = Number.isFinite(asked) && asked !== 0 ? Math.trunc(asked) : 7;

    this.state = 'menu';          // menu | play | win | lose | shot
    this.firstPerson = true;
    this.sunstones = new Map();   // "x,y,z" -> {x, y, z} of every sunstone still in the world
    this.sunCount = 0;
    this.lives = PLAYER.maxLives;
    this.selected = 0;
    this.invuln = 0;
    this.elapsed = 0;
    this.scenicAngle = -2.35;
    this.rewarded = false;
    this.locked = false;
    this.seenSpawned = 0;

    this.atlas = buildAtlas();

    const canvas = document.getElementById('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(SKY.fog, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(SKY.fog, SKY.fogDensity);

    this.camera = new THREE.PerspectiveCamera(LOOK.fov, window.innerWidth / window.innerHeight, LOOK.near, LOOK.far);
    this.camera.rotation.order = 'YXZ';

    this.world = new World(this.seed);
    this.world.texture = this.atlas;
    this.world.generate();

    this.effects = new Effects(this.scene);
    this.sound = new SoundBoard();
    this.hud = new Hud(this.atlas);
    this.spawnPoint = this.safeSpawn();
    this.player = new Player(this.world, this.spawnPoint);

    this.tide = new Tide({
      world: this.world,
      scene: this.scene,
      effects: this.effects,
      sound: this.sound,
      hud: this.hud,
      onWashUp: (...args) => this.registerSunstones(args.length === 1 ? args[0] : args),
      onCrumble: (cell) => this.onRimCrumble(cell),
    });

    this.input = new Input(canvas, {
      onBreak: () => this.breakBlock(),
      onPlace: () => this.placeBlock(),
      onSelect: (index) => this.selectSlot(index),
      onWheel: (dir) => this.selectSlot(this.selected + dir),
      onRestart: () => this.restart(),
      onLockChange: (locked) => this.onLockChange(locked),
      onKey: (code) => this.onKey(code),
    });

    this.buildSky();
    this.buildLights();
    this.bindButtons();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointerdown', () => this.sound.unlock(), { passive: true });

    // The testing hand-hold: everything a smoke test needs to drive the game without a mouse.
    window.__tidebound = this;

    if (this.shotMode !== null) {
      this.startShot(this.shotMode);
    } else {
      this.showTitle();
    }

    this.boundFrame = this.frame.bind(this);
    this.lastFrame = performance.now();
    requestAnimationFrame(this.boundFrame);
  }

  // ---------- the stage ----------

  buildSky() {
    const geometry = new THREE.SphereGeometry(LOOK.far * 0.82, 32, 16);
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(SKY.top) },
        horizonColor: { value: new THREE.Color(SKY.horizon) },
        lowColor: { value: new THREE.Color(SKY.fog) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 lowColor;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = h > 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.62))
            : mix(horizonColor, lowColor, pow(clamp(-h, 0.0, 1.0), 0.5));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(geometry, material);
    dome.renderOrder = -2;
    dome.frustumCulled = false;
    this.skyDome = dome;
    this.scene.add(dome);
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(SKY.horizon, 0x0a1020, 1.05));
    this.scene.add(new THREE.AmbientLight(SKY.ambient, 0.42));

    const sun = new THREE.DirectionalLight(SKY.sun, 1.25);
    sun.position.set(ISLAND.centerX + 46, ISLAND.baseHeight + 74, ISLAND.centerZ - 38);
    sun.target.position.set(ISLAND.centerX, ISLAND.baseHeight - 4, ISLAND.centerZ);
    this.scene.add(sun);
    this.scene.add(sun.target);

    // A cool fill from below, so the island's keel is not a black hole against the sky.
    const fill = new THREE.DirectionalLight(SKY.tide, 0.3);
    fill.position.set(ISLAND.centerX - 40, ISLAND.baseHeight - 60, ISLAND.centerZ + 30);
    this.scene.add(fill);
  }

  bindButtons() {
    const on = (id, action) => {
      const el = document.getElementById(id);
      if (el !== null) el.addEventListener('click', action);
    };
    on('start-btn', () => this.begin());
    on('again-btn', () => this.restart());
    on('retry-btn', () => this.restart());
  }

  // ---------- the flow ----------

  safeSpawn() {
    const candidates = [];
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    // The middle first, then rings around it: the isle's crown is always above the void.
    for (let r = 0; r <= 8; r += 2) {
      for (let step = 0; step < (r === 0 ? 1 : 8); step++) {
        const a = (step / 8) * Math.PI * 2;
        candidates.push([cx + Math.round(Math.cos(a) * r), cz + Math.round(Math.sin(a) * r)]);
      }
    }
    for (const [x, z] of candidates) {
      const y = this.groundAt(x, z);
      if (y !== null) return { x: x + 0.5, y: y + 1.02, z: z + 0.5 };
    }
    return { x: PLAYER.spawn.x, y: PLAYER.spawn.y, z: PLAYER.spawn.z };
  }

  /** The y of the highest solid block in a column, or null when the column is empty air. */
  groundAt(x, z) {
    for (let y = WORLD.sizeY - 2; y >= 1; y--) {
      if (isSolid(this.world.get(x, y, z))) return y;
    }
    return null;
  }

  showTitle() {
    this.state = 'menu';
    this.firstPerson = false;
    this.hud.showHud(false);
    this.hud.showPanel('title');
    this.hud.setLives(this.lives);
    this.hud.setSunstones(this.sunCount);
    this.hud.setActiveSlot(this.selected);
    if (typeof this.tide.pose === 'function') this.tide.pose('low');
    this.scenicCamera(this.scenicAngle);
  }

  scenicCamera(angle = this.scenicAngle) {
    // A low, close three-quarter view: the island fills the frame and the glowing tide ring reads
    // as a ring rather than a line when the title and win screens sit over it.
    const reach = 31;
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    this.scenicAngle = angle;
    this.camera.position.set(cx + Math.cos(angle) * reach, ISLAND.baseHeight + 9, cz + Math.sin(angle) * reach);
    this.camera.lookAt(cx, ISLAND.baseHeight - 4, cz);
    this.firstPerson = false;
  }

  begin() {
    this.sound.unlock();
    this.tide.reset(this.seed * 31 + 7);
    this.rewarded = false;
    this.tide.rewardThisLowTide();
    this.tide.pushHud();

    this.sunstones.clear();
    this.sunCount = 0;
    this.lives = PLAYER.maxLives;
    this.invuln = 1.2;
    this.state = 'play';
    this.firstPerson = true;
    this.spawnPoint = this.safeSpawn();
    this.player.respawn(this.spawnPoint);
    this.player.yaw = this.input.yaw;
    this.player.pitch = this.input.pitch;

    this.hud.hidePanels();
    this.hud.showHud(true);
    this.hud.setSunstones(0);
    this.hud.setLives(this.lives);
    this.hud.setActiveSlot(this.selected);
    this.hud.toast(`GATHER ${PLAYER.sunstonesToWin} SUNSTONES · THE TIDE RETURNS EVERY ${TIDE.cycle}s`, false, 3.6);

    this.input.enabled = true;
    this.input.requestLock();
    this.syncCamera();
  }

  restart() {
    if (this.state === 'play') return;
    // Deliberately keep the world: the blocks you broke and the rim the tide ate are still gone.
    this.input.releaseLock();
    this.hud.hidePanels();
    this.sunstones.clear();
    this.seenSpawned = 0;
    this.begin();
  }

  onLockChange(locked) {
    this.locked = locked;
    if (this.state === 'play') this.input.enabled = true;
  }

  onKey(code) {
    if (code === 'Escape' && this.state === 'play') this.input.releaseLock();
  }

  // ---------- sunstones ----------

  registerSunstones(payload) {
    const cells = normalizeCells(payload);
    if (cells === null) {
      // No usable payload: trust the world and find every sunstone that is in it.
      for (let y = 0; y < WORLD.sizeY; y++) {
        for (let z = 0; z < WORLD.sizeZ; z++) {
          for (let x = 0; x < WORLD.sizeX; x++) {
            if (this.world.get(x, y, z) === SUNSTONE) {
              this.sunstones.set(cellKey(x, y, z), { x, y, z });
            }
          }
        }
      }
      return [...this.sunstones.values()];
    }
    for (const cell of cells) {
      if (this.world.get(cell.x, cell.y, cell.z) !== SUNSTONE) continue;
      this.sunstones.set(cellKey(cell.x, cell.y, cell.z), cell);
    }
    return cells;
  }

  /** Re-register any sunstone the tide spawned that the callback did not name. */
  syncSunstones() {
    if (this.sunstones.size === 0) {
      this.registerSunstones(undefined);
      return;
    }
    for (let y = 0; y < WORLD.sizeY; y++) {
      for (let z = 0; z < WORLD.sizeZ; z++) {
        for (let x = 0; x < WORLD.sizeX; x++) {
          if (this.world.get(x, y, z) === SUNSTONE) {
            const key = cellKey(x, y, z);
            if (!this.sunstones.has(key)) this.sunstones.set(key, { x, y, z });
          }
        }
      }
    }
  }

  onRimCrumble(cell) {
    const c = normalizeCell(cell);
    if (c === null) return;
    const key = cellKey(c.x, c.y, c.z);
    if (this.sunstones.delete(key) && this.state === 'play') {
      this.hud.toast('A SUNSTONE FELL INTO THE VOID', true, 2.2);
    }
  }

  // ---------- the hand ----------

  selectSlot(index) {
    const n = HOTBAR.length;
    this.selected = ((index % n) + n) % n;
    this.hud.setActiveSlot(this.selected);
    if (this.sound.ready) this.sound.click();
  }

  /**
   * The block the eye is on: {cell, normal, id}. The world's raycast decides the shape of its hit;
   * everything here normalises it so the hand never has to care.
   */
  rayHit() {
    if (this.state !== 'play' && this.state !== 'shot') return null;
    if (typeof this.world.raycast !== 'function') return null;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const origin = new THREE.Vector3(this.camera.position.x, this.camera.position.y, this.camera.position.z);
    const hit = this.world.raycast(origin, dir, PLAYER.reach);
    if (hit === null || hit === undefined) return null;
    const cell = normalizeCell(hit);
    if (cell === null) return null;
    const normal = normalizeNormal(hit, dir);
    return { cell, normal, id: this.world.get(cell.x, cell.y, cell.z) };
  }

  breakBlock() {
    if (this.state !== 'play') return;
    const hit = this.rayHit();
    if (hit === null) return;
    if (!isBreakable(hit.id)) return;

    if (hit.id === SUNSTONE) {
      this.collectSunstone(hit.cell);
      return;
    }

    this.world.breakBlock(hit.cell.x, hit.cell.y, hit.cell.z);
    this.sound.breakBlock(blockSoundKind(hit.id));
    this.effects.spawnBurst(
      hit.cell.x + 0.5,
      hit.cell.y + 0.5,
      hit.cell.z + 0.5,
      hit.id === TIDEGLASS ? COLORS.tideglass : 0xa6a196,
      10,
      2.6,
    );
  }

  collectSunstone(cell) {
    this.world.breakBlock(cell.x, cell.y, cell.z);
    this.sunstones.delete(cellKey(cell.x, cell.y, cell.z));
    this.sunCount += 1;
    this.hud.setSunstones(this.sunCount);
    this.sound.pickup();
    this.effects.spawnBurst(cell.x + 0.5, cell.y + 0.7, cell.z + 0.5, COLORS.sunstone, 26, 3.4, 1.8);
    if (this.sunCount >= PLAYER.sunstonesToWin) {
      this.win();
    } else {
      this.hud.toast(`${this.sunCount} / ${PLAYER.sunstonesToWin} SUNSTONES`, false, 1.8);
    }
  }

  placeBlock() {
    if (this.state !== 'play') return;
    const hit = this.rayHit();
    if (hit === null) return;
    const block = HOTBAR[this.selected];
    if (block === undefined) return;

    const target = {
      x: hit.cell.x + hit.normal.x,
      y: hit.cell.y + hit.normal.y,
      z: hit.cell.z + hit.normal.z,
    };
    if (!this.world.inBounds(target.x, target.y, target.z)) return;
    const there = this.world.get(target.x, target.y, target.z);
    if (isSolid(there) || there !== AIR) return;
    if (this.playerOverlaps(target)) return;

    const placed = this.world.placeBlock(target.x, target.y, target.z, block);
    if (placed === false) return;
    this.sound.placeBlock();
  }

  /** Would a block in this cell be inside the player's body? */
  playerOverlaps(cell) {
    const r = PLAYER.radius + 0.06;
    const p = this.player.pos;
    return (
      p.x + r > cell.x && p.x - r < cell.x + 1
      && p.z + r > cell.z && p.z - r < cell.z + 1
      && p.y + PLAYER.height > cell.y && p.y - 0.02 < cell.y + 1
    );
  }

  // ---------- outcomes ----------

  win() {
    if (this.state !== 'play') return;
    this.state = 'win';
    this.input.enabled = false;
    this.input.releaseLock();
    this.hud.setSunstones(this.sunCount);
    this.hud.setWinStats(this.sunCount, this.lives);
    this.hud.showPanel('win');
    this.sound.win();
  }

  loseLife() {
    if (this.state !== 'play' || this.invuln > 0) return;
    this.lives -= 1;
    this.hud.setLives(Math.max(0, this.lives));
    this.sound.hurt();
    this.invuln = 2;
    if (this.lives <= 0) {
      this.state = 'lose';
      this.input.enabled = false;
      this.input.releaseLock();
      this.hud.setLoseStats(this.sunCount);
      this.hud.showPanel('lose');
      this.sound.lose();
      return;
    }
    this.player.respawn(this.spawnPoint);
    this.hud.toast(`${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, true, 2.4);
    this.syncCamera();
  }

  // ---------- the frame ----------

  frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.boundFrame);
  }

  update(dt) {
    this.elapsed += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.hud.tickToast(dt);
    if (this.skyDome !== undefined) this.skyDome.position.copy(this.camera.position);

    if (this.state === 'play') {
      this.player.yaw = this.input.yaw;
      this.player.pitch = this.input.pitch;
      this.player.update(dt, this.input.enabled ? this.input.intent() : IDLE_INTENT);
      this.tide.update(dt, this.player, this.elapsed);

      if (this.tide.spawned !== this.seenSpawned) {
        this.seenSpawned = this.tide.spawned;
        this.syncSunstones();
      }
      this.tide.glitterSunstones([...this.sunstones.values()], dt);

      if (this.world.changed) {
        this.world.refreshMeshes(this.scene);
        this.world.changed = false;
      }
      if (this.player.fellInVoid || this.player.pos.y < PLAYER.voidY) this.loseLife();
      this.syncCamera();
    } else if (this.state === 'menu' || this.state === 'shot') {
      if (this.state === 'menu') {
        this.scenicAngle += dt * 0.04;
        this.scenicCamera(this.scenicAngle);
      }
      if (typeof this.tide.poseVisuals === 'function') this.tide.poseVisuals(this.elapsed);
    }

    this.effects.update(dt);
  }

  syncCamera() {
    if (!this.firstPerson) return;
    const eye = this.player.cameraState();
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ');
  }

  startShot(mode) {
    this.state = 'shot';
    this.firstPerson = false;
    stageShot(this, mode);
    this.world.refreshMeshes(this.scene);
    if (typeof this.hud.setActiveSlot === 'function') this.hud.setActiveSlot(this.selected);
    markReady();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
  }
}

const IDLE_INTENT = { x: 0, z: 0, jump: false, run: false, any: false };

function cellKey(x, y, z) {
  return `${x},${y},${z}`;
}

/** Accept {x,y,z}, [x,y,z], a Vector3, or a hit that wraps one of those in .cell / .block. */
function normalizeCell(value) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value) && value.length >= 3) {
    return { x: Math.floor(value[0]), y: Math.floor(value[1]), z: Math.floor(value[2]) };
  }
  if (typeof value.x === 'number' && typeof value.y === 'number' && typeof value.z === 'number') {
    return { x: Math.floor(value.x), y: Math.floor(value.y), z: Math.floor(value.z) };
  }
  if (value.cell !== undefined) return normalizeCell(value.cell);
  if (value.block !== undefined) return normalizeCell(value.block);
  if (value.position !== undefined) return normalizeCell(value.position);
  return null;
}

function normalizeCells(payload) {
  if (payload === null || payload === undefined) return null;
  if (Array.isArray(payload)) {
    if (payload.length === 0) return [];
    if (payload.length >= 3 && payload.every((n) => typeof n === 'number')) {
      const one = normalizeCell(payload);
      return one === null ? null : [one];
    }
    const cells = payload.map(normalizeCell).filter((c) => c !== null);
    return cells.length > 0 ? cells : null;
  }
  if (payload.cells !== undefined) return normalizeCells(payload.cells);
  const one = normalizeCell(payload);
  return one === null ? null : [one];
}

function normalizeNormal(hit, dir) {
  const raw = hit.normal ?? hit.n ?? hit.faceNormal;
  const n = raw === undefined ? null : normalizeCell(raw);
  if (n !== null) {
    const v = { x: Math.sign(n.x), y: Math.sign(n.y), z: Math.sign(n.z) };
    if (v.x !== 0 || v.y !== 0 || v.z !== 0) return v;
  }
  if (hit.axis === 'x' || hit.axis === 'y' || hit.axis === 'z') {
    const sign = Math.sign(hit.axisSign ?? -dir[hit.axis]) || 1;
    return { x: hit.axis === 'x' ? sign : 0, y: hit.axis === 'y' ? sign : 0, z: hit.axis === 'z' ? sign : 0 };
  }
  // Last resort: the face the ray most directly hits, opposite the ray's dominant axis.
  const ax = Math.abs(dir.x);
  const ay = Math.abs(dir.y);
  const az = Math.abs(dir.z);
  if (ax >= ay && ax >= az) return { x: -Math.sign(dir.x), y: 0, z: 0 };
  if (ay >= az) return { x: 0, y: -Math.sign(dir.y), z: 0 };
  return { x: 0, y: 0, z: -Math.sign(dir.z) };
}

function blockSoundKind(id) {
  if (id === SAND) return 'sand';
  if (id === WOOD || id === LEAVES) return 'wood';
  return 'stone';
}

// The game runs itself. Nothing to do but open the page.
const game = new Game();
export default game;
