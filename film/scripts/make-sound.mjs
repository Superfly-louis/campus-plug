/**
 * Synthesises the whole soundtrack, so there is no music licence to clear.
 * Cue times come from src/cues.ts, the same file the picture uses.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { BAR, BEAT, cue, DURATION } from '../src/cues.ts';

const RATE = 48000;
const N = DURATION * RATE;
const TAU = Math.PI * 2;

const bus = () => [new Float32Array(N), new Float32Array(N)];
const music = bus();
const drums = bus();
const effects = bus();
const wet = bus();

let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};

/** Adds a mono voice to a bus. `fn` gets seconds since the start of the voice. */
function voice(target, at, length, gain, pan, fn, send = 0) {
  const start = Math.round(at * RATE);
  const count = Math.round(length * RATE);
  const l = Math.cos(((pan + 1) * Math.PI) / 4) * gain;
  const r = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
  for (let i = 0; i < count; i++) {
    const n = start + i;
    if (n < 0 || n >= N) continue;
    // A short fade at the end so no voice stops with a click.
    const v = fn(i / RATE, i) * Math.min(1, (count - i) / 240);
    target[0][n] += v * l;
    target[1][n] += v * r;
    if (send) {
      wet[0][n] += v * l * send;
      wet[1][n] += v * r * send;
    }
  }
}

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const env = (t, attack, decay) => Math.min(1, t / attack) * Math.exp(-t / decay);

function lowpass() {
  let y = 0;
  let z = 0;
  return (x, hz) => {
    const a = 1 - Math.exp((-TAU * hz) / RATE);
    y += a * (x - y);
    z += a * (y - z);
    return z;
  };
}

// ---------- instruments ----------

function kick(at, gain = 1) {
  voice(drums, at, 0.42, gain, 0, (t) => {
    const phase = TAU * (46 * t + (120 / 26) * (1 - Math.exp(-26 * t)));
    return Math.tanh(1.6 * Math.sin(phase) * Math.exp(-t / 0.16)) + noise() * 0.12 * Math.exp(-t / 0.004);
  });
}

function snap(at, gain = 0.5) {
  const f = lowpass();
  voice(drums, at, 0.22, gain, 0.08, (t) => {
    const x = noise();
    const clap = Math.exp(-t / 0.05) + 0.7 * (t > 0.012 ? Math.exp(-(t - 0.012) / 0.03) : 0);
    return (x - f(x, 1100)) * clap * 0.6 + Math.sin(TAU * 190 * t) * Math.exp(-t / 0.03) * 0.5;
  }, 0.18);
}

function shaker(at, gain, pan) {
  const f = lowpass();
  voice(drums, at, 0.07, gain, pan, (t) => {
    const x = noise();
    return (x - f(x, 6000)) * env(t, 0.008, 0.02);
  });
}

function woodblock(at, gain, pan, hz = 880) {
  voice(drums, at, 0.12, gain, pan, (t) => (Math.sin(TAU * hz * t) + 0.5 * Math.sin(TAU * hz * 1.51 * t)) * Math.exp(-t / 0.022), 0.15);
}

/** Round, pitched log-drum bass. */
function bass(at, note, length, gain = 0.6) {
  const hz = midi(note);
  voice(music, at, length, gain, 0, (t) => {
    const bend = 1 + 0.5 * Math.exp(-t / 0.018);
    const phase = TAU * hz * (t + 0.5 * 0.018 * (1 - Math.exp(-t / 0.018)));
    return Math.tanh(1.5 * (Math.sin(phase) + 0.28 * Math.sin(2 * phase) * Math.exp(-t / 0.12))) * Math.exp(-t / (length * 0.6)) * Math.min(1, t / 0.003) * (0.9 + 0.1 * bend);
  });
}

/** Kalimba-like pluck. */
function pluck(at, note, gain, pan, decay = 0.38) {
  const hz = midi(note);
  voice(music, at, 1.2, gain, pan, (t) =>
    Math.sin(TAU * hz * t) * env(t, 0.002, decay) +
    0.32 * Math.sin(TAU * hz * 2.01 * t) * env(t, 0.002, decay * 0.45) +
    0.14 * Math.sin(TAU * hz * 5.4 * t) * env(t, 0.001, 0.03), 0.45);
}

