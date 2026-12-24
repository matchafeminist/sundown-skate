// Challenges, races, golden wheels and what you get for them.
// Every challenge is one row, so adding one is adding a row.
import { MAPS, mapInfo } from '../world/index.js';
import { learn } from '../skate/book.js';

// t: what counts. flip | grind | gap | air | stall | manual | line | wall | many | reach | flips
export const GOALS = {
  bay: {
    school: [{ n: 'Land a Kickflip', t: 'flip', id: 'kickflip' }, { n: 'Grind the low bar', t: 'grind', name: ['Low bar', 'Flat bar'], len: 1.5 }, { n: 'Do a flip down the school steps', t: 'gap', id: 'school5', flip: 1 }],
    plaza: [{ n: 'Slide or grind a marble ledge for 4 m', t: 'grind', name: ['Marble ledge'], len: 4 }, { n: 'Grind The Twelve to the bottom', t: 'grind', rail: 'twelve-rail', len: 4 }, { n: 'Do a flip over the fountain', t: 'gap', id: 'fountain', flip: 1 }],
    tree: [{ n: 'Rock to Fakie on a ramp', t: 'stall', id: 'rock' }, { n: 'Jump over the spine', t: 'gap', id: 'spine' }, { n: 'Grab while you jump out of the treehouse', t: 'gap', id: 'treedrop', grab: 1 }],
    diy: [{ n: 'Jump the sofa', t: 'gap', id: 'sofa' }, { n: 'Hold a manual for 8 m', t: 'manual', len: 8 }, { n: 'Do 4 different grinds here', t: 'many', what: 'grind', c: 4 }],
    ship: [{ n: 'Jump from roof to roof', t: 'gap', id: 'roofs' }, { n: 'Ride the crane arm down to the ground', t: 'grind', rail: 'crane', len: 26 }, { n: 'Get 3,000 points in one line', t: 'line', p: 3000 }],
    beach: [{ n: 'Fly 1 m out of a pool', t: 'air', h: 1 }, { n: 'Grind 6 m around the Clover pool', t: 'grind', name: ['Clover pool'], len: 6 }, { n: 'Jump from pool to pool', t: 'gap', id: 'hip' }],
    big: [{ n: 'Clear Little sister', t: 'gap', id: 'minimega' }, { n: 'Clear The Big One', t: 'gap', id: 'mega' }, { n: 'Fly 3 m high with a grab', t: 'air', h: 3, grab: 1 }],
  },
  city: {
    square: [{ n: 'Jump into the pit', t: 'gap', id: 'pit8' }, { n: 'Hold a manual for 5 m', t: 'manual', len: 5 }, { n: 'Land a 360 Flip', t: 'flip', id: 'tre' }],
    mall: [{ n: 'Slide down an escalator', t: 'grind', rail: 'escalator', len: 8 }, { n: 'Jump down from the balcony', t: 'gap', id: 'balcony' }, { n: 'Clear Shop till you drop', t: 'gap', id: 'mall16' }],
    roofs: [{ n: 'Make the first jump', t: 'gap', id: 'roof1' }, { n: 'Clear 3 different roof gaps', t: 'many', what: 'gap', c: 3 }, { n: 'Do a flip on The long way down', t: 'gap', id: 'roof2', flip: 1 }],
    subway: [{ n: 'Grind the platform edge for 8 m', t: 'grind', name: ['Platform edge'], len: 8 }, { n: 'Skate through the pipe to the river', t: 'reach', at: [68, -4.5, 74.6], r: 3.4 }, { n: 'Clear Last train', t: 'gap', id: 'sub26' }],
    garage: [{ n: 'Grind a parking stop', t: 'grind', name: ['Parking stop'], len: 1 }, { n: '3 different flips in one line', t: 'flips', c: 3 }, { n: 'Get 5,000 points in one line', t: 'line', p: 5000 }],
    highway: [{ n: 'Do a wallride', t: 'wall' }, { n: 'Jump over the big box', t: 'gap', id: 'bigbox' }, { n: 'Grind the top of the brick wall for 4 m', t: 'grind', name: ['Wall top', 'Bank to ledge'], len: 4 }],
    stadium: [{ n: 'Do a handplant on the vert ramp', t: 'stall', plant: 1 }, { n: 'Fly 1.5 m above the vert ramp', t: 'air', h: 1.5 }, { n: 'Spin a 540 on a ramp', t: 'air', h: 0.8, spin: 540 }],
    jump: [{ n: 'Fly 1 m out of the Riverside giant', t: 'air', h: 1 }, { n: 'Clear The Bridge Jump', t: 'gap', id: 'river' }, { n: 'Clear it again with a flip or a grab', t: 'gap', id: 'river', style: 1 }],
  },
};
// Special things you can only win. Everything else is free from the start.
export const GIFTS = [
  { id: 'bay.school', k: 'hat', v: 'frog', n: 'Frog hat' }, { id: 'bay.plaza', k: 'deck', v: 'bolt', n: 'Thunder deck' }, { id: 'bay.tree', k: 'deck', v: 'shroom', n: 'Shroom Room deck' }, { id: 'bay.diy', k: 'deck', v: 'croc', n: 'Snappy deck' }, { id: 'bay.ship', k: 'extra', v: 'chain', n: 'Chain' }, { id: 'bay.beach', k: 'hat', v: 'shark', n: 'Shark hat' }, { id: 'bay.big', k: 'extra', v: 'cape', n: 'Cape' },
  { id: 'city.square', k: 'deck', v: 'eyes', n: 'Look Out deck' }, { id: 'city.mall', k: 'deck', v: 'ramen', n: 'Late Noodles deck' }, { id: 'city.roofs', k: 'hat', v: 'cat', n: 'Cat hat' }, { id: 'city.subway', k: 'deck', v: 'robot', n: 'Beep Boop deck' }, { id: 'city.garage', k: 'deck', v: 'pixel', n: 'Extra Life deck' }, { id: 'city.highway', k: 'shape', v: 'fish', n: 'Fish board' }, { id: 'city.stadium', k: 'hat', v: 'tophat', n: 'Top hat' }, { id: 'city.jump', k: 'extra', v: 'wings', n: 'Wings' },
  { id: 'race.sunset', k: 'deck', v: 'koi', n: 'Koi deck' }, { id: 'race.forest', k: 'face', v: 'goggles', n: 'Goggles' }, { id: 'race.harbor', k: 'shape', v: 'cruise', n: 'Cruiser board' }, { id: 'race.river', k: 'deck', v: 'space', n: 'Outer Space deck' }, { id: 'race.garage', k: 'deck', v: 'ghost', n: 'Boo deck' }, { id: 'race.exit', k: 'deck', v: 'city', n: 'Night Shift deck' },
  { id: 'gold.bay.7', k: 'deck', v: 'cat', n: 'Good Cat deck' }, { id: 'gold.bay.14', k: 'hat', v: 'crown', n: 'Crown' }, { id: 'gold.city.7', k: 'deck', v: 'swirl', n: 'Dizzy deck' }, { id: 'gold.city.14', k: 'deck', v: 'gold', n: 'Solid Gold deck' },
];
const LOCK = new Map(GIFTS.map((g) => [g.k + ':' + g.v, g]));
const MEDALS = ['', 'bronze', 'silver', 'gold'];
export const medal = (r, t) => (t <= r.gold ? 3 : t <= r.silver ? 2 : t <= r.bronze ? 1 : 0);
export const clock = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(m ? 1 : 2); };

