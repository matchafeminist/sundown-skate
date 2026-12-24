// Your game: the map, your skater, points, parks, golden wheels and races.
// Screens and buttons live in js/ui, friends in party.js. This file only tells them what happened.
import { V, clamp, smooth } from '../util.js';
import { SKATE } from '../config.js';
import { FEEL } from '../world/build.js';
import { Solid } from '../world/solid.js';
import { mapInfo } from '../world/index.js';
import { Skater } from '../skate/skater.js';
import { Line, RANKS, rankOf } from '../skate/combo.js';
import { LIPS } from '../skate/tricks.js';
import { Props } from '../gfx/props.js';
import { Camera } from './camera.js';
import { Effects, Ambient } from './effects.js';
import { Goals } from './goals.js';
import { Rider } from './rider.js';
import { Tape } from './replay.js';
import { Coach } from './coach.js';
import { Teach } from '../gfx/teach.js';
import { Shop, PAY } from './shop.js';
import { Keeper } from './keeper.js';
import { Hoops } from '../hoops/hoops.js';

const IDLE = { x: 0, y: 0, ollie: false, nollie: false, flip: false, grab: false, grind: false, run: false, taps: [], lookX: 0, lookY: 0, lookAge: 9, zoom: 0, cam: 0 };

export class Game {
  constructor(stage, sound, save) {
    this.st = stage; this.snd = sound; this.save = save; this.on = () => {}; this.effects = new Effects(stage.fx, sound); this.cam = new Camera(stage.cam); this.line = new Line(); this.shop = new Shop(save, (k, o) => this.on(k, o)); this.goals = new Goals(save, (k, o) => { this.on(k, o); this.shop.hear(k, o); }); this.keeper = new Keeper(stage); this.props = new Props(stage); this.tape = new Tape(); this.hoops = new Hoops(this); this.busy = () => false; this.coach = new Coach(this, new Teach(stage), { rider: (l, b) => new Rider(stage, l, b), busy: () => this.busy() });
    this.map = null; this.sk = null; this.me = null; this.friends = new Map(); this.zone = null; this.race = null; this.spot = null; this.hold = false; this.time = 0; this.near = null; this.atT = 0; this.kinds = new Set(); this.pics = {}; this.rank = 0; this.falls = [];
  }
  // ---- a map
  load(id) {
    const info = mapInfo(id); if (this.map && this.map.id === info.id) return this.map; const m = info.make(); this.map = m; this.solid = new Solid(m.build); this.world = { solid: this.solid, floor: m.floor, ladders: m.build.ladders, keepOut: m.keepOut, spawn: m.start }; this.sea = m.floor > -2;
    this.coach.forget(); this.props.free(); this.st.fx.clear(); this.st.load(m, this.solid); this.pic = this.pics[m.id] = this.pics[m.id] || this.st.picture(m); this.ambient = new Ambient(this.st.fx, m); this.effects.dark = m.look.night ? 0.62 : 1; this.goals.map(m); this.keeper.map(m); this.props.setGold(m.gold, this.goals.found()); this.zone = null; this.race = null; this.spot = null; this.near = null;
    const d = this.save.d; d.map = m.id; this.save.soon(); if (!this.sk) { this.sk = new Skater(this.world, { goofy: d.goofy }); this.sk.mine = true; this.me = new Rider(this.st, d.look, d.board); } else { this.sk.world = this.world; this.sk.s = this.solid; } this.tape.clear(); this.on('near', null); this.go(m.start); this.hoops.map(m); return m;
  }
  // Where you stand in the main menu. Goofy skaters stand the other way round, so you always see their face
  get hero() { const H = this.map.hero || this.map.start; return this.save.d.goofy && H.turn ? { ...H, yaw: H.yaw + 2 * H.turn, turn: -H.turn } : H; }
  spawn(id) { return this.map.build.spawns.find((s) => s.id === id) || this.map.start; }
  // Stand somewhere, ready to skate
  go(q) { this.line.clear(); this.kinds.clear(); this.rank = 0; this.fly = null; this.sk.place(q); this.sk.ev.length = 0; this.cam.reset({ p: this.sk.p, yaw: q.yaw }); this.on('line', null); this.on('go', q); }
  wear() { const d = this.save.d; this.me.wear(d.look, d.board); this.sk.goofy = d.goofy; this.coach.undress(); }

