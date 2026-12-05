// STELLAR DRIFT — world data (all names and facts are original fiction).
// Galaxy map coordinates use a 0..1000 grid. Planet positions are relative
// to their star system (offsets in the same grid units).

export const RESOURCES = [
  { id: "fuel",    name: "Fuel",    color: "#ffb020" },
  { id: "oxygen",  name: "Oxygen",  color: "#5ac8fa" },
  { id: "water",   name: "Water",   color: "#2f7bff" },
  { id: "food",    name: "Food",    color: "#7ed321" },
  { id: "iron",    name: "Iron",    color: "#b8bec9" },
  { id: "crystal", name: "Crystal", color: "#c77dff" },
  { id: "data",    name: "Data",    color: "#4ef0c0" },
  { id: "artifact", name: "Artifact", color: "#ffd700" },
];

export const STAR_SYSTEMS = [
  { id: "sol",      name: "Sol",      x: 500, y: 500, color: "#ffd75e", description: "Home system. The launch ring of Meridian Station still orbits the third planet." },
  { id: "aurelia",  name: "Aurelia",  x: 640, y: 420, color: "#ff9f5a", description: "A young orange dwarf wrapped in a bright dust ring full of crystal shards." },
  { id: "kepler",   name: "Kepler",   x: 340, y: 380, color: "#7fb2ff", description: "A quiet blue star. Its planets are cold, but their oceans run deep." },
  { id: "vega",     name: "Vega",     x: 720, y: 610, color: "#e8f4ff", description: "The brightest star on the chart. Traders and pirates both love its lanes." },
  { id: "cygnus",   name: "Cygnus",   x: 220, y: 600, color: "#ff6b81", description: "A red giant shedding its outer layers; the wind here pushes ships off course." },
  { id: "orion",    name: "Orion",    x: 560, y: 760, color: "#9dff6e", description: "A green-tinted nebula system where sensor ghosts outnumber real signals." },
  { id: "lyra",     name: "Lyra",     x: 830, y: 300, color: "#d0a2ff", description: "A binary pair dancing around each other; gravity here is a puzzle." },
  { id: "draco",    name: "Draco",    x: 150, y: 240, color: "#ff8a5c", description: "A dim ember star. Old survey drones still ping from its dark side." },
  { id: "phoenix",  name: "Phoenix",  x: 450, y: 180, color: "#ffb3d9", description: "A flare star that wakes up every few days and fries unshielded hulls." },
  { id: "hydra",    name: "Hydra",    x: 880, y: 760, color: "#6ee7ff", description: "A water-rich system. Its moons are the best ice mines on the chart." },
  { id: "centauri", name: "Centauri", x: 300, y: 850, color: "#ffe066", description: "The closest neighbour to home, and the first place the drifters settled." },
  { id: "andromeda", name: "Andromeda", x: 950, y: 500, color: "#c9b8ff", description: "The far edge. Whatever built the gate here left in a hurry." },
];

