// The lessons. Every lesson puts something real in front of you: rings, a bar to jump over, a practice rail.
// A see-through skater shows how it goes, and the keys it presses float above its head.
// This file only thinks. What it looks like is in js/gfx/teach.js, the words are drawn by js/ui/hud.js.
import { V, clamp, lerp, smooth, angDiff } from '../util.js';
import { FEEL } from '../world/build.js';
import { Skater } from '../skate/skater.js';
import { startWalk } from '../skate/walk.js';

const ROUGH = new Set([FEEL.grass, FEEL.sand, FEEL.water]), G = 9.8, STEP = 1 / 60;
const blank = () => ({ x: 0, y: 0, ollie: false, nollie: false, flip: false, grab: false, grind: false, run: false, taps: [], cam: 0 });
// Which ways to look for a free place, in radians. Straight ahead first
const LOOK = [0, 0.2, -0.2, 0.42, -0.42, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI];
// Every way in three sizes: [size, way]. A smaller place in front of you is better than a big one behind you
const sorted = (w) => [1, 0.8, 0.66].flatMap((k) => LOOK.map((o) => [k, o])).sort((a, b) => Math.abs(a[1]) * w + (1 - a[0]) * 2.2 - Math.abs(b[1]) * w - (1 - b[0]) * 2.2), TRY = sorted(1), AHEAD = sorted(6);

// t = the words at the bottom ({up} becomes the right key), t2 and t3 = the words for the next steps,
// t0 = the words while there is nothing to show yet.
// len = how many meters of free street it needs, wide = how wide
export const LESSONS = [
  { id: 'push', t: 'Hold {up} and skate through the ring', len: 11, wide: 0.75 },
  { id: 'turn', t: 'Steer through the rings with {turn}', len: 18, wide: 0.6 },
  { id: 'stop', t: 'Slide to a stop: hold {down} and {turnb} together', len: 16, wide: 0.9, ghost: 5.4 },
  { id: 'ollie', t: 'Hold {ollie}, then let go to jump', len: 17, wide: 1.1, ghost: 5 },
  { id: 'flip', t: 'Jump, then tap {flip} for a Kickflip', len: 17, wide: 1.1, ghost: 5 },
  { id: 'flip2', t: 'Now jump and press {right} + {flip} or {down} + {flip}', len: 17, wide: 1.1, ghost: 5 },
  { id: 'grind', t: 'Jump at the rail and hold {grind}', len: 21, wide: 0.85, ghost: 5 },
  { id: 'manual', t: 'Hold {grind} on the strip. Keep the dot in the middle', len: 21, wide: 0.8, ghost: 4.6 },
  { id: 'boost', t: 'Press {boost} for a boost. It refills slowly, and really good lines give you one back', len: 15, wide: 0.9 },
  { id: 'grab', t: 'Fly out of the ramp and hold {grab}', t0: 'Find a ramp, fly out of it and hold {grab}', ghost: 1 },
  { id: 'drop', t: 'Stand at the edge, hold {grind} and let go to drop in', t2: 'Get up there: ride up and tap {up} near the top, or walk with {board}', t0: 'Find a ramp and stand on top of it. Hold {grind} at the edge and let go', ghost: 0.01 },
  { id: 'spot', t: '{spot} saves this spot', t2: 'Skate away, then press {back} to come back' },
  { id: 'foot', t: '{board} gets you off the board', t2: 'Hold {run} and run at the rail: you jump right over it', t3: '{board} gets you back on', len: 13, wide: 1.2, ghost: 5 },
];

// The see-through skater. It really skates: same rules as you, with somebody else pressing the buttons
class Robot {
  constructor(world, goofy) { this.sk = new Skater(world, { goofy }); this.keys = []; this.word = ''; this.on = false; }
  begin(sc) {
    const q = sc.start, k = this.sk; k.place({ x: q.p[0], y: q.p[1] + 0.05, z: q.p[2], yaw: q.yaw }); k.boosts = 2; k.boostW = 0; k.help = 1; k.v = V.mul(k.f, q.v); this.t = 0; this.air = 0; this.n = (this.n || 0) + 1; this.keys = []; this.word = ''; this.did = {}; this.fell = false; this.end = 0; this.after = 0; if (q.foot) { startWalk(k); k.foot.yaw = q.yaw; k.foot.rest = 0.1; k.v = [Math.sin(q.yaw) * q.v, 0, Math.cos(q.yaw) * q.v]; } k.ev.length = 0;
  }
  step(dt, sc, turn) {
    const k = this.sk, i = blank(), L = sc.lane, f = L ? V.dot(V.sub(k.p, L.p), L.D) : 0, was = this.held || {}; this.t += dt; this.f = f; this.air = k.mode === 'air' ? this.air + dt : 0; i.cam = sc.start.yaw; SCRIPT[sc.L.id](this, i, f, sc, turn); for (const q of ['flip', 'grab', 'grind']) if (i[q] && !was[q]) i.taps.push(q); this.held = { flip: i.flip, grab: i.grab, grind: i.grind }; k.step(dt, i);
    for (const e of k.ev.splice(0)) { if (e.k === 'bail') this.fell = true; if (e.k === 'trick') { this.did[e.kind] = 1; if (e.kind === 'air') { if (e.flips.length) this.did.flip = 1; if (e.grabs.length) this.did.grab = 1; } } else this.did[e.k] = 1; if (sc.hear) sc.hear(e, k); }
  }
}

