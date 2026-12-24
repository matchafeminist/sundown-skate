// Rooms for friends, and for the big session. With your own server (SERVER in config.js) everything goes through it, see wire.js.
// Without one, one browser is the host and everyone else connects straight to it. A free matchmaking server (PeerJS) introduces them.
import { VERSION, SERVER } from './config.js';
import { Wire } from './wire.js';

const PRE = 'sundown-v1-';
const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ'; // no vowels, so codes never spell anything rude
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export { cleanName } from './names.js';

const WHY = {
  'peer-unavailable': 'No party has that code. Check the letters, and both refresh the page.',
  'unavailable-id': 'taken',
  full: 'That party is full.',
  network: 'Could not reach the matchmaking server. Check your internet.',
  'server-error': 'The matchmaking server is having trouble. Try again in a minute.',
  'socket-error': 'Could not reach the matchmaking server. Check your internet.',
  'socket-closed': 'Lost touch with the matchmaking server.',
  'browser-incompatible': 'This browser can not connect to friends. Try Chrome, Edge, Firefox or Safari.',
};
const oops = (text, type) => Object.assign(new Error(text), { type }), say = (e) => oops(WHY[e && e.type] || 'Could not connect. Try again.', (e && e.type) || '');

// These two help browsers find each other's address. They never see the game.
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };

const PART = 14000; // bigger messages are cut into pieces
const cut = (text) => {
  if (text.length <= PART) return [text];
  const id = Math.random().toString(36).slice(2, 7), n = Math.ceil(text.length / PART), out = [];
  for (let i = 0; i < n; i++) out.push(`#${id}|${i}|${n}|${text.slice(i * PART, (i + 1) * PART)}`);
  return out;
};

export class Net {
  constructor() { this.peer = null; this.conns = new Map(); this.role = ''; this.code = ''; this.h = {}; this.bits = new Map(); }
  on(k, f) { this.h[k] = f; return this; }
  fire(k, ...a) { if (this.h[k]) this.h[k](...a); }