  // ---- your own spot
  setSpot() { const s = this.sk; if (this.hoops.playing) return false; if ((s.mode !== 'ride' && s.mode !== 'foot') || this.world.keepOut(...s.p) || (s.mode === 'foot' && !s.foot.on)) return false; const v = s.v, sp = Math.hypot(v[0], v[2]); this.spot = { x: s.p[0], y: s.p[1] + 0.08, z: s.p[2], yaw: s.mode === 'foot' ? s.foot.yaw : sp > 0.6 ? Math.atan2(v[0], v[2]) : s.yaw }; this.props.setSpot(this.spot); this.on('spot', this.spot); return true; }
  back() { if (this.hoops.playing) return undefined; const R = this.race; if (R && R.shared) { const G = R.r.gates, a = R.k ? G[R.k - 1] : null, b = G[R.k] || a; if (a) this.go({ x: a[0], y: a[1] + 0.3, z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }); else this.go(R.r.from); return undefined; } if (R) return this.startRace(R.r); const q = this.spot || this.closest(); this.go(q); return undefined; }
  closest(p = this.sk.p) { let best = this.map.start, k = 1e9; for (const s of this.map.build.spawns) { const d = V.dist(p, [s.x, s.y, s.z]); if (d < k) { k = d; best = s; } } return best; }

  // ---- one picture's worth of time. i = what you press
  step(dt, i) {
    const s = this.sk; this.time += dt; let q = this.hold ? { ...IDLE, lookX: i.lookX, lookY: i.lookY, lookAge: i.lookAge, zoom: i.zoom } : i; q.cam = this.cam.look; if (this.race && this.race.t < 0) q = { ...q, x: 0, y: 0, ollie: false, taps: [] }; if (s.emote) { s.emote.t += dt; if (s.mode !== 'foot' || q.x || q.y || q.ollie || q.taps.length || s.emote.t > (s.emote.id === 'sit' ? 999 : 3.4)) s.emote = null; }
    // a menu is open: stop, and do not roll away on a slope
    const stay = this.hold && s.mode === 'ride' && s.u[1] > 0.93, at = stay && s.speed < 0.8 ? s.p.slice() : null; if (at) s.v = [0, 0, 0]; else if (stay) q.y = -1;
    this.hoops.step(dt, q);
    // If a step ever breaks, stand up at a safe place instead of freezing the game
    try { s.step(dt, q); } catch (e) { console.error(e); s.live = null; s.grind = null; s.man = null; this.go(this.spot || this.map.start); return; }
    // a broken number: start again
    if (![s.p, s.v, s.u, s.f].every((n) => Number.isFinite(n[0] + n[1] + n[2]))) { this.go(this.spot || this.map.start); return; }
    // Everything that happened to the skater goes through happen(): points, challenges, sounds, friends
    if (at && s.mode === 'ride') { s.p[0] = at[0]; s.p[2] = at[2]; s.v = [0, 0, 0]; } if (s.air) this.fly = s.air; const ev = s.ev.splice(0); for (const e of ev) this.happen(e); this.sent = (this.sent || []).concat(ev.filter((e) => NET[e.k]).map((e) => [NET[e.k], Math.round((e.v || 0) * 10) / 10, e.kind === 'rail' ? 1 : 0, e.feel || 0, e.why || ''])).slice(-12);
    const busy = s.mode === 'air' || s.mode === 'grind' || (s.mode === 'stall' && !s.stall.deck) || s.mode === 'wall' || !!s.man, b = s.mode === 'bail' ? null : this.line.step(dt, busy); if (b) this.bank(b); else this.rate(); s.heat = this.rank;
    const d = this.save.d.stats; if (!this.hold) { if (s.mode === 'ride' || s.mode === 'air' || s.mode === 'grind') d.far += V.len(s.v) * dt; d.time += dt; }
    this.look(dt); if (this.race) this.racing(dt); if (!this.hold) this.coach.update(dt, q);
  }
  // How good is this line? Every time it reaches the next word you hear, see and feel it.
  // Rails, manuals and stalls count while you do them, jumps count when you land them
  rate() {
    const L = this.line, s = this.sk, l = s.live, on = l && s.mode !== 'bail' && (s.mode === 'grind' || s.mode === 'stall' || !!s.man); if (!L.list.length && !on) return; const t = (L.sum + (on ? l.p : 0)) * Math.max(1, L.seen.size + (on && !L.seen.has(l.n) ? 1 : 0)), k = rankOf(t); if (k <= this.rank) return;
    this.rank = k; const b = s.boosts; if (k >= SKATE.boostBack) s.boosts = Math.min(SKATE.boosts, b + 1); const back = s.boosts - b > 0.3; this.cam.punch(k / 6); this.effects.ranked(s.p, k, RANKS[k - 1].c); this.on('rank', { k, back, ...RANKS[k - 1] });
  }
  bank(b) { b.rank = this.rank; this.rank = 0; this.on('bank', b); this.shop.line(b.total); if (this.zone) this.goals.event(this.zone.id, { t: 'line', p: b.total, flips: this.kinds.size }); this.kinds.clear(); const d = this.save.d; if (b.total > d.best) { d.best = b.total; d.bestAt = this.zone ? this.zone.n : this.map.name; this.save.soon(); if (b.total >= 1000) this.on('record', b); } }

