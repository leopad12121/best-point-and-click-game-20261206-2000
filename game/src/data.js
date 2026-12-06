// Tidekeeper's Last Night — story text, dialogue lines, puzzle definitions, tuning.
// Every name, line and number here is invented for this game.

export const GAME_TITLE = "Tidekeeper's Last Night";
export const GAME_SUBTITLE = 'a point-and-click tale of one long night';

// Canvas the game paints on (internal pixels; CSS scales it to the window).
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Layout bands, top to bottom.
export const SCENE_H = 612;      // painted scene
export const HINT_H = 30;        // hint line under the scene
export const STRIP_H = 74;       // inventory strip
export const BAR_H = 84;         // dialogue bar at the bottom

// Walk tuning.
export const WALK_SPEED = 260;   // pixels per second
export const FLOOR_Y = 548;      // where Mira's feet stand in the workshop
export const LANTERN_FLOOR_Y = 560;

// Moon phases the dial can show, in cycle order.
export const MOON_PHASES = ['new', 'crescent', 'quarter', 'gibbous', 'full'];
export const TONIGHT_PHASE = 'crescent'; // the almanac's answer for tonight

// The night's clock: the Tide Clock stopped at 11:47; midnight is the deadline.
export const CLOCK_STOPPED = '11:47';
export const CLOCK_MIDNIGHT = '12:00';

// Starting inventory.
export const START_ITEMS = ['oil', 'almanac'];

export const ITEMS = {
  oil: {
    name: 'Oil can',
    blurb: 'Brass oil can, half full. Smells of whale oil and rain.',
  },
  almanac: {
    name: 'Almanac page',
    blurb: "Tonight's folded page: waxing crescent moon, tide due at midnight.",
  },
  key: {
    name: 'Winding key',
    blurb: 'Heavy brass key, warm from the cat. Fits the Tide Clock.',
  },
  fish: {
    name: 'Dried fish',
    blurb: 'Salt-dry and stiff. The cat would sell its soul for it.',
  },
  taper: {
    name: 'Lit taper',
    blurb: 'A wax taper, burning steady. Carry the flame, not the dark.',
  },
};

// What Mira says when she looks at things (every hotspot has one).
export const LOOK_LINES = {
  clock: "The great Tide Clock. Brass hands, frozen at 11:47 — the exact minute the tide turned wrong.",
  workbench: 'My workbench: spare gears, jars of wicks, and one very smug dried fish.',
  window: 'Grey-green sea under a thin moon. The water is already higher than it should be.',
  shelves: 'Charts, spare lenses, a jar of storm-glass. Everything labelled in Fen’s shaky hand.',
  rope: 'A coil of tarred rope. It has held this lighthouse together longer than I have.',
  cat: 'Marmalade, asleep in the basket. She is lying on something brass and important-looking.',
  fen: 'Old Fen, dozing by the stove. He kept this light for forty years before me.',
  stove: 'The little stove ticks as it cools. A taper would catch here in a breath.',
  stairs: 'The stairwell winds up to the lantern room. Ninety-one steps, and I have counted them all.',
  lens: 'The great lens — four tons of glass and brass, dark tonight. It has never been dark before.',
  dial: 'The moon dial, set wrong. Someone — me, yesterday — left it on the full moon.',
  horizon: 'The night sea, flat and waiting. Somewhere out there the tide is deciding.',
  lanternStairs: 'The stairs wind back down to the workshop and the warm stove.',
  door: 'The workshop door, barred against the weather. The storm can wait outside.',
};

// Old Fen remembers what you did. One line per stage of the night.
export const FEN_LINES = [
  // 0 — the night begins
  'The clock stopped at half past eleven, Mira. If she does not tick again before midnight, the tide floods the lower town. You are the keeper now.',
  // 1 — the winding key is found
  'You found the key? Good hands. I lost it to the cat three winters ago and never had the heart to take it back.',
  // 2 — the clock winds and ticks smooth
  'She ticks again — listen to her! Smooth as a creek. Your grandmother wound her the same way, same oil, same patience.',
  // 3 — the moon dial set right
  'Crescent moon, just like the almanac said. I set that dial wrong myself, once, in ’98. The tide came in through the bakery that night.',
  // 4 — the lens is lit
  'The beam is out, child. The tide turns. Forty years I kept this light — tonight it is yours, and it is in good hands.',
];

export const FEN_NAME = 'Old Fen';
export const MIRA_NAME = 'Mira';

// Mira's spoken lines as puzzles resolve.
export const STORY_LINES = {
  takeFish: 'Dried fish. Marmalade will trade almost anything for this.',
  feedCat: 'Here, Marmalade. — There. She has left the basket... and the winding key!',
  takeKey: 'The brass winding key. Heavy, warm, and exactly what the clock needs.',
  windClock: 'The key turns... the clock ticks — but it grinds, dry as old bones. The gears need oil.',
  oilGears: 'A drop of oil on each gear. Now she ticks smooth as a creek.',
  dialWrong: 'The dial is wrong — it shows the full moon. The almanac says crescent tonight.',
  dialRight: 'Crescent. The clock chimes — one low note, like a bell under water.',
  lightTaper: 'The taper catches. A small flame, steady against the dark.',
  lightLens: 'The lens wakes. Light pours out over the sea — and the tide, at last, turns.',
  noKey: 'The clock will not wind by hand. The winding key is missing — and the cat looks far too comfortable.',
  noOil: 'The gears grind dry. The oil can is in my satchel.',
  needTaper: 'The lens is cold and dark. I need a lit taper from the stove below.',
  stairsBlocked: 'Ninety-one steps. I should finish the clock first — the lens can wait a little.',
};

// Hint line shown under the scene as the night progresses.
export const HINTS = {
  start: 'The Tide Clock stopped at 11:47. Find the winding key — the cat looks suspiciously comfortable.',
  key: 'Wind the Tide Clock with the brass key.',
  wound: 'The gears grind dry. Oil them with the oil can.',
  oiled: 'The clock ticks. Now the moon dial — the almanac says crescent tonight.',
  dial: 'The dial is set. Climb to the lantern room and light the great lens.',
  taper: 'Carry the lit taper up to the lantern room.',
  lens: 'Light the great lens with the taper.',
  done: 'The tide turns. The town is safe — for tonight.',
};

// Puzzle stages, in the order the story solves them.
export const PUZZLE_STAGES = [
  'find the winding key',
  'wind the Tide Clock',
  'oil the dry gears',
  'set the moon dial to crescent',
  'light the great lens',
];

export const ENDING_SUMMARY = (minutes, solved) =>
  `Night saved in ${minutes} — ${solved} of ${PUZZLE_STAGES.length} puzzles solved before midnight.`;
