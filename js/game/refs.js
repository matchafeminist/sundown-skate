// The games you can play together. The host's browser runs these and tells everybody what is going on.
// Nothing in here draws anything, so it can be tested on its own.
import { clock, medal } from './goals.js';
import { num } from '../util.js';

const WORD = 'SKATE', SET = 40, COPY = 40, TRIES = 2;
const order = (s) => String(s).split('+').filter(Boolean).sort().join('+');
// What makes two tricks "the same": flips, grabs and how far you spun. Not which way you stood.
export const sigOf = (e) => (e.flips.length || e.grabs.length || e.spin || e.plant ? `${order(e.flips.join('+'))}|${order(e.grabs.join('+'))}|${Math.abs(e.spin)}|${e.plant || ''}` : '');
export const bare = (n) => String(n).replace(/^(Fakie|Nollie|Switch) /, '');

export class SkateGame {
  constructor(ids) { this.order = ids.slice(); this.L = Object.fromEntries(ids.map((i) => [i, 0])); this.i = 0; this.ph = 'set'; this.t = SET; this.falls = 0; this.trick = null; this.tries = {}; this.ok = {}; this.win = 0; this.last = ''; this.over = false; this.ev = []; }
  get alive() { return this.order.filter((i) => this.L[i] < WORD.length); }
  get setter() { return this.order[this.i]; }
  next(why) {
    this.trick = null; this.falls = 0; this.tries = {}; this.ok = {}; const A = this.alive; if (A.length < 2) { this.ph = 'end'; this.win = A[0] || 0; this.t = 9; this.ev.push(['win', this.win]); return; }
    for (let k = 0; k < this.order.length; k++) { this.i = (this.i + 1) % this.order.length; if (this.L[this.order[this.i]] < WORD.length) break; } this.ph = 'set'; this.t = SET; if (why) this.ev.push([why]);
  }
  letter(id) { this.tries[id] = 0; this.L[id]++; this.ev.push(['letter', id, WORD.slice(0, this.L[id])]); }
  check() { if (this.ph === 'copy' && this.alive.filter((i) => i !== this.setter && this.tries[i] > 0 && !this.ok[i]).length === 0) this.next(); }
  on(id, m) {
    if (this.ph === 'set' && id === this.setter) { if (m.a === 'land' && m.sig) { this.trick = { n: bare(m.n), sig: m.sig }; this.ph = 'copy'; this.t = COPY; this.tries = {}; this.ok = {}; for (const i of this.alive) if (i !== id) this.tries[i] = TRIES; this.ev.push(['set', id, this.trick.n]); } else if (m.a === 'fall' && ++this.falls >= TRIES) this.next('missed'); } else if (this.ph === 'copy' && this.tries[id] > 0 && !this.ok[id]) { if (m.a === 'land' && m.sig === this.trick.sig) { this.ok[id] = 1; this.ev.push(['got', id]); } else if (m.a === 'fall' || (m.a === 'land' && m.sig)) { if (--this.tries[id] <= 0) this.letter(id); } this.check(); }
  }
  leave(id) { const me = this.setter === id, k = this.order.indexOf(id); if (k < 0) return; this.L[id] = 9; delete this.tries[id]; if (this.ph === 'end') return; if (me || this.alive.length < 2) this.next(); else this.check(); }
  tick(dt) { this.t -= dt; if (this.t > 0) return; if (this.ph === 'end') { this.over = true; return; } if (this.ph === 'set') { this.next('missed'); return; } for (const i of this.alive) if (i !== this.setter && this.tries[i] > 0 && !this.ok[i]) this.letter(i); this.next(); }
  state() { return { id: 'skate', n: 'S.K.A.T.E.', ph: this.ph, t: Math.max(0, this.t), s: this.ph === 'end' ? this.win : this.setter, k: this.trick ? this.trick.n : '', q: this.trick ? this.trick.sig : '', P: this.order.filter((i) => this.L[i] < 9).map((i) => [i, this.L[i], this.tries[i] ?? -1, this.ok[i] ? 1 : 0]) }; }
}
export class ScoreGame {
  constructor(ids, sec = 120) { this.P = Object.fromEntries(ids.map((i) => [i, 0])); this.ph = 'run'; this.t = sec; this.over = false; this.ev = []; }
  on(id, m) { if (this.ph !== 'run' || m.a !== 'bank' || !(m.p > 0)) return; this.P[id] = (this.P[id] || 0) + Math.min(100000, Math.round(m.p)); }
  leave(id) { delete this.P[id]; } join(id) { if (this.ph === 'run') this.P[id] = 0; }
  tick(dt) { this.t -= dt; if (this.t > 0) return; if (this.ph === 'end') { this.over = true; return; } this.ph = 'end'; this.t = 9; this.ev.push(['win', this.rows()[0] ? this.rows()[0][0] : 0]); }
  rows() { return Object.entries(this.P).map(([i, p]) => [+i, p]).sort((a, b) => b[1] - a[1]); }
  state() { const R = this.rows(); return { id: 'score', n: 'Score battle', ph: this.ph, t: Math.max(0, this.t), s: R[0] ? R[0][0] : 0, P: R }; }
}
export class RaceGame {
  constructor(ids, race) { this.race = race; this.ph = 'run'; this.t = 0; this.P = Object.fromEntries(ids.map((i) => [i, { k: 0, at: 0, fin: 0 }])); this.over = false; this.ev = []; this.lim = 170; this.end = 0; }
  on(id, m) { const p = this.P[id]; if (!p || this.ph !== 'run' || p.fin) return; if (m.a === 'gate' && m.i === p.k + 1) { p.k = m.i; p.at = this.t; } else if (m.a === 'fin' && m.t > 5) { p.fin = m.t; if (!this.end) this.end = this.t + 40; this.check(); } }
  leave(id) { delete this.P[id]; this.check(); }
  check() { if (this.ph === 'run' && Object.values(this.P).every((p) => p.fin)) this.finish(); }
  finish() { this.ph = 'end'; this.t = 10; const R = this.rows(); this.ev.push(['win', R[0] && R[0][2] ? R[0][0] : 0]); }
  tick(dt) { if (this.ph === 'end') { this.t -= dt; if (this.t <= 0) this.over = true; return; } this.t += dt; if (this.t > this.lim || (this.end && this.t > this.end)) this.finish(); }
  rows() { return Object.entries(this.P).map(([i, p]) => [+i, p.k, p.fin, p.at]).sort((a, b) => (a[2] || 1e9) - (b[2] || 1e9) || b[1] - a[1] || a[3] - b[3]); }
  state() { return { id: 'race', n: 'Race', ph: this.ph, t: this.t, r: this.race, P: this.rows().map((r) => r.slice(0, 3)) }; }
}

