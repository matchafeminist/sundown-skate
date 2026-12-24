// Small tips in the corner. Every minute or so, while nothing else is going on, and never during the lessons.
// Most of them show a trick you have not landed yet and how to do it. Do it, and the tip turns green.
import { h, cls } from './dom.js';
import { icon } from './icons.js';
import { V } from '../util.js';
import { BOOK } from '../skate/book.js';

const FIRST = 25, WAIT = [50, 70], SHOW = 9;                 // seconds
const DIR = { l: 'left', r: 'right', u: 'up', d: 'down', ul: 'ul', ur: 'ur', dl: 'dl', dr: 'dr' };

// Tips that are not about one trick. at = only makes sense there and then, and comes at once. only = 0 keyboard, 1 controller, 2 phone
const TIPS = [
  { id: 'ramp', n: 'Riding up a ramp', t: 'Tap {up} near the top to roll onto the deck, or do nothing to fly', at: (g, s) => s.mode === 'ride' && s.u[1] < 0.8 && s.v[1] > 1 },
  { id: 'foot', n: 'On foot', t: '{ollie} jumps and climbs up walls, {board} gets you back on the board', at: (g, s) => s.mode === 'foot' && s.foot.on },
  { id: 'hi', n: 'Say hi', t: 'Press {1} to wave. {2} to {5} are cheer, clap, dance and sit', only: 0, at: (g, s, P) => P.on && [...g.friends.values()].some((f) => f.seen && !f.far && V.dist(f.ghost.p, s.p) < 14) },
  { id: 'back', n: 'Free boosts', t: 'Make a line that gets Insane and you get a boost back' },
  { id: 'spot', n: 'Your own spot', t: '{spot} saves this place, {back} brings you back to it' },
  { id: 'map', n: 'The map', t: '{map} opens it. Jump straight to any park' },
  { id: 'line', n: 'Bigger points', t: 'Do tricks quickly after each other. Different ones count more' },
  { id: 'replay', n: 'Nice one?', t: '{replay} plays it again. You can save a clip of it' },
  { id: 'walk', n: 'Explore', t: '{board} gets you off the board: run, climb and vault' },
  { id: 'keep', n: 'Keep the line going', t: 'Hold {grind} on flat ground: a manual connects two tricks' },
  { id: 'list', n: 'Challenges', t: 'Every park has three. {list} shows them', only: 0 },
  { id: 'wheel', n: 'Golden wheels', t: '14 of them hide on this map, some of them up high' },
  { id: 'song', n: 'Music', t: '{song} plays the next song', only: 0 },
  { id: 'cam', n: 'Camera', t: '{cam} changes how you look at it', only: 0 },
  { id: 'closet', n: 'Closet', t: 'New clothes and boards are waiting in the menu' },
  { id: 'ball', n: 'Basketball', t: 'This map has two courts. The orange dots on the map show where' },
  { id: 'race', n: 'Races', t: 'The pink flags on the map start a downhill race' },
];
// Tricks where the keys alone do not explain it. null = no tip for this one
const SAY = {
  boardslide: 'Jump at a rail and hold {left} + {grind}', lipslide: null, ollie: null, nollie: 'Hold {turnb} while you let go of {ollie}', manual: 'Hold {grind} on flat ground and keep the dot in the middle', nosemanual: 'Hold {up} + {grind} on flat ground', revert: 'Tap {turnb} while you roll', dropin: 'Stand at the edge of a ramp or ledge, hold {grind} and let go', wallride: 'Jump at a wall from the side and hold {grind}', wallie: 'Press {ollie} during a wallride', boneless: 'Tap {grab} while you roll',
  nocomply: 'Tap {down} + {grab} while you roll', hippy: 'Tap {up} + {grab} while you roll', fastplant: 'Tap {ul} + {grab} while you roll',
  s180: 'Turn just before you jump and keep turning: half a turn', s360: 'Turn just before you jump and keep turning: a full turn', s540: 'One and a half turns in the air. A ramp helps', s720: 'Two full turns in one jump, out of a big ramp', s900: 'Two and a half turns, out of the biggest ramp you can find', halfcab: 'Half a turn in the air while you roll backwards', caballerial: 'A full turn in the air while you roll backwards', mctwist: 'Fly out of a ramp, turn one and a half times and hold a Mute grab',
  bigspin: 'Half a turn and {down} + {flip} in the same jump', biggerspin: 'Half a turn and {down} + {flip} twice in the same jump', bigflip: 'Half a turn and {dl} + {flip} in the same jump', bigheel: 'Half a turn and {dr} + {flip} in the same jump', biggerflip: 'Half a turn and {dl} + {flip} twice in the same jump', gazellespin: 'A full turn and {down} + {flip} in the same jump', gazelleflip: 'A full turn and {dl} + {flip} in the same jump',
};
const TIMES = ['', '', ' twice', ' three times'];
// How to do a trick from the book, in one line
export function how(c, r) {
  if (r.id in SAY) return SAY[r.id]; if (!r.k) return r.t || null; const k = [DIR[r.k.d], r.k.b].filter(Boolean).map((q) => `{${q}}`).join(' + '), n = r.k.x || 1;
  if (c === 'flips') return `Jump, then ${n > 1 ? 'press' : 'tap'} ${k}${TIMES[n]}`; if (c === 'grabs') return n > 1 ? `In the air, press ${k} twice and hold` : `Hold ${k} in the air`; if (c === 'grinds') return n > 1 ? `Jump at a rail, press ${k} twice and hold` : `Jump at a rail and hold ${k}`; if (c === 'lips') return `Ride up a ramp and press ${k} at the metal edge`; return null;
}

