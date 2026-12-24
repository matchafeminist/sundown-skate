// What you see while skating. Almost nothing: small words that come and go.
import { h, add, put, sty, cls, glyph } from './dom.js';
import { icon } from './icons.js';
import { num, clamp, PI } from '../util.js';
import { RANKS } from '../skate/combo.js';
import { clock } from '../game/goals.js';
import { fallLine } from './falls.js';
import { Tips } from './tips.js';
import { Courtside } from './courtside.js';

// How a button is called on a keyboard, a controller and a phone
const NAMES = {
  up: ['W', '↑ stick', 'Stick up'], down: ['S', '↓ stick', 'Stick down'], turn: ['A D', '←→ stick', 'Stick'], left: ['A', '← stick', 'Stick left'], right: ['D', '→ stick', 'Stick right'], run: ['Shift', 'LB', 'Stick far out'], ollie: ['Space', 'A', 'Ollie'], flip: ['J', 'X', 'Flip'], grab: ['K', 'B', 'Grab'], grind: ['L', 'Y', 'Grind'],
  spot: ['T', 'D-pad ↑', 'Set spot'], back: ['R', 'D-pad ↓', 'Go back'], replay: ['Q', 'D-pad ←', 'Replay'], board: ['F', 'Left stick click', 'Walk'], boost: ['E', 'RB', 'Boost'], go: ['G', 'D-pad →', 'Start'], turnb: ['Shift', 'LB', 'Turn'], map: ['M', 'Back', 'Map'], list: ['Tab', 'Start', 'Menu'], song: ['B', 'B', 'B'], cam: ['V', 'Right stick click', 'V'],
  ul: ['W+A', '↖\uFE0E stick', 'Stick ↖\uFE0E'], ur: ['W+D', '↗\uFE0E stick', 'Stick ↗\uFE0E'], dl: ['S+A', '↙\uFE0E stick', 'Stick ↙\uFE0E'], dr: ['S+D', '↘\uFE0E stick', 'Stick ↘\uFE0E'],
};
// Short signs for the floating keys on a phone or a controller
const LEFT = '◀\uFE0E', RIGHT = '▶\uFE0E', SIGN = { up: '▲', down: '▼', left: LEFT, right: RIGHT, run: '▲' };

const bolt = () => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M13.6 2.5 5.5 13.6h5.2L9.6 21.500 18.500 9.900h-5.600Z'); s.append(p); return s; };

