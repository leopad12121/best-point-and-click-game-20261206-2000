// World model for Tidekeeper's Last Night: the two scenes, their hotspots,
// the game state, and the puzzle rules that move the night forward.
// This module never paints and never listens — it only knows what is true.

import {
  FLOOR_Y, LANTERN_FLOOR_Y, START_ITEMS, TONIGHT_PHASE, MOON_PHASES,
} from './data.js';

export const SCENE_WORKSHOP = 'workshop';
export const SCENE_LANTERN = 'lantern';

// A hotspot: where it sits, what the cursor says it does, where Mira stands
// to use it, and which interaction it answers.
export function workshopHotspots() {
  return [
    { id: 'clock', label: 'Tide Clock', kind: 'use', x: 530, y: 82, w: 220, h: 240, stand: { x: 640, y: FLOOR_Y } },
    { id: 'workbench', label: 'Workbench', kind: 'take', x: 130, y: 330, w: 210, h: 150, stand: { x: 235, y: FLOOR_Y } },
    { id: 'window', label: 'Arched window', kind: 'look', x: 1060, y: 90, w: 140, h: 300, stand: { x: 1130, y: FLOOR_Y } },
    { id: 'shelves', label: 'Shelves', kind: 'look', x: 370, y: 90, w: 170, h: 180, stand: { x: 455, y: FLOOR_Y } },
    { id: 'rope', label: 'Coiled rope', kind: 'look', x: 730, y: 520, w: 100, h: 55, stand: { x: 780, y: FLOOR_Y } },
    { id: 'cat', label: 'Marmalade the cat', kind: 'use', x: 380, y: 520, w: 130, h: 70, stand: { x: 445, y: FLOOR_Y } },
    { id: 'fen', label: 'Old Fen', kind: 'talk', x: 850, y: 400, w: 110, h: 150, stand: { x: 905, y: FLOOR_Y } },
    { id: 'stove', label: 'Stove', kind: 'use', x: 965, y: 430, w: 85, h: 120, stand: { x: 1005, y: FLOOR_Y } },
    { id: 'stairs', label: 'Stairs to the lantern room', kind: 'walk', x: 1210, y: 100, w: 62, h: 460, stand: { x: 1235, y: FLOOR_Y } },
    { id: 'door', label: 'Workshop door', kind: 'look', x: 16, y: 390, w: 84, h: 170, stand: { x: 60, y: FLOOR_Y } },
  ];
}

export function lanternHotspots() {
  return [
    { id: 'lens', label: 'The great lens', kind: 'use', x: 520, y: 130, w: 240, h: 260, stand: { x: 640, y: LANTERN_FLOOR_Y } },
    { id: 'dial', label: 'Moon dial', kind: 'use', x: 1000, y: 150, w: 150, h: 150, stand: { x: 1075, y: LANTERN_FLOOR_Y } },
    { id: 'horizon', label: 'Night sea', kind: 'look', x: 60, y: 380, w: 1160, h: 130, stand: { x: 640, y: LANTERN_FLOOR_Y } },
    { id: 'lanternStairs', label: 'Stairs down', kind: 'walk', x: 60, y: 130, w: 90, h: 380, stand: { x: 110, y: LANTERN_FLOOR_Y } },
  ];
}

export function hotspotsFor(scene) {
  return scene === SCENE_LANTERN ? lanternHotspots() : workshopHotspots();
}

export function hotspotAt(scene, px, py) {
  return hotspotsFor(scene).find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) || null;
}