// What the see-through skater presses. f = how many meters it has gone, sc.H = where the bar or the rail is
const hop = (R, i, a, from, go) => { i.ollie = R.sk.mode === 'ride' && a < from && a > go; R.word = i.ollie ? 'Hold' : R.sk.mode === 'air' && R.air < 0.3 ? 'Let go' : ''; };
const SCRIPT = {
  stop(R, i, f, sc) { const on = f > sc.H; if (on) { i.y = -1; i.nollie = true; R.word = R.did.skidstop ? '' : 'Hold'; } else R.word = ''; R.keys = [['down', on], ['turnb', on]]; },
  drop(R, i) { i.grind = R.t > 0.5 && R.t < 1.7; R.word = i.grind ? 'Hold' : R.t >= 1.7 && R.t < 2.3 ? 'Let go' : ''; R.keys = [['grind', i.grind]]; },
  ollie(R, i, f, sc) { hop(R, i, sc.H - f, 3.9, 1.75); R.keys = [['ollie', i.ollie]]; },
  flip(R, i, f, sc) { hop(R, i, sc.H - f, 3.9, 1.75); i.flip = R.air > 0.05 && R.air < 0.2; if (R.air > 0.05 && R.air < 0.5) R.word = 'Tap'; R.keys = [['ollie', i.ollie], ['flip', i.flip]]; },
  flip2(R, i, f, sc, turn) { const d = turn % 2 ? 'down' : 'right', on = R.air > 0.04 && R.air < 0.2; hop(R, i, sc.H - f, 3.9, 1.75); if (on) { if (d === 'right') i.x = 1; else i.y = -1; } i.flip = on && R.air > 0.06; if (R.air > 0.04 && R.air < 0.5) R.word = d === 'right' ? 'Heelflip' : 'Shuvit'; R.keys = [['ollie', i.ollie], [d, on], ['flip', i.flip]]; },
  grind(R, i, f, sc) { hop(R, i, sc.H - f, 3.5, 1.35); i.grind = (R.sk.mode === 'air' && f < sc.H + 2) || (R.sk.mode === 'grind' && f < sc.H2 - 0.15); if (i.grind) R.word = 'Hold'; R.keys = [['ollie', i.ollie], ['grind', i.grind]]; },
  manual(R, i, f, sc) { i.grind = R.sk.mode === 'ride' && f > sc.H - 0.1 && f < sc.H2 - 0.6; const m = R.sk.man, x = m ? clamp(-(m.bal * 5 + m.bv * 1.6), -1, 1) : 0; i.x = Math.abs(x) > 0.3 ? x : 0; R.word = i.grind ? 'Hold' : ''; R.keys = [['left', i.x < 0], ['grind', i.grind], ['right', i.x > 0]]; },
  grab(R, i, f, sc) { const k = R.sk, h = k.p[1] - sc.lip[1]; i.grab = k.mode === 'air' && R.air > 0.1 && (k.v[1] > -2.2 || h > 0.75); R.word = i.grab ? 'Hold' : ''; R.keys = [['grab', i.grab]]; },
  foot(R, i, f, sc) { i.y = f < sc.end - 0.6 ? 1 : 0; i.run = f < sc.H + 1.6; R.word = i.run ? 'Run' : ''; R.keys = [['run', i.run]]; },
};
// Did the see-through skater do what it should show?
const FINE = { stop: (R) => R.did.skidstop, drop: (R) => R.did.dropin && R.sk.mode === 'ride', ollie: (R) => R.did.land, flip: (R) => R.did.flip, flip2: (R) => R.did.flip, grind: (R) => R.did.grind && !R.did.wall, manual: (R) => R.did.manual, grab: (R) => R.did.grab, foot: (R) => R.did.vault };

