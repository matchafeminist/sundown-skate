// The gator of GATOR (Bathing Gator): its head, its bubble letters and the camo it hides in. All drawn here, nothing is copied.
import * as THREE from 'three';
import { TAU, rng } from '../util.js';

// Its head from the side, about 200 wide and 120 high, looking to the right. One soft line, like it is made of water
const HEAD_D = 'M-88 42C-102 8-88-16-66-20C-64-48-42-60-22-51C-6-44-4-28 6-22C24-14 42-14 58-21C64-40 90-40 96-21C110-8 110 26 88 38C60 50 18 46-14 56C-44 66-76 64-88 42Z';
const MOUTH = 'M100 9C82 21 68 5 50 14C32 24 18 10 0 19C-16 27-34 22-40 5', TEETH = [[84, 14, 1], [60, 11, 0.8], [30, 17, 1], [4, 18, 0.8]];
const stroke = (g, d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const dot = (g, x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
// a = the gator, b = its eye, mouth and teeth. foam = a cap of bubbles on its head
export function gator(g, x, y, s, a, b, foam = false, turn = 0, flip = 1) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s * flip, s); g.fillStyle = a; g.fill(new Path2D(HEAD_D));
  stroke(g, MOUTH, b, 6); for (const [tx, ty, k] of TEETH) { g.fillStyle = b; g.beginPath(); g.moveTo(tx - 7 * k, ty); g.quadraticCurveTo(tx - 1, ty + 19 * k, tx + 1, ty + 19 * k); g.quadraticCurveTo(tx + 3, ty + 17 * k, tx + 7 * k, ty); g.fill(); }
  dot(g, -30, -28, 14, b); dot(g, -26, -28, 4.6, a, 11); dot(g, 82, -20, 4.5, b, 3.4); for (const [px, py, r] of [[-66, 6, 5], [-74, 24, 4], [-54, 22, 4], [-60, 40, 3.5]]) dot(g, px, py, r, b);
  if (foam) { for (const [px, py, r] of [[-84, -22, 17], [-66, -40, 20], [-46, -58, 17], [-90, -44, 11], [-68, -64, 14]]) { dot(g, px, py, r + 4.5, b); dot(g, px, py, r, a); } for (const [px, py, r] of [[-72, -45, 5], [-51, -63, 4], [-89, -27, 4]]) dot(g, px, py, r, b); for (const [px, py, r] of [[-22, -84, 9], [-44, -92, 5], [2, -70, 5.5], [24, -52, 4]]) { g.strokeStyle = a; g.lineWidth = 3.4; g.beginPath(); g.arc(px, py, r, 0, TAU); g.stroke(); } }
  g.restore();
}
// Waves under it, w wide
export function waves(g, x, y, w, c, n = 5, h = 9, lw = 9) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, q = x + (u - 0.5) * w, z = y + Math.sin(u * TAU * n) * h * Math.sin(u * Math.PI) ** 0.4; if (i) g.lineTo(q, z); else g.moveTo(q, z); } g.stroke(); }
// Fat, soft letters
const ABC = { G: 'M76 28C62 6 16 10 15 50C14 94 74 96 78 60C68 57 58 57 50 60', A: 'M13 88C24 62 34 14 50 13C66 14 76 62 87 88M33 65C44 60 56 60 67 65', T: 'M10 20C34 10 64 10 90 19M50 17C45 42 54 64 48 88', O: 'M50 13C12 13 10 88 50 88C90 88 88 13 50 13Z', R: 'M22 88C27 62 17 40 24 15C62 3 92 24 74 45C64 56 44 55 28 53C48 58 60 78 84 86' };
// bend > 0 = an arch. s = how high a letter is
export function bubbles(g, t, x, y, s, a, w = 24, bend = 0, gap = 1.02) {
  const L = [...t], k = s / 100; L.forEach((q, i) => { const u = i - (L.length - 1) / 2; g.save(); g.translate(x + u * s * gap, y + bend * u * u + (bend ? 0 : Math.sin(i * 2.1) * s * 0.05)); g.rotate(bend ? Math.atan((2 * bend * u) / (s * gap)) : Math.sin(i * 1.7 + 0.6) * 0.07); g.scale(k, k); g.translate(-50, -50); stroke(g, ABC[q], a, w); g.restore(); });
}