const s0 = (g) => !!g.sk.hoop;
export class Hud {
  constructor(app, root) {
    this.app = app; this.show = true; this.t = 0; this.names = new Map(); this.queue = [];
    const btn = (k, g, f, o = {}) => h('button', { class: 'round ' + (o.c || ''), title: o.t || '', 'aria-label': o.t || k, onclick: f }, o.icon ? icon(g) : glyph(g));
    this.el = h('div', 'hud off');
    // top left: menu and where you are
    this.place = h('b'); this.dots = h('span', 'dots'); this.todo = h('div', 'todo'); this.pill = h('button', { class: 'place', title: 'Challenges here (Tab)', onclick: () => this.toggle() }, this.place, this.dots); this.tl = h('div', 'tl', h('div', 'row', btn('menu', 'pause', () => app.pause(), { t: 'Menu (Esc)' }), this.pill), this.todo);
    // top right: round map and friends
    this.mini = h('canvas', { class: 'mini', width: 300, height: 300, title: 'Map (M)', onclick: () => app.menu.open('map') }); this.pals = h('div', 'pals'); this.tr = h('div', 'tr', this.mini, this.pals);
    // top middle
    this.zoneN = h('b'); this.zoneS = h('span'); this.zone = h('div', 'zone', this.zoneN, this.zoneS); this.clockN = h('b'); this.clockS = h('span'); this.clock = h('div', { class: 'clock', hidden: true }, this.clockN, this.clockS); this.count = h('div', 'count'); this.toasts = h('div', 'toasts'); this.tc = h('div', 'tc', this.clock, this.zone, this.toasts);
    // bottom
    this.spd = h('b'); this.speed = h('div', 'speed', this.spd, h('span', '', 'km/h')); this.bolts = [0, 1].map(() => h('i', 'bolt', bolt())); this.boostK = h('kbd'); this.boosts = h('div', { class: 'boosts', title: 'Your boosts' }, this.bolts, this.boostK); this.was = 2; this.now = h('div', 'now'); this.sum = h('div', 'sum'); this.list = h('div', 'list'); this.bar = h('i'); this.line = h('div', 'line', this.rank = h('div', 'rank'), this.give = h('div', 'give', bolt(), 'Boost back!'), this.list, this.now, this.sum, h('div', 'bar', this.bar)); this.pops = h('div', 'pops');
    const N = 'http://www.w3.org/2000/svg', S = (t, a) => { const e = document.createElementNS(N, t); for (const k in a) e.setAttribute(k, a[k]); return e; }; this.bal = S('svg', { viewBox: '-60 -8 120 40', class: 'bal' }); this.bal.append(S('path', { d: 'M-50 26A70 70 0 0 1 50 26', class: 'a' }), S('path', { d: 'M-11 1.300A70 70 0 0 1 11 1.300', class: 'm' }), this.knob = S('circle', { r: 5.5, class: 'k' }));
    this.balA = h('kbd'); this.balD = h('kbd'); this.balw = h('div', 'balw', this.balA, this.bal, this.balD); this.cueK = h('div', 'ks'); this.cueW = h('span'); this.cue = h('div', 'cue', this.cueK, this.cueW); this.tip = h('div', 'tip'); this.near = h('button', { class: 'near', hidden: true, onclick: () => app.ui('go') }); this.bc = h('div', 'bc', this.balw, this.pops, this.line, this.near, this.tip); this.clip = h('button', { class: 'clip', onclick: () => app.openReplay() }, icon('film'), h('span', '', 'Watch that again'), h('kbd', '', 'Q')); this.tags = h('div', 'tags', this.cue); this.heat = h('div', 'heat'); this.hints = new Tips(app, this); this.pay = h('div', 'pay', icon('coin'), this.payN = h('b'), this.payA = h('span')); add(this.el, this.pay, this.heat, this.tags, this.tl, this.tr, this.tc, this.count, this.speed, this.boosts, this.hints.el, this.bc, this.clip); this.over = h('div', 'over'); add(root, this.el, this.over); this.mc = this.mini.getContext('2d'); this.court = new Courtside(app, this); if (app.input.touch) this.touch();
  }
  get dev() { const i = this.app.input; return i.lastPad ? 1 : i.touch ? 2 : 0; }
  // "{flip}" becomes a little key with the right name on it
  words(t) { const d = this.dev; return t.split(/(\{\w+\})/).filter(Boolean).map((p) => { if (p[0] !== '{') return p; const n = this.nameOf(p.slice(1, -1)), q = n.split(/[ +]/); /* on a keyboard: A D = one of them, W+A = both */ return d === 0 && q.length > 1 ? q.flatMap((k, i) => (i && n.includes('+') ? [' + ', h('kbd', '', k)] : [h('kbd', '', k)])) : h('kbd', '', n); }); }
  // What a button is called right now. On a phone two of them change their name while you walk
  nameOf(k) { const d = this.dev; return (d === 2 && this.app.game.sk.hoop && { ollie: this.app.game.sk.hoop.has ? 'Shoot' : 'Jump', flip: this.app.game.sk.hoop.has ? 'Cross' : 'Steal', grab: this.app.game.sk.hoop.has ? 'Fake' : 'Guard', grind: 'Back', boost: 'Pass', board: 'Drop', run: 'Run' }[k]) || (d === 2 && this.walks && { ollie: 'Jump', board: 'Skate' }[k]) || (NAMES[k] ? NAMES[k][d] : k); }

  // Hide everything for a nice picture. It says how to get it back, and the menu always brings it back
  hide(on = this.show) { if (this.show !== on) return; this.show = !on; if (on) { this.queue = []; this.toast('Everything is hidden', { s: 'Press 0 or Esc to bring it back', i: 'cam', col: '#5fb0e0', ms: 2600, c: 'hid' }); } else { this.queue = this.queue.filter((q) => q[1].c !== 'hid'); for (const e of this.toasts.querySelectorAll('.hid')) e.classList.add('out'); } }