export class Coach {
  // view = draws the things, rider = makes the see-through skater, busy = is something else more important right now?
  constructor(game, view, o = {}) { this.g = game; this.view = view; this.o = o; this.things = []; this.old = []; this.trial = null; this.now = null; this.sc = null; this.job = null; this.won = 0; this.wait = 1.2; this.cue = null; this.text = ''; this.turn = 0; this.fade = 0; this.hello = 0; }
  get hints() { return this.g.save.d.hints; }
  get left() { return LESSONS.filter((q) => !this.hints['w.' + q.id]); }
  get all() { return LESSONS.length; }
  get n() { return LESSONS.length - this.left.length + (this.now && this.won > 0 ? 0 : 1); }
  // Should the camera go up a little, so your own head does not hide what is in front of you?
  get lift() { const q = this.sc, s = this.g.sk; return q && q.lane && s.mode === 'ride' && s.speed < 2.5 && !this.off ? 0.48 : 0; }
  // They are only for new skaters, or when you start them again in the settings
  get off() { return !this.g.save.d.learn || !!this.g.race || !!(this.o.busy && this.o.busy()); }
  // Begin again from the start
  start() { for (const q of LESSONS) delete this.hints['w.' + q.id]; this.g.save.d.learn = 1; this.clear(); this.now = null; this.wait = 0.4; this.g.save.soon(); }
  // Not this one, or none at all
  skip(all) { for (const q of all ? this.left : this.now ? [this.now] : []) this.hints['w.' + q.id] = 1; this.clear(); this.now = null; if (all) this.g.save.d.learn = 0; else this.end(); this.g.save.soon(); }
  // Was that the last one?
  end() { if (this.left.length) return; this.g.save.d.learn = 0; this.g.on('lessons', {}); }
  // Take everything away again
  clear(won) {
    for (const t of this.things) t.out(!!won); this.things = []; if (this.sc && this.sc.rail) this.old.push(this.sc.rail); this.sc = null; this.stop(); this.cue = null; if (this.robot) this.robot.on = false;
  }
  // The practice rail is really there: you can grind it and bump into it. It goes away when you are off it
  put(r) { r.solid = this.g.solid; r.solid.addRail(r); this.trial = r; }
  drop(r) { if (!r) return; r.solid.dropRail(r); if (this.trial === r) this.trial = null; }
  sink() { if (!this.old.length) return; const s = this.g.sk; this.old = this.old.filter((r) => { if (s.grind && s.grind.rail === r) return true; this.drop(r); if (r.see) r.see.out(true); return false; }); }
  // Stop looking for a place
  stop() { this.job = null; this.drop(this.trial); }

