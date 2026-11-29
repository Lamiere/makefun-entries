// Gobble Escape — all tuning in one place. Change a number here and the
// whole game retunes; no magic numbers anywhere else in the code.

export const CONFIG = {
  // Canvas (logical pixels; the page scales it to fit the window).
  width: 1280,
  height: 720,
  groundY: 600,

  // Physics.
  gravity: 2600,
  jumpVelocity: -880,
  duckSlideTime: 0.45,

  // The turkey.
  turkeyX: 300,
  turkeyWidth: 92,
  turkeyHeight: 78,
  turkeyDuckHeight: 48,
  lives: 3,

  // Run.
  baseSpeed: 320,          // px per second at the start
  speedPerMetre: 0.22,     // speed grows as the run goes on
  maxSpeed: 640,
  pxPerMetre: 4.4,         // how many pixels of travel equal one metre
  winDistance: 1000,       // metres to reach the woods and escape

  // The farmer. chaseGap is the distance in px between the farmer and the
  // turkey; he starts 260 px behind and closes in when the turkey is hit
  // or dawdles. At 0 he catches the turkey.
  farmerStartGap: 260,
  farmerCatchGap: 0,
  farmerCloseOnHit: 87,    // px the farmer gains on each hit (3 quick hits = caught)
  farmerRecoverPerSecond: 14, // gap he gives back while the turkey runs clean

  // Obstacles.
  obstacleGapMin: 340,
  obstacleGapMax: 560,
  knifeFallSpeed: 1150,
  knifeWarnTime: 0.55,     // seconds of shadow warning before a knife drops

  // Corn.
  cornScore: 10,

  // Stages: name, distance range in metres, palette, obstacle mix.
  stages: [
    {
      name: "Farmyard",
      from: 0,
      to: 350,
      skyTop: "#f6c453",
      skyBottom: "#fbe3a7",
      ground: "#c98f4e",
      groundTop: "#e0aa6a",
      hill: "#d9a05b",
      kinds: ["fence", "hay", "knife"],
    },
    {
      name: "The Barn",
      from: 350,
      to: 700,
      skyTop: "#7a4a2b",
      skyBottom: "#b5764a",
      ground: "#8a5a33",
      groundTop: "#a06a3e",
      hill: "#6e3f22",
      kinds: ["beam", "hay", "knife", "fence"],
    },
    {
      name: "The Kitchen",
      from: 700,
      to: 1000,
      skyTop: "#5b3a52",
      skyBottom: "#a85b6b",
      ground: "#7c4a3f",
      groundTop: "#96604f",
      hill: "#4c2f45",
      kinds: ["oven", "knife", "beam", "fence"],
    },
  ],

  // Colours.
  turkeyBody: "#8a5a2b",
  turkeyBelly: "#d9a05b",
  turkeyWing: "#6e4420",
  turkeyHead: "#c97b2d",
  turkeyBeak: "#e8a33d",
  turkeyWattle: "#c0392b",
  turkeyTail: "#5d3a1a",
  farmerHat: "#3e5c2f",
  farmerShirt: "#2f6db3",
  farmerOveralls: "#3d5a80",
  farmerSkin: "#e8b88a",
  cornYellow: "#f4c542",
  cornGreen: "#4e7d32",
  knifeBlade: "#d7dee8",
  knifeHandle: "#4a3226",
  ovenBody: "#3a3a42",
  ovenDoor: "#22222a",
  ovenFire: "#ff7b2f",

  // Timing.
  hitFlashTime: 0.9,       // invulnerable seconds after a hit
  cornArcGap: 3,           // corn cobs per arc
};
