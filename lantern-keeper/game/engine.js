// The Lantern Keeper's Last Night — game engine.
// Classic script, loaded after data.js. Exposes createEngine(GAME_DATA).
// State: { scene, inventory, flags, solved, lampParts, selectedItem }.
// Items are never consumed: puzzles check possession, not spending.
// RETURN CONTRACT (locked by the integrator): clickHotspot(id),
// useItemOn(itemId, hotspotId) and talkTo(npcId) all return an object
// { text, speaker } or null — text is the dialogue/narration line to show,
// speaker is the speaker's name or null for narration. goScene returns the
// same shape. checkEnding() returns an ending object only once the night
// has been decided (the lamp switch has been pulled), else null.

function createEngine(GAME_DATA) {
  var LAMP_PARTS = ['oil', 'wick', 'lens', 'crank'];

  var state = {
    scene: 'lamp',
    inventory: ['lantern'],
    flags: {},
    solved: [],
    lampParts: [],
    selectedItem: null
  };

  function findScene(id) {
    for (var i = 0; i < GAME_DATA.scenes.length; i++) {
      if (GAME_DATA.scenes[i].id === id) return GAME_DATA.scenes[i];
    }
    return null;
  }

  function findHotspot(id) {
    var scene = findScene(state.scene);
    if (!scene) return null;
    for (var i = 0; i < scene.hotspots.length; i++) {
      if (scene.hotspots[i].id === id) return scene.hotspots[i];
    }
    return null;
  }

  function findPuzzleByHotspot(hotspotId) {
    for (var i = 0; i < GAME_DATA.puzzles.length; i++) {
      var p = GAME_DATA.puzzles[i];
      if (p.hotspot === hotspotId && p.scene === state.scene) return p;
    }
    return null;
  }

  function findNpc(id) {
    for (var i = 0; i < GAME_DATA.npcs.length; i++) {
      if (GAME_DATA.npcs[i].id === id) return GAME_DATA.npcs[i];
    }
    return null;
  }

  function hasItem(id) {
    return state.inventory.indexOf(id) !== -1;
  }

  function giveItem(id) {
    if (!hasItem(id)) state.inventory.push(id);
  }

  function takeItem(id) {
    var at = state.inventory.indexOf(id);
    if (at !== -1) state.inventory.splice(at, 1);
  }

  function itemName(id) {
    for (var i = 0; i < GAME_DATA.items.length; i++) {
      if (GAME_DATA.items[i].id === id) return GAME_DATA.items[i].name;
    }
    return id;
  }

  // Try to solve the puzzle bound to a hotspot. Returns { text, speaker }.
  // When a requirement is missing, the hotspot's own "use" text is the hint
  // (it is written as an in-world nudge, e.g. the gull wanting fish).
  function attemptPuzzle(puzzle, hotspot) {
    var hint = (hotspot && hotspot.use) ? hotspot.use : null;
    if (state.solved.indexOf(puzzle.id) !== -1) {
      return { text: 'That is already done.', speaker: null };
    }
    for (var i = 0; i < puzzle.needs.length; i++) {
      if (!hasItem(puzzle.needs[i])) {
        return { text: hint || ('Something is missing. You need: ' + puzzle.needs.map(itemName).join(', ') + '.'), speaker: null };
      }
    }
    if (puzzle.needsFlag && !state.flags[puzzle.needsFlag]) {
      return { text: hint || 'You are not ready for that yet.', speaker: null };
    }
    if (puzzle.id === 'p12-final-light') {
      var missing = [];
      for (var j = 0; j < LAMP_PARTS.length; j++) {
        if (state.lampParts.indexOf(LAMP_PARTS[j]) === -1) missing.push(LAMP_PARTS[j]);
      }
      if (missing.length > 0) {
        // Pulling the switch decides the night: the lamp cannot light, so
        // the ending is the fog horn (if sounded) or the dark water.
        state.flags.nightEnded = true;
        return { text: 'The lamp sputters and dies. A part is still missing: ' + missing.join(', ') + '. The last ship will not wait — the night is decided.', speaker: null };
      }
    }
    state.solved.push(puzzle.id);
    if (puzzle.lampPart && state.lampParts.indexOf(puzzle.lampPart) === -1) {
      state.lampParts.push(puzzle.lampPart);
    }
    if (puzzle.setsFlag) state.flags[puzzle.setsFlag] = true;
    if (puzzle.givesItem) giveItem(puzzle.givesItem);
    if (puzzle.id === 'p12-final-light') state.flags.nightEnded = true;
    return { text: puzzle.result, speaker: null };
  }

  function goScene(id) {
    var scene = findScene(id);
    if (!scene) return { text: 'There is no such place.', speaker: null };
    state.scene = id;
    var result = { text: scene.desc, speaker: null };
    var enter = scene.onEnter;
    if (enter && hasItem(enter.when.split(':')[1]) && !state.flags[enter.notWhen]) {
      if (enter.take) takeItem(enter.take);
      state.flags[enter.set] = true;
      result.text = enter.text;
    }
    return result;
  }

  function clickHotspot(id) {
    var hs = findHotspot(id);
    if (!hs) return { text: 'Nothing there.', speaker: null };
    if (hs.verb === 'go') {
      var target = id.indexOf('exit-') === 0 ? id.slice(5) : null;
      if (!target) return { text: 'You cannot go that way.', speaker: null };
      return goScene(target);
    }
    if (hs.verb === 'look') {
      return { text: hs.look || '', speaker: null };
    }
    if (hs.verb === 'talk') {
      return talkTo(hs.talk);
    }
    if (hs.verb === 'take') {
      if (hs.requiresFlag && !state.flags[hs.requiresFlag]) {
        return { text: 'You cannot reach it yet. Something blocks the way.', speaker: null };
      }
      if (hs.givesItem) {
        if (hasItem(hs.givesItem)) return { text: 'You already have the ' + itemName(hs.givesItem) + '.', speaker: null };
        giveItem(hs.givesItem);
        return { text: hs.take || ('You take the ' + itemName(hs.givesItem) + '.'), speaker: null };
      }
      if (hs.givesFlag) {
        if (state.flags[hs.givesFlag]) return { text: 'You already have what you need from there.', speaker: null };
        state.flags[hs.givesFlag] = true;
        return { text: hs.take || 'Taken.', speaker: null };
      }
      return { text: hs.take || hs.look || '', speaker: null };
    }
    if (hs.verb === 'use') {
      var puzzle = findPuzzleByHotspot(id);
      if (puzzle) return attemptPuzzle(puzzle, hs);
      if (hs.givesFlag) {
        if (state.flags[hs.givesFlag]) return { text: 'That is already done.', speaker: null };
        state.flags[hs.givesFlag] = true;
        return { text: hs.use || 'Done.', speaker: null };
      }
      if (hs.givesItem) {
        if (hasItem(hs.givesItem)) return { text: 'You already have it.', speaker: null };
        giveItem(hs.givesItem);
        return { text: hs.use || ('You take the ' + itemName(hs.givesItem) + '.'), speaker: null };
      }
      return { text: hs.use || hs.look || '', speaker: null };
    }
    return { text: 'Nothing happens.', speaker: null };
  }

  function useItemOn(itemId, hotspotId) {
    // The selected item lives in engine state; an explicit argument wins,
    // otherwise the state's current selection is used.
    var item = itemId || state.selectedItem;
    if (!item || !hasItem(item)) {
      return { text: 'You do not have the ' + itemName(item || '') + '.', speaker: null };
    }
    var hs = findHotspot(hotspotId);
    if (!hs) return { text: 'Nothing there.', speaker: null };
    var puzzle = findPuzzleByHotspot(hotspotId);
    if (!puzzle) {
      return { text: 'The ' + itemName(item) + ' does nothing here.', speaker: null };
    }
    // Flag-gated puzzles (the gull trade, the hourglass) need no item: any
    // selected item still lets the trade happen when the flag is held.
    if (puzzle.needs.length === 0) return attemptPuzzle(puzzle, hs);
    if (puzzle.needs.indexOf(item) === -1) {
      return { text: 'The ' + itemName(item) + ' is not what this needs.', speaker: null };
    }
    return attemptPuzzle(puzzle, hs);
  }

  function talkTo(npcId) {
    var npc = findNpc(npcId);
    if (!npc) return { text: 'No one there.', speaker: null };
    if (npc.scene !== state.scene) {
      return { text: npc.name + ' is not here.', speaker: null };
    }
    if (npc.trade && hasItem(npc.trade.needsItem) && !state.flags[npc.trade.setsFlag]) {
      state.flags[npc.trade.setsFlag] = true;
      giveItem(npc.trade.givesItem);
      var tradeLines = npc.lines[npc.trade.setsFlag] || npc.lines.default || [];
      return { text: tradeLines[0] || '', speaker: npc.name };
    }
    // Pick the first remembered branch whose flag is set, else the default.
    // Lines cycle one per talk; switching branches restarts at its first line.
    var branch = npc.lines.default || [];
    var branchKey = 'default';
    var keys = Object.keys(npc.lines);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      if (key !== 'default' && state.flags[key]) {
        branch = npc.lines[key];
        branchKey = key;
        break;
      }
    }
    var idxKey = 'talkIdx_' + npc.id;
    var branchKeyFlag = 'talkBranch_' + npc.id;
    var idx = 0;
    if (state.flags[branchKeyFlag] === branchKey) idx = state.flags[idxKey] || 0;
    state.flags[branchKeyFlag] = branchKey;
    var line = branch.length > 0 ? branch[idx % branch.length] : '';
    state.flags[idxKey] = idx + 1;
    return { text: line, speaker: npc.name };
  }

  function getLampProgress() {
    var realParts = state.lampParts.filter(function (p) { return p !== 'signal'; });
    return {
      parts: state.lampParts.slice(),
      count: realParts.length,
      total: LAMP_PARTS.length,
      signal: state.lampParts.indexOf('signal') !== -1
    };
  }

  function checkEnding() {
    // The night is only decided once the lamp switch has been pulled
    // (p12 sets flags.nightEnded on success and on a parts-missing attempt).
    // Before that there is no ending yet, whatever the lamp's state.
    if (!state.flags.nightEnded) return null;
    var endings = GAME_DATA.endings;
    var byId = {};
    for (var i = 0; i < endings.length; i++) byId[endings[i].id] = endings[i];
    if (state.flags.lampLit) return byId['ending-a'] || endings[0];
    if (state.lampParts.indexOf('signal') !== -1) return byId['ending-b'] || endings[1];
    return byId['ending-c'] || endings[2];
  }

  return {
    state: state,
    goScene: goScene,
    clickHotspot: clickHotspot,
    useItemOn: useItemOn,
    talkTo: talkTo,
    getLampProgress: getLampProgress,
    checkEnding: checkEnding
  };
}