  make(id) {
    return new Promise((ok, no) => {
      const P = SERVER ? Wire : globalThis.Peer;
      if (!P) return no(oops('The online part did not load. Check your internet and refresh.', 'network'));
      const p = this.peer = id ? new P(id, { debug: 0, config: ICE }) : new P({ debug: 0, config: ICE });
      const t = setTimeout(() => { no(oops('The matchmaking server did not answer. Try again.', 'network')); if (this.peer === p) this.close(); }, 14000);
      p.on('open', () => { clearTimeout(t); ok(p); });
      p.on('error', (e) => { clearTimeout(t); no(say(e)); if (this.peer === p) this.fire('trouble', e.type, say(e).message); });
      // Losing the matchmaking server does not hurt a game that is already connected.
      p.on('close', () => { clearTimeout(t); no(oops('Stopped.', 'gone')); });
      p.on('disconnected', () => { if (this.peer === p && !p.destroyed && this.role === 'host') setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch { /* try later */ } }, 2500); });
    });
  }

  async host() {
    this.close(); this.role = 'host';
    for (let i = 0; i < 5; i++) {
      const code = this.code = newCode();
      try {
        const p = await this.make(PRE + code);
        p.on('connection', (c) => this.take(c));
        return code;
      } catch (e) { if (e.message !== 'taken') throw e; if (this.peer) this.peer.destroy(); }
    }
    throw new Error('Could not make a room. Try again.');
  }
  // The big session has fixed addresses. Whoever takes one first runs that room. The error type is 'unavailable-id' if somebody has it already
  async claim(id) { this.close(); this.role = 'host'; this.code = ''; const p = await this.make(id); p.on('connection', (c) => this.take(c)); }
  take(c) {
    // Somebody knocked, but the connection never opened? Then others can not reach this browser
    const t0 = performance.now(), deaf = setTimeout(() => this.fire('deaf', c.peer), 9500);
    c.on('open', () => {
      clearTimeout(deaf); if (this.role !== 'host' || this.conns.size >= 40) { c.close(); return; }
      this.conns.set(c.peer, { c, last: performance.now(), n: 0, w: 0 });
      this.fire('join', c.peer);
    });
    c.on('data', (d) => this.got(c.peer, d));
    const gone = () => { if (performance.now() - t0 < 6000) clearTimeout(deaf); if (this.conns.has(c.peer) && this.conns.get(c.peer).c === c) { this.conns.delete(c.peer); this.fire('leave', c.peer); } };
    c.on('close', gone); c.on('error', gone);
  }

  join(code) { return this.link(PRE + code, 16000, code); }
  // Connect to a room by its full address
  async link(id, ms, code = '') {
    this.close(); this.role = 'client'; this.code = code;
    const p = await this.make(null);
    return new Promise((ok, no) => {
      const c = p.connect(id, { reliable: true, serialization: 'raw', metadata: { v: VERSION } });
      let open = false;
      const t = setTimeout(() => { if (!open) { no(oops('Found your friend, but something blocks the connection. If one of you uses a VPN, turn it off and try again. School or work wifi can block it too.', 'blocked')); if (this.peer === p) this.close(); } }, ms);
      p.on('error', (e) => { if (!open) { clearTimeout(t); no(say(e)); if (this.peer === p) this.close(); } });
      c.on('open', () => { open = true; clearTimeout(t); this.conns.set('host', { c, last: performance.now(), n: 0, w: 0 }); ok(p.id); });
      c.on('data', (d) => this.got('host', d));
      const gone = () => { const q = this.conns.get('host'); if (open && q && q.c === c) { this.conns.delete('host'); this.fire('lost'); } };
      c.on('close', gone); c.on('error', gone);
    });
  }
  // How many skaters are in another room? Asks without leaving this one. mine = about your own room. null = no answer
  ask(id, mine, ms = 7000) {
    return new Promise((ok) => {
      const p = this.peer; let c = null, t = 0, done = false; const end = (v) => { if (done) return; done = true; clearTimeout(t); try { if (c) c.close(); } catch { /* fine */ } ok(v); }; if (!p || p.destroyed || p.disconnected) { end(null); return; }
      t = setTimeout(() => end(null), ms); try { c = p.connect(id, { reliable: true, serialization: 'raw', metadata: { v: VERSION } }); } catch { /* no connection */ } if (!c) { end(null); return; }
      c.on('open', () => { try { c.send(JSON.stringify({ k: 'ask', ...mine })); } catch { end(null); } }); c.on('close', () => end(null)); c.on('error', () => end(null)); c.on('data', (d) => { let o = null; try { o = JSON.parse(d); } catch { /* not for us */ } if (o && o.k === 'info') end({ n: Math.max(0, Math.min(99, o.n | 0)) }); });
    });
  }

  got(id, d) {
    const q = this.conns.get(id);
    if (!q || typeof d !== 'string' || d.length > PART + 64) return;
    const now = performance.now();
    q.last = now;
    // Nobody needs to send more than this. Drop the rest.
    if (this.role === 'host') { if (now - q.w > 1000) { q.w = now; q.n = 0; } if (++q.n > 90) return; }
    if (d[0] === '#') {
      const m = /^#(\w+)\|(\d+)\|(\d+)\|/.exec(d);
      if (!m || +m[3] > 40 || this.role === 'host') return;
      const key = id + m[1], list = this.bits.get(key) || [];
      list[+m[2]] = d.slice(m[0].length); this.bits.set(key, list);
      if (list.filter((x) => x !== undefined).length < +m[3]) return;
      this.bits.delete(key); d = list.join('');
    }
    let o; try { o = JSON.parse(d); } catch { return; }
    if (o && typeof o === 'object' && typeof o.k === 'string') this.fire('msg', id, o);
  }
  send(id, o) {
    const q = this.conns.get(id);
    if (!q || !q.c.open) return;
    // If someone's internet is choking, skip world updates instead of piling them up.
    if (o.k === 'w' && q.c.dataChannel && q.c.dataChannel.bufferedAmount > 60000) return;
    for (const s of cut(JSON.stringify(o))) { try { q.c.send(s); } catch { /* closing */ } }
  }
  // The same, for something that is text already
  text(id, s) { const q = this.conns.get(id); if (!q || !q.c.open || (q.c.dataChannel && q.c.dataChannel.bufferedAmount > 60000)) return; for (const p of cut(s)) { try { q.c.send(p); } catch { /* closing */ } } }
  all(o, except) {
    const parts = cut(JSON.stringify(o));
    for (const [id, q] of this.conns) {
      if (id === except || !q.c.open) continue;
      if (o.k === 'w' && q.c.dataChannel && q.c.dataChannel.bufferedAmount > 60000) continue;
      for (const s of parts) { try { q.c.send(s); } catch { /* closing */ } }
    }
  }
  host_(o) { this.send('host', o); }
  kick(id) { const q = this.conns.get(id); if (q) { this.conns.delete(id); setTimeout(() => q.c.close(), 200); } }
  quiet(id) { const q = this.conns.get(id); return q ? performance.now() - q.last : 1e9; }
  close() {
    const p = this.peer; this.peer = null; this.role = ''; this.code = '';
    for (const q of this.conns.values()) { try { q.c.close(); } catch { /* already closed */ } }
    this.conns.clear(); this.bits.clear();
    if (p) try { p.destroy(); } catch { /* already gone */ }
  }
}
