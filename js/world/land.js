// The ground of a map: hills that flatten out under parks and streets.
import { V, clamp, lerp, smooth } from '../util.js';
import { paint, PAT, FEEL } from './build.js';
import { sheet, crete } from './kit.js';

export class Land {
  constructor(base) { this.base = base; this.F = []; this.holes = []; }
  // A flat place at height y. m = how many meters the hill around it needs to join up.
  pad(x0, z0, x1, z1, y, m = 8, hole = true) { this.F.push({ x0, z0, x1, z1, y, m, b: [x0 - m, z0 - m, x1 + m, z1 + m] }); if (hole) this.holes.push([x0, z0, x1, z1]); return this; }
  // A street through the hills. pts: [x, y, z]
  way(pts, w, m = 7) { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, , z] of pts) { b[0] = Math.min(b[0], x - w - m); b[1] = Math.min(b[1], z - w - m); b[2] = Math.max(b[2], x + w + m); b[3] = Math.max(b[3], z + w + m); } this.F.push({ pts, w: w / 2, m, b }); return this; }
  // early: without the places that were added later, so everything else stays where it was
  late(from) { for (const f of this.F.slice(from)) f.late = true; return this; }
  h(x, z, early = false) {
    let y = this.base(x, z);
    for (const f of this.F) {
      if (early && f.late) continue; const b = f.b; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; let d, t;
      if (f.pts) { let best = 1e9; for (let i = 0; i < f.pts.length - 1; i++) { const p = f.pts[i], q = f.pts[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], k = clamp(((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)), e = Math.hypot(x - p[0] - dx * k, z - p[2] - dz * k); if (e < best) { best = e; t = lerp(p[1], q[1], k); } } d = Math.max(0, best - f.w); if (d <= 0) t -= 0.3; else t -= 0.03; } else { d = Math.hypot(Math.max(f.x0 - x, 0, x - f.x1), Math.max(f.z0 - z, 0, z - f.z1)); t = f.y - 0.03; }
      y = lerp(y, t, 1 - smooth(0, f.m, d));
    }
    return y;
  }
  build(b, x0, z0, x1, z1, step, look) {
    const H = this.holes; sheet(b, x0, z0, x1, z1, step, (x, z) => this.h(x, z), look, (x, z, dx, dz) => { const e = 0.01; for (const q of H) if (x - dx / 2 >= q[0] - e && x + dx / 2 <= q[2] + e && z - dz / 2 >= q[1] - e && z + dz / 2 <= q[3] + e) return true; return false; });
  }
}

