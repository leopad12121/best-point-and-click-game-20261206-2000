// All canvas painting for Tidekeeper's Last Night.
// One job: turn the world state into a picture. Every picture it draws comes
// from code — no images, no fonts loaded, no network. All motion reads the
// scene clock, never the wall clock, so a staged shot is deterministic.

import {
  VIEW_W, VIEW_H, SCENE_H, HINT_H, STRIP_H, BAR_H, ITEMS, HINTS,
  FEN_NAME, MIRA_NAME, MOON_PHASES, TONIGHT_PHASE,
} from './data.js';
import { makeRng } from './rng.js';
import { hotspotsFor } from './world.js';
import { slotRect, slotAt, SLOT_COUNT, cursorKindAt, muteBtnRect } from './input.js';

const TEAL_DARK = '#0b2229';
const TEAL_WALL = '#14363f';
const TEAL_WALL_LT = '#1d4a55';
const WOOD = '#4a3423';
const WOOD_DARK = '#2e2013';
const BRASS = '#c9973f';
const BRASS_DARK = '#8a6a2a';
const AMBER = '#e8a33d';
const AMBER_SOFT = '#f2c979';
const COAT = '#a63c2a';
const COAT_DARK = '#7e2c1e';
const SEA = '#5d7a6e';
const SEA_DARK = '#33504a';
const MOON = '#e8e4c8';
const INK = '#f4ead2';
const INK_DIM = '#b8ab8a';

// ---- small drawing helpers ------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function text(ctx, str, x, y, size, color, font = 'Georgia, serif', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// A soft radial glow, for lamps, the moon and the lens.
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// ---- the workshop ----------------------------------------------------------

function drawWorkshop(ctx, state, t) {
  const rng = makeRng(state.seed);
  // Wall and floor.
  const wall = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wall.addColorStop(0, TEAL_WALL);
  wall.addColorStop(0.75, TEAL_DARK);
  wall.addColorStop(1, '#081a1f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  // Wooden floor.
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, 500, VIEW_W, SCENE_H - 500);
  ctx.fillStyle = WOOD_DARK;
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(0, 500 + i * 7, VIEW_W, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 500, VIEW_W, 4);
  // Warm lamplight pooling from the stove and the lantern.
  glow(ctx, 1000, 430, 260, 'rgba(232,163,61,0.55)', 0.5);
  glow(ctx, 640, 200, 300, 'rgba(232,163,61,0.35)', 0.35);
  glow(ctx, 1130, 220, 200, 'rgba(210,225,200,0.4)', 0.3);

  drawWindow(ctx, state, t);
  drawShelves(ctx);
  drawClock(ctx, state, t);
  drawWorkbench(ctx, state, t);
  drawDoor(ctx);
  drawRope(ctx);
  drawCat(ctx, state, t);
  drawStoveAndFen(ctx, state, t);
  drawStairs(ctx);
  drawDust(ctx, rng, t);
}

function drawWindow(ctx, state, t) {
  // Arched window, right wall: the grey-green sea and the moon.
  const x = 1060, y = 90, w = 140, h = 300;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 60);
  ctx.quadraticCurveTo(x + w / 2, y - 40, x + w, y + 60);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  const sea = ctx.createLinearGradient(0, y, 0, y + h);
  sea.addColorStop(0, '#7d94a0');
  sea.addColorStop(0.45, SEA);
  sea.addColorStop(1, SEA_DARK);
  ctx.fillStyle = sea;
  ctx.fillRect(x, y, w, h);
  // Moon and its path on the water.
  circle(ctx, x + 100, y + 55, 22);
  ctx.fillStyle = MOON;
  ctx.fill();
  ctx.fillStyle = 'rgba(232,228,200,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + 78 + i * 3, y + 150 + i * 26, 46 - i * 6, 3);
  }
  // Slow waves.
  ctx.strokeStyle = 'rgba(240,240,220,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const wy = y + 130 + i * 42;
    for (let px = x; px <= x + w; px += 8) {
      const py = wy + Math.sin(px * 0.06 + t * 0.8 + i * 2) * 3;
      if (px === x) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Brass frame, mullions and a glinting latch (the hotspot's affordance).
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 60);
  ctx.quadraticCurveTo(x + w / 2, y - 40, x + w, y + 60);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 10);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + 200);
  ctx.lineTo(x + w, y + 200);
  ctx.stroke();
  circle(ctx, x + w - 14, y + h - 40, 6);
  ctx.fillStyle = BRASS;
  ctx.fill();
}

function drawShelves(ctx) {
  // Two planks of charts, jars and storm-glass, left wall.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(370, 150, 170, 10);
  ctx.fillRect(370, 250, 170, 10);
  ctx.fillStyle = '#6d4e30';
  ctx.fillRect(370, 145, 170, 5);
  ctx.fillRect(370, 245, 170, 5);
  // Jars and rolled charts.
  const jars = ['#7fa08a', '#c9a35a', '#8a6a9a', '#b0703a', '#5d8a7a'];
  jars.forEach((c, i) => {
    ctx.fillStyle = c;
    rr(ctx, 382 + i * 32, 118 - (i % 2) * 8, 22, 32 + (i % 2) * 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(385 + i * 32, 122 - (i % 2) * 8, 4, 20);
  });
  ctx.fillStyle = '#d8c9a0';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(400 + i * 46, 232);
    ctx.rotate(-0.12 + i * 0.1);
    ctx.fillRect(-22, -7, 44, 14);
    ctx.restore();
  }
  ctx.fillStyle = '#c9b183';
  ctx.fillRect(520, 210, 14, 40);
}

