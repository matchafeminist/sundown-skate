// Every sound in the game is made here with math. No sound files. The music lives in music.js.
import { clamp } from './util.js';
import { Band } from './music.js';

const RING = 1.9; // knocks and clacks ring a moment longer, like wood does
const calm = (f) => (f > 1000 ? 1000 + (f - 1000) * 0.55 : f); // high hiss is moved down, so nothing hurts your ears

export class Sound {
  constructor() { this.ctx = null; this.vol = { music: 0.5, sound: 0.8 }; this.muted = false; this.ear = { x: 0, y: 0, z: 0, yaw: 0 }; this.again = false; this.onEnd = null; this.loops = {}; this.last = {}; this.slow = 1; }
  // Browsers only allow sound after a click or key press.
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 5; this.master = c.createGain();
    // the very last step rounds off peaks, so nothing can crackle
    const half = c.createGain(), soft = this.end = c.createWaveShaper(), Q = new Float32Array(2049); half.gain.value = 0.5; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); Q[i] = a < 0.75 ? x : Math.sign(x) * (0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); } soft.curve = Q; this.out.connect(half); half.connect(soft); soft.connect(c.destination);
     this.master.connect(this.out);
    this.low = c.createBiquadFilter(); this.low.type = 'lowpass'; this.top = Math.min(18000, c.sampleRate * 0.45); this.low.frequency.value = this.top; this.low.connect(this.master); this.sfx = c.createGain();
    // Everything but the music goes through here first. It takes the sharp part out, between 2 and 6 kHz, where ears are most sensitive
    const silk = c.createBiquadFilter(), roof = c.createBiquadFilter(); silk.type = 'highshelf'; silk.frequency.value = 2300; silk.gain.value = -7; roof.type = 'lowpass'; roof.frequency.value = 6800; roof.Q.value = 0.4; this.sfx.connect(silk); silk.connect(roof); roof.connect(this.low);
    this.mus = c.createGain(); this.mus.connect(this.master);
    // a soft echo for far away things
    const d = c.createDelay(1), f = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain(); d.delayTime.value = 0.33; f.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 1700; wet.gain.value = 0.34; d.connect(lp); lp.connect(f); f.connect(d); lp.connect(wet); wet.connect(this.master); this.echo = d;
    this.buf = { white: this.noise(2, 0), brown: this.noise(3, 1), rough: this.gravel(2) }; this.band = new Band(c, this.mus); this.band.onEnd = () => this.onEnd && this.onEnd();
    this.apply(); this.makeLoops();
  }
  set(vol) { Object.assign(this.vol, vol); this.apply(); }
  // The sound of the game as a stream, for saving clips
  tap() { if (!this.ctx || !this.ctx.createMediaStreamDestination) return null; if (!this.rec) { this.rec = this.ctx.createMediaStreamDestination(); this.end.connect(this.rec); } return this.rec.stream.clone(); }
  mute(v = !this.muted) { this.muted = v; this.apply(); return v; }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.03); this.sfx.gain.setTargetAtTime(this.vol.sound, t, 0.03); this.mus.gain.setTargetAtTime(this.vol.music * 0.78, t, 0.05); }

  // ---- raw material ------------------------------------------------------------------
  make(sec, f) { const c = this.ctx, b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate), d = b.getChannelData(0); f(d, c.sampleRate); return b; }
  loopy(d, sr) { const e = Math.floor(sr * 0.05); for (let i = 0; i < e; i++) { const k = i / e; d[i] = d[i] * k + d[d.length - e + i] * (1 - k); } }
  noise(sec, brown) { return this.make(sec, (d, sr) => { let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.4; } else d[i] = w; } this.loopy(d, sr); }); }
  // Wheels on rough ground: soft noise with lots of tiny round bumps in it.
  gravel(sec) { return this.make(sec, (d, sr) => { let l = 0, e = 0, s = 0, m = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 210 / sr) e = 0.25 + Math.random() * 0.45; s += (e - s) * 0.02; e *= 0.9972; const w = (Math.random() * 2 - 1) * (0.45 + s); l += (w - l) * 0.13; m += (l - m) * 0.2; d[i] = m * 4.2; } this.loopy(d, sr); }); }

  // ---- where a sound comes from ------------------------------------------------------------
  place(o = {}) {
    const c = this.ctx, g = c.createGain(); let v = o.v ?? 1, pan = 0;
    if (o.x !== undefined) { const dx = o.x - this.ear.x, dz = o.z - this.ear.z, d = Math.hypot(dx, dz, ((o.y ?? this.ear.y) - this.ear.y) * 0.8); v *= 1 / (1 + Math.pow(d / (o.far || 9), 1.6)); const rx = -Math.cos(this.ear.yaw), rz = Math.sin(this.ear.yaw); pan = d > 0.5 ? clamp((dx * rx + dz * rz) / d, -1, 1) * 0.8 * Math.min(1, d / 5) : 0; }
    if (v < 0.004) return null; g.gain.value = v;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(o.bus || this.sfx); g.end = p; } else { g.connect(o.bus || this.sfx); g.end = g; }
    if (o.echo) g.end.connect(this.echo); return g;
  }
  // a pitched blip that can slide
  tone(at, { type = 'sine', f = 440, f1 = f, t = 0, a = 0.005, d = 0.2, v = 0.3, curve = 0 }) {
    if (a < 0.002) { d *= RING; a = 0.004; }
    const c = this.ctx, s = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); f *= this.slow; f1 *= this.slow; d /= this.slow;
    o.type = type; o.frequency.setValueAtTime(f, s); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), s + (curve || a + d));
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + a + d); o.connect(g); g.connect(at); o.start(s); o.stop(s + a + d + 0.03); return o;
  }
  // a puff of filtered noise
  puff(at, { type = 'bandpass', f = 1000, f1 = f, q = 1, t = 0, a = 0.005, h = 0, d = 0.15, v = 0.4, brown = 0 }) {
    if (a < 0.002) { d *= RING; a = 0.004; /* a round start, not a click */ }
    if (type === 'bandpass') { f = calm(f); f1 = calm(f1); }
    const c = this.ctx, s = c.currentTime + t, n = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); f *= this.slow; f1 *= this.slow; d /= this.slow;
    n.buffer = brown ? this.buf.brown : this.buf.white; n.loop = true; w.type = type; w.Q.value = q; w.frequency.setValueAtTime(f, s); if (f1 !== f) w.frequency.exponentialRampToValueAtTime(f1, s + a + h + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.setValueAtTime(v, s + a + h); g.gain.exponentialRampToValueAtTime(0.0001, s + a + h + d); n.connect(w); w.connect(g); g.connect(at); n.start(s, Math.random() * 1.5); n.stop(s + a + h + d + 0.03);
  }
  // one note from the band, for the little rewards. m = which note (60 is the C in the middle).
  // It moves to the home note of the song, so your tricks always sound like a part of the music
  note(k, m, { t = 0, v = 0.3, bus = null, len = 0 } = {}) { const S = this.vol.music > 0 && this.band.song; this.band.hit(k, m + (S ? S.key : 0), { at: this.ctx.currentTime + t, v, len, bus }); }

  // ---- sounds --------------------------------------------------------------------------------
  play(k, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return; const f = S[k]; if (!f) return; const now = this.ctx.currentTime; if (o.gap && now - (this.last[k] || -9) < o.gap) return; this.last[k] = now;
    const at = this.place({ ...f.o, ...o, v: (o.v ?? 1) * (LOUD[k] || 1) }); if (at) f(this, at, o.p || 1, o);
  }

  // ---- sounds that never stop ---------------------------------------------------------------------
  makeLoops() {
    const c = this.ctx, mk = (buf, type, f, q) => { const n = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.buf[buf]; n.loop = true; w.type = type; w.frequency.value = f; w.Q.value = q; g.gain.value = 0; n.connect(w); w.connect(g); g.connect(this.sfx); n.start(0, Math.random()); return { g: g.gain, f: w.frequency, r: n.playbackRate }; };
    const ring = c.createGain(), tone = []; ring.gain.value = 0; ring.connect(this.sfx); for (const [f, v] of [[196, 0.5], [294, 0.22], [588, 0.1]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(ring); o.start(); tone.push([o.frequency, f]); }
    this.loops = { roll: mk('rough', 'lowpass', 600, 0.2), hum: mk('brown', 'lowpass', 300, 0.6), wind: mk('white', 'bandpass', 520, 0.7), grind: mk('rough', 'lowpass', 560, 0.3), scrape: mk('rough', 'lowpass', 480, 0.3), slide: mk('white', 'bandpass', 800, 0.7), sea: mk('brown', 'lowpass', 700, 0.3), town: mk('brown', 'lowpass', 180, 0.4), ring: { g: ring.gain, tone } };
  }
  // r: { roll 0-1, speed, feel, wind 0-1, grind '' | 'metal' | 'stone' | 'wood', slide 0-1 }  a: { sea 0-1, town 0-1, on }
  ride(r, a) {
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, L = this.loops, on = a.on ? 1 : 0, set = (l, v, f, k = 0.05) => { l.g.setTargetAtTime(v * on, t, k); if (f) l.f.setTargetAtTime(f * this.slow, t, 0.06); }, s = clamp(r.speed / 11), R = GROUND[r.feel] || GROUND[0];
    set(L.roll, r.roll * R[0] * (0.045 + 0.22 * s), R[1] * (0.75 + s * 0.5), 0.05); set(L.hum, r.roll * R[2] * (0.06 + 0.46 * s), 130 + 260 * s, 0.035); L.roll.r.setTargetAtTime((0.6 + s * 0.55) * this.slow, t, 0.08);
    set(L.wind, r.wind * 0.15, 320 + 460 * s, 0.14); const g = r.grind; /* grinding is a soft rumble that breathes a little, no hiss */ const sway = 1 + 0.12 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 5.3 + 1); set(L.grind, g === 'metal' ? (0.095 + 0.065 * s) * sway : 0, 520 + 260 * s, 0.07); set(L.scrape, g === 'stone' ? (0.115 + 0.08 * s) * sway : g === 'wood' ? 0.15 * sway : 0, g === 'wood' ? 380 : 460 + 220 * s, 0.07); L.grind.r.setTargetAtTime((0.85 + s * 0.3) * this.slow, t, 0.1); L.scrape.r.setTargetAtTime((0.7 + s * 0.3) * this.slow, t, 0.1); L.ring.g.setTargetAtTime(g === 'metal' ? 0.02 * on * sway : 0, t, 0.09); for (const [f, b] of L.ring.tone) f.setTargetAtTime(b * (0.92 + s * 0.16) * this.slow, t, 0.08);
    set(L.slide, r.slide * 0.2, 700 + 260 * s, 0.05); const w = Math.sin(t * 0.55) * 0.5 + 0.5; set(L.sea, a.sea * (0.16 + 0.16 * w), 420 + 420 * w, 0.3); set(L.town, a.town * 0.3, 170 + 40 * w, 0.4);
    this.low.frequency.setTargetAtTime(a.under ? 700 : this.slow < 0.8 ? 5200 : this.top, t, 0.08);
  }
  ambience(dt, a) { // gulls by the sea, cars in the city
    if (!this.ctx || this.ctx.state !== 'running' || !a.on) return; const R = Math.random; if (a.sea > 0 && R() < dt * 0.1 * (0.3 + a.sea)) this.play('gull', { x: this.ear.x + (R() - 0.5) * 70, z: this.ear.z + (R() - 0.5) * 70, v: 0.5, far: 24, p: 0.9 + R() * 0.25 });
    if (a.sea > 0 && R() < dt * 0.22) this.play('bird', { v: 0.25 + R() * 0.3, p: 0.85 + R() * 0.4 }); if (a.town > 0 && R() < dt * 0.05) this.play('car', { v: 0.4 + R() * 0.4, p: 0.8 + R() * 0.4 }); if (a.town > 0 && R() < dt * 0.012) this.play('horn', { v: 0.35, p: 0.9 + R() * 0.3 });
  }

  // ---- music. id = a song from js/music.js, or null for silence
  music(id) { if (!this.ctx || this.ctx.state !== 'running') return; this.band.repeat = this.again; this.band.tick(this.vol.music > 0 && !this.muted ? id : null); }
}