  // ---- a new map or a new park
  setMap(m, pic) { this.m = m; this.pic = pic; this.pops.replaceChildren(); this.setZone(null, true); }
  // A race or a party game is on: only show what matters for that
  get play() { return !!(this.app.game.hoops.playing || this.app.game.race || (this.app.party && this.app.party.game)); }
  setZone(z, quiet) {
    const g = this.app.game; put(this.place, z ? z.n : this.m.name); this.z = z; this.fill(); if (quiet) { this.zone.classList.remove('on'); return; } if (!z || this.play) return; put(this.zoneN, z.n); put(this.zoneS, g.newPark ? 'New park! ' + z.sub : z.sub); this.zone.classList.remove('on'); void this.zone.offsetWidth; this.zone.classList.add('on'); if (g.newPark) this.app.sound.play('zone'); if (!this.app.save.d.learn) this.openList(6);
  }
  // The challenges of this park, for a few seconds. Not during the lessons
  openList(t) { const z = this.z; if (!z || !this.app.save.d.set.hud || !this.app.game.goals.list(z.id).some((q) => !q.done)) return; this.openT = t; cls(this.todo, 'on', true); }
  fill() { const g = this.app.game, z = this.z, L = z ? g.goals.list(z.id) : []; this.dots.replaceChildren(...L.map((q) => h('i', q.done ? 'y' : ''))); this.todo.replaceChildren(...L.map((q) => { const p = g.goals.progress(z.id, q); return h('div', q.done ? 'y' : '', h('i'), h('span', '', q.n), p ? h('em', '', p) : null); })); this.empty = !L.length; if (!L.length) cls(this.todo, 'on', false); }
  toggle() { if (this.empty) return this.app.menu.open('goals'); this.openT = this.todo._c && this.todo._c.on ? 0 : 60; cls(this.todo, 'on', this.openT > 0); return undefined; }

