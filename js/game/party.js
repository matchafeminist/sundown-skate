// Skating together. A party: friends with your code or link skate on the same map. The big session (session.js)
// works the same way, for everybody who is online, but without the games and the messages.
// Everybody moves their own skater. The host passes the movements on and runs the games.
import { Net, cleanName, cleanCode } from '../net.js';
import { cleanLook, cleanBoard } from '../save.js';
import { VERSION, MAX_PLAYERS, MAX_SESSION, SERVER } from '../config.js';
import { nick, tame } from '../names.js';
import { MAPS } from '../world/index.js';
import { Ghost, pack, mix } from '../skate/ghost.js';
import { RANKS } from '../skate/combo.js';
import { V, clamp, TAU } from '../util.js';
import { Rider } from './rider.js';
import { NET_K } from './game.js';
import { SkateGame, ScoreGame, RaceGame, view, sigOf } from './refs.js';
import { Session } from './session.js';

const COLORS = ['#ff7299', '#ffb03d', '#4fc387', '#5fb0e0', '#a884ea', '#e8c93a', '#f0805a', '#52c7c0'], RATE = 1 / 18;
// In the big session everybody has a random number as their id, and keeps it in every room. The color comes from it
const MORE = [...COLORS, '#e884c8', '#8fc24a', '#7d93f0', '#c99a6b'], tint = (id) => MORE[id % MORE.length], newId = () => 1000 + Math.floor(Math.random() * 2e9);
// Further away than this you do not see the others
const FAR = 140;

// Keeps a friend's last updates and plays them back a moment late, so they move smoothly.
class Track {
  constructor() { this.L = []; this.E = []; this.off = null; this.delay = 120; this.jit = 0; this.gap = 55; }
  push(t, s, e, now) { const off = now - t; this.off = this.off === null || Math.abs(off - this.off) > 4000 ? off : Math.min(this.off + 0.3, off); this.jit = Math.max(this.jit * 0.99, off - this.off); const L = this.L, z = L[L.length - 1]; /* updates come less often for skaters who are far away: then they are shown a bit later */ if (z && t > z.t && Math.abs(s[2] - z.s[2]) + Math.abs(s[3] - z.s[3]) + Math.abs(s[4] - z.s[4]) > 0.02) this.gap += (Math.min(1200, t - z.t) - this.gap) * (t - z.t > this.gap ? 0.5 : 0.12); const want = Math.min(1500, Math.max(95, this.gap * 1.2 + 25) + Math.min(225, this.jit)); this.delay += (want - this.delay) * (want > this.delay ? 0.35 : 0.03); if (L.length && t <= L[L.length - 1].t) { if (t < L[L.length - 1].t - 4000) L.length = 0; else return; } L.push({ t, s }); if (L.length > 30) L.shift(); for (const q of e) this.E.push([t, q]); if (this.E.length > 40) this.E.splice(0, this.E.length - 40); }
  read(now) {
    const L = this.L; if (!L.length) return null; const t = now - this.off - this.delay; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[i + 1], ev = []; while (this.E.length && this.E[0][0] <= t + 30) ev.push(this.E.shift()[1]); if (b && t > a.t) return { s: mix(a.s, b.s, (t - a.t) / (b.t - a.t)), ev }; const s = a.s.slice(), over = clamp((t - a.t) / 1000, 0, 0.18); if (!b && over > 0 && s[0] !== 5) { s[2] += s[5] * over; s[4] += s[7] * over; if (s[0] === 2) s[3] += s[6] * over; } return { s, ev };
  }
}