// How each ground sounds under the wheels: [rattle, its pitch, rumble]
const GROUND = [[0.7, 430, 0.75], [0.5, 330, 1.0], [0.4, 620, 0.85], [1.05, 400, 1.0], [0.4, 240, 0.4], [0.5, 560, 0.3], [0, 400, 0], [0.7, 430, 0.75], [0.85, 480, 0.7]];

// A sound going wrong must never stop the game.
for (const k of ['start', 'play', 'ambience', 'ride', 'music']) { const f = Sound.prototype[k]; Sound.prototype[k] = function (...a) { try { return f.apply(this, a); } catch (e) { this.errs = (this.errs || 0) + 1; if (this.errs < 4) console.error('Sound problem in ' + k, e); return undefined; } }; }

// How loud each sound is. Measured, so that the pop of your board stands out from the wheels and the music.
const LOUD = {
  click: 1.5, hover: 1.5, pop: 2.2, land: 1.65, catch: 3.4, flip: 2.3, push: 1.7, lock: 1.8, off: 3.3, revert: 1.55, bump: 1.3, slam: 0.75, clatter: 1.2, oof: 2.5, step: 4.2, cloth: 1.5,
  coin: 0.6, trick: 0.8, rank: 0.45, boost: 0.38, charge: 0.5, boostback: 0.6, bank: 0.52, big: 0.42, lost: 0.42, gap: 0.52, goal: 0.66, unlock: 0.48, gold: 0.63, zone: 0.46, tick: 0.54, start: 0.55, gate: 0.57, letter: 0.57, join: 0.37, leave: 0.48, win: 0.41, shutter: 2.6, rewind: 1.25, cheer: 1.5, car: 0.7, horn: 1.25,
  bounce: 1.6, swish: 3, net: 2.8, ring: 1.3, glass: 1.3, squeak: 0.7, swat: 1.5, dunk: 1.5, release: 4, gather: 2.4, leap: 1.7, windup: 1, thud: 1.3, creak: 1, fence: 3.4, perfect: 0.62, perfectin: 0.8,
};
const ROUGH = { 1: 1, 2: 2 }; // wood, metal
const LADDER = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]; // notes that always sound nice after each other