function drawClock(ctx, state, t) {
  // The great brass Tide Clock, the room's focal point.
  const cx = 640, cy = 200, r = 118;
  glow(ctx, cx, cy, r + 60, 'rgba(232,163,61,0.5)', 0.4);
  // Brass rim and face.
  circle(ctx, cx, cy, r);
  ctx.fillStyle = BRASS_DARK;
  ctx.fill();
  circle(ctx, cx, cy, r - 10);
  ctx.fillStyle = '#e9d9a8';
  ctx.fill();
  circle(ctx, cx, cy, r - 10);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Hour ticks and numerals.
  ctx.fillStyle = '#3a2c14';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const tx = cx + Math.cos(a) * (r - 34);
    const ty = cy + Math.sin(a) * (r - 34);
    ctx.fillText(String(i), tx, ty);
  }
  // Tide arc: a thin blue-green ring showing the tide's rise.
  ctx.strokeStyle = '#3d7a72';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 52, Math.PI * 0.5, Math.PI * 0.5 + Math.PI * 1.2);
  ctx.stroke();
  // Hands: stopped at 11:47 until the clock is wound and oiled; then the
  // minute hand creeps with the scene clock.
  const wound = state.flags.wound && state.flags.oiled;
  const mins = wound ? 47 + t * 0.4 : 47;
  const hourAngle = ((11 + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minAngle = (mins / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2a2010';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * 52, cy + Math.sin(hourAngle) * 52);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minAngle) * 82, cy + Math.sin(minAngle) * 82);
  ctx.stroke();
  circle(ctx, cx, cy, 8);
  ctx.fillStyle = BRASS;
  ctx.fill();
  // A small brass pendulum window below the face.
  rr(ctx, cx - 26, cy + r - 6, 52, 42, 8);
  ctx.fillStyle = '#2a1f10';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
  const swing = wound ? Math.sin(t * 2.2) * 0.35 : 0;
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r + 2);
  ctx.lineTo(cx + Math.sin(swing) * 26, cy + r + 30);
  ctx.stroke();
  circle(ctx, cx + Math.sin(swing) * 26, cy + r + 32, 7);
  ctx.fillStyle = BRASS;
  ctx.fill();
  // Brass plaque under the clock.
  rr(ctx, cx - 46, cy + r + 48, 92, 20, 4);
  ctx.fillStyle = BRASS_DARK;
  ctx.fill();
  text(ctx, 'TIDE CLOCK', cx, cy + r + 63, 11, '#e9d9a8', 'Georgia, serif', 'center');
}

function drawWorkbench(ctx, state, t) {
  // Workbench, left: tools, jars, and the dried fish while it lasts.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(130, 330, 210, 16);
  ctx.fillStyle = '#6d4e30';
  ctx.fillRect(130, 330, 210, 5);
  ctx.fillStyle = '#3d2a18';
  ctx.fillRect(140, 346, 12, 134);
  ctx.fillRect(318, 346, 12, 134);
  // Tools: a wrench, a screwdriver, a small hammer.
  ctx.strokeStyle = '#c8c0a8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(160, 322);
  ctx.lineTo(185, 318);
  ctx.stroke();
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(210, 320);
  ctx.lineTo(228, 326);
  ctx.stroke();
  // Jars on the bench.
  ctx.fillStyle = '#7fa08a';
  rr(ctx, 250, 300, 26, 30, 4);
  ctx.fill();
  ctx.fillStyle = '#c9a35a';
  rr(ctx, 282, 304, 22, 26, 4);
  ctx.fill();
  // The dried fish — gone once Mira takes it.
  if (!state.flags.fish) {
    ctx.save();
    ctx.translate(185, 312);
    ctx.rotate(-0.15);
    ctx.fillStyle = '#d8b96a';
    ellipse(ctx, 0, 0, 26, 8);
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(34, -8);
    ctx.lineTo(34, 8);
    ctx.closePath();
    ctx.fill();
    circle(ctx, -18, -2, 2);
    ctx.fillStyle = '#2a2010';
    ctx.fill();
    ctx.restore();
    // A glint so the fish reads as takeable.
    ctx.fillStyle = 'rgba(255,240,180,0.9)';
    ctx.fillRect(168, 306, 10, 2);
  }
  // Brass corner fittings: the affordance, even without hover.
  ctx.fillStyle = BRASS;
  [[130, 330], [330, 330]].forEach(([x, y]) => {
    circle(ctx, x + 5, y + 5, 4);
    ctx.fill();
  });
}

function drawDoor(ctx) {
  // Barred workshop door, far left.
  ctx.fillStyle = '#3d2a18';
  rr(ctx, 16, 390, 84, 170, 6);
  ctx.fill();
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(24, 398, 68, 154);
  ctx.strokeStyle = '#2a1f10';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(24, 420 + i * 34);
    ctx.lineTo(92, 420 + i * 34);
    ctx.stroke();
  }
  ctx.fillStyle = '#6d4e30';
  ctx.fillRect(16, 452, 84, 12);
  circle(ctx, 88, 480, 6);
  ctx.fillStyle = BRASS;
  ctx.fill();
}

