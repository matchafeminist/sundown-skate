// Basketball on your screen: both courts of the map, the ball everybody sees, your player, and the messages to the referee.
// The referee (court.js) lives in this browser when you skate alone or host a party, and on the server in the big session.
import { V, clamp, todayKey, TAU } from '../util.js';
import { T as PIC } from '../gfx/fx.js';
import { Flight, HOOP } from './ball.js';
import { COURTS, SIZE, Referee, inC, outC, turnOut, onC, toRim, endOf, midOf, flip, turn } from './court.js';
import { Play, isDunk } from './play.js';
import { BallMesh, NetMesh } from '../gfx/hoop.js';
import { startWalk } from '../skate/walk.js';
import { PAY } from '../game/shop.js';

const r3 = (a) => a.map((v) => Math.round(v * 1000) / 1000), r4 = (a) => a.map((v) => Math.round(v * 1e4) / 1e4), r2 = (a) => a.map((v) => Math.round(v * 100) / 100), NOWHERE = { p: [0, -99, 0], foot: false }, HIDE = [0, -50, 0];

export class Hoops {
  constructor(game) { this.g = game; this.party = null; this.on = () => {}; this.V = []; this.ref = null; this.key = ''; this.off = null; this.play = null; this.at = -1; this.near = -1; this.had = -1e9; this.tick0 = 0; this.asked = 0; this.pred = null; }
  // ---- a map
  map(m) { this.clear(); this.V = (COURTS[m.id] || []).map((C, i) => ({ C, i, b: null, F: null, g: null, q: [], y: 0, ball: new BallMesh(this.g.st), nets: [0, 1].map((e) => new NetMesh(this.g.st, endOf(C, e))), e: 0, mid: midOf(C), p: HIDE, gap: [0, 0, 0], heard: 0, src: '' })); this.key = ''; this.check(); }
  clear() { for (const v of this.V) { v.ball.free(); for (const n of v.nets) n.free(); } this.V = []; this.play = null; this.pred = null; if (this.g.sk) this.g.sk.hoop = null; }

  // ---- who is the referee?
  get me() { const P = this.party; return P && (P.on || P.open) ? P.me : 1; }
  get local() { const P = this.party; return !P || !P.on || P.host; }
  now() { return this.local ? performance.now() : performance.now() - (this.off || 0); }
  // Alone, in a party, in the big session: every change starts with an empty court
  check() { const P = this.party, k = [this.g.map && this.g.map.id, this.local, P && P.on, P && P.open, this.me].join(); if (k === this.key) return; this.key = k; this.off = null; this.pred = null; this.names = new Map(); for (const v of this.V) { v.b = v.F = v.g = null; v.q = []; v.y = 0; v.k = -1; } this.stop(); if (this.local) { this.ref = new Referee(this.g.map.id); this.ref.look = (id) => this.look(id); this.share(true); } else this.ref = null; }
  look(id) { const P = this.party, s = this.g.sk; if (id === this.me) return s ? { p: s.p, foot: s.mode === 'foot' && !this.g.hold } : null; if (!P || !P.P.has(id)) return null; return P.where.get(id) || NOWHERE; }
  // About 25 times a second, also when the page is in the background
  pump() { this.check(); if (!this.ref) return; const t = performance.now(); if (t - this.tick0 < 38) return; this.tick0 = t; this.ref.tick(t); this.share(); }
  share(all) { const L = this.ref.news(performance.now(), all); for (const m of L) { const P = this.party; if (P && P.on && P.host) P.net.all(m); this.got(m); } }
  // Somebody new gets to know everything
  tell(peer) { this.check(); if (this.ref && this.party) this.share(); if (this.ref && this.party) for (const m of this.ref.news(performance.now(), true)) { this.party.net.send(peer, m); } }
  left(id) { if (this.ref) this.ref.leave(id, performance.now()); }
  // A message from a friend, for the referee here
  from(id, m) { if (id && this.ref) { this.ref.hear(id, m.c | 0, m.m, performance.now()); this.share(); } }
  send(c, m) { const t = this.now(); if (this.ref) { this.ref.hear(this.me, c, { ...m, t }, t); this.share(); } else this.party.net.host_({ k: 'h', c, m: { ...m, t: Math.round(t) } }); }

