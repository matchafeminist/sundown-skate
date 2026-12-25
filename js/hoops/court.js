// The courts, two on every map, and the referee: who is in line, who has the ball, what counts.
// The referee runs on the server for the big session, in the host's browser for a party, and in your own when you are alone.
// Nothing in here draws anything.
import { Flight, toss, spinBack, BALL, RIM, HOOP, LEN, WIDE, flip, turn } from './ball.js';

// Four courts, and each one looks like the place it is in. o = the middle of the line under the first hoop, d = which way the court goes from there [x, z]
// style: js/world/court.js knows how to build it. cage: there is a fence, and the ball bounces off it
export const COURTS = {
  bay: [{ n: 'A', name: 'Schoolyard Court', o: [96, 20.5, -72.3], d: [0, 1], c: '#e0703a', style: 'school', cage: 0 }, { n: 'B', name: 'Beach Court', o: [-90, 3.4, 112.5], d: [1, 0], c: '#2fa39a', style: 'beach', cage: 0 }],
  city: [{ n: 'A', name: 'River Cage', o: [104, 0, 77.5], d: [1, 0], c: '#ff6fae', style: 'cage', cage: 1 }, { n: 'B', name: 'Skyline Court', o: [137, 12, -49], d: [0, 1], c: '#4fd6e8', style: 'roof', cage: 2 }],
};
export const SIZE = { u: WIDE, w: LEN / 2, len: LEN, arc: 5.3, key: 1.75, ft: 4.25 }; // half as wide, half as long, the whole length, the long shot line, the painted box
// The same court seen from its other end
export const endOf = (C, e) => (e ? C.back || (C.back = { ...C, o: [C.o[0] + C.d[0] * LEN, C.o[1], C.o[2] + C.d[1] * LEN], d: [-C.d[0], -C.d[1]], end: 1 }) : C);
export const midOf = (C) => [C.o[0] + (C.d[0] * LEN) / 2, C.o[1], C.o[2] + (C.d[1] * LEN) / 2];
export { flip, turn, LEN };
// From the world to the court and back. On the court: [sideways, up, away from the hoop line]
export const inC = (C, p) => { const x = p[0] - C.o[0], z = p[2] - C.o[2]; return [x * C.d[1] - z * C.d[0], p[1] - C.o[1], x * C.d[0] + z * C.d[1]]; };
export const outC = (C, q) => [C.o[0] + q[0] * C.d[1] + q[2] * C.d[0], C.o[1] + q[1], C.o[2] - q[0] * C.d[0] + q[2] * C.d[1]];
export const turnIn = (C, v) => [v[0] * C.d[1] - v[2] * C.d[0], v[1], v[0] * C.d[0] + v[2] * C.d[1]];
export const turnOut = (C, v) => [v[0] * C.d[1] + v[2] * C.d[0], v[1], -v[0] * C.d[0] + v[2] * C.d[1]];
export const toRim = (q) => Math.hypot(q[0] - HOOP[0], q[2] - HOOP[2]);
// Is it on the court? m = how many meters outside still count. half: only the first half
export const onC = (q, m = 0, half = false) => Math.abs(q[0]) < SIZE.u + m && q[2] > -m && q[2] < (half ? SIZE.w : LEN) + m && q[1] > -1.2 && q[1] < 4;

export const RULE = { to: 11, count: 3600, check: 1500, score: 2100, dead: 1300, over: 6500, clock: 20000, long: 24000, wait: 1500, hold: 90000, idle: 25000 }; // points to win, and milliseconds
const SPOT = [0, BALL, SIZE.ft + 1.4], num = (v) => (Number.isFinite(v) ? v : 0), clamp = (v, a, b) => Math.min(b, Math.max(a, num(v))), trio = (a, m) => (Array.isArray(a) && a.length === 3 ? a.map((v) => clamp(v, -m, m)) : null), r3 = (a) => a.map((v) => Math.round(v * 1000) / 1000);
// Where everybody stands when the ball comes in: the one with the ball, the helper, and the two who defend. FULL: from one end to the other
const PLACE = { o: [[0, 7.9], [-3.7, 5.2]], d: [[0, 6.1], [-2.7, 4.1]] }, FULL = { o: [[0, LEN - 2.4], [-3.6, LEN - 5.4]], d: [[0, LEN - 7], [-2.8, LEN - 10.5]] };

