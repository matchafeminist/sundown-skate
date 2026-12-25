// The pictures of the ballhog brands: Hogball, Slim Hommie, Number (E)ight and Drama Queen. All drawn here, nothing is copied.
// Every picture is 256 by 256. a = main color, b = the color of the cloth.
import { TAU, rng } from '../util.js';

const put = (g, d, c, s, w = 5) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const dot = (g, x, y, rx, c, ry = rx, t = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, t, 0, TAU); g.fill(); };
const TALL = '900 {}px Impact, "Arial Narrow", "Helvetica Neue", sans-serif', TYPE = '700 {}px "Courier New", monospace', SERIF = '700 {}px Georgia, "Times New Roman", serif', PEN = 'italic 700 {}px Georgia, serif';
const word = (g, t, x, y, s, c, f = TALL, w = 240) => { g.fillStyle = c; g.font = f.replace('{}', s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
// Letters on a bow. The ones at the sides are taller, like on old college shirts
const bow = (g, t, x, y, s, c, w, up = 16, f = TALL, line = null) => { const L = [...t]; g.font = f.replace('{}', s); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const W = L.map((q) => g.measureText(q).width), all = W.reduce((n, q) => n + q, 0), k = (w + W[0] / 2 + W[L.length - 1] / 2) / all; let at = -all / 2; L.forEach((q, i) => { const m = at + W[i] / 2, u = (m / all) * 2; at += W[i]; g.save(); g.translate(x + m * k, y); g.scale(Math.min(1, k), 1); g.scale(1, 1 + (up / s) * u * u); if (line) { g.strokeStyle = line; g.lineWidth = 9; g.strokeText(q, 0, 0); } g.fillStyle = c; g.fillText(q, 0, 0); g.restore(); }); };
// Rubs some ink off, like after fifty washes
const old = (g, n, seed) => { const r = rng(seed); g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 1.7, 0, TAU); g.fill(); } g.restore(); };
const star = (g, x, y, r, c, t = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = t + (i * TAU) / 10 - TAU / 4, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };

const ballOf = (g, x, y, r, c = '#e8772c', l = '#2a1710') => { g.save(); g.translate(x, y); g.scale(r / 40, r / 40); dot(g, 0, 0, 43, l); dot(g, 0, 0, 39, c); put(g, 'M-39 0H39M0-39V39M-29-26C-10-12-10 12-29 26M29-26C10-12 10 12 29 26', null, l, 3.6); g.restore(); };
// The boar, from the front, with a basketball it will not give back. About 200 wide and 210 high
export function hog(g, x, y, s, { fur = '#6a4a3a', dark = '#2a1710', skin = '#c98a72', tusk = '#f3e6c8', ball = true, eye = '#f7c23c' } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  put(g, 'M-58-52C-88-66-100-94-94-108C-72-104-46-90-36-70ZM58-52C88-66 100-94 94-108C72-104 46-90 36-70Z', fur, dark, 7); put(g, 'M-62-62C-78-72-86-88-84-96C-70-92-54-82-48-70ZM62-62C78-72 86-88 84-96C70-92 54-82 48-70Z', skin);
  // the head, with rough hair at the cheeks and on top
  put(g, 'M-14-100L-22-84L-34-92L-38-76L-54-72L-58-54L-74-44L-70-30L-88-14L-76-6L-90 14L-74 16L-80 36L-62 34L-58 54L-40 52L-24 70H24L40 52L58 54L62 34L80 36L74 16L90 14L76-6L88-14L70-30L74-44L58-54L54-72L38-76L34-92L22-84L14-100L4-86L0-108L-4-86Z', fur, dark, 7);
  put(g, 'M-10-78L-6-40M10-78L6-40M-62-10L-46-6M-64 10L-48 10M62-10L46-6M64 10L48 10', null, dark, 5);
  for (const q of [-1, 1]) { g.save(); g.scale(q, 1); put(g, 'M14-14L56-36L58-16Q36-2 20-4Z', eye, dark, 6); dot(g, 35, -15, 6.5, dark); put(g, 'M10-20L62-48', null, dark, 13); g.restore(); }
  if (ball) ballOf(g, 0, 82, 42);
  // the snout and the tusks
  put(g, 'M-44 24C-50 2-26-8 0-8C26-8 50 2 44 24C42 48 22 56 0 56C-22 56-42 48-44 24Z', skin, dark, 7); dot(g, -16, 22, 8, dark, 12, 0.2); dot(g, 16, 22, 8, dark, 12, -0.2); put(g, 'M-26 2Q0-6 26 2', null, dark, 4);
  for (const q of [-1, 1]) { g.save(); g.scale(q, 1); put(g, 'M34 58C58 58 72 36 66 4C56 20 46 30 30 38Z', tusk, dark, 6); g.restore(); }
  g.restore();
}
// The same boar with one color only, for caps and small places
const hogInk = (g, x, y, s, a, b, ball = false) => hog(g, x, y, s, { fur: a, dark: b, skin: a, tusk: b === '#000000' ? '#ffffff' : a, eye: b, ball });

