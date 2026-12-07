// The Lantern Keeper's Last Night — ALL game data.
// Mira, keeper of the island lighthouse, on the last night before the lamp dies.
// Language: English (the game is in English).
// Exported as a global const GAME_DATA (classic script, loaded before engine.js).

var GAME_DATA = {
  scenes: [
    {
      id: 'lamp',
      name: 'The Lamp Room',
      desc: 'The top of the lighthouse. The great lamp stands dark, its lens filmed with salt, its crank seized with rust.',
      bg: { sky: '#0b1026', sea: '#0a1a2e', accent: '#f5c542', ground: '#1a2233', motif: 'lighthouse-beam' },
      onEnter: null,
      hotspots: [
        { id: 'oil-reservoir', x: 120, y: 300, w: 180, h: 140, label: 'Oil reservoir', verb: 'use', look: 'The reservoir is bone dry. A brass gauge reads EMPTY.', use: 'The lamp needs oil before it can burn again.' },
        { id: 'wick-holder', x: 560, y: 180, w: 160, h: 120, label: 'Wick holder', verb: 'use', look: 'The old wick is snapped clean through, blackened at the break.', use: 'A new wick must be fitted here.' },
        { id: 'lens', x: 500, y: 320, w: 280, h: 200, label: 'Great lens', verb: 'use', look: 'The great lens is filmed with salt and gull droppings. Light could never pass through this.', use: 'The lens must be wiped clean before the lamp can shine.' },
        { id: 'crank-gear', x: 900, y: 380, w: 160, h: 160, label: 'Crank gear', verb: 'use', look: 'The turning gear is seized with rust. Even the crank handle will not move it.', use: 'The gear needs oil and the crank handle to turn again.' },
        { id: 'fog-horn', x: 150, y: 560, w: 200, h: 120, label: 'Fog horn', verb: 'use', look: 'The fog horn, silent. A brass plate reads: SOUND ONLY WITH THE CODE.', use: 'The horn needs the code from the letter.' },
        { id: 'workbench', x: 880, y: 600, w: 220, h: 120, label: 'Workbench', verb: 'take', look: 'The workbench holds the crank handle, still oiled from last winter.', take: 'You take the crank handle. It is heavy and cold.', givesItem: 'crank' },
        { id: 'logbook', x: 380, y: 580, w: 180, h: 110, label: 'Logbook', verb: 'look', look: 'The logbook, in your father\u2019s hand: "Four parts make the light: oil, wick, lens, crank. Lose one, and the island is dark."' },
        { id: 'lamp-switch', x: 620, y: 90, w: 200, h: 90, label: 'Lamp switch', verb: 'use', look: 'The great switch. One pull, and either the light returns — or nothing does.', use: 'You reach for the switch...' },
        { id: 'exit-cottage', x: 40, y: 700, w: 240, h: 60, label: 'Down to the cottage', verb: 'go', look: 'The spiral stair winds down to the keeper\u2019s cottage.' }
      ]
    },
    {
      id: 'cottage',
      name: 'The Keeper\u2019s Cottage',
      desc: 'Mira\u2019s small cottage at the foot of the lighthouse. Fire low, oil cans, a desk, a locked safe, a stopped hourglass.',
      bg: { sky: '#101a30', sea: '#0a1a2e', accent: '#e8912d', ground: '#241a12', motif: 'cottage-fire' },
      onEnter: null,
      hotspots: [
        { id: 'oil-can', x: 120, y: 480, w: 150, h: 120, label: 'Oil can', verb: 'take', look: 'A tin of lamp oil, still half full.', take: 'You take the oil can.', givesItem: 'oil' },
        { id: 'rag', x: 300, y: 500, w: 140, h: 100, label: 'Cleaning rag', verb: 'take', look: 'A clean rag, folded neatly beside the wash basin.', take: 'You take the cleaning rag.', givesItem: 'cloth' },
        { id: 'desk-letter', x: 520, y: 420, w: 170, h: 120, label: 'Letter on the desk', verb: 'take', look: 'A letter from the mainland, unopened. The seal is Bram\u2019s son\u2019s.', take: 'You take the letter. It is addressed to Bram, the old sailor.', givesItem: 'letter' },
        { id: 'safe', x: 780, y: 380, w: 180, h: 160, label: 'Iron safe', verb: 'use', look: 'Your father\u2019s iron safe. The dial waits for a date — four numbers.', use: 'The safe needs a date. Somewhere, a letter holds one.' },
        { id: 'hourglass', x: 1000, y: 420, w: 130, h: 140, label: 'Broken hourglass', verb: 'use', look: 'The hourglass is cracked and empty. Its sand spilled long ago.', use: 'It needs fresh sand to run again.' },
        { id: 'map-desk', x: 560, y: 620, w: 220, h: 90, label: 'Chart table', verb: 'use', look: 'The chart table, where the old sea charts are read by lamplight.', use: 'Spread a chart here to read the ship\u2019s route.' },
        { id: 'fireplace', x: 90, y: 150, w: 200, h: 180, label: 'Fireplace', verb: 'look', look: 'The fire is low. Your father\u2019s coat still hangs by it, smelling of salt and smoke.' },
        { id: 'exit-lamp', x: 40, y: 700, w: 240, h: 60, label: 'Up to the lamp room', verb: 'go', look: 'The spiral stair climbs to the lamp room.' },
        { id: 'exit-pier', x: 1000, y: 700, w: 240, h: 60, label: 'Out to the pier', verb: 'go', look: 'The door opens onto the path down to the pier.' }
      ]
    },
    {
      id: 'pier',
      name: 'The Pier',
      desc: 'The old wooden pier. Bram mends nets, Sari bails her leaking boat, and the sea mutters against the posts.',
      bg: { sky: '#0d1a2e', sea: '#0e2438', accent: '#f5c542', ground: '#2a2016', motif: 'pier-planks' },
      onEnter: null,
      hotspots: [
        { id: 'bram', x: 180, y: 300, w: 170, h: 220, label: 'Bram, the old sailor', verb: 'talk', look: 'Bram, white beard, mending a net with slow fingers. He is waiting for something.', talk: 'bram' },
        { id: 'crate', x: 420, y: 480, w: 160, h: 130, label: 'Heavy crate', verb: 'use', look: 'A crate of salt fish, too heavy for Bram\u2019s old back.', use: 'You could help Bram carry this.', givesFlag: 'bramHelped' },
        { id: 'boat', x: 640, y: 380, w: 260, h: 180, label: 'Sari\u2019s boat', verb: 'use', look: 'Sari\u2019s boat. Water seeps through a split plank near the bow.', use: 'The split plank needs patching.' },
        { id: 'sari', x: 950, y: 320, w: 155, h: 210, label: 'Sari, the fisher girl', verb: 'talk', look: 'Sari, bailing her boat with a tin cup, hair stuck to her forehead.', talk: 'sari' },
        { id: 'fish-barrel', x: 1110, y: 480, w: 130, h: 130, label: 'Fish barrel', verb: 'take', look: 'A barrel of fresh-caught fish, still gleaming.', take: 'You take a fat fish. Something on this island loves fish.', givesFlag: 'hasFish' },
        { id: 'tide-pools', x: 60, y: 600, w: 200, h: 95, label: 'Tide pools', verb: 'take', look: 'Tide pools glitter with fine white sand.', take: 'You gather a pouch of fine white sand.', givesFlag: 'hasSand' },
        { id: 'sea', x: 500, y: 120, w: 300, h: 100, label: 'The sea', verb: 'look', look: 'Black water, and far out, a single light: the last ship, coming in with the tide.' },
        { id: 'exit-cottage', x: 40, y: 700, w: 240, h: 60, label: 'Back to the cottage', verb: 'go', look: 'The path climbs back to the cottage.' },
        { id: 'exit-cliff', x: 1000, y: 700, w: 240, h: 60, label: 'Up the cliff path', verb: 'go', look: 'A steep path climbs toward the cliff and the tide cave.' }
      ]
    },
    {
      id: 'cave',
      name: 'The Tide Cave',
      desc: 'A sea cave that only opens at low tide. Old charts sleep in the dark behind a locked iron door.',
      bg: { sky: '#05070f', sea: '#0a2036', accent: '#7fd4ff', ground: '#141210', motif: 'cave-glow' },
      onEnter: null,
      hotspots: [
        { id: 'cave-door', x: 480, y: 220, w: 320, h: 300, label: 'Iron door', verb: 'use', look: 'An iron door, green with salt, locked fast. The keyhole is shaped like a gull.', use: 'The door is locked. It needs the cave key.' },
        { id: 'map-scroll', x: 560, y: 560, w: 180, h: 110, label: 'Old chart', verb: 'take', look: 'A rolled sea chart, wedged behind the door.', take: 'You take the old sea chart.', givesItem: 'map', requiresFlag: 'caveOpen' },
        { id: 'paintings', x: 150, y: 250, w: 200, h: 180, label: 'Cave paintings', verb: 'look', look: 'Paintings of ships and a great light, left by keepers long dead. One shows the eastern rocks — the ship must pass them.' },
        { id: 'tide-pool', x: 900, y: 560, w: 200, h: 110, label: 'Tide pool', verb: 'look', look: 'The tide pool glows faintly blue. Small fish dart through the light.' },
        { id: 'exit-cliff', x: 40, y: 700, w: 240, h: 60, label: 'Back to the cliff path', verb: 'go', look: 'The cave mouth opens onto the cliff path.' }
      ]
    },
    {
      id: 'cliff',
      name: 'The Cliff Path',
      desc: 'A wind-cut path along the cliff. Below, the sea; above, a gull\u2019s nest — and something shiny inside it.',
      bg: { sky: '#0b1226', sea: '#0e2438', accent: '#e8e8f0', ground: '#1c1a20', motif: 'cliff-moon' },
      onEnter: { when: 'has:key', notWhen: 'keyStolen', set: 'keyStolen', take: 'key', text: 'A gull screams down from the sky and snatches the cave key from your hand! It flaps to its nest, chattering. You will have to trade for it.' },
      hotspots: [
        { id: 'gull', x: 820, y: 180, w: 200, h: 180, label: 'The thieving gull', verb: 'use', look: 'The gull guards its nest. Something brass glints among the twigs.', use: 'The gull wants something. Fish, most likely.' },
        { id: 'camar', x: 880, y: 70, w: 140, h: 100, label: 'The gull\u2019s nest', verb: 'talk', look: 'The nest is a hoard of shiny things: buttons, a spoon, and something brass.', talk: 'camar' },
        { id: 'shrine', x: 200, y: 400, w: 150, h: 170, label: 'Keeper\u2019s shrine', verb: 'look', look: 'A small shrine to keepers past. Someone left a candle here. It is still warm.' },
        { id: 'cliff-edge', x: 480, y: 560, w: 240, h: 120, label: 'Cliff edge', verb: 'look', look: 'Far below, the sea breaks white on the rocks. Far out, the last ship\u2019s light moves slowly nearer.' },
        { id: 'lighthouse-view', x: 100, y: 150, w: 220, h: 130, label: 'The lighthouse', verb: 'look', look: 'The lighthouse stands dark against the stars. Its lamp has never looked so dead.' },
        { id: 'exit-pier', x: 40, y: 700, w: 240, h: 60, label: 'Down to the pier', verb: 'go', look: 'The path drops back down to the pier.' },
        { id: 'exit-cave', x: 1000, y: 700, w: 240, h: 60, label: 'Down to the tide cave', verb: 'go', look: 'A narrow track drops to the cave mouth.' }
      ]
    }
  ],

  puzzles: [
    { id: 'p1-oil-empty', name: 'The empty reservoir', scene: 'lamp', hotspot: 'oil-reservoir', needs: ['oil'], result: 'The reservoir drinks the oil. One part of the lamp lives again.', lampPart: 'oil' },
    { id: 'p2-wick-broken', name: 'The snapped wick', scene: 'lamp', hotspot: 'wick-holder', needs: ['wick'], result: 'You fit the new wick and trim it true. The lamp has a tongue again.', lampPart: 'wick' },
    { id: 'p3-lens-dirty', name: 'The filmed lens', scene: 'lamp', hotspot: 'lens', needs: ['cloth'], result: 'You wipe the great lens until the stars shine through it. The light will have a clear road.', lampPart: 'lens' },
    { id: 'p4-crank-jammed', name: 'The seized gear', scene: 'lamp', hotspot: 'crank-gear', needs: ['oil', 'crank'], result: 'Oil, then the crank — the gear groans, shudders, and turns. The lamp can turn its face to the sea.', lampPart: 'crank' },
    { id: 'p5-cave-door', name: 'The locked cave', scene: 'cave', hotspot: 'cave-door', needs: ['key'], result: 'The key turns. The iron door swings open on the dark, and the old charts wait inside.', lampPart: null, setsFlag: 'caveOpen' },
    { id: 'p6-torn-map', name: 'The torn chart', scene: 'cottage', hotspot: 'map-desk', needs: ['map'], result: 'You spread the old chart. The route is clear: the last ship must pass the eastern rocks, where the light shines brightest.', lampPart: null, setsFlag: 'routeKnown' },
    { id: 'p7-fog-signal', name: 'The silent horn', scene: 'lamp', hotspot: 'fog-horn', needs: ['letter'], result: 'You read the code from the letter and sound the horn — long, low, patient. The sea itself seems to listen.', lampPart: 'signal' },
    { id: 'p8-leaky-boat', name: 'The leaking boat', scene: 'pier', hotspot: 'boat', needs: ['cloth'], result: 'You wedge the rag into the split plank and seal it with tar. Sari\u2019s boat holds water again.', lampPart: null, setsFlag: 'boatPatched' },
    { id: 'p9-gull-key', name: 'The thieving gull', scene: 'cliff', hotspot: 'gull', needs: [], needsFlag: 'hasFish', result: 'You offer the fish. The gull drops the cave key at your feet and snatches the fish, shrieking with joy.', lampPart: null, givesItem: 'key', setsFlag: 'keyReturned' },
    { id: 'p10-hourglass', name: 'The broken hourglass', scene: 'cottage', hotspot: 'hourglass', needs: [], needsFlag: 'hasSand', result: 'You pour the white sand in and turn the glass. Time runs again — and you know exactly how long the light has left.', lampPart: null, setsFlag: 'hourglassFixed' },
    { id: 'p11-safe-code', name: 'The iron safe', scene: 'cottage', hotspot: 'safe', needs: ['letter'], result: 'The fourteenth. The dial clicks, the safe opens — and there is the spare wick, wrapped in oilcloth.', lampPart: null, givesItem: 'wick', setsFlag: 'safeOpened' },
    { id: 'p12-final-light', name: 'The last lighting', scene: 'lamp', hotspot: 'lamp-switch', needs: ['oil', 'wick', 'cloth', 'crank'], result: 'The switch falls. The lamp catches — four parts hum as one — and the beam sweeps the black water like a slow sunrise.', lampPart: null, setsFlag: 'lampLit' }
  ],

  npcs: [
    {
      id: 'bram',
      name: 'Bram',
      scene: 'pier',
      x: 265,
      y: 410,
      trade: { needsItem: 'letter', setsFlag: 'letterShown', givesItem: 'key' },
      lines: {
        bramHelped: [
          'Ah, my back thanks you, Mira. A sailor never forgets a hand on a heavy crate.',
          'You are a good soul, keeper. The island will remember this night — whatever happens to the light.'
        ],
        letterShown: [
          'Let me see... yes. Yes! This is my boy\u2019s hand. He writes that the date — the fourteenth — is the day the safe was sealed. Your father\u2019s safe, Mira.',
          'You brought me his words, keeper. Take the cave key. The charts inside are yours now — may they guide the light home.',
          'The fog horn answers to a code, by the way. The letter holds it. Read it close, girl, when the dark comes.'
        ],
        default: [
          'Mira! The last ship passes tonight, and the lamp is dark. Have you seen my letter? A letter came for me from the mainland — my boy\u2019s handwriting, I think.',
          'The tide cave holds old charts, girl. But the door is locked, and the key... well. The key is a story of its own.',
          'That gull has stolen from every sailor on this island. It likes shiny things. Shiny, and fish.'
        ]
      }
    },
    {
      id: 'sari',
      name: 'Sari',
      scene: 'pier',
      x: 1030,
      y: 425,
      lines: {
        boatPatched: [
          'You patched her! Look — dry as a bone. Mira, you saved my father\u2019s boat. I won\u2019t forget this.',
          'Take the tide\u2019s blessing, keeper. Whatever you need at the pier, it is yours.'
        ],
        routeKnown: [
          'So the old charts say the ship must pass the eastern rocks? Then the light must be brightest on the east side. Go, Mira — light it!'
        ],
        default: [
          'Mira! My boat is taking water faster than I can bail. If it sinks, my father\u2019s nets go with it.',
          'Have you seen the gull? It took something shiny from old Bram. Thieving thing loves fish more than gold, they say.',
          'The last ship carries my brother home. If the lamp stays dark... I don\u2019t want to think about it.'
        ]
      }
    },
    {
      id: 'camar',
      name: 'Camar the Gull',
      scene: 'cliff',
      x: 950,
      y: 145,
      lines: {
        keyReturned: [
          'Skraa. (The gull is busy with its fish. It has no more interest in keys, or in you.)',
          'Kraa... (Somewhere in the nest, something else shiny glints. But the gull is watching.)'
        ],
        hasFish: [
          'Skraa?! (The gull smells the fish. It sidles closer, wings half-open, ready to trade.)',
          'Kree! Kree! (It drops something shiny at your feet — the key! — and snatches the fish.)'
        ],
        default: [
          'Skraa! Skraa! (The gull eyes you with one bright, thieving eye. Something shiny glints in its nest.)',
          'Skree! (It hops closer, then away — daring you. It clearly wants something. Fish, perhaps?)',
          'Kraa-kraa! (The gull puffs its chest. It is very proud of whatever it stole.)'
        ]
      }
    }
  ],

  items: [
    { id: 'lantern', name: 'Lantern', icon: '\uD83C\uDFF1', desc: 'Your keeper\u2019s lantern. Its small flame never goes out.' },
    { id: 'oil', name: 'Lamp oil', icon: '\uD83D\uDEE2\uFE0F', desc: 'A tin of lamp oil, half full.' },
    { id: 'wick', name: 'Spare wick', icon: '\uD83E\uDEA2', desc: 'A fresh wick, wrapped in oilcloth.' },
    { id: 'cloth', name: 'Cleaning rag', icon: '\uD83E\uDDFC', desc: 'A clean rag, good for lenses — or leaks.' },
    { id: 'key', name: 'Cave key', icon: '\uD83D\uDD11', desc: 'The iron key to the tide cave, shaped like a gull.' },
    { id: 'map', name: 'Old sea chart', icon: '\uD83D\uDDFA\uFE0F', desc: 'A chart of the island waters, showing the eastern rocks.' },
    { id: 'letter', name: 'Letter from the mainland', icon: '\u2709\uFE0F', desc: 'A letter to Bram, holding a date and a code.' },
    { id: 'crank', name: 'Crank handle', icon: '\u2699\uFE0F', desc: 'The crank handle for the lamp\u2019s turning gear.' }
  ],

  endings: [
    { id: 'ending-a', name: 'The Light Returns', condition: 'all-lamp-parts', text: 'The lamp catches. Four parts hum as one, and the beam sweeps the black water like a slow sunrise. Far out, the last ship turns toward the light — and the island breathes again. Mira, the keeper, has kept her promise.' },
    { id: 'ending-b', name: 'The Fog Horn\u2019s Answer', condition: 'signal-only', text: 'The lamp stays dark, but the fog horn sounds — long, low, patient. Out on the water, the last ship hears it and turns away from the rocks. The light is gone, but the voice of the island is not.' },
    { id: 'ending-c', name: 'Dark Water', condition: 'default', text: 'The lamp stays dark. The horn is silent. Out on the black water, the last ship keeps its course toward the rocks — and Mira can only watch from the cliff as the island\u2019s last night ends in darkness.' }
  ]
};
