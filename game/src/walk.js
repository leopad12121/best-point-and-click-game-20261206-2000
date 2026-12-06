// Click-to-walk pathing for Tidekeeper's Last Night.
// One job: move Mira toward the point she was sent to, and say when she
// arrives. Walks are short and straight along the floor — the game never
// leaves the player waiting on a long stroll.

import { WALK_SPEED } from './data.js';

// Send Mira walking to a point. Returns nothing; arrival is reported by
// stepWalk.
export function sendMira(state, x, y) {
  const m = state.mira;
  m.tx = x;
  m.ty = y;
  m.facing = x >= m.x ? 1 : -1;
  m.moving = true;
  m.bob = 0;
}

// Advance one frame of walking. Returns 'arrived' the frame Mira reaches her
// target, 'walking' while she is still on the way, 'idle' when she is not
// walking at all.
export function stepWalk(state, dt) {
  const m = state.mira;
  if (!m.moving) return 'idle';
  const dx = m.tx - m.x;
  const dy = m.ty - m.y;
  const dist = Math.hypot(dx, dy);
  const stride = WALK_SPEED * dt;
  if (dist <= stride) {
    m.x = m.tx;
    m.y = m.ty;
    m.moving = false;
    return 'arrived';
  }
  m.x += (dx / dist) * stride;
  m.y += (dy / dist) * stride;
  m.bob += dt * 10;
  return 'walking';
}

// Is Mira standing close enough to a hotspot's stand point to use it?
export function standingAt(state, point) {
  return Math.hypot(state.mira.x - point.x, state.mira.y - point.y) < 24;
}