export class Party {
  constructor(app) {
    this.app = app; this.net = new Net(); this.on = false; this.host = false; this.me = 1; this.code = ''; this.P = new Map(); this.ids = new Map(); this.next = 2; this.T = new Map(); this.out = new Map(); this.acc = 0; this.game = null; this.ref = null; this.evq = []; this.open = false; this.uid = newId(); this.hidden = new Set(); this.where = new Map(); this.went = new Map(); this.grace = 0; this.top = 0; this.turn = 0; this.session = new Session(this); this.hoops = app.game.hoops; this.hoops.party = this;
    this.net.on('msg', (id, m) => { const t = this.host ? HOST : GUEST; /* not in yet: only the answer to your hello counts, and only while you wait for it */ if (!this.on && !(this.wait && (m.k === 'room' || m.k === 'no'))) return; if (Object.hasOwn(t, m.k)) try { t[m.k].call(this, this.host ? this.ids.get(id) : m, this.host ? m : null, id); } catch (e) { console.warn('bad message', m.k, e); } }); this.net.on('leave', (peer) => this.gone(peer)); this.net.on('lost', () => this.lost('Lost the connection to your friend.')); this.net.on('join', () => { this.session.heard = true; }); this.net.on('deaf', (peer) => { if (this.open) this.session.deaf(peer); }); this.net.on('trouble', (type) => { if (this.open) this.session.trouble(type); });
    // A clock that keeps going when the page is in the background
    try { this.clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }))); this.clock.onmessage = () => this.pump(); } catch { setInterval(() => this.pump(), 50); } addEventListener('pagehide', () => { if (this.on || this.open) this.leave(true); });
  }
  card() { const d = this.app.save.d, c = { name: cleanName(d.name) || 'Skater', look: d.look, board: d.board, goofy: !!d.goofy }; return this.open ? { ...c, u: this.uid, top: this.top } : c; }
  link() { return `${location.origin}${location.pathname}?room=${this.code}`; }
  async copy() { try { await navigator.clipboard.writeText(this.link()); return true; } catch { return false; } }
  who(id) { return this.P.get(id) || { name: 'Someone', color: '#bbb' }; }
  toast(t, o) { this.app.hud.toast(t, o); }

  // ---- start, join, leave
  // turn = goes up with every new choice. If it went up while a party was still being opened, you wanted something else
  async create() { if (this.open) this.leave(true); const k = ++this.turn, code = await this.net.host(); if (k !== this.turn) throw this.stale(code); this.code = code; this.on = true; this.host = true; this.me = 1; this.next = 2; this.ids.clear(); this.P = new Map([[1, { id: 1, host: true, color: COLORS[0], ...this.card() }]]); this.sync(); this.app.sound.play('join'); }
  async join(code) {
    if (this.open) this.leave(true); const k = ++this.turn; code = cleanCode(code); await this.net.join(code); if (k !== this.turn) throw this.stale(code); this.code = code; try { await this.hello(9000); } catch (e) { if (k === this.turn) { this.on = false; this.net.close(); } throw e; } this.app.sound.play('join');
  }
  stale(code) { if (!this.on && !this.open && this.net.code === code) this.net.close(); return new Error('Stopped.'); }
  // You want to skate in another way: forget about a party that is still being opened
  cancel() { if (this.on || this.open) return; this.turn++; this.wait = null; this.net.close(); }
  // Say who you are and wait for the answer
  hello(ms) { this.host = false; this.net.host_({ k: 'hi', v: VERSION, ...this.card() }); const w = this.wait = {}; return new Promise((ok, no) => { w.ok = ok; w.no = no; setTimeout(() => no(Object.assign(new Error('Your friend did not answer. Try again.'), { type: 'quiet' })), ms); }).finally(() => { if (this.wait === w) this.wait = null; }); }
  leave(quiet) { if (this.open) { this.quit(); this.open = false; this.P.clear(); this.app.hud.party(null); this.app.menu.fresh('friends', 'title'); return; } if (!this.on) return; if (this.host) this.net.all({ k: 'bye' }); else this.net.host_({ k: 'bye' }); this.end(); if (!quiet) this.app.sound.play('leave'); }
  end() { this.on = false; const n = this.net; setTimeout(() => { if (!this.on) n.close(); }, 250); this.host = false; this.P.clear(); this.ids.clear(); this.T.clear(); this.out.clear(); if (this.game && this.game.id === 'race') this.app.game.endRace(); this.game = null; this.ref = null; this.sync(); this.app.hud.party(null); if (!this.app.game.race) this.app.hud.clock.hidden = true; }
  lost(t, clean) { if (this.wait) return this.wait.no(Object.assign(new Error(t), { type: 'gone' })); if (!this.on || this.host) return undefined; if (this.open) return this.session.lost(!!clean); this.end(); this.toast('The party ended', { s: t, i: 'people', col: '#f0705a', ms: 4500 }); this.app.menu.fresh('friends'); return undefined; }
  gone(peer) { const id = this.ids.get(peer); if (!this.host || !id) return; const p = this.P.get(id); this.ids.delete(peer); this.P.delete(id); this.out.delete(id); this.where.delete(id); this.hoops.left(id); if (this.open) { this.went.delete(id); for (const w of this.went.values()) w.delete(id); this.due = true; this.sync(); return; } if (this.ref) this.ref.leave(id); this.tell(); this.sync(); this.app.sound.play('leave'); this.toast(`${p.name} left`, { i: 'people', col: '#a99bb0', ms: 1800 }); this.say(['left', id, p.name], id); }
  // The host tells everybody who is here and which map it is
  tell(only) { if (!this.host) return; const r = { map: this.app.game.map.id, P: [...this.P.values()].map(({ id, name, look, board, goofy, host, top }) => ({ id, name, look, board, goofy, host: !!host, top })) }; for (const [peer, id] of this.ids) if (!only || only === peer) this.net.send(peer, { k: 'room', r, you: id }); }
  dress() { const me = this.P.get(this.me); if (!this.on || !me) return; Object.assign(me, this.card()); if (this.host && this.open) this.due = true; else if (this.host) this.tell(); else this.net.host_({ k: 'look', ...this.card() }); }
  mapChanged() {
    // The big session has other rooms on every map
    if (this.open) { this.quit(); this.session.enter(1, 350); return; }
    this.T.clear(); for (const f of this.app.game.friends.values()) { f.seen = false; f.rider.show(false); } if (this.host) { this.stop(); this.tell(); }
    if (this.on) this.row();
  }
  // Everybody gets a place in the row, so nobody stands inside somebody else
  row() { const s = this.app.game.map.start, o = this.side(1.2); this.app.game.go({ ...s, x: s.x + Math.cos(s.yaw) * o, z: s.z - Math.sin(s.yaw) * o }); }
  side(w) { const list = [...this.P.keys()].sort((a, b) => a - b); return (list.indexOf(this.me) - (list.length - 1) / 2) * w; }
  // You just joined: start right next to the host. The host is still in the main menu? Then you start at the start
  arrive(dt) { const h = [...this.P.values()].find((p) => p.host), f = h && this.app.game.friends.get(h.id); if (!f || !f.seen) { if ((this.lone = (this.lone || 0) + dt) > 1.5) this.fresh = false; return; } this.fresh = false; if (!this.app.game.race) this.goTo(h.id); }

  // Make one skater on the screen for every friend
  sync() {
    const F = this.app.game.friends, late = this.open && performance.now() < this.grace; for (const id of [...F.keys()]) if ((!this.P.has(id) && !late) || id === this.me) this.forget(id);
    // In the big session new skaters are made one by one, see crowd()
    for (const p of this.P.values()) if (p.id !== this.me && (!this.open || F.has(p.id))) this.show(p);
    if (this.open) { const k = [...this.P.values()].map((p) => p.id + p.name).join(); if (k !== this.crew) { this.crew = k; this.app.menu.fresh('friends'); } } else this.app.menu.fresh('friends', 'map');
  }
  show(p) {
    const F = this.app.game.friends, key = JSON.stringify([p.look, p.board]); let f = F.get(p.id); if (!f) { f = { id: p.id, ghost: new Ghost(), rider: new Rider(this.app.stage, p.look, p.board), seen: false, far: false, key }; f.rider.show(false); F.set(p.id, f); } else if (f.key !== key) { f.key = key; f.rider.wear(p.look, p.board); } f.name = p.name; f.color = p.color; f.look = p.look; f.ghost.goofy = p.goofy;
  }
  forget(id) { const F = this.app.game.friends, f = F.get(id); if (f) f.rider.free(); F.delete(id); this.T.delete(id); this.app.game.tape.tracks.delete(id); }
  // Strangers come and go all the time. Making a skater takes a moment, so only one in every picture
  crowd(now) { const F = this.app.game.friends; if (now > this.grace) for (const id of [...F.keys()]) if (!this.P.has(id)) this.forget(id); for (const p of this.P.values()) if (p.id !== this.me && !F.has(p.id) && this.T.has(p.id)) { this.show(p); break; } }
  // Somebody you do not want to see. Only for you, and until you close the page
  hide(id, on = !this.hidden.has(id)) { if (on) { this.hidden.add(id); this.forget(id); } else this.hidden.delete(id); }

  // ---- the big session: how a room starts and ends for you
  world() { if (this.on || this.open) return; this.cancel(); const d = this.app.save.d; if (!cleanName(d.name)) { d.name = nick(); this.app.save.soon(); } this.open = true; this.top = 0; this.crew = ''; this.alone(); this.session.enter(); }
  alone(host) { this.me = this.uid; this.P = new Map([[this.uid, { id: this.uid, host: !!host, color: tint(this.uid), ...this.card() }]]); }
  // This browser looks after the room now
  begin() { this.on = this.host = true; this.ids.clear(); this.out.clear(); this.went.clear(); this.due = false; this.alone(true); this.sync(); }
  // The room is gone, or everybody goes to another one. The others stay on your screen for a moment, until they are back
  away() { this.on = this.host = false; this.grace = performance.now() + 7000; this.ids.clear(); this.out.clear(); this.went.clear(); }
  // Say goodbye, and forget everybody
  quit() { const n = this.net; if (this.on) { if (this.host) n.all({ k: 'bye' }); else n.host_({ k: 'bye' }); } this.session.stop(); this.away(); this.grace = 0; this.wait = null; this.T.clear(); this.alone(); this.sync(); const p = n.peer; setTimeout(() => { if (n.peer === p) n.close(); }, 250); }

  // ---- every picture: show friends, send yourself
  update(dt) {
    if (!this.on && !this.open) return; const g = this.app.game, now = performance.now(); if (this.open) this.crowd(now); else if (this.fresh && !this.app.quiet) this.arrive(dt); for (const f of g.friends.values()) { const T = this.T.get(f.id), r = T && T.read(now); if (!r) continue; const was = f.ghost.read(r.s), far = this.open && V.dist(f.ghost.p, g.sk.p) > FAR; if (!f.seen || far !== f.far) { if (!f.seen && !this.open) later(() => this.app.menu.fresh('friends')); f.seen = true; f.far = far; f.rider.show(!far); } if (!far) for (const e of r.ev) { const k = NET_K[e[0]]; if (!k) continue; const v = clamp(+e[1] || 0, 0, 30), o = { k, v, kind: e[2] ? 'rail' : 'ledge', feel: clamp(e[3] | 0, 0, 8), why: String(e[4] || '').slice(0, 12) }; if (k === 'bail') f.ghost.fall(o.why); if (V.dist(f.ghost.p, g.sk.p) < 45) g.effects.react(o, f.ghost, false); } void was; }
    this.acc += dt; const s = g.sk, still = s.mode === 'ride' && s.speed < 0.05 && !s.emote && s.charge === 0; /* somebody who stands in the main menu is not on the map yet */ if (this.on && !this.app.posed && this.acc >= (still && !(g.sent && g.sent.length) ? 0.25 : this.open && !s.hoop ? 1 / 12 : RATE)) { this.acc = 0; const m = [this.me, Math.round(now), pack(s), g.sent || [], this.mapI()]; g.sent = []; if (this.host) this.stack(m); else this.net.host_({ k: 'w', m }); }
    if (this.open) { this.app.hud.party(this.session.view()); return; }
    if (this.game) this.game.t += this.game.id === 'race' && this.game.ph === 'run' ? dt : -dt; const v = this.game ? view({ ...this.game, t: Math.max(0, this.game.t) }, this.me, (id) => this.who(id)) : { rows: this.P.size > 1 ? [...this.P.values()].filter((p) => p.id !== this.me).map((p) => ({ n: p.name, col: p.color })) : [] }; this.app.hud.party(v);
  }
  mapI() { return MAPS.findIndex((m) => m.id === this.app.game.map.id); }
  stack(m) { if (this.open) { this.feed(m); return; } const o = this.out.get(m[0]); if (o) m[3] = o[3].concat(m[3]).slice(-14); this.out.set(m[0], m); }
  got(m) { if (!Array.isArray(m) || !Array.isArray(m[2]) || m[2].length < 53 || m[2].length > 68) return; const id = m[0]; if (id === this.me || !this.P.has(id) || m[4] !== this.mapI() || this.hidden.has(id)) return; let T = this.T.get(id); if (!T) { T = new Track(); this.T.set(id, T); } T.push(+m[1] || 0, m[2], Array.isArray(m[3]) ? m[3].slice(0, 14).filter(Array.isArray) : [], performance.now()); }
  // The big session: the host remembers the newest of everybody, and what every other skater still has to hear about them
  feed(m) {
    const a = m[0], o = this.out.get(a) || { n: 0 }; o.n++; o.t = +m[1] || 0; o.s = JSON.stringify(m[2]); o.p = [m[2][2], m[2][3], m[2][4]]; o.m = m[4] | 0; this.out.set(a, o); if (!m[3].length) return;
    const ev = m[3].slice(0, 12).filter(Array.isArray).map((e) => [e[0] | 0, +e[1] || 0, e[2] ? 1 : 0, e[3] | 0, String(e[4] || '').slice(0, 12)]); for (const id of this.ids.values()) if (id !== a) { const q = this.post(id, a); q.ev = q.ev.concat(ev).slice(-12); }
  }
  post(id, a) { let w = this.went.get(id), q; if (!w) this.went.set(id, w = new Map()); q = w.get(a); if (!q) w.set(a, q = { n: 0, at: 0, ev: [] }); return q; }
  // Skaters close to you 10 times a second, the ones far away only now and then. That keeps it small enough for normal internet
  spread(now) {
    for (const [peer, id] of this.ids) {
      const me = this.out.get(id), L = []; for (const [a, o] of this.out) { if (a === id) continue; const q = this.post(id, a); if (q.n === o.n) continue; const d = me ? V.dist(me.p, o.p) : 0; if (now - q.at < (d < 60 ? 80 : d < FAR + 10 ? 230 : 900)) continue; L.push(`[${a},${o.t},${o.s},${JSON.stringify(q.ev)},${o.m}]`); q.n = o.n; q.at = now; q.ev = []; }
      if (L.length) this.net.text(peer, `{"k":"w","L":[${L.join()}]}`);
    }
  }
  pump() {
    const now = performance.now(), dt = Math.min(1, (now - (this.pt || now)) / 1000); this.pt = now; if (this.app.game.map) this.hoops.pump(); if (this.open) this.session.tick(dt); if (!this.on) return;
    if (this.host) {
      if (this.open) { if (this.due && now - (this.toldAt || 0) > 500) { this.due = false; this.toldAt = now; this.tell(); } this.spread(now); for (const peer of [...this.net.conns.keys()]) if (!this.ids.has(peer) && this.net.quiet(peer) > 9000) this.net.kick(peer); } else { if (this.out.size && this.ids.size) this.net.all({ k: 'w', L: [...this.out.values()] }); this.out.clear(); }
      if (this.ref) { this.ref.tick(dt); this.flush(); } for (const peer of [...this.ids.keys()]) if (this.net.quiet(peer) > (this.open ? 8000 : 14000)) { this.net.kick(peer); this.gone(peer); }
    } else if (this.net.quiet('host') > (this.open ? 6500 : 16000)) this.lost('Your friend\'s connection went quiet.');
    // Alone in the big session the server has nothing to tell you, and that is not a lost connection. So ask it who is here, it always answers that
    else if (SERVER && this.open && this.net.quiet('host') > 2500 && now - (this.asked || 0) > 2000) { this.asked = now; this.net.host_({ k: 'look', ...this.card() }); }
    this.pingT = (this.pingT || 0) + dt; if (this.pingT > 2) { this.pingT = 0; if (this.host) this.net.all({ k: 'ping' }); else this.net.host_({ k: 'ping' }); }
  }

  // ---- games. The host has a referee (ref), everybody gets its state
  start(k, arg) {
    if (!this.host || this.open) return; const ids = [...this.P.keys()]; if (k === 'skate' && ids.length < 2) { this.toast('S.K.A.T.E. needs two people', { s: 'Send a friend your link first', i: 'people', col: '#8a76d6' }); return; } this.stop(); this.ref = k === 'skate' ? new SkateGame(ids) : k === 'score' ? new ScoreGame(ids) : new RaceGame(ids, arg); this.sentT = 0; this.app.menu.close(); this.app.play(); if (k !== 'race') this.meet(true); this.flush(true);
  }
  stop() { if (!this.host || !this.ref) return; this.ref = null; this.net.all({ k: 'g', g: null }); this.setGame(null); }
  flush(now) { const R = this.ref; if (!R) return; if (R.over) return this.stop(); this.sentT = (this.sentT || 0) - 1; const ev = R.ev.splice(0); if (!now && !ev.length && !this.dirty && this.sentT > 0) return undefined; this.sentT = 20; this.dirty = false; const g = R.state(); this.net.all({ k: 'g', g, ev }); this.setGame(g, ev); return undefined; }
  // Something you did that the game wants to know
  tellRef(m) { if (!this.game) return; if (this.host) { if (this.ref) { this.ref.on(this.me, m); this.dirty = true; } } else this.net.host_({ k: 'do', m }); }
  setGame(g, ev = []) {
    const old = this.game, G = this.app.game, S = this.app.sound; this.game = g; if (!g) { if (old && old.id === 'race') G.endRace(); this.app.hud.clock.hidden = !G.race; this.app.menu.fresh('friends'); return; }
    if (!old || old.id !== g.id) { if (g.id === 'race') { const r = G.map.races.find((q) => q.id === g.r); if (r && g.P.some((p) => p[0] === this.me)) { this.app.menu.close(); this.app.play(); this.fresh = false; G.startRace(r, { shared: true, wait: 4, off: this.side(1.05) }); } } else this.toast(g.id === 'skate' ? 'S.K.A.T.E.' : 'Score battle', { s: g.id === 'skate' ? 'One picks a trick, the others copy it. Miss it and you get a letter' : 'Most points in 2 minutes wins', i: g.id === 'skate' ? 'star' : 'trophy', col: '#ff8fab', ms: 4200 }); this.app.menu.fresh('friends'); }
    for (const e of ev) { const id = e[1], me = id === this.me; if (e[0] === 'letter') { S.play('letter'); this.toast(me ? `You got a letter: ${e[2]}` : `${this.who(id).name}: ${e[2]}`, { i: 'star', col: me ? '#f0705a' : '#a99bb0', ms: 2000 }); } else if (e[0] === 'set') { S.play('goal', { v: 0.7 }); } else if (e[0] === 'got') { if (me) S.play('goal'); } else if (e[0] === 'missed') S.play('off'); else if (e[0] === 'win') S.play(me ? 'win' : 'cheer'); }
  }
  // Your own tricks, for the referee
  hear(k, o) {
    if (this.open) { if (k === 'bank') { const p = Math.min(99999, Math.round(o.total)), me = this.P.get(this.me); this.top = Math.max(this.top, p); if (me) me.top = this.top; if (this.on && p >= 300) this.say(['bank', this.me, p, o.rank || 0]); } return; }
    if (!this.on) return; if (k === 'bank') { this.say(['bank', this.me, o.total, o.rank || 0]); } if (!this.game) return;
    if (this.game.id === 'skate') { if (k === 'trick' && o.kind === 'air') this.tellRef({ a: 'land', n: String(o.n).slice(0, 60), sig: sigOf(o) }); else if (k === 'bail') this.tellRef({ a: 'fall' }); } else if (this.game.id === 'score') { if (k === 'bank') this.tellRef({ a: 'bank', p: o.total }); } else if (k === 'gate') this.tellRef({ a: 'gate', i: o.k }); else if (k === 'raced' && o.shared) this.tellRef({ a: 'fin', t: Math.round(o.t * 100) / 100 });
  }
  // Small news for everybody: points over someone's head
  say(m, except) { if (this.host) { this.net.all({ k: 'n', m }); void except; } else this.net.host_({ k: 'n', m }); }
  news(m) { const f = this.app.game.friends.get(m[1]), p = this.open && this.P.get(m[1]); if (p) p.top = Math.max(p.top || 0, clamp(+m[2] || 0, 0, 99999)); if (m[0] === 'bank' && f && m[2] >= 100) f.pop = (m[3] > 1 && RANKS[m[3] - 1] ? RANKS[m[3] - 1].n + '! ' : '') + '+' + Math.min(9999999, Math.round(+m[2] || 0)).toLocaleString('en-US'); else if (m[0] === 'left') { this.app.sound.play('leave'); this.toast(`${cleanName(m[2])} left`, { i: 'people', col: '#a99bb0', ms: 1800 }); } }

  // ---- being together
  goTo(id) { const f = this.app.game.friends.get(id); if (!f || !f.seen) return; const g = f.ghost, v = g.v, y = Math.hypot(v[0], v[2]) > 0.5 ? Math.atan2(v[0], v[2]) : Math.atan2(g.f[0], g.f[2]); this.drop([g.p[0], g.p[1], g.p[2], y], 1); }
  meet(quiet) { if (!this.host || this.open) return; const s = this.app.game.sk, p = [...s.p, s.yaw].map((v) => Math.round(v * 100) / 100); this.net.all({ k: 'meet', p }); if (!quiet) this.toast('Everybody is with you', { i: 'people', col: '#8a76d6', ms: 1500 }); }
  // Find a free place next to someone
  drop(q, k) { const g = this.app.game, S = g.solid; for (let n = 0; n < 9; n++) { const a = q[3] + PI2[(k + n) % 8], r = n < 8 ? 1.5 : 0, x = q[0] + Math.sin(a) * r, z = q[2] + Math.cos(a) * r, w = S.ground(x, q[1] + 1, z, 3); if (w && w.n[1] > 0.8 && Math.abs(w.y - q[1]) < 0.8 && !S.ray(q[0], q[1] + 0.8, q[2], (x - q[0]) / (r || 1), 0, (z - q[2]) / (r || 1), r + 0.3)) { g.go({ x, y: w.y + 0.1, z, yaw: q[3] }); return; } } g.go(g.closest(q)); }
}
const later = (f) => setTimeout(f, 0);
const PI2 = [0.25, -0.25, 0.2, -0.2, 0.375, -0.375, 0.5, 0].map((v) => v * TAU);
const list = (P, max = MAX_PLAYERS) => (Array.isArray(P) ? P.slice(0, max) : []).filter((p) => p && typeof p === 'object').map((p) => ({ id: clamp(p.id | 0, 1, 2147483000), name: cleanName(p.name) || 'Skater', look: cleanLook(p.look), board: cleanBoard(p.board), goofy: !!p.goofy, host: !!p.host, top: clamp(p.top | 0, 0, 99999) }));
// Is this really the movement of a skater?
const fine = (m) => Array.isArray(m) && Array.isArray(m[2]) && m[2].length > 52 && m[2].length < 69 && m[2].every(Number.isFinite);