function drawRope(ctx) {
  // Coiled tarred rope on the floor.
  ctx.strokeStyle = '#8a6f4a';
  ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) {
    ellipse(ctx, 780, 548 - i * 2, 44 - i * 7, 12 - i * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6d5638';
  ctx.beginPath();
  ctx.moveTo(820, 540);
  ctx.quadraticCurveTo(850, 528, 862, 548);
  ctx.stroke();
}

function drawCat(ctx, state, t) {
  // Marmalade, the sleepy tabby, curled in her basket on the rug.
  const x = 445, y = 552;
  // Rug.
  ellipse(ctx, x, y + 22, 110, 16);
  ctx.fillStyle = '#7a3a2e';
  ctx.fill();
  ellipse(ctx, x, y + 22, 84, 11);
  ctx.fillStyle = '#a6533f';
  ctx.fill();
  // Basket.
  ctx.fillStyle = '#8a6f4a';
  rr(ctx, x - 52, y - 6, 104, 30, 10);
  ctx.fill();
  ctx.strokeStyle = '#6d5638';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 46 + i * 22, y - 4);
    ctx.lineTo(x - 46 + i * 22, y + 22);
    ctx.stroke();
  }
  // The cat: a curled tabby, breathing slowly. After she is fed she sits up
  // beside the basket instead, and the key lies where she slept.
  const breathe = Math.sin(t * 1.4) * 1.5;
  if (!state.flags.catFed) {
    ellipse(ctx, x, y - 8 + breathe * 0.4, 40, 18 + breathe);
    ctx.fillStyle = '#c98a4a';
    ctx.fill();
    // Stripes.
    ctx.strokeStyle = '#8a5a2a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12, y - 24);
      ctx.lineTo(x + i * 12, y - 12);
      ctx.stroke();
    }
    // Head tucked in, one ear showing.
    circle(ctx, x - 34, y - 14, 13);
    ctx.fillStyle = '#c98a4a';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 44, y - 24);
    ctx.lineTo(x - 40, y - 34);
    ctx.lineTo(x - 34, y - 24);
    ctx.closePath();
    ctx.fill();
    // Tail curled around the basket rim.
    ctx.strokeStyle = '#c98a4a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 38, y - 6);
    ctx.quadraticCurveTo(x + 56, y + 6, x + 44, y + 18);
    ctx.stroke();
  } else {
    // Sitting up, tail wrapped around her paws, watching Mira.
    ellipse(ctx, x + 58, y + 2, 22, 26);
    ctx.fillStyle = '#c98a4a';
    ctx.fill();
    circle(ctx, x + 58, y - 26, 15);
    ctx.fillStyle = '#c98a4a';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 46, y - 36);
    ctx.lineTo(x + 48, y - 48);
    ctx.lineTo(x + 56, y - 38);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 62, y - 38);
    ctx.lineTo(x + 70, y - 48);
    ctx.lineTo(x + 72, y - 36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a2010';
    circle(ctx, x + 52, y - 28, 2);
    ctx.fill();
    circle(ctx, x + 64, y - 28, 2);
    ctx.fill();
    // The brass winding key, left behind in the basket.
    if (!state.flags.key) {
      ctx.save();
      ctx.translate(x - 6, y - 8);
      ctx.rotate(0.5);
      ctx.fillStyle = BRASS;
      ctx.fillRect(-4, -16, 8, 26);
      circle(ctx, 0, -18, 9);
      ctx.fill();
      ctx.fillStyle = '#0b2229';
      circle(ctx, 0, -18, 4);
      ctx.fill();
      ctx.fillStyle = BRASS;
      ctx.fillRect(4, 6, 10, 3);
      ctx.fillRect(4, 12, 8, 3);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,240,180,0.9)';
      ctx.fillRect(x - 16, y - 30, 8, 2);
    }
  }
}

function drawStoveAndFen(ctx, state, t) {
  // The little stove, its pipe, and Old Fen dozing beside it.
  const flicker = 0.75 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.08;
  glow(ctx, 1005, 470, 90, 'rgba(232,140,50,0.6)', 0.45 * flicker);
  // Stove body.
  ctx.fillStyle = '#2e2a26';
  rr(ctx, 965, 440, 85, 110, 8);
  ctx.fill();
  ctx.fillStyle = '#1c1a18';
  rr(ctx, 978, 470, 59, 40, 6);
  ctx.fill();
  // Fire glow in the stove mouth.
  ctx.fillStyle = `rgba(240,150,40,${0.75 * flicker})`;
  rr(ctx, 984, 478, 47, 26, 4);
  ctx.fill();
  ctx.fillStyle = `rgba(250,210,110,${0.8 * flicker})`;
  rr(ctx, 992, 486, 31, 14, 3);
  ctx.fill();
  // Pipe up the wall.
  ctx.fillStyle = '#3a3630';
  ctx.fillRect(998, 330, 18, 112);
  ctx.fillStyle = BRASS;
  ctx.fillRect(994, 428, 26, 6);
  // Fen, dozing in his chair: grey beard, cap, blanket.
  const fx = 905, fy = 548;
  const doze = Math.sin(t * 1.1) * 2;
  // Chair.
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(fx - 42, fy - 96, 10, 96);
  ctx.fillRect(fx - 42, fy - 96, 84, 10);
  // Body under a blanket.
  ctx.fillStyle = '#5a4a6a';
  rr(ctx, fx - 34, fy - 78, 68, 78, 12);
  ctx.fill();
  ctx.fillStyle = '#7a6a8a';
  rr(ctx, fx - 34, fy - 40, 68, 40, 10);
  ctx.fill();
  // Head, beard, cap.
  circle(ctx, fx, fy - 96 + doze, 20);
  ctx.fillStyle = '#d8b89a';
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(fx - 18, fy - 92 + doze);
  ctx.quadraticCurveTo(fx, fy - 66 + doze, fx + 18, fy - 92 + doze);
  ctx.quadraticCurveTo(fx, fy - 78 + doze, fx - 18, fy - 92 + doze);
  ctx.fill();
  ctx.fillStyle = '#3a4a3a';
  ctx.beginPath();
  ctx.arc(fx, fy - 102 + doze, 20, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(fx - 20, fy - 104 + doze, 40, 6);
  // Closed eyes.
  ctx.strokeStyle = '#2a2010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx - 10, fy - 98 + doze);
  ctx.lineTo(fx - 4, fy - 98 + doze);
  ctx.moveTo(fx + 4, fy - 98 + doze);
  ctx.lineTo(fx + 10, fy - 98 + doze);
  ctx.stroke();
  // A "Z" drifting up while he dozes.
  if (!state.flags.lens) {
    const zy = fy - 140 + (Math.sin(t * 0.7) * 6);
    text(ctx, 'z', fx + 26, zy, 20, 'rgba(244,234,210,0.8)', 'Georgia, serif', 'left');
    text(ctx, 'z', fx + 38, zy - 14, 14, 'rgba(244,234,210,0.5)', 'Georgia, serif', 'left');
  }
}

function drawStairs(ctx) {
  // The stairwell up to the lantern room, right edge.
  ctx.fillStyle = '#081a1f';
  rr(ctx, 1210, 100, 62, 460, 8);
  ctx.fill();
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 4;
  rr(ctx, 1210, 100, 62, 460, 8);
  ctx.stroke();
  ctx.fillStyle = '#2a2010';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(1216, 480 - i * 40, 50, 8);
  }
  // A lit wall sconce marks the way up.
  glow(ctx, 1241, 130, 40, 'rgba(232,163,61,0.6)', 0.5);
  circle(ctx, 1241, 130, 6);
  ctx.fillStyle = AMBER;
  ctx.fill();
}