// Turns the state of a game into words. me = your id, who(id) = { name, color }
export function view(g, me, who) {
  const nm = (id) => (id === me ? 'You' : who(id).name), sec = Math.ceil(g.t) + ' s', row = (id, v, on, out) => ({ n: nm(id), col: who(id).color, v, on: !!on, out: !!out });
  if (g.id === 'skate') {
    const rows = g.P.map(([id, n, t, ok]) => row(id, (n ? WORD.slice(0, n) : '') + (g.ph === 'copy' && t >= 0 && n < 5 ? (ok ? ' ✓' : ' ' + '•'.repeat(Math.max(0, t))) : ''), g.ph !== 'copy' ? id === g.s : t > 0 && !ok, n >= 5)), mine = g.P.find((p) => p[0] === me);
    if (g.ph === 'end') return { rows, title: g.s === me ? 'You win!' : `${nm(g.s)} wins!`, sub: 'S.K.A.T.E.', big: 1 }; if (g.ph === 'set') return { rows, title: g.s === me ? 'Your turn: land any trick' : `${nm(g.s)} picks a trick`, sub: `${sec}` };
    return { rows, title: g.k, sub: g.s === me ? `Can they copy you? ${sec}` : mine && mine[2] > 0 && !mine[3] ? `Copy it! ${mine[2]} ${mine[2] === 1 ? 'try' : 'tries'} left, ${sec}` : mine && mine[3] ? `Got it! Waiting for the others, ${sec}` : `Waiting for the others, ${sec}` };
  }
  if (g.id === 'score') { const rows = g.P.map(([id, p], i) => row(id, num(p), i === 0 && p > 0)), m = Math.floor(Math.ceil(g.t) / 60), s = Math.ceil(g.t) % 60; return g.ph === 'end' ? { rows, title: g.s === me ? 'You win!' : `${nm(g.s)} wins!`, sub: 'Score battle', big: 1 } : { rows, title: `${m}:${s < 10 ? '0' : ''}${s}`, sub: 'Score battle: most points wins', big: 1 }; }
  const rows = g.P.map(([id, k, f], i) => row(id, f ? clock(f) : `gate ${k}`, i === 0, false)), first = g.P[0]; return g.ph === 'end' ? { rows, title: first && first[2] ? (first[0] === me ? 'You win!' : `${nm(first[0])} wins!`) : 'Time is up', sub: 'Race', big: 1 } : { rows, title: '', sub: '' };
}
export { medal };