// The camo: soft shapes that run into each other like water, with gators swimming between them.
// Painted once, softened, and cut sharp again by the drawing code: that is what makes the edges flow. It repeats without a seam.
// red = the middle color, green = the dark color, blue = the darkest one
const N = 512;
function soften(D, ch, r) {
  const A = new Float32Array(N * N), B = new Float32Array(N * N); for (let i = 0; i < N * N; i++) A[i] = D[i * 4 + ch]; const w = 2 * r + 1, M = N - 1;
  for (let p = 0; p < 2; p++) { for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x <= r; x++) s += A[y * N + (x & M)]; for (let x = 0; x < N; x++) { B[y * N + x] = s / w; s += A[y * N + ((x + r + 1) & M)] - A[y * N + ((x - r) & M)]; } } for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y <= r; y++) s += B[(y & M) * N + x]; for (let y = 0; y < N; y++) { A[y * N + x] = s / w; s += B[((y + r + 1) & M) * N + x] - B[((y - r) & M) * N + x]; } } }
  return A;
}
let tex = null;
export function camoTex() {
  if (tex) return tex; const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(29), W = '#fff', K = '#000';
  // every shape is painted nine times, so what leaves on one side comes back on the other
  const all = (f) => { for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) { g.save(); g.translate(x, y); f(); g.restore(); } }, clear = () => { g.fillStyle = K; g.fillRect(0, 0, N, N); }, take = (rad) => soften(g.getImageData(0, 0, N, N).data, 0, rad);
  // a puddle: a few round spots along a bent line
  const puddle = (x, y, s) => { const a = r() * TAU, b = (r() - 0.5) * 2.4, n = 4 + Math.floor(r() * 4), L = []; let px = x, py = y, q = a; for (let i = 0; i < n; i++) { L.push([px, py, s * (0.5 + r() * 0.75)]); px += Math.cos(q) * s * 1.05; py += Math.sin(q) * s * 1.05; q += b * 0.8 * Math.cos(i * 1.3); } all(() => { for (const [u, v, k] of L) dot(g, u, v, k, W); g.strokeStyle = W; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s * 0.7; g.beginPath(); L.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.stroke(); }); };
  const spots = (n, s0, s1) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) puddle(((i + 0.2 + r() * 0.6) / n) * N, ((j + 0.2 + r() * 0.6) / n) * N, s0 + r() * (s1 - s0)); };
  clear(); spots(5, 24, 40); const mid = take(10); clear(); spots(4, 13, 22);
  // the gators: big ones in the dark color, small ones in the darkest
  const BIG = [[118, 96, 0.78, -0.25, 1], [372, 168, 0.82, 0.3, -1], [150, 338, 0.8, 0.5, -1], [398, 418, 0.76, -0.4, 1]], SMALL = [[262, 40, 0.42, 0.5, 1], [28, 226, 0.44, -0.6, -1], [262, 262, 0.46, -0.2, 1], [268, 470, 0.42, 0.9, -1], [498, 292, 0.4, 0.2, 1]];
  for (const [x, y] of BIG) all(() => dot(g, x, y, 104, K, 74)); for (const [x, y] of SMALL) all(() => dot(g, x, y, 54, K, 40)); const flow = take(7); clear(); for (const [x, y, s, a, f] of BIG) all(() => gator(g, x, y, s, W, K, false, a, f)); const dark = take(2);
  clear(); for (const [x, y, s, a, f] of SMALL) all(() => gator(g, x, y, s, W, K, false, a, f)); const deep = take(1);
  const D = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { D[i * 4] = mid[i]; D[i * 4 + 1] = Math.max(dark[i], flow[i]); D[i * 4 + 2] = deep[i]; D[i * 4 + 3] = 255; }
  tex = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true; return tex;
}