  // ---- something happened to your skater
  happen(e) {
    const s = this.sk, z = this.zone ? this.zone.id : ''; this.effects.react(e, s, true);
    if (e.k === 'trick') {
      const p = this.line.add(e); s.boosts = Math.min(SKATE.boosts, s.boosts + p / SKATE.boostPoints); this.shop.earn(this.goals.learn(e) * PAY.trick); this.save.d.stats.tricks++; this.save.soon(); if (e.kind === 'air') for (const f of e.flips) this.kinds.add(f); this.on('trick', { ...e, got: p });
      if (e.kind === 'air') this.goals.event(z, { t: 'air', flips: e.flips, grabs: e.grabs, h: e.h, vert: e.vert, spin: e.spin }); else if (e.kind === 'grind') this.goals.event(z, { t: 'grind', id: e.id, len: e.len || 0, rail: e.rail, name: e.name }); else if (e.kind === 'stall') this.goals.event(z, { t: 'stall', id: e.id, plant: !!(LIPS[e.id] && LIPS[e.id].plant) }); else if (e.kind === 'manual') this.goals.event(z, { t: 'manual', len: e.len || 0 }); else if (e.kind === 'wall') this.goals.event(z, { t: 'wall' });
    } else if (e.k === 'land' || e.k === 'grind' || e.k === 'stall') { if (this.fly) this.gap(this.fly); this.fly = null; if (e.k === 'land') { this.cam.bump(clamp((e.v - 3) / 9)); this.on('land', e); if (e.q === 'sketchy') this.on('sketchy'); } } else if (e.k === 'bail') { this.fly = null; const l = this.line.lose(); this.kinds.clear(); this.save.d.stats.bails++; this.cam.bump(0.5); this.falls = this.falls.filter((t) => this.time - t < 30).concat(this.time); const r = this.rank; this.rank = 0; this.on('bail', { ...e, lost: l, rank: r, again: this.falls.length }); } else if (e.k === 'pop') this.on('pop', e); else if (e.k === 'skidstop') this.on('skidstop', e); else if (e.k === 'no boost') this.on('empty', e);
  }
  // Did that jump go over something with a name?
  gap(A) {
    const s = this.sk, a = A.p0, b = s.p, near = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < q[3] && Math.abs(p[1] - q[1]) < 1.7; if (!a) return;
    for (const g of this.map.build.gaps) if ((near(a, g.a) && near(b, g.b)) || (g.both && near(a, g.b) && near(b, g.a))) { this.line.add({ n: g.n, p: g.p, kind: 'gap', key: 'gap:' + g.id }); const k = this.map.id + '.gap.' + g.id, first = !this.save.d.seen[k]; this.save.d.seen[k] = 1; this.save.soon(); this.on('gap', { ...g, first }); if (this.zone) this.goals.event(this.zone.id, { t: 'gap', id: g.id, flips: A.flips.length, grabs: A.grabs.filter((q) => q.t > 0.1).length, spin: Math.abs(A.spin) }); return; }
  }
  // ---- where are you?
  look(dt) {
    const p = this.sk.p, Z = this.map.build.zones, box = (z, m) => p[0] > z.x0 - m && p[0] < z.x1 + m && p[2] > z.z0 - m && p[2] < z.z1 + m, inz = (z, m) => box(z, m) || (!!z.also && p[1] < z.also.under && box(z.also, m)); if (!this.zone || !inz(this.zone, 2.5)) { const z = Z.find((q) => inz(q, 0)) || null; if (z !== this.zone) { this.zone = z; if (z) { const k = this.map.id + '.' + z.id; this.newPark = !this.save.d.seen[k]; this.save.d.seen[k] = 1; this.save.soon(); } this.on('zone', z); } }
    for (const w of this.props.wheels) if (!w.got && V.dist([p[0], p[1] + 0.7, p[2]], w.p) < 1.35) { this.props.take(w.i); this.effects.stars(w.p, 16, '#ffe08a', 2.4); this.goals.gold(w.i); }
    this.atT -= dt; if (this.atT < 0) { this.atT = 0.12; if (this.zone) this.goals.event(this.zone.id, { t: 'at', p }); let n = null; if (!this.race) for (const r of this.map.races) if (Math.hypot(p[0] - r.from.x, p[2] - r.from.z) < 4 && Math.abs(p[1] - r.from.y) < 2.5) n = r; const sh = this.map.shop; if (sh && !this.race && Math.hypot(p[0] - sh.x, p[2] - sh.z) < sh.r && Math.abs(p[1] - sh.y) < 2) n = sh; if (n !== this.near) { this.near = n; this.on('near', n); } }
  }

