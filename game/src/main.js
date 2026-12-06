// Tidekeeper's Last Night — entrypoint: the state machine, the game loop,
// the dialogue bar, the inventory strip and the hint line.
// One job: own the night's flow and wire the modules together.

import { VIEW_W, VIEW_H, FEN_LINES, FEN_NAME, MIRA_NAME } from './data.js';
import {
  freshNight, hotspotsFor, useHotspot, say, hintKey, solvedPuzzles,
} from './world.js';
import { sendMira, stepWalk } from './walk.js';
import { renderGame } from './render.js';
import { attachInput } from './input.js';
import {
  setMuted, isMuted, playTick, playChime, playGull, playCrackle,
  playStep, playPick, playBeam,
} from './sound.js';
import { shotFromQuery, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const { shot, seed } = shotFromQuery(window.location.search);
const state = freshNight(seed);
state.mode = 'title';
state.mouse = { x: 0, y: 0, inside: false };
state.startedAt = 0;

// In shot mode the scene clock is frozen and one frame is painted.
const shotMode = shot ? applyShot(state, shot) : false;

// For play-tests over CDP: the live state, read-only from outside.
window.__tide = { state, version: 1 };

function startNight() {
  state.mode = 'play';
  state.startedAt = state.clock;
  say(state, FEN_NAME, FEN_LINES[0], 'fen');
}

function beginEnding() {
  state.mode = 'ending';
  state.solvedCount = solvedPuzzles(state);
  playBeam();
}

function arriveAtHotspot(id) {
  const before = { ...state.flags };
  const acted = useHotspot(state, id);
  state.hint = hintKey(state);
  // Sounds answer what just happened.
  if (id === 'clock' && state.flags.wound && !before.wound) playTick();
  if (id === 'clock' && state.flags.oiled && !before.oiled) playTick();
  if (id === 'dial' && state.flags.dial && !before.dial) playChime();
  if (id === 'stove' && state.flags.taper && !before.taper) playCrackle();
  if (id === 'window') playGull();
  if ((id === 'workbench' || id === 'cat') && acted) playPick();
  if (id === 'lens' && state.flags.lens) beginEnding();
}

attachInput(canvas, state, {
  onHotspot(id) {
    if (state.mode === 'title') {
      startNight();
      return;
    }
    if (state.mode === 'ending' || state.flags.ended) return;
    const spot = hotspotsFor(state.scene).find((h) => h.id === id);
    if (!spot) return;
    state.pending = id;
    sendMira(state, spot.stand.x, spot.stand.y);
  },
  onFloor(x, y) {
    if (state.mode === 'title') {
      startNight();
      return;
    }
    if (state.mode === 'ending' || state.flags.ended) return;
    state.pending = null;
    sendMira(state, x, y);
  },
  onSlot(index) {
    if (state.mode !== 'play') return;
    const item = state.inventory[index];
    if (!item) return;
    state.selected = state.selected === item ? null : item;
    if (state.selected) playPick();
  },
  onAdvance() {
    if (state.mode === 'ending' || state.flags.ended) {
      // The ending waits for one more click, then the night begins again.
      const again = freshNight(seed);
      Object.assign(state, again);
      state.mode = 'title';
      state.mouse = { x: 0, y: 0, inside: false };
      return;
    }
    state.dialogue = null;
  },
  onMute() {
    setMuted(!isMuted());
    state.muted = isMuted();
  },
  onEscape() {
    state.dialogue = null;
  },
});

let lastTime = 0;
let lastTickSecond = -1;
let lastStepAt = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (!shotMode && state.mode === 'play') {
    state.clock += dt;
    const walkState = stepWalk(state, dt);
    if (state.mira.moving && state.clock - lastStepAt > 0.35) {
      lastStepAt = state.clock;
      playStep();
    }
    if (walkState === 'arrived' && state.pending) {
      const id = state.pending;
      state.pending = null;
      arriveAtHotspot(id);
    }
    // The wound clock ticks once a second.
    if (state.flags.wound && state.flags.oiled) {
      const second = Math.floor(state.clock);
      if (second !== lastTickSecond) {
        lastTickSecond = second;
        playTick();
      }
    }
  } else if (!shotMode && state.mode !== 'play') {
    // The title and ending screens still breathe.
    state.clock += dt;
  }
  renderGame(ctx, state);
  if (!shotMode) requestAnimationFrame(frame);
}

if (shotMode) {
  renderGame(ctx, state);
  document.title = `Tidekeeper's Last Night — shot ${shot}`;
} else {
  document.title = "Tidekeeper's Last Night";
  requestAnimationFrame(frame);
}

// Keep the status line honest for screen readers.
const status = document.getElementById('status');
if (status) {
  status.textContent = shotMode
    ? `Tidekeeper's Last Night, staged screenshot ${shot}.`
    : "Tidekeeper's Last Night: a point-and-click adventure. Click anywhere to begin.";
}