export const PLANETS = [
  { id: "meridian",  name: "Meridian",  systemId: "sol",      x: 520, y: 510, radius: 26, color: "#4da6ff", fact: "Home world. Its launch ring can still refuel any ship for free.", resources: [{ type: "fuel", amount: 20 }, { type: "food", amount: 30 }] },
  { id: "rustfall",  name: "Rustfall",  systemId: "sol",      x: 460, y: 470, radius: 20, color: "#c96f3b", fact: "A rust-red desert. Abandoned mining rigs litter its equator.", resources: [{ type: "iron", amount: 40 }, { type: "water", amount: 10 }] },
  { id: "glint",     name: "Glint",     systemId: "aurelia",  x: 660, y: 430, radius: 18, color: "#c77dff", fact: "Its crystal fields sing when the solar wind hits them.", resources: [{ type: "crystal", amount: 35 }, { type: "iron", amount: 15 }] },
  { id: "ember",     name: "Ember",     systemId: "aurelia",  x: 620, y: 400, radius: 22, color: "#ff7a45", fact: "A volcanic world. Lava rivers glow through cracks in the crust.", resources: [{ type: "iron", amount: 30 }, { type: "fuel", amount: 25 }] },
  { id: "tidepool",  name: "Tidepool",  systemId: "kepler",   x: 350, y: 400, radius: 24, color: "#2f7bff", fact: "One endless ocean. Something large moves under the ice shelf.", resources: [{ type: "water", amount: 50 }, { type: "food", amount: 20 }] },
  { id: "frostbite", name: "Frostbite", systemId: "kepler",   x: 320, y: 360, radius: 19, color: "#dfefff", fact: "Its frozen lakes hide oxygen pockets big enough to breathe from.", resources: [{ type: "oxygen", amount: 40 }, { type: "water", amount: 25 }] },
  { id: "bazaar",    name: "Bazaar",    systemId: "vega",     x: 740, y: 620, radius: 23, color: "#ffd75e", fact: "A free port. Anything can be bought here — if the price is right.", resources: [{ type: "food", amount: 35 }, { type: "data", amount: 20 }] },
  { id: "gallow",    name: "Gallow",    systemId: "vega",     x: 700, y: 590, radius: 17, color: "#8a94a6", fact: "A pirate graveyard. Wrecked hulls still broadcast distress calls.", resources: [{ type: "iron", amount: 35 }, { type: "artifact", amount: 5 }] },
  { id: "wisp",      name: "Wisp",      systemId: "cygnus",   x: 230, y: 620, radius: 21, color: "#ff6b81", fact: "Its clouds are pink gas that burns like fuel when refined.", resources: [{ type: "fuel", amount: 45 }, { type: "oxygen", amount: 15 }] },
  { id: "hollow",    name: "Hollow",    systemId: "cygnus",   x: 200, y: 580, radius: 16, color: "#5a5468", fact: "A hollowed-out rock. The inside is one big empty cavern.", resources: [{ type: "crystal", amount: 25 }, { type: "iron", amount: 20 }] },
  { id: "mirage",    name: "Mirage",    systemId: "orion",    x: 570, y: 780, radius: 20, color: "#9dff6e", fact: "Sensors lie here. The planet on the chart is never where it looks.", resources: [{ type: "data", amount: 40 }, { type: "artifact", amount: 8 }] },
  { id: "spore",     name: "Spore",     systemId: "orion",    x: 540, y: 740, radius: 18, color: "#7ed321", fact: "A jungle world. Its spores can be eaten — or can eat you.", resources: [{ type: "food", amount: 45 }, { type: "oxygen", amount: 25 }] },
  { id: "twin-a",    name: "Twin A",    systemId: "lyra",     x: 850, y: 310, radius: 19, color: "#d0a2ff", fact: "One half of a binary planet pair. Its twin pulls the tides wild.", resources: [{ type: "water", amount: 30 }, { type: "crystal", amount: 20 }] },
  { id: "twin-b",    name: "Twin B",    systemId: "lyra",     x: 810, y: 290, radius: 19, color: "#b48be8", fact: "The other twin. Old beacons here still repeat a countdown.", resources: [{ type: "data", amount: 30 }, { type: "iron", amount: 25 }] },
  { id: "ashen",     name: "Ashen",     systemId: "draco",    x: 160, y: 250, radius: 17, color: "#6b655e", fact: "A burned-out cinder. Drone wrecks from the first survey lie here.", resources: [{ type: "iron", amount: 30 }, { type: "data", amount: 25 }] },
  { id: "lantern",   name: "Lantern",   systemId: "draco",    x: 130, y: 220, radius: 15, color: "#ffd700", fact: "A tiny world with a lighthouse that has blinked for a hundred years.", resources: [{ type: "artifact", amount: 10 }, { type: "fuel", amount: 20 }] },
  { id: "flare",     name: "Flare",     systemId: "phoenix",  x: 460, y: 190, radius: 21, color: "#ff5a3c", fact: "Its star flares without warning. Shields up, or hull down.", resources: [{ type: "fuel", amount: 40 }, { type: "crystal", amount: 15 }] },
  { id: "quiet",     name: "Quiet",     systemId: "phoenix",  x: 430, y: 160, radius: 16, color: "#aab8cc", fact: "The calmest rock in the loudest system. Pilots rest here.", resources: [{ type: "oxygen", amount: 35 }, { type: "food", amount: 25 }] },
  { id: "deepwell",  name: "Deepwell",  systemId: "hydra",    x: 900, y: 770, radius: 24, color: "#2f7bff", fact: "Its ice mines are the deepest ever dug. The ice never melts.", resources: [{ type: "water", amount: 55 }, { type: "iron", amount: 15 }] },
  { id: "kelp",      name: "Kelp",      systemId: "hydra",    x: 860, y: 740, radius: 18, color: "#3fae6a", fact: "A swamp moon where kelp forests grow taller than towers.", resources: [{ type: "food", amount: 40 }, { type: "oxygen", amount: 20 }] },
  { id: "harbor",    name: "Harbor",    systemId: "centauri", x: 310, y: 870, radius: 22, color: "#4da6ff", fact: "The first colony. Its docks can repair any hull for a price.", resources: [{ type: "food", amount: 30 }, { type: "iron", amount: 30 }] },
  { id: "outpost",   name: "Outpost",   systemId: "centauri", x: 280, y: 830, radius: 15, color: "#c9c9c9", fact: "A listening post. It caught a signal from the far edge once.", resources: [{ type: "data", amount: 45 }, { type: "artifact", amount: 6 }] },
  { id: "gate",      name: "Gate",      systemId: "andromeda", x: 970, y: 510, radius: 25, color: "#c9b8ff", fact: "A dead alien gate. It hums when a ship with an artifact passes.", resources: [{ type: "artifact", amount: 15 }, { type: "data", amount: 20 }] },
  { id: "veil",      name: "Veil",      systemId: "andromeda", x: 930, y: 480, radius: 20, color: "#8f7fd6", fact: "The last planet on the chart. Beyond it, the map is blank.", resources: [{ type: "crystal", amount: 40 }, { type: "fuel", amount: 30 }] },
];

