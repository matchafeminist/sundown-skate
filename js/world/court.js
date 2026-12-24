// The basketball courts: two on every map, each a full court with two hoops, and each made for the place it is in.
// Where they are is written in js/hoops/court.js. Here x = to the side, z = along the court, from the first hoop (0) to the second (LEN).
import { PI, V, rng } from '../util.js';
import { paint, PAT, FEEL, tint } from './build.js';
import * as K from './kit.js';
import * as T from './town.js';
import { COURTS, SIZE } from '../hoops/court.js';
import { RIM, HOOP, SHAPE, LEN, CAGE } from '../hoops/ball.js';

const W = SIZE.u, MID = LEN / 2, INK = T.INK, wall = (c, e = 0, o = {}) => paint(c, { feel: FEEL.wall, g: 0.3, e, ...o }), glow = (c, e = 2) => paint(tint(c, 0.12), { p: PAT.neon, e, feel: FEEL.wall }), metal = (c, e = 0) => paint(c, { p: PAT.metal, g: 0.5, e, feel: FEEL.metal });
const worn = (c, d, k = 0.35) => paint(c, { d: tint(c, k, d), p: PAT.paint, g: 0.12 }), box = (b, x0, z0, x1, z1, y, o) => b.ghost(() => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]])), fill = (b, pts, o, y) => b.ghost(() => b.flat(pts, [], y, o)), tube = (b, pts, c, r = 0.035, e = 2.4) => b.ghost(() => b.bar(pts, r, glow(c, e), 5));

// Chain-link: posts, bars and crossed wires. You can see through it, and so can the camera. l = how long (along x), h = how high, door = [where, how wide, how high]
export function chain(b, l, h, { o = INK, wire = '#8d879c', door = null, step = 0.3, name = '' } = {}) {
  const a = -l / 2, e = l / 2, R = door ? [[a, door[0] - door[1] / 2, 0, h], [door[0] + door[1] / 2, e, 0, h], [door[0] - door[1] / 2, door[0] + door[1] / 2, door[2], h]] : [[a, e, 0, h]], P = [], N = [], U = [], I = [], s = 0.0065;
  const line = (x0, y0, x1, y1) => { const k = Math.hypot(x1 - x0, y1 - y0); if (k < 0.02) return; const px = (-(y1 - y0) / k) * s, py = ((x1 - x0) / k) * s, n = P.length; P.push([x0 - px, y0 - py, 0], [x1 - px, y1 - py, 0], [x1 + px, y1 + py, 0], [x0 + px, y0 + py, 0]); for (let i = 0; i < 4; i++) { N.push([0, 0, 1]); U.push([0, 0]); } I.push([n, n + 1, n + 2], [n, n + 2, n + 3]); };
  for (const [x0, x1, y0, y1] of R) for (const sg of [1, -1]) for (let c = Math.ceil((x0 - (sg > 0 ? y1 : -y0)) / step) * step; c < x1 - (sg > 0 ? y0 : -y1); c += step) { /* x = c + sg * y */ let ya = y0, yb = y1; const lim = (v, up) => { const y = (v - c) * sg; if ((sg > 0) === up) yb = Math.min(yb, y); else ya = Math.max(ya, y); }; lim(x1, true); lim(x0, false); if (yb > ya) line(c + sg * ya, ya, c + sg * yb, yb); }
  b.light(() => { b.ghost(() => b.both(() => b.mesh(P, N, U, I, wall(wire)))); b.ghost(() => { const n = Math.max(1, Math.round(l / 2.75)), inDoor = (x) => door && Math.abs(x - door[0]) < door[1] / 2 - 0.02; for (let i = 0; i <= n; i++) { const x = a + (l * i) / n; if (!inDoor(x)) b.tube(x, 0, 0, h, 0.045, 0.045, o, 7); } if (door) { for (const q of [-1, 1]) b.tube(door[0] + (q * door[1]) / 2, 0, 0, h, 0.045, 0.045, o, 7); b.bar([[door[0] - door[1] / 2, door[2], 0], [door[0] + door[1] / 2, door[2], 0]], 0.035, o, 6); } b.bar([[a, h, 0], [e, h, 0]], 0.04, o, 6); for (const [x0, x1, y0] of R) if (!y0) { b.bar([[x0, 0.06, 0], [x1, 0.06, 0]], 0.025, o, 5); b.bar([[x0, h * 0.5, 0], [x1, h * 0.5, 0]], 0.022, o, 5); } }); });
  b.hidden(() => { for (const [x0, x1, y0, y1] of R) b.box(x0, y0, -0.03, x1, y1, 0.03, wall('#fff', 0, { feel: FEEL.mesh })); }); void name;
}
// All four sides. doors: which long sides you can walk in through
function cage(b, h, o, doors) { const { u, w } = CAGE, L = LEN + 2 * w; for (const s of [-1, 1]) { b.at(s * u, 0, MID, PI / 2, () => chain(b, L, h, { ...o, door: doors.includes(s) ? [0, CAGE.door * 2, 2.3] : null })); b.at(0, 0, MID + s * (MID + w), 0, () => chain(b, u * 2, h, o)); } }

