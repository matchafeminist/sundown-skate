// The skatepark kit: ramps, bowls, ledges, stairs and rails. All sizes are in meters and follow real parks.
// Every piece is made around (0, 0, 0). Ramps climb towards -z, so you ride them facing -z. Turn them with b.at().
import { V, TAU, PI, DEG } from '../util.js';
import { PAT, FEEL, paint, around, tint } from './build.js';

export const METAL = paint('#b9b4c6', { p: PAT.metal, g: 0.75, feel: FEEL.metal });
export const COPING = paint('#8d879f', { p: PAT.metal, g: 0.8, feel: FEEL.metal });
export const POOLSTONE = paint('#fff1e4', { p: PAT.plain, g: 0.25 });
export const wood = (c = '#d9a878', d = '#b98558') => paint(c, { d, p: PAT.wood, feel: FEEL.wood, g: 0.16 });
export const crete = (c = '#d8c6c4', o = {}) => paint(c, { p: PAT.concrete, g: 0.12, ...o });

// ---- side views: [distance, height, and which way the surface faces] -----------------------------
// A round transition, like a slice of a pipe. h above r adds a straight up part (vert).
export const curve = (h, r, n = 0) => {
  const top = Math.min(1, h / r), a1 = Math.acos(1 - top), k = n || Math.max(5, Math.ceil(a1 * r / 0.3)), P = [];
  for (let i = 0; i <= k; i++) { const a = (a1 * i) / k; P.push([Math.sin(a) * r, r - Math.cos(a) * r, -Math.sin(a), Math.cos(a)]); }
  if (h > r + 0.01) P.push([r, h, -1, 0]);
  return P;
};
// A flat slope with a soft start, so wheels do not trip over the corner.
export const slope = (h, len, soft = 0.7) => {
  const a = Math.atan2(h, len), n = 4, P = [], s = Math.min(soft, len * 0.4), R = s / Math.tan(a / 2);
  for (let i = 0; i <= n; i++) { const b = (a * i) / n; P.push([-s + Math.sin(b) * R, R - Math.cos(b) * R, -Math.sin(b), Math.cos(b)]); }
  P.push([len, h, -Math.sin(a), Math.cos(a)]);
  return P;
};
// A jump ramp: curves up to the given angle.
export const kick = (h, deg) => { const a = deg * DEG, r = h / (1 - Math.cos(a)), n = Math.max(5, Math.ceil(a * r / 0.35)), P = []; for (let i = 0; i <= n; i++) { const b = (a * i) / n; P.push([Math.sin(b) * r, r - Math.cos(b) * r, -Math.sin(b), Math.cos(b)]); } return P; };
// A roll-in: steep start at the top, smooth at the bottom.
export const rollin = (h, deg, r = 6) => {
  const a = deg * DEG, y1 = r - Math.cos(a) * r, x1 = Math.sin(a) * r, P = [], n = Math.ceil(a * r / 0.5), rt = Math.min(2.5, h * 0.2), yt = h - (rt - Math.cos(a) * rt), xt = x1 + (yt - y1) / Math.tan(a);
  for (let i = 0; i <= n; i++) { const b = (a * i) / n; P.push([Math.sin(b) * r, r - Math.cos(b) * r, -Math.sin(b), Math.cos(b)]); }
  const m = 5; for (let i = 0; i <= m; i++) { const b = a * (1 - i / m), cx = xt + Math.sin(a) * rt; P.push([cx - Math.sin(b) * rt, h - rt + Math.cos(b) * rt, -Math.sin(b), Math.cos(b)]); }
  return P;
};
// The color of rails. Every park sets its own.
export const style = { rail: METAL, edge: null, cope: null }; // colors that change from park to park
export const reach = (prof) => prof[prof.length - 1][0];
export const rise = (prof) => prof[prof.length - 1][1];