function pad(at, notes, length, gain) {
  notes.forEach((note, i) => {
    const hz = midi(note);
    const f = lowpass();
    voice(music, at, length, gain, i % 2 ? 0.55 : -0.55, (t) => {
      let x = 0;
      for (const d of [-0.004, 0, 0.005]) {
        const p = (hz * (1 + d) * t + i * 0.31 + d * 40) % 1;
        x += 2 * p - 1;
      }
      const shape = Math.min(1, t / 0.25) * Math.min(1, (length - t) / 0.35);
      return f(x / 3, 700 + 900 * Math.min(1, t / length)) * shape;
    }, 0.35);
  });
}

function whoosh(at, length, gain, from = -0.8, to = 0.8) {
  const start = Math.round(at * RATE);
  const count = Math.round(length * RATE);
  const a = lowpass();
  const b = lowpass();
  for (let i = 0; i < count; i++) {
    const n = start + i;
    if (n < 0 || n >= N) continue;
    const u = i / count;
    const x = noise();
    const hz = 300 + 4200 * Math.sin(Math.PI * u) ** 2;
    const v = (a(x, hz) - b(x, hz * 0.35)) * Math.sin(Math.PI * u) ** 1.6 * gain * 2.4;
    const pan = from + (to - from) * u;
    effects[0][n] += v * Math.cos(((pan + 1) * Math.PI) / 4);
    effects[1][n] += v * Math.sin(((pan + 1) * Math.PI) / 4);
  }
}

function boom(at, gain) {
  voice(effects, at, 1.6, gain, 0, (t) => Math.tanh(1.8 * Math.sin(TAU * (34 * t + 3.2 * (1 - Math.exp(-14 * t))))) * Math.exp(-t / 0.42), 0.15);
}

function snapIn(at, gain) {
  // The plug seating: a hard click, a body knock, then a short electric buzz.
  voice(effects, at, 0.06, gain, 0, (t) => noise() * Math.exp(-t / 0.003) + Math.sin(TAU * 1500 * t) * Math.exp(-t / 0.008), 0.3);
  voice(effects, at + 0.012, 0.16, gain * 0.8, 0, (t) => Math.sin(TAU * 260 * t) * Math.exp(-t / 0.03), 0.2);
  voice(effects, at + 0.03, 0.4, gain * 0.16, 0, (t) => Math.sign(Math.sin(TAU * 100 * t)) * (0.6 + 0.4 * noise()) * Math.exp(-t / 0.12));
}

const tap = (at, gain = 0.3) => voice(effects, at, 0.05, gain, 0.2, (t) => Math.sin(TAU * (1900 - 9000 * t) * t) * Math.exp(-t / 0.007), 0.2);
const pop = (at, up, pan) => voice(effects, at, 0.16, 0.34, pan, (t) => Math.sin(TAU * (up ? 420 * t + 1500 * t * t : 620 * t - 900 * t * t)) * env(t, 0.004, 0.045), 0.25);
const key = (at) => voice(effects, at, 0.03, 0.12, 0.25, (t) => noise() * Math.exp(-t / 0.004));
function chime(at, notes, gain = 0.2) {
  notes.forEach((note, i) => voice(effects, at + i * 0.07, 1.4, gain, i * 0.2 - 0.2, (t) => (Math.sin(TAU * midi(note) * t) + 0.25 * Math.sin(TAU * midi(note) * 3 * t) * Math.exp(-t / 0.06)) * env(t, 0.002, 0.32), 0.5));
}

// ---------- power out ----------

{
  const f = lowpass();
  voice(music, 0, cue.click, 0.2, 0, (t) => {
    const x = Math.sin(TAU * 55 * t) + 0.5 * Math.sin(TAU * 82.4 * t) + 0.3 * f(noise(), 260) * 4;
    return x * Math.min(1, t / 0.6) * (0.75 + 0.25 * Math.sin(TAU * 0.6 * t));
  }, 0.2);
}
cue.words.forEach((at, i) => {
  kick(at, 0.75);
  woodblock(at, 0.22, i % 2 ? 0.4 : -0.4, 520);
});
boom(cue.campus, 0.32);
// Something powering down on "not connected".
voice(effects, cue.unplugged, 0.7, 0.16, 0, (t) => Math.sin(TAU * (240 * t - 150 * t * t)) * env(t, 0.01, 0.25), 0.4);
whoosh(cue.crouch, cue.click - cue.crouch, 0.34, 0.2, 0.6);
{
  // Riser into the click.
  voice(effects, cue.crouch, cue.click - cue.crouch, 0.09, 0.3, (t) => {
    const u = t / (cue.click - cue.crouch);
    return Math.sin(TAU * (200 * t + 520 * t * t)) * u * u;
  }, 0.3);
}