// One half: the painted floor, the lines and the hoop. S = the look of this court
function half(b, C, S, e) {
  const c = S.ends ? S.ends[e] : C.c, line = (P, w = 0.07, close = false) => T.lineOn(b, P, w, S.lines ? S.lines[e] : S.line, 0.03, close), L = S.lines ? S.lines[e] : S.line;
  box(b, -W, 0, W, MID, 0.01, S.floor[e % S.floor.length]); box(b, -SIZE.key, 0, SIZE.key, SIZE.ft, 0.02, S.key[e % S.key.length]); if (S.ring) fill(b, [...Array(33)].map((_, i) => { const a = (i / 32) * PI; return [Math.cos(a) * 1.15, SIZE.ft + Math.sin(a) * 1.15]; }), S.key[e % S.key.length], 0.02);
  line([[-W, MID], [-W, 0], [W, 0], [W, MID]], 0.08); if (!e) line([[-W, MID], [W, MID]]); line([[-SIZE.key, 0], [-SIZE.key, SIZE.ft], [SIZE.key, SIZE.ft], [SIZE.key, 0]]); for (const s of [-1, 1]) for (const z of [1.6, 2.3, 3]) line([[s * SIZE.key, z], [s * (SIZE.key + 0.16), z]], 0.06); T.ringOn(b, 0, SIZE.ft, 1.15, 0.07, L, 0.03, 0, 180); T.ringOn(b, 0, MID, 1.7, 0.08, L, 0.031, 180, 360); T.ringOn(b, 0, HOOP[2], 0.7, 0.06, L, 0.03, 0, 180); const a = (Math.asin(HOOP[2] / SIZE.arc) * 180) / PI; T.ringOn(b, HOOP[0], HOOP[2], SIZE.arc, 0.09, S.arc ? S.arc[e] : c, 0.026, -a, 180 + a);
  // the hoop: a post with a pad, an arm and the board. The ring and the net are in js/gfx/hoop.js, because they move
  const P = S.post || INK; b.tube(0, 0, SHAPE.post, RIM + 0.34, 0.085, 0.065, P, 10); b.box(-0.17, 0, SHAPE.post - 0.17, 0.17, 1.15, SHAPE.post + 0.17, wall(c));
  b.ghost(() => {
    const { u, y0, y1, w0, w1 } = SHAPE.board, E = S.e || 0; b.bar([[0, RIM + 0.28, SHAPE.post], [0, RIM + 0.28, w0]], 0.05, P, 7); b.bar([[0, RIM - 0.35, SHAPE.post], [0, RIM + 0.02, w0]], 0.03, P, 6); for (const s of [-1, 1]) b.bar([[0, RIM + 0.28, SHAPE.post + 0.2], [s * u * 0.8, RIM + 0.5, w0]], 0.02, P, 5);
    b.box(-u, y0, w0, u, y1, w1, wall(S.board || '#fff8ee')); const q = w1 + 0.004, f = (x0, a0, x1, a1, k) => b.quad([x0, a0, q], [x1, a0, q], [x1, a1, q], [x0, a1, q], E ? glow(k, E) : wall(k)), F = 0.035; f(-u, y0, u, y0 + F, c); f(-u, y1 - F, u, y1, c); f(-u, y0 + F, -u + F, y1 - F, c); f(u - F, y0 + F, u, y1 - F, c); const s = 0.19, z0 = RIM + 0.03, z1 = RIM + 0.31, k = 0.028; f(-s, z0, s, z0 + k, c); f(-s, z1 - k, s, z1, c); f(-s, z0 + k, -s + k, z1 - k, c); f(s - k, z0 + k, s, z1 - k, c);
    b.box(-u - 0.02, y0 - 0.06, w0 - 0.02, u + 0.02, y0, w1 + 0.02, wall(c)); /* a soft pad along the bottom */ b.box(-0.62, y1 + 0.05, w0 - 0.02, 0.62, y1 + 0.33, w1, wall(S.tag || c));
  });
  b.signs.push({ t: 'COURT ' + C.n, p: b.p(0, SHAPE.board.y1 + 0.19, SHAPE.board.w1 + 0.02), yaw: b.yaw, s: 0.145, c: S.word || '#fff8ee', glow: S.e ? 1 : 0 });
}