  // ---- one picture's worth of time. i = what you press
  update(dt, i) {
    const g = this.g, s = g.sk; this.cue = null; this.text = ''; this.sink(); if (this.off) { if (this.now) { this.clear(); this.now = null; } return; }
    // somebody says hello first
    if (this.hello > 0) { this.hello -= dt; return; }
    if (!this.now) { const L = this.left[0]; if (!L) { this.g.save.d.learn = 0; return; } this.now = L; this.phase = 0; this.won = 0; this.lt = 0; this.went = 0; this.turned = 0; this.yaw0 = undefined; this.tries = 0; this.turn = 0; this.miss = 0; }
    const L = this.now; this.lt += dt; this.text = (this.phase === 2 && L.t3) || (this.phase === 1 && L.t2) || (!this.sc && this.tries > 0 && L.t0) || L.t;
    if (!this.sc && this.tries > 6 && !L.t0 && L.id !== 'spot') this.text = 'Go to a flat, empty street. It goes on there';
    if (this.won > 0) { this.won -= dt; if (this.won <= 0) { this.hints['w.' + L.id] = 1; g.save.soon(); this.clear(true); this.now = null; this.wait = 0.25; this.end(); } return; }
    if (s.mode === 'ride' && s.speed > 0.5) { this.went += s.speed * dt; const y = Math.atan2(s.v[0], s.v[2]); if (this.yaw0 !== undefined) this.turned += Math.min(0.3, Math.abs(angDiff(this.yaw0, y))); this.yaw0 = y; }
    // no lesson on the ground yet: look for a free place
    if (!this.sc) {
      this.wait -= dt * (s.speed < 2.5 ? 8 : 1); if (s.live || !(s.mode === 'foot' ? L.id === 'foot' : s.mode === 'ride' && s.u[1] > (L.id === 'grab' || L.id === 'drop' || L.id === 'spot' ? 0.8 : 0.97))) this.stop(); else if (this.wait <= 0) { this.job = this.job || this.plan(L); const r = this.job.next(); if (r.done) { this.job = null; this.trial = null; if (r.value) { this.sc = r.value; this.build(this.sc); } else { this.tries++; this.wait = L.id === 'grab' || L.id === 'drop' ? 2 : 0.5; } } }
      this.anywhere(); return;
    }
    const sc = this.sc, A = sc.lane, f = A ? V.dot(V.sub(s.p, A.p), A.D) : 0, side = A ? V.dot(V.sub(s.p, A.p), A.X) : 0; this.guide(dt, sc, f, side, i); if (this.won > 0) return; this.anywhere(); if (this.won > 0 || !this.sc || this.sc.done || L.id === 'spot') return;
    // you went past it, or far away: put it in front of you again. You did that a few times? Then wait longer, or until you stop
    const far = A ? f > sc.end + 2 || f < -9 || Math.abs(side) > 11 || Math.abs(s.p[1] - A.p[1]) > 2.5 : V.dist(s.p, sc.lip) > 96; sc.gone = far && s.mode !== 'air' && s.mode !== 'grind' && !s.man ? (sc.gone || 0) + dt : 0; if (sc.gone > 0.45) { this.clear(); this.miss++; this.wait = this.miss > 2 ? Math.min(16, this.miss * 3) : 0.15; return; }
    // you stopped next to it, or too close to it: then it comes to you
    sc.idle = A && (s.mode === 'ride' || (s.mode === 'foot' && !s.foot.climb)) && s.speed < 0.35 && (Math.abs(side) > 1.4 || f < -4 || f > (sc.rings ? sc.rings[sc.k][0] : sc.H) + (s.mode === 'foot' ? 0.05 : -2)) ? (sc.idle || 0) + dt : 0; if (sc.idle > 2) { this.clear(); this.wait = 0.1; return; }
    // or you got stuck somewhere on the way
    sc.still = A && s.speed < 0.35 && Math.abs(f) > 0.7 ? (sc.still || 0) + dt : 0; if (sc.still > 7) { this.clear(); this.wait = 0.1; }
  }
  // Doing it somewhere else is just as good
  anywhere() { const L = this.now, s = this.g.sk; if (L.id === 'push' && this.went > 26) this.win(); else if (L.id === 'turn' && this.turned > 5.5) this.win(); else if (L.id === 'boost' && s.boostT > 0) this.win(); else if (L.id === 'foot') { if (s.mode === 'foot') { if (this.phase === 0) this.phase = 1; if (this.phase === 1 && s.foot.climb) this.jumped = 1; else if (this.jumped) { this.jumped = 0; this.phase = 2; this.good(s.p); if (this.sc) this.clear(true); this.stop(); this.sc = { L, lane: null, done: true }; } } else if (this.phase === 2 && s.mode === 'ride') this.win(true); else if (this.phase === 1 && s.mode === 'ride') this.phase = 0; } }
  hear(k, o) {
    const L = this.now; if (!L || this.won > 0) return; const id = L.id; if (k === 'land' && id === 'ollie' && (o.h > 0.2 || o.v > 1.5)) this.win(); else if (k === 'trick') { if (o.kind === 'air' && o.flips.length) { if (id === 'flip' || (id === 'flip2' && o.flips.some((q) => q !== 'kickflip'))) this.win(); } if (o.kind === 'air' && o.grabs.length && id === 'grab') this.win(); if (o.kind === id || (o.kind === 'dropin' && id === 'drop')) this.win(); } else if (k === 'skidstop' && id === 'stop') this.win(); else if (k === 'spot' && id === 'spot') { if (this.phase === 0) { this.phase = 1; this.good(this.g.sk.p); this.clear(true); this.wait = 0.1; } } else if (k === 'go' && id === 'spot' && this.phase === 1) this.win();
  }
  good(p, quiet, n = 14) { const g = this.g; if (!quiet) g.snd.play('goal', { v: 0.35, p: 1.3 }); g.effects.stars([p[0], p[1] + 0.7, p[2]], n, n > 20 ? '#ffd36b' : '#ffd9f0', 2.4); }
  win(quiet) { if (this.won > 0) return; this.won = 1; this.good(this.g.sk.p, quiet, 24); for (const t of this.things) t.out(true); this.things = []; if (this.robot) this.robot.on = false; this.cue = null; }

