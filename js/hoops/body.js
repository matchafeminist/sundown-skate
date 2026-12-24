// How a body looks with a basketball: dribbling, shooting, guarding, dunking. Used by js/skate/pose.js for you and for everybody else.
import { V, clamp, lerp, smooth } from '../util.js';
import { BODY as B } from '../skate/doll.js';
import { BALL } from './ball.js';

const TOP = 0.6; // how high the hand is when the ball comes back up
// H = { act, t, hand, ph, has, after }, p = the feet, x = to the left, z = ahead. Gives back what changes, and where the ball is
export function body(H, p, x, z, spd, air) {
  const at = (s, y, f) => V.add(V.mad(V.mad(p, x, s), z, f), [0, y, 0]), o = { low: 0, bend: 0, hold: [null, null], hands: null, ball: null }, t = H.t, run = Math.min(1, spd / 4), h = H.hand, i = h > 0 ? 0 : 1, both = (y, f, w = 0.1, k = 1) => { o.hold = [[at(w, y, f), k], [at(-w, y, f), k]]; }, up = (s, y, f, a, b) => { o.ball = at(s, y, f); o.hold[0] = [at(s + 0.1, y - 0.07, f - 0.05), a]; o.hold[1] = [at(s - 0.1, y - 0.07, f - 0.05), b]; }, act = H.act;
  if (act === 'shoot' || act === 'fake' || act === 'layup' || (act === 'after' && H.after && H.after !== 'dunk')) {
    const easy = act === 'layup' || H.after === 'layup', T = act === 'fake' ? (t < 0.22 ? t * 1.25 : Math.max(0, 0.275 - (t - 0.22) * 1.4)) : act === 'after' ? 0.5 : t, dip = smooth(0, 0.13, T) * (1 - smooth(0.2, 0.34, T)), rise = smooth(0.1, 0.4, T); o.low = dip * 0.13; o.bend = 0.12 * dip;
    if (act === 'after') { // the hand stays up for a moment, the wrist folds over
      const k = 1 - smooth(0.26, 0.42, t); o.hold[i] = [at(h * 0.09, 1.3 - 0.03 * smooth(0, 0.12, t), 0.2 + 0.05 * smooth(0, 0.12, t)), k]; if (!easy) o.hold[1 - i] = [at(-h * 0.13, 1.16, 0.2), k * 0.8];
    } else if (easy) { up(h * 0.1 * rise, lerp(0.66, 1.42, rise), lerp(0.22, 0.2, rise), h > 0 ? 1 : 1 - rise, h > 0 ? 1 - rise : 1); } else up(h * 0.03, lerp(0.62, 1.4, rise), lerp(0.24, 0.17, rise), 1, 1);
    return o;
  }
  if (act === 'dunk' || (act === 'after' && H.after === 'dunk')) { const k = smooth(0.05, 0.4, t), s = act === 'after' ? 1 - smooth(0.05, 0.3, t) : 1; if (act === 'dunk' && H.has) { o.ball = at(h * 0.05, lerp(0.7, 1.42, k), lerp(0.2, 0.12, k) + 0.3 * smooth(0.5, 0.6, t)); o.hold[i] = [V.mad(o.ball, [0, 1, 0], -0.04), 1]; } else o.hold[i] = [at(h * 0.08, 1.3, 0.3), s]; o.hands = []; o.hands[1 - i] = [-h * 0.3, 0.02, 0.05]; o.bend = -0.05; return o; }
  // up for the lob: both hands reach for the ball, then one of them slams it
  if (act === 'oop') { const k = smooth(0, 0.25, t); o.hold[0] = [at(0.1, 1.4, 0.2), k]; o.hold[1] = [at(-0.1, 1.4, 0.2), k]; o.bend = -0.06; return o; }
  if (act === 'call') { const w = Math.sin(t * 9) * 0.04; /* up and out to the side, or your head hides it */ o.hold[0] = [at(0.36 + w, 1.2, 0.04), smooth(0, 0.12, t)]; o.hands = []; o.hands[1] = [-0.2, -0.1, 0.18]; o.low = 0.03; return o; }
  // tripped over your own feet: arms out, or right onto your behind
  if (act === 'stumble') { const k = Math.sin(clamp(t / 0.8) * Math.PI), w = Math.sin(t * 13) * 0.12; o.hands = [[0.42, 0.12 + w, 0.12], [-0.42, 0.12 - w, 0.12]]; o.low = 0.12 * k; o.bend = 0.42 * k; return o; }
  if (act === 'fall') { const k = smooth(0, 0.22, t) * (1 - smooth(1, 1.4, t)); o.low = 0.41 * k; o.back = 0.3 * k; o.bend = -0.42 * k; o.hold = [[at(0.27, 0.07, -0.5), k], [at(-0.27, 0.07, -0.5), k]]; return o; }
  if (act === 'pass') { const k = smooth(0, 0.1, t); both(0.86, lerp(0.2, 0.42, k), 0.09, 1 - smooth(0.18, 0.26, t)); return o; }
  if (H.has) { // dribbling. ph counts the bounces: a whole number = in the hand, a half = on the floor
    const f = H.ph - Math.floor(H.ph), u = Math.abs(2 * f - 1), k = 1 - (1 - u) * (1 - u), low = act === 'cross' || act === 'back' || act === 'spin' ? 0.44 : TOP - run * 0.02, y = BALL + (low - BALL) * k; let s = h * 0.27, fw = 0.2 + run * 0.13; if (act === 'behind') { const c = smooth(0.02, 0.28, t), a = c * Math.PI, m = c < 0.5 ? H.from : h, j = m > 0 ? 0 : 1; o.ball = at(H.from * 0.29 * Math.cos(a), 0.47, 0.14 - 0.36 * Math.sin(a)); o.hold[j] = [V.mad(o.ball, [0, 1, 0], 0.03), 1]; o.hands = []; o.hands[1 - j] = [-m * 0.24, -0.1, 0.16]; o.low = 0.05; o.bend = 0.14; return o; } if (act === 'spin') { s = lerp(H.from * 0.24, h * 0.24, smooth(0.2, 0.36, t)); fw = 0.2; o.low = 0.07; o.bend = 0.1; } if (act === 'cross') { const c = smooth(0.02, 0.24, t); s = lerp(H.from * 0.27, h * 0.27, c); fw = 0.27; o.low = 0.07; o.bend = 0.12; } if (act === 'back') { fw = 0.1; o.low = 0.05; }
    o.ball = at(s, y, fw); const hy = Math.max(y + BALL * 0.9, low * 0.78 + BALL * 0.5); o.hold[i] = [at(s, hy, fw - 0.02), 1]; o.hands = []; o.hands[1 - i] = [-h * 0.2, -0.14, 0.2]; o.low += 0.035; o.bend += 0.12; return o;
  }
  if (act === 'jump' || air) { const k = smooth(0, 0.12, t) * (act === 'jump' ? 1 : 0); if (k > 0) { o.hold[0] = [at(0.13, 1.28, 0.14), k * 0.85]; o.hold[1] = [at(-0.1, 1.32, 0.16), k]; } return o; }
  if (act === 'reach') { const k = Math.sin(clamp(t / 0.34) * Math.PI); o.hold[i] = [at(h * 0.12, 0.62, 0.52), k]; o.low = 0.08; o.bend = 0.3 * k; return o; }
  if (act === 'guard') { const s = Math.sin(t * 5) * 0.03; o.hands = [[0.33, 0.06 + s, 0.16], [-0.33, 0.06 - s, 0.16]]; o.low = 0.1; o.bend = 0.2; return o; }
  o.hands = [[0.11, -0.2, 0.13], [-0.11, -0.2, 0.13]]; if (spd > 1.2) o.hands = null; return o;
}
void B;