// Fresh state for a new night. `seed` drives the decorative RNG only.
export function freshNight(seed = 1) {
  return {
    seed,
    scene: SCENE_WORKSHOP,
    clock: 0,            // scene clock, seconds; staged shots freeze it
    startedAt: 0,        // scene-clock time the night began (for the summary)
    mira: { x: 640, y: FLOOR_Y, tx: 640, ty: FLOOR_Y, facing: 1, moving: false, bob: 0 },
    flags: {
      fish: false,       // dried fish taken from the workbench
      catFed: false,     // Marmalade lured off the basket
      key: false,        // winding key in hand
      wound: false,      // clock wound with the key
      oiled: false,      // gears oiled
      dialIndex: 4,      // dial starts on 'full' (wrong)
      dial: false,       // dial set to tonight's phase
      taper: false,      // lit taper carried
      lens: false,       // great lens lit
      ended: false,
    },
    inventory: [...START_ITEMS],
    selected: null,      // inventory item id the player is holding out, or null
    dialogue: null,      // { speaker, text, portrait } or null
    hover: null,         // hotspot id under the cursor, or null
    hint: 'start',
    muted: false,
    pending: null,       // hotspot id Mira is walking to use, or null
    solvedCount: 0,
  };
}

// Which stage of Fen's memory the night is in (0..4).
export function fenStage(state) {
  const f = state.flags;
  if (f.lens) return 4;
  if (f.dial) return 3;
  if (f.wound && f.oiled) return 2;
  if (f.key) return 1;
  return 0;
}

// How many of the night's puzzles are solved.
export function solvedPuzzles(state) {
  const f = state.flags;
  return [f.key, f.wound, f.oiled, f.dial, f.lens].filter(Boolean).length;
}

// The hint key for the current moment.
export function hintKey(state) {
  const f = state.flags;
  if (f.ended || f.lens) return 'done';
  if (f.taper) return 'taper';
  if (f.dial) return 'dial';
  if (f.oiled) return 'oiled';
  if (f.wound) return 'wound';
  if (f.key) return 'key';
  return 'start';
}

// Give the player an item (once) and refresh the hint.
export function giveItem(state, id) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
  state.hint = hintKey(state);
}

// Take an item away.
export function takeItem(state, id) {
  state.inventory = state.inventory.filter((i) => i !== id);
  if (state.selected === id) state.selected = null;
  state.hint = hintKey(state);
}

// Say something in the dialogue bar. `portrait` names whose face to draw.
export function say(state, speaker, text, portrait = null) {
  state.dialogue = { speaker, text, portrait };
}

