// Adds your tricks up. Tricks close together become a "line": all points added together,
// times the number of DIFFERENT tricks in it. Fall, and the line is gone.
import { clamp } from '../util.js';

export const HOLD = 3.6; // seconds you have for the next trick
const WORTH = [1, 0.7, 0.45, 0.3, 0.2]; // the same trick again is worth less and less
// How good your line is right now. at = the points you need for the word
export const RANKS = [
  { n: 'Nice', at: 300, c: '#fff1cf' }, { n: 'Sick', at: 900, c: '#ffe07a' }, { n: 'Wild', at: 2000, c: '#ffb255' },
  { n: 'Insane', at: 4000, c: '#ff7fa6' }, { n: 'Unreal', at: 8000, c: '#c9a0ff' }, { n: 'Legendary', at: 15000, c: '#ffd34d' },
];
// 0 = no word yet, 1 = the first word and so on
export const rankOf = (p) => { let k = 0; while (k < RANKS.length && p >= RANKS[k].at) k++; return k; };

export class Line {
  constructor() { this.clear(); this.last = null; }
  clear() { this.list = []; this.sum = 0; this.left = 0; this.seen = new Map(); }
  get mult() { return Math.max(1, this.seen.size); }
  get total() { return Math.round((this.sum * this.mult) / 5) * 5; }
  // e = { n: name, p: points, kind }
  add(e) {
    const k = e.key || e.n, used = this.seen.get(k) || 0, p = Math.max(5, Math.round((e.p * WORTH[Math.min(used, WORTH.length - 1)]) / 5) * 5);
    this.seen.set(k, used + 1); this.sum += p; this.list.push({ n: e.n, p, kind: e.kind, again: used > 0 }); this.left = HOLD; return p;
  }
  // busy = in the air, on a rail, on two wheels: the clock waits for you
  step(dt, busy) { if (!this.list.length) return null; if (busy) { this.left = Math.max(this.left, 1.4); return null; } this.left -= dt; return this.left <= 0 ? this.bank() : null; }
  bank() { if (!this.list.length) return null; const o = { total: this.total, n: this.list.length, kinds: this.seen.size, list: this.list.map((t) => t.n) }; this.last = o; this.clear(); return o; }
  lose() { const o = this.list.length ? { total: this.total, n: this.list.length } : null; this.clear(); return o; }
  get time() { return clamp(this.left / HOLD); }
}