// What the host does with messages from friends. id = the friend, m = the message
const HOST = {
  hi(id, m, peer) {
    if (id) return; const no = (why, full) => { this.net.send(peer, { k: 'no', why, full }); this.net.kick(peer); }; if (m.v !== VERSION) return no('You two have different versions of the game. Both refresh the page.'); if (this.P.size >= (this.open ? MAX_SESSION : MAX_PLAYERS)) return no(`That party is full. ${MAX_PLAYERS} skaters can be in one.`, 1);
    if (this.open) {
      // They bring their own number. Somebody has it already? Then it is an old connection of the same skater that broke, or they get a new one
      let n = m.u | 0; const old = [...this.ids].find((q) => q[1] === n); if (old && this.net.quiet(old[0]) > 3000) { this.net.kick(old[0]); this.gone(old[0]); } if (n < 1000 || this.P.has(n)) n = newId();
      const [p] = list([{ ...m, id: n, host: false }]); p.name = tame(p.name); p.color = tint(n); this.ids.set(peer, n); this.P.set(n, p); this.tell(peer); this.hoops.tell(peer); this.due = true; this.sync(); return undefined;
    }
    const n = this.next++; const used = new Set([...this.P.values()].map((p) => p.color)); this.ids.set(peer, n); this.P.set(n, { id: n, name: cleanName(m.name) || 'Skater', look: cleanLook(m.look), board: cleanBoard(m.board), goofy: !!m.goofy, host: false, color: COLORS.find((c) => !used.has(c)) || COLORS[0] }); this.tell(); this.hoops.tell(peer); this.sync(); if (this.ref) { if (this.ref.join) this.ref.join(n); this.net.send(peer, { k: 'g', g: this.ref.state(), ev: [] }); } this.app.sound.play('join'); this.toast(`${this.P.get(n).name} joined`, { i: 'people', col: '#4fc387', ms: 2000 }); return undefined;
  },
  look(id, m) { const p = this.P.get(id); if (!p) return; Object.assign(p, { name: cleanName(m.name) || 'Skater', look: cleanLook(m.look), board: cleanBoard(m.board), goofy: !!m.goofy }); if (this.open) { p.name = tame(p.name); this.due = true; } else this.tell(); this.sync(); },
  // Another room asks how many skaters are here
  ask(id, m, peer) { if (id) return; this.net.send(peer, { k: 'info', n: this.open ? this.P.size : 0 }); this.net.kick(peer); if (this.open) this.session.hint(m.r | 0, m.n | 0); },
  w(id, m) { if (!id || !fine(m.m)) return; m.m[0] = id; const q = m.m[2]; this.where.set(id, { p: [q[2], q[3], q[4]], foot: q[0] === 6 }); if (!Array.isArray(m.m[3])) m.m[3] = []; this.got(m.m); this.stack(m.m.slice(0, 5)); },
  h(id, m) { this.hoops.from(id, m); },
  do(id, m) { if (id && this.ref && m.m && typeof m.m === 'object') { const q = m.m; this.ref.on(id, { a: String(q.a), n: String(q.n || '').slice(0, 60), sig: String(q.sig || '').slice(0, 80), p: +q.p || 0, i: q.i | 0, t: +q.t || 0 }); this.dirty = true; } },
  n(id, m) { if (!id || !Array.isArray(m.m) || m.m[0] !== 'bank') return; const p = this.P.get(id), now = performance.now(); if (this.open) { if (now - (p.said || -1e9) < 700) return; p.said = now; } const q = ['bank', id, clamp(+m.m[2] || 0, 0, this.open ? 99999 : 9999999), clamp(m.m[3] | 0, 0, 6)]; this.news(q); this.net.all({ k: 'n', m: q }); }, bye(id, m, peer) { this.net.kick(peer); this.gone(peer); }, ping() {},
};
// What everybody else does with messages from the host
const GUEST = {
  no(m) { const e = new Error(String(m.why || 'Could not join.').slice(0, 120)); e.type = m.full ? 'full' : ''; if (this.wait) this.wait.no(e); },
  // The host of the big session wants everybody to go to another room, because there are more skaters
  move(m) { if (this.open) this.session.move(clamp(m.n | 0, 1, 9), 500 + Math.random() * 1400); },
  room(m) {
    if (this.open) {
      const r = m.r || {}, L = list(r.P, MAX_SESSION); if (r.map !== this.app.game.map.id || (!this.on && !this.wait)) return; this.me = this.uid = m.you | 0; this.on = true; this.P = new Map(L.map((p) => [p.id, { ...p, name: tame(p.name), color: tint(p.id) }])); this.P.set(this.me, { ...(this.P.get(this.me) || { id: this.me, color: tint(this.me) }), ...this.card() }); this.sync(); if (this.wait) this.wait.ok(); return;
    }
    const r = m.r || {}, L = list(r.P), first = !this.on, old = new Set(this.P.keys()); this.me = m.you | 0; this.on = true; if (first) { this.fresh = true; this.lone = 0; } const N = new Map(), used = new Set(); for (const p of L) { const o = this.P.get(p.id); if (o) used.add(o.color); } for (const p of L) { const o = this.P.get(p.id); p.color = o ? o.color : COLORS.find((c) => !used.has(c)) || COLORS[p.id % 8]; used.add(p.color); N.set(p.id, p); } this.P = N; if (!first) for (const p of L) if (!old.has(p.id)) { this.app.sound.play('join'); this.toast(`${p.name} joined`, { i: 'people', col: '#4fc387', ms: 2000 }); }
    const map = MAPS.some((q) => q.id === r.map) ? r.map : 'bay'; if (this.app.game.map.id !== map) this.app.setMap(map).then(() => this.sync()); this.sync(); if (this.wait) this.wait.ok();
  },
  h(m) { this.hoops.check(); this.hoops.got(m); },
  w(m) { if (Array.isArray(m.L)) for (const q of m.L.slice(0, MAX_SESSION)) this.got(q); }, g(m) { if (this.open) return undefined; const g = m.g; if (!g) return this.setGame(null); if (!['skate', 'score', 'race'].includes(g.id) || !Array.isArray(g.P)) return undefined; this.setGame({ id: g.id, n: String(g.n).slice(0, 20), ph: String(g.ph), t: +g.t || 0, s: g.s | 0, k: String(g.k || '').slice(0, 60), q: String(g.q || ''), r: String(g.r || ''), P: g.P.slice(0, MAX_PLAYERS).filter(Array.isArray).map((r) => r.map(Number)) }, Array.isArray(m.ev) ? m.ev.filter(Array.isArray).slice(0, 12).map((e) => [String(e[0]), e[1] | 0, String(e[2] || '').slice(0, 60)]) : []); return undefined; },
  n(m) { if (Array.isArray(m.m) && m.m[1] !== this.me) this.news([String(m.m[0]), m.m[1] | 0, m.m[2], clamp(m.m[3] | 0, 0, 6)]); }, meet(m) { if (this.open || !Array.isArray(m.p) || !m.p.every(Number.isFinite)) return; this.app.menu.close(); this.app.play(); this.drop(m.p, this.me); this.toast('Everybody meet up!', { i: 'people', col: '#8a76d6', ms: 1500 }); }, bye() { this.lost('The host closed the party.', true); }, ping() {},
};