// ---------- power on ----------

snapIn(cue.click, 0.8);
boom(cue.click, 0.62);
voice(effects, cue.surge, cue.hit - cue.surge, 0.14, 0, (t) => Math.sin(TAU * (500 * t + 2400 * t * t)) * Math.min(1, t / 0.05), 0.4);
boom(cue.hit, 0.45);
chime(cue.hit, [69, 73, 76, 81], 0.15);
pop(cue.capLand, false, 0);
// Revving up, then away.
voice(effects, cue.rev, cue.go - cue.rev, 0.12, 0, (t) => {
  const u = t / (cue.go - cue.rev);
  return Math.tanh(2 * Math.sin(TAU * (70 * t + 90 * t * t))) * u;
});

// A major: A, F#m, D, E. One chord a bar, bars counted from the click.
const chords = [
  { root: 33, notes: [57, 61, 64, 69] },
  { root: 30, notes: [57, 61, 66, 69] },
  { root: 26, notes: [57, 62, 66, 69] },
  { root: 28, notes: [56, 59, 64, 68] },
];
const order = [0, 1, 2, 3, 0, 2, 0];
const S16 = BAR / 16;

order.forEach((which, bar) => {
  const at = cue.click + bar * BAR;
  const chord = chords[which];
  const last = bar === order.length - 1;
  const length = Math.min(BAR, DURATION - at);
  pad(at, chord.notes, length, bar === 0 ? 0.07 : 0.055);
  if (last) return;

  // The first bar lets the logo breathe, then the groove comes in.
  const full = bar > 0;
  const kicks = full ? [0, 3, 6, 8, 11, 14] : [0, 8];
  kicks.forEach((s) => kick(at + s * S16, s % 8 === 0 ? 0.9 : 0.62));
  if (full) [4, 12].forEach((s) => snap(at + s * S16, 0.42));
  for (let s = 0; s < 16; s++) {
    if (full || s >= 8) shaker(at + s * S16 + (s % 2 ? 0.012 : 0), s % 2 ? 0.1 : 0.17, 0.35);
  }
  if (full) [2, 5, 10, 13, 15].forEach((s) => woodblock(at + s * S16, 0.1, -0.45, s % 3 ? 880 : 1170));

  const line = full ? [0, 3, 6, 10, 11, 14] : [0];
  line.forEach((s) => bass(at + s * S16, chord.root + (s === 14 ? 7 : 0) + 12, full ? 0.4 : 1.4, 0.5));

  const riff = [0, 2, 3, 1, 2, 3, 1, 2];
  riff.forEach((n, i) => {
    if (!full && i < 4) return;
    pluck(at + i * 2 * S16 + (i % 2 ? S16 : 0), chord.notes[n] + 12, 0.13, i % 2 ? 0.4 : -0.4);
  });
});

// ---------- app and scene effects ----------

for (const [at, right] of [
  [cue.go + 0.02, true],
  [cue.chat - 0.22, false],
  [cue.order - 0.22, true],
  [cue.collect - 0.22, false],
  [cue.sell - 0.22, false],
  [cue.end - 0.22, true],
]) {
  whoosh(at, 0.7, 0.42, right ? -0.8 : 0.8, right ? 0.8 : -0.8);
}
snapIn(cue.find + 0.42, 0.34);
chime(cue.find + 0.46, [76, 81], 0.1);
tap(cue.tapSearch);
tap(cue.tapProduct);
cue.bubbles.forEach((at, i) => pop(at, i % 2 === 0, i % 2 ? -0.35 : 0.1));
tap(cue.tapPlus);
for (let i = 0; i < 9; i++) key(cue.typeFrom + ((cue.typeTo - cue.typeFrom) * i) / 9);
tap(cue.tapPlace, 0.4);
chime(cue.tapPlace + 0.08, [73, 76], 0.12);
chime(cue.preparing, [69], 0.13);
chime(cue.ready, [73], 0.14);
chime(cue.completed, [76, 81, 85], 0.17);
cue.shutters.forEach((at, i) => {
  whoosh(at - 0.05, 0.3, 0.2, 0.2 + i * 0.2, 0.2 + i * 0.2);
  woodblock(at + 0.08, 0.2, 0.2 + i * 0.2, 440 + i * 110);
});

