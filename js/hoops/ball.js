// The basketball: how it flies, bounces, spins and drops through the hoop. No drawing in here, and the server uses it too.
// Every computer works out the same flight from the same throw, so nobody has to send where the ball is.
// Places are measured on the court itself: [sideways, up, away from the line under the first hoop], in meters.
// The court is LEN long and has a hoop at both ends. flip() looks at a place from the other end, where everything is the same again.
// Only + - * / and square roots in the flight itself: those give exactly the same numbers in every browser.

export const BALL = 0.105, RIM = 2.05, RING = 0.2, HOOP = [0, RIM, 1.2]; // sizes fit the small people here: a real hoop next to a real player looks the same
export const G = 9.8, H = 1 / 240;                 // the flight goes in steps of 1/240 of a second
export const LEN = 22, WIDE = 6.5;                 // how long the whole court is, and half of how wide
export const flip = (q) => [-q[0], q[1], LEN - q[2]], turn = (v) => [-v[0], v[1], -v[2]];
export const CAGE = { u: WIDE + 1.75, w: 1.75, y: 4.4, door: 1.2 }; // a fence around the court: this far outside the lines, this high, and half of how wide the doors in the middle are
const TUBE = 0.011, BOARD = { u: 0.62, y0: RIM - 0.08, y1: RIM + 0.6, w0: 0.86, w1: 0.9 }, POST = -0.6;
export const SHAPE = { board: BOARD, post: POST, net: 0.3 };
const E = { floor: 0.77, rim: 0.56, board: 0.62, post: 0.5 }; // how much of its speed a bounce gives back
const INERTIA = 1.5;                               // 1 / (2/3): a ball is hollow, so spin and bounce trade a lot

export class Flight {
  // L = { p, v, w }: place, speed and spin at the moment of the throw. c = 1: there is a fence with doors, 2: one that is closed. end = the hoop it went through (0 or 1)
  constructor(L) { this.p = L.p.slice(); this.v = L.v.slice(); this.w = (L.w || [0, 0, 0]).slice(); this.n = 0; this.made = 0; this.rim = 0; this.board = 0; this.floor = 0; this.ev = []; this.rest = false; this.c = L.c | 0; this.end = 0; this.far = false; }
  get t() { return this.n * H; }
  // Go on until this many seconds after the throw
  to(sec) { const n = Math.min(this.n + 240 * 20, Math.floor(sec / H)); while (this.n < n) this.step(); return this; }
  say(k, v) { const e = this.ev, z = e[e.length - 1]; if (z && z.k === k && this.n - z.n < 14) return; e.push({ k, v, n: this.n }); if (e.length > 60) e.shift(); }

