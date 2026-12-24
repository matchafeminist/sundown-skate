// All the haircuts. Every one starts with a cap of hair that ends at a real hairline, and then gets its locks.
import { ball, ring, cyl } from './geo.js';
import { HEAD, SWING, C, F, headAt } from './parts.js';
import { TAU, PI, rng, clamp, lerp } from '../util.js';

const mix = (T, x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, p] = T[i], [b, q] = T[i + 1]; let k = clamp((x - a) / (b - a)); k = k * k * (3 - 2 * k); return p + (q - p) * k; };
// How low the hair grows, from the forehead around the ear to the neck
const LINE = [[0, 0.5], [0.4, 0.5], [0.68, 0.43], [0.9, 0.27], [1.1, 0.04], [1.22, -0.1], [1.33, -0.02], [1.43, 0.15], [1.6, 0.21], [1.78, 0.14], [1.95, -0.14], [2.12, -0.4], [2.5, -0.54], [PI, -0.57]];
const line = (a) => mix(LINE, Math.abs(a));
const near = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
const CROWN = [0, 0.93, -0.36];
const dirOf = (a, y) => { const h = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.sin(a) * h, y, Math.cos(a) * h]; };
const slerp = (p, q, k) => { const d = clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1), w = Math.acos(d), s = Math.sin(w) || 1, a = Math.sin((1 - k) * w) / s, b = Math.sin(k * w) / s; return [p[0] * a + q[0] * b, p[1] * a + q[1] * b, p[2] * a + q[2] * b]; };
const toA = (d) => [Math.atan2(d[0], d[2]), clamp(d[1], -1, 1)];

// The cap: thick(a, y, k) = how high the hair stands. k = 0 at the crown, 1 at the edge. comb = lines from the comb
const cap = (b, thick, { low = line, comb = 0, n = 30, swirl = 0, crown = CROWN, edge = 0.82, seg = 64, flag = F.hair, shine = 0 } = {}) => b.grid(HEAD, seg, 22, (u, v) => {
  const a = near(u * TAU), k = 1 - (1 - v) ** 1.15, [q, y] = toA(slerp(crown, dirOf(a, low(a)), k)), e = k > edge ? Math.sqrt(Math.max(0, 1 - ((k - edge) / (1 - edge)) ** 2)) : 1, g = comb ? comb * Math.min(1, k * 2.4) * (Math.sin(u * TAU * n + swirl * k) + 0.5 * Math.sin(u * TAU * (n * 1.7 | 0) - swirl * k * 1.4 + 1)) : 0;
  return headAt(q, y, (thick(q, y, k) + g) * e - 0.005 * (1 - e));
}, { pal: C.hair, flag, shine, wrap: true, out: [0, 0, 0] });
// One lock: P = [around, height, above the skin] a few times. w = how wide
const lock = (b, P, w, o = {}) => b.rope(o.bone ?? HEAD, P.map((q) => (q.length > 3 ? q.slice(0, 3) : headAt(...q))), (s) => w * (o.r ? o.r(s) : (0.55 + 0.9 * Math.min(1, s * 2.6)) * (s > 0.45 ? Math.sqrt(Math.max(0, 1 - ((s - 0.45) / 0.56) ** 1.7)) : 1) * 0.72), C.hair, { flag: F.hair, seg: o.seg || 10, n: o.n || 9, flat: o.flat ?? 0.62 });
// The same, but with places in space instead of on the head
const strand = (b, P, w, o = {}) => lock(b, P.map((p) => [...p, 1]), w, o);
const tie = (b, at, r, o = {}) => b.put(ring(r, r * 0.34, 16), o.bone ?? HEAD, C.hat2, { at, r: o.r || [PI / 2, 0, 0] });
const topSide = (top, side) => (a, y) => lerp(side, top, clamp((y - 0.25) / 0.45) ** 1.3);

