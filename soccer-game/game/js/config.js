// Kampung Kickoff — config.js
// Semua konstanta game dalam satu tempat. Classic script: top-level var
// jadi global dan dipakai file game lain (ball, players, input, main,
// pitch, crowd, ui).

var CANVAS_W = 1280;
var CANVAS_H = 800;

// Lapangan: x 60..1220, y 80..680.
var PITCH = { x: 60, y: 80, w: 1160, h: 600 };

// Gawang di kiri (home) dan kanan (away). Mulut gawang y 320..480,
// kedalaman net 24 px, mistar (crossbar) setinggi z = 42.
var GOAL = { mouthTop: 320, mouthBottom: 480, depth: 24, crossbarZ: 42, postR: 5 };

// Crowd strip atas/bawah (digambar crowd.js).
var CROWD = { topH: 70, bottomY: 730, bottomH: 70 };

var MATCH_SECONDS = 120;
var PLAYER_R = 13;
var BALL_R = 7;

var TEAMS = {
  H: { name: 'Kampung United', short: 'KPG', color: '#e33b2f', dark: '#8f1d14', light: '#ff8a7a' },
  A: { name: 'Riverside FC',   short: 'RIV', color: '#2f6fe3', dark: '#173f8f', light: '#7aa8ff' }
};

// Offset posisi home (px, searah serangan) per peran dan taktik.
// Home menyerang ke kanan (+x); away dicerminkan otomatis.
var TACTICS = {
  attack:   { label: 'Attack',   FW: 110, MF: 70, DF: 35, GK: 0 },
  balanced: { label: 'Balanced', FW: 0,   MF: 0,  DF: 0,  GK: 0 },
  defend:   { label: 'Defend',   FW: -70, MF: -50, DF: -30, GK: 0 }
};

var TACTIC_ORDER = ['attack', 'balanced', 'defend'];

// Kecepatan dasar (px/detik) per peran.
var SPEED = { GK: 165, DF: 172, MF: 182, FW: 192, BASE: 178 };
var SPRINT_MULT = 1.55;

// Stamina: sprint menguras 30/detik, pulih 15/detik saat tidak sprint.
// Sprint terkunci saat stamina 0 sampai pulih ke 20.
var STAMINA_DRAIN = 30;
var STAMINA_REGEN = 15;
var STAMINA_LOCK = 20;

// Tackle: lunge 0.18 detik, kecepatan 540, cooldown 1.2 detik.
var TACKLE_COOLDOWN = 1.2;
var TACKLE_LUNGE = 0.18;
var TACKLE_SPEED = 540;
var TACKLE_RANGE = 30;

// Fisika bola.
var BALL_GROUND_DRAG = 1.6;  // gesekan saat menggelinding (eksponensial)
var BALL_AIR_DRAG = 0.25;    // gesekan saat melayang
var GRAVITY = 900;           // px/detik^2 untuk z
var BALL_BOUNCE = 0.45;      // pantulan vertikal
var WALL_BOUNCE = 0.55;      // pantulan dinding lapangan
var PICKUP_SPEED = 500;      // bola lebih cepat dari ini tidak bisa ditangkap
                             // pemain biasa (kiper boleh menangkap)

// Formasi dasar home (menyerang ke kanan). 5 pemain: GK, DF, MF, MF, FW.
// Away = cermin terhadap garis tengah x = 640.
var FORMATION = {
  H: [
    { role: 'GK', x: 110, y: 400 },
    { role: 'DF', x: 330, y: 400 },
    { role: 'MF', x: 560, y: 255 },
    { role: 'MF', x: 560, y: 545 },
    { role: 'FW', x: 830, y: 400 }
  ]
};

// Satu objek ringkas untuk file lain yang lebih suka CFG.* .
var CFG = {
  W: CANVAS_W, H: CANVAS_H,
  PITCH: PITCH, GOAL: GOAL, CROWD: CROWD,
  MATCH_SECONDS: MATCH_SECONDS,
  PLAYER_R: PLAYER_R, BALL_R: BALL_R,
  TEAMS: TEAMS, TACTICS: TACTICS,
  SPEED: SPEED, SPRINT_MULT: SPRINT_MULT,
  STAMINA_DRAIN: STAMINA_DRAIN, STAMINA_REGEN: STAMINA_REGEN,
  TACKLE_COOLDOWN: TACKLE_COOLDOWN, TACKLE_LUNGE: TACKLE_LUNGE
};
