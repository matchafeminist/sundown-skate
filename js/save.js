// Remembers things on this computer: your look, board, finished challenges, records and settings.
import { WEAR } from './gfx/person.js';
import { VER, VERSIONS, OLD, coat } from './gfx/versions.js';
import { good, backPay } from './game/shop.js';
import { FACE0, cleanFace } from './gfx/face.js';
import { DECKS } from './gfx/decks.js';
import { SHAPES } from './gfx/board.js';
import { cleanName } from './names.js';
import { LOOKS } from './config.js';

const KEY = 'sundown-skate-1', roll = (n) => Math.floor(Math.random() * n);
const COLOR = /^#[0-9a-f]{6}$/i, num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const FIRST = LOOKS[0], START = ['sun', 'waves', 'check', 'flame', 'drip', 'peaks', 'daisy', 'palm', 'lines', 'cherry']; // decks for a new skater

// Looks also come from friends, so only known words and real colors get through.
export function cleanLook(o) {
  const L = { ...FIRST, ...FACE0 }; delete L.n; if (!o || typeof o !== 'object') return L; Object.assign(L, cleanFace(o));
  // things that became a version of something else
  for (const k in OLD) { const m = OLD[k][o[k]]; if (m) o = { ...o, [k]: m[0], ...coat(k, m[0], m[1]) }; }
  for (const k of Object.keys(WEAR)) if (WEAR[k].includes(o[k])) L[k] = o[k];
  for (const k of ['skin', 'hairC', 'hatC', 'hat2C', 'topC', 'top2C', 'pantsC', 'pants2C', 'shoeC', 'soleC', 'extraC', 'faceC']) if (COLOR.test(o[k])) L[k] = o[k]; if (!L.faceC) L.faceC = L.extraC;
  for (const k in VER) L[VER[k]] = Math.round(num(o[VER[k]], 0, Math.max(0, ((VERSIONS[k] || {})[L[k]] || []).length - 1), 0));
  L.pat = Math.round(num(o.pat, 0, 12, 0)); L.pic = Math.round(num(o.pic, 0, 10, 0)); L.size = Math.round(num(o.size, 0, 2, 1)); L.gloves = o.gloves ? 1 : 0; return L;
}
export function cleanBoard(o) {
  const b = { shape: 'pop', deck: 'sun', deckA: '', deckB: '', gripC: '#25222b', wheelC: '#f6efe4', truckC: '#c9c4d2' }; if (!o || typeof o !== 'object') return b;
  if (SHAPES[o.shape]) b.shape = o.shape; if (DECKS.some((d) => d.id === o.deck)) b.deck = o.deck; for (const k of ['deckA', 'deckB', 'gripC', 'wheelC', 'truckC']) if (COLOR.test(o[k])) b[k] = o[k]; return b;
}

const fresh = () => ({
  name: '', look: { ...FIRST, ...LOOKS[roll(LOOKS.length)] }, board: cleanBoard({ deck: START[roll(START.length)] }), goofy: false, map: 'bay',
  done: {}, gold: {}, race: {}, best: 0, bestAt: '', stats: { tricks: 0, bails: 0, far: 0, time: 0 }, learn: 0, seen: {}, hints: {}, fresh: {}, book: {}, coins: 100, own: {}, used: {}, hoop: { day: '', n: 0, games: 0, wins: 0 }, // used = codes that are gone
  set: { music: 0.5, song: '', again: false, sound: 0.8, sens: 1, invert: false, quality: 'auto', help: true, tips: true, cam: 1, shake: true, hud: true },
});

export class Save {
  constructor() {
    this.d = fresh(); this.first = true; let old = null;
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') { this.first = false; old = o; const f = this.d; this.d = { ...f, ...o, look: { ...f.look, ...o.look }, board: { ...f.board, ...o.board }, stats: { ...f.stats, ...o.stats }, set: { ...f.set, ...o.set } }; } } catch { /* private window: play without saving */ }
    // a broken or changed save can not break the game: everything has to be the right kind of thing
    const F = fresh(); this.d.name = cleanName(this.d.name); for (const k in F.set) if (typeof this.d.set[k] !== typeof F.set[k] || Number.isNaN(this.d.set[k])) this.d.set[k] = F.set[k]; for (const k in F.stats) this.d.stats[k] = num(this.d.stats[k], 0, 1e9, 0); this.d.best = num(this.d.best, 0, 1e9, 0); const hp = this.d.hoop && typeof this.d.hoop === 'object' ? this.d.hoop : {}; this.d.hoop = { day: typeof hp.day === 'string' ? hp.day.slice(0, 10) : '', n: num(hp.n, 0, 1e6, 0), games: num(hp.games, 0, 1e9, 0), wins: num(hp.wins, 0, 1e9, 0) };
    this.d.look = cleanLook(this.d.look); this.d.board = cleanBoard(this.d.board); for (const k of ['done', 'gold', 'race', 'seen', 'hints', 'fresh', 'book', 'own', 'used']) if (!this.d[k] || typeof this.d[k] !== 'object') this.d[k] = {}; this.t = 0;
    // learn = the lessons are on. Only for somebody who has never really played before
    if (!old || old.learn === undefined) this.d.learn = this.first || (this.d.stats.tricks < 12 && this.d.stats.time < 240) ? 1 : 0;
    // coins came with version 1.4: older saves get them for what they already did
    if (old && old.coins === undefined) this.d.coins = backPay(this.d); this.d.coins = Math.floor(num(this.d.coins, 0, 999999, 0));
    // version 1.6 put a few doubles together. You keep what you bought, and if you had both you get one of them paid back
    for (const k in OLD) for (const id in OLD[k]) { const a = k + ':' + id, b = k + ':' + OLD[k][id][0]; if (!this.d.own[a]) continue; delete this.d.own[a]; if (this.d.own[b]) this.d.coins = Math.min(999999, this.d.coins + good(k, OLD[k][id][0]).p0); this.d.own[b] = 1; }
    // since version 1.9 every colorway is bought on its own: a list of numbers. What was bought before stays complete (1)
    for (const k in this.d.own) { const o = this.d.own[k], [a, b] = k.split(':'), n = ((VERSIONS[a] || {})[b] || [0]).length; if (!Array.isArray(o)) { if (o) this.d.own[k] = 1; else delete this.d.own[k]; continue; } const L = [...new Set(o)].filter((i) => Number.isInteger(i) && i >= 0 && i < n).sort((x, y) => x - y); if (L.length) this.d.own[k] = L; else delete this.d.own[k]; }
    // things you only tried on go back to the shop
    for (const k of Object.keys(WEAR)) if (good(k, this.d.look[k]) && !this.d.own[k + ':' + this.d.look[k]]) { this.d.look[k] = FIRST[k]; if (VER[k]) this.d.look[VER[k]] = 0; }
    for (const k in VER) { const v = this.d.look[k], o = this.d.own[k + ':' + v]; if (good(k, v) && Array.isArray(o) && !o.includes(this.d.look[VER[k]])) Object.assign(this.d.look, coat(k, v, o[0])); }
    if (this.first) this.put();
  }
  put() { this.dirty = false; try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* no saving here */ } }
  // Small changes are written once every few seconds.
  soon() { this.dirty = true; }
  tick(dt) { if (this.dirty && (this.t += dt) > 4) { this.t = 0; this.put(); } }
  reset() { const { set, name, look, board, goofy, coins, own, used, hoop } = this.d; this.d = { ...fresh(), set, name, look, board, goofy, coins, own, used, hoop }; this.put(); }
}