export class Court {
  // all: every game goes over the whole court (the big session). Without it, one on one stays on the first half
  constructor(i, epoch = 0, C = {}, all = false) { this.i = i; this.cage = C.cage | 0; this.all = all; this.n = epoch; this.q = []; this.stay = null; this.g = null; this.ev = []; this.due = true; this.seen = new Map(); this.reach = new Map(); this.trk = new Map(); this.shook = new Map(); this.slick = null; this.moved = -1e9; this.put(0, SPOT, [0, 0, 0]); }
  say(...e) { this.ev.push(e); this.due = true; }
  // ---- the ball
  // A new flight. by = who threw it
  put(t, p, v, w = [0, 0, 0], o = {}) { this.b = { n: ++this.n, o: 0, t: Math.round(t), p: r3(p), v: v.map((x) => Math.round(x * 1e4) / 1e4), w: w.map((x) => Math.round(x * 100) / 100), by: o.by || 0, k: o.k || '', to: o.to || 0, two: o.two ? 1 : 0, g: o.g || 0, c: this.cage }; this.F = new Flight(this.b); this.idle = 0; this.due = true; }
  // The ball never jumps to another place: somebody throws it back in, to the middle of the closer half
  home(t, p) { const s = p[2] > LEN / 2 ? flip(SPOT) : SPOT, a = [p[0], Math.max(p[1], BALL), p[2]]; let best = null, far = 1e9; this.lost = 0;
    // a few ways to throw it, with more or less spin. The one that comes to lie closest to the middle wins
    for (const k of [0.45, 0.65, 0.85]) for (const deg of [50, 60]) for (const hz of [3, 7]) { const v = toss(a, [a[0] + (s[0] - a[0]) * k, BALL, a[2] + (s[2] - a[2]) * k], deg); if (!v) continue; const w = spinBack(v, hz), F = new Flight({ p: a, v, w, c: this.cage }).to(7), d = Math.hypot(F.p[0] - s[0], F.p[2] - s[2]); if (d < far) { far = d; best = { v, w }; } }
    this.put(t, a, best ? best.v : [0, 0.5, 0], best ? best.w : [0, 0, 0], { k: 'back' }); }
  // Where the one with the ball was last seen
  get held() { const h = this.hp && this.hp[0] === this.b.o ? this.hp[1] : null; return h ? [h[0], Math.max(0, h[1]) + 0.6, h[2]] : SPOT; }
  give(id, t) { const g = this.g; this.b = { n: ++this.n, o: id, t: Math.round(t), p: SPOT, v: [0, 0, 0], w: [0, 0, 0], by: id, k: '', to: 0, two: 0, g: 0, c: this.cage }; this.F = null; this.due = true; if (!g) return; const T = this.team(id); if (T !== g.ps) { g.ps = T; g.cl = g.full ? 1 : 0; g.sc = t + this.clock; this.say('turn', id); } else if (this.shotBy === T) g.sc = t + this.clock; this.shotBy = -1; }
  get clock() { return this.g && this.g.full ? RULE.long : RULE.clock; }
  // Which hoop is it about right now? The one that the team with the ball wants to score on
  get aim() { const g = this.g; return g ? g.end[g.ps] || 0 : 0; }
  rim(q, e = this.aim) { return toRim(e ? flip(q) : q); }
  team(id) { const g = this.g; return !g ? -1 : g.T[0].includes(id) ? 0 : g.T[1].includes(id) ? 1 : -1; }
  who(id) { return this.at(id); }