  // ---- news from the referee
  got(m) {
    const v = this.V[m.c | 0], s = m.s; if (!v || !s || !s.b || !Array.isArray(s.q)) return; if (!this.local) { const o = performance.now() - m.t; this.off = this.off === null || Math.abs(o - this.off) > 4000 ? o : Math.min(this.off + 0.6, o); }
    const b = s.b, old = v.b, ok = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite); if (!ok(b.p) || !ok(b.v) || !ok(b.w)) return; v.q = s.q.slice(0, 30); v.y = s.y; const me = this.me;
    if (!old || b.n !== old.n) {
      if (this.pred && this.pred.v === v) this.pred = null; const mine = old && old.guess && !b.o && b.by === me && Math.abs(b.t - old.t) < 800 && b.k === old.k; v.b = b; if (b.o) v.F = null; else if (!mine) { v.F = new Flight(b); v.heard = 0; v.lag = b.by && b.by !== me && old && old.o === b.by ? this.behind(b) : 0; } else b.t = old.t;
      if (old && old.o === me && b.o !== me && !old.guess && this.play && this.play.has) this.play.lose(); if (b.o === me) this.had = performance.now();
    }
    const g0 = v.g; v.g = s.g && Array.isArray(s.g.T) ? s.g : null; if (v.g && this.team(v, me) >= 0 && v.g.k !== v.k && v.g.ph !== 'over') { v.k = v.g.k; this.place(v, !g0); } if (!v.g) v.k = -1;
    for (const e of Array.isArray(m.ev) ? m.ev : []) if (Array.isArray(e)) this.event(v, e);
  }
  // A friend's body is shown a bit late, so the ball leaves their hand a bit late too, and catches up on the way
  late(id) { const T = this.party && this.party.T.get(id); return T ? clamp(T.delay, 0, 260) / 1000 : 0; }
  // The news of a throw needs a moment to get here. The ball still starts at the hand, and catches up
  behind(b) { const t = (this.now() - b.t) / 1000; return Math.max(this.late(b.by), t < 0.8 ? clamp(t, 0, 0.45) : 0); }
  team(v, id) { const g = v.g; return !g ? -1 : g.T[0].includes(id) ? 0 : g.T[1].includes(id) ? 1 : -1; }
  get game() { return this.V.find((v) => v.g && this.team(v, this.me) >= 0) || null; } // the game you are in
  get playing() { const v = this.game; return !!v && v.g.ph !== 'over'; }
  name(id) { if (id === this.me) return 'You'; const N = this.names || (this.names = new Map()), p = this.party && this.party.P.get(id); if (p) N.set(id, p.name); return N.get(id) || 'Someone'; }

  // Go to your place on the court. first = the game starts now, wherever you are
  place(v, first) {
    const a = (v.g.at || []).find((x) => x[0] === this.me), G = this.g, s = G.sk; if (!a) return; if (first) { G.endRace(true); this.on('called', v); } const w = outC(v.C, [a[1], 0, a[2]]), h = outC(endOf(v.C, v.g.end ? v.g.end[v.g.ps] : 0), HOOP); G.line.clear(); G.fly = null; const y = Math.atan2(h[0] - w[0], h[2] - w[2]); s.place({ x: w[0], y: w[1] + 0.02, z: w[2], yaw: y }); s.ev.length = 0; startWalk(s); s.ev.length = 0; s.p[1] = w[1]; s.foot.vis = w[1]; s.foot.yaw = y; this.attach(v); this.play.set(''); this.play.v = [0, 0, 0]; if (first) G.cam.reset({ p: s.p, yaw: y });
  }
  // Which hoop is it about? In a game the one that is being attacked, or else the one you are closer to
  aim(v) { const g = v.g; if (g && g.ph !== 'over' && Array.isArray(g.end)) v.e = g.end[this.pred && this.pred.v === v && g.full ? this.team(v, this.me) : g.ps] ? 1 : 0; else { const w = inC(v.C, this.g.sk.p)[2]; if (Math.abs(w - SIZE.w) > 1.1) v.e = w > SIZE.w ? 1 : 0; } const p = this.play; if (p && p.i === v.i) p.side0(endOf(v.C, v.e), !(g && g.ph !== 'over') || !!g.full); return v.e; }
  // The flying ball, seen from that hoop
  seen(v) { const F = v.F; if (!F || !v.e) return F; return { p: flip(F.p), v: turn(F.v), t: F.t, rim: F.rim, board: F.board, floor: F.floor, made: F.made }; }
  attach(v) { const s = this.g.sk; this.aim(v); if (!this.play || this.play.i !== v.i) this.play = new Play({ C: endOf(v.C, v.e), i: v.i, now: () => this.now(), others: () => this.others(v), ball: () => (v.b ? { n: v.b.n, F: this.seen(v), k: v.b.k, o: v.b.o, to: v.b.to, t: v.b.t, p: v.b.p, v: v.b.v, me: this.me, foe: this.foe(v, v.b.o || v.b.by) } : null), send: (m) => this.tellRef(v, m), say: (k, o) => this.heard(v, k, o) }); s.hoop = this.play; this.at = v.i; }
  foe(v, id) { const a = this.team(v, this.me), b = this.team(v, id); return a >= 0 && b >= 0 && a !== b; }
  stop() { this.play = null; this.at = -1; if (this.g.sk) this.g.sk.hoop = null; }
  others(v) {
    if (this.oT === this.g.time && this.oV === v && this.oE === v.e) return this.oL; const L = [], C = endOf(v.C, v.e); for (const f of this.g.friends.values()) { const G = f.ghost; if (!f.seen || f.far || G.mode !== 'foot') continue; if (v.g && v.g.ph !== 'over' && this.team(v, f.id) < 0) continue; const q = inC(C, G.p); if (!onC(q, 3)) continue; L.push({ id: f.id, q, v: [G.v[0] * C.d[1] - G.v[2] * C.d[0], 0, G.v[0] * C.d[0] + G.v[2] * C.d[1]], act: G.hoop ? G.hoop.act : '', foe: this.foe(v, f.id), ball: !!v.b && v.b.o === f.id, on: true }); } this.oT = this.g.time; this.oV = v; this.oE = v.e; return (this.oL = L);
  }
  // Your own throw flies right away, the referee hears about it a moment later. The numbers are cut the same way on both sides
  tellRef(v, m) {
    if (v.e) { m = { ...m, e: 1 }; if (m.p) m.p = flip(m.p); for (const k of ['v', 'w']) if (m[k]) m[k] = turn(m[k]); if (m.f) m.f = [-m.f[0], SIZE.len - m.f[1]]; if (m.d && m.d.length) m.d = [-m.d[0], -m.d[1]]; }
    const t = Math.round(this.now()); if (['shot', 'pass', 'lob', 'oop'].includes(m.a)) { m.p = r3(m.p); m.v = r4(m.v); m.w = r2(m.w); if (!this.local) { v.b = { n: -t, o: 0, t, p: m.p, v: m.v, w: m.w, by: this.me, k: m.a === 'oop' ? 'shot' : m.a, to: m.to || 0, g: m.g || 0, c: v.C.cage | 0, guess: true }; v.F = new Flight(v.b); v.heard = 0; v.lag = 0; } this.had = performance.now(); } this.send(v.i, m);
  }

  // ---- one picture's worth of time, before your skater moves
  step(dt, i) {
    this.pump(); const G = this.g, s = G.sk, now = performance.now(), me = this.me; if (!s || !this.V.length) return; const v = this.game && this.playing ? this.game : null; let c = v;
    if (!c) for (const u of this.V) if (u.b && (u.b.o === me || (this.pred && this.pred.v === u))) c = u; if (this.pred && now > this.pred.till) this.pred = null;
    // in line for a game, or shooting around? Close to a court you see its line
    let near = -1; if (!v && !G.race && (s.mode === 'foot' || (s.mode === 'ride' && Math.hypot(s.v[0], s.v[2]) < 1.6))) for (const u of this.V) if (onC(inC(u.C, s.p), near < 0 ? 1.6 : 0)) near = u.i; if (near !== this.near) { this.near = near; this.on('near', near); }
    if (!c && this.play && s.hoop && s.mode === 'foot') { const u = this.V[this.play.i]; if (this.play.busy || (now - this.had < 7000 && onC(inC(u.C, s.p), 0.6))) c = u; }
    if (c && !v && (i.taps || []).includes('board')) { if (c.b.o === me) this.drop(c); this.had = -1e9; this.pred = null; c = null; } // F: put the ball down and skate on
    if (c && v && s.mode !== 'foot') { if (s.mode === 'ride' || s.mode === 'air') startWalk(s); else c = null; } if (c && s.mode !== 'foot') { if (c.b && c.b.o === me) this.drop(c); c = null; } if (c && s.foot && (s.foot.climb || s.foot.ladder)) c = null;
    if (!c) { if (s.hoop) { s.hoop = null; this.play = null; } } else { if (!s.hoop || this.at !== c.i || !this.play) this.attach(c); this.aim(c); const p = this.play, has = !!c.b && (c.b.o === me || !!(this.pred && this.pred.v === c)); p.game = v ? v.g : null; if (has && !p.has && !(c.b.guess)) { p.has = true; if (!['dunk'].includes(p.act)) p.set(''); this.heard(c, 'catch'); } else if (!has && p.has) p.has = false; if (!v && has && !onC(inC(c.C, s.p), 1.4)) { this.drop(c); } }
    this.grab(v, now);
  }
  drop(v) { this.send(v.i, { a: 'drop', p: r3(inC(v.C, V.add(this.g.sk.p, [0, 0.5, 0]))) }); }
  // Close enough to the ball? Then it is yours
  grab(game, now) {
    const s = this.g.sk; if (s.mode !== 'foot' || this.g.hold || now < this.asked) return; for (const v of game ? [game] : this.V) {
      const b = v.b, F = v.F; if (!b || b.o || !F || b.guess || (v.g && v.g.ph !== 'over' && !game) || (game && v.g.ph !== 'live')) continue; const q = inC(v.C, s.p), d = Math.hypot(F.p[0] - q[0], F.p[2] - q[2]), y = F.p[1] - q[1]; if (d > 0.68 || y < -0.2 || y > (s.foot.on ? 1.45 : 1.6)) continue; if (this.play && s.hoop && (this.play.busy || this.play.act === 'after')) continue; if (b.by === this.me && F.t < 0.45) continue; if ((b.k === 'shot' || b.k === 'lob') && !(F.rim || F.board || F.floor)) continue; if (F.made && F.p[1] > 1.3) continue;
      this.asked = now + 160; if (!this.local) this.pred = { v, till: now + 450 }; this.had = now; this.send(v.i, { a: 'grab', n: b.n }); return;
    }
  }

  // ---- the line
  // What you are waiting for: { v, m, n = how many are in front of you, king = you won and wait for somebody }
  get line() { const me = this.me; for (const v of this.V) { const i = v.q.findIndex((x) => x[0] === me); if (i >= 0) { const m = v.q[i][1]; return { v, m, n: v.q.slice(0, i).filter((x) => x[1] === m).length, all: v.q.filter((x) => x[1] === m).length }; } if (v.y && v.y.slice(1).includes(me)) return { v, m: v.y[0], king: true, n: 0, all: 0 }; } return null; }
  join(c, m) { const P = this.party; if (P && P.game) { this.on('busy'); return; } this.send(c, m ? { a: 'join', m } : { a: 'quit' }); }
  // G goes round: 1v1, 2v2, not in line
  next() { if (this.near < 0) return; const L = this.line, c = this.near, m = L && L.v.i === c ? L.m : 0; this.join(c, m === 0 ? 1 : m === 1 ? 2 : 0); }
  quit() { const v = this.game; if (v) this.send(v.i, { a: 'quit' }); const L = this.line; if (L) this.send(L.v.i, { a: 'quit' }); }

  // ---- something happened
  event(v, e) {
    const [k, id, x, y] = e, me = this.me, T = this.team(v, me), mine = id === me, S = this.g.snd, h = outC(endOf(v.C, k === 'goal' && v.F ? v.F.end : v.e), HOOP), at = { x: h[0], y: h[1], z: h[2], far: 16 }; if (k === 'goal') { const g = this.g; if (T >= 0) { S.play(this.team(v, id) === T ? 'goal' : 'off', { v: 0.7 }); if (mine && y && e[4] !== 1) g.cam.punch(0.3); } if (T >= 0 || onC(inC(v.C, g.sk.p), 3)) this.on('goal', { mine, id, n: x, swish: !!y, name: this.name(id), game: !!v.g, perfect: e[4] === 1, dunk: e[4] === 2 }); if (mine && this.stat) this.stat('goal', x); }
    else if (T < 0) return; else if (k === 'block') { S.play('swat', at); this.on('say', { t: mine ? 'You blocked it!' : `${this.name(id)} blocked it!`, good: this.team(v, id) === T }); } else if (k === 'ankles') { S.play('squeak', { ...at, v: 1.6 }); if (mine && this.play && this.game === v) { this.play.slip(!!e[4]); S.play('cloth', { v: 0.8 }); } this.on('ankles', { mine, by: e[2], name: this.name(id), us: this.team(v, id) !== T, hard: !!e[4] }); } else if (k === 'oop') { this.on('say', { t: 'Alley-oop!', good: this.team(v, id) === T }); if (x === me && !mine) this.g.cam.punch(0.4); } else if (k === 'steal') { S.play('swat', { ...at, v: 0.6 }); this.on('say', { t: mine ? 'Stolen!' : `${this.name(id)} got a hand on it`, good: this.team(v, id) === T }); } else if (k === 'clear') { if (this.team(v, id) === T && performance.now() - (this.turnT || -1e9) > 700) this.on('say', { t: 'Now go score!', good: true, soft: true }); }
    else if (k === 'turn') { if (this.team(v, id) === T) { this.turnT = performance.now(); const o = id === me ? this.g.sk.p : (this.g.friends.get(id) || { ghost: { p: h } }).ghost.p; this.on('say', { t: v.g.full || toRim(inC(v.C, o)) > 5.3 ? 'Your ball!' : 'Your ball! Take it behind the line', good: true }); } } else if (k === 'out') this.on('say', { t: x === 'clock' ? 'Too slow!' : 'Out!', s: id === T ? 'Your ball' : 'Their ball', good: id === T }); else if (k === 'live') { S.play('start', { v: 0.7 }); this.on('live', v); } else if (k === 'start') S.play('gate'); else if (k === 'over') { const won = v.g && v.g.win === T; S.play(won ? 'win' : 'lost'); this.pay(v, won); this.on('over', { v, won, n: this.got0 }); }
  }
  // Coins for a real game, and never more than PAY.hoopDay on one day
  pay(v, won) { const d = this.g.save.d, H = d.hoop, day = todayKey(); if (H.day !== day) { H.day = day; H.n = 0; } if (v.g.quit && !won) { this.got0 = 0; return; } H.games++; if (won) H.wins++; const n = v.g.long < 40 ? 0 : Math.min(won ? PAY.hoopWin : PAY.hoop, PAY.hoopDay - H.n); H.n += Math.max(0, n); this.got0 = this.g.shop.earn(n); this.g.save.soon(); }
  // Sounds and words for what your own player does
  heard(v, k, o = {}) { const S = this.g.snd, p = this.g.sk.p, at = { x: p[0], y: p[1], z: p[2] }; if (k === 'dribble') S.play('bounce', { ...at, k: 0.45, v: o.v }); else if (k === 'catch') S.play('catch', { ...at, v: 0.7, p: 0.7 }); else if (k === 'cross' || k === 'back' || k === 'spin' || k === 'behind') { S.play('squeak', at); S.play('cloth', { ...at, v: 0.6 }); } else if (k === 'jump' || k === 'hop') S.play('cloth', at); else if (k === 'takeoff') { S.play('leap', at); this.g.effects.dust(p, 6, { feel: 8, a: 0.26, v: 1 }); } else if (k === 'wind up') S.play('windup', at); else if (k === 'gather') S.play('gather', at); else if (k === 'fake') S.play('gather', { ...at, v: 0.7 }); else if (k === 'let go') { S.play('ring', { ...at, k: 0.35, v: 0.8 }); S.play('creak', at); } else if (k === 'landed') { S.play('thud', at); this.g.cam.bump(0.4); this.g.effects.dust(p, 9, { feel: 8, a: 0.3, v: 1.3 }); } else if (k === 'pass') S.play('cloth', { ...at, v: 0.8 }); else if (k === 'dunk') { this.boom(v, v.e, true); this.g.cam.slam(1); if (this.rumble) this.rumble(1, 1, 260); } else if (k === 'release') { S.play('release', at); if (o.green) this.shine(v, o); } if (k === 'need line' || k === 'nobody' || k === 'release') this.on(k, o); }

  // ---- draw
  // For the camera: which way is the hoop?
  get cam() { const s = this.g.sk; if (!s || !s.hoop) return null; const v = this.V[s.hoop.i], C = endOf(v.C, v.e), foe = this.playing && v.b && this.foe(v, v.b.o) ? 1 : 0, h = outC(C, [0, 0, -2.6]), r = outC(C, HOOP), l = Math.hypot(r[0] - s.p[0], r[2] - s.p[2]) || 1; return { yaw: Math.atan2(h[0] - s.p[0], h[2] - s.p[2]), lead: [((r[0] - s.p[0]) / l) * Math.min(1.1, l * 0.25), 0, ((r[2] - s.p[2]) / l) * Math.min(1.1, l * 0.25)], near: clamp(1 - l / 6), foe, turn: this.playing && v.g.full ? 3 : 4, fly: isDunk(s.hoop.act) || s.hoop.act === 'hang' ? 1 : 0 }; }
  draw(dt) {
    const G = this.g, me = this.me, sp = G.sk.p; if (G.sk.hoop) G.sk.hoop.hands = G.me.pose.ball; for (const v of this.V) {
      const b = v.b, dist = Math.hypot(v.mid[0] - sp[0], v.mid[2] - sp[2]); for (const n of v.nets) { n.update(dt); n.show(dist < 75); } if (!b) { v.ball.show(false); continue; } v.ball.show(dist < 90); let p = null, w = [0, 0, 0], src = '';
      const own = this.pred && this.pred.v === v ? me : b.o; if (own) { const f = G.friends.get(own), P = own === me ? G.me.pose : f && f.seen && !f.far ? f.rider.pose : null; p = P && P.ball; src = 'h' + own + (p ? '' : '?'); if (!p) { const q = own === me ? sp : f && f.seen ? f.ghost.p : null; p = q ? V.add(q, [0, 0.7, 0]) : HIDE; } const s = own === me ? G.sk : f && f.ghost; if (s && s.hoop && s.foot) { const f2 = s.hoop.ph - Math.floor(s.hoop.ph); w = V.mul([s.f[2], 0, -s.f[0]], s.foot.spd * 3 + (f2 > 0.5 ? 4 : 2)); if (own !== me && s.hoop.has) { const n = Math.floor(s.hoop.ph + 0.5); if (v.bn !== undefined && n !== v.bn && Math.abs(n - v.bn) < 3) G.snd.play('bounce', { x: p[0], y: p[1], z: p[2], k: 0.45, v: 0.7 }); v.bn = n; } } }
      else if (v.F) { const t = (this.now() - b.t) / 1000; if (v.lag > 0) v.lag = Math.max(0, v.lag - dt * 0.45); v.F.to(Math.max(0, t - (v.lag || 0))); src = 'f' + b.n; p = outC(v.C, v.F.p); w = turnOut(v.C, v.F.w); this.sounds(v, p); if (b.g === 1 && !v.F.made && !v.F.rim && !v.F.floor && dt > 0) this.glow(p, dt); }
      // somebody else slams it: you hear and see it too
      for (const f of G.friends.values()) { const a = f.seen && !f.far && f.ghost.hoop ? f.ghost.hoop.act : ''; if (a === 'hang' && f.hact !== a) { const q = inC(v.C, f.ghost.p); if (onC(q, 0.5)) { this.boom(v, q[2] > SIZE.w ? 1 : 0, false); if (G.sk.hoop && V.dist(f.ghost.p, sp) < 6) G.cam.bump(0.35); f.hact = a; } } else if (a !== 'hang') f.hact = a; }
      // from hand to air and back without a jump
      // A long way? Then it is thrown there. It never just appears somewhere else
      const far = V.dist(v.p, p), fresh = src !== v.src, seen = !!v.src && v.p[1] > -20 && p[1] > -20 && far < 60, shot = src[0] === 'f' && b.k === 'shot' && b.by === me && far < 1.2; v.src = src; if (fresh) { v.gap = [0, 0, 0]; v.arc = null; }
      if (seen && !(fresh && shot) && !v.arc && (fresh ? far > 0.9 : far > 1.2 + 30 * dt)) v.arc = { a: v.p.slice(), t: 0, T: clamp(0.2 + far * 0.035, 0.25, 0.8), h: clamp(far * 0.12, 0.05, 2) }; else if (seen && fresh && !shot) v.gap = V.sub(v.p, p);
      if (v.arc) { const A = v.arc; A.t += dt; const q = Math.min(1, A.t / A.T), e = q * q * (3 - 2 * q); v.p = V.add(V.lerp(A.a, p, e), [0, 4 * A.h * q * (1 - q), 0]); if (q >= 1) v.arc = null; } else { v.gap = V.mul(v.gap, Math.exp(-13 * dt)); v.p = V.add(p, v.gap); } v.ball.set(v.p, w, dt);
    }
  }
  // ---- the big moments
  // The ring gets slammed. e = which hoop
  boom(v, e, mine) {
    const G = this.g, h = outC(endOf(v.C, e), HOOP), at = { x: h[0], y: h[1], z: h[2], far: 18 }, f = G.effects, X = G.st.fx, R = Math.random; G.snd.play('dunk', { ...at, v: mine ? 1 : 0.8 }); v.nets[e].slam(); v.nets[e].hit(2.2); if (v.F) v.heard = Math.max(v.heard, v.F.n + 30);
    X.spawn({ x: h[0], y: h[1], z: h[2], s: 0.5, s1: 3.2, life: 0.3, c: '#ffe2b0', k: 1.3, a: 0.6, tile: PIC.ring, add: 1, fin: 0.03 }); X.spawn({ x: h[0], y: h[1], z: h[2], s: 1.6, s1: 0.4, life: 0.16, c: '#fff1d0', k: 1.6, a: 0.7, tile: PIC.glow, add: 1, fin: 0.01 }); f.sparks(h, 22, [0, 0, 0], 1.2); f.dust([h[0], h[1] - 0.3, h[2]], 7, { feel: 0, a: 0.22, v: 1.1 });
    X.burst(12, (i) => { const a = (i / 12) * TAU, q = 2.2 + R() * 1.4; return { x: h[0] + Math.cos(a) * 0.2, y: h[1] - 0.05, z: h[2] + Math.sin(a) * 0.2, vx: Math.cos(a) * q, vy: 0.4 - R() * 1.2, vz: Math.sin(a) * q, s: 0.07, s1: 0.02, life: 0.3 + R() * 0.2, c: v.C.c, k: 1.8, tile: PIC.glow, add: 1, drag: 2.5, fin: 0.02 }; });
  }
  // You let go at the perfect moment: a ring of light at your hands, and the ball starts to glow
  shine(v, o) { const G = this.g, q = v.F ? outC(v.C, v.F.p) : G.sk.p, X = G.st.fx; G.snd.play('perfect', { n: o.row }); G.cam.punch(0.34); X.spawn({ x: q[0], y: q[1], z: q[2], s: 0.25, s1: 1.5, life: 0.28, c: '#8dffc0', k: 1.4, a: 0.75, tile: PIC.ring, add: 1, fin: 0.02 }); G.effects.stars(q, 6 + Math.min(4, o.row) * 2, '#a6ffd0', 1.3); }
  glow(p, dt) { this.gl = (this.gl || 0) + dt * 70; const X = this.g.st.fx, R = Math.random; for (; this.gl > 1; this.gl--) X.spawn({ x: p[0] + (R() - 0.5) * 0.06, y: p[1] + (R() - 0.5) * 0.06, z: p[2] + (R() - 0.5) * 0.06, s: 0.36, s1: 0.03, life: 0.45, c: R() < 0.6 ? '#7df0ae' : '#ffe08a', k: 1.2, a: 0.62, tile: PIC.glow, add: 1, fin: 0.02 }); }
  // A perfect shot drops in, and nothing but net
  drop0(v, e, mine, clean) {
    const G = this.g, h = outC(endOf(v.C, e), HOOP), X = G.st.fx, n = mine && this.play ? this.play.row : 1; X.spawn({ x: h[0], y: h[1], z: h[2], s: 0.4, s1: 2 + Math.min(5, n) * 0.25, life: 0.4, c: '#8dffc0', k: 1.4, a: 0.75, tile: PIC.ring, add: 1, fin: 0.02 }); X.spawn({ x: h[0], y: h[1] - 0.15, z: h[2], s: 0.3, s1: 1.3, life: 0.55, c: '#ffe08a', k: 1.1, a: 0.6, tile: PIC.ring, add: 1, fin: 0.02 }); G.effects.stars([h[0], h[1] - 0.25, h[2]], 12 + Math.min(5, n) * 3, n > 2 ? '#ffd34d' : '#a6ffd0', 2); v.nets[e].hit(clean ? 1.7 : 1.2);
    if (mine) { G.snd.play('perfectin', { n }); G.cam.punch(0.42 + Math.min(4, n) * 0.08); G.cam.bump(0.12); if (this.rumble) this.rumble(0.5, 0.8, 160); }
  }
  sounds(v, p) { const net = v.nets[v.F.far ? 1 : 0]; for (const e of v.F.ev) { if (e.n <= v.heard) continue; v.heard = e.n; if (v.F.n - e.n > 60) continue; const at = { x: p[0], y: p[1], z: p[2], far: 14 }, k = clamp(e.v / 6, 0.05, 1), S = this.g.snd; if (e.k === 'floor') S.play('bounce', { ...at, k }); else if (e.k === 'swish' || e.k === 'net') { const s = e.k === 'swish', E = v.nets[v.F.end]; S.play(s ? 'swish' : 'net', at); E.hit(s ? 1.25 : 0.9); if (v.b.g === 1) this.drop0(v, v.F.end, v.b.by === this.me, s); } else if (e.k === 'board') S.play('glass', { ...at, k }); else if (e.k === 'fence') { S.play('fence', { ...at, k }); } else { S.play('ring', { ...at, k, p: 0.94 + Math.random() * 0.12 }); if (e.k === 'rim') net.hit(0.25); } } }
  // For replays: where both balls were
  spots() { return this.V.map((v) => (v.b ? v.p : HIDE)); }
  still(L) { this.V.forEach((v, i) => { const p = L && L[i]; v.ball.show(!!p); if (p) v.ball.set(p, [0, 0, 0], 0); }); }
}
