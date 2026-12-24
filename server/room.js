// One room on the server. There are two kinds:
// - a room of the big session. The server looks after it, no player's browser is in charge.
// - a party. The server only passes messages on between the host and the friends.
// Either way everybody talks to the server and nobody to each other, so no player can see another one's address.
// This file knows nothing about Cloudflare, so it can be tested anywhere. worker.js connects it.
import { cleanName, tame } from '../js/names.js';
import { Referee } from '../js/hoops/court.js';

const SESSION = /^sundown-session-[0-9]{1,3}(?:-[0-9]{1,3}){1,2}-([a-z]{2,12})-[1-9]$/, PARTY = /^sundown-v1-[B-DF-HJ-NP-TV-Z]{4}$/;
export const kindOf = (id) => (SESSION.test(id) ? 'session' : PARTY.test(id) ? 'party' : '');

export const MAX = {
  skaters: 12,       // in one room of the big session. The same number as MAX_SESSION in js/config.js
  party: 12,         // connections to one party, the host decides who comes in
  sockets: 30,       // connections to one room, also the ones that are only asking something
  same: 10,          // from one address (a family or a class can share one)
  text: 6000,        // letters in one message
  hostText: 250000,  // the host of a party sends the messages for everybody in one piece
  rate: 60,          // messages in one second. More than that is thrown away
  flood: 400,        // this many, and the connection is closed
};
const QUIET = 12000, SHY = 10000, GRACE = 15000, FAR = 140;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), int = (v) => (Number.isFinite(v) ? Math.trunc(v) : 0), obj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const luck = () => crypto.getRandomValues(new Uint32Array(1))[0];
// A look is a short list of short words and numbers. Everything else is thrown away. The browsers check again if the words mean something
const plain = (o) => { const r = {}; let n = 0; if (obj(o)) for (const k of Object.keys(o)) { if (n >= 40) break; const v = o[k]; if (!/^[a-zA-Z][a-zA-Z0-9]{0,11}$/.test(k)) continue; if (typeof v === 'string' ? /^#?[a-zA-Z0-9]{0,16}$/.test(v) : Number.isFinite(v) && Math.abs(v) < 1000) { r[k] = v; n++; } } return r; };
const card = (m, top = 0) => ({ name: tame(cleanName(m.name)), look: plain(m.look), board: plain(m.board), goofy: !!m.goofy, top });
// Is this really the movement of a skater?
const fine = (s) => Array.isArray(s) && s.length > 52 && s.length < 69 && s.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5);
const events = (L) => (Array.isArray(L) ? L.slice(0, 12) : []).filter(Array.isArray).map((e) => [int(e[0]), clamp(+e[1] || 0, -100, 100), e[2] ? 1 : 0, int(e[3]), typeof e[4] === 'string' ? e[4].replace(/[^\w ]/g, '').slice(0, 12) : '']);

export class Room {
  // out = { send(ws, text), close(ws), keep(ws, seat) }
  constructor(id, out, now = Date.now) { this.id = id; this.kind = kindOf(id); this.map = (SESSION.exec(id) || [])[1]; this.out = out; this.now = now; this.S = new Map(); this.host = null; this.key = ''; this.left = 0; this.due = false; this.toldAt = 0; this.sweptAt = 0; this.hoopAt = 0; this.hoops = null; }

  // ---- connections
  // ip only counts how many connections come from one place. It is never sent to anybody
  open(ws, as, ip) {
    this.sweep(true); const no = (why) => { this.out.send(ws, why); this.out.close(ws); }, now = this.now(); let same = 0; for (const s of this.S.values()) if (s.ip === ip) same++;
    if (!this.kind) return no('!none'); if (this.S.size >= MAX.sockets || same >= MAX.same) return no('!full');
    const s = { ws, ip, id: 0, role: 'new', at: now, last: now, w: now, n: 0 };
    if (this.kind === 'party' && as !== 'host') { if (!this.key) return no('!none'); if (this.guests().length >= MAX.party) return no('!full'); s.role = 'guest'; s.id = 'g' + luck().toString(36); }
    this.S.set(ws, s); this.keep(s); if (this.kind === 'party' && as === 'host') return undefined; this.out.send(ws, '!ok'); if (s.role === 'guest' && this.host) this.out.send(this.host.ws, '+' + s.id); return undefined;
  }
  // The server was asleep, and the connections are still there
  wake(ws, k) { const now = this.now(), s = { ...k, ws, at: now, last: now, w: now, n: 0 }; this.S.set(ws, s); if (s.role === 'host') { this.host = s; this.key = s.key; } if (s.role === 'skater') this.fresh(s); }
  keep(s) { this.out.keep(s.ws, { ip: s.ip, id: s.id, role: s.role, key: s.key, card: s.card }); }
  guests() { return [...this.S.values()].filter((s) => s.role === 'guest'); }
  drop(s) { this.shut(s.ws); this.out.close(s.ws); }
  shut(ws) {
    const s = this.S.get(ws); if (!s) return; this.S.delete(ws);
    if (s.role === 'skater') { if (this.hoops) this.hoops.leave(s.id, this.now()); this.due = true; for (const o of this.S.values()) if (o.know) o.know.delete(s.id); this.tellAll(); }
    // The host can come back for a moment, with the same key
    if (s === this.host) { this.host = null; this.left = this.now(); if (!this.guests().length) this.key = ''; } else if (s.role === 'guest' && this.host) this.out.send(this.host.ws, '-' + s.id);
  }
  // Closes connections that say nothing any more
  sweep(force) {
    const now = this.now(); if (!force && now - this.sweptAt < 1000) return; this.sweptAt = now;
    for (const s of [...this.S.values()]) if (now - s.last > QUIET || (s.role === 'new' && now - s.at > SHY)) this.drop(s);
    if (this.kind === 'party' && !this.host && this.key && now - this.left > GRACE) { this.key = ''; for (const s of this.guests()) this.drop(s); }
  }

  // ---- messages
  hear(ws, text) {
    const s = this.S.get(ws); if (!s) return this.out.close(ws); const now = this.now(); if (now - s.w >= 1000) { s.w = now; s.n = 0; } if (++s.n > MAX.flood) return this.drop(s); if (s.n > MAX.rate) return undefined;
    if (typeof text !== 'string' || text.length > (s.role === 'host' ? MAX.hostText : MAX.text)) return this.drop(s); s.last = now; this.sweep();
    return this.kind === 'session' ? this.skate(s, text) : this.pass(s, text);
  }
  // A party: pass it on. The host says who gets it, everybody else can only reach the host
  pass(s, text) {
    if (s.role === 'guest') { if (this.host) this.out.send(this.host.ws, s.id + '|' + text); return; }
    if (s.role === 'new') {
      const m = /^!host ([a-z0-9]{16,40})$/.exec(text); if (!m) return void this.drop(s); if (this.key && m[1] !== this.key) { this.out.send(s.ws, '!taken'); return void this.drop(s); }
      // the same host again: the old connection was broken
      const old = this.host; this.host = s; this.key = s.key = m[1]; s.role = 'host'; if (old) { old.role = 'old'; this.drop(old); } this.keep(s); this.out.send(s.ws, ['!ok', ...this.guests().map((g) => g.id)].join(' ')); return;
    }
    if (s.role !== 'host') return; let L; try { L = JSON.parse(text); } catch { return; } if (!Array.isArray(L)) return; const G = new Map(this.guests().map((g) => [g.id, g]));
    // [who, message], or only [who] to close that connection
    for (const q of L.slice(0, 200)) { if (!Array.isArray(q) || typeof q[0] !== 'string') continue; for (const id of q[0].split(' ').slice(0, MAX.party)) { const g = G.get(id); if (!g) continue; if (typeof q[1] === 'string') this.out.send(g.ws, q[1]); else this.drop(g); } }
  }

  // ---- the big session
  send(s, o) { this.out.send(s.ws, JSON.stringify(o)); }
  skaters() { return [...this.S.values()].filter((s) => s.role === 'skater'); }
  fresh(s) { s.know = new Map(); s.move = null; s.at = 0; s.said = -1e9; }
  skate(s, text) {
    let m; try { m = JSON.parse(text); } catch { return; } if (!obj(m)) return;
    if (s.role !== 'skater') {
      if (m.k === 'ask') { this.send(s, { k: 'info', n: this.skaters().length }); return void this.drop(s); } if (m.k !== 'hi') return;
      const A = this.skaters(); if (A.length >= MAX.skaters) { this.send(s, { k: 'no', why: 'This session is full.', full: 1 }); return void this.drop(s); }
      // They bring their own number. Somebody has it already? Then they get a new one, unless that is their own broken connection
      let n = int(m.u); const old = A.find((q) => q.id === n); if (old && old.ip === s.ip && this.now() - old.last > 3000) this.drop(old); while (n < 1000 || n > 2147483000 || this.skaters().some((q) => q.id === n)) n = 1000 + (luck() % 2000000000);
      s.id = n; s.role = 'skater'; s.card = card(m, clamp(int(m.top), 0, 99999)); this.fresh(s); this.keep(s); this.tell(s); this.ball(s); this.due = true; return;
    }
    if (m.k === 'w') this.move(s, m.m); else if (m.k === 'h') { this.ball(); this.hoops.hear(s.id, int(m.c), m.m, this.now()); } else if (m.k === 'n') this.news(s, m.m); else if (m.k === 'look') { if (this.now() - (s.dressed || 0) < 250) return; s.dressed = this.now(); s.card = card(m, s.card.top); this.keep(s); this.due = true; } else if (m.k === 'bye') return void this.drop(s);
    this.ball(); this.tellAll(); this.spread();
  }
  // The two basketball courts. The referee works whenever somebody says something, and that is many times a second
  ball(all) { if (!this.hoops) { this.hoops = new Referee(this.map, luck() % 1000000, true); this.hoops.look = (id) => { const s = this.skaters().find((q) => q.id === id); return s ? (s.move ? { p: s.move.p, foot: s.move.foot } : { p: [0, -99, 0], foot: false }) : null; }; } const now = this.now(); if (now - this.hoopAt >= 38) { this.hoopAt = now; this.hoops.tick(now); } for (const m of this.hoops.news(now)) { const t = JSON.stringify(m); for (const s of this.skaters()) this.out.send(s.ws, t); } if (all) for (const m of this.hoops.news(now, true)) this.send(all, m); }
  tell(s) { this.send(s, { k: 'room', you: s.id, r: { map: this.map, P: this.skaters().map((q) => ({ id: q.id, ...q.card })) } }); }
  // Who is here. At most twice in a second
  tellAll() { const now = this.now(); if (!this.due || now - this.toldAt < 500) return; this.due = false; this.toldAt = now; for (const s of this.skaters()) this.tell(s); }
  move(s, m) {
    if (!Array.isArray(m) || !fine(m[2])) return; const o = s.move || (s.move = { n: 0 }); o.n++; o.t = Number.isFinite(m[1]) ? m[1] : 0; o.p = [m[2][2], m[2][3], m[2][4]]; o.foot = m[2][0] === 6; o.text = JSON.stringify(m[2]); o.m = clamp(int(m[4]), 0, 99);
    const ev = events(m[3]); if (ev.length) for (const q of this.skaters()) if (q !== s) { const k = this.post(q, s.id); k.ev = k.ev.concat(ev).slice(-12); }
  }
  post(s, id) { let q = s.know.get(id); if (!q) s.know.set(id, q = { n: 0, at: 0, ev: [] }); return q; }
  // Skaters close to you 10 times a second, the ones far away only now and then
  spread() {
    const now = this.now(), A = this.skaters();
    for (const s of A) {
      if (now - s.at < 70) continue; const L = [];
      for (const a of A) { const o = a.move; if (a === s || !o) continue; const q = this.post(s, a.id); if (q.n === o.n) continue; const d = s.move ? Math.hypot(o.p[0] - s.move.p[0], o.p[1] - s.move.p[1], o.p[2] - s.move.p[2]) : 0; if (now - q.at < (d < 60 ? 75 : d < FAR + 10 ? 230 : 900)) continue; L.push(`[${a.id},${o.t},${o.text},${JSON.stringify(q.ev)},${o.m}]`); q.n = o.n; q.at = now; q.ev = []; }
      if (L.length) { s.at = now; this.out.send(s.ws, `{"k":"w","L":[${L.join()}]}`); }
    }
  }
  // Somebody finished a line
  news(s, m) { const now = this.now(); if (!Array.isArray(m) || m[0] !== 'bank' || now - s.said < 700) return; s.said = now; const p = clamp(int(m[2]), 0, 99999), q = ['bank', s.id, p, clamp(int(m[3]), 0, 6)]; if (p > s.card.top) { s.card.top = p; this.keep(s); } for (const o of this.skaters()) if (o !== s) this.send(o, { k: 'n', m: q }); }
}

// How often one address may knock: 40 times in a minute. This stops somebody from trying every party code
export class Knocks { constructor(now = Date.now, max = 40) { this.now = now; this.max = max; this.t = 0; this.n = 0; } pass() { const t = this.now(); if (t - this.t > 60000) { this.t = t; this.n = 0; } return ++this.n <= this.max; } }

// Only the pages in the list may use the server ("https://a.com, https://b.com"). A page on your own computer always may
export const mayUse = (origin, list) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin || '') || String(list || '').split(',').some((o) => o.trim() && o.trim().replace(/\/+$/, '') === origin);
