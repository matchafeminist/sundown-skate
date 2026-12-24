// Talks to the game's own server (the folder "server"). It works like PeerJS, so net.js can use one or the other.
// Everything goes through the server: nobody connects to another player, and nobody sees another one's address.
import { SERVER } from './config.js';

const WAIT = 12000, key = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => (n % 36).toString(36)).join('');
const TYPES = { '!none': 'peer-unavailable', '!taken': 'unavailable-id', '!full': 'full' };
class Ear { constructor() { this.f = {}; } on(k, g) { (this.f[k] = this.f[k] || []).push(g); return this; } emit(k, ...a) { for (const g of this.f[k] || []) g(...a); } }

// One connection: from a friend to the room, or (for the host) to one of the friends
class Line extends Ear {
  constructor(peer, send, shut, size) { super(); this.peer = peer; this.open = false; this.put = send; this.shut = shut; this.dataChannel = { get bufferedAmount() { return size(); } }; }
  send(t) { if (!this.open) throw new Error('closed'); this.put(t); }
  close() { const was = this.open; this.open = false; this.shut(); if (was) this.emit('close'); }
  gone() { if (!this.open) return; this.open = false; this.emit('close'); }
}

export class Wire extends Ear {
  constructor(id) { super(); this.host = typeof id === 'string'; this.id = this.host ? id : 'me'; this.L = new Map(); this.destroyed = false; this.disconnected = false; this.first = true; this.q = []; this.S = new Set(); if (this.host) { this.key = key(); this.dial(); } else setTimeout(() => { if (!this.destroyed) this.emit('open', this.id); }, 0); }
  socket(id, as) { const s = new WebSocket(`${SERVER}/r/${id}?as=${as}`), t = setTimeout(() => s.close(), WAIT); this.S.add(s); s.fine = () => clearTimeout(t); return s; }

  // ---- the host of a party
  dial() {
    let s; try { s = this.ws = this.socket(this.id, 'host'); } catch { this.fail('network'); return; } s.onopen = () => s.send('!host ' + this.key);
    s.onmessage = (e) => { const d = e.data; if (typeof d !== 'string' || this.destroyed) return; if (d[0] === '!') this.word(d, s); else if (d[0] === '+') this.come(d.slice(1)); else if (d[0] === '-') this.go(d.slice(1)); else { const i = d.indexOf('|'), l = this.L.get(d.slice(0, i)); if (l && i > 0) l.emit('data', d.slice(i + 1)); } };
    s.onclose = () => {
      s.fine(); this.S.delete(s); if (this.destroyed || this.ws !== s) return; if (this.first) { this.fail('network'); return; }
      // The internet was gone for a moment. The server keeps the party open for 15 seconds, and longer than that friends can come back with the same code
      if (!this.disconnected) { this.disconnected = true; this.lostAt = performance.now(); } if (performance.now() - this.lostAt > 15000) for (const id of [...this.L.keys()]) this.go(id); setTimeout(() => { if (!this.destroyed) this.dial(); }, 1500);
    };
  }
  word(d, s) {
    const [w, ...ids] = d.split(' '); if (w !== '!ok') { this.fail(TYPES[w] || 'network'); return; } s.fine(); this.disconnected = false; for (const id of [...this.L.keys()]) if (!ids.includes(id)) this.go(id); if (this.first) { this.first = false; this.emit('open', this.id); } ids.forEach((id) => this.come(id));
  }
  come(id) { if (this.L.has(id)) return; const l = new Line(id, (t) => this.post(id, t), () => { this.L.delete(id); this.post(id); }, () => (this.ws ? this.ws.bufferedAmount : 0)); this.L.set(id, l); this.emit('connection', l); l.open = true; l.emit('open'); }
  go(id) { const l = this.L.get(id); if (!l) return; this.L.delete(id); l.gone(); }
  // Everything the host says at the same moment goes out in one piece
  post(id, t) { const z = this.q[this.q.length - 1]; if (z && t !== undefined && z[1] === t) z[0] += ' ' + id; else this.q.push(t === undefined ? [id] : [id, t]); if (this.q.length === 1) queueMicrotask(() => this.flush()); }
  flush() { const q = this.q; this.q = []; if (q.length && this.ws && this.ws.readyState === 1 && !this.disconnected) this.ws.send(JSON.stringify(q)); }

  // ---- a friend, or somebody in the big session
  connect(id) {
    const s = this.socket(id, 'guest'), l = new Line(id, (t) => { if (s.readyState === 1) s.send(t); }, () => s.close(), () => s.bufferedAmount); let why = '';
    s.onmessage = (e) => { const d = e.data; if (typeof d !== 'string') return; if (d[0] === '!') { if (d === '!ok') { s.fine(); if (!l.open) { l.open = true; l.emit('open'); } } else why = TYPES[d] || 'network'; } else if (l.open) l.emit('data', d); };
    s.onclose = () => { s.fine(); this.S.delete(s); if (l.open) { l.gone(); return; } if (!this.destroyed && !l.done) { l.done = true; l.emit('close'); this.emit('error', { type: why || 'network' }); } }; return l;
  }

  fail(type) { if (this.destroyed) return; this.emit('error', { type }); this.destroy(); }
  reconnect() { /* it does that by itself */ }
  destroy() { if (this.destroyed) return; this.flush(); this.destroyed = true; for (const l of [...this.L.values()]) l.gone(); this.L.clear(); for (const s of this.S) { try { s.close(); } catch { /* fine */ } } this.S.clear(); this.emit('close'); }
}
