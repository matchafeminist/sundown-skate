// The building blocks for people: stiff pieces, soft tubes and bent sheets, all put together into one shape.
import * as THREE from 'three';
import { TAU, PI, clamp } from '../util.js';

// Which bone a piece moves with. SWING = hair: stays on the head at the top and swings at the bottom.
export const HIPS = 0, HEAD = 1, HANDS = [2, 3], FEET = [4, 5], TAIL = 6, CHEST = 7, ARMS = [8, 9], LEGS = [10, 11], BODY = 12, SWING = 13, CLOAK = 14;
// Colors by number: every person has their own list.
export const C = { skin: 0, hair: 1, top: 2, top2: 3, pants: 4, pants2: 5, shoe: 6, sole: 7, hat: 8, hat2: 9, dark: 10, extra: 11, white: 12, eye: 13, steel: 14, gold: 15, shoe2: 16, gum: 17, face: 18 };
// What the shader should draw on a part.
export const F = { face: 1, top: 2, hair: 3, knit: 4, nose: 5, denim: 6, sleeve: 7, puff: 8, shoe: 9, lens: 10, badge: 11, fuzz: 12, cord: 13, mesh: 14, cloth: 15, check: 16, lining: 17, dots: 18 };

const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(), NM = new THREE.Matrix3();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Parts {
  // fit = pushes hair in where a hat sits
  constructor() { this.P = []; this.N = []; this.K = []; this.I = []; this.v = 0; this.surf = {}; this.fit = null; }
  vert(p, n, bone, pal, flag, shine) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.K.push(bone, pal, flag, Math.round(shine * 255)); return this.v++; }
  // A stiff piece that moves with one bone.
  put(g, bone, pal, { at = [0, 0, 0], r = [0, 0, 0], s = 1, flag = 0, shine = 0, bend = null } = {}) {
    const sc = Array.isArray(s) ? s : [s, s, s], p = g.attributes.position, n = g.attributes.normal, base = this.v; M.compose(A.set(...at), Qn.setFromEuler(E.set(...r)), B.set(...sc)); NM.getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i).applyMatrix4(M); let q = [A.x, A.y, A.z]; if (bend) q = bend(...q); if (pal === C.hair && this.fit) q = this.fit(q);
      A.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); this.vert(q, [A.x, A.y, A.z], bone, pal, flag, shine);
    }
    const idx = g.index ? g.index.array : null, cnt = idx ? idx.length : p.count, flip = sc[0] * sc[1] * sc[2] < 0;
    for (let i = 0; i < cnt; i += 3) { const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2; this.I.push(base + a, base + (flip ? c : b), base + (flip ? b : c)); }
    g.dispose(); return this;
  }
  // A bent sheet: f(u, v) gives a point for u and v from 0 to 1. Works out by itself which side is the outside.
  // wrap: u goes all the way around. both: you can see it from both sides. zone(i, j) = a color for every little field
  grid(bone, nu, nv, f, { pal = 0, zone = null, wrap = false, both = false, flag = 0, shine = 0, out = null, len = 1, flip = false } = {}) {
    const G = [], W = nu + 1, at = (i, j) => G[j * W + (wrap ? (i + nu) % nu : clamp(i, 0, nu))], hair = this.fit && (pal === C.hair) ? this.fit : null;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); G.push(hair ? hair(q) : q); }
    const mid = out || G.reduce((a, q) => [a[0] + q[0] / G.length, a[1] + q[1] / G.length, a[2] + q[2] / G.length], [0, 0, 0]), S = (q) => [q[0], q[1], q[2] * len], Nn = []; let side = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let du = sub(S(at(i + 1, j)), S(at(i - 1, j))), dv = sub(S(at(i, Math.min(nv, j + 1))), S(at(i, Math.max(0, j - 1))));
      if (Math.hypot(...du) < 1e-6) { const k = j < nv / 2 ? Math.min(nv, j + 1) : Math.max(0, j - 1); du = sub(S(at(i + 1, k)), S(at(i - 1, k))); }
      const n = unit(cross(du, dv)); Nn.push(n); side += n[0] * (at(i, j)[0] - mid[0]) + n[1] * (at(i, j)[1] - mid[1]) + n[2] * (at(i, j)[2] - mid[2]) * len;
    }
    const sg = (side < 0 ? -1 : 1) * (flip ? -1 : 1);
    for (const s of both ? [1, -1] : [1]) {
      const map = new Map(), get = (i, j, c) => { const k = j * W + i + c * 1e6; let v = map.get(k); if (v === undefined) { const n = Nn[j * W + (wrap ? i % nu : i)], q = sg * s; v = this.vert(G[j * W + i], [n[0] * q, n[1] * q, n[2] * q], bone, c, flag, shine); map.set(k, v); } return v; };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = zone ? zone(i, j) : pal; if (c === null) continue; const a = get(i, j, c), b = get(i + 1, j, c), d = get(i + 1, j + 1, c), e = get(i, j + 1, c); if (sg * s > 0) this.I.push(a, b, d, a, d, e); else this.I.push(a, d, b, a, e, d); }
    }
    return this;
  }
  // A soft tube along an arm, a leg or the body. prof: [how far along (0 to 1), half width, half depth, sideways, forwards]
  limb(l, prof, pal, { seg = 16, flag = 0, shine = 0, len = 0.5, f = null, over = false } = {}) {
    const n = prof.length, Q = prof.map(([t, x, y = x, ox = 0, oy = 0]) => [t, x, y, ox, oy]); if (!over) this.surf[l] = Q; // (over = lies on top, does not count as the cloth itself)
    return this.grid(l, seg, n - 1, (u, v) => { const [t, x, y, ox, oy] = Q[Math.round(v * (n - 1))], w = u * TAU, q = f ? f(w, t) : 1; return [Math.cos(w) * x * q + ox, Math.sin(w) * y * q + oy, t]; }, { pal, flag, shine, wrap: true, len, out: null, flip: false, tube: true });
  }
  // How far out the cloth on a limb is at one spot
  skin(l, w, t, lift = 0) { const Q = this.surf[l]; let i = 0; while (i < Q.length - 2 && Q[i + 1][0] < t) i++; while (i < Q.length - 2 && Q[i + 1][0] <= Q[i][0]) i++; const a = Q[i], b = Q[i + 1], k = clamp((t - a[0]) / ((b[0] - a[0]) || 1)), m = (j) => a[j] + (b[j] - a[j]) * k; return [Math.cos(w) * (m(1) + lift) + m(3), Math.sin(w) * (m(2) + lift) + m(4), t]; }
  // Something flat sewn onto a limb: pockets, plackets, stripes. w = where around it, t = where along it
  patch(l, w0, w1, t0, t1, pal, { lift = 0.005, flag = 0, shine = 0, nu = 6, nv = 5, len = 0.5, shape = null } = {}) {
    return this.grid(l, nu + 2, nv + 2, (u, v) => { const i = u * (nu + 2), j = v * (nv + 2), e = i < 0.5 || j < 0.5 || i > nu + 1.5 || j > nv + 1.5, a = clamp((i - 1) / nu), b = clamp((j - 1) / nv), t = t0 + (t1 - t0) * b, k = shape ? shape(a, b) : 1, w = (w0 + w1) / 2 + (w1 - w0) * (a - 0.5) * k; return this.skin(l, w, t, e ? -0.003 : lift); }, { pal, flag, shine, len, out: [0, 0, (t0 + t1) / 2] });
  }
  // A soft rope through a few points: hair, laces, straps. r(s) = how thick at s (0 to 1). flat < 1 makes it a ribbon
  rope(bone, pts, r, pal, { seg = 7, n = 10, flat = 1, flag = 0, shine = 0, mid = [0, 0, 0], twist = 0 } = {}) {
    const K = pts.length, P = (s) => { const x = clamp(s) * (K - 1), i = Math.min(K - 2, Math.floor(x)), t = x - i, p = (q) => pts[clamp(q, 0, K - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    const R = typeof r === 'function' ? r : () => r, F0 = []; for (let j = 0; j <= n; j++) { const s = j / n, p = P(s), t = unit(sub(P(Math.min(1, s + 0.02)), P(Math.max(0, s - 0.02)))); let o = unit(sub(p, mid)); const d = o[0] * t[0] + o[1] * t[1] + o[2] * t[2]; o = [o[0] - t[0] * d, o[1] - t[1] * d, o[2] - t[2] * d]; if (Math.hypot(...o) < 0.05) o = F0.length ? F0[F0.length - 1][1] : [0, 0, 1]; o = unit(o); F0.push([p, o, cross(t, o), t, Math.max(0.0004, R(s))]); }
    const arc = pts.reduce((a, q, i) => a + (i ? Math.hypot(...sub(q, pts[i - 1])) : 0), 0) || 1, slope = F0.map((_, j) => ((F0[Math.min(n, j + 1)][4] - F0[Math.max(0, j - 1)][4]) / ((Math.min(n, j + 1) - Math.max(0, j - 1)) / n)) / arc);
    const base = this.v, rows = []; for (let j = -1; j <= n + 1; j++) { const e = clamp(j, 0, n), [p, o, x, t, q] = F0[e], end = j < 0 || j > n, k = end ? 0.02 : 1; for (let i = 0; i <= seg; i++) { const w = (i / seg) * TAU + twist * (e / n), c = Math.cos(w) * q * k, s = Math.sin(w) * q * flat * k, m = end ? q * 0.45 * (j < 0 ? -1 : 1) : 0; let z = [p[0] + x[0] * c + o[0] * s + t[0] * m, p[1] + x[1] * c + o[1] * s + t[1] * m, p[2] + x[2] * c + o[2] * s + t[2] * m]; if (pal === C.hair && this.fit) z = this.fit(z); const nn = end ? [t[0] * m, t[1] * m, t[2] * m] : unit([x[0] * c * flat + (o[0] * s) / flat, x[1] * c * flat + (o[1] * s) / flat, x[2] * c * flat + (o[2] * s) / flat]).map((q, i) => q - t[i] * clamp(slope[e], -1.6, 1.6)); this.vert(z, unit(nn), bone, pal, flag, shine); } rows.push(j); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; this.I.push(a, d, b, a, c, d); } return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(this.K), 4)); g.setIndex(this.v > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1)); return g; }
}

// ---- the head ------------------------------------------------------------------------------------------
// a = which way around (0 = nose, PI = back of the head), y = how high (-1 to 1), up = how far above the skin
export const HR = 0.2;
export const headAt = (a, y, up = 0) => { const h = Math.sqrt(Math.max(0, 1 - y * y)), k = y < 0 ? 1 - 0.176 * y * y : 1, z = y < 0 ? 1 - 0.1 * y * y : 1, r = HR + up; return [Math.sin(a) * h * r * k, y * r * 0.98, Math.cos(a) * h * r * z]; };
export const headBend = (x, y, z) => { const k = y < 0 ? 1 - 0.176 * (y / HR) * (y / HR) : 1; return [x * k, y * 0.98, z * (y < 0 ? 1 - 0.1 * (y / HR) * (y / HR) : 1)]; };
export { PI, TAU };
