// The basketball courts: two halves back to back, A and B, each with its own hoop. Where they are is written in js/hoops/court.js.
import { TAU, PI } from '../util.js';
import { paint, PAT, FEEL, tint } from './build.js';
import * as T from './town.js';
import { COURTS, SIZE } from '../hoops/court.js';
import { RIM, RING, HOOP, SHAPE } from '../hoops/ball.js';

const W = SIZE.u, L = SIZE.w, LETTER = { A: [[[-0.62, 3.75], [0, 1.95], [0.62, 3.75]], [[-0.36, 3.1], [0.36, 3.1]]], B: [[[-0.5, 1.95], [-0.5, 3.75], [0.25, 3.75], [0.55, 3.5], [0.55, 3.1], [0.25, 2.83], [-0.5, 2.83]], [[-0.5, 1.95], [0.2, 1.95], [0.48, 2.15], [0.48, 2.6], [0.25, 2.83]]] };
// o: { floor, line, glow: how much the lines shine }
export function courts(b, map, o) {
  for (const C of COURTS[map]) b.at(...C.o, Math.atan2(C.d[0], C.d[1]), () => {
    const flat = (c, k = 0.35) => paint(c, { d: tint(c, k, o.dark), p: PAT.paint, g: 0.12 }), box = (x0, z0, x1, z1, y, c) => b.ghost(() => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], flat(c))), line = (P, w = 0.07, close = false) => T.lineOn(b, P, w, o.line, 0.03, close);
    box(-W, 0, W, L, 0.01, o.floor); box(-SIZE.key, 0, SIZE.key, SIZE.ft, 0.02, o.key ? tint(C.c, o.key, o.dark) : C.c);
    line([[-W, L], [-W, 0], [W, 0], [W, L]]); if (C.n === 'A') line([[-W, L], [W, L]]); /* both halves share this one */ line([[-SIZE.key, 0], [-SIZE.key, SIZE.ft], [SIZE.key, SIZE.ft], [SIZE.key, 0]]); T.ringOn(b, 0, SIZE.ft, 1.15, 0.07, o.line, 0.03, 0, 180); T.ringOn(b, 0, L, 1.2, 0.07, o.line, 0.03, 180, 360); const a = (Math.asin(HOOP[2] / SIZE.arc) * 180) / PI; T.ringOn(b, HOOP[0], HOOP[2], SIZE.arc, 0.09, C.c, 0.026, -a, 180 + a);
    for (const P of LETTER[C.n]) T.lineOn(b, P, 0.24, '#fff8ee', 0.032);
    // the hoop: a post, an arm, the board with its letter, and the ring. The net hangs in js/gfx/hoop.js, because it moves
    const ink = T.INK, m = (c, e = 0) => paint(c, { p: PAT.metal, g: 0.5, e, feel: FEEL.metal }), wall = (c, e = 0) => paint(c, { feel: FEEL.wall, g: 0.3, e }); b.tube(0, 0, SHAPE.post, RIM + 0.3, 0.075, 0.06, ink, 10); b.box(-0.17, 0, SHAPE.post - 0.17, 0.17, 0.9, SHAPE.post + 0.17, wall(C.c));
    b.ghost(() => {
      const { u, y0, y1, w0, w1 } = SHAPE.board; b.bar([[0, RIM + 0.25, SHAPE.post], [0, RIM + 0.25, w0]], 0.05, ink, 7); b.bar([[0, RIM - 0.35, SHAPE.post], [0, RIM + 0.02, w0]], 0.03, ink, 6); b.box(-u, y0, w0, u, y1, w1, wall(o.board || '#fff8ee')); const e = w1 + 0.004, f = (x0, a0, x1, a1, c) => b.quad([x0, a0, e], [x1, a0, e], [x1, a1, e], [x0, a1, e], wall(c, o.glow)), F = 0.035; f(-u, y0, u, y0 + F, C.c); f(-u, y1 - F, u, y1, C.c); f(-u, y0 + F, -u + F, y1 - F, C.c); f(u - F, y0 + F, u, y1 - F, C.c); const s = 0.19, z0 = RIM + 0.03, z1 = RIM + 0.31, k = 0.028; f(-s, z0, s, z0 + k, C.c); f(-s, z1 - k, s, z1, C.c); f(-s, z0 + k, -s + k, z1 - k, C.c); f(s - k, z0 + k, s, z1 - k, C.c);
      const P = []; for (let i = 0; i <= 24; i++) { const q = (i / 24) * TAU; P.push([HOOP[0] + Math.cos(q) * RING, RIM, HOOP[2] + Math.sin(q) * RING]); } b.bar(P, 0.015, m('#ff6a2c', o.glow * 0.6), 6); b.bar([[0, RIM, w1], [0, RIM, HOOP[2] - RING]], 0.022, m('#ff6a2c'), 6);
      b.box(-0.62, y1 + 0.05, w0 - 0.02, 0.62, y1 + 0.33, w1, wall(o.key ? tint(C.c, 0.55, o.dark) : C.c));
    });
    b.signs.push({ t: 'COURT ' + C.n, p: b.p(0, y1of() + 0.19, SHAPE.board.w1 + 0.02), yaw: b.yaw, s: 0.145, c: '#fff8ee' });
  });
}
const y1of = () => SHAPE.board.y1;