export class Goals {
  constructor(save, say) { this.save = save; this.say = say; this.run = {}; }
  map(m) { this.m = m; this.run = {}; }
  list(zone, map = this.m.id) { const L = (GOALS[map] || {})[zone] || []; return L.map((g, i) => ({ ...g, key: `${map}.${zone}.${i}`, done: !!this.save.d.done[`${map}.${zone}.${i}`] })); }
  // ---- something happened in a park. e: { t, ... } see game.js
  event(zone, e) {
    if (!zone) return; const L = this.list(zone); if (!L.length) return; const R = this.run[zone] || (this.run[zone] = { grind: new Set(), gap: new Set() });
    if (e.t === 'grind' && e.len > 1) R.grind.add(e.id); if (e.t === 'gap') R.gap.add(e.id);
    for (const g of L) if (!g.done && this.fits(g, e, R)) this.finish(zone, g);
  }
  fits(g, e, R) {
    switch (g.t) {
      case 'flip': return e.t === 'air' && e.flips.includes(g.id);
      case 'grind': return e.t === 'grind' && e.len >= g.len && (!g.rail || e.rail === g.rail) && (!g.name || g.name.includes(e.name));
      case 'gap': return e.t === 'gap' && e.id === g.id && (!g.flip || e.flips > 0) && (!g.grab || e.grabs > 0) && (!g.style || e.flips + e.grabs > 0);
      case 'air': return e.t === 'air' && e.vert && e.h >= g.h && (!g.grab || e.grabs.length > 0) && (!g.spin || e.spin >= g.spin);
      case 'stall': return e.t === 'stall' && (g.plant ? e.plant : e.id === g.id);
      case 'manual': return e.t === 'manual' && e.len >= g.len;
      case 'line': return e.t === 'line' && e.p >= g.p;
      case 'flips': return e.t === 'line' && e.flips >= g.c;
      case 'wall': return e.t === 'wall';
      case 'reach': return e.t === 'at' && Math.hypot(e.p[0] - g.at[0], e.p[1] - g.at[1], e.p[2] - g.at[2]) < g.r;
      case 'many': return e.t === g.what && R[g.what].size >= g.c;
      default: return false;
    }
  }
  progress(zone, g) { const R = this.run[zone]; return g.t === 'many' && !g.done ? `${R ? Math.min(g.c, R[g.what].size) : 0}/${g.c}` : ''; }
  finish(zone, g) { const d = this.save.d; d.done[g.key] = 1; const all = this.list(zone).every((q) => q.done), gift = all ? this.gift(`${this.m.id}.${zone}`) : null; this.save.put(); this.say('goal', { zone, n: g.n, all, gift }); }

