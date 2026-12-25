// Coins and the shop. You earn coins by skating and spend them on clothes. They never cost real money.
// What an item costs is written next to it: tops, pants, shoes and extras in js/gfx/clothes.js, hats and glasses in js/gfx/hats.js.
// Its colorways are in js/gfx/versions.js. You buy every colorway on its own.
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
  hoop: 15, hoopWin: 40, hoopDay: 300, // a basketball game, a win, and never more than this on one day
  start: 100,                 // what a new skater has in the pocket
};
const RACK = 6, OFF = 0.3; // things on the rack of the day, and how much cheaper they are

// Designer labels cost more: their prices in clothes.js and hats.js are multiplied by this
export const LABEL = { val: 2.5, nie: 2.5, otter: 2.2, moln: 2, deal: 1.8, costa: 1.6, hommie: 2.4, eight: 2.2, drama: 1.7, hog: 1.5 };
const tag = (p, b) => { const n = p * (LABEL[b] || 1), s = n >= 1000 ? 50 : 10; return Math.round(n / s) * s; };

// Everything you can buy: { k: kind, v: name in the code, n: name, p: price of one colorway, p0: the price before the label, b: brand, c: its colors }
export const GOODS = Object.entries(ITEMS).flatMap(([k, L]) => Object.entries(L).filter(([, o]) => o.p).map(([v, o]) => ({ k, v, n: o.n, p: tag(o.p, o.b), p0: o.p, b: o.b, c: o.c })));
// Finished looks in the shop. One tap tries everything on. i = which version, when it is not the first one
export const BOOK = [
  { n: 'Ballhog: torn poster', b: 'drama', w: { top: 'collage', pants: 'wordleg', shoes: 'winged', hat: 'none', extra: 'wallet', face: 'none' } },
  { n: 'Ballhog: who asked', b: 'eight', w: { top: 'moptop', pants: 'waxed', shoes: 'loose', hat: 'none', extra: 'chains', face: 'none' } },
  { n: 'Ballhog: never passes', b: 'hog', w: { top: 'hogjersey', pants: 'blown', shoes: 'hogs', hat: 'none', extra: 'none', face: 'none' }, i: { shoes: 3 } },
  { n: 'Ballhog: front row 2003', b: 'hommie', w: { top: 'teddy', pants: 'mudslim', shoes: 'harness', hat: 'none', extra: 'skinny', face: 'slim' } },
  { n: 'Quiet and washed', b: 'moln', w: { top: 'molnlong', pants: 'mud', shoes: 'runner', hat: 'none', extra: 'none', face: 'none' } },
  { n: 'Front row', b: 'val', w: { top: 'valhood', pants: 'valsweat', shoes: 'triple', hat: 'valcap', extra: 'crisps', face: 'none' } },
  { n: 'Not really asleep', b: 'val', w: { top: 'valpuff', pants: 'leather', shoes: 'sock', hat: 'none', extra: 'moon', face: 'slim' } },
  { n: 'Just getting the mail', b: 'val', w: { top: 'valup', pants: 'valsweat', shoes: 'fur', hat: 'none', extra: 'none', face: 'none' }, i: { shoes: 2 } },
  { n: 'First in line', b: 'deal', w: { top: 'dealhood', pants: 'camo', shoes: 'gum', hat: 'dealfive', extra: 'none', face: 'none' } },
  { n: 'Photo day', b: 'deal', w: { top: 'dealnana', pants: 'knees', shoes: 'suede', hat: 'dealbean', extra: 'wallet', face: 'none' } },
  { n: 'Head to gator', b: 'otter', w: { top: 'otterhood', pants: 'otterpant', shoes: 'splash', hat: 'none', extra: 'none', face: 'none' } },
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
  // Which colorways of a thing are yours. In a save, 1 = all of them (bought before version 1.9), or else a list of numbers
  mine(k, v) { const o = this.save.d.own[k + ':' + v], n = (((ITEMS[k] || {})[v] || {}).v || [0]).length; return !o ? [] : Array.isArray(o) ? o : Array.from({ length: n }, (_, i) => i); }
  // Is it yours? i = which colorway, or leave it out for any of them
  has(k, v, i = null) { if (!good(k, v)) return true; const o = this.mine(k, v); return i === null ? o.length > 0 : o.includes(i); }
  price(k, v) { const g = good(k, v); return !g ? 0 : this.rack().includes(g) ? Math.round((g.p * (1 - OFF)) / 10) * 10 : g.p; }
  buy(k, v, i = 0) { const p = this.price(k, v), d = this.save.d; if (this.has(k, v, i)) return true; if (d.coins < p) return false; d.coins -= p; d.own[k + ':' + v] = [...this.mine(k, v), i].sort((a, b) => a - b); this.save.put(); return true; }

  // A present: it is yours without paying
  give(k, v, i = 0) { if (!good(k, v) || this.has(k, v, i)) return false; this.save.d.own[k + ':' + v] = [...this.mine(k, v), i].sort((a, b) => a - b); this.save.put(); return true; }

  // ---- earning
  earn(n) { n = Math.round(n); if (!(n > 0)) return 0; const d = this.save.d; d.coins = Math.min(999999, d.coins + n); this.save.soon(); this.on('coins', { n, all: d.coins }); return n; }
  line(total) { return total < PAY.lineMin ? 0 : this.earn(Math.min(PAY.lineMax, total / PAY.line)); }
  // The same things that make the game say something
  hear(k, o) { if (k === 'goal') this.earn(PAY.goal + (o.all ? PAY.park : 0)); else if (k === 'gold') this.earn(PAY.gold); }
  raced(was, now) { this.earn(PAY.race[now] - PAY.race[Math.min(was, now)]); }
}
// Somebody who played before there were coins gets them for everything they already did
export function backPay(d) { let n = PAY.start + Object.keys(d.done).length * PAY.goal + Object.keys(d.book).length * PAY.trick; for (const m in d.gold) n += Object.keys(d.gold[m] || {}).length * PAY.gold; for (const r in d.race) n += PAY.race[(d.race[r] && d.race[r].m) | 0] || 0; return Math.min(4000, n); }
