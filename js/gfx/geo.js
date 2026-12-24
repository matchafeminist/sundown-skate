// Helpers for building chunky toy models out of simple shapes.
// Everything in the game is made this way, so there are no model files to load.
import * as THREE from 'three';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NM = new THREE.Matrix3();
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();

export class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; this.E = []; this.I = []; this.v = 0; }

  // c = color, c2 = color at the bottom (makes a gradient), e = how much it glows
  // cf = a function (x, y, z) that picks the color for each point
  add(g, { c = '#ffffff', c2 = null, cf = null, at = [0, 0, 0], r = [0, 0, 0], s = 1, e = 0 } = {}) {
    const sc = Array.isArray(s) ? s : [s, s, s];
    M.compose(A.set(...at), Q.setFromEuler(E.set(...r)), B.set(...sc));
    NM.getNormalMatrix(M);
    const p = g.attributes.position, n = g.attributes.normal, base = this.v;
    C.set(c); if (c2) C2.set(c2);
    let y0 = 0, y1 = 1;
    if (c2) { g.computeBoundingBox(); y0 = g.boundingBox.min.y; y1 = g.boundingBox.max.y; }
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i);
      if (cf) C.set(cf(A.x, A.y, A.z));
      const t = c2 ? (A.y - y0) / (y1 - y0 || 1) : 1;
      A.applyMatrix4(M); this.P.push(A.x, A.y, A.z);
      A.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); this.N.push(A.x, A.y, A.z);
      if (c2) this.C.push(C2.r + (C.r - C2.r) * t, C2.g + (C.g - C2.g) * t, C2.b + (C.b - C2.b) * t);
      else this.C.push(C.r, C.g, C.b);
      this.E.push(e);
    }
    this.v += p.count;
    const flip = sc[0] * sc[1] * sc[2] < 0;
    const idx = g.index ? g.index.array : null, cnt = idx ? idx.length : p.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, d = idx ? idx[i + 2] : i + 2;
      if (flip) this.I.push(base + a, base + d, base + b); else this.I.push(base + a, base + b, base + d);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(this.E, 1));
    g.setIndex(this.v > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    return g;
  }
}

export const ball = (r = 1, w = 18, h = 13) => new THREE.SphereGeometry(r, w, h);
export const pill = (r, len, cap = 6, seg = 12) => new THREE.CapsuleGeometry(r, len, cap, seg);
export const cyl = (top, bottom, h, seg = 12, open = false) => new THREE.CylinderGeometry(top, bottom, h, seg, 1, open);
export const ring = (r, tube, seg = 24, arc = Math.PI * 2, tseg = 8) => new THREE.TorusGeometry(r, tube, tseg, seg, arc);
// Spin an outline around the middle. Works out by itself which side is the outside.
export const lathe = (pts, seg = 16) => {
  const loop = [...pts, [0, pts[pts.length - 1][1]], [0, pts[0][1]]];
  let area = 0;
  loop.forEach(([x, y], i) => { const [a, b] = loop[(i + 1) % loop.length]; area += x * b - a * y; });
  if (area < 0) pts = [...pts].reverse();
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);
  return g;
};
export const tube = (pts, r, seg = 10, rad = 7) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad, false);

// Join points that sit in the same place, so bumpy shapes stay smooth.
export function weld(g) {
  const p = g.attributes.position, map = new Map(), P = [], I = [];
  const idx = g.index ? g.index.array : null, n = idx ? idx.length : p.count;
  for (let i = 0; i < n; i++) {
    const k = idx ? idx[i] : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const key = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`;
    let v = map.get(key);
    if (v === undefined) { v = P.length / 3; P.push(x, y, z); map.set(key, v); }
    I.push(v);
  }
  const J = [];
  for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]);
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setIndex(J);
  o.computeVertexNormals();
  return o;
}
// Push every point around with a function, then smooth it again.
export function bend(g, f) {
  const o = weld(g), p = o.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); }
  o.computeVertexNormals();
  return o;
}
export const ico = (r, d = 2) => weld(new THREE.IcosahedronGeometry(r, d));

// A box with soft rounded corners.
export function rbox(w, h, d, r = 0.06, seg = 3) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg * 2, seg * 2, seg * 2), p = g.attributes.position, n = g.attributes.normal;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    // Squeeze the grid so the extra detail sits in the corners.
    const f = (v) => { const a = Math.abs(v) * 2; return Math.sign(v) * (a > 0.999 ? 1 : a > 0.6 ? 0.8 + (a - 0.6) * 0.5 : a * 1.33); };
    const x = f(p.getX(i)) * (w / 2), y = f(p.getY(i)) * (h / 2), z = f(p.getZ(i)) * (d / 2);
    const cx = Math.max(-hx, Math.min(hx, x)), cy = Math.max(-hy, Math.min(hy, y)), cz = Math.max(-hz, Math.min(hz, z));
    let nx = x - cx, ny = y - cy, nz = z - cz;
    const L = Math.hypot(nx, ny, nz);
    if (L < 1e-5) { nx = n.getX(i); ny = n.getY(i); nz = n.getZ(i); p.setXYZ(i, x, y, z); } else { nx /= L; ny /= L; nz /= L; p.setXYZ(i, cx + nx * r, cy + ny * r, cz + nz * r); }
    n.setXYZ(i, nx, ny, nz);
  }
  return g;
}

// A curved leaf or feather shape, starting at the origin and drooping along +x.
export function leaf(len, wid, droop, lift = 0.3, seg = 7) {
  const P = [], I = [], N = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, x = len * t * (1 - droop * t * 0.25), y = lift * len * Math.sin(t * 2.2) - droop * len * t * t;
    const w = wid * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * (1 - t * 0.3) + 0.012;
    P.push(x, y - w * 0.3, -w, x, y, 0, x, y - w * 0.3, w);
    for (let k = 0; k < 3; k++) N.push(0, 1, 0);
    if (i < seg) { const a = i * 3; for (const k of [0, 1]) I.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
