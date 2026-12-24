// The pictures and words on clothes. Painted by code like the boards: g = the brush, a = main color, b = the color of the cloth.
// Every picture is 256 by 256. All brands, names and logos are made up. Never put a real one here: names of real brands are protected.
import { TAU, PI, rng } from '../util.js';
export const S = 256;

const F1 = '800 {}px Bricolage, "Arial Black", sans-serif', F2 = '700 {}px Inter, Arial, sans-serif', F3 = 'italic 700 {}px Georgia, serif';
const say = (g, t, x, y, s, c, f = F1, w = 240, al = 'center') => { g.fillStyle = c; g.font = f.replace('{}', s); g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const path = (g, d, c, s, w = 6) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const curve = (g, t, cx, cy, r, from, to, s, c, f = F1) => { g.font = f.replace('{}', s); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = [...t]; L.forEach((q, i) => { const a = from + ((to - from) * i) / (L.length - 1); g.save(); g.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r); g.rotate(a); g.fillText(q, 0, 0); g.restore(); }); };
// The rat of Curb Rat
const rat = (g, x, y, s, a, b) => { g.save(); g.translate(x, y); g.scale(s, s); path(g, 'M58 52C100 60 112 28 92 14', null, a, 8); for (const q of [-1, 1]) { circ(g, q * 44, -48, 32, a); circ(g, q * 44, -48, 18, b); } path(g, 'M0-62C52-62 66-20 50 14C38 40 18 62 0 66C-18 62-38 40-50 14C-66-20-52-62 0-62Z', a); for (const q of [-1, 1]) { path(g, `M${q * 10}-14L${q * 34}-26`, null, b, 7); circ(g, q * 22, -4, 8, b); } oval(g, 0, 50, 11, 8, b); path(g, 'M-8 66V80H8V66Z', b, a, 3); path(g, 'M20 44L52 38M20 52L54 54M-20 44L-52 38M-20 52L-54 54', null, a, 3); g.restore(); };
// The cloud of Moln ("moln" is Swedish for cloud)
const cloud = (g, x, y, s, a) => { g.save(); g.translate(x, y); g.scale(s, s); path(g, 'M-50 34C-78 34-80-4-52-8C-50-38-12-48 4-26C24-42 54-26 48-2C76 0 74 34 48 34Z', a); g.restore(); };
// The otter of Soggy Otter: round ears, a big nose and whiskers, just out of the water
const otter = (g, x, y, s, a, b) => { g.save(); g.translate(x, y); g.scale(s, s); for (const q of [-1, 1]) { circ(g, q * 50, -40, 17, a); circ(g, q * 50, -40, 8, b); } path(g, 'M0-60C44-60 66-32 66 2C66 38 38 60 0 60C-38 60-66 38-66 2C-66-32-44-60 0-60Z', a); oval(g, 0, 22, 40, 28, b); for (const q of [-1, 1]) { circ(g, q * 27, -14, 8, b); for (const k of [-1, 0, 1]) path(g, `M${q * 24} ${22 + k * 7}L${q * 78} ${20 + k * 17}`, null, k ? a : a, 3.5); } oval(g, 0, 10, 14, 9, a); path(g, 'M0 18V28M-14 30C-8 38-2 36 0 28C2 36 8 38 14 30', null, a, 4.5); path(g, 'M-12-58C-8-74 2-78 10-84C10-74 14-66 10-57Z', a); g.restore(); };
// The price sticker of Big Deal, a bit crooked
const sticker = (g, x, y, s, a, b, t = 'BIG DEAL', r = -0.07) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); path(g, 'M-104-34H82L112 0L82 34H-104Q-112 34-112 26V-26Q-112-34-104-34Z', a); const ink = parseInt(a.slice(1, 3), 16) * 0.3 + parseInt(a.slice(3, 5), 16) * 0.59 + parseInt(a.slice(5, 7), 16) * 0.11 < 90 ? '#f7f3ea' : b; circ(g, 84, 0, 7, ink); say(g, t, -14, 3, 46, ink, F1, 172); g.restore(); };
const F4 = '700 {}px "Helvetica Neue", Helvetica, Arial, sans-serif', F5 = '500 {}px "Helvetica Neue", Helvetica, Arial, sans-serif', F6 = '900 {}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
// Rubs some of the ink off, like after fifty washes
const worn = (g, n, seed = 3) => { const r = rng(seed); g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 1.9, 0, TAU); g.fill(); } g.restore(); };
const bus = (g, x, y, s, a, b) => { g.save(); g.translate(x, y); g.scale(s, s); box(g, -84, -44, 168, 82, 16, a); box(g, -72, -32, 36, 28, 5, b); box(g, -30, -32, 36, 28, 5, b); box(g, 12, -32, 60, 28, 5, b); box(g, -84, 6, 168, 7, 0, b); for (const q of [-46, 46]) { circ(g, q, 38, 18, a); circ(g, q, 38, 9, b); } circ(g, 74, 20, 5, b); g.restore(); };
const sunset = (g, x, y, r, a, b, c) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = b; for (let i = 0; i < 5; i++) g.fillRect(x - r, y + r * (0.05 + i * 0.2), r * 2, r * (0.05 + i * 0.022)); void c; g.restore(); };
const palm = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); path(g, 'M-6 90C2 50 2 20-8-20', null, c, 9); for (const [k, l] of [[-2.8, 58], [-2.2, 54], [-1.4, 46], [-0.7, 54], [-0.1, 58], [0.5, 44], [2.6, 44]]) { const ex = -8 + Math.cos(k) * l, ey = -20 + Math.sin(k) * l * 0.7 + 20; path(g, `M-8-20Q${-8 + Math.cos(k) * l * 0.6} ${-38 + Math.sin(k) * l * 0.8} ${ex} ${ey}Q${-8 + Math.cos(k) * l * 0.5} ${-14 + Math.sin(k) * l * 0.5}-8-20Z`, c); } g.restore(); };

