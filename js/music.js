// The band. Every instrument and every song is made here with math. No sound files.
// Want your own song? Copy one in SONGS, give it a new id and name, and change its chords and notes.
import { TAU } from './util.js';

const R = Math.random, hz = (m) => 440 * Math.pow(2, (m - 69) / 12); // note number to pitch. 60 = the C in the middle

// ---- instruments -------------------------------------------------------------------------------
// Adds one tone that rings and fades: pitch f, loudness a, fading speed k. Clean tones on top of each other
// sound soft. (The first version of the game used noise for its strings, and that buzzed.)
function ring(d, sr, f, a, k, ph = 0) {
  if (f > sr * 0.4) return; const w = (TAU * f) / sr, r = Math.exp(-k / sr), c = 2 * r * Math.cos(w), q = r * r; let y1 = (a * Math.sin(ph - w)) / r, y2 = (a * Math.sin(ph - 2 * w)) / q;
  for (let i = 0; i < d.length; i++) { const y = c * y1 - q * y2; d[i] += y; y2 = y1; y1 = y; }
}
// Soft start, soft end, and every sample equally loud
function finish(d, sr, ms, top = 0.8) {
  const n = Math.max(1, Math.round((sr * ms) / 1000)); for (let i = 0; i < n; i++) d[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / n); const e = Math.round(sr * 0.25); for (let i = 0; i < e; i++) d[d.length - 1 - i] *= i / e;
  let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= top / (p || 1);
}
// z: the notes that get their own sample (the others are bent from the nearest one)
const MADE = {
  // a guitar with nylon strings, picked softly with the fingertips
  gtr: { z: [43, 50, 57, 63, 69, 76], sec: 2.8, make(d, sr, m) { const f = hz(m), b = 0.29, lo = Math.pow(f / 220, 0.45); for (let k = 1; k < 15; k++) { const a = (Math.sin(Math.PI * k * b) / k) * Math.exp(-(k - 1) * 0.17), g = f * k * Math.sqrt(1 + 0.00005 * k * k); ring(d, sr, g, a * 0.68, (3.2 + k * k * 0.14) * lo, 0.3 * k); ring(d, sr, g, a * 0.32, (1.1 + k * 0.5) * lo, 0.3 * k); } ring(d, sr, 104, 0.05, 30); ring(d, sr, 207, 0.035, 38); finish(d, sr, 4.5); } },
  // an electric piano: round and warm, with a tiny bell at the start
  keys: { z: [48, 55, 62, 69, 76, 84], sec: 3, make(d, sr, m) { const f = hz(m), lo = Math.pow(f / 262, 0.4); for (const [k, a, t] of [[1, 0.7, 1.25], [1, 0.3, 3.4], [2, 0.24, 2.4], [3, 0.11, 3.8], [4, 0.05, 5.5], [5, 0.02, 7.5], [6.27, 0.06, 13], [10.9, 0.014, 24]]) ring(d, sr, f * k, a, t * lo); finish(d, sr, 5); } },
  // a vibraphone: metal bars with a slow shimmer
  vib: { z: [64, 71, 78, 85, 92], sec: 2.6, make(d, sr, m) { const f = hz(m); ring(d, sr, f, 1, 1.9); ring(d, sr, f * 3.99, 0.11, 7); ring(d, sr, f * 9.9, 0.014, 20); for (let i = 0; i < d.length; i++) d[i] *= 0.9 + 0.1 * Math.cos((TAU * 4.4 * i) / sr); finish(d, sr, 3.5); } },
  // a piano with a cloth between hammer and strings
  felt: { z: [46, 53, 60, 67, 74, 81], sec: 3.6, make(d, sr, m) { const f = hz(m), lo = Math.pow(f / 262, 0.5); for (let k = 1; k < 10; k++) { const a = Math.exp(-(k - 1) * 0.62) / Math.pow(k, 0.7), g = f * k * Math.sqrt(1 + 0.00035 * k * k); ring(d, sr, g, a * 0.6, (1 + k * 0.55) * lo, k); ring(d, sr, g * 1.0006, a * 0.4, (0.7 + k * 0.4) * lo, k * 1.7); } ring(d, sr, 92, 0.05, 45); finish(d, sr, 8); } },
  // a round bass
  bass: { z: [33, 39, 45], sec: 2.4, make(d, sr, m) { const f = hz(m); ring(d, sr, f, 1, 1.2); ring(d, sr, f * 2, 0.42, 2.1); ring(d, sr, f * 3, 0.13, 3.4); ring(d, sr, f * 4, 0.04, 6); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.1); finish(d, sr, 9); } },
  // slow strings. It repeats without a seam, because every tone in it fits exactly into the 4 seconds
  pad: { z: [48, 55, 62, 69, 76], sec: 4, two: true, make(d, sr, m, side) { const f = hz(m), fit = (x) => Math.round(x * 4) / 4; for (let k = 1; k < 8; k++) for (const o of [-0.5, 0, 0.5]) { const w = (TAU * fit(f * k + o * k * (side ? 1 : -1))) / sr, a = Math.exp(-(k - 1) * 0.72) * (o ? 0.5 : 0.8); let c = Math.cos(k * 2.1 + o * 5 + side), s = Math.sin(k * 2.1 + o * 5 + side); const cw = Math.cos(w), sw = Math.sin(w); for (let i = 0; i < d.length; i++) { d[i] += a * s; const n = s * cw + c * sw; c = c * cw - s * sw; s = n; } } let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= 0.6 / p; } },
};
const DRUMS = {
  kick: [0.34, (d, sr) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; p += (46 + 66 * Math.exp(-t * 30)) / sr; d[i] = Math.sin(TAU * p) * Math.exp(-t * 12); } finish(d, sr, 2); }],
  // the side of a drumstick
  snap: [0.16, (d, sr) => { ring(d, sr, 415, 0.6, 60); ring(d, sr, 1040, 0.5, 75); ring(d, sr, 1720, 0.22, 95); let l = 0; for (let i = 0; i < d.length; i++) { l += (R() * 2 - 1 - l) * 0.3; d[i] += l * 0.25 * Math.exp((-i / sr) * 70); } finish(d, sr, 1.2); }],
  // a soft brush on a snare drum
  brush: [0.3, (d, sr) => { let l = 0, h = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; l += (R() * 2 - 1 - l) * 0.32; h += (l - h) * 0.06; d[i] = (l - h) * Math.exp(-t * 15) * Math.min(1, t / 0.006) + 0.16 * Math.sin(TAU * 178 * t) * Math.exp(-t * 30); } finish(d, sr, 3); }],
  shake: [0.11, (d, sr) => { let l = 0, h = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; l += (R() * 2 - 1 - l) * 0.55; h += (l - h) * 0.3; d[i] = (l - h) * Math.min(1, t / 0.016) * Math.exp(-Math.max(0, t - 0.016) * 48); } finish(d, sr, 4); }],
};
// loudness, left to right, and how much room you hear
const DESK = { gtr: [0.52, -0.2, 0.26], keys: [0.31, 0.16, 0.26], vib: [0.33, 0.08, 0.42], felt: [0.4, 0, 0.42], bass: [0.27, 0, 0], pad: [0.088, 0, 0.3], lead: [0.105, 0.04, 0.45], kick: [0.46, 0, 0.02], snap: [0.42, 0.06, 0.22], brush: [0.42, -0.06, 0.18], shake: [0.17, 0.3, 0.08] };