// Hanging ropes of hair: they lie on the head first, and hang down from its widest part
const hang = (b, a, y0, len, r, o = {}) => {
  const P = [], out = o.out ?? 0.014, sw = o.sweep || 0; for (let i = 0; i <= 3; i++) { const k = i / 3, y = lerp(y0, 0.02, k), q = a + sw * k * k; P.push(headAt(q, y, out + (i ? 0.004 * i : -0.006))); }
  const e = P[3], q = a + sw, n = 3, fl = o.flare ?? 0.012; for (let i = 1; i <= n; i++) { const k = i / n; P.push([e[0] + Math.sin(q) * fl * k - Math.sin(q) * 0.012 * k * k, e[1] - len * k, e[2] + Math.cos(q) * fl * k]); }
  return b.rope(SWING, P, o.r || ((s) => r * (s > 0.97 ? 0.7 : 1) * (1 + (o.knot ?? 0.07) * Math.sin(s * 34 + a * 5))), C.hair, { flag: F.hair, seg: o.seg || 10, n: o.n || 15, flat: o.flat ?? 1 });
};
// Many little balls close together: curls
const curls = (b, n, r, up, { low = line, seed = 4, from = 1, face = 0.04 } = {}) => { const R = rng(seed); for (let i = 0; i < n; i++) { const y = from - (i / n) * (from + 0.62), a = near(i * 2.39996), l = low(a) + (Math.abs(a) < 1 ? face : 0.02); if (y < l) continue; const s = r * (0.85 + R() * 0.35); b.put(ball(1, 8, 6), HEAD, C.hair, { at: headAt(a + (R() - 0.5) * 0.12, y, up + (R() - 0.5) * r * 0.4), s: [s, s * 0.92, s], flag: F.hair }); } };