export const ALIEN_SPECIES = [
  { id: "skitter",   name: "Skitters",   description: "Small fast scavengers that chew through exposed cables.", counter: "silent running" },
  { id: "lumen",     name: "Lumen",      description: "Glowing gas beings that drift between the stars and sing.", counter: "offer crystal" },
  { id: "mimic",     name: "Mimics",     description: "Shapeshifters that copy your ship's signal to lure you close.", counter: "broadcast a wrong code" },
  { id: "tide",      name: "Tideborn",   description: "Huge slow creatures that swim through gas giants.", counter: "follow their current" },
  { id: "hollow",    name: "Hollow Ones", description: "Silent figures found inside dead stations. They only watch.", counter: "leave an artifact" },
  { id: "vex",       name: "Vex Swarm",  description: "A cloud of tiny machines that strip hull plating in minutes.", counter: "pulse the shields" },
];

export const MISSIONS = [
  { id: "m1",  title: "First Light",      description: "Scan any 3 planets.", target: "scan 3 planets", reward: 100 },
  { id: "m2",  title: "Fuel Run",         description: "Collect 50 fuel in total.", target: "collect 50 fuel", reward: 120 },
  { id: "m3",  title: "Seven Systems",    description: "Visit 7 different star systems.", target: "visit 7 systems", reward: 200 },
  { id: "m4",  title: "First Contact",    description: "Meet any alien species.", target: "meet 1 species", reward: 150 },
  { id: "m5",  title: "Storm Rider",      description: "Survive a solar storm.", target: "survive solar storm", reward: 180 },
  { id: "m6",  title: "Crystal Hoard",    description: "Collect 100 crystal in total.", target: "collect 100 crystal", reward: 250 },
  { id: "m7",  title: "Cartographer",     description: "Scan 12 planets.", target: "scan 12 planets", reward: 300 },
  { id: "m8",  title: "Gate Keeper",      description: "Reach the Gate planet in Andromeda.", target: "reach Gate", reward: 400 },
  { id: "m9",  title: "Deep Water",       description: "Collect 100 water in total.", target: "collect 100 water", reward: 200 },
  { id: "m10", title: "Pirate Bane",      description: "Survive a pirate ambush.", target: "survive pirates", reward: 220 },
  { id: "m11", title: "Artifact Hunter",  description: "Collect 3 artifacts.", target: "collect 3 artifacts", reward: 350 },
  { id: "m12", title: "Full Tank",        description: "Hold 200 fuel at once.", target: "hold 200 fuel", reward: 150 },
  { id: "m13", title: "Old Friends",      description: "Meet 3 different alien species.", target: "meet 3 species", reward: 300 },
  { id: "m14", title: "Long Haul",        description: "Complete leg 5 of the journey.", target: "reach leg 5", reward: 250 },
  { id: "m15", title: "Homecoming",       description: "Finish leg 7 and return to Sol.", target: "finish leg 7", reward: 500 },
];