// ---- songs ---------------------------------------------------------------------------------------------
// m: the map it fits best. bpm: speed. key: how far its home note is from C (your trick sounds follow along). parts: which players are on, 8 bars at a time.
// C: chords, one per bar: [bass, four notes]. T and U: two tunes of 8 bars. A note is [beat, note, how long].
// bar(B, c, on, n): what everybody plays in one bar. B = the players, c = the chord, on('x') = is that player on, n = bar 0-7
export const SONGS = [
  { id: 'golden', n: 'Golden Hour', m: 'bay', bpm: 78, beats: 4, key: 0, swing: 0.1, parts: ['gp', 'gkbd', 'gkbdt', 'gkbd', 'gkbdu', 'kpt', 'gkbdt', 'gkp'],
    C: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]],
    T: [[[0, 76, 1.5], [1.5, 79, 0.5], [2, 76, 1], [3, 72, 1]], [[0, 74, 2.5], [3, 71, 1]], [[0, 72, 1.5], [1.5, 76, 0.5], [2, 72, 1], [3, 69, 1]], [[0, 67, 3]], [[0, 76, 1.5], [1.5, 79, 0.5], [2, 81, 1], [3, 79, 1]], [[0, 74, 1.5], [1.5, 76, 0.5], [2, 74, 1], [3, 71, 1]], [[0, 72, 1], [1, 74, 1], [2, 76, 1], [3, 79, 1]], [[0, 74, 1.5], [1.5, 71, 2.5]]],
    U: [[[0.5, 72, 1], [1.5, 76, 1], [2.5, 79, 1.5]], [[0.5, 76, 0.5], [1, 79, 1], [2.5, 74, 1.5]], [[0.5, 69, 1], [1.5, 72, 1], [2.5, 76, 1.5]], [[0.5, 74, 1], [1.5, 71, 2]], [[0.5, 72, 1], [1.5, 76, 1], [2.5, 81, 1.5]], [[0.5, 79, 1], [1.5, 74, 2]], [[0.5, 76, 0.5], [1, 74, 0.5], [1.5, 72, 1], [2.5, 69, 1.5]], [[0, 71, 1], [1, 67, 2.5]]],
    bar(B, c, on, n) {
      if (on('g')) [1, 2, 3, 4, 3, 2, 4, 3].forEach((k, i) => B.gtr(c[k], i / 2, i === 0 ? 0.8 : i % 2 ? 0.48 : 0.6, 1.3)); if (on('k')) { B.chord('keys', [c[2], c[3], c[4]], 0, 0.62, 2.3); if (n % 2) B.chord('keys', [c[1], c[3]], 2.5, 0.4, 1.2); } if (on('p')) B.strings(c, 0, 0.8, 3.9);
      if (on('b')) { B.bass(c[0], 0, 0.95, 1.35); B.bass(c[0], 1.5, 0.5, 0.45); B.bass(c[0] + (n % 2 ? 7 : 12), 2.5, 0.62, 1.1); } else B.bass(c[0], 0, 0.6, 3); if (on('d')) { B.kick(0, 0.9); B.kick(1.5, 0.42); B.kick(2.25, 0.6); B.brush(1, 0.8); B.brush(3, 0.85); for (let i = 0; i < 8; i++) B.shake(i / 2, i % 2 ? 0.9 : 0.55); if (n === 7) B.brush(3.75, 0.4); }
      B.tune('vib', on('t') ? 't' : '', 0.85); B.tune('gtr', on('u') ? 'u' : '', 0.95); } },
  { id: 'boardwalk', n: 'Boardwalk', m: 'bay', bpm: 126, beats: 4, key: 2, swing: 0, parts: ['gs', 'gbs', 'gbsdt', 'gbsdk', 'gbsdu', 'gkb', 'gbsdt', 'gbsdu', 'gbsdk', 'gbt'],
    C: [[38, 54, 57, 61, 64], [38, 54, 57, 61, 64], [35, 54, 57, 59, 62], [35, 54, 57, 59, 62], [40, 55, 59, 62, 64], [40, 55, 59, 62, 64], [33, 55, 59, 62, 66], [33, 55, 59, 62, 64]],
    T: [[[0.5, 78, 1], [1.5, 81, 1.5], [3, 78, 1]], [[0, 76, 1.5], [1.5, 73, 2]], [[0.5, 74, 1], [1.5, 78, 1.5], [3, 76, 1]], [[0, 74, 1.5], [1.5, 71, 2]], [[0.5, 79, 1], [1.5, 78, 1.5], [3, 76, 1]], [[0, 74, 1.5], [1.5, 76, 2]], [[0.5, 71, 1], [1.5, 74, 1.5], [3, 76, 1]], [[0, 78, 1.5], [1.5, 76, 2]]],
    U: [[[0, 81, 2], [2.5, 78, 1.5]], [[0, 76, 1], [1, 78, 1], [2, 73, 1.5]], [[0, 78, 2], [2.5, 74, 1.5]], [[0, 71, 1], [1, 74, 1], [2, 69, 1.5]], [[0, 79, 2], [2.5, 76, 1.5]], [[0, 74, 1], [1, 76, 1], [2, 71, 1.5]], [[0, 74, 1], [1, 76, 1], [2, 78, 1], [3, 81, 1]], [[0, 76, 3.5]]],
    bar(B, c, on, n) {
      const h = n % 2 ? [1, 2.5] : [0, 1.5, 3]; if (on('g')) for (const q of h) B.chord('gtr', [c[1], c[2], c[3], c[4]], q, q ? 0.52 : 0.62, 1.1, 0.009); if (on('k')) B.chord('keys', [c[2], c[3], c[4]], n % 2 ? 1 : 0, 0.5, 2.6);
      if (on('b')) { B.bass(c[0] + (c[0] < 35 ? 12 : 0), 0, 0.8, 1.3); B.bass(c[0] + 7, 1.5, 0.45, 0.45); B.bass(c[0] + 7, 2, 0.66, 1.3); B.bass(c[0] + (c[0] < 35 ? 12 : 0), 3.5, 0.42, 0.45); } if (on('s')) for (let i = 0; i < 8; i++) B.shake(i / 2, i % 2 ? 0.5 : 0.95); if (on('d')) { for (const q of h) B.snap(q, 0.62); B.kick(0, 0.5); B.kick(1.5, 0.24); B.kick(2, 0.44); B.kick(3.5, 0.24); }
      B.tune('vib', on('t') ? 't' : '', 0.8); B.tune('lead', on('u') ? 'u' : '', 0.9); } },
  { id: 'summer', n: 'Summer Break', m: 'bay', bpm: 94, beats: 4, key: -5, swing: 0.07, parts: ['kp', 'kbd', 'kbdt', 'kbdg', 'kbdgu', 'kpt', 'kbdgt', 'kbdgu', 'kbg'],
    C: [[36, 52, 55, 59, 62], [35, 54, 57, 59, 62], [33, 55, 57, 60, 64], [38, 55, 57, 60, 64]],
    T: [[[0, 79, 0.75], [0.75, 76, 0.75], [1.5, 74, 1], [3, 76, 0.5], [3.5, 79, 0.5]], [[0, 78, 1.5], [2, 74, 0.5], [2.5, 71, 1.5]], [[0, 76, 0.75], [0.75, 74, 0.75], [1.5, 71, 1], [3, 69, 0.5], [3.5, 71, 0.5]], [[0, 74, 2.5], [3, 76, 1]], [[0, 79, 0.75], [0.75, 76, 0.75], [1.5, 74, 1], [3, 79, 0.5], [3.5, 83, 0.5]], [[0, 81, 1.5], [2, 78, 0.5], [2.5, 74, 1.5]], [[0, 76, 0.75], [0.75, 79, 0.75], [1.5, 76, 1], [3, 74, 0.5], [3.5, 71, 0.5]], [[0, 69, 1.5], [1.5, 72, 0.5], [2, 74, 2]]],
    U: [[[0, 71, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2.5, 79, 1.5]], [[0, 78, 1], [1, 76, 0.5], [1.5, 74, 2]], [[0, 71, 0.5], [0.5, 72, 0.5], [1, 76, 1], [2.5, 74, 1.5]], [[0, 72, 1], [1, 69, 2.5]], [[0, 71, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2.5, 83, 1.5]], [[0, 81, 1], [1, 78, 0.5], [1.5, 74, 2]], [[0, 76, 1], [1, 79, 1], [2, 76, 1], [3, 74, 1]], [[0, 72, 0.5], [0.5, 74, 3]]],
    bar(B, c, on, n) {
      if (on('k')) { B.chord('keys', [c[1], c[2], c[3], c[4]], 0, 0.62, 1.4); if (on('b')) { B.chord('keys', [c[2], c[3], c[4]], 1.75, 0.38, 0.4); B.chord('keys', [c[1], c[3], c[4]], 2.5, 0.52, 1.1); } } if (on('p')) B.strings(c, 0, 0.8, 3.9); if (on('g')) for (const [q, k, v] of [[0.5, 2, 0.4], [1.25, 4, 0.45], [2, 3, 0.4], [2.75, 4, 0.45], [3.25, 2, 0.36]]) B.gtr(c[k] + 12, q, v, 0.6);
      if (on('b')) { const o = c[0] < 35 ? 12 : 0; B.bass(c[0] + o, 0, 0.95, 0.65); B.bass(c[0] + o, 0.75, 0.55, 0.4); B.bass(c[0] + 12, 1.5, 0.55, 0.4); B.bass(c[0] + o, 2.5, 0.8, 0.6); B.bass(c[0] + 7, 3.25, 0.5, 0.35); if (n % 4 === 3) B.bass(c[0] + 5, 3.5, 0.5, 0.4); } if (on('d')) { B.kick(0, 0.95); B.kick(0.75, 0.42); B.kick(2.5, 0.75); B.brush(1, 0.85); B.brush(3, 0.9); B.snap(3, 0.25); for (let i = 0; i < 16; i++) B.shake(i / 4, i % 4 === 2 ? 0.95 : i % 2 ? 0.3 : 0.5); }
      B.tune('vib', on('t') ? 't' : '', 0.8); B.tune('gtr', on('u') ? 'u' : '', 0.95); } },
  { id: 'tide', n: 'Low Tide', m: 'bay', bpm: 66, beats: 4, key: -2, swing: 0, parts: ['fp', 'fpt', 'fpv', 'fpu', 'fpv', 'pt'],
    C: [[34, 53, 57, 60, 62], [31, 53, 58, 60, 62], [39, 55, 58, 62, 65], [41, 53, 57, 60, 67]],
    T: [[[0, 77, 3], [3, 74, 1]], [[0, 72, 4]], [[0, 74, 2], [2, 70, 2]], [[0, 72, 3.5]], [[0, 77, 2], [2, 79, 1], [3, 77, 1]], [[0, 74, 4]], [[0, 70, 2], [2, 74, 2]], [[0, 72, 4]]],
    U: [[[0, 65, 1], [1, 69, 1], [2, 74, 2]], [[0, 72, 1.5], [1.5, 70, 2.5]], [[0, 67, 1], [1, 70, 1], [2, 74, 2]], [[0, 72, 1.5], [1.5, 69, 2.5]], [[0, 65, 1], [1, 69, 1], [2, 77, 2]], [[0, 74, 1.5], [1.5, 72, 2.5]], [[0, 70, 1], [1, 74, 1], [2, 79, 2]], [[0, 77, 1], [1, 72, 3]]],
    bar(B, c, on, n) {
      const low = c[0] + 12; if (on('f')) { B.felt(low, 0, 0.75, 3.6); [1, 2, 3, 4, 3, 2].forEach((k, i) => { if (n % 2 === 0 || i < 4) B.felt(c[k], 0.5 + i / 2, 0.5 - i * 0.035, 2.4); }); } if (on('p')) B.strings(c, 0, 1.1, 4); B.bass(c[0] < 34 ? c[0] + 12 : c[0], 0, 0.42, 3.4);
      if (on('v') && n % 2 === 0) { B.vib(c[3] + 12, 1, 0.45, 2.5); B.vib(c[4] + 12, 2.5, 0.4, 2.5); } B.tune('vib', on('t') ? 't' : '', 0.6); B.tune('felt', on('u') ? 'u' : '', 0.95, 12); } },
  { id: 'neon', n: 'Neon Rain', m: 'city', bpm: 88, beats: 4, key: 0, swing: 0.04, parts: ['pa', 'pab', 'pabdt', 'pabd', 'pabdu', 'pat', 'pabdt', 'pabdu', 'pa'],
    C: [[33, 55, 60, 64, 71], [41, 57, 60, 64, 67], [36, 55, 59, 62, 64], [43, 57, 59, 62, 67]],
    T: [[[0, 76, 1], [1, 79, 0.5], [1.5, 83, 1.5], [3, 81, 1]], [[0, 79, 2.5], [3, 76, 1]], [[0, 74, 1], [1, 76, 0.5], [1.5, 79, 1.5], [3, 76, 1]], [[0, 74, 3]], [[0, 76, 1], [1, 79, 0.5], [1.5, 83, 1.5], [3, 86, 1]], [[0, 81, 1.5], [1.5, 79, 1], [2.5, 76, 1.5]], [[0, 74, 1], [1, 76, 0.5], [1.5, 79, 1.5], [3, 83, 1]], [[0, 81, 3]]],
    U: [[[0, 76, 2], [2, 74, 2]], [[0, 74, 1.5], [1.5, 72, 2.5]], [[0, 71, 2], [2, 74, 2]], [[0, 69, 1.5], [1.5, 71, 2.5]], [[0, 76, 2], [2, 79, 2]], [[0, 76, 1.5], [1.5, 74, 2.5]], [[0, 79, 1], [1, 76, 1], [2, 74, 2]], [[0, 71, 1.5], [1.5, 74, 2.5]]],
    bar(B, c, on, n) {
      const o = c[0] < 35 ? 12 : 0; if (on('p')) B.strings(c, 0, 1.15, 3.9); if (on('a')) [1, 3, 4, 2, 4, 3, 4, 2].forEach((k, i) => B.keys(c[k] + 12, i / 2, i % 4 ? 0.4 : 0.6, 0.9));
      if (on('b')) for (const [q, v, l, m] of [[0, 0.95, 0.65, 0], [0.75, 0.5, 0.4, 0], [1.5, 0.62, 0.8, 0], [2.5, 0.72, 0.6, 12], [3.25, 0.45, 0.6, 7]]) B.bass(c[0] + o + (o && m === 12 ? 0 : m), q, v, l); else B.bass(c[0] + o, 0, 0.55, 3); if (on('d')) { B.kick(0, 0.95); B.kick(1.75, 0.4); B.kick(2.5, 0.7); B.brush(1, 0.8); B.brush(3, 0.88); B.snap(1, 0.3); B.snap(3, 0.32); for (let i = 0; i < 8; i++) B.shake(i / 2, i % 2 ? 0.95 : 0.5); if (n === 7) { B.brush(3.5, 0.35); B.brush(3.75, 0.5); } }
      B.tune('lead', on('t') ? 't' : '', 0.95); B.tune('vib', on('u') ? 'u' : '', 0.8, 12); } },
  { id: 'rooftops', n: 'Rooftops', m: 'city', bpm: 112, beats: 4, key: -4, swing: 0, parts: ['p', 'pbh', 'pbkh', 'pbkhs', 'pbkhst', 'pt', 'bkhs', 'pbkhsu', 'pbkhst', 'pbk'],
    C: [[41, 56, 60, 63, 67], [37, 56, 60, 63, 65], [32, 55, 58, 60, 63], [39, 55, 58, 60, 65]],
    T: [[[0, 72, 0.75], [0.75, 75, 0.75], [1.5, 77, 1], [3, 75, 0.5], [3.5, 72, 0.5]], [[0, 68, 1.5], [2, 70, 0.5], [2.5, 72, 1.5]], [[0, 72, 0.75], [0.75, 75, 0.75], [1.5, 79, 1], [3, 77, 0.5], [3.5, 75, 0.5]], [[0, 70, 1.5], [2, 72, 0.5], [2.5, 70, 1.5]], [[0, 75, 0.75], [0.75, 77, 0.75], [1.5, 79, 1], [3, 82, 0.5], [3.5, 79, 0.5]], [[0, 77, 1.5], [2, 75, 0.5], [2.5, 77, 1.5]], [[0, 72, 0.75], [0.75, 75, 0.75], [1.5, 79, 1], [3, 77, 0.5], [3.5, 75, 0.5]], [[0, 77, 1.5], [2, 72, 0.5], [2.5, 70, 1.5]]],
    U: [[[0, 84, 1.5], [1.5, 79, 2.5]], [[0, 80, 1.5], [1.5, 77, 2.5]], [[0, 79, 1.5], [1.5, 75, 2.5]], [[0, 77, 1.5], [1.5, 70, 2.5]], [[0, 84, 1.5], [1.5, 79, 1], [2.5, 75, 1.5]], [[0, 80, 1.5], [1.5, 77, 1], [2.5, 72, 1.5]], [[0, 79, 1], [1, 82, 1], [2, 79, 2]], [[0, 77, 3.5]]],
    bar(B, c, on, n) {
      const o = c[0] < 35 ? 12 : 0; if (on('p')) B.strings(c, 0, 1.1, 3.9); if (on('s')) for (const [q, v] of [[0.5, 0.5], [1.25, 0.42], [2, 0.5], [2.75, 0.42], [3.5, 0.5]]) B.chord('keys', [c[1], c[2], c[3], c[4]], q, v, 0.3, 0.004);
      if (on('b')) for (let i = 0; i < 4; i++) { B.bass(c[0] + o, i + 0.5, 0.75, 0.36); if (i === 3) B.bass(c[0] + o + (o ? -5 : 7), 3.75, 0.5, 0.2); } if (on('k')) for (let i = 0; i < 4; i++) { B.kick(i, 0.82); B.duck(i); } if (on('h')) { for (let i = 0; i < 4; i++) { B.shake(i + 0.5, 1); B.shake(i + 0.25, 0.32); B.shake(i + 0.75, 0.32); } B.brush(1, 0.55); B.brush(3, 0.58); B.snap(1, 0.2); B.snap(3, 0.2); }
      B.tune('vib', on('t') ? 't' : '', 0.75); B.tune('lead', on('u') ? 'u' : '', 0.7); void n; } },
  { id: 'train', n: 'Last Train', m: 'city', bpm: 74, beats: 4, key: 0, swing: 0.13, parts: ['k', 'kb', 'kbd', 'kbdt', 'kbdg', 'kpu', 'kbdt', 'kbg'],
    C: [[38, 53, 57, 60, 64], [31, 53, 57, 59, 64], [36, 52, 55, 59, 62], [33, 55, 57, 60, 64]],
    T: [[[1, 69, 0.5], [1.5, 72, 0.5], [2, 76, 1.5], [3.5, 74, 0.5]], [[0, 71, 1.5], [2, 69, 0.5], [2.5, 71, 0.5], [3, 74, 1]], [[0, 71, 1], [1, 67, 1], [2, 74, 2]], [[1, 67, 0.5], [1.5, 69, 0.5], [2, 72, 1], [3, 71, 1]], [[1, 69, 0.5], [1.5, 72, 0.5], [2, 79, 1.5], [3.5, 76, 0.5]], [[0, 74, 1.5], [2, 71, 0.5], [2.5, 74, 0.5], [3, 76, 1]], [[0, 79, 1], [1, 76, 1], [2, 74, 1], [3, 71, 1]], [[0, 72, 1.5], [1.5, 71, 0.5], [2, 67, 2]]],
    U: [[[0, 76, 2.5], [2.5, 72, 1.5]], [[0, 74, 2.5], [2.5, 71, 1.5]], [[0, 74, 1.5], [1.5, 71, 2.5]], [[0, 72, 1], [1, 71, 1], [2, 67, 2]], [[0, 76, 2.5], [2.5, 79, 1.5]], [[0, 81, 1.5], [1.5, 76, 2.5]], [[0, 74, 1], [1, 76, 1], [2, 79, 2]], [[0, 76, 3.5]]],
    bar(B, c, on, n) {
      const o = c[0] < 35 ? 12 : 0; if (on('k')) { B.chord('keys', [c[1], c[2], c[3], c[4]], 0, 0.7, 2.1, 0.02); B.chord('keys', [c[2], c[3], c[4]], 2.5, 0.42, 1.2, 0.014); } if (on('p')) B.strings(c, 0, 0.9, 3.9); if (on('g')) for (const [q, k, v] of [[0.5, 3, 0.42], [1, 4, 0.5], [1.5, 2, 0.42], [2, 3, 0.45], [3, 4, 0.5], [3.5, 3, 0.4]]) B.gtr(c[k] + 12, q, v, 1);
      if (on('b')) { B.bass(c[0] + o, 0, 1, 1.5); B.bass(c[0] + 12, 1.75, 0.5, 0.35); B.bass(c[0] + 7, 2.5, 0.68, 0.8); B.bass(c[0] + o + (n % 2 ? -1 : 2), 3.5, 0.46, 0.45); } else B.bass(c[0] + o, 0, 0.5, 3); if (on('d')) { B.kick(0, 1); B.kick(1.75, 0.38); B.kick(2.5, 0.72); B.snap(1, 0.8); B.snap(3, 0.85); B.brush(3, 0.4); for (let i = 0; i < 8; i++) B.shake(i / 2, i % 2 ? 0.9 : 0.5); B.shake(2.75, 0.4); }
      B.tune('gtr', on('t') ? 't' : '', 1); B.tune('lead', on('u') ? 'u' : '', 0.85); } },
  { id: 'nightbus', n: 'Night Bus', m: 'city', bpm: 72, beats: 4, key: -5, swing: 0.1, parts: ['g', 'gp', 'gpbd', 'gbdt', 'gpbd', 'gpu', 'gpbdt', 'gp'],
    C: [[40, 55, 59, 62, 66], [36, 55, 59, 62, 64], [33, 55, 60, 64, 71], [35, 54, 57, 62, 66]],
    T: [[[0, 71, 1], [1, 74, 0.5], [1.5, 78, 1.5], [3, 76, 1]], [[0, 74, 2], [2.5, 71, 0.5], [3, 74, 1]], [[0, 76, 1], [1, 79, 0.5], [1.5, 76, 1.5], [3, 74, 1]], [[0, 74, 1.5], [1.5, 71, 0.5], [2, 69, 2]], [[0, 71, 1], [1, 74, 0.5], [1.5, 78, 1.5], [3, 81, 1]], [[0, 79, 2], [2.5, 76, 0.5], [3, 74, 1]], [[0, 76, 1], [1, 74, 0.5], [1.5, 71, 1.5], [3, 69, 1]], [[0, 71, 3.5]]],
    U: [[[0, 83, 2], [2, 78, 2]], [[0, 79, 3], [3, 76, 1]], [[0, 76, 2], [2, 79, 2]], [[0, 78, 3.5]], [[0, 83, 2], [2, 86, 2]], [[0, 83, 3], [3, 79, 1]], [[0, 76, 1], [1, 79, 1], [2, 83, 2]], [[0, 81, 3.5]]],
    bar(B, c, on, n) {
      const o = c[0] < 35 ? 12 : 0; if (on('g')) { B.gtr(c[0] + (c[0] < 43 ? 12 : 0), 0, 0.75, 1.9); [2, 3, 4, 3, 1, 3, 2].forEach((k, i) => B.gtr(c[k], 0.5 + i / 2, i % 2 ? 0.55 : 0.46, 1.3)); } if (on('p')) B.strings(c, 0, 0.95, 3.9);
      if (on('b')) { B.bass(c[0] + o, 0, 1, 1.6); B.bass(c[0] + o, 2, 0.62, 0.45); B.bass(c[0] + 7, 2.75, 0.55, 0.9); } if (on('d')) { B.kick(0, 0.95); B.kick(2, 0.5); B.kick(2.75, 0.62); B.snap(1, 0.62); B.brush(1, 0.5); B.snap(3, 0.68); B.brush(3, 0.55); for (let i = 0; i < 8; i++) B.shake(i / 2, i % 2 ? 0.85 : 0.45); }
      B.tune('felt', on('t') ? 't' : '', 0.95); B.tune('vib', on('u') ? 'u' : '', 0.55); void n; } },
];
export const songOf = (id) => SONGS.find((q) => q.id === id) || SONGS[0];