function drawDust(ctx, rng, t) {
  // Dust motes drifting in the lamplight — seeded, so they never jump.
  ctx.fillStyle = 'rgba(244,234,210,0.35)';
  for (let i = 0; i < 26; i++) {
    const x = rng.range(60, 1220);
    const y = rng.range(60, 560);
    const drift = Math.sin(t * 0.4 + i) * 6;
    circle(ctx, x + drift, y, 1.4);
    ctx.fill();
  }
}

// ---- the lantern room ------------------------------------------------------

function drawLanternRoom(ctx, state, t) {
  const rng = makeRng(state.seed + 7);
  // Night sky through the glass, sea below.
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  sky.addColorStop(0, '#0a1a28');
  sky.addColorStop(0.55, '#122c3a');
  sky.addColorStop(1, '#0b2229');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  // Stars, seeded.
  ctx.fillStyle = 'rgba(240,240,220,0.85)';
  for (let i = 0; i < 60; i++) {
    const x = rng.range(20, 1260);
    const y = rng.range(20, 330);
    const tw = 0.5 + Math.sin(t * 1.5 + i * 1.7) * 0.4;
    ctx.globalAlpha = Math.max(0.15, tw);
    circle(ctx, x, y, rng.range(0.8, 1.8));
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The moon, high over the sea.
  circle(ctx, 300, 110, 34);
  ctx.fillStyle = MOON;
  ctx.fill();
  circle(ctx, 288, 100, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fill();
  circle(ctx, 312, 122, 5);
  ctx.fill();
  // Sea horizon.
  ctx.fillStyle = SEA_DARK;
  ctx.fillRect(0, 380, VIEW_W, 130);
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 380, VIEW_W, 6);
  ctx.strokeStyle = 'rgba(232,228,200,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const wy = 410 + i * 22;
    for (let px = 0; px <= VIEW_W; px += 16) {
      const py = wy + Math.sin(px * 0.02 + t * 0.7 + i * 2.4) * 3;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Floor of the lantern room.
  ctx.fillStyle = WOOD;
  ctx.fillRect(0, 510, VIEW_W, SCENE_H - 510);
  ctx.fillStyle = WOOD_DARK;
  for (let i = 0; i < 10; i++) ctx.fillRect(0, 510 + i * 10, VIEW_W, 1);
  // The beam, once the lens is lit: it sweeps the sea.
  if (state.flags.lens) {
    const sweep = Math.sin(t * 0.5) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.5;
    const beam = ctx.createLinearGradient(640, 260, 640 + Math.cos(sweep) * 600, 380);
    beam.addColorStop(0, 'rgba(250,230,160,0.9)');
    beam.addColorStop(1, 'rgba(250,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(640, 260);
    ctx.lineTo(640 + Math.cos(sweep - 0.35) * 700, 470);
    ctx.lineTo(640 + Math.cos(sweep + 0.35) * 700, 470);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    glow(ctx, 640, 260, 220, 'rgba(250,230,160,0.7)', 0.6);
  }
  drawLens(ctx, state, t);
  drawMoonDial(ctx, state, t);
  drawLanternStairs(ctx);
}

function drawLens(ctx, state, t) {
  // The great lens in its brass frame, centre of the room.
  const cx = 640, cy = 260;
  ctx.fillStyle = '#2e2a26';
  rr(ctx, cx - 130, cy - 130, 260, 260, 14);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 6;
  rr(ctx, cx - 130, cy - 130, 260, 260, 14);
  ctx.stroke();
  // Faceted glass: concentric rings, glowing once lit.
  const lit = state.flags.lens;
  for (let i = 5; i >= 1; i--) {
    circle(ctx, cx, cy, i * 22);
    ctx.fillStyle = lit ? `rgba(250,230,160,${0.25 + i * 0.1})` : `rgba(120,150,170,${0.12 + i * 0.04})`;
    ctx.fill();
    ctx.strokeStyle = BRASS_DARK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  circle(ctx, cx, cy, 18);
  ctx.fillStyle = lit ? '#fdf3c0' : '#8aa0b0';
  ctx.fill();
  if (lit) glow(ctx, cx, cy, 90, 'rgba(250,230,160,0.8)', 0.7);
  // Brass struts.
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 5;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 130, cy + dy * 130);
    ctx.lineTo(cx + dx * 92, cy + dy * 92);
    ctx.stroke();
  }
  text(ctx, 'THE GREAT LENS', cx, cy + 158, 12, '#b8ab8a', 'Georgia, serif', 'center');
}

function drawMoonDial(ctx, state, t) {
  // The moon dial: a brass ring showing the phase it is set to.
  const cx = 1075, cy = 225, r = 62;
  circle(ctx, cx, cy, r);
  ctx.fillStyle = BRASS_DARK;
  ctx.fill();
  circle(ctx, cx, cy, r - 8);
  ctx.fillStyle = '#1d2c33';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawMoonPhase(ctx, cx, cy, 30, MOON_PHASES[state.flags.dialIndex]);
  text(ctx, 'MOON DIAL', cx, cy + r + 20, 12, '#b8ab8a', 'Georgia, serif', 'center');
  // A small brass pointer showing tonight's target is crescent.
  text(ctx, 'set to crescent', cx, cy + r + 38, 11, '#8a7a5a', 'Georgia, serif', 'center');
}

// Paint one moon phase: new, crescent, quarter, gibbous or full.
function drawMoonPhase(ctx, cx, cy, r, phase) {
  ctx.save();
  circle(ctx, cx, cy, r);
  ctx.fillStyle = '#31424c';
  ctx.fill();
  ctx.clip();
  if (phase === 'new') {
    // Dark disc: nothing lit.
  } else if (phase === 'full') {
    circle(ctx, cx, cy, r);
    ctx.fillStyle = MOON;
    ctx.fill();
  } else if (phase === 'crescent') {
    circle(ctx, cx - r * 0.28, cy, r * 0.8);
    ctx.fillStyle = MOON;
    ctx.fill();
    circle(ctx, cx + r * 0.28, cy - r * 0.1, r * 0.75);
    ctx.fillStyle = '#31424c';
    ctx.fill();
  } else if (phase === 'quarter') {
    ctx.fillStyle = MOON;
    ctx.fillRect(cx, cy - r, r, r * 2);
  } else {
    circle(ctx, cx, cy, r);
    ctx.fillStyle = MOON;
    ctx.fill();
    circle(ctx, cx + r * 0.55, cy, r * 0.6);
    ctx.fillStyle = '#31424c';
    ctx.fill();
  }
  ctx.restore();
  circle(ctx, cx, cy, r);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLanternStairs(ctx) {
  // Stairwell back down, left edge.
  ctx.fillStyle = '#081a1f';
  rr(ctx, 60, 130, 90, 380, 8);
  ctx.fill();
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 4;
  rr(ctx, 60, 130, 90, 380, 8);
  ctx.stroke();
  ctx.fillStyle = '#2a2010';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(66, 470 - i * 42, 78, 8);
  }
  glow(ctx, 105, 160, 36, 'rgba(232,163,61,0.6)', 0.5);
  circle(ctx, 105, 160, 6);
  ctx.fillStyle = AMBER;
  ctx.fill();
}

// ---- Mira, the tide-keeper ---------------------------------------------------

function drawMira(ctx, state, t) {
  const m = state.mira;
  const bob = m.moving ? Math.abs(Math.sin(m.bob)) * 4 : 0;
  const x = m.x;
  const y = m.y - bob;
  const f = m.facing;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f, 1);
  // Shadow.
  ellipse(ctx, 0, 2, 26, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  // Boots.
  ctx.fillStyle = '#2e2013';
  const step = m.moving ? Math.sin(m.bob) * 8 : 0;
  rr(ctx, -12 + step, -14, 12, 14, 3);
  ctx.fill();
  rr(ctx, 0 - step, -14, 12, 14, 3);
  ctx.fill();
  // Rust-red coat: a long bell shape, readable at a glance.
  ctx.fillStyle = COAT;
  ctx.beginPath();
  ctx.moveTo(-8, -78);
  ctx.quadraticCurveTo(0, -84, 8, -78);
  ctx.lineTo(16, -16);
  ctx.quadraticCurveTo(0, -8, -16, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COAT_DARK;
  ctx.fillRect(-2, -78, 4, 60);
  // Coat hem and brass buttons.
  ctx.fillStyle = BRASS;
  for (let i = 0; i < 3; i++) {
    circle(ctx, 3, -64 + i * 14, 2.5);
    ctx.fill();
  }
  // Arms: one holds the hand lantern.
  ctx.strokeStyle = COAT_DARK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -68);
  ctx.lineTo(-16, -44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -68);
  ctx.lineTo(18, -52);
  ctx.stroke();
  // Head: hair, face, brass goggles pushed up on the forehead.
  circle(ctx, 0, -92, 13);
  ctx.fillStyle = '#d8b89a';
  ctx.fill();
  // Dark braid down her back.
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-10, -96);
  ctx.quadraticCurveTo(-20, -70, -14, -46);
  ctx.stroke();
  // Goggles on the forehead.
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.5;
  circle(ctx, -6, -100, 5);
  ctx.stroke();
  circle(ctx, 6, -100, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -100);
  ctx.lineTo(1, -100);
  ctx.stroke();
  // The hand lantern, glowing amber.
  const flame = state.flags.taper ? 1 : 0.8;
  glow(ctx, 26, -46, 26, 'rgba(232,163,61,0.7)', 0.55 * flame);
  ctx.fillStyle = '#2e2a26';
  rr(ctx, 20, -56, 12, 20, 3);
  ctx.fill();
  ctx.fillStyle = `rgba(250,210,110,${0.9 * flame})`;
  rr(ctx, 22, -52, 8, 12, 2);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, -56);
  ctx.quadraticCurveTo(26, -64, 32, -56);
  ctx.stroke();
  ctx.restore();
}

