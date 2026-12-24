// The shape maker. Every ramp, house and tree goes through here once and comes out
// twice: as something to look at, and as something the wheels can feel.
import { V, TAU, clamp } from '../util.js';

// How a surface looks (the drawing code knows these numbers).
export const PAT = { plain: 0, concrete: 1, asphalt: 2, wood: 3, brick: 4, checker: 5, tile: 6, grass: 7, sand: 8, roof: 9, windows: 10, stripes: 11, metal: 12, ridges: 13, mural: 14, dots: 15, plaster: 16, leaves: 17, rock: 18, paint: 19, neon: 20, screen: 21, planks: 22, grate: 23 };
// How a surface feels under the wheels.
export const FEEL = { concrete: 0, wood: 1, metal: 2, brick: 3, grass: 4, sand: 5, water: 6, wall: 7, asphalt: 8, mesh: 9 }; // mesh: a wall you can see through

const hex = new Map();
export const rgb = (h) => {
  if (Array.isArray(h)) return h;
  if (!hex.has(h)) { const n = parseInt(h.slice(1), 16); hex.set(h, [(n >> 16) & 255, (n >> 8) & 255, n & 255]); }
  return hex.get(h);
};
export const tint = (h, k, to = '#ffffff') => { const a = rgb(h), b = rgb(to); return a.map((v, i) => Math.round(v + (b[i] - v) * k)); };

// A paint says how a surface looks. c = color, d = second color, p = pattern, e = glow, g = shine, s = size of the pattern
export const paint = (c, o = {}) => ({ c: rgb(c), d: rgb(o.d || c), p: o.p || 0, e: o.e || 0, g: o.g ?? 0.1, s: o.s ?? 1, feel: o.feel ?? FEEL.concrete });

const CH = 40; // the world is drawn in squares this big, so hidden ones can be skipped

export class Build {
  constructor() {
    this.parts = new Map();      // what you see
    this.cp = []; this.cn = []; this.cf = []; // what you ride: corners, normals, feel
    this.rails = []; this.lamps = []; this.zones = []; this.spawns = []; this.things = []; this.signs = []; this.ladders = []; this.posts = [];
    this.m = [1, 0, 0, 0, 0]; this.stack = []; // cos, sin, x, y, z
    this.solid = true; this.seen = true; this.far = false; this.airy = false; this.twin = false;
  }
  // ---- where to build. Everything is made in its own little space, then put in the world.
  at(x, y, z, yaw, f) {
    this.stack.push(this.m);
    const [c, s, ox, oy, oz] = this.m, a = Math.cos(yaw), b = Math.sin(yaw);
    this.m = [c * a - s * b, s * a + c * b, ox + x * c + z * s, oy + y, oz - x * s + z * c];
    f(this); this.m = this.stack.pop();
    return this;
  }
  p(x, y, z) { const [c, s, ox, oy, oz] = this.m; return [ox + x * c + z * s, oy + y, oz - x * s + z * c]; }
  n(x, y, z) { const [c, s] = this.m; return [x * c + z * s, y, -x * s + z * c]; }
  get yaw() { return Math.atan2(this.m[1], this.m[0]); }
  // Things inside f can not be touched / can not be seen.
  ghost(f) { const o = this.solid; this.solid = false; f(this); this.solid = o; return this; }
  hidden(f) { const o = this.seen; this.seen = false; f(this); this.seen = o; return this; }
  // Walls inside f are there from both sides. Use it for a thin wall you can reach from behind.
  both(f) { const o = this.twin; this.twin = true; f(this); this.twin = o; return this; }
  // Things inside f throw no shadow.
  light(f) { const o = this.airy; this.airy = true; f(this); this.airy = o; return this; }