export const HAZARDS = [
  { id: "solar",    name: "Solar Storm",  description: "A flare wave fries systems and drains oxygen.", effect: "oxygen -15, hull -5" },
  { id: "asteroid", name: "Asteroid Belt", description: "Rock fields that dent hulls and scatter cargo.", effect: "hull -12, fuel -5" },
  { id: "pirates",  name: "Pirates",      description: "Raiders demand credits or take them by force.", effect: "credits -80, hull -8" },
];

export const SHIP_CLASSES = [
  { id: "scout",    name: "Scout",    fuel: 120, hull: 80,  speed: 1.4, description: "Fast and light. Sips fuel, but a hard knock will crack it." },
  { id: "freighter", name: "Freighter", fuel: 200, hull: 140, speed: 0.9, description: "Slow and roomy. Carries a huge tank and shrugs off dents." },
  { id: "cruiser",  name: "Cruiser",  fuel: 160, hull: 110, speed: 1.1, description: "Balanced. A good all-rounder for the long drift home." },
];

export const UPGRADES = [
  { id: "u1",  name: "Scoop Tank",     description: "Bigger fuel tank. +80 max fuel.", cost: 150, effect: "maxFuel +80" },
  { id: "u2",  name: "Ablative Plating", description: "Thicker hull plates. +40 max hull.", cost: 150, effect: "maxHull +40" },
  { id: "u3",  name: "Ion Thruster",   description: "Stronger engines. +25% thrust.", cost: 200, effect: "thrust +25%" },
  { id: "u4",  name: "Long Scanner",   description: "Scan planets from twice as far.", cost: 120, effect: "scan range x2" },
  { id: "u5",  name: "Shield Pulse",   description: "A shield burst that repels the Vex Swarm.", cost: 180, effect: "swarm immunity" },
  { id: "u6",  name: "O2 Recycler",    description: "Recycles air. Oxygen drains half as fast.", cost: 140, effect: "oxygen drain /2" },
  { id: "u7",  name: "Mag Clamp",      description: "Docks faster and mines 50% more per stop.", cost: 160, effect: "mining +50%" },
  { id: "u8",  name: "Slingshot Rig",  description: "Tuned for gravity assists. +50% slingshot fuel.", cost: 220, effect: "slingshot +50%" },
  { id: "u9",  name: "Cargo Hold",     description: "More room for crystals and artifacts.", cost: 130, effect: "cargo +50%" },
  { id: "u10", name: "Auto Pilot",     description: "Holds a steady course while you scan.", cost: 100, effect: "steady course" },
];