  // ---- races. shared = started by the party, so everybody goes at the same moment
  startRace(r, o = {}) { this.go(r.from); this.race = { r, t: -(o.wait ?? 3), k: 0, shared: !!o.shared, off: o.off || 0, done: false, beep: 4 }; if (o.off) { const c = Math.cos(r.from.yaw), n = Math.sin(r.from.yaw); this.go({ x: r.from.x + c * o.off, y: r.from.y + 0.4, z: r.from.z - n * o.off, yaw: r.from.yaw }); } this.props.setGates(r.gates, 0); this.on('race', this.race); }
  endRace(quiet) { if (!this.race) return; this.race = null; this.props.setGates(null, 0); if (!quiet) this.on('race', null); }
  racing(dt) {
    const R = this.race, was = R.t; R.t += dt; if (R.t < 0) { const n = Math.ceil(-R.t); if (n < R.beep) { R.beep = n; this.snd.play('tick'); this.on('count', n); } return; } if (was < 0) { R.t = 0; this.snd.play('start'); this.on('count', 0); }
    const g = R.r.gates[R.k], p = this.sk.p; if (g && Math.hypot(p[0] - g[0], p[2] - g[2]) < g[3] + 0.4 && p[1] > g[1] - 2 && p[1] < g[1] + 7) { R.k++; this.props.setGates(R.r.gates, R.k); this.snd.play('gate', { n: R.k - 1 }); this.on('gate', R); if (R.k >= R.r.gates.length) { const t = R.t, was = this.goals.best(R.r), wm = was ? was.m : 0, res = this.goals.raced(R.r, t); this.shop.raced(wm, Math.max(wm, res.medal)); this.endRace(true); this.on('raced', { r: R.r, t, shared: R.shared, ...res }); } }
  }
  emote(id) { const s = this.sk; if (s.hoop) return; if (s.mode === 'ride' && s.speed < 1.2) s.stepOff(); if (s.mode === 'foot') s.emote = { id, t: 0 }; }

  // ---- draw everything. show = false while a replay is on
  draw(dt, i, o = {}) {
    const s = this.sk; this.me.update(s, dt); this.effects.always(s, dt, this.map.look.night);
    for (const f of this.friends.values()) { if (!f.seen || f.far) continue; f.ghost.tick(dt, this.solid); f.rider.update(f.ghost, dt); this.effects.always(f.ghost, dt, this.map.look.night); }
    if (!o.keepCam) { this.cam.update(dt, s, i, this.solid, { shake: this.save.d.set.shake, lift: this.coach.lift, hoop: this.hoops.cam }); if (this.cam.e && !Number.isFinite(this.cam.e[0] + this.cam.e[1] + this.cam.e[2])) this.cam.reset({ p: s.p, yaw: s.yaw }); } this.ambient.update(dt, s.p); this.props.update(dt, s.p); this.keeper.update(dt, s); this.hoops.draw(dt); this.coach.draw(dt, !o.keepCam); if (!o.keepCam) this.tape.add(dt, this); /* not on the main menu or in the closet */ this.hear(dt, o.quiet);
  }
  hear(dt, quiet) {
    const s = this.sk, c = this.st.cam.position, S = this.snd, sp = V.len(s.v), g = s.grind; S.ear.x = c.x; S.ear.y = c.y; S.ear.z = c.z; S.ear.yaw = this.cam.look; const on = !quiet, roll = s.mode === 'ride' && sp > 0.15 ? (s.man ? 0.6 : 1) : 0, kind = g ? (g.rail.kind === 'ledge' ? (g.rail.feel === FEEL.wood ? 'wood' : 'stone') : 'metal') : s.wall ? 'wood' : '';
    S.ride({ roll, speed: sp, feel: s.feel, wind: smooth(5, 15, sp) * (s.mode === 'air' ? 1 : 0.7), grind: kind, slide: s.pivot ? Math.min(1, sp / 5) : s.slide * Math.min(1, sp / (s.skid ? 3.5 : 6)) }, { on, sea: this.sea ? 0.15 + 0.85 * smooth(10, 125, s.p[2]) : 0, town: this.map.look.night ? 1 : 0, under: this.sea && s.mode === 'bail' && s.doll && s.doll.wet && c.y < 0.1 }); S.ambience(dt, { on, sea: this.sea ? 1 : 0, town: this.map.look.night ? 1 : 0 });
  }
}
// Events friends should hear and see too
export const NET = { pop: 1, plant: 2, flip: 3, catch: 4, land: 5, grind: 6, stall: 7, off: 8, wall: 9, bail: 10, splash: 11, foot: 12, pivot: 13, push: 14, bump: 15, boost: 16, slap: 17, vault: 18, roll: 19, climb: 20 }, NET_K = Object.fromEntries(Object.entries(NET).map(([k, v]) => [v, k]));