// A torn piece of a photo
const torn = (g, x, y, w, h, c, r, f) => { g.save(); g.translate(x, y); g.rotate(r); const R = rng(Math.round(x * 7 + y * 3 + w)), P = []; for (let i = 0; i <= 8; i++) P.push([-w / 2 + (w * i) / 8, -h / 2 + R() * 5]); for (let i = 1; i <= 8; i++) P.push([w / 2 - R() * 5, -h / 2 + (h * i) / 8]); for (let i = 1; i <= 8; i++) P.push([w / 2 - (w * i) / 8, h / 2 - R() * 5]); for (let i = 1; i < 8; i++) P.push([-w / 2 + R() * 5, h / 2 - (h * i) / 8]); g.beginPath(); for (const p of P) g.lineTo(...p); g.closePath(); g.fillStyle = c; g.fill(); g.clip(); if (f) f(g, w, h); g.restore(); };
// Photo dots, like in an old newspaper
const grain = (g, w, h, c, k = (x, y) => 1 - y) => { g.fillStyle = c; for (let y = 0; y < h; y += 5) for (let x = (y / 5) % 2 ? 2.5 : 0; x < w; x += 5) { const r = 2.7 * Math.max(0, k(x / w, y / h)); if (r > 0.3) { g.beginPath(); g.arc(x - w / 2, y - h / 2, r, 0, TAU); g.fill(); } } };
const eyePic = (g, x, y, s, iris, ink = '#17121c') => { g.save(); g.translate(x, y); g.scale(s, s); put(g, 'M-40 2C-22-22 18-24 40-2C20 18-20 20-40 2Z', '#f1ece4', ink, 5); dot(g, 0, -2, 14, iris); dot(g, 0, -2, 6, ink); dot(g, 5, -7, 3, '#ffffff'); put(g, 'M-40 0L-50-8M-26-14L-34-26M-6-20L-8-33M14-19L20-32M32-10L43-20', null, ink, 4); g.restore(); };