// ---- ramps along any path ------------------------------------------------------------------------
// path = where the ramp starts on the floor. deck = how deep the platform behind it is. Used by almost everything below.
export function ramp(b, path, prof, { surf = crete(), side = crete('#a596a6'), deck = 1.2, top = null, coping = true, base = -0.3, closed = false, ends = true, back = true, name = '' } = {}) {
  const L = reach(prof), h = rise(prof), n = prof.length;
  b.sweep(prof, path, surf, closed);
  const lip = path.map(([x, z, rx, rz, , y = 0]) => [x + rx * L, y + h, z + rz * L]);
  const nd = prof[n - 1][2];
  if (coping) {
    b.ghost(() => b.bar(closed ? [...lip, lip[0]] : lip, 0.035, style.cope || COPING, 6)); // only for looks: wheels must not balance on it
    const c = path[Math.floor(path.length / 2)];
    b.rail(lip.map(([x, y, z]) => [x, y + 0.012, z]), 'coping', { closed, r: 0.03, out: [-c[2], 0, -c[3]], name, steep: -nd });
  }
  if (deck > 0) b.sweep([[L, h, 0, 1], [L + deck, h, 0, 1]], path, top || surf, closed);
  if (back) b.sweep([[L + deck, h, 1, 0], [L + deck, base, 1, 0]], path, side, closed);
  if (!closed && ends) for (const [i, dir] of [[0, -1], [path.length - 1, 1]]) {
    const [x, z, rx, rz, , y = 0] = path[i], tx = -rz * dir, tz = rx * dir; // along the path, pointing outwards
    const pr = [...prof.map((q) => [q[0], q[1]]), ...(deck > 0 ? [[L + deck, h]] : [])], P = [], T = [], U = [];
    pr.forEach(([d, yy]) => { P.push([x + rx * d, y + base, z + rz * d], [x + rx * d, y + yy, z + rz * d]); U.push([d, base], [d, yy]); });
    const chk = path[i === 0 ? 1 : path.length - 2], ox = x - chk[0], oz = z - chk[1], fl = ox * tx + oz * tz < 0 ? -1 : 1, N = P.map(() => [tx * fl, 0, tz * fl]);
    for (let k = 0; k < pr.length - 1; k++) { const a = k * 2; for (const t of [[a, a + 2, a + 3], [a, a + 3, a + 1]]) { const g = V.cross(V.sub(P[t[1]], P[t[0]]), V.sub(P[t[2]], P[t[0]])); T.push(V.dot(g, N[0]) >= 0 ? t : [t[0], t[2], t[1]]); } }
    b.mesh(P, N, U, T, side);
  }
  return b;
}
// A straight path w meters wide.
export const line = (w, step = 3) => { const n = Math.max(1, Math.round(w / step)), P = []; for (let i = 0; i <= n; i++) P.push([-w / 2 + (w * i) / n, 0, 0, -1, (w * i) / n, 0]); return P; };

