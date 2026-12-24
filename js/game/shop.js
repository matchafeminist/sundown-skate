// Coins and the shop. You earn coins by skating and spend them on clothes. They never cost real money.
// What an item costs is written next to it: tops, pants, shoes and extras in js/gfx/clothes.js, hats and glasses in js/gfx/hats.js.
// Its colors are in js/gfx/versions.js. You buy a thing once and get all of its versions.
import { ITEMS } from '../gfx/person.js';
import { rng } from '../util.js';

// How many coins you get
export const PAY = {
  line: 60,      // one coin for this many points in a line...
  lineMin: 300,  // ...if the line has at least this many points...
  lineMax: 60,   // ...and never more than this for one line
  goal: 60, park: 150,        // a challenge, and all three of a park
  gold: 40,                   // a golden wheel
  race: [0, 40, 80, 150],     // bronze, silver, gold. A better medal later pays the difference
  trick: 10,                  // a trick you never landed before
  start: 100,                 // what a new skater has in the pocket
};
const RACK = 6, OFF = 0.3; // things on the rack of the day, and how much cheaper they are

// Everything you can buy: { k: kind, v: name in the code, n: name, p: price, b: brand, c: its colors }
export const GOODS = Object.entries(ITEMS).flatMap(([k, L]) => Object.entries(L).filter(([, o]) => o.p).map(([v, o]) => ({ k, v, n: o.n, p: o.p, b: o.b, c: o.c })));
// Finished looks in the shop. One tap tries everything on. i = which version, when it is not the first one
export const BOOK = [
  { n: 'Quiet and washed', b: 'moln', w: { top: 'molnlong', pants: 'mud', shoes: 'runner', hat: 'none', extra: 'none', face: 'none' } },
  { n: 'Front row', b: 'val', w: { top: 'valhood', pants: 'valsweat', shoes: 'triple', hat: 'valcap', extra: 'crisps', face: 'none' } },
  { n: 'Not really asleep', b: 'val', w: { top: 'valpuff', pants: 'leather', shoes: 'sock', hat: 'none', extra: 'moon', face: 'slim' } },
  { n: 'First in line', b: 'deal', w: { top: 'dealhood', pants: 'camo', shoes: 'gum', hat: 'dealfive', extra: 'none', face: 'none' } },
  { n: 'Photo day', b: 'deal', w: { top: 'dealnana', pants: 'knees', shoes: 'suede', hat: 'dealbean', extra: 'wallet', face: 'none' } },
  { n: 'Head to otter', b: 'otter', w: { top: 'otterhood', pants: 'otterpant', shoes: 'splash', hat: 'none', extra: 'none', face: 'none' } },
  { n: 'Nobody special', b: 'nie', w: { top: 'niepaint', pants: 'splat', shoes: 'split', hat: 'none', extra: 'none', face: 'none' } },
  { n: 'Stayed in bed', b: 'nie', w: { top: 'nieduvet', pants: 'linen', shoes: 'split', hat: 'none', extra: 'none', face: 'veil' }, i: { shoes: 1 } },
  { n: 'Last bus home', b: 'nitebus', w: { top: 'niteshell', pants: 'strap', shoes: 'boots', hat: 'bala', extra: 'sling', face: 'none' } },
  { n: 'Always on holiday', b: 'costa', w: { top: 'resort', pants: 'linen', shoes: 'loafer', hat: 'straw', extra: 'pearls', face: 'none' } },
];
const KEY = new Map(GOODS.map((g) => [g.k + ':' + g.v, g]));
export const good = (k, v) => KEY.get(k + ':' + v) || null;
const dayOf = (d = new Date()) => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();

export class Shop {
  constructor(save, on = () => {}) { this.save = save; this.on = on; }
  get coins() { return this.save.d.coins; }
  // The rack of the day: the same six things all day long, a bit cheaper. A new day brings new ones
  rack(day = dayOf()) { if (this.day !== day) { this.day = day; const r = rng(day * 7919 + 13), L = GOODS.slice(), O = [], kinds = {}; while (O.length < RACK && L.length) { const g = L.splice(Math.floor(r() * L.length), 1)[0]; if ((kinds[g.k] || 0) > 1) continue; kinds[g.k] = (kinds[g.k] || 0) + 1; O.push(g); } this.today = O; } return this.today; }
  // Hours until the rack changes
  left() { const n = new Date(), e = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return Math.max(1, Math.ceil((e - n) / 36e5)); }
  has(k, v) { return !good(k, v) || !!this.save.d.own[k + ':' + v]; }
  price(k, v) { const g = good(k, v); return !g ? 0 : this.rack().includes(g) ? Math.round((g.p * (1 - OFF)) / 10) * 10 : g.p; }
  buy(k, v) { const p = this.price(k, v), d = this.save.d; if (this.has(k, v)) return true; if (d.coins < p) return false; d.coins -= p; d.own[k + ':' + v] = 1; this.save.put(); return true; }

  // ---- earning
  earn(n) { n = Math.round(n); if (!(n > 0)) return 0; const d = this.save.d; d.coins = Math.min(999999, d.coins + n); this.save.soon(); this.on('coins', { n, all: d.coins }); return n; }
  line(total) { return total < PAY.lineMin ? 0 : this.earn(Math.min(PAY.lineMax, total / PAY.line)); }
  // The same things that make the game say something
  hear(k, o) { if (k === 'goal') this.earn(PAY.goal + (o.all ? PAY.park : 0)); else if (k === 'gold') this.earn(PAY.gold); }
  raced(was, now) { this.earn(PAY.race[now] - PAY.race[Math.min(was, now)]); }
}
// Somebody who played before there were coins gets them for everything they already did
export function backPay(d) { let n = PAY.start + Object.keys(d.done).length * PAY.goal + Object.keys(d.book).length * PAY.trick; for (const m in d.gold) n += Object.keys(d.gold[m] || {}).length * PAY.gold; for (const r in d.race) n += PAY.race[(d.race[r] && d.race[r].m) | 0] || 0; return Math.min(4000, n); }