const LOOKS = {
  // An old schoolyard: red paint that a thousand feet have worn off, a fox in the middle, a fence and a small stand
  school: {
    make: () => ({ line: '#fbeedd', floor: [paint('#b5523f', { d: '#ab6a60', p: PAT.paint, g: 0.08 })], key: [paint('#d9793f', { d: '#c0805f', p: PAT.paint, g: 0.08 })], ring: true, board: '#f7efe2', post: metal('#6d6a78') }),
    extra(b) {
      const o = paint('#e08a4a', { d: '#a98078', p: PAT.paint, g: 0.08 }), cr = paint('#fbeedd', { d: '#b59a98', p: PAT.paint, g: 0.08 }), dk = paint('#4a3038', { d: '#80605f', p: PAT.paint, g: 0.08 }), at = (L, k = 1.35) => L.map(([x, y]) => [x * k, MID - y * k]), disc = [...Array(40)].map((_, i) => [Math.cos((i / 40) * 2 * PI) * 1.65, MID + Math.sin((i / 40) * 2 * PI) * 1.65]);
      fill(b, disc, cr, 0.016); for (const s of [-1, 1]) { fill(b, at([[s * 0.78, 0.95], [s * 0.2, 0.42], [s * 0.74, 0.1]]), o, 0.019); fill(b, at([[s * 0.66, 0.74], [s * 0.36, 0.44], [s * 0.64, 0.28]]), dk, 0.022); } fill(b, at([[-0.74, 0.3], [-0.3, 0.46], [0.3, 0.46], [0.74, 0.3], [0.62, -0.18], [0, -0.92], [-0.62, -0.18]]), o, 0.021); for (const s of [-1, 1]) { fill(b, at([[s * 0.67, -0.02], [s * 0.22, -0.2], [s * 0.05, -0.78], [s * 0.6, -0.2]]), cr, 0.024); fill(b, at([[s * 0.5, 0.22], [s * 0.2, 0.04], [s * 0.46, 0.05]]), dk, 0.027); } fill(b, at([[-0.12, -0.66], [0.12, -0.66], [0, -0.86]]), dk, 0.028);
      b.at(9.35, 0, 12.2, PI / 2, () => chain(b, 15.4, 2.7, { o: metal('#77727f'), wire: '#8f8b98' })); b.signs.push({ t: 'HOME OF THE FOXES', p: b.p(9.3, 2.1, 11.5), yaw: b.yaw - PI / 2, s: 0.3, c: '#fbeedd' }); b.ghost(() => b.box(9.31, 1.82, 9.1, 9.34, 2.4, 13.9, wall('#8a3f3a')));
      const wood = K.wood('#c99a70', '#a5764f'), leg = metal('#77727f'); [[8.05, 0.36], [8.62, 0.72]].forEach(([x, y]) => { b.box(x, y - 0.06, 8, x + 0.42, y, 15, { top: wood, side: wood, bottom: wood }); b.rail([[x, y, 8], [x, y, 15]], 'ledge', { out: [-1, 0, 0], name: 'Bleachers', feel: FEEL.wood }); for (const z of [8.2, 10.4, 12.6, 14.8]) b.box(x + 0.08, 0, z - 0.04, x + 0.34, y - 0.06, z + 0.04, leg); }); b.box(8.47, 0, 8, 8.6, 0.66, 15, wall('#8f6a58'));
    },
  },
  // By the sea: faded blue and coral, a big sun in the middle, palms, benches, and sand that blows over the edges
  beach: {
    make: () => ({ line: '#fff6e8', floor: [paint('#7fb9c6', { d: '#c9cfc4', p: PAT.paint, g: 0.1 }), paint('#ee9a83', { d: '#e6c3b0', p: PAT.paint, g: 0.1 })], key: [paint('#ee8d76', { d: '#e3bba8', p: PAT.paint, g: 0.1 }), paint('#62a5b8', { d: '#b9cac6', p: PAT.paint, g: 0.1 })], arc: ['#fff6e8', '#fff6e8'], ends: ['#e8745c', '#2f8a9c'], ring: true, board: '#fff4e2', post: metal('#f2e4d2') }),
    extra(b) {
      const sun = paint('#f9c75a', { d: '#efd9a4', p: PAT.paint, g: 0.1 }), hot = paint('#f29a4e', { d: '#eccaa0', p: PAT.paint, g: 0.1 }), sand = paint('#f1d8b4', { d: '#e2bf98', p: PAT.sand, feel: FEEL.sand, g: 0.05 }), arc = (r, a0, a1, n = 40) => [...Array(n + 1)].map((_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * r, MID + Math.sin(a) * r]; });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, k = 0.085, R = i % 2 ? 2.75 : 3.15; fill(b, [[Math.cos(a - k) * 1.95, MID + Math.sin(a - k) * 1.95], [Math.cos(a) * R, MID + Math.sin(a) * R], [Math.cos(a + k) * 1.95, MID + Math.sin(a + k) * 1.95]], sun, 0.022); } fill(b, arc(1.66, 0, 2 * PI, 40).slice(0, -1), sun, 0.022); fill(b, arc(1.15, 0, 2 * PI, 36).slice(0, -1), hot, 0.025);
      const r = rng(12); for (const [x, z, s] of [[-7.6, 2, 1.6], [-7.9, 9, 1.9], [-7.4, 18.5, 1.7], [7.9, 21.6, 1.5], [7.8, 4.5, 1.3], [-4, 24, 1.8], [4.6, -1.8, 1.5], [-6.7, 22, 1.2]]) { const P = [...Array(18)].map((_, i) => { const a = (i / 18) * 2 * PI, q = s * (0.72 + r() * 0.3); return [x + Math.cos(a) * q * 0.62, z + Math.sin(a) * q * 1.5]; }); fill(b, P, sand, 0.036); }
      for (const z of [5, MID, 17]) b.at(-8.75, 0, z, PI / 2, () => K.bench(b, 2.2)); for (const [x, z, s] of [[-9.2, -1.2, 1.25], [-9.3, 8, 1.4], [-9.3, 14, 1.2], [-9.2, 23.4, 1.35], [8.6, -1.4, 1.15], [8.6, 23.6, 1.3]]) b.at(x, 0, z, 0, () => { K.ledge(b, 1.3, 1.3, 0.36, { name: 'Palm box', surf: K.wood('#d3ad8a', '#b98f70') }); b.at(0, 0.24, 0, x + z, () => T.palm(b, s, Math.round(x * 3 + z))); });
      for (const [z, c] of [[2, '#e8743b'], [20.2, '#3f8a86']]) b.at(-9.1, 0, z, z, () => T.parasol(b, c)); for (const z of [2.5, 19.5]) b.at(8.5, 0, z, 0, () => T.globe(b));
      b.at(8.75, 0, MID, -PI / 2, () => { const p = K.wood('#b98d6c', '#94694f'); for (const s of [-1, 1]) b.tube(s * 2.6, 0, 0, 2.95, 0.1, 0.08, p, 8); b.ghost(() => { b.box(-2.75, 2.3, -0.05, 2.75, 2.9, 0.05, p); for (const [s, c] of [[-1, '#e8745c'], [1, '#2f8a9c']]) b.at(s * 2.05, 0, 0.12, 0, () => { b.blob(0, 1.05, 0, 0.24, 1.05, 0.05, wall(c), { seg: 12, rows: 8, lump: 0 }); b.box(-0.02, 0.2, 0.045, 0.02, 1.9, 0.056, wall('#fff6e8')); }); }); b.signs.push({ t: 'BEACH COURT', p: b.p(0, 2.6, 0.065), yaw: b.yaw, s: 0.32, c: '#fff6e8' }); });
    },
  },
  // By the river at night: a dark floor, lines that glow pink on one side and blue on the other, and a high cage
  cage: {
    make: () => ({ line: '#ffffff', lines: [glow('#ff5fa2', 1.5), glow('#4fd6f0', 1.5)], arc: [glow('#ff5fa2', 1.9), glow('#4fd6f0', 1.9)], ends: ['#ff5fa2', '#4fd6f0'], floor: [paint('#29233f', { d: '#352c52', p: PAT.asphalt, g: 0.5 })], key: [paint('#4a2450', { d: '#38204a', p: PAT.asphalt, g: 0.5 }), paint('#1f3a5c', { d: '#1d2f52', p: PAT.asphalt, g: 0.5 })], ring: true, board: '#3c3560', tag: '#2a2348', e: 2.2, word: '#ffffff' }),
    extra(b) {
      const pk = '#ff5fa2', cy = '#4fd6f0', vi = glow('#b08cff', 1.7), H = CAGE.y, { u, w } = CAGE; fill(b, [[0.45, MID - 1.35], [-0.75, MID + 0.2], [-0.08, MID + 0.2], [-0.45, MID + 1.35], [0.75, MID - 0.2], [0.08, MID - 0.2]], vi, 0.03); cage(b, H, { o: metal('#40395e'), wire: '#6d6494' }, [-1, 1]);
      for (const [z0, z1, c] of [[-w, MID, pk], [MID, LEN + w, cy]]) { for (const s of [-1, 1]) { tube(b, [[s * u, H + 0.07, z0], [s * u, H + 0.07, z1]], c); const z = c === pk ? z0 : z1; tube(b, [[s * u, 0.1, z], [s * u, H, z]], c, 0.03); } const z = c === pk ? z0 : z1; tube(b, [[-u, H + 0.07, z], [u, H + 0.07, z]], c); b.lamp(0, 5.6, c === pk ? 5.2 : LEN - 5.2, 12, '#ffe6d4', 0.8, { halo: 0 }); b.lamp(0, 2.6, c === pk ? 0.4 : LEN - 0.4, 8, c, 0.6, { halo: 0 }); for (const s of [-1, 1]) b.lamp(s * u, 2.4, c === pk ? 3 : LEN - 3, 5, c, 0.35, { halo: 0 }); }
      for (const [z, s] of [[2.2, 1], [LEN - 2.2, 1], [2.2, -1], [LEN - 2.2, -1]]) b.at(s * (u + 0.35), 0, z, 0, () => { b.tube(0, 0, 0, 5.9, 0.1, 0.07, INK, 7); b.ghost(() => { b.bar([[0, 5.8, 0], [-s * 0.9, 5.95, 0]], 0.04, INK, 5); b.box(-s * 0.9 - 0.3, 5.86, -0.2, -s * 0.9 + 0.3, 6.02, 0.2, INK); b.box(-s * 0.9 - 0.24, 5.83, -0.15, -s * 0.9 + 0.24, 5.87, 0.15, glow('#fff1d6', 3)); }); });
      const sign = (t, x, y, z, yaw, s, c) => b.at(x, y, z, yaw, () => b.signs.push({ t, p: b.p(0, 0, 0), yaw: b.yaw, s, c, glow: 2.4 })); sign('RIVER CAGE', u - 0.06, H - 0.7, MID, -PI / 2, 0.62, pk); sign('NO SLEEP', -u + 0.06, H - 0.7, 5.2, PI / 2, 0.5, cy); sign('ALL NET', -u + 0.06, H - 0.7, LEN - 5.2, PI / 2, 0.5, pk); sign('HOME', 0, H - 0.75, -w + 0.06, 0, 0.5, cy); sign('AWAY', 0, H - 0.75, LEN + w - 0.06, PI, 0.5, pk);
    },
  },
  // High up: teal and gold under strings of light bulbs, and the whole city around you
  roof: {
    make: () => ({ line: '#ffe9c4', floor: [paint('#2c6470', { d: '#3b5a6c', p: PAT.paint, g: 0.25 })], key: [paint('#e0a243', { d: '#a8784c', p: PAT.paint, g: 0.25 })], ends: ['#ffc25e', '#ffc25e'], arc: ['#ffc25e', '#ffc25e'], ring: true, board: '#e9e2f2', tag: '#7a5a2c', word: '#fff1d6', post: metal('#8b86a4') }),
    extra(b) {
      const { u, w } = CAGE, H = 3.6, go = paint('#ffc25e', { d: '#a8784c', p: PAT.paint, g: 0.25 }), P = []; for (let i = 0; i <= 26; i++) { const a = -2.1 + (4.2 * i) / 26; P.push([-0.25 + Math.cos(a) * 1.25, MID + Math.sin(a) * 1.25]); } for (let i = 26; i >= 0; i--) { const a = -1.75 + (3.5 * i) / 26; P.push([-0.62 + Math.cos(a) * 1.08, MID + Math.sin(a) * 1.08]); } fill(b, P, go, 0.022); for (const [x, z, s] of [[-0.75, MID - 0.55, 0.26], [-0.45, MID + 0.45, 0.18], [-1.1, MID + 0.15, 0.14]]) fill(b, [...Array(8)].map((_, i) => { const a = (i / 8) * 2 * PI, q = i % 2 ? s * 0.36 : s; return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }), go, 0.022);
      cage(b, CAGE.y, { o: metal('#6a6486'), wire: '#8b85a8' }, [-1]); void H;
      const top = 5.5, bulbs = { c: ['#ffd08a', '#ffe2a8', '#ffc070'], bulbs: 13, light: 4, sag: 0.75 }, Z = [-w, MID / 2, MID, MID * 1.5, LEN + w]; for (const z of Z) for (const s of [-1, 1]) b.at(s * u, 0, z, 0, () => b.tube(0, 0, 0, top + 0.1, 0.06, 0.05, INK, 7)); for (let i = 0; i < 4; i++) T.wire(b, [-u, top, Z[i]], [u, top, Z[i + 1]], bulbs), T.wire(b, [u, top, Z[i]], [-u, top, Z[i + 1]], { ...bulbs, light: 0 }); for (const z of [4.4, LEN - 4.4]) b.lamp(0, 5.4, z, 12, '#ffdcae', 0.75, { halo: 0 });
      b.at(u - 0.07, CAGE.y - 0.75, MID, -PI / 2, () => { b.ghost(() => b.box(-3.5, -0.42, -0.05, 3.5, 0.42, -0.01, wall('#3a3358'))); b.signs.push({ t: 'SKYLINE COURT', p: b.p(0, 0, 0), yaw: b.yaw, s: 0.56, c: '#ffc25e', glow: 2 }); });
    },
  },
};
export function courts(b, map) { for (const C of COURTS[map]) { const K0 = LOOKS[C.style], S = K0.make(); b.at(...C.o, Math.atan2(C.d[0], C.d[1]), () => { half(b, C, S, 0); b.at(0, 0, LEN, PI, () => half(b, C, S, 1)); K0.extra(b); }); } }
void V; void worn;