// ---- the band ------------------------------------------------------------------------------------------------
export class Band {
  // c = the browser's sound system. out = where the music goes
  constructor(c, out) {
    this.c = c; this.got = {}; this.id = null; this.song = null; this.b = 0; this.next = 0; this.live = new Set(); this.onEnd = null; this.repeat = false;
    this.mix = c.createGain(); const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 6800; soft.Q.value = 0.4; this.mix.connect(soft); soft.connect(out);
    // the room: a soft echo cloud
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = this.hall(2.3); wet.gain.value = 0.9; room.connect(wet); wet.connect(this.mix); this.bed = c.createGain(); this.bed.connect(this.mix); this.bus = {};
    for (const k in DESK) { const [v, x, w] = DESK[k], g = c.createGain(); g.gain.value = v; let e = g; if (c.createStereoPanner && x) { e = c.createStereoPanner(); e.pan.value = x; g.connect(e); } e.connect(k === 'pad' || k === 'keys' ? this.bed : this.mix); if (w) { const s = c.createGain(); s.gain.value = w; e.connect(s); s.connect(room); } this.bus[k] = g; }
    this.wave = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.2, 0.07, 0.02])); this.wob = c.createOscillator(); this.wob.frequency.value = 4.7; this.wobG = c.createGain(); this.wobG.gain.value = 7; this.wob.connect(this.wobG); this.wob.start();
    // samples are made one at a time, so the game never stutters
    this.todo = []; for (const k in DRUMS) this.todo.push([k, 0]); for (const k in MADE) for (const m of MADE[k].z) this.todo.push([k, m]);
    const play = (k) => (m, q, v = 0.5, len = 1) => this.hit(k, m, { at: this.when(q), v: v * (0.94 + R() * 0.12), len: len * this.bt }), B = this.B = {}; for (const k in MADE) if (k !== 'pad') B[k] = play(k); for (const k in DRUMS) B[k] = (q, v) => this.hit(k, 0, { at: this.when(q), v: v * (0.92 + R() * 0.16) });
    // several notes, one just after the other, like a hand over strings
    B.chord = (k, L, q, v, len, gap = 0.013) => { const t = this.when(q); L.forEach((m, i) => this.hit(k, m, { at: t + i * gap, v: v * (0.94 + R() * 0.12), len: len * this.bt })); };
    B.strings = (c4, q, v, len) => { for (const m of [c4[1], c4[2], c4[3], c4[4]]) this.hold(m, this.at + q * this.bt, v, len * this.bt); }; B.lead = (m, q, v, len) => this.sing(m, this.when(q), v, len * this.bt);
    B.tune = (k, which, v, up = 0) => { if (!which) return; const T = which === 't' ? this.song.T : this.song.U; for (const [q, m, len] of T[this.n % T.length]) B[k](m + up, q, v * (q % 1 ? 0.9 : 1), len); };
    // everything breathes a little with the drum
    B.duck = (q) => { const g = this.bed.gain, t = this.at + q * this.bt; g.setTargetAtTime(0.62, t, 0.012); g.setTargetAtTime(1, t + 0.07, 0.11); };
  }
  hall(sec) { const c = this.c, sr = c.sampleRate, n = Math.floor(sr * sec), b = c.createBuffer(2, n, sr), pre = Math.floor(sr * 0.016); for (let s = 0; s < 2; s++) { const d = b.getChannelData(s); let l = 0, e = 0; for (let i = pre; i < n; i++) { const t = (i - pre) / sr; l += (R() * 2 - 1 - l) * (0.42 * Math.exp(-t * 1.6) + 0.06); d[i] = l * Math.exp(-t * 3.1) * Math.min(1, t / 0.01); e += d[i] * d[i]; } const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k; } return b; }
  // the nearest sample for a note. Made when it is needed for the first time
  sample(k, m) {
    const I = MADE[k]; let z = 0; if (I) { z = I.z[0]; for (const q of I.z) if (Math.abs(q - m) < Math.abs(z - m)) z = q; } const id = k + z, h = this.got[id]; if (h) return h;
    const c = this.c, sr = c.sampleRate, sec = I ? I.sec : DRUMS[k][0], b = c.createBuffer(I && I.two ? 2 : 1, Math.floor(sr * sec), sr); for (let s = 0; s < b.numberOfChannels; s++) if (I) I.make(b.getChannelData(s), sr, z, s); else DRUMS[k][1](b.getChannelData(s), sr); return (this.got[id] = { b, z });
  }
  keep(n) { this.live.add(n); n.onended = () => this.live.delete(n); }
  // one note. at = when, v = how loud, len = seconds until the finger lets go (0 = let it ring), bus = somewhere else than the music
  hit(k, m, { at = this.c.currentTime, v = 0.5, len = 0, bus = null } = {}) {
    const c = this.c, S = this.sample(k, m), n = c.createBufferSource(), g = c.createGain(); n.buffer = S.b; if (S.z) n.playbackRate.value = hz(m) / hz(S.z); at = Math.max(at, c.currentTime); g.gain.setValueAtTime(v, at); n.connect(g); g.connect(bus || this.bus[k]); n.start(at); if (len) { g.gain.setTargetAtTime(0, at + len, 0.11); n.stop(at + len + 0.75); } if (!bus) this.keep(n);
  }
  // slow strings that swell up and fade
  hold(m, at, v, len) { const c = this.c, S = this.sample('pad', m), n = c.createBufferSource(), g = c.createGain(); n.buffer = S.b; n.loop = true; n.playbackRate.value = hz(m) / hz(S.z); at = Math.max(at, c.currentTime); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + Math.min(1, len * 0.4)); g.gain.setTargetAtTime(0, at + len - 0.1, 0.42); n.connect(g); g.connect(this.bus.pad); n.start(at, R() * 3); n.stop(at + len + 2.4); this.keep(n); }
  // a soft whistle with a little wobble at the end of long notes
  sing(m, at, v, len) { const c = this.c, g = c.createGain(); at = Math.max(at, c.currentTime); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.07); g.gain.setTargetAtTime(v * 0.8, at + 0.07, 0.3); g.gain.setTargetAtTime(0, at + Math.max(0.1, len - 0.04), 0.1); g.connect(this.bus.lead); const w = c.createGain(); w.gain.setValueAtTime(0, at); w.gain.linearRampToValueAtTime(1, at + 0.55); this.wobG.connect(w); for (const d of [-4, 4]) { const o = c.createOscillator(); o.setPeriodicWave(this.wave); o.frequency.value = hz(m); o.detune.value = d; w.connect(o.detune); o.connect(g); o.start(at); o.stop(at + len + 0.8); this.keep(o); } setTimeout(() => { try { this.wobG.disconnect(w); } catch { /* already gone */ } }, (at - c.currentTime + len + 1.5) * 1000); }
  when(q) { const f = Math.round((q % 1) * 4), sw = (this.song.swing || 0) * this.bt; return this.at + q * this.bt + (f === 2 ? sw : f === 1 || f === 3 ? sw * 0.5 : 0) + R() * 0.007; }
  // Fade out whatever is playing
  hush() { const c = this.c, t = c.currentTime, g = this.mix.gain; if (this.live.size) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.09); g.setTargetAtTime(1, t + 0.5, 0.01); for (const n of this.live) try { n.stop(t + 0.48); } catch { /* it never started */ } this.live.clear(); } const b = this.bed.gain; b.cancelScheduledValues(t); b.setTargetAtTime(1, t, 0.05); }
  // Called every picture. id = the song that should play, or null for silence
  tick(id) {
    const c = this.c, now = c.currentTime; if (this.todo.length) { this.sample(...this.todo.shift()); if (id !== null && this.todo.length > 0) return; }
    if (id !== this.id) { this.id = id; this.hush(); this.song = id ? songOf(id) : null; this.b = 0; this.next = now + 0.55; } const S = this.song; if (!S) return; if (this.next < now - 0.4) this.next = now + 0.1;
    // plan a little ahead, one bar at a time
    while (this.next < now + 0.45) { const all = S.parts.length * 8; this.bt = 60 / S.bpm; if (this.b > all) { this.b = 0; if (!this.repeat && this.onEnd) { this.onEnd(); return; } } if (this.b < all) this.play(S, this.b, this.next); this.b++; this.next += S.beats * this.bt; }
  }
  play(S, b, at) { const p = S.parts[Math.floor(b / 8)], n = b % 8; this.at = at; this.n = n; this.bt = 60 / S.bpm; S.bar(this.B, S.C[n % S.C.length], (x) => p.includes(x), n); }
}