// ---- anything flat that follows a line up and down hills --------------------------------------------
// pts: the middle line [x, y, z]. prof: [sideways, up, normal sideways, normal up] from left to right
export function strip(b, pts, prof, o, from = 0, to = 1e9) {
  const P = [], N = [], U = [], T = [], m = prof.length; let s = 0, rows = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], e = i === 0 ? pts.d0 : i === pts.length - 1 ? pts.d1 : null, t = V.norm(V.sub(c, a)); if (e) { const k = Math.hypot(t[0], t[2]); t[0] = e[0] * k; t[2] = e[1] * k; } const r = V.norm([-t[2], 0, t[0]]), up = V.norm(V.cross(r, t)); if (i) s += V.dist(p, pts[i - 1]); if (s < from - 1e-6 || s > to + 1e-6) continue;
    for (const q of prof) { P.push([p[0] + r[0] * q[0], p[1] + q[1], p[2] + r[2] * q[0]]); N.push(V.norm(V.add(V.mul(r, q[2]), V.mul(up, q[3])))); U.push([q[0] + (q[1] < -0.1 ? q[1] : 0), s]); }
    if (rows++) for (let k = 0; k < m - 1; k++) { const g = (rows - 2) * m + k, h = g + m, f = V.cross(V.sub(P[h], P[g]), V.sub(P[g + 1], P[g])); if (V.dot(f, V.add(N[g], N[h + 1])) >= 0) T.push([g, h, h + 1], [g, h + 1, g + 1]); else T.push([g, h + 1, h], [g, g + 1, h + 1]); }
  }
  if (T.length) b.mesh(P, N, U, T, o); return b;
}
// Points of a street. c: corner points [x, y, z]. Hills start and end softly.
export function route(c, step = 1.6, soft = 4) {
  const L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][2] - c[i - 1][2])); const end = L[L.length - 1], n = Math.ceil(end / step), yAt = (s) => { let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const t = clamp((s - L[i]) / (L[i + 1] - L[i] || 1)); return lerp(c[i][1], c[i + 1][1], t); }, out = [];
  for (let k = 0; k <= n; k++) { const s = (end * k) / n; let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i] || 1); let y = 0, w = 0; for (let j = -4; j <= 4; j++) { const e = s + (j / 4) * soft, g = 5 - Math.abs(j); y += yAt(clamp(e, 0, end)) * g; w += g; } const near = Math.min(1, s / soft, (end - s) / soft); out.push([lerp(c[i][0], c[i + 1][0], t), lerp(yAt(s), y / w, near), lerp(c[i][2], c[i + 1][2], t)]); }
  return out;
}
export const ASPHALT = paint('#a796a6', { d: '#8f7f95', p: PAT.asphalt, feel: FEEL.asphalt, g: 0.06 });
// A street with paving on both sides. w = driving part, sw = paving
export function street(b, pts, w, { sw = 1.8, road = ASPHALT, side = crete('#e2cfca', { s: 1.2 }), mark = '#f6e3cf', skirt = 0.9, wall = null } = {}) {
  const h = w / 2, o = h + sw, u = [0, 1]; strip(b, pts, [[-h, 0, ...u], [0, 0, ...u], [h, 0, ...u]], road); if (sw > 0) { strip(b, pts, [[-o, 0, ...u], [-h, 0, ...u]], side); strip(b, pts, [[h, 0, ...u], [o, 0, ...u]], side); }
  const k = wall || side; strip(b, pts, [[-o, -skirt, -1, 0], [-o, 0, -1, 0]], k); strip(b, pts, [[o, 0, 1, 0], [o, -skirt, 1, 0]], k);
  if (mark) b.ghost(() => { const m = paint(mark, { d: '#a796a6', p: PAT.paint }), len = pts.length; for (let i = 2; i < len - 3; i += 4) strip(b, pts.slice(i, i + 3), [[-0.06, 0.012, ...u], [0.06, 0.012, ...u]], m); for (const s of [-1, 1]) strip(b, pts, [[s * (h - 0.1) - 0.05, 0.01, ...u], [s * (h - 0.1) + 0.05, 0.01, ...u]], m); });
  return b;
}
// A flat floor with holes for bowls, and a wall around its edge that hides the hill below.
export function plate(b, x0, z0, x1, z1, y, o, { holes = [], down = 1.4, wall = crete('#c9b3b6'), open = [] } = {}) {
  b.flat([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], holes, y, o); const W = (a, c, k) => { if (!open.includes(k)) b.quad([a[0], y - down, a[1]], [c[0], y - down, c[1]], [c[0], y, c[1]], [a[0], y, a[1]], wall); }; W([x0, z1], [x1, z1], 's'); W([x1, z1], [x1, z0], 'e'); W([x1, z0], [x0, z0], 'n'); W([x0, z0], [x0, z1], 'w'); return b;
}