  // ---- finding a free place ----------------------------------------------------------------------------------------
  // Is the ground flat and empty from a on, this way, for so many meters? Then you get the heights of it
  free(a, D, len, wide) {
    const S = this.g.solid, W = this.g.world, Y = [a[1]]; let y = a[1]; for (let k = 1; k <= Math.ceil(len / 0.5); k++) {
      const x = a[0] + D[0] * k * 0.5, z = a[2] + D[2] * k * 0.5, h = S.ground(x, y + 0.45, z, 1); if (!h || Math.abs(h.y - y) > 0.07 || h.n[1] < 0.985 || ROUGH.has(h.feel)) return null; y = h.y; Y.push(y); if (W.keepOut && W.keepOut(x, y, z)) return null;
      if (S.push([x, y + wide + 0.1, z], wide, 1).length || S.bar([x, y + 0.1, z], [x, y + 1.3, z], wide)) return null; if (k % 2) for (const o of [-wide, wide]) { const q = S.ground(x + D[2] * o, y + 0.4, z - D[0] * o, 1); if (!q || Math.abs(q.y - y) > 0.12) return null; }
    }
    return Y;
  }
  lane(p, yaw, len, wide) {
    const D = [Math.sin(yaw), 0, Math.cos(yaw)], X = [D[2], 0, -D[0]], Y = this.free(p, D, len, wide), S = this.g.solid; if (!Y) return null;
    // from meters to a place: f = forwards, o = to the left
    return { p: p.slice(), yaw, D, X, len, at(f, o = 0) { const k = clamp(f / 0.5, 0, Y.length - 1.001), n = Math.floor(k), y = lerp(Y[n], Y[n + 1], k - n), x = p[0] + D[0] * f + X[0] * o, z = p[2] + D[2] * f + X[2] * o, h = o ? S.ground(x, y + 0.4, z, 1) : null; return [x, h ? h.y : y, z]; } };
  }
  // Looks around for a good place, a little every picture so the game never stutters
  *plan(L) {
    const g = this.g, s = g.sk; if (L.id === 'grab') return yield* this.ramp(L); if (L.id === 'drop') return yield* this.top(L); if (L.id === 'spot') return { L, lane: null, lip: s.p.slice() }; const v = Math.hypot(s.v[0], s.v[2]), yaw = s.mode === 'foot' ? s.foot.yaw : v > 0.8 ? Math.atan2(s.v[0], s.v[2]) : s.yaw, run = clamp(v * 0.55, 0, 4.5); let n = 0;
    for (const [k, o] of L.id === 'push' ? AHEAD : TRY) {
      const p = [s.p[0], s.p[1], s.p[2]], len = L.len * k + run, A = this.lane(p, yaw + o, len, L.wide * (k < 1 ? 0.88 : 1)); if (++n % 4 === 0) yield; if (!A) continue; const sc = this.lay(L, A, run, k); if (!sc) continue; if (sc.rail) this.put(sc.rail);
      if (L.ghost && !(yield* this.rehearse(sc))) { this.drop(sc.rail); continue; } return sc;
    }
    return null;
  }
  // What stands where, in meters along the lane
  lay(L, A, run, k) {
    const id = L.id, sc = { L, lane: A, k }; if (id === 'push') { sc.H = 8.5 * k + run; sc.end = sc.H; } else if (id === 'turn') { const w = 2 * k, a = 7 * k + run, b = 14.5 * k + run; sc.rings = [[a, w], [b, -w]]; for (const [q, r] of [[[0, 0], [a, w]], [[a, w], [b, -w]]]) { const P = A.at(...q), Q = A.at(...r), d = V.sub(Q, P), l = Math.hypot(d[0], d[2]); if (!this.free(P, [d[0] / l, 0, d[2] / l], l + 1, 0.55)) return null; } sc.end = b; } else if (id === 'grind') { sc.H = 9 * k + run; sc.H2 = sc.H + 5; sc.end = sc.H2 + 1; sc.rail = { pts: [A.at(sc.H, 0), A.at(sc.H2, 0)].map((q) => [q[0], q[1] + 0.34, q[2]]), kind: 'rail', out: null, r: 0.035, name: 'Practice rail', feel: FEEL.metal, easy: 0.5, id: 'practice' }; } else if (id === 'manual') { sc.H = 7 * k + run; sc.H2 = sc.H + 9 * k; sc.end = sc.H2; } else if (id === 'stop') { sc.H = 8 * k + run; sc.H2 = sc.H + 3.2; sc.end = sc.H2; } else if (id === 'boost') { sc.H = 7 * k + run; sc.H2 = sc.H + 4.2; sc.end = sc.H2 + 1; } else if (id === 'foot') { sc.H = 7 * k + run * 0.6; sc.end = sc.H + 4; const w = 1.5; sc.rail = { pts: [A.at(sc.H, w), A.at(sc.H, -w)].map((q) => [q[0], q[1] + 0.52, q[2]]), kind: 'rail', out: null, r: 0.035, name: 'Practice rail', feel: FEEL.metal, easy: 0, id: 'practice' }; } else { sc.H = 9.5 * k + run; sc.end = sc.H + 1; }
    if (L.ghost) { const side = id === 'grind' ? 0.34 : id === 'foot' ? 0.5 : 0, f0 = Math.max(0.3, sc.H - (id === 'foot' ? 5.5 : 7)); sc.start = { p: A.at(f0, side), yaw: A.yaw, v: id === 'foot' ? 4.6 : L.ghost, foot: id === 'foot' }; sc.stop = Math.min(A.len - 0.3, (sc.H2 || sc.H) + (id === 'manual' ? 1.6 : 4.4)); }
    return sc;
  }
  // The see-through skater tries it first, out of sight. Only when it works you get to see it
  *rehearse(sc) { const R = this.robot = this.robot && this.robot.sk.world === this.g.world ? this.robot : new Robot(this.g.world, this.g.save.d.goofy); R.sk.goofy = !!this.g.save.d.goofy; R.on = false; for (const turn of sc.L.id === 'flip2' ? [0, 1] : [0]) { R.begin(sc); for (let k = 0; k < 330; k++) { R.step(STEP, sc, turn); if (R.fell) return false; if (this.over(R, sc)) break; if (k % 80 === 79) yield; } if (!FINE[sc.L.id](R)) return false; } R.end = 9; return true; }
  over(R, sc) { if (sc.L.id === 'stop' || sc.L.id === 'drop') return (R.did[sc.L.id === 'stop' ? 'skidstop' : 'dropin'] && (R.after = (R.after || 0) + STEP) > 0.8) || R.t > 6; return sc.lane ? R.f > sc.stop || R.t > 6 : (R.did.land && R.t > 1 && (R.after = (R.after || 0) + STEP) > 0.75) || R.t > 6; }
  // A ramp to fly out of: the nearest one where the see-through skater can do it too
  *ramp(L) {
    const g = this.g, S = g.solid, p = g.sk.p, list = S.rails.filter((r) => r.kind === 'coping' && r.out && Math.abs(r.out[1]) < 0.3 && r.len > 2.4).map((r) => { let s = r.len / 2, d = 1e9; for (let k = 0.25; k <= 0.76; k += 0.25) { const q = S.along(r, r.len * k), e = V.dist(q.p, p); if (e < d) { d = e; s = r.len * k; } } return { r, s, d }; }).filter((q) => q.d < 90).sort((a, b) => a.d - b.d).slice(0, 9); yield;
    for (const { r, s } of list) {
      const c = S.along(r, s), O = V.norm([r.out[0], 0, r.out[2]]); let a = null; for (let d = 2.4; d < 10 && !a; d += 0.4) { const q = S.ground(c.p[0] + O[0] * d, c.p[1] + 0.5, c.p[2] + O[2] * d, 7); if (q && q.n[1] > 0.99 && c.p[1] - q.y > 0.9 && c.p[1] - q.y < 3.2 && !ROUGH.has(q.feel)) a = { d: d + 0.9, H: c.p[1] - q.y }; } yield; if (!a) continue;
      const st = S.ground(c.p[0] + O[0] * a.d, c.p[1] + 0.5, c.p[2] + O[2] * a.d, 7); if (!st || st.n[1] < 0.99) continue; const start = [st.x, st.y, st.z];
      for (const more of [0.75, 1.15, 0.5]) { const sc = { L, lane: null, lip: c.p.slice(), O, start: { p: start, yaw: Math.atan2(-O[0], -O[2]), v: Math.sqrt(2 * G * (a.H + more)) }, end: 0 }; if (this.robot) this.robot.after = 0; if (yield* this.rehearse(sc)) return sc; }
    }
    return null;
  }