  // The trick book: write down what you landed. Gives back the names of new ones
  learn(e) { const B = this.save.d.book; let n = 0; for (const id of learn(e)) { if (!B[id]) n++; B[id] = (B[id] || 0) + 1; } if (n) this.save.soon(); return n; }

  // ---- things you win
  gift(id) { const g = GIFTS.find((q) => q.id === id); if (!g || this.save.d.fresh[id]) return null; this.save.d.fresh[id] = 1; return g; }
  has(id) { return !!this.save.d.fresh[id]; }
  // null = free to use. Otherwise what you have to do for it
  locked(k, v) { const g = LOCK.get(k + ':' + v); return !g || this.has(g.id) ? null : g; }
  wins() { return GIFTS.filter((g) => this.has(g.id)).length; }

  // ---- golden wheels
  gold(i) { const d = this.save.d, m = this.m.id, G = d.gold[m] || (d.gold[m] = {}); if (G[i]) return; G[i] = 1; const n = Object.keys(G).length; let gift = null; for (const k of [7, 14]) if (n >= k) gift = this.gift(`gold.${m}.${k}`) || gift; this.save.put(); this.say('gold', { i, n, all: this.m.gold.length, gift }); }
  found(m = this.m.id) { return this.save.d.gold[m] || {}; }

  // ---- races
  raced(r, t) { const d = this.save.d, k = `${this.m.id}.${r.id}`, old = d.race[k], md = medal(r, t), best = !old || t < old.t; if (best) d.race[k] = { t: Math.round(t * 100) / 100, m: Math.max(md, old ? old.m : 0) }; const gift = md === 3 ? this.gift('race.' + r.id) : null; this.save.put(); return { medal: md, name: MEDALS[md], best, old: old ? old.t : 0, gift }; }
  best(r, m = this.m.id) { return this.save.d.race[`${m}.${r.id}`] || null; }

  // How far you are, for the menu
  count(map) { const G = GOALS[map] || {}; let n = 0, of = 0; for (const z in G) G[z].forEach((_, i) => { of++; if (this.save.d.done[`${map}.${z}.${i}`]) n++; }); return { n, of }; }
}
// What you have to do to win something
export const giftHow = (g) => {
  const [a, b, c] = g.id.split('.'); if (a === 'race') { const m = MAPS.find((q) => q.races[b]); return `Win gold in the race ${m ? m.races[b] : ''}`; }
  if (a === 'gold') return `Find ${c} golden wheels in ${mapInfo(b).name}`; return `Finish all 3 challenges: ${mapInfo(a).parks[b]}`;
};
export { MEDALS };