export const HAIR = {
  none: () => {},
  buzz: (b) => { cap(b, () => 0.007, { edge: 0.95, flag: F.fuzz }); },
  // Short on the sides, thick on top
  fade: (b) => { cap(b, () => 0.005, { edge: 0.96, flag: F.fuzz }); curls(b, 210, 0.028, 0.02, { low: (a) => 0.47 + 0.16 * Math.abs(Math.sin(a)) - 0.1 * (Math.abs(a) > 2.2), seed: 9, face: 0 }); },
  short: (b) => {
    cap(b, topSide(0.036, 0.011), { comb: 0.0018, n: 30, swirl: 2 }); const R = rng(5);
    // swept to one side in front, combed back on top
    for (const [a, y, e, w] of [[-0.8, 0.52, -0.52, 0.062], [-0.5, 0.45, -0.18, 0.072], [-0.16, 0.41, 0.17, 0.078], [0.2, 0.43, 0.5, 0.074], [0.52, 0.47, 0.8, 0.064]]) lock(b, [[a * 0.8 - 0.5, 0.95, 0.03], [a - 0.16, 0.82, 0.054], [a, 0.63, 0.056], [e, y, 0.026]], w, { flat: 0.5, n: 11 });
    for (let i = 0; i < 9; i++) { const a = near(1.05 + i * 0.52 + R() * 0.16); lock(b, [[a - 0.35, 0.985, 0.03], [a - 0.15, 0.87, 0.045], [a, 0.62, 0.034], [a + 0.1, 0.3 + R() * 0.12, 0.013]], 0.072, { flat: 0.4, n: 11 }); }
  },
  messy: (b) => {
    cap(b, topSide(0.04, 0.016), { comb: 0.0026, n: 22, swirl: 4 }); const R = rng(8);
    for (let ringN = 0; ringN < 3; ringN++) for (let i = 0; i < 13; i++) { const a = near((i / 13) * TAU + ringN * 0.25 + R() * 0.2), f = Math.abs(a) < 0.9, y = [0.86, 0.6, 0.28][ringN] + R() * 0.08, e = Math.max(y - (f ? 0.32 : 0.5) - R() * 0.1, f ? 0.36 : line(a) - 0.05); if (y < line(a) + 0.12) continue; lock(b, [[a - 0.2, Math.min(0.96, y + 0.12), 0.014], [a - 0.05, y, 0.046], [a + 0.12, (y + e) / 2, 0.05 + R() * 0.012], [a + 0.3 + R() * 0.15, e, 0.042 + R() * 0.03]], 0.05, { flat: 0.5 }); }
  },
  // Parted in the middle, falling to both sides of the face
  curtains: (b) => {
    cap(b, topSide(0.026, 0.012), { comb: 0.002, n: 30 }); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const k = i / 5; lock(b, [[s * 0.06, 0.97 - k * 0.28, 0.012], [s * (0.3 + k * 0.06), 0.86 - k * 0.12, 0.05], [s * (0.62 + k * 0.1), 0.56 - k * 0.04, 0.056], [s * (0.86 + k * 0.1), 0.24 - k * 0.02, 0.044], [s * (1.0 + k * 0.12), 0.0 + (1 - k) * 0.06, 0.024]], 0.05, { flat: 0.5, n: 12 }); } for (let i = 0; i < 6; i++) { const a = s * (1.3 + i * 0.34); lock(b, [[a * 0.8, 0.94, 0.016], [a * 0.95, 0.7, 0.036], [a, 0.36, 0.034], [a, Math.max(line(a), 0) - 0.02, 0.014]], 0.058, { flat: 0.42 }); } }
  },
  curly: (b) => { cap(b, topSide(0.03, 0.02)); curls(b, 230, 0.037, 0.03, { seed: 4 }); },
  afro: (b) => { cap(b, (a, y, k) => 0.098 + 0.045 * clamp((y - 0.1) / 0.8) - 0.045 * clamp((0.75 - y) / 0.35) * (Math.abs(a) < 0.95 ? 1 - Math.abs(a) / 0.95 : 0) + 0.0035 * Math.sin(a * 17 + y * 9) * Math.sin(y * 31 + a * 4) * Math.min(1, k * 4), { low: (a) => mix([[0, 0.5], [0.5, 0.48], [1.1, 0.26], [1.6, 0.14], [2.1, -0.24], [PI, -0.55]], Math.abs(a)), edge: 0.6, flag: F.fuzz, seg: 76 }); },
  long: (b) => {
    cap(b, topSide(0.024, 0.018), { comb: 0.002, n: 34 });
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = i / 8, a = s * (0.98 + k * 2.16), z = Math.cos(a), x = Math.sin(a); strand(b, [headAt(s * (0.1 + k * 3), 0.985, 0.012), headAt(a * (0.72 + 0.28 * k), 0.72, 0.034), headAt(a, 0.2, 0.036), [x * 0.226, -0.09, z * 0.21 - 0.012], [x * 0.215, -0.2, z * 0.19 - 0.02], [x * 0.19, -0.33 + 0.03 * Math.sin(i * 2), z * 0.17 - 0.03]], 0.062, { bone: SWING, flat: 0.62, n: 20, r: (q) => (0.5 + Math.min(0.5, q * 2)) * (q > 0.72 ? Math.sqrt(Math.max(0, 1 - ((q - 0.72) / 0.285) ** 2.4)) : 1) }); }
  },
  // Layers: short and wild on top, long in the neck
  wolf: (b) => {
    HAIR.messy(b); const R = rng(2); for (let i = 0; i < 13; i++) { const a = PI + (i / 12 - 0.5) * 3.7, x = Math.sin(a), z = Math.cos(a), l = 0.17 + R() * 0.07; strand(b, [headAt(a, 0.4, 0.016), headAt(a, 0.05, 0.03), [x * 0.21, -0.1, z * 0.2], [x * 0.2, -l, z * 0.18 - 0.02], [x * 0.212, -l - 0.055, z * 0.195 - 0.022]], 0.046, { bone: SWING, flat: 0.5, n: 14 }); }
  },
  pony: (b, hat) => {
    const y = hat ? -0.1 : 0.42, T = headAt(PI, y, 0.028); cap(b, () => 0.013, { comb: 0.0014, n: 34, edge: 0.94 }); tie(b, [T[0], T[1], T[2] - 0.004], 0.031, { r: [0.5, 0, 0] });
    for (let i = 0; i < 7; i++) { const w = (i / 7) * TAU, x = Math.cos(w) * 0.02, q = Math.sin(w) * 0.018; strand(b, [[x * 0.5, T[1] + q * 0.5, T[2] + 0.01], [x * 1.3, T[1] + 0.022 + q, T[2] - 0.05], [x * 2.1, T[1] - 0.06 + q, T[2] - 0.092], [x * 2, T[1] - 0.17, T[2] - 0.085 + q], [x * 0.9, T[1] - 0.29 - 0.02 * Math.cos(i * 3), T[2] - 0.05]], 0.034, { bone: SWING, flat: 0.8, n: 13 }); }
  },
  buns: (b, hat) => {
    cap(b, () => 0.013, { comb: 0.0024, n: 28, edge: 0.9 }); for (const s of [-1, 1]) { const q = hat ? headAt(s * 2.3, -0.32, 0.045) : headAt(s * 1.35, 0.8, 0.052), n = hat ? 5 : 6; b.put(ball(0.052, 14, 10), HEAD, C.hair, { at: q, flag: F.hair }); for (let i = 0; i < n; i++) { const w = (i / n) * TAU; b.rope(HEAD, [0, 1, 2, 3].map((k) => { const t = w + k * 0.75, r = 0.052 - k * 0.012; return [q[0] + Math.cos(t) * r, q[1] - 0.018 + k * 0.022, q[2] + Math.sin(t) * r]; }), (h) => 0.022 * (0.7 + 0.5 * Math.sin(h * PI)), C.hair, { flag: F.hair, n: 7, seg: 6, mid: q }); } }
  },
  // Two braids over the shoulders
  braids: (b) => {
    cap(b, () => 0.013, { comb: 0.0024, n: 30, edge: 0.9 }); for (const s of [-1, 1]) { const P = [headAt(s * 1.95, 0.02, 0.018), headAt(s * 1.72, -0.32, 0.028), [s * 0.186, -0.15, 0.03], [s * 0.15, -0.25, 0.105], [s * 0.128, -0.36, 0.125]], at = (q) => { const x = q * 4, i = Math.min(3, Math.floor(x)), t = x - i; return P[i].map((v, k) => v + (P[i + 1][k] - v) * t); }; for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1, p = at(i / 26), w = 0.034 - i * 0.0005; b.put(ball(1, 9, 7), SWING, C.hair, { at: [p[0] + e * 0.0095, p[1], p[2] + 0.002], s: [w * 0.72, w * 0.86, w * 0.78], r: [0, 0, e * 0.7], flag: F.hair }); } const q = at(1); tie(b, q, 0.015, { bone: SWING }); b.put(ball(1, 9, 7), SWING, C.hair, { at: [q[0], q[1] - 0.026, q[2] + 0.002], s: [0.021, 0.034, 0.021], flag: F.hair }); }
  },
  // Rows tight on the head, ending in short braids at the neck
  cornrows: (b) => { cap(b, () => 0.004, { edge: 0.97, flag: F.fuzz }); for (let i = 0; i < 9; i++) { const x = (i - 4) / 4, n = 11, P = []; for (let k = 0; k <= n; k++) { const w = lerp(0.56 + Math.abs(x) * 0.12, 3.72 - Math.abs(x) * 0.3, k / n), c = Math.cos(x * 1.12), d = [Math.sin(x * 1.12), c * Math.sin(w), c * Math.cos(w)]; P.push([...toA(d), 0.009]); } const Q = P.map((p) => headAt(...p)), z = Q[Q.length - 1]; Q.push([z[0], z[1] - 0.05, z[2] - 0.012], [z[0] * 0.95, z[1] - 0.1, z[2] - 0.006]); b.rope(SWING, Q, (s) => 0.0165 * (1 + 0.16 * Math.sin(s * 88)) * (s > 0.96 ? 0.6 : 1), C.hair, { flag: F.hair, n: 44, seg: 6 }); } },
  topknot: (b, hat) => {
    cap(b, topSide(0.014, 0.006), { comb: 0.002, n: 28, crown: [0, 0.98, -0.18], edge: 0.92 }); if (hat) return; const q = [0, 0.25, -0.045]; tie(b, [0, 0.208, -0.04], 0.036); b.put(ball(0.05, 14, 10), HEAD, C.hair, { at: q, flag: F.hair }); for (let i = 0; i < 6; i++) { const w = (i / 6) * TAU; b.rope(HEAD, [0, 1, 2, 3].map((k) => { const t = w + k * 0.8, r = 0.05 - k * 0.012; return [q[0] + Math.cos(t) * r, q[1] - 0.02 + k * 0.023, q[2] + Math.sin(t) * r]; }), (h) => 0.021 * (0.7 + 0.5 * Math.sin(h * PI)), C.hair, { flag: F.hair, n: 7, seg: 6, mid: q }); }
  },
  mohawk: (b, hat) => {
    cap(b, () => 0.005, { edge: 0.96, flag: F.fuzz }); if (hat) return; for (let i = 0; i < 13; i++) for (const s of [-1, 0, 1]) { const w = lerp(0.66, 3.62, i / 12), h = 0.1 + 0.035 * Math.sin((i / 12) * PI) - Math.abs(s) * 0.014, u = (r, back, x) => [x, Math.sin(w) * r, Math.cos(w) * r - back]; strand(b, [u(0.198, 0, s * 0.024), u(0.2 + h * 0.5, 0.004, s * 0.019), u(0.2 + h, 0.026, s * 0.007)], 0.036, { flat: 0.75, n: 6, r: (q) => (1 - q * 0.35) * (q > 0.7 ? Math.sqrt(Math.max(0, 1 - ((q - 0.7) / 0.31) ** 2)) : 1) }); }
  },
  bowl: (b) => { cap(b, (a, y, k) => 0.022 + 0.006 * k, { low: (a) => mix([[0, 0.3], [0.8, 0.27], [1.3, 0.05], [1.8, -0.06], [PI, -0.2]], Math.abs(a)), comb: 0.0035, n: 30, edge: 0.94, seg: 90 }); },
  bob: (b) => {
    cap(b, topSide(0.026, 0.024), { comb: 0.002, n: 34 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = i / 8, a = s * (0.92 + k * 2.15), z = Math.cos(a), x = Math.sin(a); strand(b, [headAt(a, 0.985, 0.014), headAt(a * (0.8 + 0.2 * k), 0.66, 0.036), headAt(a, 0.12, 0.04), [x * 0.232, -0.075, z * 0.215 - 0.008], [x * 0.215, -0.145, z * 0.196 - 0.008], [x * 0.178, -0.178, z * 0.166 - 0.008]], 0.062, { bone: SWING, flat: 0.5, n: 13, r: (q) => (0.5 + Math.min(0.5, q * 2)) * (q > 0.8 ? 0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - ((q - 0.8) / 0.21) ** 2)) : 1) }); }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.27; lock(b, [[a * 0.6, 0.93, 0.02], [a * 0.9, 0.76, 0.036], [a, 0.54, 0.034], [a * 1.04, 0.36, 0.02]], 0.05, { flat: 0.5 }); }
  },
  dreads: (b, hat) => {
    cap(b, topSide(0.012, 0.008), { flag: F.fuzz }); const R = rng(3);
    // three rows: from the middle of the head, from half way down and from the edge
    for (const [y, n, l0, r] of [[0.97, 11, 0.13, 0.021], [0.72, 17, 0.15, 0.02], [0.4, 17, 0.14, 0.019]]) for (let i = 0; i < n; i++) { let a = near((i / n) * TAU + y * 2); const s = Math.sign(a) || 1, f = Math.abs(a); if (f < 0.95 && y < 0.6) continue; const sweep = f < 1.02 ? s * (1.02 - f) + s * R() * 0.16 : 0; hang(b, a, y, (l0 + R() * 0.06) * (f < 1.1 ? 0.62 : 1), r, { out: 0.012 + y * 0.02, sweep, flare: 0.006 + R() * 0.014 }); if (i % 5 === 2 && f > 1 && !(b.fit && b.fit.hood)) { const q = a + sweep, e = headAt(q, 0.02, 0.026 + y * 0.02); b.put(cyl(r * 1.28, r * 1.28, 0.024, 10), SWING, i % 2 ? C.gold : C.hat2, { at: [e[0], e[1] - 0.08, e[2]], shine: 0.5 }); } }
    if (!hat) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3 + 0.08; lock(b, [[a * 0.5, 0.97, 0.024], [a * 0.8, 0.86, 0.045], [a, 0.66, 0.05], [a * 1.12, 0.47 - (i % 2) * 0.05, 0.036]], 0.021, { flat: 1, n: 10, r: (s) => (1 + 0.07 * Math.sin(s * 30)) * (s > 0.9 ? 0.75 : 1) }); }
  },
  mullet: (b) => {
    HAIR.short(b); for (let i = 0; i < 11; i++) { const a = PI + (i / 10 - 0.5) * 2.7, x = Math.sin(a), z = Math.cos(a), e = Math.abs(i - 5) * 0.012; strand(b, [headAt(a, 0.35, 0.014), headAt(a, 0.0, 0.026), [x * 0.2, -0.1, z * 0.2 - 0.004], [x * 0.185, -0.2 + e, z * 0.19 - 0.012], [x * 0.2, -0.27 + e, z * 0.215 - 0.03]], 0.05, { bone: SWING, flat: 0.5, n: 11 }); }
  },
  spikes: (b, hat) => {
    cap(b, topSide(0.024, 0.014), { comb: 0.0025, n: 22 }); if (hat) return; const R = rng(11); for (const [y, n, h] of [[0.985, 3, 0.125], [0.9, 7, 0.125], [0.72, 11, 0.115], [0.48, 13, 0.095], [0.2, 13, 0.07]]) for (let i = 0; i < n; i++) { const a = near((i / n) * TAU + y * 3), f = Math.abs(a); if (y < line(a) + 0.16) continue; const p = headAt(a, y, 0), q = headAt(a, Math.min(0.99, y + 0.02), h * 0.5), e = headAt(a, Math.min(0.99, y + 0.06), h * (0.9 + R() * 0.25)); strand(b, [p, q, [e[0], e[1] + 0.012, e[2]]], 0.05, { flat: 0.85, n: 7, r: (s) => (1 - s) ** 0.75 + 0.02 }); }
  },
};
export const HAIR_N = { none: 'None', buzz: 'Buzz cut', fade: 'Fade', short: 'Short', messy: 'Messy', curtains: 'Curtains', curly: 'Curly', afro: 'Afro', long: 'Long', wolf: 'Wolf cut', pony: 'Ponytail', buns: 'Buns', braids: 'Braids', cornrows: 'Cornrows', topknot: 'Top knot', mohawk: 'Mohawk', bowl: 'Bowl cut', bob: 'Bob', dreads: 'Dreads', mullet: 'Mullet', spikes: 'Spikes' };