  step() { this.n++; if (this.rest) return; const far = this.far = this.p[2] > LEN / 2; if (far) this.swap(); this.move(); if (far) this.swap(); }
  swap() { this.p = flip(this.p); this.v = turn(this.v); this.w = turn(this.w); }
  // One step, seen from the closer hoop
  move() {
    const { p, v, w } = this, y0 = p[1];
    v[1] -= G * H; p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
    const du = p[0], dw = p[2] - HOOP[2], r = Math.sqrt(du * du + dw * dw);
    // through the hoop: from above, and inside the ring
    if (y0 >= RIM && p[1] < RIM && r < RING - 0.02) { if (!this.made) { this.made = this.n; this.end = this.far ? 1 : 0; this.say(this.rim || this.board ? 'net' : 'swish', -v[1]); } } else if (y0 <= RIM - SHAPE.net && p[1] > RIM - SHAPE.net && r < RING * 0.8 && v[1] > 0) v[1] *= -0.3; /* from below the net stops it */
    // the net slows it down and lets it fall straight
    if (this.made && this.n - this.made < 90 && p[1] > RIM - SHAPE.net && p[1] < RIM) { v[0] *= 0.955; v[2] *= 0.955; if (v[1] < -2.2) v[1] *= 0.985; if (r > RING - BALL) { const k = (RING - BALL) / r; p[0] = du * k; p[2] = HOOP[2] + dw * k; } }
    if (p[1] < 3.2 && p[2] < 2.2 && du < 1 && du > -1) this.metal(r, du, dw);
    if (this.c && p[1] < CAGE.y) { const a = CAGE.u - BALL, e = BALL - CAGE.w; if (Math.abs(p[0]) > a && Math.abs(p[0]) < a + 0.3 && p[0] * v[0] > 0 && !(this.c === 1 && p[1] < 2.2 && p[2] > LEN / 2 - CAGE.door)) { this.say('fence', Math.abs(v[0])); p[0] = p[0] > 0 ? a : -a; v[0] *= -0.42; v[2] *= 0.8; } if (p[2] < e && p[2] > e - 0.3 && v[2] < 0) { this.say('fence', -v[2]); p[2] = e; v[2] *= -0.42; v[0] *= 0.8; } }
    if (p[1] < BALL) { const hit = -v[1]; p[1] = BALL; if (hit > 0.35) { this.bounce([0, 1, 0], E.floor, 0.6); this.floor++; this.say('floor', hit); } else { v[1] = 0; const k = 1 - 0.45 * H; v[0] *= k; v[2] *= k; w[0] = v[2] / BALL; w[2] = -v[0] / BALL; w[1] *= k; if (v[0] * v[0] + v[2] * v[2] < 0.0009) { v[0] = v[2] = 0; this.rest = true; } } }
  }
  // ring, board and post
  metal(r, du, dw) {
    const { p } = this;
    if (r > 0.001) { const k = RING / r, a = [p[0] - du * k, p[1] - RIM, p[2] - (HOOP[2] + dw * k)]; if (this.touch(a, BALL + TUBE, E.rim, 0.45)) { this.rim++; } }
    this.rod(0, RIM, BOARD.w1, HOOP[2] - RING, 0.022, 'rim');
    // the closest spot on the board
    const cu = Math.min(BOARD.u, Math.max(-BOARD.u, p[0])), cy = Math.min(BOARD.y1, Math.max(BOARD.y0, p[1])), cw = Math.min(BOARD.w1, Math.max(BOARD.w0, p[2])), d = [p[0] - cu, p[1] - cy, p[2] - cw]; if (d[0] || d[1] || d[2]) { if (this.touch(d, BALL, E.board, 0.4, 'board')) this.board++; } else p[2] = BOARD.w1 + BALL;
    this.rod(0, RIM + 0.25, POST, BOARD.w0, 0.05, 'post'); if (p[1] < RIM + 0.3) this.touch([p[0], 0, p[2] - POST], BALL + 0.07, E.post, 0.4, 'post');
  }
  // a bar that goes straight away from the hoop at height y
  rod(u, y, w0, w1, r, k) { const p = this.p, c = Math.min(w1, Math.max(w0, p[2])); this.touch([p[0] - u, p[1] - y, p[2] - c], BALL + r, E.rim, 0.4, k); }
  // d = from the thing to the middle of the ball. Closer than far? Then it hits
  touch(d, far, e, mu, k = 'rim') { const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (l2 >= far * far || l2 < 1e-9) return false; const l = Math.sqrt(l2), n = [d[0] / l, d[1] / l, d[2] / l], p = this.p, v = this.v, s = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; p[0] += n[0] * (far - l); p[1] += n[1] * (far - l); p[2] += n[2] * (far - l); if (s >= 0) return false; this.bounce(n, s < -0.4 ? e : 0.15, mu); if (s < -0.25) this.say(k, -s); return s < -0.1; }
  // Bounce off something. n = which way it pushes. Friction turns spin into speed and speed into spin
  bounce(n, e, mu) {
    const { v, w } = this, s = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], j = -(1 + e) * s, r = -BALL; // speed of the spot that touches
    const c = [v[0] - n[0] * s + r * (w[1] * n[2] - w[2] * n[1]), v[1] - n[1] * s + r * (w[2] * n[0] - w[0] * n[2]), v[2] - n[2] * s + r * (w[0] * n[1] - w[1] * n[0])], l = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]); v[0] += n[0] * j; v[1] += n[1] * j; v[2] += n[2] * j; if (l < 1e-6) return;
    const f = Math.min(mu * j, l / (1 + INERTIA)), t = [c[0] / l, c[1] / l, c[2] / l], q = (INERTIA * f) / BALL; v[0] -= t[0] * f; v[1] -= t[1] * f; v[2] -= t[2] * f; w[0] += q * (n[1] * t[2] - n[2] * t[1]); w[1] += q * (n[2] * t[0] - n[0] * t[2]); w[2] += q * (n[0] * t[1] - n[1] * t[0]);
  }
}

// ---- dunking -------------------------------------------------------------------------------------------------
// up, a moment of hang time with the ball far back, and then down as hard as you can. Seconds
export const DUNK = { rise: 0.5, float: 0.7, slam: 0.79, hang: 0.5, high: RIM + BALL + 0.03 - 1.4 };
// Hanging on the ring: it gives way and springs back. How much lower your body is
export const sag = (t) => 0.075 * (1 - Math.exp(-7 * t) * Math.cos(t * 21));

