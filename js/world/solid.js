// Feels the world: "what is under the wheels?", "did I hit a wall?", "is there a rail near me?"
import { V, clamp } from '../util.js';
import { FEEL } from './build.js';

const CELL = 2, RCELL = 4;
const BACK = -0.3; // surfaces that face down more than this have no solid back

export class Solid {
  constructor(b) {
    const n = this.count = b.cf.length;
    const P = this.P = Float32Array.from(b.cp), N = this.N = Float32Array.from(b.cn), G = this.G = new Float32Array(n * 3); this.F = Uint8Array.from(b.cf); this.thin = this.F.map((f) => (f === FEEL.mesh ? 1 : 0)); for (let i = 0; i < n; i++) if (this.thin[i]) this.F[i] = FEEL.wall; // fences: walls for you, air for the camera
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], ux = P[o + 3] - ax, uy = P[o + 4] - ay, uz = P[o + 5] - az, vx = P[o + 6] - ax, vy = P[o + 7] - ay, vz = P[o + 8] - az;
      let gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx; const l = Math.hypot(gx, gy, gz) || 1; G[i * 3] = gx / l; G[i * 3 + 1] = gy / l; G[i * 3 + 2] = gz / l;
      for (let k = 0; k < 9; k += 3) { const x = P[o + k], z = P[o + k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    }
    if (!n) x0 = x1 = z0 = z1 = 0;
    this.x0 = x0 - 1; this.z0 = z0 - 1; this.nx = Math.ceil((x1 - x0 + 2) / CELL) || 1; this.nz = Math.ceil((z1 - z0 + 2) / CELL) || 1;
    // Sort the triangles into squares, so we only look at the few that are close.
    const C = this.nx * this.nz, cnt = new Uint32Array(C + 1);
    const each = (i, f) => {
      const o = i * 9, ax = P[o], az = P[o + 2], bx = P[o + 3], bz = P[o + 5], cx = P[o + 6], cz = P[o + 8];
      const i0 = Math.floor((Math.min(ax, bx, cx) - 0.01 - this.x0) / CELL), i1 = Math.floor((Math.max(ax, bx, cx) + 0.01 - this.x0) / CELL), j0 = Math.floor((Math.min(az, bz, cz) - 0.01 - this.z0) / CELL), j1 = Math.floor((Math.max(az, bz, cz) + 0.01 - this.z0) / CELL);
      const big = (i1 - i0) * (j1 - j0) > 3, sg = Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) {
        if (big && sg) { // skip squares a big slanted triangle does not touch
          const mx = this.x0 + (q + 0.5) * CELL, mz = this.z0 + (j + 0.5) * CELL, R = CELL * 0.72;
          const e = (px, pz, qx, qz) => ((qx - px) * (mz - pz) - (qz - pz) * (mx - px)) * sg < -R * Math.hypot(qx - px, qz - pz);
          if (e(ax, az, bx, bz) || e(bx, bz, cx, cz) || e(cx, cz, ax, az)) continue;
        }
        f(j * this.nx + q);
      }
    };
    for (let i = 0; i < n; i++) each(i, (c) => { cnt[c + 1]++; });
    for (let i = 0; i < C; i++) cnt[i + 1] += cnt[i];
    this.start = cnt; this.items = new Uint32Array(cnt[C]); const at = cnt.slice(0, C);
    for (let i = 0; i < n; i++) each(i, (c) => { this.items[at[c]++] = i; });
    this.seen = new Uint32Array(n); this.stamp = 0;
    this.hit = { t: 0, x: 0, y: 0, z: 0, n: [0, 1, 0], g: [0, 1, 0], feel: 0, tri: -1 };
    this.touch = [];
    this.setRails(b.rails);
  }

  // Shoot a line. Things are solid from both sides, so nobody walks through a thin wall from behind or jumps up through a roof.
  // One exception: the inside of a bottom is never a floor.
  // through: fences do not count
  ray(ox, oy, oz, dx, dy, dz, max, through = false) {
    const { P, G, start, items, seen, nx, nz } = this, st = ++this.stamp; let best = max, tri = -1, bu = 0, bv = 0;
    let i = Math.floor((ox - this.x0) / CELL), j = Math.floor((oz - this.z0) / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e18, tz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e18;
    let mx = Math.abs(dx) > 1e-9 ? (this.x0 + (i + (dx > 0 ? 1 : 0)) * CELL - ox) / dx : 1e18, mz = Math.abs(dz) > 1e-9 ? (this.z0 + (j + (dz > 0 ? 1 : 0)) * CELL - oz) / dz : 1e18, t0 = 0;
    for (let g = 0; g < 400; g++) {
      if (i >= 0 && j >= 0 && i < nx && j < nz) {
        const c = j * nx + i;
        for (let k = start[c], e = start[c + 1]; k < e; k++) {
          const q = items[k]; if (seen[q] === st || (through && this.thin[q])) continue; seen[q] = st;
          const g3 = q * 3, dn = dx * G[g3] + dy * G[g3 + 1] + dz * G[g3 + 2]; if (dn > -1e-7 && (dn < 1e-7 || G[g3 + 1] < BACK)) continue;
          const o = q * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], t = ((ax - ox) * G[g3] + (ay - oy) * G[g3 + 1] + (az - oz) * G[g3 + 2]) / dn;
          if (t < 0 || t >= best) continue;
          const e1x = P[o + 3] - ax, e1y = P[o + 4] - ay, e1z = P[o + 5] - az, e2x = P[o + 6] - ax, e2y = P[o + 7] - ay, e2z = P[o + 8] - az;
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
          const wx = ox - ax, wy = oy - ay, wz = oz - az, u = (wx * px + wy * py + wz * pz) / det; if (u < -1e-4 || u > 1.0001) continue;
          const qx = wy * e1z - wz * e1y, qy = wz * e1x - wx * e1z, qz = wx * e1y - wy * e1x, v = (dx * qx + dy * qy + dz * qz) / det; if (v < -1e-4 || u + v > 1.0001) continue;
          best = t; tri = q; bu = u; bv = v;
        }
      }
      if (mx < mz) { t0 = mx; mx += tx; i += sx; } else { t0 = mz; mz += tz; j += sz; }
      if (t0 > best) break;
    }
    if (tri < 0) return null;
    const h = this.hit, N = this.N, o = tri * 9, w = 1 - bu - bv;
    let a = N[o] * w + N[o + 3] * bu + N[o + 6] * bv, b = N[o + 1] * w + N[o + 4] * bu + N[o + 7] * bv, c = N[o + 2] * w + N[o + 5] * bu + N[o + 8] * bv; const g3 = tri * 3, side = dx * G[g3] + dy * G[g3 + 1] + dz * G[g3 + 2] > 0 ? -1 : 1, l = (Math.hypot(a, b, c) || 1) * side;
    h.t = best; h.tri = tri; h.x = ox + dx * best; h.y = oy + dy * best; h.z = oz + dz * best; h.n = [a / l, b / l, c / l]; h.g = [G[g3] * side, G[g3 + 1] * side, G[g3 + 2] * side]; h.feel = this.F[tri];
    return h;
  }
  // Straight down: how high is the ground here?
  ground(x, y, z, max = 60) { return this.ray(x, y, z, 0, -1, 0, max); }
  // From a to b, is something in the way?
  between(a, b) { const d = V.sub(b, a), l = V.len(d); if (l < 1e-6) return null; return this.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l); }

  // Push a ball out of everything it touches. Moves c, and lists what it touched.
  push(c, r, passes = 3) {
    const { P, G, start, items, seen, nx, nz } = this, out = this.touch; out.length = 0;
    for (let pass = 0; pass < passes; pass++) {
      const st = ++this.stamp; let bd = r - 1e-5, bn = null, bt = -1;
      const i0 = Math.max(0, Math.floor((c[0] - r - this.x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((c[0] + r - this.x0) / CELL)), j0 = Math.max(0, Math.floor((c[2] - r - this.z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((c[2] + r - this.z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cc = j * nx + i;
        for (let k = start[cc], e = start[cc + 1]; k < e; k++) {
          const q = items[k]; if (seen[q] === st) continue; seen[q] = st;
          const g3 = q * 3, o = q * 9, d = (c[0] - P[o]) * G[g3] + (c[1] - P[o + 1]) * G[g3 + 1] + (c[2] - P[o + 2]) * G[g3 + 2];
          if (d < -r * 0.6) { // behind it: push back out on that side
            if (d <= -bd || G[g3 + 1] < BACK) continue; const w = near(c, P, o), dd = w[3]; if (dd >= bd) continue;
            bd = dd; bt = q; bn = [(c[0] - w[0]) / dd, (c[1] - w[1]) / dd, (c[2] - w[2]) / dd]; continue;
          }
          if (d >= bd) continue;
          const w = near(c, P, o), dd = w[3]; if (dd >= bd || (d < 0 && dd > 0.02 - d)) continue; /* next to it, not inside it */
          bd = dd; bt = q; bn = dd > 1e-4 && d > 0 ? [(c[0] - w[0]) / dd, (c[1] - w[1]) / dd, (c[2] - w[2]) / dd] : [G[g3], G[g3 + 1], G[g3 + 2]];
          if (d <= 0) bd = -dd;
        }
      }
      if (!bn) break;
      const m = r - bd; c[0] += bn[0] * m; c[1] += bn[1] * m; c[2] += bn[2] * m;
      out.push({ n: bn, d: m, feel: this.F[bt], tri: bt });
    }
    return out;
  }

  // ---- rails ----------------------------------------------------------------------------
  setRails(list) {
    this.rails = list.map((r, id) => {
      const pts = r.closed ? [...r.pts, r.pts[0]] : r.pts, at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + V.dist(pts[i], pts[i - 1]));
      return { ...r, pts, at, len: at[at.length - 1], idx: id };
    }).filter((r) => r.len > 0.3);
    this.rgrid = new Map(); this.rails.forEach((r, ri) => this.inGrid(r, ri));
  }
  inGrid(r, ri) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], x0 = Math.floor(Math.min(a[0], b[0]) / RCELL), x1 = Math.floor(Math.max(a[0], b[0]) / RCELL), z0 = Math.floor(Math.min(a[2], b[2]) / RCELL), z1 = Math.floor(Math.max(a[2], b[2]) / RCELL);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 4096 + z; if (!this.rgrid.has(k)) this.rgrid.set(k, []); this.rgrid.get(k).push(ri, i); }
    }
  }
  // One more rail for a while (the practice rail in the lessons), and away with it again
  addRail(r) { r.at = [0]; for (let i = 1; i < r.pts.length; i++) r.at.push(r.at[i - 1] + V.dist(r.pts[i], r.pts[i - 1])); r.len = r.at[r.at.length - 1]; this.rails.push(r); this.inGrid(r, this.rails.length - 1); return r; }
  dropRail(r) { const n = this.rails.indexOf(r); if (n < 0) return; this.rails.splice(n, 1); this.rgrid.clear(); this.rails.forEach((q, i) => this.inGrid(q, i)); }
  // The closest rail to point p (within R meters). ok(rail, spot, side) can say no.
  findRail(p, R, ok) {
    if (!(Math.abs(p[0]) < 9e3 && Math.abs(p[2]) < 9e3)) return null;
    let best = null; const x0 = Math.floor((p[0] - R) / RCELL), x1 = Math.floor((p[0] + R) / RCELL), z0 = Math.floor((p[2] - R) / RCELL), z1 = Math.floor((p[2] + R) / RCELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const L = this.rgrid.get(x * 4096 + z); if (!L) continue;
      for (let k = 0; k < L.length; k += 2) {
        const r = this.rails[L[k]], i = L[k + 1], a = r.pts[i], b = r.pts[i + 1], d = V.sub(b, a), l = V.len(d); if (l < 1e-5) continue;
        const t = clamp(V.dot(V.sub(p, a), d) / (l * l)), q = V.mad(a, d, t), D = V.dist(p, q); if (D > R || (best && D >= best.D)) continue;
        const c = { rail: r, s: r.at[i] + t * l, p: q, d: V.mul(d, 1 / l), D, i };
        if (!ok || ok(c)) best = c;
      }
    }
    return best;
  }
  // Does a body (a line from a to b, r thick) touch a rail? Gives the way out (n) and how far (d).
  bar(a, b, r, ok) {
    if (!(Math.abs(a[0]) < 9e3 && Math.abs(a[2]) < 9e3)) return null; let best = null; const m = 0.5, x0 = Math.floor((Math.min(a[0], b[0]) - m) / RCELL), x1 = Math.floor((Math.max(a[0], b[0]) + m) / RCELL), z0 = Math.floor((Math.min(a[2], b[2]) - m) / RCELL), z1 = Math.floor((Math.max(a[2], b[2]) + m) / RCELL), u = V.sub(b, a), uu = V.dot(u, u);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const L = this.rgrid.get(x * 4096 + z); if (!L) continue;
      for (let k = 0; k < L.length; k += 2) {
        const q = this.rails[L[k]]; if (q.kind !== 'rail' || (ok && !ok(q))) continue; const c = q.pts[L[k + 1]], w = V.sub(q.pts[L[k + 1] + 1], c), ww = V.dot(w, w); if (ww < 1e-8) continue;
        // the two closest spots on both lines
        const o = V.sub(a, c), uw = V.dot(u, w), uo = V.dot(u, o), wo = V.dot(w, o), D = uu * ww - uw * uw; let s = D > 1e-9 ? clamp((uw * wo - ww * uo) / D) : 0.5, t = clamp((uw * s + wo) / ww); s = clamp((uw * t - uo) / uu);
        const A = V.mad(a, u, s), B = V.mad(c, w, t), n = V.sub(A, B), l = V.len(n), R = r + (q.r || 0.03); if (l >= R || (best && R - l <= best.d)) continue; best = { n: l > 1e-4 ? V.mul(n, 1 / l) : [0, 0, 0], d: R - l, rail: q, p: B, s };
      }
    }
    return best;
  }
  // Where is the spot s meters along this rail?
  along(r, s) {
    if (r.closed) s = ((s % r.len) + r.len) % r.len;
    let i = 0, j = r.at.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (r.at[m] <= s) i = m; else j = m - 1; }
    const a = r.pts[i], b = r.pts[i + 1], l = r.at[i + 1] - r.at[i] || 1, t = clamp((s - r.at[i]) / l), d = V.mul(V.sub(b, a), 1 / l);
    return { p: V.lerp(a, b, t), d, i, s };
  }
}

// Closest point on a triangle: [x, y, z, distance]
const W = [0, 0, 0, 0];
function near(p, P, o) {
  const ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = p[0] - ax, apy = p[1] - ay, apz = p[2] - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const set = (x, y, z) => { W[0] = x; W[1] = y; W[2] = z; W[3] = Math.hypot(p[0] - x, p[1] - y, p[2] - z); return W; };
  if (d1 <= 0 && d2 <= 0) return set(ax, ay, az);
  const bpx = p[0] - bx, bpy = p[1] - by, bpz = p[2] - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return set(bx, by, bz);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1); return set(ax + abx * v, ay + aby * v, az + abz * v); }
  const cpx = p[0] - cx, cpy = p[1] - cy, cpz = p[2] - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return set(cx, cy, cz);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1); return set(ax + acx * w, ay + acy * w, az + acz * w); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1); return set(bx + (cx - bx) * w, by + (cy - by) * w, bz + (cz - bz) * w); }
  const m = 1 / (va + vb + vc || 1), v = vb * m, w = vc * m; return set(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w);
}
export { FEEL };