// ---- the ending --------------------------------------------------------------

function drawEnding(ctx, state, t) {
  // "THE TIDE TURNS": beam over the sea, the clock at midnight, town lights.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0a1a28');
  sky.addColorStop(0.6, '#14363f');
  sky.addColorStop(1, '#0b2229');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = makeRng(state.seed + 21);
  ctx.fillStyle = 'rgba(240,240,220,0.8)';
  for (let i = 0; i < 70; i++) {
    circle(ctx, rng.range(20, 1260), rng.range(20, 300), rng.range(0.8, 1.8));
    ctx.fill();
  }
  // The beam sweeping the sea.
  const sweep = Math.sin(t * 0.4) * 0.45;
  ctx.save();
  ctx.globalAlpha = 0.55;
  const beam = ctx.createLinearGradient(640, 200, 640 + Math.cos(sweep) * 700, 560);
  beam.addColorStop(0, 'rgba(250,230,160,0.95)');
  beam.addColorStop(1, 'rgba(250,230,160,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(640, 200);
  ctx.lineTo(640 + Math.cos(sweep - 0.3) * 800, 620);
  ctx.lineTo(640 + Math.cos(sweep + 0.3) * 800, 620);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // The lighthouse and its lens, small on the headland.
  ctx.fillStyle = '#1d2c33';
  ctx.beginPath();
  ctx.moveTo(600, 560);
  ctx.lineTo(612, 220);
  ctx.lineTo(668, 220);
  ctx.lineTo(680, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  rr(ctx, 606, 180, 68, 44, 6);
  ctx.fill();
  glow(ctx, 640, 202, 70, 'rgba(250,230,160,0.9)', 0.8);
  circle(ctx, 640, 202, 14);
  ctx.fillStyle = '#fdf3c0';
  ctx.fill();
  // The sea and the town lights along the shore.
  ctx.fillStyle = SEA_DARK;
  ctx.fillRect(0, 560, VIEW_W, 240);
  ctx.strokeStyle = 'rgba(232,228,200,0.3)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const wy = 600 + i * 34;
    for (let px = 0; px <= VIEW_W; px += 16) {
      const py = wy + Math.sin(px * 0.02 + t * 0.6 + i) * 3;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  const town = makeRng(state.seed + 33);
  for (let i = 0; i < 46; i++) {
    const x = town.range(40, 1240);
    const y = town.range(560, 600);
    const warm = town.pick(['#f2c979', '#e8a33d', '#f4ead2']);
    ctx.fillStyle = warm;
    ctx.globalAlpha = 0.7 + town.next() * 0.3;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
  // The Tide Clock at midnight, small above the title.
  ctx.save();
  ctx.translate(640, 330);
  circle(ctx, 0, 0, 46);
  ctx.fillStyle = BRASS_DARK;
  ctx.fill();
  circle(ctx, 0, 0, 40);
  ctx.fillStyle = '#e9d9a8';
  ctx.fill();
  ctx.strokeStyle = '#2a2010';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -30);
  ctx.stroke();
  circle(ctx, 0, 0, 4);
  ctx.fillStyle = BRASS;
  ctx.fill();
  ctx.restore();
  // Title and summary.
  text(ctx, 'THE TIDE TURNS', 640, 470, 64, '#f4ead2', 'Georgia, serif', 'center');
  text(ctx, 'The beam sweeps the sea. The town sleeps dry below.', 640, 512, 20, '#b8ab8a', 'Georgia, serif', 'center');
  const minutes = Math.max(1, Math.round((state.clock - state.startedAt) / 60)) || 1;
  const solved = state.solvedCount || 5;
  text(ctx, `Night saved in about ${minutes} minute${minutes === 1 ? '' : 's'} — ${solved} of 5 puzzles solved before midnight.`, 640, 560, 18, INK, 'Georgia, serif', 'center');
  text(ctx, 'Mira, tide-keeper of the lower town. Click to play again.', 640, 700, 16, '#8a7a5a', 'Georgia, serif', 'center');
}

// ---- HUD: hint, inventory, dialogue bar --------------------------------------

function drawHint(ctx, state) {
  ctx.fillStyle = '#0a1a20';
  ctx.fillRect(0, SCENE_H, VIEW_W, HINT_H);
  ctx.fillStyle = 'rgba(232,163,61,0.25)';
  ctx.fillRect(0, SCENE_H, VIEW_W, 1);
  const hint = HINTS[state.hint] || HINTS.start;
  text(ctx, hint, 640, SCENE_H + 21, 15, '#c9bfa0', 'Georgia, serif', 'center');
}

function drawItemIcon(ctx, id, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (id === 'oil') {
    ctx.fillStyle = BRASS;
    rr(ctx, -s * 0.28, -s * 0.1, s * 0.56, s * 0.5, 4);
    ctx.fill();
    ctx.fillStyle = BRASS_DARK;
    ctx.fillRect(-s * 0.28, -s * 0.22, s * 0.56, s * 0.14);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.22, -s * 0.1);
    ctx.lineTo(s * 0.42, -s * 0.34);
    ctx.stroke();
    circle(ctx, -s * 0.3, -s * 0.3, s * 0.09);
    ctx.stroke();
  } else if (id === 'almanac') {
    ctx.fillStyle = '#e9d9a8';
    ctx.save();
    ctx.rotate(-0.08);
    ctx.fillRect(-s * 0.3, -s * 0.34, s * 0.6, s * 0.68);
    ctx.restore();
    ctx.strokeStyle = '#5a4a2a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.14);
    ctx.lineTo(s * 0.2, -s * 0.14);
    ctx.moveTo(-s * 0.2, 0);
    ctx.lineTo(s * 0.2, 0);
    ctx.moveTo(-s * 0.2, s * 0.14);
    ctx.lineTo(s * 0.05, s * 0.14);
    ctx.stroke();
    drawMoonPhase(ctx, s * 0.14, -s * 0.22, s * 0.1, 'crescent');
  } else if (id === 'key') {
    ctx.fillStyle = BRASS;
    ctx.save();
    ctx.rotate(0.4);
    ctx.fillRect(-s * 0.08, -s * 0.36, s * 0.16, s * 0.5);
    circle(ctx, 0, -s * 0.38, s * 0.16);
    ctx.fill();
    ctx.fillStyle = '#0b2229';
    circle(ctx, 0, -s * 0.38, s * 0.08);
    ctx.fill();
    ctx.fillStyle = BRASS;
    ctx.fillRect(s * 0.08, s * 0.06, s * 0.2, s * 0.06);
    ctx.fillRect(s * 0.08, s * 0.16, s * 0.14, s * 0.06);
    ctx.restore();
  } else if (id === 'fish') {
    ctx.fillStyle = '#d8b96a';
    ellipse(ctx, 0, 0, s * 0.34, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(s * 0.3, 0);
    ctx.lineTo(s * 0.46, -s * 0.14);
    ctx.lineTo(s * 0.46, s * 0.14);
    ctx.closePath();
    ctx.fill();
    circle(ctx, -s * 0.22, -s * 0.02, s * 0.04);
    ctx.fillStyle = '#2a2010';
    ctx.fill();
  } else if (id === 'taper') {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(-s * 0.09, -s * 0.14, s * 0.18, s * 0.44);
    ctx.fillStyle = '#c9b183';
    ctx.fillRect(-s * 0.09, s * 0.26, s * 0.18, s * 0.06);
    ctx.fillStyle = '#e8a33d';
    ellipse(ctx, 0, -s * 0.3, s * 0.1, s * 0.18);
    ctx.fillStyle = '#fdf3c0';
    ellipse(ctx, 0, -s * 0.27, s * 0.05, s * 0.1);
  }
  ctx.restore();
}

function drawInventory(ctx, state) {
  const stripY = SCENE_H + HINT_H;
  ctx.fillStyle = '#12262d';
  ctx.fillRect(0, stripY, VIEW_W, STRIP_H);
  ctx.fillStyle = 'rgba(232,163,61,0.25)';
  ctx.fillRect(0, stripY, VIEW_W, 1);
  ctx.fillRect(0, stripY + STRIP_H - 1, VIEW_W, 1);
  text(ctx, 'SATCHEL', 40, stripY + 22, 12, '#8a7a5a', 'Georgia, serif', 'left');
  text(ctx, 'click an item,', 40, stripY + 44, 11, '#6a5f4a', 'Georgia, serif', 'left');
  text(ctx, 'then a hotspot', 40, stripY + 60, 11, '#6a5f4a', 'Georgia, serif', 'left');
  for (let i = 0; i < SLOT_COUNT; i++) {
    const r = slotRect(i);
    const item = state.inventory[i];
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fillStyle = item ? '#1d3a44' : '#0e2027';
    ctx.fill();
    ctx.strokeStyle = state.selected === item && item ? AMBER : '#3a4a4a';
    ctx.lineWidth = state.selected === item && item ? 2.5 : 1.5;
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, r.x + r.w / 2, r.y + r.h / 2, 34);
    }
  }
  // The hovered or selected item's name and blurb, right side of the strip.
  let shown = state.selected;
  if (!shown && state.mouse && state.mouse.inside) {
    const hovered = slotAt(state, state.mouse.x, state.mouse.y);
    if (hovered >= 0) shown = state.inventory[hovered];
  }
  if (shown && ITEMS[shown]) {
    text(ctx, `${ITEMS[shown].name} — ${ITEMS[shown].blurb}`, 1180, stripY + 26, 13, '#c9bfa0', 'Georgia, serif', 'right');
  } else {
    text(ctx, 'Mira carries what the night needs.', 1180, stripY + 26, 13, '#8a7a5a', 'Georgia, serif', 'right');
  }
  // Mute button, top right of the strip.
  const mb = muteBtnRect();
  rr(ctx, mb.x, mb.y, mb.w, mb.h, 5);
  ctx.fillStyle = '#1d3a44';
  ctx.fill();
  ctx.strokeStyle = '#3a4a4a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, state.muted ? 'SOUND: OFF' : 'SOUND: ON', mb.x + mb.w / 2, mb.y + 16, 11, '#b8ab8a', 'Georgia, serif', 'center');
}

function drawFenPortrait(ctx, x, y, size, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  circle(ctx, x, y + 4, size * 0.62);
  ctx.fillStyle = '#d8b89a';
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.5, y - size * 0.1);
  ctx.quadraticCurveTo(x, y + size * 0.75, x + size * 0.5, y - size * 0.1);
  ctx.quadraticCurveTo(x, y + size * 0.3, x - size * 0.5, y - size * 0.1);
  ctx.fill();
  ctx.fillStyle = '#3a4a3a';
  ctx.beginPath();
  ctx.arc(x, y - size * 0.28, size * 0.62, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - size * 0.62, y - size * 0.32, size * 1.24, size * 0.14);
  ctx.fillStyle = '#2a2010';
  circle(ctx, x - size * 0.26, y - size * 0.1, size * 0.05);
  ctx.fill();
  circle(ctx, x + size * 0.26, y - size * 0.1, size * 0.05);
  ctx.fill();
  ctx.restore();
  circle(ctx, x, y, size);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawDialogueBar(ctx, state) {
  const barY = SCENE_H + HINT_H + STRIP_H;
  ctx.fillStyle = '#0a1a20';
  ctx.fillRect(0, barY, VIEW_W, BAR_H);
  ctx.fillStyle = 'rgba(232,163,61,0.3)';
  ctx.fillRect(0, barY, VIEW_W, 1);
  const d = state.dialogue;
  if (d) {
    if (d.portrait === 'fen') drawFenPortrait(ctx, 44, barY + BAR_H / 2, 30, state.clock);
    else {
      // Mira's portrait: a small rust-red hood mark.
      circle(ctx, 44, barY + BAR_H / 2, 30);
      ctx.fillStyle = COAT;
      ctx.fill();
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, 'M', 44, barY + BAR_H / 2 + 9, 26, '#f4ead2', 'Georgia, serif', 'center');
    }
    text(ctx, d.speaker.toUpperCase(), 88, barY + 26, 14, AMBER, 'Georgia, serif', 'left');
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const lines = wrapText(ctx, d.text, VIEW_W - 180);
    lines.slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, 88, barY + 52 + i * 22);
    });
    text(ctx, 'click to continue', VIEW_W - 24, barY + BAR_H - 12, 11, '#6a5f4a', 'Georgia, serif', 'right');
  } else {
    text(ctx, MIRA_NAME.toUpperCase(), 88, barY + 26, 14, AMBER, 'Georgia, serif', 'left');
    text(ctx, HINTS[state.hint] || HINTS.start, 88, barY + 54, 16, '#c9bfa0', 'Georgia, serif', 'left');
  }
}