// ---- working along a street -----------------------------------------------------------------------------
// A smooth curve through all corner points. Hills start and end softly.
// d0 and d1: the direction [x, z] in which it starts and ends, so it meets a square straight.
export function curvy(c, step = 1.6, soft = 5, d0 = null, d1 = null) {
  const P = [], D = c.slice(1).map((q, i) => Math.hypot(q[0] - c[i][0], q[2] - c[i][2])), G = c.map((p, i) => { if (!i && d0) return d0; if (i === c.length - 1 && d1) return d1; const a = c[Math.max(0, i - 1)], q = c[Math.min(c.length - 1, i + 1)], la = D[i - 1] || 1, lq = D[i] || 1; if (!i) return [(q[0] - p[0]) / lq, (q[2] - p[2]) / lq]; if (i === c.length - 1) return [(p[0] - a[0]) / la, (p[2] - a[2]) / la]; return [0, 2].map((j) => (((p[j] - a[j]) / la) * lq + ((q[j] - p[j]) / lq) * la) / (la + lq)); });
  for (let i = 0; i < c.length - 1; i++) {
    const p = c[i], q = c[i + 1], l = D[i], n = Math.max(2, Math.round(l / 0.4)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j, g) => (2 * t3 - 3 * t2 + 1) * p[j] + (t3 - 2 * t2 + t) * l * G[i][g] + (3 * t2 - 2 * t3) * q[j] + (t3 - t2) * l * G[i + 1][g]; P.push([f(0, 0), lerp(p[1], q[1], t), f(2, 1)]); }
  }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const end = S[S.length - 1], n = Math.ceil(end / step), out = []; let i = 0;
  const get = (s) => { i = 0; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const t = (s - S[lo]) / (S[lo + 1] - S[lo] || 1); return V.lerp(P[lo], P[lo + 1], clamp(t)); };
  for (let k = 0; k <= n; k++) { const s = (end * k) / n, p = get(s); let y = 0, w = 0; for (let j = -5; j <= 5; j++) { const g = 6 - Math.abs(j); y += get(clamp(s + (j / 5) * soft, 0, end))[1] * g; w += g; } out.push([p[0], lerp(p[1], y / w, Math.min(1, s / soft, (end - s) / soft)), p[2]]); } out.d0 = d0; out.d1 = d1; return out;
}
export const long = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += V.dist(pts[i], pts[i - 1]); return s; };
// The place s meters down the street and off meters to the right. yaw looks at the street, go looks along it.
export function spot(pts, s, off = 0) { let i = 0, a = 0; while (i < pts.length - 2) { const d = V.dist(pts[i], pts[i + 1]); if (a + d >= s) break; a += d; i++; } const p = pts[i], q = pts[i + 1], t = clamp((s - a) / (V.dist(p, q) || 1)), l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, dx = (q[0] - p[0]) / l, dz = (q[2] - p[2]) / l, rx = -dz, rz = dx, k = off < 0 ? 1 : -1; return { x: lerp(p[0], q[0], t) + rx * off, y: lerp(p[1], q[1], t), z: lerp(p[2], q[2], t) + rz * off, yaw: Math.atan2(rx * k, rz * k), go: Math.atan2(dx, dz) }; }
// The same line, moved sideways and up.
export const beside = (pts, off, up = 0) => { const o = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, e = i === 0 ? pts.d0 : i === pts.length - 1 ? pts.d1 : null, dx = e ? e[0] : (c[0] - a[0]) / l, dz = e ? e[1] : (c[2] - a[2]) / l; return [p[0] - dz * off, p[1] + up, p[2] + dx * off]; }); o.d0 = pts.d0; o.d1 = pts.d1; return o; };
// A wall that holds back the hill. From (x0, z0) to (x1, z1), with the hill on the right side when you walk along it.
export function retain(b, land, x0, z0, x1, z1, y, o, { cap = crete('#efdcd2'), min = 0.5, thick = 0.45, out = 3.4, max = 12, extra = 0.4, hill = null, more = [0, 0] } = {}) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2)), dx = (x1 - x0) / l, dz = (z1 - z0) / l, rx = -dz, rz = dx, top = []; for (let i = 0; i <= n; i++) { const x = x0 + (dx * l * i) / n, z = z0 + (dz * l * i) / n; top.push([x, clamp(land.h(x + rx * out, z + rz * out) + extra, y + min, y + max), z]); }
  for (let i = 0; i < n; i++) { const p = top[i], q = top[i + 1], s0 = (l * i) / n, s1 = (l * (i + 1)) / n, P = [p[0] + rx * thick, p[1], p[2] + rz * thick], Q = [q[0] + rx * thick, q[1], q[2] + rz * thick]; b.quad([q[0], y - 0.3, q[2]], [p[0], y - 0.3, p[2]], p, q, o, [[-s1, 0], [-s0, 0], [-s0, p[1] - y], [-s1, q[1] - y]]); b.quad(q, p, P, Q, cap); b.quad([P[0], y - 0.3, P[2]], [Q[0], y - 0.3, Q[2]], Q, P, o); b.ghost(() => b.bar([p, q], 0.06, cap, 5)); }
  // The ground dips right behind the wall. Fill that up to the top, or you fall in there and end up behind the wall.
  if (hill) {
    const S = top.map((p) => [p[0], p[2], p[1]]), end = (p, k, m) => { const x = p[0] + dx * m * k, z = p[2] + dz * m * k; return [x, z, Math.max(y + min, land.h(x + rx * out, z + rz * out) + extra)]; };
    if (more[0]) S.unshift(end(top[0], -1, more[0])); if (more[1]) S.push(end(top[n], 1, more[1]));
    const R = S.map(([x, z, h]) => { const e = out + 0.7, X = x + rx * e, Z = z + rz * e; return [[x + rx * 0.02, h - 0.012, z + rz * 0.02], [X, land.h(X, Z) - 0.06, Z], [X + rx * 0.5, land.h(X, Z) - 1.6, Z + rz * 0.5]]; });
    for (let i = 0; i < R.length - 1; i++) for (const k of [0, 1]) { const Q = [R[i + 1][k], R[i][k], R[i][k + 1], R[i + 1][k + 1]]; b.quad(...Q, hill, Q.map((q) => [q[0], q[2]])); }
    // (a hair further in than the edge: the land has its own side there)
    b.both(() => { for (const [e, k] of [[R[0], 0.012], [R[R.length - 1], -0.012]]) { const [a, c] = e.map((q) => [q[0] + dx * k, q[1], q[2] + dz * k]); b.quad([a[0], y - 0.3, a[2]], [c[0], Math.min(y, c[1]) - 0.3, c[2]], c, a, hill); } });
  }
  return top;
}