  // ---- what players say. at(id) = { q: place on this court, foot } or null
  hear(id, m, t, at) {
    this.at = at; const a = m.a, g = this.g, b = this.b, me = at(id); if (a === 'join') { this.join(id, m.m === 2 ? 2 : 1, t); return; } if (a === 'quit') { this.leave(id, t); return; } if (!me || !me.foot) return; const T = this.team(id), live = !g || (g.ph === 'live' && T >= 0); this.seen.set(id, t);
    if (a === 'drop') { if (b.o === id && !g) this.put(t, trio(m.p, 40) && onC(m.p, 3) ? m.p : SPOT, [0, 0.5, 0], [0, 0, 0], { by: id }); return; }
    if (!live) return;
    if (a === 'grab') {
      if (b.o || (m.n !== b.n)) return; const F = this.F; F.to((t - b.t) / 1000); if (b.by === id && F.t < 0.3) return; const free = F.rim || F.board || F.floor || (b.k !== 'shot' && b.k !== 'lob'); if (!free || (F.made && F.p[1] > 1.4)) return; if (Math.hypot(F.p[0] - me.q[0], F.p[2] - me.q[2]) > 2.1 || F.p[1] - me.q[1] > 2.4) return; this.give(id, t); return;
    }
    if (a === 'steal') { this.steal(id, me, t); return; }
    if (a === 'block') { this.block(id, me, m, t); return; }
    if (a === 'move') { this.fool(id, me, m, t); return; }
    // whoever throws already sees the ball fly. If it was not allowed, they have to hear where it really is
    if (['shot', 'pass', 'lob', 'oop'].includes(a)) this.due = true; if (a === 'oop') { this.oop(id, me, m, t); return; }
    if ((a === 'shot' || a === 'pass' || a === 'lob') && b.o === id) {
      const p = trio(m.p, 40), v = trio(m.v, 14), w = trio(m.w, 60), at0 = clamp(m.t, t - 700, t + 60); if (!p || !v || !w || Math.hypot(p[0] - me.q[0], p[2] - me.q[2]) > 2.6 || p[1] > 3.4 || p[1] < 0) return; const f = Array.isArray(m.f) && m.f.length === 2 && Math.hypot(num(m.f[0]) - me.q[0], num(m.f[1]) - me.q[2]) < 2.2 ? [num(m.f[0]), 0, num(m.f[1])] : me.q;
      if (a === 'pass') { this.put(at0, p, v, w, { by: id, k: 'pass', to: m.to | 0 }); return; } if (g && !g.cl) return; if (a === 'lob') { const o = m.to | 0; if (o !== id && at(o) && (!g || this.team(o) === T)) this.put(at0, p, v, w, { by: id, k: 'lob', to: o }); return; } this.put(at0, p, v, w, { by: id, k: 'shot', two: this.rim(f, g ? g.end[T] : m.e === 1 ? 1 : 0) > SIZE.arc, g: m.g === 1 || m.g === 2 ? m.g : 0 }); this.shotBy = T; this.say('shot', id, m.g ? 1 : 0, clamp(m.c, 0, 1));
    }
  }
  steal(id, me, t) {
    const g = this.g, b = this.b, T = this.team(id); if (!g || !b.o || this.team(b.o) === T || t - (this.reach.get(id) || -1e9) < 850) return; this.reach.set(id, t); const o = this.at(b.o); if (!o) return; const d = Math.hypot(o.q[0] - me.q[0], o.q[2] - me.q[2]); if (d > 1.35) return;
    // from the front it works more often than from behind
    const s0 = this.slick && this.slick.id === b.o ? this.slick : null, age = s0 ? t - s0.t : 1e9, safe = !s0 ? 1 : s0.k === 'behind' && age < 500 ? 0.15 : s0.k === 'spin' && age < 600 ? 0.3 : s0.k === 'cross' && age < 320 ? 1.4 : 1, f = (this.rim(me.q) < this.rim(o.q) ? 0.34 : 0.2) * (d < 0.85 ? 1 : 0.7) * safe; if ((this.luck || Math.random)() > f) { this.say('miss', id); return; } const k = 1 / (d || 1), s = this.i % 2 ? 1 : -1, x = (me.q[0] - o.q[0]) * k, z = (me.q[2] - o.q[2]) * k; this.put(t, [o.q[0] + x * 0.35, 0.45, o.q[2] + z * 0.35], [x * 2 - z * s, 1.2, z * 2 + x * s], [0, 0, 0], { by: b.o, k: 'poke' }); this.say('steal', id);
  }
  block(id, me, m, t) {
    const g = this.g, b = this.b, T = this.team(id); if (!g || m.n !== b.n) return; const v = trio(m.v, 6); if (!v || me.q[1] < 0.1) return;
    // in the hands of somebody who is on the way to a dunk
    if (b.o) { const o = this.at(b.o); if (!m.d || !o || this.team(b.o) === T || o.q[1] < 0.15 || Math.hypot(o.q[0] - me.q[0], o.q[2] - me.q[2]) > 1.2) return; this.put(t, [o.q[0], o.q[1] + 1.3, o.q[2]], v, [0, 0, 0], { by: id, k: 'block' }); this.say('block', id); return; }
    const F = this.F.to((t - b.t) / 1000); if ((b.k !== 'shot' && b.k !== 'lob') || this.team(b.by) === T || F.rim || F.board || F.made || (b.k === 'shot' && (F.t > 0.8 || F.v[1] < -1.2)) || Math.hypot(F.p[0] - me.q[0], F.p[2] - me.q[2]) > 1.7) return; this.put(t, F.p, v, [3, 0, 3], { by: id, k: 'block' }); this.say('block', id);
  }