// ---- throwing ------------------------------------------------------------------------------------------------
// The throw that goes from p through q, leaving at this angle (degrees). null = not possible
export function toss(p, q, deg) { const u = q[0] - p[0], w = q[2] - p[2], d = Math.hypot(u, w), h = q[1] - p[1], t = Math.tan((deg * Math.PI) / 180); if (d < 0.02) return null; const k = d * t - h; if (k <= 0.01) return null; const c = Math.sqrt((G * d * d) / (2 * k)); return [(u / d) * c, c * t, (w / d) * c]; }
// A shot turns backwards, about 3 times a second. That makes the ball die on the rim and drop in
export const spinBack = (v, hz = 3) => { const l = Math.hypot(v[0], v[2]) || 1, k = hz * 2 * Math.PI; return [(-v[2] / l) * k, 0, (v[0] / l) * k]; };
export const ahead = (L, sec = 2.6) => { const f = new Flight(L); while (f.t < sec && !f.made && !(f.floor && f.p[1] < 1)) f.step(); return f; };

// ---- how good is a shot? ------------------------------------------------------------------------------------------
// The same things that count in the big basketball games: when you let go, how far away you are, who stands in front of you, and how fast you move.
// An alley-oop: how high the ball is when it gets caught, and how many seconds it takes to come down to there
export const LOB = RIM + 0.3;
export const lobTime = (p, v) => { const k = v[1] * v[1] - 2 * G * (LOB - p[1]); return k < 0 ? 0 : (v[1] + Math.sqrt(k)) / G; };
export const SHOT = { ideal: 0.49, bar: 0.75, late: 0.66, window: 0.055 }; // seconds. The bar is three quarters full at the perfect moment. window: how much too early or too late is still green
const mix = (x, L) => { for (let i = 1; i < L.length; i++) if (x < L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i], k = Math.max(0, (x - a) / (c - a)); return b + (d - b) * k; } return L[L.length - 1][1]; };
// How wide the green part is. d = meters to the hoop, cover = 0 (nobody near) to 1 (a hand in your face), move = your speed, easy = a layup
export const green = (d, cover = 0, move = 0, easy = false) => SHOT.window * (easy ? 1.7 : mix(d, [[0, 1.3], [1.5, 1.25], [3.2, 1], [5.4, 0.78], [7, 0.55], [9, 0.3], [12, 0.12], [16, 0.03]])) * (1 - 0.62 * cover) * (1 - 0.3 * Math.min(1, move / 4));
const bell = (R) => (R() + R() + R() + R() - 2) * 1.2;
// The throw for a shot. o = { off: seconds too early (-) or too late (+), cover, move, easy }. Gives back { p, v, w, green }
export function shoot(p, o, R = Math.random) {
  const d = Math.hypot(p[0] - HOOP[0], p[2] - HOOP[2]), W = green(d, o.cover, o.move, o.easy), g = Math.abs(o.off) <= W, far = Math.max(0, Math.abs(o.off) - W) / 0.1, best = Math.min(74, 52 + Math.max(0, 2.6 - d) * 9), out = (deg, ds, da, q = HOOP) => { const v = toss(p, q, deg) || toss(p, q, 78) || [0, 3, 0], c = Math.cos(da), s = Math.sin(da), k = 1 + ds; return { p: p.slice(), v: [(v[0] * c - v[2] * s) * k, v[1] * k, (v[0] * s + v[2] * c) * k].map((x) => Math.round(x * 1e4) / 1e4), w: spinBack(v).map((x) => Math.round(x * 100) / 100), green: g }; };
  const tight = Math.max(0, (o.cover - 0.45) / 0.55);
  if (g && R() >= tight * 0.38) { // green: this one goes in. Mostly nothing but net, sometimes with a kiss off the board or the rim
    const tries = [[best, 0], [best + 3, 0], [best - 3, 0], [best + 7, 0], [60, 0], [66, 0], [72, 0]]; for (let i = 0; i < 6; i++) tries.splice(i, 0, [best + bell(R) * 1.5, bell(R) * 0.006]);
    for (const [a, s] of tries) { const L = out(a, s, bell(R) * 0.004); if (ahead(L).made) return L; } const B = [-p[0] * 0.25, RIM + 0.24, SHAPE.board.w1 + BALL]; for (const h of [0, 0.06, 0.12, 0.18, -0.06]) for (const a of [48, 56, 64, 40]) { const L = out(a, 0, 0, [B[0], B[1] + h, B[2]]); if (ahead(L).made) return L; } return out(best, 0, 0);
  }
  // A miss is measured at the hoop, in meters: too early is short, too late is long
  const way = g ? (R() < 0.5 ? -1 : 1) : Math.sign(o.off), far2 = Math.min(2.4, far), long = way * (g ? 0.17 + 0.06 * R() : (0.125 + 0.17 * far2 + 0.055 * o.cover) * (0.65 + 0.7 * R())) * (o.easy ? 0.9 : 1), side = bell(R) * (0.045 + 0.05 * far2 + 0.05 * o.cover), ux = (HOOP[0] - p[0]) / (d || 1), uw = (HOOP[2] - p[2]) / (d || 1);
  return out(best + bell(R) * 1.2, 0, 0, [HOOP[0] + ux * long - uw * side, RIM, HOOP[2] + uw * long + ux * side]);
}
