// Synthesised sound for Tidekeeper's Last Night (WebAudio only, no files).
// Every effect is built from oscillators and filtered noise at run time:
// clock tick, chime, gull cry, fire crackle, footsteps. Nothing is loaded.

let audio = null;   // AudioContext, created on the first user gesture
let master = null;  // master gain node
let muted = false;

function ensureAudio() {
  if (audio) {
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return true;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return false;
  audio = new Ctor();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(audio.destination);
  return true;
}

export function setMuted(next) {
  muted = next;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

// A short tone: frequency, seconds, shape, and how loud.
function tone(freq, seconds, type = 'sine', peak = 0.2, when = 0) {
  if (!ensureAudio()) return;
  const t0 = audio.currentTime + when;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

// A burst of filtered noise: seconds long, centred on `freq`.
function noiseBurst(seconds, freq, peak = 0.15, when = 0, q = 1) {
  if (!ensureAudio()) return;
  const t0 = audio.currentTime + when;
  const len = Math.max(1, Math.floor(audio.sampleRate * seconds));
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = audio.createGain();
  gain.gain.value = peak;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

// The Tide Clock's tick: a dry wooden click.
export function playTick() {
  tone(1900, 0.05, 'square', 0.08);
  tone(950, 0.07, 'triangle', 0.1, 0.01);
}

// The clock's chime when the dial is set right: three low bells.
export function playChime() {
  tone(392, 1.4, 'sine', 0.22);
  tone(523.25, 1.6, 'sine', 0.16, 0.12);
  tone(784, 1.2, 'sine', 0.1, 0.24);
}

// A gull crying over the sea, heard at the window.
export function playGull() {
  if (!ensureAudio()) return;
  const t0 = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(1150, t0);
  osc.frequency.exponentialRampToValueAtTime(700, t0 + 0.35);
  osc.frequency.exponentialRampToValueAtTime(1250, t0 + 0.55);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(0.05, t0 + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + 0.65);
}

// Fire crackle on the stove: a few soft pops.
export function playCrackle() {
  noiseBurst(0.09, 2400, 0.12, 0, 2);
  noiseBurst(0.06, 1800, 0.08, 0.07, 2);
  noiseBurst(0.12, 3000, 0.07, 0.16, 2);
}

// One footstep on the wooden floor.
export function playStep() {
  noiseBurst(0.07, 300, 0.12, 0, 0.8);
}

// A soft click for picking things up and opening the inventory.
export function playPick() {
  tone(660, 0.09, 'triangle', 0.12);
  tone(880, 0.12, 'triangle', 0.1, 0.05);
}

// The warm swell when the lens wakes and the ending begins.
export function playBeam() {
  tone(220, 2.2, 'sine', 0.14);
  tone(330, 2.4, 'sine', 0.1, 0.15);
  tone(440, 2.6, 'sine', 0.08, 0.3);
  playChime();
}
