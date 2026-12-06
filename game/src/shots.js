// Staged screenshots for Tidekeeper's Last Night.
// One job: given a ?shot=<name>&seed=<n> query, put the night into a fixed,
// deterministic state and freeze the scene clock there. Staging never reads
// the wall clock, so re-capturing a shot gives the same bytes.

import { FEN_LINES, FEN_NAME } from './data.js';
import { say, giveItem } from './world.js';

// The shots this game stages, in the order shots.json lists them.
export const SHOT_NAMES = ['cover', 'lantern', 'dialogue', 'complete'];

export function shotFromQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1') || 1;
  return { shot: SHOT_NAMES.includes(shot) ? shot : null, seed };
}

// Put `state` into the staged state for one named shot. Returns false when
// the name is not a staged shot.
export function applyShot(state, name) {
  const f = state.flags;
  state.shotCursor = true;
  switch (name) {
    case 'cover': {
      // Workshop mid-game: the key is found, Mira stands at the Tide Clock,
      // Fen speaks, and three hotspots read as usable.
      f.fish = true; f.catFed = true; f.key = true;
      giveItem(state, 'fish'); // fish is spent feeding the cat; remove it again
      state.inventory = state.inventory.filter((i) => i !== 'fish');
      giveItem(state, 'key');
      state.mira.x = 640; state.mira.y = 548;
      state.mira.tx = 640; state.mira.ty = 548;
      state.mira.facing = 1;
      state.mode = 'play';
      state.hint = 'key';
      state.hover = 'clock';
      state.mouse = { x: 640, y: 200, inside: true };
      state.clock = 2.5;
      say(state, FEN_NAME, FEN_LINES[1], 'fen');
      return true;
    }
    case 'lantern': {
      // The lantern room: taper lit, dial set, Mira at the great lens.
      f.fish = true; f.catFed = true; f.key = true;
      f.wound = true; f.oiled = true; f.dial = true; f.dialIndex = 1; f.taper = true;
      state.inventory = state.inventory.filter((i) => i !== 'fish');
      giveItem(state, 'key');
      giveItem(state, 'taper');
      state.scene = 'lantern';
      state.mira.x = 700; state.mira.y = 560;
      state.mira.tx = 700; state.mira.ty = 560;
      state.mira.facing = -1;
      state.mode = 'play';
      state.hint = 'lens';
      state.hover = 'lens';
      state.mouse = { x: 640, y: 260, inside: true };
      state.clock = 3.0;
      say(state, 'Mira', 'The lens is cold and dark — but my taper burns steady. Light it, and the tide turns.');
      return true;
    }
    case 'dialogue': {
      // Old Fen, portrait and all, remembering what Mira has done. The cat
      // sleeps on the rug; the clock waits behind them.
      f.fish = true; f.key = true; f.wound = true; f.oiled = true;
      state.inventory = state.inventory.filter((i) => i !== 'fish');
      giveItem(state, 'key');
      state.mira.x = 800; state.mira.y = 548;
      state.mira.tx = 800; state.mira.ty = 548;
      state.mira.facing = -1;
      state.mode = 'play';
      state.hint = 'oiled';
      state.hover = 'fen';
      state.mouse = { x: 905, y: 470, inside: true };
      state.clock = 2.0;
      say(state, FEN_NAME, FEN_LINES[2], 'fen');
      return true;
    }
    case 'complete': {
      // The ending: the beam over the sea, the clock at midnight, the town lit.
      f.fish = true; f.catFed = true; f.key = true;
      f.wound = true; f.oiled = true; f.dial = true; f.dialIndex = 1;
      f.taper = true; f.lens = true; f.ended = true;
      state.inventory = state.inventory.filter((i) => i !== 'fish');
      giveItem(state, 'key');
      giveItem(state, 'taper');
      state.solvedCount = 5;
      state.startedAt = 0;
      state.clock = 150;
      state.mode = 'ending';
      state.shotCursor = false;
      return true;
    }
    default:
      return false;
  }
}