export class Tips {
  constructor(app, hud) { this.app = app; this.hud = hud; this.name = h('b'); this.pts = h('em'); this.body = h('p'); this.el = h('div', 'hint', h('div', '', icon('bulb'), this.name, this.pts), this.body); this.wait = FIRST; this.now = null; this.t = 0; this.turn = 0; this.look = 0; this.age = 0; }
  // free = nothing else wants your attention right now
  update(dt, free) {
    const d = this.app.save.d, g = this.app.game, s = g.sk, dev = this.hud.dev; if (d.set.tips === false || !free) { this.close(); return; }
    if (this.now) {
      this.t -= dt; const key = this.now.book; if (key && d.book[key] && !this.won) { this.won = true; this.t = Math.min(this.t, 2.2); this.pts.textContent = 'Got it!'; } cls(this.el, 'ok', this.won); if (this.t <= 0) this.close(WAIT[0] + Math.random() * (WAIT[1] - WAIT[0])); else if (dev !== this.dev) this.draw(); return;
    }
    // First things first: not in the first seconds, and not while another message is there
    this.age += dt; if (this.age < 9 || this.hud.busy) { this.wait -= dt; return; }
    // Does a tip fit to what you do right now? Every one of these comes only once
    if ((this.look -= dt) <= 0) { this.look = 0.4; for (const q of TIPS) if (q.at && (q.only === undefined || q.only === dev) && !d.hints['t.' + q.id] && this.wait < WAIT[1] - 6 && q.at(g, s, this.app.party)) { this.open(q); return; } }
    this.wait -= dt; if (this.wait > 0 || s.mode === 'bail' || g.line.list.length || s.live) return; const q = this.pick(dev); if (q) this.open(q); else this.wait = 60;
  }
  // One about a trick, one about something else, and so on. The ones you saw least come first
  pick(dev) {
    const d = this.app.save.d, seen = (id) => d.hints['t.' + id] || 0, general = () => { const L = TIPS.filter((q) => !q.at && (q.only === undefined || q.only === dev) && seen(q.id) < 2); return L.sort((a, b) => seen(a.id) - seen(b.id))[0] || null; };
    const trick = () => { const around = this.around(), L = []; for (const c of BOOK) for (const r of c.rows) { const key = c.id + '.' + r.id; if (d.book[key]) continue; const t = how(c.id, r); if (t) L.push({ id: key, book: key, n: r.n, p: r.p, t, w: r.p * (around.has(c.id) ? 0.5 : 1) + seen(key) * 220 }); } L.sort((a, b) => a.w - b.w); return L[Math.floor(Math.random() * Math.min(4, L.length))] || null; };
    return this.turn++ % 2 ? general() || trick() : trick() || general();
  }
  // What can you skate on around here? Then the tip is about that
  around() { const g = this.app.game, p = g.sk.p, out = new Set(['flips']); for (const r of g.solid.rails) { const a = r.pts[0], b = r.pts[r.pts.length - 1]; if (Math.min(V.dist(a, p), V.dist(b, p)) > 22) continue; if (r.kind === 'coping') { out.add('grabs'); out.add('lips'); } else out.add('grinds'); } return out; }
  open(q) { const H = this.app.save.d.hints; H['t.' + q.id] = (H['t.' + q.id] || 0) + 1; this.app.save.soon(); this.now = q; this.won = false; this.t = SHOW; this.draw(); cls(this.el, 'ok', false); cls(this.el, 'on', true); }
  draw() { const q = this.now; this.dev = this.hud.dev; this.name.textContent = q.n; this.pts.textContent = q.p ? '+' + q.p : ''; this.body.replaceChildren(...this.hud.words(q.t).flat()); }
  close(wait) { if (!this.now) return; this.now = null; cls(this.el, 'on', false); this.wait = wait ?? 20; }
}