// ---- hover glow, cursor, title ----------------------------------------------

function drawHotspotGlow(ctx, state) {
  if (!state.hover) return;
  const hit = hotspotsFor(state.scene).find((h) => h.id === state.hover);
  if (!hit) return;
  const pulse = 0.5 + Math.sin(state.clock * 4) * 0.2;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  rr(ctx, hit.x - 6, hit.y - 6, hit.w + 12, hit.h + 12, 10);
  ctx.stroke();
  ctx.globalAlpha = pulse * 0.25;
  ctx.fillStyle = AMBER;
  rr(ctx, hit.x - 6, hit.y - 6, hit.w + 12, hit.h + 12, 10);
  ctx.fill();
  ctx.restore();
  // The hotspot's name, floating above it.
  text(ctx, hit.label, hit.x + hit.w / 2, hit.y - 10, 14, AMBER_SOFT, 'Georgia, serif', 'center');
}

function drawCursor(ctx, state) {
  if (!state.mouse || !state.mouse.inside) return;
  if (state.shotCursor === false) return;
  const { x, y } = state.mouse;
  const kind = cursorKindAt(state, x, y);
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#f4ead2';
  ctx.fillStyle = AMBER;
  ctx.lineWidth = 2;
  if (kind === 'look') {
    circle(ctx, 0, 0, 11);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(15, 15);
    ctx.stroke();
    circle(ctx, 0, 0, 4);
    ctx.fill();
  } else if (kind === 'take') {
    rr(ctx, -7, -4, 14, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    for (let i = -1; i <= 2; i++) {
      rr(ctx, -7 + i * 4, -12, 3.4, 9, 1.5);
      ctx.fill();
    }
    rr(ctx, -11, -2, 5, 10, 2);
    ctx.fill();
  } else if (kind === 'use') {
    circle(ctx, -4, -2, 8);
    ctx.stroke();
    circle(ctx, 7, 6, 5);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(-4 + Math.cos(a) * 8, -2 + Math.sin(a) * 8);
      ctx.lineTo(-4 + Math.cos(a) * 12, -2 + Math.sin(a) * 12);
      ctx.stroke();
    }
  } else if (kind === 'talk') {
    rr(ctx, -12, -12, 24, 16, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.lineTo(-10, 12);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b2229';
    for (let i = -1; i <= 1; i++) {
      circle(ctx, i * 6, -4, 1.8);
      ctx.fill();
    }
  } else if (kind === 'walk') {
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(-4, 2);
    ctx.lineTo(-4, -8);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, 8);
    ctx.lineTo(12, 8);
    ctx.lineTo(12, -2);
    ctx.lineTo(2, -2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(4.5, 11.5);
    ctx.lineTo(8, 18);
    ctx.lineTo(11, 16.5);
    ctx.lineTo(7.5, 10);
    ctx.lineTo(12, 10);
    ctx.closePath();
    ctx.fillStyle = '#f4ead2';
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawTitle(ctx, state, t) {
  drawWorkshop(ctx, { ...state, flags: { ...state.flags, fish: false, catFed: false } }, t);
  ctx.fillStyle = 'rgba(8,20,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  glow(ctx, 640, 240, 320, 'rgba(232,163,61,0.5)', 0.5);
  text(ctx, "TIDEKEEPER'S", 640, 210, 72, '#f4ead2', 'Georgia, serif', 'center');
  text(ctx, 'LAST NIGHT', 640, 280, 72, AMBER, 'Georgia, serif', 'center');
  text(ctx, 'a point-and-click tale of one long night', 640, 322, 20, '#c9bfa0', 'Georgia, serif', 'center');
  const pulse = 0.6 + Math.sin(t * 2) * 0.4;
  ctx.globalAlpha = pulse;
  text(ctx, 'click anywhere to begin the night', 640, 420, 18, '#f4ead2', 'Georgia, serif', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'M — mute · Esc — close dialogue', 640, 580, 14, '#8a7a5a', 'Georgia, serif', 'center');
}

// ---- the frame ----------------------------------------------------------------

export function renderGame(ctx, state) {
  const t = state.clock;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#081a1f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.mode === 'title') {
    drawTitle(ctx, state, t);
  } else if (state.mode === 'ending' || state.flags.ended) {
    drawEnding(ctx, state, t);
  } else {
    if (state.scene === 'lantern') drawLanternRoom(ctx, state, t);
    else drawWorkshop(ctx, state, t);
    drawHotspotGlow(ctx, state);
    drawMira(ctx, state, t);
  }
  if (state.mode !== 'ending' && !state.flags.ended) {
    drawHint(ctx, state);
    drawInventory(ctx, state);
    drawDialogueBar(ctx, state);
  }
  if (state.mode !== 'title') drawCursor(ctx, state);
}