// Each one gets (sound, where to play it, pitch, options).
const S = {
  click: (s, a, p) => { s.tone(a, { f: 520 * p, f1: 740 * p, d: 0.05, v: 0.14 }); s.puff(a, { f: 2600, q: 3, d: 0.02, v: 0.1 }); },
  hover: (s, a) => { s.tone(a, { f: 860, d: 0.025, v: 0.035 }); },
  // the snap of the tail on the ground
  pop: (s, a, p, o) => { const w = ROUGH[o.feel] || 0, k = 0.6 + 0.5 * (o.k ?? 0.6); s.puff(a, { f: (w === 1 ? 900 : 1750) * p, q: 1.3, a: 0.001, d: 0.045, v: 0.95 * k }); s.tone(a, { type: 'triangle', f: (w === 1 ? 210 : 390) * p, f1: (w === 1 ? 120 : 210) * p, a: 0.001, d: 0.06, v: 0.6 * k }); s.puff(a, { f: 2400, q: 0.8, a: 0.001, d: 0.02, v: 0.2 * k }); if (w === 1) s.tone(a, { f: 95, f1: 70, d: 0.12, v: 0.4 * k }); },
  // four wheels hitting the ground, never exactly together
  land: (s, a, p, o) => { const w = ROUGH[o.feel] || 0, k = 0.35 + 0.65 * (o.k ?? 0.5), soft = o.feel === 4 || o.feel === 5; if (soft) { s.puff(a, { type: 'lowpass', f: 420, d: 0.14, v: 0.8 * k, brown: 1 }); return; } for (const [t, v] of [[0, 1], [0.022 + Math.random() * 0.016, 0.8]]) { s.puff(a, { f: (w === 1 ? 620 : w === 2 ? 1900 : 1250) * p, q: 1.1, t, a: 0.001, d: 0.055, v: 0.8 * k * v }); s.tone(a, { type: 'triangle', f: (w === 1 ? 130 : 230) * p, f1: (w === 1 ? 78 : 130) * p, t, a: 0.001, d: w === 1 ? 0.13 : 0.07, v: 0.62 * k * v }); } s.puff(a, { f: 2900, q: 2, t: 0.012, a: 0.001, d: 0.03, v: 0.22 * k }); if (w === 2) for (const f of [430, 860, 1290]) s.tone(a, { f, d: 0.22, v: 0.05 * k }); },
  catch: (s, a, p) => { s.puff(a, { f: 1200 * p, q: 1.4, a: 0.001, d: 0.028, v: 0.4 }); s.tone(a, { type: 'triangle', f: 320 * p, f1: 240, a: 0.001, d: 0.03, v: 0.18 }); },
  flip: (s, a) => { s.puff(a, { f: 1500, f1: 2600, q: 0.8, a: 0.015, d: 0.09, v: 0.16 }); },
  push: (s, a, p) => { s.puff(a, { f: 820 * p, f1: 420, q: 0.7, a: 0.03, d: 0.14, v: 0.24 }); s.tone(a, { f: 120, f1: 85, d: 0.05, v: 0.12 }); },
  // locking onto a rail or ledge
  lock: (s, a, p, o) => { const k = 0.5 + 0.5 * (o.k ?? 0.6); if (o.kind === 'metal') { s.puff(a, { f: 850, q: 0.9, a: 0.004, d: 0.07, v: 0.5 * k }); s.tone(a, { type: 'triangle', f: 210 * p, f1: 150, a: 0.004, d: 0.09, v: 0.34 * k }); for (const [f, v] of [[294, 0.14], [441, 0.09], [882, 0.025]]) s.tone(a, { f: f * p, a: 0.006, d: 0.3, v: v * k }); } else { s.puff(a, { f: 800, q: 0.9, a: 0.004, d: 0.08, v: 0.75 * k }); s.tone(a, { type: 'triangle', f: 220 * p, f1: 140, a: 0.004, d: 0.07, v: 0.5 * k }); } },
  off: (s, a) => { s.puff(a, { f: 1100, q: 1, a: 0.003, d: 0.045, v: 0.3 }); },
  // a boost: a deep push and a rush of air
  boost: (s, a) => { s.puff(a, { f: 340, f1: 2300, q: 0.6, a: 0.05, h: 0.04, d: 0.45, v: 0.5 }); s.tone(a, { f: 72, f1: 168, a: 0.025, d: 0.36, v: 0.55 }); s.puff(a, { type: 'lowpass', f: 420, a: 0.01, d: 0.2, v: 0.5, brown: 1 }); },
  // a boost is full again, and a boost you got for a great line
  charge: (s, a, p, o) => { const m = o.n > 1 ? 81 : 76; s.note('vib', m, { v: 0.2, bus: a }); s.note('vib', m + 7, { t: 0.07, v: 0.16, bus: a }); },
  boostback: (s, a) => { s.puff(a, { f: 500, f1: 3200, q: 0.8, a: 0.3, d: 0.16, v: 0.16 }); [72, 79, 84, 91].forEach((m, i) => s.note('vib', m, { t: 0.34 + i * 0.05, v: 0.22, bus: a })); },
  revert: (s, a) => { s.puff(a, { f: 1150, f1: 1700, q: 0.8, a: 0.04, d: 0.22, v: 0.5 }); },
  scrape: (s, a) => { s.puff(a, { f: 1500, f1: 900, q: 0.9, a: 0.01, d: 0.24, v: 0.6 }); s.tone(a, { type: 'triangle', f: 190, f1: 120, d: 0.1, v: 0.3 }); },
  bump: (s, a, p, o) => { const k = clamp((o.k ?? 0.5) * 1.1, 0.15, 1); s.puff(a, { f: 650, q: 0.9, a: 0.001, d: 0.07, v: 0.7 * k }); s.tone(a, { f: 150, f1: 90, d: 0.09, v: 0.5 * k }); },
  slam: (s, a, p, o) => { const k = clamp(0.4 + (o.k ?? 0.5) * 0.7); s.tone(a, { f: 115, f1: 46, a: 0.002, d: 0.24, v: 0.95 * k }); s.puff(a, { type: 'lowpass', f: 480, d: 0.18, v: 0.9 * k, brown: 1 }); s.puff(a, { f: 1100, q: 0.7, a: 0.002, d: 0.1, v: 0.4 * k }); },
  clatter: (s, a) => { let t = 0.05; for (let i = 0; i < 6; i++) { const v = 0.6 * Math.pow(0.75, i); s.puff(a, { f: 900 + Math.random() * 1100, q: 1.6, t, a: 0.001, d: 0.04, v }); s.tone(a, { type: 'triangle', f: 210 + Math.random() * 190, t, a: 0.001, d: 0.05, v: v * 0.6 }); t += 0.07 + Math.random() * 0.12; } },
  oof: (s, a, p) => { const c = s.ctx, t = c.currentTime, o = c.createOscillator(), w = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(215 * p, t); o.frequency.exponentialRampToValueAtTime(120 * p, t + 0.2); w.type = 'bandpass'; w.Q.value = 2.4; w.frequency.setValueAtTime(700, t); w.frequency.linearRampToValueAtTime(380, t + 0.2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(w); w.connect(g); g.connect(a); o.start(t); o.stop(t + 0.28); s.puff(a, { f: 900, q: 0.7, a: 0.01, d: 0.14, v: 0.16 }); },
  step: (s, a, p, o) => { const f = [900, 420, 1800, 800, 620, 1700, 900, 900, 850][o.feel] || 850; s.puff(a, { f, q: o.feel === 1 ? 2.4 : 0.9, a: 0.004, d: 0.055, v: 0.2 }); if (o.feel === 1 || o.feel === 2) s.tone(a, { f: o.feel === 1 ? 140 : 420, d: 0.05, v: 0.1 }); },
  cloth: (s, a) => { s.puff(a, { f: 1900, f1: 1100, q: 0.6, a: 0.03, d: 0.13, v: 0.16 }); },
  splash: (s, a) => { s.puff(a, { f: 600, f1: 1900, a: 0.01, d: 0.5, v: 0.9 }); s.puff(a, { type: 'lowpass', f: 420, a: 0.01, d: 0.4, v: 0.7, brown: 1 }); for (let i = 0; i < 6; i++) s.tone(a, { f: 380 + Math.random() * 500, f1: 900 + Math.random() * 600, t: 0.15 + i * 0.07, d: 0.05, v: 0.05 }); },
  // basketball: the ball on the ground, the net, the ring, the board, shoes, a hand on the ball
  bounce: (s, a, p, o) => { const k = 0.25 + 0.75 * (o.k ?? 0.5); s.tone(a, { f: 168 * p, f1: 82 * p, a: 0.003, d: 0.1, v: 0.75 * k }); s.tone(a, { type: 'triangle', f: 330 * p, f1: 240, a: 0.003, d: 0.045, v: 0.16 * k }); s.puff(a, { f: 640, q: 0.9, a: 0.003, d: 0.045, v: 0.34 * k }); },
  // nothing but net: the ball rips through (a crisp rush that falls), the cords snap up behind it, and a soft low 'fwump' under it
  swish: (s, a) => { s.puff(a, { type: 'highpass', f: 2600, f1: 1300, q: 0.4, a: 0.012, h: 0.012, d: 0.1, v: 0.34 }); s.puff(a, { f: 1900, f1: 1050, q: 0.6, a: 0.014, h: 0.02, d: 0.13, v: 0.5 }); s.puff(a, { f: 1300, f1: 3400, q: 0.7, t: 0.085, a: 0.028, d: 0.09, v: 0.42 }); s.puff(a, { type: 'highpass', f: 3000, q: 0.5, t: 0.118, a: 0.003, d: 0.035, v: 0.3 }); s.tone(a, { f: 205, f1: 96, a: 0.01, d: 0.13, v: 0.26 }); s.puff(a, { f: 760, q: 0.7, t: 0.13, a: 0.04, d: 0.26, v: 0.16 }); },
  net: (s, a) => { s.puff(a, { f: 1300, f1: 2300, q: 0.6, a: 0.02, d: 0.13, v: 0.34 }); s.puff(a, { f: 850, q: 0.8, t: 0.06, a: 0.03, d: 0.2, v: 0.2 }); },
  // shooting: the ball slaps into both hands, then the fingers roll off it and air rushes past
  gather: (s, a, p) => { s.puff(a, { f: 950 * p, q: 1, a: 0.003, d: 0.04, v: 0.42 }); s.tone(a, { type: 'triangle', f: 210 * p, f1: 150, a: 0.003, d: 0.05, v: 0.26 }); s.puff(a, { f: 1050, q: 1.6, t: 0.05, a: 0.01, d: 0.06, v: 0.12 }); },
  release: (s, a, p) => { s.puff(a, { f: 700 * p, f1: 2100, q: 0.7, a: 0.03, d: 0.16, v: 0.24 }); s.puff(a, { f: 1500, q: 1.3, a: 0.003, d: 0.03, v: 0.2 }); s.tone(a, { type: 'triangle', f: 260, f1: 380, a: 0.006, d: 0.05, v: 0.08 }); },
  // the perfect moment: two bright notes that climb with every perfect shot in a row. n = how many
  perfect: (s, a, p, o) => { const m = LADDER[Math.min(6, Math.max(0, (o.n || 1) - 1))]; s.note('vib', m + 7, { v: 0.3, bus: a }); s.note('vib', m + 12, { t: 0.055, v: 0.34, bus: a }); s.puff(a, { f: 1500, f1: 3600, q: 0.7, a: 0.05, d: 0.2, v: 0.12 }); },
  // and when it drops: a chord, a warm deep hit and a bit of glitter
  perfectin: (s, a, p, o) => { const n = clamp(o.n || 1, 1, 6), r = [60, 62, 64, 65, 67, 69][n - 1]; s.tone(a, { f: 118, f1: 46, a: 0.004, d: 0.36, v: 0.5 }); s.puff(a, { type: 'lowpass', f: 520, a: 0.004, d: 0.16, v: 0.4, brown: 1 }); [0, 7, 12, 16].forEach((m, i) => s.note('keys', r + m, { t: 0.02 + i * 0.012, v: 0.3, bus: a })); [19, 24, 28, 31].slice(0, 2 + Math.min(2, n)).forEach((m, i) => s.note('vib', r + m, { t: 0.07 + i * 0.055, v: 0.24, bus: a })); if (n > 2) S.cheer0(s, a, 0.5 + n * 0.08); },
  cheer0: (s, a, k) => { for (let i = 0; i < 7; i++) s.puff(a, { f: 620 + Math.random() * 700, q: 2.4, t: 0.05 + Math.random() * 0.12, a: 0.1, h: 0.18, d: 0.6 + Math.random() * 0.3, v: 0.12 * k }); },
  // dunking: feet leave the floor, the arm swings back, the ring gets it, and you land
  leap: (s, a) => { s.puff(a, { f: 1000, q: 1.5, a: 0.006, d: 0.07, v: 0.2 }); s.tone(a, { f: 130, f1: 74, a: 0.004, d: 0.12, v: 0.5 }); s.puff(a, { f: 500, f1: 1500, q: 0.6, t: 0.03, a: 0.12, d: 0.26, v: 0.2 }); },
  windup: (s, a) => { s.puff(a, { f: 380, f1: 1900, q: 0.8, a: 0.17, d: 0.1, v: 0.42 }); s.tone(a, { f: 62, f1: 105, a: 0.16, d: 0.08, v: 0.22 }); },
  thud: (s, a) => { s.tone(a, { f: 105, f1: 44, a: 0.003, d: 0.24, v: 0.8 }); s.puff(a, { type: 'lowpass', f: 460, a: 0.003, d: 0.16, v: 0.7, brown: 1 }); for (const t of [0, 0.035]) s.puff(a, { f: 900, q: 0.9, t, a: 0.003, d: 0.05, v: 0.34 }); s.puff(a, { f: 1080, q: 1.6, t: 0.05, a: 0.01, d: 0.07, v: 0.12 }); },
  creak: (s, a) => { for (const [f, t] of [[176, 0], [214, 0.06], [190, 0.13]]) s.tone(a, { type: 'triangle', f, f1: f * 1.12, t, a: 0.02, d: 0.07, v: 0.16 }); },
  fence: (s, a, p, o) => { const k = 0.3 + 0.7 * (o.k ?? 0.4); for (let i = 0; i < 7; i++) { const t = i * 0.028 + Math.random() * 0.012, v = Math.pow(0.72, i); s.puff(a, { f: 1500 + Math.random() * 900, q: 2.4, t, a: 0.003, d: 0.05, v: 0.42 * k * v }); s.tone(a, { type: 'triangle', f: 480 + Math.random() * 340, t, a: 0.003, d: 0.05, v: 0.1 * k * v }); } s.puff(a, { f: 420, q: 0.8, a: 0.004, d: 0.1, v: 0.4 * k }); },
  ring: (s, a, p, o) => { const k = 0.25 + 0.75 * (o.k ?? 0.4); for (const [f, v, d] of [[212, 0.34, 0.24], [430, 0.15, 0.2], [655, 0.06, 0.14]]) s.tone(a, { f: f * p, a: 0.004, d, v: v * k }); s.puff(a, { f: 700, q: 0.9, a: 0.003, d: 0.05, v: 0.4 * k }); },
  glass: (s, a, p, o) => { const k = 0.3 + 0.7 * (o.k ?? 0.4); s.tone(a, { type: 'triangle', f: 150 * p, f1: 105, a: 0.003, d: 0.13, v: 0.5 * k }); s.puff(a, { f: 520, q: 0.8, a: 0.003, d: 0.08, v: 0.5 * k }); s.tone(a, { f: 390, a: 0.004, d: 0.1, v: 0.08 * k }); },
  squeak: (s, a, p) => { const f = 980 + Math.random() * 180; s.tone(a, { type: 'triangle', f: f * p, f1: f * 1.18, a: 0.015, d: 0.06, v: 0.06 }); s.puff(a, { f: 1000, q: 1.4, a: 0.01, d: 0.07, v: 0.16 }); },
  swat: (s, a) => { s.puff(a, { f: 780, q: 0.8, a: 0.003, d: 0.06, v: 0.8 }); s.tone(a, { type: 'triangle', f: 240, f1: 130, a: 0.003, d: 0.07, v: 0.45 }); },
  // the slam: a boom you feel, the ring clangs and keeps rattling, the board shakes, the net rips, and people go 'ooh'
  dunk: (s, a) => {
    s.tone(a, { f: 132, f1: 34, a: 0.003, d: 0.55, v: 1 }); s.tone(a, { type: 'triangle', f: 210, f1: 62, a: 0.003, d: 0.16, v: 0.55 }); s.puff(a, { type: 'lowpass', f: 720, a: 0.003, d: 0.26, v: 0.95, brown: 1 }); s.puff(a, { f: 1150, q: 0.6, a: 0.003, d: 0.07, v: 0.7 });
    for (const [f, v, d] of [[186, 0.4, 0.5], [402, 0.2, 0.42], [617, 0.1, 0.3], [935, 0.045, 0.2]]) s.tone(a, { f, a: 0.004, d, v }); for (let i = 0; i < 6; i++) { const t = 0.09 + i * 0.062, v = 0.2 * Math.pow(0.7, i); s.tone(a, { type: 'triangle', f: 236 + (i % 2) * 26, t, a: 0.003, d: 0.05, v }); s.puff(a, { f: 760, q: 1.2, t, a: 0.003, d: 0.03, v: v * 1.2 }); }
    S.glass(s, a, 0.72, { k: 1 }); S.swish(s, a); S.cheer0(s, a, 1);
  },
  // little rewards
  trick: (s, a, p, o) => { s.note('vib', LADDER[Math.min(LADDER.length - 1, o.n || 0)], { v: 0.1, bus: a }); },
  bank: (s, a, p, o) => { const n = Math.min(4, o.n || 1); [72, 76, 79, 83, 86].slice(0, 1 + n).forEach((m, i) => s.note('keys', m, { t: i * 0.055, v: 0.28, bus: a })); },
  // your line got better: air rushes up, notes climb higher every time, and the best ones hit deep. n = 1 to 6
  rank: (s, a, p, o) => {
    const n = clamp(o.n || 1, 1, 6), from = [67, 69, 71, 72, 74, 76][n - 1]; [0, 5, 7, 12, 17, 19, 24].slice(0, n + 1).forEach((m, i) => { s.note('keys', from + m, { t: 0.04 + i * 0.05, v: 0.24 + n * 0.025, bus: a }); if (n > 2) s.note('vib', from + m + 12, { t: 0.05 + i * 0.05, v: 0.06 + n * 0.012, bus: a }); });
    s.puff(a, { f: 420, f1: 1700 + n * 420, q: 0.7, a: 0.07 + n * 0.012, d: 0.16, v: 0.05 + n * 0.035 }); if (n > 3) { s.tone(a, { f: 150, f1: 44, t: 0.02, a: 0.003, d: 0.42, v: 0.28 + n * 0.05 }); s.puff(a, { type: 'lowpass', f: 700, t: 0.02, a: 0.003, d: 0.25, v: 0.25, brown: 1 }); } if (n === 6) for (const m of [64, 71, 76, 83]) s.note('keys', m, { t: 0.42, v: 0.3, bus: a });
  },
  big: (s, a) => { [67, 72, 76, 79, 84].forEach((m, i) => { s.note('keys', m, { t: i * 0.07, v: 0.34, bus: a }); s.note('vib', m, { t: i * 0.07, v: 0.16, bus: a }); }); },
  lost: (s, a) => { [64, 60].forEach((m, i) => s.note('keys', m - 12, { t: i * 0.09, v: 0.2, bus: a })); },
  gap: (s, a) => { [79, 86].forEach((m, i) => s.note('vib', m, { t: i * 0.08, v: 0.26, bus: a })); },
  coin: (s, a) => { s.note('vib', 84, { v: 0.2, bus: a }); s.note('vib', 91, { t: 0.07, v: 0.24, bus: a }); },
  goal: (s, a) => { [60, 64, 67, 72, 76].forEach((m, i) => s.note('gtr', m, { t: i * 0.08, v: 0.5, bus: a })); s.note('vib', 88, { t: 0.42, v: 0.22, bus: a }); },
  unlock: (s, a) => { [65, 69, 72, 76, 81, 84].forEach((m, i) => { s.note('keys', m, { t: i * 0.075, v: 0.34, bus: a }); s.note('vib', m + 12, { t: i * 0.075 + 0.03, v: 0.13, bus: a }); }); },
  gold: (s, a) => { [83, 88, 91, 95].forEach((m, i) => s.note('vib', m, { t: i * 0.07, v: 0.3, bus: a })); },
  zone: (s, a) => { [67, 74].forEach((m, i) => s.note('keys', m, { t: i * 0.12, v: 0.2, bus: a })); },
  tick: (s, a, p) => { s.note('keys', 67, { v: 0.4, bus: a, len: 0.12 }); s.tone(a, { f: 660 * p, d: 0.08, v: 0.12 }); },
  start: (s, a) => { [79, 84].forEach((m) => s.note('keys', m, { v: 0.4, bus: a })); s.tone(a, { f: 990, d: 0.28, v: 0.13 }); },
  gate: (s, a, p, o) => { const m = LADDER[Math.min(LADDER.length - 1, o.n || 0)]; s.note('vib', m + 12, { v: 0.26, bus: a }); s.note('keys', m, { v: 0.25, bus: a }); },
  letter: (s, a) => { [62, 58, 55].forEach((m, i) => s.note('keys', m, { t: i * 0.1, v: 0.32, bus: a })); },
  join: (s, a) => { [67, 74].forEach((m, i) => s.note('gtr', m, { t: i * 0.09, v: 0.5, bus: a })); },
  leave: (s, a) => { [70, 63].forEach((m, i) => s.note('gtr', m, { t: i * 0.11, v: 0.4, bus: a })); },
  win: (s, a) => { [60, 64, 67, 72, 67, 72, 76, 84].forEach((m, i) => { s.note('gtr', m, { t: i * 0.12, v: 0.5, bus: a }); s.note('vib', m, { t: i * 0.12, v: 0.2, bus: a }); }); },
  shutter: (s, a) => { s.puff(a, { f: 1700, q: 1.6, d: 0.03, v: 0.34 }); s.puff(a, { f: 1300, q: 1.6, t: 0.07, d: 0.035, v: 0.3 }); },
  rewind: (s, a) => { s.tone(a, { type: 'triangle', f: 700, f1: 160, a: 0.03, d: 0.28, v: 0.08 }); s.puff(a, { f: 3000, f1: 700, a: 0.02, d: 0.3, v: 0.2 }); },
  cheer: (s, a) => { for (let i = 0; i < 9; i++) s.puff(a, { f: 800 + Math.random() * 900, q: 2.6, t: Math.random() * 0.25, a: 0.12, h: 0.3, d: 0.7 + Math.random() * 0.4, v: 0.13 }); for (let i = 0; i < 26; i++) s.puff(a, { f: 1500 + Math.random() * 900, q: 1.5, t: Math.random() * 1.2, a: 0.001, d: 0.02, v: 0.14 }); },
  // the world
  gull: (s, a, p) => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { s.tone(a, { f: 900 * p, f1: 1300 * p, t: i * 0.34, a: 0.05, d: 0.1, v: 0.07, curve: 0.09 }); s.tone(a, { f: 1280 * p, f1: 760 * p, t: i * 0.34 + 0.1, a: 0.03, d: 0.2, v: 0.07 }); } },
  bird: (s, a, p) => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) s.tone(a, { f: 1500 * p, f1: (i % 2 ? 1950 : 2200) * p, t: i * 0.13, a: 0.015, d: 0.08, v: 0.035 }); },
  car: (s, a, p) => { s.puff(a, { type: 'lowpass', f: 160 * p, f1: 420 * p, a: 1.2, h: 0.2, d: 1.8, v: 0.22, brown: 1 }); },
  horn: (s, a, p) => { for (const f of [392, 494]) for (const t of [0, 0.22]) s.tone(a, { type: 'triangle', f: f * p * 0.75, t, a: 0.03, d: 0.14, v: 0.035 }); },
};
for (const k of ['gull', 'horn', 'cheer', 'lock', 'gold', 'goal']) S[k].o = { echo: 1 };
