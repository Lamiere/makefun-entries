// Mercusuar Terakhir II — 20 musuh: 17 biasa (act1 6, act2 6, act3 5) + 3 boss.
// Intent: attack (damage), block (perisai diri), buff (+Strength),
// debuff (menguras Light pemain / menebalkan Fog).
var MT2 = window.MT2 || (window.MT2 = {});

MT2.ENEMIES = [
  // ---- ACT 1: The Docks (6) ----
  { id: 'dock-crab', name: 'Dock Crab', act: 1, boss: false, hp: 30, shape: 'crab', hue: 18,
    desc: 'A barnacle-armored crab that guards the jetty chains.',
    intents: [
      { kind: 'attack', value: 7, label: 'Claw Snap 7' },
      { kind: 'block', value: 8, label: 'Shell Up 8' },
      { kind: 'attack', value: 10, label: 'Crush 10' }
    ] },
  { id: 'fog-gull', name: 'Fog Gull', act: 1, boss: false, hp: 24, shape: 'gull', hue: 200,
    desc: 'It screams with a voice stolen from a drowned sailor.',
    intents: [
      { kind: 'attack', value: 6, label: 'Dive Peck 6' },
      { kind: 'debuff', value: 1, label: 'Shriek: -1 Light' },
      { kind: 'attack', value: 8, label: 'Talons 8' }
    ] },
  { id: 'tide-eel', name: 'Tide Eel', act: 1, boss: false, hp: 28, shape: 'eel', hue: 160,
    desc: 'It slides between the pilings, tasting the lamplight.',
    intents: [
      { kind: 'attack', value: 8, label: 'Coil Bite 8' },
      { kind: 'attack', value: 5, label: 'Slap 5' },
      { kind: 'buff', value: 2, label: 'Charge +2 Str' }
    ] },
  { id: 'lantern-moth', name: 'Lantern Moth', act: 1, boss: false, hp: 22, shape: 'moth', hue: 45,
    desc: 'Drawn to every flame, it eats the glow itself.',
    intents: [
      { kind: 'debuff', value: 2, label: 'Drink Light -2' },
      { kind: 'attack', value: 6, label: 'Wing Dust 6' },
      { kind: 'attack', value: 7, label: 'Bite 7' }
    ] },
  { id: 'barnacle-brute', name: 'Barnacle Brute', act: 1, boss: false, hp: 44, shape: 'brute', hue: 90,
    desc: 'A drowned dockworker, still hauling invisible crates.',
    intents: [
      { kind: 'attack', value: 11, label: 'Crate Slam 11' },
      { kind: 'block', value: 10, label: 'Brace 10' },
      { kind: 'attack', value: 8, label: 'Hook Swing 8' }
    ] },
  { id: 'mist-hound', name: 'Mist Hound', act: 1, boss: false, hp: 32, shape: 'hound', hue: 260,
    desc: 'You hear its paws on wet stone long before you see it.',
    intents: [
      { kind: 'attack', value: 9, label: 'Lunge 9' },
      { kind: 'buff', value: 2, label: 'Howl +2 Str' },
      { kind: 'attack', value: 7, label: 'Snap 7' }
    ] },

  // ---- ACT 2: Fog Stairs (6) ----
  { id: 'stair-wraith', name: 'Stair Wraith', act: 2, boss: false, hp: 48, shape: 'wraith', hue: 280,
    desc: 'It counts your steps and always arrives one ahead.',
    intents: [
      { kind: 'attack', value: 11, label: 'Cold Grasp 11' },
      { kind: 'debuff', value: 2, label: 'Dimming -2 Light' },
      { kind: 'attack', value: 13, label: 'Wail 13' }
    ] },
  { id: 'bell-jelly', name: 'Bell Jelly', act: 2, boss: false, hp: 42, shape: 'jelly', hue: 320,
    desc: 'A drifting bell of stings that rings without sound.',
    intents: [
      { kind: 'attack', value: 9, label: 'Sting 9' },
      { kind: 'block', value: 12, label: 'Gel Wall 12' },
      { kind: 'attack', value: 12, label: 'Pulse 12' }
    ] },
  { id: 'fog-serpent', name: 'Fog Serpent', act: 2, boss: false, hp: 56, shape: 'serpent', hue: 140,
    desc: 'Its coils are only visible where the beam crosses them.',
    intents: [
      { kind: 'attack', value: 12, label: 'Constrict 12' },
      { kind: 'buff', value: 3, label: 'Shed Skin +3 Str' },
      { kind: 'attack', value: 10, label: 'Fang 10' }
    ] },
  { id: 'drowned-keeper', name: 'Drowned Keeper', act: 2, boss: false, hp: 52, shape: 'keeper', hue: 210,
    desc: 'The keeper before you. He still tends a light that is out.',
    intents: [
      { kind: 'attack', value: 10, label: 'Oil Can Swing 10' },
      { kind: 'debuff', value: 2, label: 'Snuff -2 Light' },
      { kind: 'block', value: 14, label: 'Old Routine 14' }
    ] },
  { id: 'gale-gull', name: 'Gale Gull', act: 2, boss: false, hp: 38, shape: 'gull', hue: 185,
    desc: 'It rides the stairwell updraft, screaming at the lamp.',
    intents: [
      { kind: 'attack', value: 10, label: 'Storm Dive 10' },
      { kind: 'attack', value: 8, label: 'Beak 8' },
      { kind: 'buff', value: 2, label: 'Tailwind +2 Str' }
    ] },
  { id: 'chain-brute', name: 'Chain Brute', act: 2, boss: false, hp: 68, shape: 'brute', hue: 30,
    desc: 'Anchor chains drag behind it, sparking on every step.',
    intents: [
      { kind: 'attack', value: 14, label: 'Chain Whirl 14' },
      { kind: 'block', value: 12, label: 'Iron Hide 12' },
      { kind: 'attack', value: 11, label: 'Drag Down 11' }
    ] },

  // ---- ACT 3: Lamp Room (5) ----
  { id: 'lamp-wraith', name: 'Lamp Wraith', act: 3, boss: false, hp: 66, shape: 'wraith', hue: 265,
    desc: 'It wears the shape of every keeper who failed before you.',
    intents: [
      { kind: 'attack', value: 14, label: 'Grave Touch 14' },
      { kind: 'debuff', value: 3, label: 'Eclipse -3 Light' },
      { kind: 'attack', value: 16, label: 'Scream 16' }
    ] },
  { id: 'void-eel', name: 'Void Eel', act: 3, boss: false, hp: 60, shape: 'eel', hue: 240,
    desc: 'Where it swims through air, the stars go out.',
    intents: [
      { kind: 'attack', value: 13, label: 'Void Bite 13' },
      { kind: 'buff', value: 3, label: 'Darken +3 Str' },
      { kind: 'attack', value: 15, label: 'Swallow 15' }
    ] },
  { id: 'crown-moth', name: 'Crown Moth', act: 3, boss: false, hp: 54, shape: 'moth', hue: 55,
    desc: 'A moth the size of a door, crowned with dead lanterns.',
    intents: [
      { kind: 'debuff', value: 3, label: 'Feast on Light -3' },
      { kind: 'attack', value: 12, label: 'Wing Beat 12' },
      { kind: 'attack', value: 14, label: 'Proboscis 14' }
    ] },
  { id: 'glass-serpent', name: 'Glass Serpent', act: 3, boss: false, hp: 78, shape: 'serpent', hue: 195,
    desc: 'Born from the great lens, it wants its glass back.',
    intents: [
      { kind: 'attack', value: 15, label: 'Shard Coil 15' },
      { kind: 'block', value: 16, label: 'Refract 16' },
      { kind: 'attack', value: 12, label: 'Glass Fang 12' }
    ] },
  { id: 'last-hound', name: 'The Last Hound', act: 3, boss: false, hp: 72, shape: 'hound', hue: 350,
    desc: 'It has hunted keepers up these stairs for a hundred years.',
    intents: [
      { kind: 'attack', value: 16, label: 'Throat Lunge 16' },
      { kind: 'buff', value: 3, label: 'Blood Howl +3 Str' },
      { kind: 'attack', value: 13, label: 'Maul 13' }
    ] },

  // ---- BOSS (3, satu per act) ----
  { id: 'harbor-leviathan', name: 'Harbor Leviathan', act: 1, boss: true, hp: 120, shape: 'serpent', hue: 175,
    desc: 'The thing that sank the fleet now climbs for the light.',
    intents: [
      { kind: 'attack', value: 14, label: 'Tidal Slam 14' },
      { kind: 'block', value: 16, label: 'Scale Wall 16' },
      { kind: 'attack', value: 18, label: 'Devour 18' }
    ] },
  { id: 'fog-matron', name: 'The Fog Matron', act: 2, boss: true, hp: 175, shape: 'wraith', hue: 300,
    desc: 'Mother of every mist that ever swallowed a ship.',
    intents: [
      { kind: 'attack', value: 16, label: 'Veil Lash 16' },
      { kind: 'debuff', value: 3, label: 'Smother -3 Light' },
      { kind: 'buff', value: 3, label: 'Gather Fog +3 Str' }
    ] },
  { id: 'the-extinguisher', name: 'The Extinguisher', act: 3, boss: true, hp: 235, shape: 'keeper', hue: 0,
    desc: 'The first keeper, who chose darkness. End his watch.',
    intents: [
      { kind: 'attack', value: 18, label: 'Snuffing Hand 18' },
      { kind: 'debuff', value: 4, label: 'Douse -4 Light' },
      { kind: 'attack', value: 22, label: 'Final Dark 22' }
    ] }
];

MT2._enemyIndex = {};
for (var _ei = 0; _ei < MT2.ENEMIES.length; _ei++) {
  MT2._enemyIndex[MT2.ENEMIES[_ei].id] = MT2.ENEMIES[_ei];
}

MT2.enemyById = function (id) {
  return MT2._enemyIndex[id] || null;
};

// Pool musuh biasa per act dan boss per act (dipakai run.js memilih encounter).
MT2.enemiesForAct = function (act) {
  return MT2.ENEMIES.filter(function (e) { return e.act === act && !e.boss; });
};

MT2.bossForAct = function (act) {
  for (var i = 0; i < MT2.ENEMIES.length; i++) {
    if (MT2.ENEMIES[i].act === act && MT2.ENEMIES[i].boss) return MT2.ENEMIES[i];
  }
  return null;
};