export const quarter = (b, w, h, r, o = {}) => ramp(b, line(w), curve(h, r), o);
export const bank = (b, w, h, len, o = {}) => ramp(b, line(w), slope(h, len), { coping: false, ...o });
export const kicker = (b, w, h, deg = 28, o = {}) => ramp(b, line(w), kick(h, deg), { deck: 0, coping: false, ...o });
// Two ramps facing each other. The middle of the flat part is at 0, 0, 0.
export function halfpipe(b, w, h, r, flat, o = {}) {
  for (const s of [0, PI]) b.at(0, 0, 0, s, () => b.at(0, 0, -flat / 2, 0, () => quarter(b, w, h, r, o)));
  if (!o.noFloor) b.quad([-w / 2, 0.012, flat / 2], [w / 2, 0.012, flat / 2], [w / 2, 0.012, -flat / 2], [-w / 2, 0.012, -flat / 2], o.floor || o.surf || crete());
  return b;
}
// Two ramps back to back: jump over from one to the other.
export function spine(b, w, h, r, o = {}) {
  const L = reach(curve(h, r));
  for (const s of [0, PI]) b.at(0, 0, 0, s, () => b.at(0, 0, L, 0, () => ramp(b, line(w), curve(h, r), { ...o, deck: 0, back: false, coping: s === 0 })));
  return b;
}
// A round hill with a flat top you can ride up from every side.
export function volcano(b, r0, h, len, o = {}) {
  const n = 28, P = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; P.push([Math.cos(a) * (r0 + len), Math.sin(a) * (r0 + len), -Math.cos(a), -Math.sin(a), a * (r0 + len), 0]); }
  const S = slope(h, len, 0.8); b.sweep(S, P, o.surf || crete(), true); b.disc(0, h, 0, r0, o.top || o.surf || crete(), n);
  const E = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; E.push([Math.cos(a) * r0, h + 0.012, Math.sin(a) * r0]); }
  b.ghost(() => b.bar([...E, E[0]], 0.03, style.cope || COPING, 5)); b.rail(E, 'coping', { closed: true, out: [0, 1, 0], name: o.name });
  return b;
}
// Slopes on all four sides. w and d are the size of the flat top.
export function pyramid(b, w, d, h, run, { surf = crete(), top = null } = {}) {
  const x = w / 2, z = d / 2, X = x + run, Z = z + run;
  b.quad([-X, 0, Z], [X, 0, Z], [x, h, z], [-x, h, z], surf); b.quad([X, 0, -Z], [-X, 0, -Z], [-x, h, -z], [x, h, -z], surf);
  b.quad([X, 0, Z], [X, 0, -Z], [x, h, -z], [x, h, z], surf); b.quad([-X, 0, -Z], [-X, 0, Z], [-x, h, z], [-x, h, -z], surf);
  b.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], top || surf);
  return b;
}
// A smooth bump to pump over. Lies along z.
export function bump(b, w, h, len, o = {}) {
  const P = [], n = 14; for (let i = 0; i <= n; i++) { const t = i / n, z = (t - 0.5) * len, y = h * (0.5 - 0.5 * Math.cos(t * TAU)), g = (h * Math.sin(t * TAU) * PI) / len, l = Math.hypot(1, g); P.push([z, y, -g / l, 1 / l]); }
  const path = [[-w / 2, 0, 0, 1, 0, 0], [w / 2, 0, 0, 1, w, 0]]; b.sweep(P, path, o.surf || crete());
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], x = (s * w) / 2; s > 0 ? b.mesh([[x, -0.1, p[0]], [x, p[1], p[0]], [x, q[1], q[0]], [x, -0.1, q[0]]], Array(4).fill([1, 0, 0]), [[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 1, 2], [0, 2, 3]].map((t) => t), o.side || crete('#a596a6')) : b.mesh([[x, -0.1, q[0]], [x, q[1], q[0]], [x, p[1], p[0]], [x, -0.1, p[0]]], Array(4).fill([-1, 0, 0]), [[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 1, 2], [0, 2, 3]], o.side || crete('#a596a6')); }
  return b;
}
// A grid you can shape with a function: y = f(x, z). For pump tracks, waves and hills.
export function sheet(b, x0, z0, x1, z1, step, f, o, skip) {
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, e = 0.05;
  const id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), P = [], N = [], U = [], T = [];
  const v = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { const x = x0 + i * dx, z = z0 + j * dz; id[k] = P.length; P.push([x, f(x, z), z]); N.push(V.norm([f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)])); U.push([x, z]); } return id[k]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (skip && skip(x0 + (i + 0.5) * dx, z0 + (j + 0.5) * dz, dx, dz)) continue;
    const a = v(i, j), c = v(i + 1, j), d = v(i + 1, j + 1), g = v(i, j + 1); if (Math.abs(P[a][1] - P[d][1]) < Math.abs(P[c][1] - P[g][1])) T.push([a, g, d], [a, d, c]); else T.push([a, g, c], [c, g, d]);
  }
  return b.mesh(P, N, U, T, typeof o === 'function' ? { ...paint('#ffffff'), ...o(0, 0), cf: (q) => o(q[0], q[2]).c } : o);
}