  // The top of a ramp where you can drop in: the nearest one with room to stand
  *top(L) {
    const g = this.g, S = g.solid, p = g.sk.p, list = S.rails.filter((r) => r.kind === 'coping' && r.out && Math.abs(r.out[1]) < 0.3 && r.len > 1.8).map((r) => { let s = r.len / 2, d = 1e9; for (let k = 0.25; k <= 0.76; k += 0.25) { const q = S.along(r, r.len * k), e = V.dist(q.p, p); if (e < d) { d = e; s = r.len * k; } } return { r, s, d }; }).filter((q) => q.d < 90).sort((a, b) => a.d - b.d).slice(0, 14); yield;
    for (const { r, s } of list) {
      const c = S.along(r, s), O = V.norm([r.out[0], 0, r.out[2]]), at = (d) => { const q = S.ground(c.p[0] + O[0] * d, c.p[1] + 0.4, c.p[2] + O[2] * d, 7); return q && { x: q.x, y: q.y, z: q.z, n: q.n[1], feel: q.feel }; }, a = at(-0.75), b = at(-1.2), low = at(2.6); yield;
      if (!a || !b || !low || a.n < 0.98 || b.n < 0.98 || Math.abs(a.y - c.p[1]) > 0.15 || Math.abs(b.y - a.y) > 0.05 || ROUGH.has(a.feel) || c.p[1] - low.y < 0.5 || c.p[1] - low.y > 2.4 || S.push([a.x, a.y + 0.8, a.z], 0.3, 1).length) continue;
      const sc = { L, lane: null, lip: [a.x, a.y, a.z], O, start: { p: [a.x, a.y, a.z], yaw: Math.atan2(O[0], O[2]), v: 0 }, end: 0 }; if (yield* this.rehearse(sc)) return sc;
    }
    return null;
  }