  part(x, z, k = '') {
    const key = `${Math.floor(x / CH)},${Math.floor(z / CH)}${k}`;
    let q = this.parts.get(key);
    if (!q) this.parts.set(key, (q = { k, P: [], N: [], C: [], D: [], A: [], U: [], I: [], n: 0 }));
    return q;
  }
  // Every shape ends here. pts and nor are lists of [x, y, z], uv in meters, tris are index triples.
  mesh(pts, nor, uv, tris, o, solid = this.solid) {
    if (this.twin) { this.twin = false; this.mesh(pts, nor.map((q) => [-q[0], -q[1], -q[2]]), uv, tris.map((t) => [t[0], t[2], t[1]]), o, solid); this.mesh(pts, nor, uv, tris, o, solid); this.twin = true; return this; }
    const W = pts.map((q) => this.p(...q)), M = nor.map((q) => this.n(...q));
    if (this.seen && !o.unseen) {
      const c = W[0], q = this.part(c[0], c[2], o.sway ? 's' : this.far ? 'f' : this.airy || o.p === PAT.neon ? 'n' : ''), base = q.n;
      for (let i = 0; i < W.length; i++) {
        const cc = o.cf ? rgb(o.cf(pts[i], i)) : o.c;
        q.P.push(...W[i]); q.N.push(...M[i]); q.C.push(cc[0], cc[1], cc[2], Math.round(clamp(o.e / 4) * 255)); q.D.push(o.d[0], o.d[1], o.d[2], Math.round(clamp(o.g) * 255));
        q.A.push(o.p, Math.round(clamp(o.s / 8) * 255), o.sway ? Math.round(clamp(o.sway(pts[i])) * 255) : 0, 0); q.U.push(uv[i][0], uv[i][1]);
      }
      for (const t of tris) q.I.push(base + t[0], base + t[1], base + t[2]);
      q.n += W.length;
    }
    if (solid) for (const t of tris) { for (const i of t) this.cp.push(...W[i]); for (const i of t) this.cn.push(...M[i]); this.cf.push(o.feel); }
    return this;
  }
  // Four corners, counter clockwise when you look at the front.
  quad(a, b, c, d, o, uv) {
    let n = V.cross(V.sub(b, a), V.sub(d, a)); if (V.len(n) < 1e-7) n = V.cross(V.sub(b, a), V.sub(c, a)); /* two corners in one place make a triangle */ n = V.norm(n); const w = V.dist(a, b), h = V.dist(a, d);
    return this.mesh([a, b, c, d], [n, n, n, n], uv || [[0, 0], [w, 0], [w, h], [0, h]], [[0, 1, 2], [0, 2, 3]], o);
  }
  tri(a, b, c, o) { const n = V.norm(V.cross(V.sub(b, a), V.sub(c, a))); return this.mesh([a, b, c], [n, n, n], [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]], [[0, 1, 2]], o); }

  // A box. o = paint for all sides, or { top, side, bottom }
  box(x0, y0, z0, x1, y1, z1, o) {
    const T = o.top !== undefined ? o.top : o, S = o.side !== undefined ? o.side : o.top !== undefined ? o.top : o, B = o.bottom;
    if (T) this.mesh([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], Array(4).fill([0, 1, 0]), [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [[0, 1, 2], [0, 2, 3]], T);
    if (S) {
      const w = x1 - x0, d = z1 - z0, h = y1 - y0;
      for (const [p, n, L] of [[[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], w], [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], w], [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], d], [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], d]]) this.mesh(p, Array(4).fill(n), [[0, 0], [L, 0], [L, h], [0, h]], [[0, 1, 2], [0, 2, 3]], S);
    }
    if (B) this.mesh([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], Array(4).fill([0, -1, 0]), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [[0, 1, 2], [0, 2, 3]], B);
    return this;
  }

  // Pull a side view along a path. This makes quarter pipes, bowls, curbs, coping and tunnels.
  // prof: [[d, y, nd, ny], ...]  d = distance to the right side of the path, with the direction the surface faces
  // path: [[x, z, rx, rz, s, y], ...]  position, the "right side" direction, distance walked, extra height
  sweep(prof, path, o, closed = false) {
    const P = [], N = [], U = [], T = [], m = prof.length, L = [0];
    for (let i = 1; i < m; i++) L.push(L[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    for (const [x, z, rx, rz, s, y = 0] of path) for (let i = 0; i < m; i++) { const q = prof[i]; P.push([x + rx * q[0], y + q[1], z + rz * q[0]]); N.push(V.norm([rx * q[2], q[3], rz * q[2]])); U.push([s, L[i]]); }
    const n = path.length;
    for (let j = 0; j < (closed ? n : n - 1); j++) for (let i = 0; i < m - 1; i++) {
      const a = j * m + i, b = ((j + 1) % n) * m + i;
      // Look which way round the triangle must go, so its front matches the normal.
      const fn = V.cross(V.sub(P[b], P[a]), V.sub(P[a + 1], P[a])), g = V.dot(fn, N[a]) + V.dot(fn, N[b + 1]);
      if (V.len(fn) < 1e-9 && V.dist(P[b + 1], P[a + 1]) < 1e-5) continue;
      const fn2 = V.len(fn) < 1e-9 ? V.cross(V.sub(P[b + 1], P[a]), V.sub(P[a + 1], P[a])) : fn, k = V.dot(fn2, N[a]) + V.dot(fn2, N[b + 1]);
      if ((V.len(fn) < 1e-9 ? k : g) >= 0) T.push([a, b, b + 1], [a, b + 1, a + 1]); else T.push([a, b + 1, b], [a, a + 1, b + 1]);
    }
    if (closed) return this.mesh(P, N, U, T, o); // (the seam only shows in patterns)
    return this.mesh(P, N, U, T, o);
  }
  // A round bar that follows points in the air.
  bar(pts, r, o, seg = 7) {
    const P = [], N = [], U = [], T = [], L = pts.length - 1, ring = L > 2 && V.dist(pts[0], pts[L]) < 1e-3; let s = 0, side = null; // ring: the end meets the start
    const way = (i) => V.norm(ring && (i === 0 || i === L) ? V.sub(pts[1], pts[L - 1]) : V.sub(pts[Math.min(i + 1, L)], pts[Math.max(i - 1, 0)]));
    pts.forEach((q, i) => {
      const d = way(i); if (i) s += V.dist(q, pts[i - 1]);
      if (!side) side = V.norm(V.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); else side = V.norm(V.flat(side, d));
      const up = V.cross(side, d);
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * TAU, n = V.add(V.mul(side, Math.cos(a)), V.mul(up, Math.sin(a))); P.push(V.mad(q, n, r)); N.push(n); U.push([s, (k / seg) * TAU * r]); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; T.push([a, b, b + 1], [a, b + 1, a + 1]); }
    const f = T[0], t = V.cross(V.sub(P[f[1]], P[f[0]]), V.sub(P[f[2]], P[f[0]])); if (V.dot(t, N[f[0]]) < 0) for (const q of T) q.reverse();
    if (!ring) for (const [i, sg] of [[0, -1], [L, 1]]) { // round off the ends with a flat cap
      const c = P.length, d = V.mul(way(i), sg);
      P.push(pts[i]); N.push(d); U.push([0, 0]); for (let k = 0; k <= seg; k++) { P.push(P[i * (seg + 1) + k]); N.push(d); U.push([0, 0]); }
      for (let k = 0; k < seg; k++) { const q = [c, c + 1 + k, c + 2 + k], fn = V.cross(V.sub(P[q[1]], P[q[0]]), V.sub(P[q[2]], P[q[0]])); T.push(V.dot(fn, d) > 0 ? q : [q[0], q[2], q[1]]); }
    }
    return this.mesh(P, N, U, T, o);
  }
  // A standing tube, cone or pole. top and bottom are radiuses.
  tube(x, y, z, h, bottom, top, o, seg = 12, cap = true) {
    const path = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; path.push([x, z, Math.cos(a), Math.sin(a), a * Math.max(bottom, top), 0]); }
    path.push([x, z, 1, 0, TAU * Math.max(bottom, top), 0]);
    const k = Math.atan2(bottom - top, h), c = Math.cos(k), s = Math.sin(k);
    this.sweep([[bottom, y, c, s], [top, y + h, c, s]], path, o.side || o);
    if (cap && top > 0.001) this.disc(x, y + h, z, top, o.top || o, seg);
    return this;
  }
  disc(x, y, z, r, o, seg = 16, up = 1, r0 = 0) {
    const P = [], N = [], U = [], T = [];
    if (r0 > 0) { for (let i = 0; i <= seg; i++) for (const q of [r0, r]) { const a = (i / seg) * TAU; P.push([x + Math.cos(a) * q, y, z + Math.sin(a) * q]); N.push([0, up, 0]); U.push([P[P.length - 1][0], P[P.length - 1][2]]); } for (let i = 0; i < seg; i++) { const a = i * 2; if (up > 0) T.push([a, a + 2, a + 3], [a, a + 3, a + 1]); else T.push([a, a + 3, a + 2], [a, a + 1, a + 3]); } } else {
      P.push([x, y, z]); N.push([0, up, 0]); U.push([x, z]);
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU; P.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); N.push([0, up, 0]); U.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
      for (let i = 1; i <= seg; i++) T.push(up > 0 ? [0, i + 1, i] : [0, i, i + 1]);
    }
    return this.mesh(P, N, U, T, o);
  }
  // A lumpy ball, for treetops, bushes and rocks.
  blob(x, y, z, rx, ry, rz, o, { seg = 9, rows = 6, lump = 0.12, seed = 1 } = {}) {
    const P = [], N = [], U = [], T = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
      const b = (j / rows) * Math.PI, a = ((i % seg) / seg) * TAU + (j % 2) * 0.3, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
      const k = 1 + lump * (Math.sin(a * 3 + seed * 1.7 + j) + Math.sin(b * 5 + seed * 2.3 + a * 2)) * (j > 0 && j < rows ? 1 : 0);
      P.push([x + n[0] * rx * k, y + n[1] * ry * k, z + n[2] * rz * k]); N.push(V.norm([n[0] / rx, n[1] / ry, n[2] / rz])); U.push([a * rx, b * ry]);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; if (j) T.push([a, a + 1, b]); if (j < rows - 1) T.push([a + 1, b + 1, b]); }
    return this.mesh(P, N, U, T, o);
  }
  // A flat shape with any outline and any holes, lying at height y. Outlines are lists of [x, z].
  flat(outline, holes, y, o, up = 1, nn = null) {
    const { pts, tris } = cutout(outline, holes || []);
    const yy = typeof y === 'function' ? y : () => y, P = pts.map(([x, z]) => [x, yy(x, z), z]), N = pts.map(([x, z]) => (nn ? nn(x, z) : [0, up, 0])), T = [];
    for (const t of tris) { const a = pts[t[0]], b = pts[t[1]], c = pts[t[2]], k = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(k) < 1e-9) continue; T.push((k < 0) === (up > 0) ? t : [t[0], t[2], t[1]]); }
    return this.mesh(P, N, pts, T, o);
  }

  // Something to grind. kind: 'rail' (thin bar), 'ledge' (edge of a box), 'coping' (edge of a ramp)
  // out: for ledges and coping, which side has air next to it
  rail(pts, kind = 'rail', o = {}) {
    const W = pts.map((q) => this.p(...q)), out = o.out ? this.n(...o.out) : null;
    this.rails.push({ pts: W, kind, out, closed: !!o.closed, r: o.r ?? (kind === 'rail' ? 0.03 : kind === 'coping' ? 0.03 : 0), name: o.name || '', feel: o.feel ?? (kind === 'ledge' ? FEEL.concrete : FEEL.metal), easy: o.easy || 0, id: o.id || '' });
    return this;
  }
  lamp(x, y, z, r, color, k = 1, o = {}) { const q = this.p(x, y, z); this.lamps.push({ x: q[0], y: q[1], z: q[2], r, color, k, ...o }); return this; }
  // Remembers a named place for challenges, letters, races and props that move.
  thing(k, x, y, z, o = {}) { const q = this.p(x, y, z); this.things.push({ k, x: q[0], y: q[1], z: q[2], yaw: this.yaw, ...o }); return this; }
}