  // The one with the ball makes a move. Somebody who runs the wrong way, or just grabbed at the ball, can lose their footing
  fool(id, me, m, t) {
    const g = this.g, T = this.team(id), k = m.k, D = Array.isArray(m.d) && m.d.length === 2 ? m.d.map((v) => clamp(v, -1, 1)) : null; if (!g || this.b.o !== id || !D || !['cross', 'spin', 'behind', 'back'].includes(k) || t - this.moved < 420) return; this.moved = t; this.slick = { id, k, t };
    for (const x of g.T[1 - T]) { const o = this.at(x); if (!o || !o.foot || o.q[1] > 0.15 || t - (this.shook.get(x) ?? -1e9) < 5000) continue; const du = o.q[0] - me.q[0], dw = o.q[2] - me.q[2], d = Math.hypot(du, dw); if (d > 1.75 || this.rim(o.q) > this.rim(me.q) + 0.3) continue;
      const v = this.speed(x, t), wrong = -(v[0] * D[0] + v[1] * D[1]), grabbed = t - (this.reach.get(x) ?? -1e9) < 480, chance = Math.min(0.75, 0.02 + (wrong > 0.9 ? 0.22 + 0.13 * Math.min(3, wrong - 0.9) : 0) + (grabbed ? 0.38 : 0)); if ((this.luck || Math.random)() > chance) continue; this.shook.set(x, t); this.say('ankles', x, id, k, grabbed || wrong > 2.6 ? 1 : 0); }
  }
  // How fast somebody ran in the last moment [sideways, away from the hoop]
  speed(id, t) { const L = this.trk.get(id); if (!L || L.length < 2) return [0, 0]; const a = L.find((x) => t - x[0] < 330) || L[0], b = L[L.length - 1], s = (b[0] - a[0]) / 1000; return s < 0.05 ? [0, 0] : [(b[1] - a[1]) / s, (b[2] - a[2]) / s]; }
  // Caught in the air and dunked. The lob has to be for you, up at the ring, and you have to be there
  oop(id, me, m, t) {
    const b = this.b, g = this.g, e = g ? this.aim : m.e === 1 ? 1 : 0; if (b.o || b.k !== 'lob' || b.to !== id || m.n !== b.n || (g && !g.cl)) return; const at0 = clamp(m.t, t - 700, t + 60), F = new Flight(b).to((at0 - b.t) / 1000); if (F.floor || F.p[1] < 1.7 || this.rim(F.p, e) > 0.95 || this.rim(me.q, e) > 2 || me.q[1] < 0.12) return;
    const from = b.by; const h = [HOOP[0], RIM + 0.1, HOOP[2]]; this.put(at0, e ? flip(h) : h, [0, -4.4, 0], [0, 0, 0], { by: id, k: 'shot' }); this.shotBy = this.team(id); this.say('oop', id, from);
  }

