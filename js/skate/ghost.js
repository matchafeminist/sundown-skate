// Packs a skater into a short list of numbers for friends, and turns it back into something the
// drawing code can use. A Ghost has the same fields as a real Skater.
import { V, lerp, angDiff, clamp } from '../util.js';
import { FLIPS, GRABS, GRINDS, LIPS } from './tricks.js';
import { Doll } from './doll.js';

const MODES = ['ride', 'air', 'grind', 'stall', 'wall', 'bail', 'foot'], F = Object.keys(FLIPS), G = Object.keys(GRABS), D = Object.keys(GRINDS), L = Object.keys(LIPS), M = ['manual', 'nosemanual'], P = ['', 'boneless', 'fastplant', 'nocomply', 'hippy', 'beanplant'], E = ['', 'wave', 'cheer', 'clap', 'dance', 'sit'];
const r2 = (v) => Math.round((v || 0) * 100) / 100, r3 = (v) => Math.round((v || 0) * 1000) / 1000, ok = (v) => (Number.isFinite(v) ? v : 0);

export function pack(s) {
  const f = s.foot, a = s.air, g = s.grind, bits = (s.goofy ? 1 : 0) | (s.popNose ? 2 : 0) | (a && a.popped ? 4 : 0) | (a && a.vert ? 8 : 0) | (s.sw ? 16 : 0) | (f && f.on ? 32 : 0) | (f && f.climb ? 64 : 0) | (f && f.ladder ? 128 : 0) | (g && g.rail && g.rail.kind !== 'ledge' ? 256 : 0) | (s.stall && s.stall.back < 0 ? 512 : 0);
  return [MODES.indexOf(s.mode), bits, r3(s.p[0]), r3(s.p[1]), r3(s.p[2]), r2(s.v[0]), r2(f && !f.on ? f.vy : s.v[1]), r2(s.v[2]), r2(s.u[0]), r2(s.u[1]), r2(s.u[2]), r2(s.f[0]), r2(s.f[1]), r2(s.f[2]),
    r2(s.crouch), r2(s.charge), r2(s.push), r2(s.lean), r2(s.slide), r2(s.wob), r2(s.gYaw), r2(s.gPitch), r2(s.gRoll), s.flip ? F.indexOf(s.flip.id) + 1 : 0, s.flip ? r2(s.flip.s) : 0, s.grab ? G.indexOf(s.grab.id) + 1 : 0, s.grab ? r2(s.grab.w) : 0,
    g ? D.indexOf(g.id) + 1 : 0, g ? g.back : 1, r2(g ? g.bal : s.man ? s.man.bal : s.stall ? s.stall.bal : 0), s.man ? M.indexOf(s.man.id) + 1 : 0, s.stall ? L.indexOf(s.stall.id) + 1 : 0, s.stall ? r2(s.stall.n[0]) : 0, s.stall ? r2(s.stall.n[2]) : 0, s.stall ? r2(s.stall.t) : 0,
    r2(Math.min(9, s.pop)), a ? r2(a.t) : 0, a ? r2(a.y0) : 0, a ? r2(a.sv) : 0, a && a.plant ? Math.max(0, P.indexOf(a.plant)) : 0, r2(s.i ? s.i.x : 0), f ? r2(f.yaw) : 0, f ? r2(f.ph % 628.318) : 0, f ? r2(f.spd) : 0, f ? r3(f.vis) : 0, f ? (f.roll >= 0 ? 2 + r2(f.roll) : r2(f.dip)) : 0, f && f.climb ? r2(clamp(f.climb.t / f.climb.T)) : 0, f ? r2(f.lp) : 0, s.emote ? E.indexOf(s.emote.id) : 0, s.emote ? r2(s.emote.t) : 0, r2(Math.min(9, s.land.t)), s.land.q === 'clean' ? 1 : 0, s.feel || 0, s.heat || 0, ...(f && f.climb ? [f.climb.kind, r2(f.climb.H), r2(f.climb.D), r2(f.climb.ed), r2(f.climb.th), r2(f.climb.y1)] : [0, 0, 0, 0, 0, 0])];
}
const LERP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 29, 38, 40, 43, 44, 45, 47], SAME = [[16, 1], [24, 23], [26, 25], [34, 31], [35, 0], [36, 0], [46, 1], [49, 48], [50, 0]];
export function mix(a, b, k) {
  const o = b.slice(); if (a[0] === 5 || b[0] === 5) return k < 0.5 ? a : b; if (Math.hypot(a[2] - b[2], a[3] - b[3], a[4] - b[4]) > 7) return k < 0.5 ? a : b;
  for (const i of LERP) o[i] = lerp(a[i], b[i], k); for (const [i, j] of SAME) if (a[j] === b[j] && b[i] >= a[i]) o[i] = lerp(a[i], b[i], k); o[41] = a[41] + angDiff(a[41], b[41]) * k; if (b[42] >= a[42]) o[42] = lerp(a[42], b[42], k); if (a[16] >= 0 && b[16] < 0) o[16] = k < 0.5 ? a[16] : -1; return o;
}
export class Ghost {
  constructor() { this.goofy = false; this.mode = 'ride'; this.p = [0, -99, 0]; this.v = [0, 0, 0]; this.u = [0, 1, 0]; this.f = [0, 0, 1]; this.land = { t: 9, q: '' }; this.pop = 9; this.push = -1; this.doll = null; this.heat = 0; this.boostT = 0; this.flip = this.grab = this.grind = this.man = this.stall = this.air = this.foot = this.emote = this.wall = null; this.crouch = this.charge = this.lean = this.slide = this.wob = this.gYaw = this.gPitch = this.gRoll = 0; this.i = { x: 0, grab: true }; this.pivot = null; this.feel = 0; this.sw = false; this.live = null; }
  read(a) {
    for (let i = 0; i < 60; i++) a[i] = ok(a[i]); this.heat = Math.min(6, Math.max(0, a[53] | 0)); const was = this.mode, b = a[1]; if (was !== 'bail') this.was = { p: this.p, v: this.v, u: this.u, f: this.f, goofy: this.goofy }; this.mode = MODES[a[0]] || 'ride'; this.goofy = !!(b & 1); this.popNose = !!(b & 2); this.sw = !!(b & 16); if (this.mode !== 'bail' || !this.doll) this.p = [a[2], a[3], a[4]]; else this.goal = [a[2], a[3], a[4]]; this.v = [a[5], a[6], a[7]]; this.u = V.norm([a[8], a[9], a[10]]); if (this.u[1] === 0 && !this.u[0] && !this.u[2]) this.u = [0, 1, 0]; this.f = V.norm(V.flat([a[11], a[12], a[13]], this.u)); if (V.len(this.f) < 0.5) this.f = V.norm(V.flat([0.01, 0, 1], this.u));
    this.crouch = a[14]; this.charge = a[15]; this.push = a[16]; this.lean = a[17]; this.slide = a[18]; this.wob = a[19]; this.gYaw = a[20]; this.gPitch = a[21]; this.gRoll = a[22]; this.flip = a[23] ? { id: F[a[23] - 1] || F[0], s: a[24] } : null; this.grab = a[25] ? { id: G[a[25] - 1] || G[0], w: a[26] } : null;
    this.grind = this.mode === 'grind' ? { id: D[a[27] - 1] || D[0], back: a[28] < 0 ? -1 : 1, bal: a[29], metal: !!(b & 256) } : null; this.man = a[30] ? { id: M[a[30] - 1] || M[0], bal: a[29] } : null; this.stall = this.mode === 'stall' ? { id: L[a[31] - 1] || L[0], n: V.norm([a[32], 0, a[33]]), t: a[34], bal: a[29], back: b & 512 ? -1 : 1 } : null; if (this.stall && V.len(this.stall.n) < 0.5) this.stall.n = [0, 0, 1];
    this.pop = a[35]; this.air = this.mode === 'air' ? { t: a[36], y0: a[37], sv: a[38], plant: P[a[39]] || null, popped: !!(b & 4), vert: b & 8 ? [0, 0, 1] : null, lipN: null } : null; this.i.x = a[40]; this.foot = this.mode === 'foot' ? { yaw: a[41], ph: a[42], spd: a[43], vis: a[44], dip: a[45] < 2 ? Math.min(1, a[45]) : 0, roll: a[45] >= 2 ? Math.min(1, a[45] - 2) : -1, vy: a[6], on: !!(b & 32), climb: b & 64 ? { t: a[46], T: 1, kind: clamp(a[54] | 0, 0, 3), H: clamp(a[55], 0.1, 2.5), D: clamp(a[56], 0.1, 4), ed: clamp(a[57], 0, 3), th: clamp(a[58], 0, 2), y1: clamp(a[59], -1, 1) } : null, ladder: b & 128 ? {} : null, lp: a[47] } : null; this.emote = a[48] ? { id: E[a[48]] || 'wave', t: a[49] } : null; this.land = { t: a[50], q: a[51] ? 'clean' : 'sketchy' }; this.feel = a[52]; if (this.mode !== 'bail') { this.doll = null; this.goal = null; } return was;
  }
  // A friend fell: let the same kind of fall happen here, starting from the moment just before it
  fall(why) { const w = this.was && V.dist(this.was.p, this.p) < 3 ? this.was : this; this.doll = new Doll(w, w.v, why, null); this.mode = 'bail'; }
  tick(dt, solid) { this.boostT = Math.max(0, this.boostT - dt); if (this.mode === 'bail') { if (!this.doll) this.fall('balance'); this.doll.step(dt, solid); let c = this.doll.center();
    // and drift slowly to where they really are
    if (this.goal) { const d = V.sub(this.goal, c), l = V.len(d); if (l > 0.02 && l < 5) { const m = V.mul(d, 1 - Math.exp(-3 * dt)); for (const L of [this.doll.P, this.doll.O]) for (let i = 0; i < L.length; i++) L[i] = V.add(L[i], m); c = this.doll.center(); } } this.p = c; } }
}
export const MODE = MODES, EMOTES = E;