  // ---- short messages: a small pill, never a popup
  toast(t, o = {}) { this.queue.push([t, o]); if (this.queue.length > 4) this.queue.shift(); this.next(); }
  next() { if (this.busy || !this.queue.length) return; const [t, o] = this.queue.shift(), e = h('div', 'toast ' + (o.c || ''), o.i ? icon(o.i, o.col || '#ff8fab') : null, h('div', '', h('b', '', t), o.s ? h('span', '', o.s) : null)); this.busy = true; this.toasts.append(e); const ms = o.ms || 2600; setTimeout(() => e.classList.add('out'), ms); setTimeout(() => { e.remove(); this.busy = false; this.next(); }, ms + 260); }
  // The word for your line slams in, and the edges of the screen light up in its color
  ranked(o) {
    const e = this.rank, H = this.heat; e.className = 'rank'; H.className = 'heat'; put(e, o.k === 6 ? 'LEGENDARY!' : o.n + '!'); sty(e, '--c', o.c); sty(H, '--c', o.c); void e.offsetWidth; e.className = 'rank on r' + o.k; H.className = 'heat on h' + o.k; this.hot = o.k; if (o.back) this.boostBack();
  }
  // A great line gives you a boost back: it says so, and a little bolt flies over to the others
  boostBack() {
    const g = this.give; cls(g, 'on', false); void g.offsetWidth; cls(g, 'on', true); clearTimeout(this.giveT); this.giveT = setTimeout(() => cls(g, 'on', false), 1900); this.gift = 1.1; this.app.sound.play('boostback');
    const to = (this.pad ? this.pad.children[6] : this.bolts[clamp(Math.ceil(this.app.game.sk.boosts) - 1, 0, 1)]).getBoundingClientRect(), a = [innerWidth / 2, innerHeight * 0.74], b = [to.left + to.width / 2, to.top + to.height / 2], e = h('i', 'bolt full fly', bolt()); this.el.append(e); setTimeout(() => e.remove(), 900);
    if (e.animate) e.animate([{ transform: `translate(${a[0]}px,${a[1]}px) translate(-50%,-50%) scale(.4)`, opacity: 0 }, { transform: `translate(${a[0]}px,${a[1] - 26}px) translate(-50%,-50%) scale(1.5)`, opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5,0,.75,.5)' }, { transform: `translate(${b[0]}px,${b[1]}px) translate(-50%,-50%) scale(1)`, opacity: 1 }], { duration: 780, fill: 'forwards' });
  }
  // The boosts fill up like a clock. A full one jumps and lights up
  drawBoosts(dt, s, v) {
    const b = s.boosts, full = Math.floor(b + 1e-6), up = full > this.was, gift = this.gift > 0; if (gift) this.gift -= dt; if (up) { const e = this.pad ? this.pad.children[6] : this.bolts[full - 1]; e.classList.remove('got'); void e.offsetWidth; e.classList.add('got'); this.seeB = 3; if (!gift) this.app.sound.play('charge', { n: full }); } this.was = full; if (b < 1.995) this.seeB = 2.5; else if (this.seeB > 0) this.seeB -= dt;
    if (this.pad) { const e = this.pad.children[6]; sty(e, '--b', (Math.round(b * 24) / 48).toFixed(3)); cls(e, 'none', full < 1); return; }
    this.bolts.forEach((e, i) => { const k = clamp(b - i); sty(e, '--k', (Math.round(k * 48) / 48).toFixed(3)); cls(e, 'full', k > 0.999); }); put(this.boostK, NAMES.boost[this.dev]); cls(this.boosts, 'on', s.mode !== 'foot' && (v > 1.5 || this.seeB > 0));
  }
  // New coins: a small number next to the speed for a moment, nothing more
  paid(o) { this.payS = (this.payT > 0 ? this.payS : 0) + o.n; this.payT = 2.6; put(this.payN, '+' + num(this.payS)); put(this.payA, num(o.all)); cls(this.pay, 'on', true); this.pay.classList.remove('hop'); void this.pay.offsetWidth; this.pay.classList.add('hop'); }
  cool() { if (!this.hot) return; this.hot = 0; this.heat.className = 'heat'; }
  // Something funny when you fall. It waits until you hit the ground
  fell(o) { clearTimeout(this.fallT); const t = fallLine({ why: o.why, v: o.v, again: o.again, lost: o.lost ? o.lost.total : 0 }); this.fallT = setTimeout(() => { if (this.said) this.said.remove(); this.said = this.pop(t, 'fall', 2700); }, 420); }
  pop(t, c = '', ms = 1700) { const e = h('div', 'pop ' + c, t); this.pops.append(e); setTimeout(() => e.remove(), ms); while (this.pops.children.length > 3) this.pops.firstChild.remove(); return e; }
  offerClip() { this.clipT = 5; put(this.clip.lastChild, NAMES.replay[this.dev]); cls(this.clip, 'on', true); if (this.film) cls(this.film, 'hot', true); }
  // The small × was pressed
  lessonsOff() { this.app.game.coach.skip(true); this.toast('No more lessons', { s: 'Need them later? You find them in Settings', i: 'book', col: '#8a76d6', ms: 4200 }); this.hints.wait = 14; this.openList(9); }
  // The end of the lessons
  lessonsDone() { this.app.sound.play('unlock'); this.toast('You know the basics now!', { s: 'Want to do the lessons again? You find them in Settings', i: 'book', col: '#58c98b', ms: 6200 }); this.hints.wait = 14; this.openList(9); }
  counting(n) { this.count.replaceChildren(h('b', n ? '' : 'go', n || 'Go!')); if (!n) setTimeout(() => this.count.replaceChildren(), 700); }

  // ---- what the game tells us
  on(k, o) {
    const g = this.app.game;
    if (k === 'coins') this.paid(o);  else if (k === 'zone') this.setZone(o); else if (k === 'trick') { cls(this.now, 'hit', false); void this.now.offsetWidth; cls(this.now, 'hit', true); } else if (k === 'lessons') this.lessonsDone(); else if (k === 'rank') this.ranked(o); else if (k === 'empty') { const e = this.pad ? this.pad.children[6] : this.boosts; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); this.seeB = 2.5; } else if (k === 'bank') { this.cool(); if (o.total >= 60) { if (o.rank > 1) { const R = RANKS[o.rank - 1], e = this.pop([h('em', '', R.n), ' +' + num(o.total)], 'big won r' + o.rank, 2300); sty(e, '--c', R.c); } else this.pop('+' + num(o.total)); } if (o.total >= 900) this.offerClip(); } else if (k === 'record') this.toast('Your best line yet', { s: num(o.total) + ' points', i: 'star', col: '#ffc04d' }); else if (k === 'gap') { this.pop(o.n + ' ' + num(o.p), 'gap'); if (o.first || o.p > 400) this.offerClip(); } else if (k === 'goal') { this.fill(); this.toast(o.n, { s: o.gift ? `Park finished! You got: ${o.gift.n}` : o.all ? 'Park finished!' : 'Challenge done', i: o.gift ? 'star' : 'trophy', col: o.gift ? '#ffc04d' : '#58c98b', ms: o.gift ? 4200 : 2600 }); this.offerClip(); } else if (k === 'gold') this.toast(`Golden wheel ${o.n} of ${o.all}`, { s: o.gift ? 'You got: ' + o.gift.n : '', i: 'wheel', col: '#ffc04d', ms: o.gift ? 4200 : 2400 }); else if (k === 'go') { this.cool(); clearTimeout(this.fallT); } else if (k === 'bail') { this.cool(); this.fell(o); if (o.lost && o.lost.total >= 60) this.pop(num(o.lost.total) + ' lost', 'lost'); if (o.v > 6.5) this.offerClip(); } else if (k === 'count') this.counting(o); else if (k === 'near') { this.nearR = o; this.near.hidden = !o; if (o && o.shop) this.near.replaceChildren(icon('bag', '#ffb84d'), h('div', '', h('b', '', o.n), h('span', '', `You have ${num(g.shop.coins)} coins`)), h('kbd', '', NAMES.go[this.dev])); else if (o) { const b = g.goals.best(o); this.near.replaceChildren(icon('flag', '#ff8fab'), h('div', '', h('b', '', o.n), h('span', '', b ? `Best ${clock(b.t)}` : `Gold in ${clock(o.gold)}`)), h('kbd', '', NAMES.go[this.dev])); } } else if (k === 'spot') this.toast('Spot saved', { i: 'map', col: '#ff8fab', ms: 1300 }); else if (k === 'race') { this.zone.classList.remove('on'); if (!o) this.clock.hidden = true; } else if (k === 'raced') { this.clock.hidden = true; const c = { gold: '#ffc04d', silver: '#b9b6cc', bronze: '#d9925c' }[o.name]; this.toast(`${o.r.n}  ${clock(o.t)}`, { s: (o.name ? o.name[0].toUpperCase() + o.name.slice(1) + '! ' : '') + (o.gift ? `You got: ${o.gift.n}` : o.best && o.old ? 'New best time' : o.medal < 3 ? `${o.medal === 2 ? 'Gold' : o.medal === 1 ? 'Silver' : 'Bronze'} is ${clock([o.r.bronze, o.r.silver, o.r.gold][o.medal])}` : ''), i: 'flag', col: c || '#8a76d6', ms: 5200 }); }
  }

  update(dt) {
    const g = this.app.game, s = g.sk, d = this.app.save.d; this.t += dt; const off = !this.show || this.app.quiet; cls(this.el, 'off', off); if (off !== this.wasOff) { this.wasOff = off; (off ? this.over : this.tc).append(this.toasts); } if (off) return; cls(this.el, 'play', this.play);
    // speed
    const v = Math.hypot(s.v[0], s.v[1], s.v[2]) * 3.6; put(this.spd, Math.round(v)); cls(this.speed, 'on', v > 1.5); this.drawBoosts(dt, s, v);
    // the line you are building
    const L = g.line, live = s.live, n = L.list.length, on = !!(n || live);
    if (on) { const last = n ? L.list[n - 1] : null, sum = L.sum + (live ? Math.round(live.p / 5) * 5 : 0), m = L.seen.size + (live && !L.seen.has(live.n) ? 1 : 0), prev = L.list.slice(Math.max(0, n - (live ? 3 : 4)), live ? n : n - 1).map((q) => q.n); put(this.now, live ? live.n : last.n); put(this.sum, m > 1 ? `${num(sum)} × ${m}` : num(sum)); put(this.list, prev.length ? (n - (live ? 0 : 1) > 3 ? '… + ' : '') + prev.join(' + ') : ''); sty(this.bar, 'transform', `scaleX(${live ? 1 : clamp(L.time).toFixed(3)})`); } cls(this.line, 'on', on); if (!on && this.rank.className !== 'rank' && (this.coolT = (this.coolT || 0) + dt) > 0.3) { this.coolT = 0; this.rank.className = 'rank'; put(this.rank, ''); }
    // balance
    const b = s.grind ? s.grind : s.man ? s.man : s.stall, sh = !!(b && live && Math.abs(b.bal || 0) > 0.04 ); cls(this.balw, 'on', sh && (s.mode !== 'stall' || b.t > 0.3)); if (b && sh) { const d = this.dev; put(this.balA, d ? SIGN.left : 'A'); put(this.balD, d ? SIGN.right : 'D'); cls(this.balA, 'lit', b.bal > 0.16); cls(this.balD, 'lit', b.bal < -0.16); const a = clamp(b.bal, -1, 1) * 0.78; this.knob.setAttribute('cx', (Math.sin(a) * 70).toFixed(1)); this.knob.setAttribute('cy', (70 - Math.cos(a) * 70).toFixed(1)); cls(this.bal, 'bad', Math.abs(b.bal) > 0.62); }
    if (this.payT > 0 && (this.payT -= dt) <= 0) cls(this.pay, 'on', false);
    // little lists that close by themselves
    if (this.openT > 0 && (this.openT -= dt) <= 0) cls(this.todo, 'on', false); if (this.clipT > 0 && (this.clipT -= dt) <= 0) { cls(this.clip, 'on', false); if (this.film) cls(this.film, 'hot', false); } if (this.z && (this.fillT = (this.fillT || 0) + dt) > 1) { this.fillT = 0; if (this.todo._c && this.todo._c.on) this.fill(); }
    const R = g.race; if (R) { this.clock.hidden = false; put(this.clockN, clock(Math.max(0, R.t))); const b2 = g.goals.best(R.r); put(this.clockS, `Gate ${Math.min(R.k + 1, R.r.gates.length)} of ${R.r.gates.length}` + (b2 && !R.shared ? `  ·  best ${clock(b2.t)}` : '')); cls(this.clock, 'race', true); }
    this.walks = s.mode === 'foot'; this.court.update(); this.tips(g, s); this.hints.update(dt, !this.play && !s.hoop && g.hoops.near < 0 && !g.coach.now && !d.learn && !(this.pad && this.todo._c && this.todo._c.on)); this.drawMini(g, s); this.drawNames(g); this.drawCue(g); if (this.pad) { cls(this.pad, 'walk', this.walks); put(this.pad.children[0], this.walks ? 'Jump' : 'Ollie'); put(this.pad.children[5], this.walks ? 'Skate' : 'Walk'); const B = this.court.names(s.hoop), D = ['', 'Flip', 'Grab', 'Grind', 'Turn', '', 'Boost']; cls(this.pad, 'ball', !!B); for (const i of B ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 6]) { const e = this.pad.children[i], n = B ? B[i] : D[i]; put(e, n); cls(e, 'gone', !n); } if (!B) for (const i of [0, 5]) cls(this.pad.children[i], 'gone', false); }
  }
  // The line at the bottom belongs to the lessons. It tells what to do, with two small buttons: skip this one, or stop
  tips(g, s) {
    const C = g.coach, L = !this.play && !s.hoop && !C.off && C.now && C.text && (s.mode !== 'foot' || C.now.id === 'foot' || C.now.id === 'drop' || C.won > 0), text = L ? C.text : '';
    const key = text + this.dev + (this.walks ? 'w' : '') + (L ? C.now.id : ''); if (key !== this.tipKey) { this.tipKey = key; if (text) { const btn = (g2, n, f) => h('button', { class: 'mini2', title: n, 'aria-label': n, onclick: f }, glyph(g2)); this.tip.replaceChildren(h('span', '', this.words(text).flat()), h('em', '', `${C.n}/${C.all}`), btn('next', 'Skip this one', () => C.skip()), btn('close', 'Stop the lessons', () => this.lessonsOff())); } } cls(this.tip, 'on', !!text); cls(this.tip, 'ok', !!L && C.won > 0);
  }
  // The keys that float above the see-through skater, or above the thing in front of you
  drawCue(g) {
    const c = this.play || s0(g) ? null : g.coach.cue, e = this.cue; cls(this.el, 'cues', !!c); if (!c) { cls(e, 'on', false); return; } const d = this.dev, cam = this.app.stage.cam, sig = c.keys.map((k) => k[0]).join() + d + (this.walks ? 'w' : ''); if (sig !== this.cueS) { this.cueS = sig; this.cueK.replaceChildren(...c.keys.map(([k]) => h('kbd', '', d && SIGN[k] && (d === 2 || k !== 'run') ? SIGN[k] : this.nameOf(k)))); } c.keys.forEach(([, on], i) => cls(this.cueK.children[i], 'down', on)); cls(e, 'hot', !!c.hot);
    this.vec = this.vec || cam.position.clone(); const q = c.p, dist = Math.hypot(q[0] - cam.position.x, q[1] - cam.position.y, q[2] - cam.position.z), v = this.vec.set(q[0], q[1], q[2]).project(cam); /* behind you or out of the picture: an arrow at the edge shows the way */ if (v.z > 1) v.x = v.x > 0 ? -2 : 2; if (Math.abs(v.x) > 0.98) v.y = 0.05; put(this.cueW, (v.x < -0.98 ? LEFT + ' ' : '') + (c.word || '') + (v.x > 0.98 ? ' ' + RIGHT : '')); cls(e, 'on', true); const wide = clamp(1 - (c.keys.length * 95 + 20) / innerWidth, 0.45, 0.84); sty(e, 'transform', `translate(${((clamp(v.x, -wide, wide) + 1) * innerWidth * 0.5).toFixed(1)}px,${((1 - clamp(v.y, -0.5, innerWidth < innerHeight ? 0.57 : 0.63)) * innerHeight * 0.5).toFixed(1)}px) translate(-50%,-100%) scale(${(Math.abs(v.x) > 0.98 || !c.keys.length ? 1 : clamp(1.2 - dist / 34, 0.55, 1)).toFixed(2)})`);
  }