  // ---- putting it there, and what happens while you do it ---------------------------------------------------------
  build(sc) {
    const V3 = this.view, A = sc.lane, L = sc.L, T = this.things, id = L.id, add = (t) => { T.push(t); return t; }, line = (a, b, o = 0) => { const P = []; for (let f = a; f < b + 0.01; f += 0.5) P.push(A.at(Math.min(f, b), typeof o === 'function' ? o(f) : o)); return P; };
    if (id === 'push') { add(V3.path(line(1.2, sc.H + 0.6), 0.9)); sc.see = add(V3.ring(A.at(sc.H), A.yaw, 1.5)); } else if (id === 'turn') { const [[a, w], [b, u]] = sc.rings, bend = (f) => (f < a ? w * smooth(0, 1, f / a) : lerp(w, u, smooth(0, 1, (f - a) / (b - a)))); add(V3.path(line(1.2, b, bend), 0.9)); sc.see = sc.rings.map(([f, o], n) => add(V3.ring(A.at(f, o), A.yaw + (n ? -0.35 : 0.2), 1.35, n))); sc.k = 0; } else if (id === 'ollie' || id === 'flip' || id === 'flip2') { add(V3.path(line(1.2, sc.H - 1.6), 0.9)); sc.see = add(V3.bar(A.at(sc.H, 1.35), A.at(sc.H, -1.35), 0.24)); } else if (id === 'grind') { add(V3.path(line(1.2, sc.H - 0.9, 0.4), 0.9)); sc.see = V3.rail(...sc.rail.pts, this.g.solid); } else if (id === 'foot') sc.see = V3.rail(...sc.rail.pts, this.g.solid); else if (id === 'stop') { add(V3.path(line(1.2, sc.H - 0.3), 0.9)); sc.see = add(V3.strip(line(sc.H, sc.H2), 1.5)); } else if (id === 'drop') sc.see = add(V3.beam(sc.lip)); else if (id === 'manual') sc.see = add(V3.strip(line(sc.H, sc.H2), 1.3)); else if (id === 'boost') sc.see = add(V3.pad(line(sc.H, sc.H2), 2)); else if (id === 'spot') { if (this.phase === 0) sc.see = add(V3.spot(this.g.sk.p)); } else if (id === 'grab') { const P = [], d = V.dist([sc.lip[0], 0, sc.lip[2]], [sc.start.p[0], 0, sc.start.p[2]]); for (let f = 0; f < d; f += 0.3) { const q = this.g.solid.ground(sc.start.p[0] - sc.O[0] * f, sc.lip[1] + 0.4, sc.start.p[2] - sc.O[2] * f, 7); if (q) P.push([q.x, q.y, q.z]); } P.push(sc.lip); add(V3.path(P, 1.1)); sc.see = add(V3.beam(sc.lip)); }
    if (sc.rail) { sc.rail.see = sc.see; if (!this.miss) this.g.snd.play('lock', { kind: 'metal', k: 0.35, v: 0.5 }); }
    if (L.ghost) { this.robot.begin(sc); this.robot.on = true; this.turn = 0; this.rest = 0.25; }
  }
  guide(dt, sc, f, side, i) {
    const id = sc.L.id, s = this.g.sk, A = sc.lane, R = this.robot, was = sc.f0 ?? f; sc.f0 = f; if (sc.done) return; const cross = (h) => was < h && f >= h;
    // rings: go through them
    if (id === 'push') { this.cue = { p: V.add(A.at(sc.H), [0, 2.95, 0]), keys: [['up', i.y > 0.3]], word: '' }; if (cross(sc.H) && Math.abs(side) < 2.1) { sc.see.hit(); this.win(); } return; }
    if (id === 'turn') { const [h, o] = sc.rings[sc.k], left = o > 0; this.cue = { p: V.add(A.at(h, o), [0, 2.65, 0]), keys: [[left ? 'left' : 'right', left ? i.x < -0.3 : i.x > 0.3]], word: '' }; if (cross(h)) { if (Math.abs(side - o) < 2) { sc.see[sc.k].hit(); this.g.snd.play('gate', { n: sc.k }); if (++sc.k > 1) this.win(); } else { this.clear(); this.wait = 0.3; } } return; }
    if (id === 'boost') { const on = f > sc.H - 3.5; this.cue = { p: V.add(A.at((sc.H + sc.H2) / 2), [0, 1.5, 0]), keys: [['boost', false]], word: on ? 'Now!' : '' }; return; }
    if (id === 'spot') { if (this.phase === 0) { sc.see.pin = s.p; this.cue = { p: V.add(s.p, [0, 1.68, 0]), keys: [['spot', false]], word: '' }; } else { if (V.dist(s.p, sc.lip) > 5) this.cue = { p: V.add(s.p, [0, 1.68, 0]), keys: [['back', false]], word: '' }; } return; }
    if (id === 'drop') { // standing up there? Then the button is yours
      const d = V.dist(s.p, sc.lip), up = s.p[1] > sc.lip[1] - 0.4, st = s.mode === 'stall' && s.stall.deck; this.phase = d < 14 && !up && !st ? 1 : 0;
      if (st) { this.mine = true; this.cue = { p: V.add(s.p, [0, 1.75, 0]), keys: [['grind', i.grind]], word: s.stall.t < 0.4 ? 'Hold' : 'Let go!', hot: s.stall.t >= 0.4 }; if (R) R.on = false; this.rest = 0.6; return; }
    }
    if (id === 'manual' && sc.see.fill) sc.see.fill(s.man ? clamp(f - sc.H, 0, sc.H2 - sc.H) : 0);
    // Close to it? Then the keys belong to you, not to the see-through skater
    const a = sc.H - f, near = A && (s.speed > 1.2 || s.skid) && a < Math.max(6, s.speed * 1.5) && Math.abs(side) < 2.6 && id !== 'foot'; let mine = null; if (A && near && (a > (id === 'stop' ? -3.4 : -0.4) || s.mode === 'air' || s.mode === 'grind')) {
      const go = Math.max(1, s.speed * (id === 'grind' ? 0.27 : 0.36)), up = s.mode === 'air' || s.mode === 'grind'; if (id === 'stop') { const on = a < 0.3; mine = { p: V.add(A.at(sc.H + 1), [0, 1.25, 0]), keys: [['down', i.y < -0.4], ['turnb', i.nollie]], word: on ? 'Hold!' : '', hot: on }; } else if (id === 'manual') { if (!s.man && f < sc.H2 - 1) mine = { p: V.add(A.at(Math.max(sc.H + 0.4, f + 2.5)), [0, 1.2, 0]), keys: [['grind', i.grind]], word: a < 0.6 ? 'Hold!' : 'Hold' }; } else { const top = V.add(A.at(sc.H), [0, id === 'grind' ? 1.15 : 1.05, 0]), keys = [['ollie', i.ollie]]; let word = i.ollie ? (a < go + s.speed * 0.12 ? 'Let go!' : 'Hold') : a > go ? 'Hold' : ''; if (id === 'flip') keys.push(['flip', i.flip]); else if (id === 'flip2') keys.push(['right', i.x > 0.4], ['flip', i.flip]); else if (id === 'grind') keys.push(['grind', i.grind]); if (up) word = id === 'grind' ? 'Hold!' : id === 'ollie' ? '' : 'Tap!'; mine = { p: top, keys, word, hot: word.endsWith('!') }; }
    }
    // rolled into the bar instead of jumping over it
    if (sc.see.knock && cross(sc.H) && Math.abs(side) < 1.4 && s.mode === 'ride') { sc.see.knock(); this.g.snd.play('clatter', { v: 0.3 }); }
    // the see-through skater: over and over again, until you can do it
    if (sc.L.ghost && R) { if (R.on) { R.step(dt, sc, this.turn); if (this.over(R, sc) || R.fell) { R.on = false; R.after = 0; this.rest = 0.9; this.turn++; } } else if (!mine && (this.rest -= dt) <= 0) { R.after = 0; R.begin(sc); R.on = true; } if (R.on && !mine && this.fade > 0.3) { const k = R.sk; this.cue = { p: [k.p[0], k.p[1] + (k.mode === 'foot' ? 1.75 : 1.85), k.p[2]], keys: R.keys, word: R.word }; } }
    // the ramp can be far away: say how far
    if (id === 'grab' || id === 'drop') { const d = V.dist(s.p, sc.lip); if (d > 13) this.cue = { p: V.add(sc.lip, [0, 3.1, 0]), keys: [], word: Math.round(d) + ' m' }; }
    this.mine = !!mine; if (mine) this.cue = mine; else if (id === 'foot' && this.phase === 0 && s.mode === 'ride' && s.speed < 2.5) this.cue = { p: V.add(s.p, [0, 1.68, 0]), keys: [['board', false]], word: '' };
  }