  // ---- the line. m = 1: one on one, m = 2: two on two
  join(id, m, t) { if (this.g && this.team(id) >= 0 && this.g.ph !== 'over') return; const e = this.q.find((x) => x.id === id); if (this.stay && this.stay.ids.includes(id)) { if (this.stay.m === m) return; this.stay = null; } if (e) { if (e.m === m) return; e.m = m; e.t = t; } else if (this.q.length < 24) this.q.push({ id, m, t }); this.due = true; }
  leave(id, t = 0) {
    const n = this.q.length; this.q = this.q.filter((x) => x.id !== id); if (n !== this.q.length) this.due = true; if (this.stay && this.stay.ids.includes(id)) { this.stay = null; this.due = true; } this.seen.delete(id); this.reach.delete(id); this.trk.delete(id); this.shook.delete(id);
    const g = this.g, T = this.team(id); if (g && T >= 0) { if (g.ph !== 'over') this.end(1 - T, t, 1); g.gone = (g.gone || []).concat(id); } if (this.b.o === id) this.put(t, this.held, [0, 0.5, 0]);
  }
  start(m, A, B, t) { this.q = this.q.filter((x) => !A.includes(x.id) && !B.includes(x.id)); this.stay = null; const full = this.all || m === 2; this.g = { m, full: full ? 1 : 0, end: full ? [0, 1] : [0, 0], T: [A, B], s: [0, 0], ph: 'count', e: t + RULE.count, k: 0, ps: 1, cl: 1, sc: 0, win: -1, t0: t, turn: [0, 0], quit: 0 }; for (const id of [...A, ...B]) this.seen.set(id, t); this.line(0, t); this.say('start', m); }
  // Everybody to their places, and this team gets the ball
  line(T, t) { const g = this.g, O = g.T[T], D = g.T[1 - T], k = g.m === 2 ? g.turn[T]++ % 2 : 0; g.k++; g.ps = T; g.cl = 1; const P = g.full ? FULL : PLACE, on = (q) => (g.end[T] ? [-q[0], LEN - q[1]] : q); g.at = O.map((id, i) => [id, ...on(P.o[i === k ? 0 : 1])]).concat(D.map((id, i) => [id, ...on(P.d[i])])); this.shotBy = -1; this.give(O[k], t); }
  match(t) {
    if (this.stay && t - this.stay.t > RULE.hold) { this.stay = null; this.due = true; } const Q = this.q.filter((x) => t - x.t > RULE.wait), S = this.stay, of = (m) => Q.filter((x) => x.m === m).map((x) => x.id);
    if (S) { const L = of(S.m); if (L.length >= S.m) { this.start(S.m, L.slice(0, S.m), S.ids, t); return; } } for (const m of Q.length && Q[0].m === 2 ? [2, 1] : [1, 2]) { const L = of(m); if (L.length >= 2 * m) { this.start(m, L.slice(0, m), L.slice(m, 2 * m), t); return; } }
  }

