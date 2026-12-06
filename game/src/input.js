// Pointer and keyboard input for Tidekeeper's Last Night.
// One job: turn mouse moves, clicks and keys into game actions, and say what
// the cursor should look like over each hotspot. It never paints anything.

import { VIEW_W, VIEW_H, SCENE_H, HINT_H, STRIP_H } from './data.js';
import { hotspotAt, hotspotsFor } from './world.js';

// Inventory slots: 8 slots in a row, starting at the left of the strip.
export const SLOT_COUNT = 8;
export const SLOT_SIZE = 58;
export const SLOT_GAP = 12;
export const SLOT_X0 = 200;
export const SLOT_Y0 = SCENE_H + HINT_H + 8;

// The mute button's rectangle, shared by the painter and the pointer code.
export function muteBtnRect() {
  return { x: 1180, y: SCENE_H + HINT_H + 40, w: 76, h: 24 };
}

export function slotRect(index) {
  return {
    x: SLOT_X0 + index * (SLOT_SIZE + SLOT_GAP),
    y: SLOT_Y0,
    w: SLOT_SIZE,
    h: SLOT_SIZE,
  };
}

export function slotAt(state, px, py) {
  if (py < SLOT_Y0 || py > SLOT_Y0 + SLOT_SIZE) return -1;
  for (let i = 0; i < SLOT_COUNT; i++) {
    const r = slotRect(i);
    if (px >= r.x && px <= r.x + r.w) return i;
  }
  return -1;
}

// What the cursor says over a point: 'look', 'take', 'use', 'talk', 'walk',
// or 'ui' over the inventory strip.
export function cursorKindAt(state, px, py) {
  if (py >= SCENE_H + HINT_H && py < SCENE_H + HINT_H + STRIP_H) return 'ui';
  if (py >= SCENE_H) return 'ui';
  const hit = hotspotAt(state.scene, px, py);
  if (hit) return hit.kind;
  return 'walk';
}

// Convert a client-space pointer event to game-space coordinates.
function toGame(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

// Wire the canvas up. `hooks` is what the game does with each gesture:
//   onHotspot(id) — Mira should walk to a hotspot and use it
//   onFloor(x, y) — Mira should walk to a bare floor point
//   onSlot(index) — an inventory slot was clicked
//   onAdvance()   — a click while dialogue is open (closes it)
//   onMute()      — the M key
//   onEscape()    — the Escape key
export function attachInput(canvas, state, hooks) {
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(canvas, event);
    state.mouse = { x: p.x, y: p.y, inside: true };
    state.hover = p.y < SCENE_H ? hotspotAt(state.scene, p.x, p.y)?.id ?? null : null;
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse = { x: 0, y: 0, inside: false };
    state.hover = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(canvas, event);
    state.mouse = { x: p.x, y: p.y, inside: true };
    if (state.dialogue) {
      hooks.onAdvance();
      return;
    }
    if (p.y >= SCENE_H + HINT_H && p.y < SCENE_H + HINT_H + STRIP_H) {
      const mb = muteBtnRect();
      if (p.x >= mb.x && p.x <= mb.x + mb.w && p.y >= mb.y && p.y <= mb.y + mb.h) {
        hooks.onMute();
        return;
      }
      const slot = slotAt(state, p.x, p.y);
      if (slot >= 0) hooks.onSlot(slot);
      return;
    }
    if (p.y >= SCENE_H) return;
    const hit = hotspotAt(state.scene, p.x, p.y);
    if (hit) hooks.onHotspot(hit.id);
    else hooks.onFloor(p.x, Math.min(p.y, state.scene === 'lantern' ? 560 : 548));
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hooks.onEscape();
    } else if (event.key === 'm' || event.key === 'M') {
      hooks.onMute();
    }
  });
}

// All hotspots of the current scene, for the hover glow pass.
export function currentHotspots(state) {
  return hotspotsFor(state.scene);
}
