// Remembers things on this computer: your look, board, finished challenges, records and settings.
import { WEAR } from './gfx/person.js';
import { good, backPay } from './game/shop.js';
import { DECKS } from './gfx/decks.js';
import { SHAPES } from './gfx/board.js';
import { cleanName } from './names.js';
import { LOOKS } from './config.js';

const KEY = 'sundown-skate-1', roll = (n) => Math.floor(Math.random() * n);
const COLOR = /^#[0-9a-f]{6}$/i, num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const FIRST = LOOKS[0], START = ['sun', 'waves', 'check', 'flame', 'drip', 'peaks', 'daisy', 'palm', 'lines', 'cherry']; // decks for a new skater

// Looks also come from friends, so only known words and real colors get through.
export function cleanLook(o) {
  const L = { ...FIRST }; delete L.n; if (!o || typeof o !== 'object') return L;
  for (const k of Object.keys(WEAR)) if (WEAR[k].includes(o[k])) L[k] = o[k];
  for (const k of ['skin', 'hairC', 'hatC', 'hat2C', 'topC', 'top2C', 'pantsC', 'pants2C', 'shoeC', 'soleC', 'extraC', 'faceC']) if (COLOR.test(o[k])) L[k] = o[k]; if (!L.faceC) L.faceC = L.extraC;
  L.pat = Math.round(num(o.pat, 0, 12, 0)); L.pic = Math.round(num(o.pic, 0, 10, 0)); L.size = Math.round(num(o.size, 0, 2, 1)); L.gloves = o.gloves ? 1 : 0; return L;
}
export function cleanBoard(o) {
  const b = { shape: 'pop', deck: 'sun', deckA: '', deckB: '', gripC: '#25222b', wheelC: '#f6efe4', truckC: '#c9c4d2' }; if (!o || typeof o !== 'object') return b;
  if (SHAPES[o.shape]) b.shape = o.shape; if (DECKS.some((d) => d.id === o.deck)) b.deck = o.deck; for (const k of ['deckA', 'deckB', 'gripC', 'wheelC', 'truckC']) if (COLOR.test(o[k])) b[k] = o[k]; return b;
}

const fresh = () => ({
  name: '', look: { ...FIRST, ...LOOKS[roll(LOOKS.length)] }, board: cleanBoard({ deck: START[roll(START.length)] }), goofy: false, map: 'bay',
  done: {}, gold: {}, race: {}, best: 0, bestAt: '', stats: { tricks: 0, bails: 0, far: 0, time: 0 }, learn: 0, seen: {}, hints: {}, fresh: {}, book: {}, coins: 100, own: {},
  set: { music: 0.5, song: '', again: false, sound: 0.8, sens: 1, invert: false, quality: 'auto', help: true, tips: true, cam: 1, shake: true, hud: true },
});

export class Save {
  constructor() {
    this.d = fresh(); this.first = true; let old = null;
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') { this.first = false; old = o; const f = this.d; this.d = { ...f, ...o, look: { ...f.look, ...o.look }, board: { ...f.board, ...o.board }, stats: { ...f.stats, ...o.stats }, set: { ...f.set, ...o.set } }; } } catch { /* private window: play without saving */ }
    // a broken or changed save can not break the game: everything has to be the right kind of thing
    const F = fresh(); this.d.name = cleanName(this.d.name); for (const k in F.set) if (typeof this.d.set[k] !== typeof F.set[k] || Number.isNaN(this.d.set[k])) this.d.set[k] = F.set[k]; for (const k in F.stats) this.d.stats[k] = num(this.d.stats[k], 0, 1e9, 0); this.d.best = num(this.d.best, 0, 1e9, 0);
    this.d.look = cleanLook(this.d.look); this.d.board = cleanBoard(this.d.board); for (const k of ['done', 'gold', 'race', 'seen', 'hints', 'fresh', 'book', 'own']) if (!this.d[k] || typeof this.d[k] !== 'object') this.d[k] = {}; this.t = 0;
    // learn = the lessons are on. Only for somebody who has never really played before
    if (!old || old.learn === undefined) this.d.learn = this.first || (this.d.stats.tricks < 12 && this.d.stats.time < 240) ? 1 : 0;
    // coins came with version 1.4: older saves get them for what they already did
    if (old && old.coins === undefined) this.d.coins = backPay(this.d); this.d.coins = Math.floor(num(this.d.coins, 0, 999999, 0));
    // things you only tried on go back to the shop
    for (const k of Object.keys(WEAR)) if (good(k, this.d.look[k]) && !this.d.own[k + ':' + this.d.look[k]]) this.d.look[k] = FIRST[k];
    if (this.first) this.put();
  }
  put() { this.dirty = false; try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* no saving here */ } }
  // Small changes are written once every few seconds.
  soon() { this.dirty = true; }
  tick(dt) { if (this.dirty && (this.t += dt) > 4) { this.t = 0; this.put(); } }
  reset() { const { set, name, look, board, goofy, coins, own } = this.d; this.d = { ...fresh(), set, name, look, board, goofy, coins, own }; this.put(); }
}