// ---- bowls and pools ---------------------------------------------------------------------------------
// outline: the edge, as a list of [x, z]. r: how round the walls are. depth: a number, or a function of (x, z).
// Cut the same outline out of the floor around it with b.flat(floor, [outline], ...).
export function bowl(b, outline, { r = 2.4, depth = 2.4, surf = crete(), floor = null, tile = null, stone = POOLSTONE, name = '' } = {}) {
  const D = typeof depth === 'function' ? depth : () => depth, path = around(outline), m = 9, n = path.length, P = [], N = [], U = [], P2 = [], N2 = [], U2 = [], ring = [], T = [], T2 = [];
  for (const [x, z, rx, rz, s] of path) {
    // Find where this wall meets the floor, then how deep it is there.
    let dd = D(x + rx * r * 0.7, z + rz * r * 0.7); const wide = (q) => (q >= r ? r : r * Math.cos(Math.asin(1 - q / r))); dd = D(x + rx * wide(dd), z + rz * wide(dd));
    const b0 = dd >= r ? 0 : Math.asin(1 - dd / r), vert = Math.max(0, dd - r), off = r - r * Math.cos(b0), W = r * Math.cos(b0), band = tile ? 0.16 : 0;
    const at = (d, y, nd, ny, u, A) => { A[0].push([x + rx * d, y, z + rz * d]); A[1].push(V.norm([rx * nd, ny, rz * nd])); A[2].push([s, u]); };
    const down = []; // walk down the wall
    if (vert > 0) { const k = Math.max(1, Math.round(vert / 0.5)); for (let i = 0; i < k; i++) down.push([0, (-vert * i) / k, 1, 0]); }
    const kk = m; for (let i = 0; i <= kk; i++) { const a = b0 + ((PI / 2 - b0) * i) / kk; down.push([r - r * Math.cos(a) - off, -vert - r * Math.sin(a) + r * Math.sin(b0), Math.cos(a), Math.sin(a)]); }
    // Same number of points on every wall, spread evenly.
    const at2 = [0]; for (let i = 1; i < down.length; i++) at2.push(at2[i - 1] + Math.hypot(down[i][0] - down[i - 1][0], down[i][1] - down[i - 1][1]));
    const total = at2[at2.length - 1], pick = (u) => { let i = 0; while (i < at2.length - 2 && at2[i + 1] < u) i++; const t = (u - at2[i]) / (at2[i + 1] - at2[i] || 1), p = down[i], q = down[i + 1]; return p.map((v, k) => v + (q[k] - v) * t); };
    if (tile) for (const u of [0, band]) at(...pick(u), u, [P2, N2, U2]);
    for (let i = 0; i <= m + 3; i++) { const u = band + ((total - band) * i) / (m + 3); at(...pick(u), u, [P, N, U]); }
    ring.push([x + rx * W, z + rz * W]);
  }
  const tie = (A, B, Nn, k, tt) => { for (let j = 0; j < n; j++) for (let i = 0; i < k - 1; i++) { const a = j * k + i, c = ((j + 1) % n) * k + i; for (const t of [[a, c, c + 1], [a, c + 1, a + 1]]) { const g = V.cross(V.sub(A[t[1]], A[t[0]]), V.sub(A[t[2]], A[t[0]])); if (V.len(g) < 1e-9) continue; tt.push(V.dot(g, Nn[t[0]]) >= 0 ? t : [t[0], t[2], t[1]]); } } };
  tie(P, U, N, m + 4, T); b.mesh(P, N, U, T, surf);
  if (tile) { tie(P2, U2, N2, 2, T2); b.mesh(P2, N2, U2, T2, tile); }
  // The floor, cut into strips so it can slope.
  const xs = ring.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), step = typeof depth === 'function' ? 0.8 : 1e9, k = Math.max(1, Math.ceil((x1 - x0) / step)), e = 0.05;
  for (let i = 0; i < k; i++) {
    const A = x0 + ((x1 - x0) * i) / k, B = x0 + ((x1 - x0) * (i + 1)) / k, cell = k === 1 ? ring : clip(ring, A, B); if (cell.length < 3) continue;
    const nn = (x, z) => V.norm([D(x + e, z) - D(x - e, z), 2 * e, D(x, z + e) - D(x, z - e)]);
    b.flat(cell, [], (x, z) => -D(x, z), floor || surf, 1, typeof depth === 'function' ? nn : null);
  }
  const lip = path.map(([x, z]) => [x, 0, z]);
  b.ghost(() => b.bar([...lip, lip[0]].map(([x, , z]) => [x, 0.015, z]), 0.06, stone, 7));
  b.rail(lip.map(([x, , z]) => [x, 0.06, z]), 'coping', { closed: true, r: 0.02, out: [0, 1, 0], name });
  return b;
}
function clip(poly, x0, x1) {
  const cut = (p, keep, x) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], A = keep(a[0]), C = keep(c[0]); if (A) o.push(a); if (A !== C) { const t = (x - a[0]) / (c[0] - a[0]); o.push([x, a[1] + (c[1] - a[1]) * t]); } } return o; };
  return cut(cut(poly, (x) => x >= x0 - 1e-9, x0), (x) => x <= x1 + 1e-9, x1).filter((q, i, a) => { const p = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
}
// A round tunnel you can ride through and loop. Lies along z.
export function fullpipe(b, r, len, { surf = crete(), out = crete('#a596a6'), ribs = 0, gap = 0 } = {}) {
  const n = 32, P = [], O = [], g = gap / 2; for (let i = 0; i <= n; i++) { const a = PI + g + ((TAU - gap) * i) / n; P.push([Math.sin(a) * r, r - Math.cos(a) * r, -Math.sin(a), Math.cos(a)]); O.push([Math.sin(a) * (r + 0.2), r - Math.cos(a) * (r + 0.2), Math.sin(a), -Math.cos(a)]); }
  const m = Math.max(2, Math.round(len / 3)), path = []; for (let i = 0; i <= m; i++) path.push([0, -len / 2 + (len * i) / m, 1, 0, (len * i) / m, 0]);
  b.sweep(P, path, surf); b.sweep(O, path, out);
  for (const s of [-1, 1]) { const R = [], N = [], U = [], T = []; for (let i = 0; i <= n; i++) { R.push([P[i][0], P[i][1], (s * len) / 2], [O[i][0], O[i][1], (s * len) / 2]); N.push([0, 0, s], [0, 0, s]); U.push([0, i], [0.2, i]); } for (let i = 0; i < n; i++) for (const t of [[i * 2, i * 2 + 1, i * 2 + 3], [i * 2, i * 2 + 3, i * 2 + 2]]) { const q = V.cross(V.sub(R[t[1]], R[t[0]]), V.sub(R[t[2]], R[t[0]])); T.push(q[2] * s >= 0 ? t : [t[0], t[2], t[1]]); } b.mesh(R, N, U, T, out); }
  for (let i = 0; i < ribs; i++) b.ghost(() => { const z = -len / 2 + (len * (i + 0.5)) / ribs, q = []; for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU; q.push([Math.sin(a) * (r + 0.26), r - Math.cos(a) * (r + 0.26), z]); } b.bar(q, 0.1, METAL, 6); });
  return b;
}