export const PRINTS = {
  sunset: (g, a, b) => { sunset(g, 128, 104, 74, a, b); say(g, 'SUNDOWN', 128, 202, 44, a); say(g, 'SKATE CLUB', 128, 234, 20, a, F2); },
  sunsmall: (g, a, b) => { sunset(g, 128, 128, 100, a, b); },
  sunback: (g, a, b) => { sunset(g, 128, 130, 78, a, b); curve(g, 'SKATE TILL SUNDOWN', 128, 130, 102, -1.55, 1.55, 25, a); palm(g, 60, 158, 0.7, a); palm(g, 200, 164, 0.6, a); },
  rat: (g, a, b) => rat(g, 128, 118, 1.35, a, b),
  ratword: (g, a, b) => { rat(g, 56, 124, 0.62, a, b); say(g, 'CURB', 168, 104, 46, a, F1, 160); say(g, 'RAT', 168, 146, 46, a, F1, 160); },
  ratbig: (g, a, b) => { curve(g, 'CURB RAT', 128, 150, 112, -0.85, 0.85, 46, a); rat(g, 128, 142, 1.1, a, b); say(g, 'NO CHEESE NO GRINDS', 128, 240, 19, a, F2); },
  cheese: (g, a, b) => { path(g, 'M20 190L30 110L236 60L236 190Z', a); path(g, 'M20 128L236 104', null, b, 6); for (const [x, y, r] of [[70, 160, 15], [130, 150, 20], [196, 160, 14], [170, 122, 9], [100, 126, 8]]) circ(g, x, y, r, b); say(g, 'CURB RAT', 128, 222, 34, a); },
  // Moln Studios: only quiet words, small and a little washed out
  molnstamp: (g, a) => { say(g, 'Moln Studios', 128, 104, 43, a, F4, 250); say(g, 'Sundown Bay', 128, 146, 31, a, F4); say(g, 'Est. by the sea', 128, 180, 22, a, F5); worn(g, 380); },
  molnsmall: (g, a) => { say(g, 'Moln Studios', 128, 128, 40, a, F4); worn(g, 500, 8); },
  molnback: (g, a) => { say(g, 'Moln', 128, 84, 84, a, F4); say(g, 'Studios', 128, 156, 64, a, F4); worn(g, 1500, 5); },
  // A small patch, sewn on
  patch: (g, a, b) => { box(g, 48, 48, 160, 160, 8, a); g.setLineDash([9, 8]); g.strokeStyle = b; g.lineWidth = 4; g.strokeRect(60, 60, 136, 136); g.setLineDash([]); cloud(g, 128, 134, 0.78, b); },
  // Valdoriga: loud and serious at the same time
  val: (g, a) => say(g, 'VALDORIGA', 128, 128, 50, a, F6, 236),
  valback: (g, a) => { say(g, 'VALDORIGA', 128, 92, 56, a, F6, 246); box(g, 6, 126, 244, 4, 0, a); say(g, 'MAISON DE SKATE', 128, 148, 22, a, F4); worn(g, 700, 6); },
  crest: (g, a, b) => { path(g, 'M128 20L212 44V128C212 184 172 216 128 238C84 216 44 184 44 128V44Z', a, b, 8); say(g, 'V', 128, 112, 116, b, F6); say(g, 'FC', 128, 184, 36, b, F6); },
  valten: (g, a) => { say(g, 'VALDORIGA', 128, 36, 40, a, F6, 220); say(g, '10', 128, 150, 178, a, F6, 220); },
  // Big Deal: a price sticker on everything
  deal: (g, a, b) => { void b; sticker(g, 128, 128, 1.06, a, '#17121c'); },
  dealback: (g, a, b) => { void b; for (let i = 0; i < 4; i++) sticker(g, 128 + (i % 2 ? 9 : -9), 38 + i * 60, 0.98, a, '#17121c', ['BIG DEAL', 'SOLD OUT', 'NO REFUNDS', 'BIG DEAL'][i], i % 2 ? 0.06 : -0.07); },
  // Soggy Otter
  otter: (g, a, b) => otter(g, 128, 134, 1.36, a, b),
  otterword: (g, a, b) => { otter(g, 128, 106, 1.12, a, b); say(g, 'SOGGY OTTER', 128, 218, 35, a); },
  ottercol: (g, a, b) => { curve(g, 'SOGGY OTTER', 128, 236, 158, -0.72, 0.72, 37, a); otter(g, 128, 150, 0.72, a, b); say(g, 'SWIM TEAM', 128, 214, 30, a); },
  // A "photo" of Nana on a tee, like a band shirt
  nanaphoto: (g, a, b) => { void b; box(g, 38, 14, 180, 188, 0, '#e8b48f'); box(g, 38, 14, 180, 188, 0, '#7fa8a4'); g.save(); g.beginPath(); g.rect(38, 14, 180, 188); g.clip(); oval(g, 128, 214, 78, 52, '#c9473d'); circ(g, 128, 62, 50, '#e6e0e6'); circ(g, 128, 36, 24, '#e6e0e6'); oval(g, 128, 100, 48, 54, '#e0a884'); path(g, 'M80 92C86 52 170 52 176 92C158 70 98 70 80 92Z', '#e6e0e6'); for (const q of [-1, 1]) { circ(g, 128 + q * 21, 102, 17, '#1c1822'); circ(g, 128 + q * 21 - 5, 96, 4, '#f7f1e8'); } path(g, 'M110 134C120 142 136 142 146 134', null, '#8a3a2a', 5); path(g, 'M111 100H145', null, '#1c1822', 4); g.restore(); say(g, 'NANA', 128, 228, 46, a); },
  dealten: (g, a) => { say(g, 'BIG DEAL', 128, 38, 48, a); say(g, '99', 128, 150, 176, a, F1, 220); },
  // Atelier Niemand ("niemand" means nobody): a blank label, held by one long red stitch
  blank: (g, a, b) => { void a; void b; box(g, 34, 78, 188, 100, 2, '#f3efe9'); path(g, 'M48 160L82 96L108 160L142 96L168 160L206 96', null, '#c9272f', 6); },
  bus: (g, a, b) => { bus(g, 128, 112, 1.1, a, b); say(g, 'NITEBUS', 128, 204, 48, a); },
  route: (g, a, b) => { say(g, 'NITEBUS', 128, 30, 38, a); box(g, 20, 58, 216, 6, 0, a); ['23:10  HARBOR', '23:48  MALL', '00:15  ROOFTOPS', '01:30  GARAGE', '02:59  BRIDGE'].forEach((t, i) => say(g, t, 22, 88 + i * 29, 22, a, F2, 214, 'left')); box(g, 20, 230, 216, 6, 0, a); void b; },
  nine: (g, a, b) => { circ(g, 128, 128, 104, a); circ(g, 128, 128, 90, b); say(g, 'N9', 128, 134, 92, a); },
  costa: (g, a, b) => { sunset(g, 128, 96, 62, a, b); palm(g, 82, 110, 0.9, a); say(g, 'Costa Lenta', 128, 206, 42, a, F3); },
  nana: (g, a, b) => { path(g, 'M128 210C40 150 40 70 90 62C112 60 124 76 128 90C132 76 144 60 166 62C216 70 216 150 128 210Z', a); say(g, 'nana', 128, 128, 46, b, F3); },
  seven: (g, a) => { say(g, '07', 128, 138, 200, a, F1, 230); },
  sevenback: (g, a) => { say(g, 'SUNDOWN', 128, 40, 44, a); say(g, '07', 128, 156, 180, a, F1, 220); },
  letter: (g, a, b) => { say(g, 'S', 134, 140, 210, b, F1); say(g, 'S', 126, 132, 200, a, F1); },
  bolt: (g, a) => path(g, 'M150 20L66 142H120L98 236L194 104H138L164 20Z', a),
};
// front, back, hat and leg on one sheet
export function paintPrints(cv, P) { const g = cv.getContext('2d'); g.clearRect(0, 0, S * 2, S * 2); P.forEach(([id, a, b], i) => { if (!PRINTS[id]) return; g.save(); g.beginPath(); g.rect((i % 2) * S, (i >> 1) * S, S, S); g.clip(); g.translate((i % 2) * S, (i >> 1) * S); PRINTS[id](g, a, b); g.restore(); }); return cv; }
export { rng, PI };