// ---------- end ----------

boom(cue.end, 0.4);
pop(cue.endCap, false, 0);
kick(cue.endCap, 0.7);
snapIn(cue.endLine, 0.4);
kick(cue.endLine, 0.9);
boom(cue.endLine, 0.42);
chime(cue.endLine, [69, 73, 76, 81, 85], 0.16);
bass(cue.endLine, 45, 2.6, 0.4);
[81, 76, 73, 69].forEach((note, i) => pluck(cue.endNote + i * BEAT * 0.5, note, 0.12, i % 2 ? 0.3 : -0.3, 0.6));
pad(cue.end + BAR - 0.4, chords[0].notes, DURATION - cue.end - BAR + 0.4, 0.05);

// ---------- mix ----------

/** Small reverb: four combs into two allpasses per side. */
function reverb(input, offset) {
  const out = new Float32Array(N);
  for (const size of [1557, 1617, 1491, 1422]) {
    const buffer = new Float32Array(size + offset);
    let p = 0;
    let low = 0;
    for (let n = 0; n < N; n++) {
      const y = buffer[p];
      low += 0.45 * (y - low);
      buffer[p] = input[n] + low * 0.84;
      p = (p + 1) % buffer.length;
      out[n] += y * 0.25;
    }
  }
  for (const size of [225, 556]) {
    const buffer = new Float32Array(size + offset);
    let p = 0;
    for (let n = 0; n < N; n++) {
      const y = buffer[p];
      const x = out[n];
      buffer[p] = x + y * 0.5;
      out[n] = y - x * 0.5;
      p = (p + 1) % buffer.length;
    }
  }
  return out;
}

const rooms = [reverb(wet[0], 0), reverb(wet[1], 23)];

// Music ducks under each kick so the low end stays clear.
const duck = new Float32Array(N);
let level = 0;
for (let n = 0; n < N; n++) {
  level = Math.max(Math.abs(drums[0][n]), level * 0.99985);
  duck[n] = 1 - 0.4 * Math.min(1, level);
}

const mixdown = [new Float32Array(N), new Float32Array(N)];
let peak = 0;
for (let ch = 0; ch < 2; ch++) {
  let dc = 0;
  for (let n = 0; n < N; n++) {
    const t = n / RATE;
    const x = music[ch][n] * duck[n] + drums[ch][n] * 0.62 + effects[ch][n] + rooms[ch][n] * 0.55;
    dc += 0.0008 * (x - dc);
    const fade = Math.min(1, t / 0.02) * Math.min(1, (DURATION - t) / 0.9);
    const y = Math.tanh((x - dc) * 1.15) * fade;
    mixdown[ch][n] = y;
    peak = Math.max(peak, Math.abs(y));
  }
}
const scale = 0.89 / peak;

const data = Buffer.alloc(44 + N * 4);
data.write('RIFF', 0);
data.writeUInt32LE(36 + N * 4, 4);
data.write('WAVEfmt ', 8);
data.writeUInt32LE(16, 16);
data.writeUInt16LE(1, 20);
data.writeUInt16LE(2, 22);
data.writeUInt32LE(RATE, 24);
data.writeUInt32LE(RATE * 4, 28);
data.writeUInt16LE(4, 32);
data.writeUInt16LE(16, 34);
data.write('data', 36);
data.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) {
  data.writeInt16LE(Math.round(mixdown[0][n] * scale * 32767), 44 + n * 4);
  data.writeInt16LE(Math.round(mixdown[1][n] * scale * 32767), 46 + n * 4);
}
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/sound.wav');
await writeFile(file, data);

console.log('peak before scaling', peak.toFixed(3));
for (let s = 0; s < DURATION; s += 1) {
  let sum = 0;
  let top = 0;
  for (let n = s * RATE; n < (s + 1) * RATE; n++) {
    const v = mixdown[0][n] * scale;
    sum += v * v;
    top = Math.max(top, Math.abs(v));
  }
  const db = 20 * Math.log10(Math.sqrt(sum / RATE) + 1e-9);
  console.log(String(s).padStart(2), `${db.toFixed(1)} dB`.padStart(9), '#'.repeat(Math.max(0, Math.round(db + 40))), top.toFixed(2));
}