// ---- street things -------------------------------------------------------------------------------------
// A long box to grind. Lies along x. edge = metal strip on the corners.
export function ledge(b, l, w, h, o = {}) {
  const c = o.surf || crete('#e9d9d2'), x = l / 2, z = w / 2;
  b.box(-x, 0, -z, x, h, z, { top: o.top || c, side: o.side || c });
  if (o.edge !== false) for (const s of [-1, 1]) b.ghost(() => b.box(-x - 0.004, h - 0.045, s * z - 0.04, x + 0.004, h + 0.004, s * z + 0.04, o.edge || style.edge || METAL));
  for (const s of [-1, 1]) b.rail([[-x, h, s * z], [x, h, s * z]], 'ledge', { out: [0, 0, s], name: o.name, feel: o.feel });
  return b;
}
export const pad = (b, l, w, h = 0.18, o = {}) => ledge(b, l, w, h, { name: 'Manual pad', ...o });
// Bars to grind. pts are [x, y, z] of the middle of the bar. ground(x, z) says where the posts end.
export function rail(b, pts, { r = 0.037, o = style.rail, posts = 2, ground = () => 0, name = '', square = false, easy = 0, id = '' } = {}) {
  b.ghost(() => {
    b.bar(pts, square ? r * 1.15 : r, o, square ? 4 : 8);
    if (posts > 0) { let s = 0, next = 0.25; const len = pts.reduce((a, q, i) => a + (i ? V.dist(q, pts[i - 1]) : 0), 0), gap = Math.max(posts, 0.8); for (let i = 1; i < pts.length; i++) { const d = V.dist(pts[i], pts[i - 1]); while (next <= s + d && next <= len) { const q = V.lerp(pts[i - 1], pts[i], (next - s) / d), y = ground(q[0], q[2]); if (q[1] - y > 0.05) b.tube(q[0], y, q[2], q[1] - y, r * 0.8, r * 0.8, o, 6, false); next += Math.min(gap, Math.max(0.5, len - 0.25 - next > 0.3 ? len - 0.25 - next : gap)); } s += d; } }
  });
  b.rail(pts, 'rail', { r, name, easy, id });
  return b;
}
export const flatbar = (b, l, h = 0.32, o = {}) => rail(b, [[-l / 2, h, 0], [l / 2, h, 0]], { name: 'Flat bar', ...o });
// Up and over like a rainbow.
export const rainbow = (b, l, h, o = {}) => { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([-l / 2 + l * t, 0.06 + Math.sin(t * PI) * h, 0]); } return rail(b, P, { name: 'Rainbow rail', ...o }); };
// Steps going down towards +z. They start at height 0 and end at -n * rise. Returns [length, drop].
export function stairs(b, n, w, { rise: ry = 0.16, run = 0.33, surf = crete('#e6d6d0'), side = null } = {}) {
  const len = n * run, drop = n * ry, x = w / 2;
  // the first step stands 5 mm in front of the wall behind it, so the two never shimmer
  for (let i = 0; i < n; i++) { const y = -(i + 1) * ry, z = i * run, q = i ? z : 0.005; b.quad([-x, y, q], [x, y, q], [x, y + ry, q], [-x, y + ry, q], side || surf); if (i < n - 1) b.quad([-x, y, z + run], [x, y, z + run], [x, y, z], [-x, y, z], surf); }
  return [len - run, drop];
}
// A sloped ledge next to stairs. From (0, 0, 0) down to (0, -drop, len).
export function hubba(b, len, drop, w = 0.45, h = 0.42, o = {}) {
  const c = o.surf || crete('#e9d9d2'), x = w / 2, e = 0.6, B = o.base ?? -drop - 0.2, S = [[-e, h], [0, h], [len, h - drop], [len + e, h - drop]];
  for (let i = 0; i < 3; i++) {
    const [z0, y0] = S[i], [z1, y1] = S[i + 1];
    b.quad([-x, y1, z1], [x, y1, z1], [x, y0, z0], [-x, y0, z0], c);
    b.quad([x, B, z1], [x, B, z0], [x, y0, z0], [x, y1, z1], c); b.quad([-x, B, z0], [-x, B, z1], [-x, y1, z1], [-x, y0, z0], c);
  }
  b.quad([x, B, S[0][0]], [-x, B, S[0][0]], [-x, h, S[0][0]], [x, h, S[0][0]], c); b.quad([-x, B, len + e], [x, B, len + e], [x, h - drop, len + e], [-x, h - drop, len + e], c);
  for (const s of [-1, 1]) { const pts = S.map(([z, y]) => [s * x, y, z]); b.ghost(() => b.bar(pts.map((q) => [q[0], q[1] - 0.012, q[2]]), 0.026, METAL, 5)); b.rail(pts, 'ledge', { out: [s, 0, 0], name: o.name || 'Hubba' }); }
  return b;
}
// A bench: seat to slide, or a picnic table to grind.
export function bench(b, l = 1.8, o = {}) {
  const c = o.surf || wood(), k = o.leg || paint('#7b6f86', { p: PAT.metal, g: 0.4, feel: FEEL.metal });
  b.box(-l / 2, 0.4, -0.22, l / 2, 0.46, 0.22, { top: c, side: c, bottom: c }); for (const s of [-1, 1]) b.box(s * (l / 2 - 0.2) - 0.04, 0, -0.18, s * (l / 2 - 0.2) + 0.04, 0.4, 0.18, k);
  for (const s of [-1, 1]) b.rail([[-l / 2, 0.46, s * 0.22], [l / 2, 0.46, s * 0.22]], 'ledge', { out: [0, 0, s], name: o.name || 'Bench', feel: FEEL.wood });
  return b;
}
export function table(b, l = 1.9, o = {}) {
  const c = o.surf || wood();
  b.box(-l / 2, 0.68, -0.36, l / 2, 0.74, 0.36, { top: c, side: c, bottom: c }); for (const s of [-1, 1]) { b.box(-l / 2, 0.38, s * 0.68 - 0.13, l / 2, 0.43, s * 0.68 + 0.13, { top: c, side: c, bottom: c }); b.box(s * (l / 2 - 0.3) - 0.05, 0, -0.62, s * (l / 2 - 0.3) + 0.05, 0.68, 0.62, c); }
  for (const s of [-1, 1]) { b.rail([[-l / 2, 0.74, s * 0.36], [l / 2, 0.74, s * 0.36]], 'ledge', { out: [0, 0, s], name: 'Picnic table', feel: FEEL.wood }); b.rail([[-l / 2, 0.43, s * 0.81], [l / 2, 0.43, s * 0.81]], 'ledge', { out: [0, 0, s], name: 'Picnic table', feel: FEEL.wood }); }
  return b;
}
// A wall to ride on, with a slope in front of it.
export function wallride(b, w, h, wallH, o = {}) { bank(b, w, h, h * 1.7, { deck: 0, back: false, ...o }); const L = h * 1.7, c = o.wall || crete('#e6b8b0'); b.box(-w / 2, -0.3, -L - 0.4, w / 2, h + wallH, -L, { top: o.cap || c, side: c }); b.rail([[-w / 2, h + wallH, -L], [w / 2, h + wallH, -L]], 'ledge', { out: [0, 0, 1], name: 'Wall top' }); return b; }
// A pole sticking out of the ground at an angle. Ollie into it and slide off the end.
export const polejam = (b, l = 2.2, h = 0.9, o = {}) => rail(b, [[0, 0.02, 0], [0, h, -Math.sqrt(l * l - h * h)]], { posts: 0, r: 0.045, name: 'Pole jam', ...o });
// A ledge that bends around a circle. From angle a0 to a1 in degrees.
export function arcLedge(b, r, a0, a1, w = 0.6, h = 0.42, o = {}) {
  const c = o.surf || crete('#e9d9d2'), n = Math.max(4, Math.ceil(((Math.abs(a1 - a0) * DEG) * r) / 0.5)), P = []; for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * DEG; P.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a), a * r, 0]); } const q = w / 2;
  b.sweep([[-q, 0, -1, 0], [-q, h, -1, 0]], P, c); b.sweep([[-q, h, 0, 1], [q, h, 0, 1]], P, c); b.sweep([[q, h, 1, 0], [q, 0, 1, 0]], P, c); for (const [i, s] of [[0, 1], [n, -1]]) { const [x, z, rx, rz] = P[i], t = V.norm([rz * s, 0, -rx * s]), A = [x - rx * q, 0, z - rz * q], B = [x + rx * q, 0, z + rz * q], k = V.dot(V.cross(V.sub(B, A), [0, 1, 0]), t) * Math.sign(a1 - a0) > 0; const [C, D] = k ? [A, B] : [B, A]; b.quad(C, D, [D[0], h, D[2]], [C[0], h, C[2]], c); }
  for (const s of [-1, 1]) { const E = P.map(([x, z, rx, rz]) => [x + rx * q * s, h, z + rz * q * s]); b.ghost(() => b.bar(E.map((e) => [e[0], h - 0.012, e[2]]), 0.026, METAL, 5)); b.rail(E, 'ledge', { name: o.name || 'Curved ledge' }); } return b;
}
export const crate = (b, s = 1.1, c = '#d3a070') => { const o = paint(c, { d: '#a97a55', p: PAT.planks, s: 1.4, feel: FEEL.wood }), e = paint('#a97a55', { p: PAT.wood, feel: FEEL.wood }); b.box(-s / 2, 0, -s / 2, s / 2, s, s / 2, o); b.ghost(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.box((x * s) / 2 - 0.05, 0, (z * s) / 2 - 0.05, (x * s) / 2 + 0.05, s + 0.01, (z * s) / 2 + 0.05, e); }); for (const q of [-1, 1]) b.rail([[-s / 2, s, (q * s) / 2], [s / 2, s, (q * s) / 2]], 'ledge', { out: [0, 0, q], name: 'Crate', feel: FEEL.wood }); return b; };
export function barrier(b, l = 2.4, o = {}) { // a road barrier with banked sides
  const c = o.surf || crete('#efe2da'), x = l / 2, S = [[0.3, 0], [0.3, 0.08], [0.14, 0.34], [0.09, 0.8]];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = [-x * s, S[i][1], S[i][0] * s], d = [x * s, S[i][1], S[i][0] * s], e = [x * s, S[i + 1][1], S[i + 1][0] * s], f = [-x * s, S[i + 1][1], S[i + 1][0] * s]; b.quad(a, d, e, f, c); }
  b.quad([-x, 0.8, 0.09], [x, 0.8, 0.09], [x, 0.8, -0.09], [-x, 0.8, -0.09], c);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = S[i], q = S[i + 1], X = x * s; b.quad([X, p[1], p[0] * s], [X, p[1], -p[0] * s], [X, q[1], -q[0] * s], [X, q[1], q[0] * s], c); }
  b.rail([[-x, 0.8, 0], [x, 0.8, 0]], 'ledge', { out: [0, 0, 1], name: 'Barrier' });
  return b;
}
export function hydrant(b, c = '#ff7d6b') { const o = paint(c, { g: 0.4 }); b.tube(0, 0, 0, 0.5, 0.13, 0.12, o, 10); b.tube(0, 0.5, 0, 0.14, 0.15, 0.05, o, 10); b.tube(0, 0.3, 0, 0.08, 0.17, 0.17, o, 10); b.posts.push({ p: b.p(0, 0.64, 0), name: 'Hydrant' }); return b; }
export { tint };
// The path of a ramp that goes around corners. pts: the line on the floor where the ramp starts. The ramp climbs to its right side.
// R: how round the corners are.
export function edge(pts, R = 3, step = 0.9) {
  const P = []; let s = 0; const put = (x, z, rx, rz) => { const l = P[P.length - 1]; if (l) { const d = Math.hypot(l[0] - x, l[1] - z), t = Math.abs(l[2] - rx) + Math.abs(l[3] - rz); if (d < 1e-4 && t < 1e-3) return; s += d; } P.push([x, z, rx, rz, s, 0]); };
  const D = []; for (let i = 0; i < pts.length - 1; i++) { const x = pts[i + 1][0] - pts[i][0], z = pts[i + 1][1] - pts[i][1], l = Math.hypot(x, z); D.push([x / l, z / l, l]); }
  let from = 0; for (let i = 0; i < D.length; i++) {
    const [dx, dz, l] = D[i], [x, z] = pts[i], n = D[i + 1]; let cut = 0, turn = 0; if (n) { turn = Math.atan2(dx * n[1] - dz * n[0], dx * n[0] + dz * n[1]); cut = Math.abs(Math.tan(turn / 2)) * R; }
    const to = l - cut, k = Math.max(1, Math.round((to - from) / step)); for (let j = 0; j <= k; j++) { const q = from + ((to - from) * j) / k; put(x + dx * q, z + dz * q, -dz, dx); }
    if (n) { const sg = Math.sign(turn), cx = x + dx * to - dz * sg * R, cz = z + dz * to + dx * sg * R, m = Math.max(3, Math.ceil((Math.abs(turn) * R) / 0.5)); for (let j = 1; j <= m; j++) { const a = (turn * j) / m, c = Math.cos(a), t = Math.sin(a), ex = dx * c - dz * t, ez = dx * t + dz * c; put(cx + ez * sg * R, cz - ex * sg * R, -ez, ex); } }
    from = cut;
  }
  return P;
}
// A concrete skirt around a pillar, so you can ride up against it.
export function skirt(b, w, h, r, o = {}) { const L = reach(curve(h, r)), q = w / 2 + L, pts = [[0, q], [-q, q], [-q, -q], [q, -q], [q, q], [0, q]], P = edge(pts, L * 0.98 + 0.02, 1.2); P.pop(); ramp(b, P, curve(h, r), { deck: 0.2, back: false, coping: false, closed: true, ...o }); return b; }