// The interaction that fires when Mira arrives at a hotspot. Returns true
// when the click did something worth a sound; false for a plain look.
export function useHotspot(state, id) {
  const f = state.flags;
  const has = (item) => state.inventory.includes(item);

  switch (id) {
    case 'workbench': {
      if (!f.fish) {
        f.fish = true;
        giveItem(state, 'fish');
        say(state, 'Mira', 'Dried fish. Marmalade will trade almost anything for this.');
        return true;
      }
      say(state, 'Mira', 'Spare gears and jars of wicks. Nothing else I need tonight.');
      return false;
    }
    case 'cat': {
      if (!f.catFed) {
        if (has('fish')) {
          f.catFed = true;
          takeItem(state, 'fish');
          say(state, 'Mira', 'Here, Marmalade. — There. She has left the basket... and the winding key!');
          return true;
        }
        say(state, 'Mira', 'Marmalade, asleep in the basket — right on top of something brass. She will not move for nothing.');
        return false;
      }
      if (!f.key) {
        f.key = true;
        giveItem(state, 'key');
        state.solvedCount = solvedPuzzles(state);
        say(state, 'Mira', 'The brass winding key. Heavy, warm, and exactly what the clock needs.');
        return true;
      }
      say(state, 'Mira', 'Marmalade is washing her paws, very pleased with herself.');
      return false;
    }
    case 'clock': {
      if (!f.key) {
        say(state, 'Mira', 'The clock will not wind by hand. The winding key is missing — and the cat looks far too comfortable.');
        return false;
      }
      if (!f.wound) {
        f.wound = true;
        say(state, 'Mira', 'The key turns... the clock ticks — but it grinds, dry as old bones. The gears need oil.');
        return true;
      }
      if (!f.oiled) {
        if (has('oil')) {
          f.oiled = true;
          say(state, 'Mira', 'A drop of oil on each gear. Now she ticks smooth as a creek.');
          return true;
        }
        say(state, 'Mira', 'The gears grind dry. The oil can is in my satchel.');
        return false;
      }
      say(state, 'Mira', f.dial
        ? 'The clock ticks true, and the dial sings with it. Midnight will find us ready.'
        : 'The clock ticks smooth. Now the moon dial — the almanac says crescent tonight.');
      return false;
    }
    case 'fen': {
      const stage = fenStage(state);
      say(state, 'Old Fen', [
        'The clock stopped at half past eleven, Mira. If she does not tick again before midnight, the tide floods the lower town. You are the keeper now.',
        'You found the key? Good hands. I lost it to the cat three winters ago and never had the heart to take it back.',
        'She ticks again — listen to her! Smooth as a creek. Your grandmother wound her the same way, same oil, same patience.',
        'Crescent moon, just like the almanac said. I set that dial wrong myself, once, in ’98. The tide came in through the bakery that night.',
        'The beam is out, child. The tide turns. Forty years I kept this light — tonight it is yours, and it is in good hands.',
      ][stage], 'fen');
      return true;
    }
    case 'stove': {
      if (!f.taper) {
        f.taper = true;
        giveItem(state, 'taper');
        say(state, 'Mira', 'The taper catches. A small flame, steady against the dark.');
        return true;
      }
      say(state, 'Mira', 'The stove ticks as it cools. My taper is already burning.');
      return false;
    }
    case 'stairs': {
      state.scene = SCENE_LANTERN;
      state.mira.x = 130; state.mira.y = LANTERN_FLOOR_Y;
      state.mira.tx = 130; state.mira.ty = LANTERN_FLOOR_Y;
      state.pending = null;
      say(state, 'Mira', 'The lantern room. Cold air, and the great lens waiting in the dark.');
      return true;
    }
    case 'lanternStairs': {
      state.scene = SCENE_WORKSHOP;
      state.mira.x = 1180; state.mira.y = FLOOR_Y;
      state.mira.tx = 1180; state.mira.ty = FLOOR_Y;
      state.pending = null;
      say(state, 'Mira', 'Back in the workshop, where the stove is warm.');
      return true;
    }
    case 'dial': {
      f.dialIndex = (f.dialIndex + 1) % MOON_PHASES.length;
      const phase = MOON_PHASES[f.dialIndex];
      if (phase === TONIGHT_PHASE) {
        f.dial = true;
        say(state, 'Mira', 'Crescent. The clock chimes — one low note, like a bell under water.');
        return true;
      }
      say(state, 'Mira', `The dial turns to the ${phase} moon. Not tonight's phase — the almanac says crescent.`);
      return true;
    }
    case 'lens': {
      if (!f.taper) {
        say(state, 'Mira', 'The lens is cold and dark. I need a lit taper from the stove below.');
        return false;
      }
      if (!f.lens) {
        f.lens = true;
        f.ended = true;
        state.solvedCount = solvedPuzzles(state);
        say(state, 'Mira', 'The lens wakes. Light pours out over the sea — and the tide, at last, turns.');
        return true;
      }
      return false;
    }
    default: {
      // Plain look hotspots: window, shelves, rope, door, horizon.
      const lines = {
        window: 'Grey-green sea under a thin moon. The water is already higher than it should be.',
        shelves: 'Charts, spare lenses, a jar of storm-glass. Everything labelled in Fen’s shaky hand.',
        rope: 'A coil of tarred rope. It has held this lighthouse together longer than I have.',
        door: 'The workshop door, barred against the weather. The storm can wait outside.',
        horizon: 'The night sea, flat and waiting. Somewhere out there the tide is deciding.',
      };
      say(state, 'Mira', lines[id] || 'Nothing more to see here.');
      return false;
    }
  }
}

// A plain snapshot of the night for determinism checks: same seed + scene +
// flags must always give the same snapshot.
export function snapshotNight(state) {
  return JSON.stringify({
    scene: state.scene,
    mira: [Math.round(state.mira.x), Math.round(state.mira.y)],
    flags: state.flags,
    inventory: state.inventory,
    hint: state.hint,
  });
}