  // ---- the round map: you in the middle, looking up
  drawMini(g, s) {
    const c = this.mc, W = this.mini.width, R = W / 2, m = this.m, pic = this.pic; if (!pic) return; const [x0, z0, w, d] = m.size, q = pic.width / w, z = (W / 105) / q, yaw = g.cam.look - PI, X = (x) => (x - x0) * q, Y = (y) => (y - z0) * q; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(R, R, R - 5, 0, 7); c.clip(); c.fillStyle = m.look.night ? '#15132b' : '#c4a9b4'; c.fillRect(0, 0, W, W); c.translate(R, R); c.rotate(yaw); c.scale(z, z); c.translate(-X(s.p[0]), -Y(s.p[2])); c.drawImage(pic, 0, 0); c.restore(); void d;
    const co = Math.cos(yaw), si = Math.sin(yaw), at = (x, y, keep) => { let a = (x - s.p[0]) * q * z, b = (y - s.p[2]) * q * z; [a, b] = [a * co - b * si, a * si + b * co]; const l = Math.hypot(a, b), M = R - 20; if (l > M) { if (!keep) return null; a *= M / l; b *= M / l; } return [R + a, R + b, l > M]; }, dot = (p, col, r, o) => { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = o || 4; c.strokeStyle = '#fff'; c.stroke(); };
    if (g.race) { const G = g.race.r.gates[g.race.k]; if (G) dot(at(G[0], G[2], true), '#ffb84d', 11); } else { if (m.shop) { const p = at(m.shop.x, m.shop.z); if (p) dot(p, '#ffb84d', 8, 3); } for (const r of m.races) { const p = at(r.from.x, r.from.z); if (p) dot(p, '#ff7fa6', 8, 3); } for (const v of g.hoops.V) { const p = at(v.C.o[0] + v.C.d[0] * 4.7, v.C.o[2] + v.C.d[1] * 4.7); if (p) dot(p, '#ff8a3c', 7, 3); } for (const sp of m.build.spawns) { const zn = m.build.zones.find((k) => k.id === sp.id), p = zn && at((zn.x0 + zn.x1) / 2, (zn.z0 + zn.z1) / 2); if (p && zn !== g.zone) dot(p, '#8a76d6', 7, 3); } } if (g.spot) { const p = at(g.spot.x, g.spot.z, true); if (p) dot(p, '#ff9ac0', 6, 3); } const ls = g.coach.sc; if (ls && (ls.L.id === 'grab' || ls.L.id === 'drop')) dot(at(ls.lip[0], ls.lip[2], true), '#2fdcc0', 9); /* the ramp of the lesson */
    /* in a party you always see where your friends are. In the big session only who is near, or the nearest one */ const open = this.app.party.open; let any = false, first = null, fd = 1e9; for (const f of g.friends.values()) { if (!f.seen) continue; const P = f.ghost.p, p = at(P[0], P[2], !open), l = Math.hypot(P[0] - s.p[0], P[2] - s.p[2]); if (p) { dot(p, f.color, 9); any = true; } else if (l < fd) { fd = l; first = f; } } if (first && !any) dot(at(first.ghost.p[0], first.ghost.p[2], true), first.color, 9); const v = s.v, a = Math.hypot(v[0], v[2]) > 0.8 ? Math.atan2(v[0], v[2]) : s.mode === 'foot' ? s.foot.yaw : s.yaw; c.save(); c.translate(R, R); c.rotate(-(a - g.cam.look)); c.beginPath(); c.moveTo(0, -17); c.lineTo(12, 13); c.lineTo(0, 7); c.lineTo(-12, 13); c.closePath(); c.fillStyle = '#ff5f8a'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
  }
  // Names above friends
  drawNames(g) {
    const cam = this.app.stage.cam, W = innerWidth, H = innerHeight; for (const [id, e] of this.names) if (!g.friends.has(id)) { e.remove(); this.names.delete(id); }
    for (const [id, f] of g.friends) { let e = this.names.get(id); if (!e) { e = h('div', 'tag', h('i'), h('span')); this.tags.append(e); this.names.set(id, e); } if (!f.seen) { cls(e, 'on', false); continue; } put(e.children[1], f.name); sty(e.firstChild, 'background', f.color); const q = f.rider.head(), p = cam.position, d = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z); this.vec = this.vec || cam.position.clone(); const v = this.vec.set(q[0], q[1] + 0.42, q[2]).project(cam), ok = v.z < 1 && !f.far && d < (this.app.party.open ? 45 : 70) && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; cls(e, 'on', ok); if (ok) sty(e, 'transform', `translate(${((v.x + 1) * W * 0.5).toFixed(1)}px,${((1 - v.y) * H * 0.5).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.15 - d / 90, 0.6, 1).toFixed(2)})`); if (f.pop) { e.append(h('em', '', f.pop)); const x = e.lastChild; f.pop = ''; setTimeout(() => x.remove(), 1600); } }
  }
  // rows: { n, col, v, on, out, i = a picture, f = what a click does }  title and time on top
  party(o) { if (!o) { if (this.palKey) { this.pals.replaceChildren(); this.palKey = ''; } return; } const key = JSON.stringify(o.rows); if (key !== this.palKey) { this.palKey = key; this.pals.replaceChildren(...o.rows.map((r) => h(r.f ? 'button' : 'div', { class: (r.on ? 'on ' : '') + (r.out ? 'out ' : '') + (r.c || ''), title: r.f ? 'Who is here?' : null, onclick: r.f }, r.i ? icon(r.i) : h('i', { style: 'background:' + r.col }), h('span', '', r.n), r.v !== undefined && r.v !== '' ? h('b', '', r.v) : null))); } if (!this.app.game.race) { this.clock.hidden = !o.title; if (o.title) { put(this.clockN, o.title); put(this.clockS, o.sub || ''); cls(this.clock, 'race', !!o.big); } } }

  // ---- buttons for thumbs
  touch() {
    if (this.pad) return; const B = [['ollie', 'Ollie', 'o'], ['flip', 'Flip', 'f'], ['grab', 'Grab', 'g'], ['grind', 'Grind', 'l'], ['nollie', 'Turn', 's t'], ['board', 'Walk', 's w'], ['boost', 'Boost', 's b']], I = this.app.input, down = new Map(); this.pad = h('div', 'pad'); for (const [k, n, c] of B) { const e = h('div', 'pb ' + c, n); e.k = k; this.pad.append(e); }
    const set = (id, e) => { const o = down.get(id); if (o === e) return; if (o) { o.classList.remove('on'); I.release(o.k); } if (e) { e.classList.add('on'); down.set(id, e); I.lastPad = false; I.press(e.k); if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* fine */ } } else down.delete(id); };
    this.pad.addEventListener('pointerdown', (e) => { const q = e.target.closest('.pb'); if (!q) return; e.preventDefault(); if (q.releasePointerCapture && q.hasPointerCapture && q.hasPointerCapture(e.pointerId)) q.releasePointerCapture(e.pointerId); set(e.pointerId, q); }); addEventListener('pointermove', (e) => { if (!down.has(e.pointerId)) return; const q = document.elementFromPoint(e.clientX, e.clientY), p = q && q.closest && q.closest('.pb'); if (p) set(e.pointerId, p); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (down.has(e.pointerId)) set(e.pointerId, null); });
    this.stick = h('div', 'stick', h('i')); I.onStick = (o) => { cls(this.stick, 'on', !!o); if (o) { sty(this.stick, 'transform', `translate(${o.x}px,${o.y}px)`); sty(this.stick.firstChild, 'transform', `translate(${o.dx}px,${o.dy}px)`); } }; this.tools = h('div', 'tools', h('button', { class: 'round', title: 'Save this spot', onclick: () => this.app.ui('spot') }, icon('flag')), h('button', { class: 'round', title: 'Back to your spot', onclick: () => this.app.ui('back') }, glyph('back')), this.film = h('button', { class: 'round', title: 'Replay', onclick: () => this.app.openReplay() }, icon('film'))); this.tl.insertBefore(this.tools, this.todo); this.tl.append(this.hints.el); add(this.el, this.stick, this.pad); document.body.classList.add('touch');
  }
}