  // ---- drawing -----------------------------------------------------------------------------------------------------
  draw(dt, on = true) {
    const R = this.robot, sc = this.sc, s = this.g.sk; this.view.update(dt, on); const see = on && R && R.on && sc && !sc.done && !this.off; let want = 0; if (see) { const d = V.dist(R.sk.p, s.p), left = sc.lane && sc.L.id !== 'stop' ? (sc.stop - R.f) / 1.4 : (0.75 - (R.after || 0)) / 0.3; want = clamp(R.t / 0.3) * clamp(left) * smooth(0.9, 2.4, d) * (this.mine ? 0.45 : 1); } this.fade = want; if (want > 0.01) { const g = this.g; if (!this.ghost) this.ghost = this.o.rider(g.save.d.look, g.save.d.board); this.ghost.show(true); if (R.n !== this.seen) { this.seen = R.n; this.ghost.fresh(); } this.ghost.update(R.sk, dt); this.ghost.alpha(want); } else if (this.ghost) this.ghost.show(false);
  }
  hide() { this.view.update(0, false); if (this.ghost) this.ghost.show(false); }
  // A new map, or new clothes
  forget() { this.clear(); for (const r of this.old) this.drop(r); this.old = []; this.now = null; this.robot = null; this.wait = 1.2; this.view.wipe(); this.undress(); }
  undress() { if (this.ghost) { this.ghost.free(); this.ghost = null; } }
}
