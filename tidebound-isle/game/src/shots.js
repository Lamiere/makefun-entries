// The deterministic showcase scenes behind ?shot=start|play|low|end&seed=N. Each one poses a fixed
// world and camera, then sets window.__shotReady once the canvas has drawn, so a screenshot tool
// can wait for it instead of guessing at a timeout. Nothing here runs in a normal game.

import { ISLAND, PLAYER } from './config.js';
import { STONE, WOOD, TIDEGLASS, SUNSTONE, SAND } from './blocks.js';

function isSand(id) {
  return id === SAND;
}

/**
 * Stage one of the four showcase scenes.
 * @param {object} game the running Game
 * @param {'start'|'play'|'low'|'end'} mode
 */
export function stageShot(game, mode) {
  const { world, player, tide, hud } = game;

  if (mode === 'start') {
    game.state = 'shot';
    hud.showHud(false);
    hud.showPanel('title');
    tide.pose('low');
    game.scenicCamera();
    game.firstPerson = false;
    return;
  }

  if (mode === 'play') {
    game.state = 'shot';
    hud.hidePanels();
    hud.showHud(true);
    hud.setSunstones(3);
    hud.setLives(3);

    // Pose the tide at its height, with the rim already chewed back and regrown with tideglass.
    tide.pose('high');
    for (let i = 0; i < 34; i++) tide.crumbleBurst(null);
    tide.sproutTideglass(8);
    tide.washUpSunstones(3);

    // The player is standing on a plank bridge they built out over the eaten rim, one sunstone
    // waiting at its end: the very loop the game asks for, in one frame.
    const angle = -0.78;
    const outX = Math.cos(angle);
    const outZ = Math.sin(angle);
    const startX = Math.floor(ISLAND.centerX + outX * 12);
    const startZ = Math.floor(ISLAND.centerZ + outZ * 12);
    const deckY = world.heightAt(startX, startZ) + 1;
    for (let i = 0; i <= 7; i++) {
      const bx = Math.floor(startX + outX * i);
      const bz = Math.floor(startZ + outZ * i);
      world.set(bx, deckY, bz, WOOD);
      if (i === 7) {
        for (let d = 1; d <= 5; d++) world.set(bx, deckY - d, bz, WOOD);
        world.set(bx, deckY + 1, bz, SUNSTONE);
      }
    }
    // Two tideglass blocks on a step beside the bridge head, clear of the camera's line.
    world.set(startX - 2, deckY + 1, startZ + 2, TIDEGLASS);
    world.set(startX - 2, deckY, startZ + 2, STONE);

    // A 3/4 view of the whole isle: the tide ring, the chewed rim, the bridge and the HUD at once.
    game.camera.position.set(ISLAND.centerX + 18.5, 27.5, ISLAND.centerZ - 18.5);
    game.camera.lookAt(ISLAND.centerX + 4.3, 14, ISLAND.centerZ - 4.3);
    game.firstPerson = false;

    hud.setTide({ level: 1, phase: 'high', secondsLeft: 26, danger: true });
    hud.toast('THE VOID TIDE TEARS THE RIM', true, 9);
    return;
  }

  if (mode === 'low') {
    game.state = 'shot';
    hud.hidePanels();
    hud.showHud(true);
    hud.setSunstones(2);
    hud.setLives(3);

    tide.pose('low');
    tide.sproutTideglass(6);

    // Two sunstones on the pond's sand, placed where the camera can see them.
    const pond = world.pond;
    const spots = [
      { x: pond.x + 4, z: pond.z + 1 },
      { x: pond.x - 5, z: pond.z + 2 },
    ];
    const placed = [];
    for (const spot of spots) {
      let gy = world.heightAt(spot.x, spot.z);
      while (gy > 2 && !isSand(world.get(spot.x, gy, spot.z))) gy--;
      if (world.set(spot.x, gy + 1, spot.z, SUNSTONE)) placed.push({ x: spot.x, y: gy + 1, z: spot.z });
    }
    game.registerSunstones(placed);
    game.sunCount = 2;

    // Look down on the pond from above the tree line: from four blocks up a shore tree can fill the
    // whole frame, and the sunstones this scene exists to show are hidden behind it.
    game.camera.position.set(pond.x + 10.5, pond.y + 9.5, pond.z + 9.5);
    game.camera.lookAt(pond.x + 1, pond.y + 0.5, pond.z + 0.5);
    game.firstPerson = false;

    hud.setTide({ level: 0, phase: 'low', secondsLeft: 24, danger: false });
    hud.toast('THE TIDE FALLS · SUNSTONES WASH ASHORE', false, 9);
    return;
  }

  if (mode === 'end') {
    game.state = 'shot';
    hud.showHud(true);
    hud.setSunstones(PLAYER.sunstonesToWin);
    hud.setLives(2);
    hud.setWinStats(PLAYER.sunstonesToWin, 2);
    hud.setTide({ level: 0, phase: 'low', secondsLeft: 22, danger: false });
    hud.showPanel('win');
    tide.pose('low');
    tide.sproutTideglass(9);
    tide.washUpSunstones(1);
    game.scenicCamera();
    game.firstPerson = false;
    return;
  }

  game.state = 'shot';
}

/** Wait until the browser has painted, then flag the scene ready for the screenshot tool. */
export function markReady() {
  window.__shotReady = false;
  let frames = 0;
  const tick = () => {
    frames++;
    if (frames >= 3) {
      window.__shotReady = true;
      const el = document.getElementById('shot-ready');
      if (el) el.textContent = 'ready';
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}