export const HOGS = {
  // Hogball
  hogtee: (g, a) => { bow(g, 'HOGBALL', 128, 62, 50, a, 184, 16); hog(g, 128, 142, 0.72); word(g, 'PASS? NEVER HEARD OF IT', 128, 244, 17, a, TALL, 200); old(g, 260, 4); },
  hogsmall: (g, a, b) => { void b; hog(g, 128, 124, 1.0, { ball: false }); word(g, 'HOGBALL', 128, 228, 46, a); },
  hogcap: (g, a, b) => hogInk(g, 128, 142, 1.12, a, b),
  hogback: (g, a) => { word(g, 'HOG', 128, 74, 132, a, TALL, 236); ballOf(g, 128, 150, 30); put(g, 'M10 150H86M170 150H246', null, a, 7); word(g, 'BALL', 128, 212, 92, a, TALL, 236); old(g, 500, 9); },
  blassic: (g, a, b) => { bow(g, 'BLASSIC', 128, 112, 66, a, 194, 26, TALL); put(g, 'M20 132H236', null, a, 6); word(g, 'NOT CLASSIC. BLASSIC.', 128, 152, 20, a, TALL, 214); hogInk(g, 128, 206, 0.36, a, b); old(g, 420, 11); },
  hogband: (g, a, b) => { void a; ballOf(g, 34, 128, 21, b, a); word(g, 'HOGBALL', 146, 131, 50, b, TALL, 172); },
  hogten: (g, a, b) => { word(g, 'NO PASS', 128, 36, 42, a, TALL, 200); g.font = TALL.replace('{}', 176); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = b; g.strokeText('01', 128, 152, 210); word(g, '01', 128, 152, 176, '#f3efe9', TALL, 210); },
  // Slim Hommie: thin letters from a rich school that does not exist
  hommie: (g, a) => { bow(g, 'SLIM HOMMIE', 128, 104, 40, a, 206, 12, SERIF); word(g, 'UNIVERSITÉ DU SKATE', 128, 134, 18, a, SERIF, 206); word(g, '2003', 128, 164, 30, a, SERIF); old(g, 520, 2); },
  hommiestar: (g, a) => { star(g, 128, 112, 84, a); word(g, 'SLIM HOMMIE', 128, 222, 32, a, SERIF, 230); },
  // Number (E)ight: a band that never was
  moptop: (g, a, b) => { void a; void b; const k = '#1b181d', p = '#b9b1a6'; g.save(); const R = rng(8); for (let i = 0; i < 34; i++) { const t = (i / 34) * TAU, r = 58 + R() * 16; dot(g, 128 + Math.cos(t) * r * 0.98, 92 + Math.sin(t) * r * 0.92, 15 + R() * 9, k); } dot(g, 128, 104, 47, p, 62); put(g, 'M76 96C74 40 104 34 128 34C152 34 182 40 180 96C172 78 160 74 152 84C146 72 136 70 128 82C120 70 110 72 104 84C96 74 84 78 76 96Z', k); put(g, 'M76 90H180V114H76Z', k); word(g, 'NOT TODAY', 128, 103, 17, p, TYPE, 92); put(g, 'M126 118L120 136H132M108 150C120 144 136 146 148 154', null, k, 5); put(g, 'M104 174L98 200H158L152 174Z', p); put(g, 'M62 206C82 184 104 186 110 184L128 204L146 184C152 186 174 184 194 206Z', k); g.restore(); word(g, 'WHO ASKED?', 128, 232, 31, k, TYPE, 210); old(g, 700, 5); },
  eight: (g, a) => { word(g, '(8)', 128, 124, 150, a, SERIF, 230); old(g, 300, 3); },
  eightskull: (g, a, b) => { put(g, 'M128 20C64 20 40 62 44 104C46 128 62 134 66 150L72 178H184L190 150C194 134 210 128 212 104C216 62 192 20 128 20Z', a); for (const q of [-1, 1]) { dot(g, 128 + q * 38, 100, 25, b, 28, q * 0.25); word(g, '8', 128 + q * 38, 102, 36, a, SERIF); } put(g, 'M128 126L116 148H140Z', b); put(g, 'M94 160V180M111 160V182M128 160V182M145 160V182M162 160V180', null, b, 5); word(g, 'NUMBER (E)IGHT', 128, 212, 30, a, SERIF, 236); word(g, 'LAST TOUR EVER, AGAIN', 128, 238, 15, a, TYPE, 230); old(g, 620, 7); },
  eightword: (g, a) => { word(g, 'number (e)ight', 128, 128, 34, a, TYPE, 236); old(g, 240, 6); },
  // Drama Queen: torn posters, stuck on top of each other
  collage: (g, a, b) => {
    void b; torn(g, 122, 78, 176, 118, '#c9b9a6', -0.05, (q, w, h) => { grain(q, w, h, '#3a2a30', (x, y) => 0.25 + 0.75 * Math.abs(x - 0.5) * 2 * (1 - y * 0.4)); dot(q, 4, 14, 36, '#e7d3c2', 46); put(q, 'M-44 18C-52-34-24-48 6-46C42-44 52-10 46 44C38 10 34-10 12-18C-10-20-28-8-32 44Z', '#17121c'); eyePic(q, -10, 10, 0.32, '#4a78c0'); eyePic(q, 19, 10, 0.32, '#4a78c0'); put(q, 'M-6 42Q5 34 16 42Q5 52-6 42Z', '#c4262c'); });
    torn(g, 176, 146, 116, 84, '#c4262c', 0.12, (q, w, h) => { grain(q, w, h, '#7a1420', (x) => x); star(q, 0, 0, 34, '#f1ece4', 0.2); }); torn(g, 74, 158, 116, 72, '#8fb0c9', -0.14, (q, w, h) => { grain(q, w, h, '#28324f', (x, y) => y); eyePic(q, 0, 0, 1.1, '#3f9a68'); });
    torn(g, 132, 214, 204, 50, '#f1ece4', -0.03, (q) => word(q, 'DRAMA QUEEN', 0, 3, 40, '#17121c', TALL, 184)); torn(g, 58, 34, 74, 24, '#f0c832', -0.2, (q) => word(q, 'SOLD OUT', 0, 2, 17, '#17121c', TALL, 62)); void a; old(g, 420, 12);
  },
  drama: (g, a) => { word(g, 'Drama', 118, 96, 88, a, PEN, 220); word(g, 'Queen', 142, 164, 88, a, PEN, 220); star(g, 222, 62, 20, a, 0.2); star(g, 34, 196, 15, a, -0.2); },
  dramaback: (g, a) => { ['CRY', 'SKATE', 'REPEAT'].forEach((t, i) => word(g, t, 128, 54 + i * 74, 76, a, TALL, 230)); old(g, 460, 13); },
  dramaleg: (g, a) => word(g, 'DRAMA QUEEN', 128, 128, 48, a, TALL, 244),
};