// ---- cutting a flat shape into triangles (the classic "ear clipping" way) --------------------
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };
export function cutout(outline, holes) {
  let ring = outline.map((q) => q.slice()); if (area(ring) < 0) ring.reverse();
  const hs = holes.map((h) => { const r = h.map((q) => q.slice()); if (area(r) > 0) r.reverse(); return r; });
  // Join each hole to the outline with a thin bridge, starting with the one furthest right.
  hs.sort((a, b) => Math.max(...b.map((q) => q[0])) - Math.max(...a.map((q) => q[0])));
  const hits = (a, b, list) => { for (let i = 0; i < list.length; i++) { const c = list[i], d = list[(i + 1) % list.length]; if (c === a || c === b || d === a || d === b) continue; if (cross(a, b, c, d)) return true; } return false; };
  for (let k = 0; k < hs.length; k++) {
    const h = hs[k]; let best = null;
    for (let i = 0; i < h.length; i++) for (let j = 0; j < ring.length; j++) {
      const d = (h[i][0] - ring[j][0]) ** 2 + (h[i][1] - ring[j][1]) ** 2;
      if (best && d >= best.d) continue;
      if (hits(h[i], ring[j], ring) || hs.slice(k).some((q) => hits(h[i], ring[j], q))) continue;
      best = { d, i, j };
    }
    if (!best) continue;
    ring = [...ring.slice(0, best.j + 1), ...h.slice(best.i), ...h.slice(0, best.i + 1), ...ring.slice(best.j)];
  }
  const pts = ring, idx = pts.map((_, i) => i), tris = []; let guard = pts.length * pts.length;
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const sgn = area(pts) > 0 ? 1 : -1, same = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
  while (idx.length > 3 && guard-- > 0) {
    let cut = -1, bestK = -1;
    for (let i = 0; i < idx.length; i++) {
      const a = pts[idx[(i + idx.length - 1) % idx.length]], b = pts[idx[i]], c = pts[idx[(i + 1) % idx.length]], t = turn(a, b, c) * sgn;
      if (t <= 1e-10) { if (Math.abs(t) <= 1e-10) { cut = i; bestK = 9; break; } continue; }
      let ok = true;
      for (const j of idx) { const q = pts[j]; if (same(q, a) || same(q, b) || same(q, c)) continue; if (turn(a, b, q) * sgn >= -1e-10 && turn(b, c, q) * sgn >= -1e-10 && turn(c, a, q) * sgn >= -1e-10) { ok = false; break; } }
      if (!ok) continue;
      // Prefer fat triangles over thin slivers.
      const e = Math.max((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, (b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2, (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2), k = t / e;
      if (k > bestK) { bestK = k; cut = i; if (k > 0.5) break; }
    }
    if (cut < 0) cut = 0;
    if (bestK !== 9) tris.push([idx[(cut + idx.length - 1) % idx.length], idx[cut], idx[(cut + 1) % idx.length]]);
    idx.splice(cut, 1);
  }
  if (idx.length === 3) tris.push([...idx]);
  return { pts, tris };
}
function cross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const e = 1e-9, k1 = o(a, b, c), k2 = o(a, b, d), k3 = o(c, d, a), k4 = o(c, d, b);
  return ((k1 > e && k2 < -e) || (k1 < -e && k2 > e)) && ((k3 > e && k4 < -e) || (k3 < -e && k4 > e));
}

// ---- outlines ----------------------------------------------------------------------------------
// A smooth closed curve through round corners: list of circles [x, z, r] joined like a rubber band is hard,
// so pools are made of arcs instead: [cx, cz, r, from, to] in degrees.
export function arcs(list, step = 0.35) {
  const P = [];
  for (const [cx, cz, r, a0, a1] of list) {
    const A = a0 * Math.PI / 180, B = a1 * Math.PI / 180, n = Math.max(3, Math.ceil(Math.abs(B - A) * r / step));
    for (let i = 0; i <= n; i++) { const a = A + ((B - A) * i) / n, q = [cx + Math.cos(a) * r, cz + Math.sin(a) * r], l = P[P.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.02) P.push(q); }
  }
  const f = P[0], l = P[P.length - 1]; if (Math.hypot(l[0] - f[0], l[1] - f[1]) < 0.02) P.pop();
  // Long straight parts get extra points so they bend nicely with their neighbors.
  const O = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 0.9)); for (let k = 0; k < n; k++) O.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  return O;
}
// Turns an outline into a path for sweep(). The "right side" points inwards.
export function around(pts) {
  const n = pts.length, sg = area(pts) > 0 ? 1 : -1, out = []; let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    let x1 = b[0] - a[0], z1 = b[1] - a[1], x2 = c[0] - b[0], z2 = c[1] - b[1]; const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1;
    let tx = x1 / l1 + x2 / l2, tz = z1 / l1 + z2 / l2; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    out.push([b[0], b[1], -sg * tz, sg * tx, s, 0]); s += l2;
  }
  return out;
}
export { area };