  // ---- the rules
  goal(id, n, t) { const g = this.g, T = this.team(id); this.say('goal', id, n, this.F.rim || this.F.board ? 0 : 1, this.b.g); if (!g || T < 0) return; g.s[T] += n; if (g.s[T] >= RULE.to) { this.end(T, t, 0); return; } g.ph = 'score'; g.e = t + RULE.score; g.nx = 1 - T; }
  over(T, t, why) { const g = this.g; g.ph = 'dead'; g.e = t + RULE.dead; g.nx = T; this.say('out', T, why); }
  end(T, t, quit) { const g = this.g; g.ph = 'over'; g.e = t + (quit ? 4200 : RULE.over); g.win = T; g.quit = quit ? 1 : 0; g.long = Math.round((t - g.t0) / 1000); this.say('over', T); if (this.b.o) this.put(t, this.held, [0, 0.5, 0]); }
  tick(t, at) {
    this.at = at; const g = this.g; if (this.b.o) { const o = at(this.b.o); if (o && onC(o.q, 4)) this.hp = [this.b.o, o.q.slice()]; } for (const x of [...this.q]) if (!at(x.id)) this.leave(x.id, t); if (this.stay && this.stay.ids.some((id) => !at(id))) { this.stay = null; this.due = true; }
    if (g) for (const id of [...g.T[0], ...g.T[1]]) { if ((g.gone || []).includes(id)) continue; const q = at(id); if (!q) { this.leave(id, t); break; } }
    const b = this.b; if (!b.o) { const F = this.F, had = F.made; F.to((t - b.t) / 1000); if (F.made && !had && (b.k === 'shot' || b.k === 'block' || b.k === 'lob') && !(g && g.ph !== 'live')) { const T = this.team(b.by), W = !g ? -1 : g.full ? g.end.indexOf(F.end) : b.k === 'block' ? 1 - T : T; if (g && W !== T) this.goal(g.T[W][0], 1, t); else this.goal(b.by, b.k !== 'block' && b.two ? 2 : 1, t); } }
    if (!g) {
      // nobody plays: a ball that ran away comes back
      if (b.o) { const o = at(b.o); if (!o || !o.foot || !onC(o.q, 4)) this.put(t, this.held, [0, 0.5, 0]); } else { const F = this.F; const out = !onC(F.p, 2.5); if (b.k === 'back' && F.t < 4 && !F.rest) this.lost = 0; /* on its way back in */ else if (out || (F.rest && !onC(F.p, 0.3))) { this.lost = this.lost || t; if (t - this.lost > (out ? 900 : 5000)) this.home(t, F.p); } else this.lost = 0; }
      this.match(t); return;
    }
    if (g.ph === 'over') { if (t >= g.e) { this.stay = g.T[g.win].some((id) => !at(id) || (g.gone || []).includes(id)) ? null : { m: g.m, ids: g.T[g.win], t }; this.g = null; this.due = true; } return; }
    if (g.ph !== 'live') { if (t < g.e) return; if (g.ph === 'count' || g.ph === 'check') { g.ph = 'live'; g.sc = t + this.clock; for (const id of [...g.T[0], ...g.T[1]]) this.seen.set(id, t); this.say('live'); } else { this.line(g.nx, t); g.ph = 'check'; g.e = t + RULE.check; } this.due = true; return; }
    // somebody who does not do anything any more loses, so nobody has to wait for them
    for (const id of [...g.T[0], ...g.T[1]]) { const q = at(id), o = this.stood = this.stood || new Map(), w = o.get(id); if (!w || Math.hypot(w[0] - q.q[0], w[1] - q.q[2]) > 0.25) { o.set(id, [q.q[0], q.q[2]]); this.seen.set(id, t); } else if (t - (this.seen.get(id) || t) > RULE.idle) { this.leave(id, t); return; } }
    for (const id of [...g.T[0], ...g.T[1]]) { const q = at(id).q, L = this.trk.get(id) || []; if (!L.length || t > L[L.length - 1][0]) L.push([t, q[0], q[2]]); if (L.length > 12) L.shift(); this.trk.set(id, L); }
    if (b.o) { const o = at(b.o); if (!g.cl && this.rim(o.q) > SIZE.arc) { g.cl = 1; this.say('clear', b.o); } if (t > g.sc) this.over(1 - g.ps, t, 'clock'); return; }
    const F = this.F; if (!onC([F.p[0], 0, F.p[2]], 0.55, !g.full) && (F.p[1] < 0.6 || !onC([F.p[0], 0, F.p[2]], 3, !g.full))) { const T = this.team(b.by); this.over(b.k === 'poke' ? T : T < 0 ? g.ps : 1 - T, t, 'out'); }
  }
  state() { const g = this.g, b = this.b; return { b: { ...b }, q: this.q.map((x) => [x.id, x.m]), y: this.stay ? [this.stay.m, ...this.stay.ids] : 0, g: g && { m: g.m, full: g.full, end: g.end, T: g.T, s: g.s, ph: g.ph, e: Math.round(g.e), k: g.k, at: g.at, ps: g.ps, cl: g.cl, sc: Math.round(g.sc), win: g.win, quit: g.quit, long: g.long || 0 } }; }
}

// Both courts of a map. look(id) = { p: place in the world, foot: on foot } or null for somebody who is gone
export class Referee {
  constructor(map, epoch = 0, all = false) { this.map = map; this.C = (COURTS[map] || []).map((C, i) => new Court(i, epoch, C, all)); this.ats = this.C.map((_, i) => (id) => { const s = this.look(id); return s ? { q: inC(COURTS[map][i], s.p), foot: s.foot } : null; }); this.look = () => null; this.sent = 0; }
  hear(id, c, m, t) { const C = this.C[c]; if (!C || !m || typeof m !== 'object') return; const O = this.C[1 - c]; if (m.a === 'join') { if (O && O.team(id) >= 0 && O.g.ph !== 'over') return; if (O) O.leave(id, t); } C.hear(id, m, t, this.ats[c]); }
  leave(id, t) { for (const C of this.C) C.leave(id, t); }
  tick(t) { this.C.forEach((C, i) => C.tick(t, this.ats[i])); }
  // What is new since last time, as messages for everybody
  news(t, all) { const L = []; this.C.forEach((C, i) => { if (!C.due && !all) return; C.due = false; L.push({ k: 'h', t: Math.round(t), c: i, s: C.state(), ev: C.ev.splice(0) }); }); return L; }
}
export { RIM };
