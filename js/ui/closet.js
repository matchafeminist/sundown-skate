// The closet and the shop: change your clothes and your board and see it right away.
// Things you do not own yet have a lock. You can try on everything from the shop before you buy it.
import { h, add, glyph } from './dom.js';
import { icon } from './icons.js';
import { V, Q, clamp, damp, angDamp, PI, TAU } from '../util.js';
import { LOOKS, COLORS } from '../config.js';
import { WEAR, WEAR_N, ITEMS } from '../gfx/person.js';
import { BRANDS, ABOUT } from '../gfx/clothes.js';
import { VER, coat, dotOf } from '../gfx/versions.js';
import { Thumbs } from '../gfx/thumbs.js';
import { GOODS, BOOK, good } from '../game/shop.js';
import { DECKS, paintDeck, deck } from '../gfx/decks.js';
import { SHAPES } from '../gfx/board.js';
import { giftHow } from '../game/goals.js';
import { Ghost } from '../skate/ghost.js';
import { Pose } from '../skate/pose.js';

const PATS = ['Plain', 'Stripes', 'Plaid', 'Two-tone', 'Tie-dye', 'Checks', 'Dots', 'Fade', 'Camo', 'Color sleeves', 'Chest stripe'], PICS = ['Nothing', 'Sun', 'Smiley', 'Star', 'Heart', 'Bolt', 'Waves', 'Mountains', 'Mushroom', 'Bear', 'Eye'];
const pick = (L) => L[Math.floor(Math.random() * L.length)];
// Which pictures of the body to look at: distance, height of the camera, what it looks at
const SHOTS = { all: [2.5, 1.0, 0.76], head: [1.35, 1.28, 1.2], top: [1.8, 1.05, 0.95], legs: [1.75, 0.6, 0.42], feet: [1.3, 0.5, 0.2], board: [1.75, 0.8, 0.62] };
// What belongs to a piece of clothing. It comes back when you do not buy what you tried on
const FIELDS = { hair: ['hair'], hat: ['hat', 'hatV', 'hatC', 'hat2C'], face: ['face', 'faceV', 'faceC'], top: ['top', 'topV', 'topC', 'top2C', 'pat', 'pic'], pants: ['pants', 'pantsV', 'pantsC', 'pants2C'], shoes: ['shoes', 'shoeV', 'shoeC', 'soleC'], extra: ['extra', 'extraV', 'extraC'] };
const LOOK_AT = { hair: 'head', hat: 'head', face: 'head', top: 'top', pants: 'legs', shoes: 'feet', extra: 'all' }, BACK = { pack: 1, wings: 1, cape: 1, bear: 1, wallet: 1 };
const TABS = [['shop', 'Shop', 'all'], ['fits', 'Outfits', 'all'], ['me', 'Skater', 'head'], ['hats', 'Hats', 'head'], ['top', 'Tops', 'top'], ['low', 'Pants', 'legs'], ['feet', 'Shoes', 'feet'], ['more', 'Extras', 'all'], ['board', 'Board', 'board']];
const num = (n) => n.toLocaleString('en-US'), coins = (n, c = '') => h('span', 'coins ' + c, icon('coin'), num(n));

export class Closet {
  constructor(app, root) { this.app = app; this.root = root; this.on = false; this.tab = 'fits'; this.shot = 'all'; this.g = new Ghost(); this.g.mode = 'foot'; this.g.p = [0, 0, 0]; this.g.foot = { yaw: 0, ph: 0, spd: 0, vis: 0, dip: 0, on: true, climb: null, ladder: null, lp: 0, roll: -1 }; this.pose = new Pose(); this.trial = {}; this.thumbs = new Thumbs(app.stage); }
  open(tab) {
    if (tab) { this.tab = tab; this.shot = TABS.find((t) => t[0] === tab)[2]; } this.trial = {}; this.turn = -0.32; const g = this.app.game, s = g.sk, q = s.safe[s.safe.length - 1], ok = (s.mode === 'ride' || (s.mode === 'foot' && s.foot.on)) && s.u[1] > 0.95, p = ok ? s.p : [q.x, q.y, q.z], w = g.solid.ground(p[0], p[1] + 0.6, p[2], 3); this.on = true; this.p = w ? [w.x, w.y, w.z] : p.slice(); this.spin = 0; this.vs = 0; this.t = 0; this.was = JSON.stringify([this.app.save.d.look, this.app.save.d.board]);
    // stand so that the camera has room and there is a nice view behind
    const sun = g.map.look.sun, sl = Math.hypot(sun[0], sun[2]) || 1; const room = innerWidth <= 760 && innerWidth < innerHeight ? 5.6 : 3.6; /* on a tall screen the camera stands further away */ let best = -1e9; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = Math.sin(a), z = Math.cos(a), f = g.solid.ray(this.p[0], this.p[1] + 1, this.p[2], x, 0, z, 6), b = g.solid.ray(this.p[0], this.p[1] + 1.3, this.p[2], -x, 0, -z, 50), k = Math.min(room, f ? f.t : 6) * 14 + (b ? b.t : 50) * 0.5 + ((x * sun[0] + z * sun[2]) / sl) * 9; if (k > best) { best = k; this.yaw = a; } }
    this.g.foot.vis = this.p[1]; this.g.p = this.p; this.g.foot.yaw = this.yaw; this.cam = null; g.props.setSpot(null); this.app.menuChanged(); this.draw();
  }
  close() { if (!this.on) return; const back = this.unpaid().length; if (back) for (const k of Object.keys(this.trial)) this.undo(k); this.trial = {}; if (back) { this.app.game.wear(); this.app.hud.toast(back > 1 ? 'Those things went back to the shop' : 'It went back to the shop', { s: back > 1 ? 'Buy them if you want to keep them' : 'Buy it if you want to keep it', i: 'bag', col: '#ffb84d', ms: 2200 }); } this.on = false; this.app.game.props.setSpot(this.app.game.spot); if (this.el) this.el.remove(); this.el = null; this.app.save.put(); if (JSON.stringify([this.app.save.d.look, this.app.save.d.board]) !== this.was || back) this.app.party.dress(); this.app.game.cam.reset({ p: this.app.game.sk.p, yaw: this.app.game.cam.yaw }); this.app.menuChanged(); if (this.app.menu.at) this.app.menu.draw(); }

  // Draw yourself in the closet, instead of on the map
  update(dt, i) {
    const me = this.app.game.me, G = this.g, S = SHOTS[this.shot], cam = this.app.game.cam, W = innerWidth, H = innerHeight, low = W <= 760 && W < H; this.t += dt; this.thumbs.step(1); this.vs = damp(this.vs, 0, 3, dt); if (i.lookX) this.vs = clamp(this.vs + i.lookX * 14, -9, 9); this.spin += this.vs * dt; if (Math.abs(this.vs) < 0.05 && i.lookAge > 2.5) this.spin = angDamp(this.spin, this.shot === 'board' ? 0 : this.turn, 1.6, dt); G.goofy = this.app.save.d.goofy; const isB = this.shot === 'board'; G.foot.yaw = this.yaw + (isB ? -0.5 : this.spin); this.pose.update(G, dt); me.show(true);
    const f = [Math.sin(this.yaw), 0, Math.cos(this.yaw)], r = [f[2], 0, -f[0]]; let B = V.mad(this.p, r, -0.62), bq; { const a = this.yaw + (isB ? this.spin : this.spin * 0.6 + 0.25), y = [-Math.sin(a), 0, -Math.cos(a)], z = [0, 1, 0], x = V.cross(y, z); bq = Q.basis(x, y, z); if (isB) B = V.mad(V.mad(this.p, f, 0.45), r, -0.1); B = [B[0], B[1] + 0.52 + Math.sin(this.t * 1.7) * 0.015, B[2]]; } me.person.set(this.pose.J, this.pose.mood); me.board.set(B, bq, this.t * 3);
    const t = isB ? [B[0], B[1] + 0.02, B[2]] : [this.p[0], this.p[1] + S[2], this.p[2]], want = { d: S[0], h: S[1], t }; if (!this.cam) this.cam = { d: want.d * 1.25, h: want.h, t: t.slice() }; this.cam.d = damp(this.cam.d, want.d, 5, dt); this.cam.h = damp(this.cam.h, want.h, 5, dt); this.cam.t = V.lerp(this.cam.t, t, 1 - Math.exp(-6 * dt));
    // move the picture away from the panel
    const fov = 38, k = Math.tan((fov * PI) / 360) * this.cam.d * (low ? 1.55 : 1), a = W / H, sx = low ? 0 : clamp((Math.min(430, W * 0.46) + 30) / W) * k * a, sy = low ? -0.52 * k : 0, T = V.add(this.cam.t, V.add(V.mul(r, sx), [0, sy, 0])), e = V.add(V.mad([T[0], 0, T[2]], f, this.cam.d * (low ? 1.55 : 1)), [0, this.p[1] + this.cam.h + sy, 0]); cam.put(e, T, fov);
  }

  // ---- the panel
  draw() {
    const y = this.el && this.same === this.tab ? this.el.querySelector('.scroll').scrollTop : 0; this.same = this.tab; const old = this.el, S = this.app.game.shop;
    this.el = h('div', { class: 'closet' + (old ? ' still' : '') }, h('button', { class: 'btn backb', onclick: () => this.close() }, glyph('check'), 'Done'), h('div', 'turn', 'Drag to turn'), h('div', 'side', h('div', 'top', h('h2', '', this.tab === 'shop' ? 'Shop' : 'Closet'), coins(S.coins, 'mine'), this.tab === 'shop' ? null : h('button', { class: 'btn small pink', onclick: () => this.dice() }, glyph('dice'), 'Surprise me')), h('div', 'tabs', TABS.map(([id, n, s]) => h('button', { class: (id === this.tab ? 'on ' : '') + (id === 'shop' ? 'shopt' : ''), onclick: () => { this.tab = id; this.shot = s; this.turn = -0.32; this.draw(); } }, n))), h('div', 'scroll', this[this.tab + '_']()), this.unpaid().length ? h('div', 'tries', this.tryRows()) : null)); if (old) { this.el.style.animation = 'none'; old.replaceWith(this.el); } else add(this.root, this.el); if (y) this.el.querySelector('.scroll').scrollTop = y;
  }
  get L() { return this.app.save.d.look; } get B() { return this.app.save.d.board; }
  wear() { this.app.game.wear(); this.app.save.soon(); this.draw(); }

  // ---- trying on and buying
  undo(k) { const t = this.trial[k]; if (!t) return; Object.assign(this.L, t); delete this.trial[k]; }
  // Put on a hat, a top... Things you do not own are only tried on
  put(k, v) {
    const S = this.app.game.shop, L = this.L, g = this.app.game.goals.locked(k, v); if (g) { this.app.hud.toast(g.n, { s: giftHow(g), i: 'lock', col: '#8a76d6', ms: 3200 }); return; } this.shot = LOOK_AT[k]; this.turn = k === 'extra' && BACK[v] ? 2.7 : -0.32;
    if (L[k] === v) { if (this.trial[k]) this.undo(k); this.wear(); return; } const keep = this.trial[k] || Object.fromEntries(FIELDS[k].map((f) => [f, L[f]])); this.undo(k); const i = S.mine(k, v)[0] || 0; if (!S.has(k, v, i)) this.trial[k] = keep; L[k] = v; this.colors(k, v, i); this.last = k; this.vs = this.turn > 0 ? 0 : 7.5; this.app.sound.play('cloth'); this.wear();
  }
  // Put on one of the versions a thing is sold in, with its colors
  colors(k, v, i = 0) { Object.assign(this.L, coat(k, v, i)); if (k === 'top' && good(k, v)) this.L.pat = this.L.pic = 0; }
  // Another colorway of what you have on. One that is not yours is only tried on
  pickV(k, i) { const L = this.L, v = L[k], keep = this.trial[k] || Object.fromEntries(FIELDS[k].map((f) => [f, L[f]])); this.undo(k); if (!this.app.game.shop.has(k, v, i)) this.trial[k] = keep; L[k] = v; this.colors(k, v, i); this.last = k; this.shot = LOOK_AT[k]; this.app.sound.play('cloth', { v: 0.6 }); this.wear(); }
  // All colorways of what you have on, as little photos
  vers(k) { const L = this.L, S = this.app.game.shop, p = S.price(k, L[k]), V = (ITEMS[k][L[k]] || {}).v, at = L[VER[k]] || 0; return V && V.length > 1 ? [h('div', 'h3', WEAR_N[k][L[k]], h('em', '', V[at][0])), h('div', 'grid photos vers', V.map((q, i) => { const has = S.has(k, L[k], i); return h('button', { class: `opt photo ${i === at ? 'on' : ''} ${has ? '' : 'lock'}`, onclick: () => this.pickV(k, i) }, this.thumbs.get(k, L[k], L, null, i), has ? null : h('i', 'lk', icon('lock')), h('b', '', q[0]), has ? null : h('small', 'price', coins(p))); }))] : null; }
  // The same as small dots, for the row where you buy it
  dots(k) { const L = this.L, V = (ITEMS[k][L[k]] || {}).v, at = L[VER[k]] || 0; return V && V.length > 1 ? h('div', 'dots', V.map((q, i) => h('button', { class: (i === at ? 'on ' : '') + (this.app.game.shop.has(k, L[k], i) ? 'own' : ''), title: q[0], 'aria-label': q[0], style: 'background:' + dotOf(q), onclick: () => this.pickV(k, i) }))) : null; }
  // Try on a whole look. Tap it again to put everything back
  dress(o) {
    const S = this.app.game.shop, L = this.L, on = this.wears(o); for (const k of Object.keys(this.trial)) this.undo(k); if (!on) for (const k in o.w) { const v = o.w[k], i = (o.i || {})[k] || 0; if (L[k] === v && (L[VER[k]] || 0) === i && S.has(k, v, i)) continue; const keep = Object.fromEntries(FIELDS[k].map((f) => [f, L[f]])); if (!S.has(k, v, i)) this.trial[k] = keep; L[k] = v; this.colors(k, v, i); }
    this.last = ''; this.shot = 'all'; this.turn = -0.32; this.vs = 9; this.app.sound.play('cloth'); this.wear();
  }
  wears(o) { return Object.keys(o.w).every((k) => this.L[k] === o.w[k] && (!good(k, o.w[k]) || (this.L[VER[k]] || 0) === ((o.i || {})[k] || 0))); }
  // What you try on and do not own yet
  unpaid() { return Object.keys(this.trial).filter((k) => !this.app.game.shop.has(k, this.L[k], this.at(k))); }
  at(k) { return this.L[VER[k]] || 0; } // the colorway you have on
  buyAll() { const S = this.app.game.shop, T = this.unpaid(), sum = T.reduce((n, k) => n + S.price(k, this.L[k]), 0); if (S.coins < sum) { this.app.sound.play('off', { v: 0.6 }); return; } for (const k of T) S.buy(k, this.L[k], this.at(k)); this.trial = {}; this.vs = 11; this.app.sound.play('unlock'); this.app.save.put(); this.draw(); }
  book() { const S = this.app.game.shop; return h('div', 'grid book', BOOK.map((o) => { const T = Object.entries(o.w).filter(([k, v]) => !S.has(k, v, (o.i || {})[k] || 0)), p = T.reduce((n, [k, v]) => n + S.price(k, v), 0); return h('button', { class: 'opt photo look ' + (this.wears(o) ? 'on' : ''), onclick: () => this.dress(o) }, this.thumbs.get('look', o.n, this.L, o.w, o.i), h('b', '', o.n), h('span', '', BRANDS[o.b]), T.length ? h('small', 'price', coins(p)) : h('small', 'yours', 'Yours')); })); }
  buy(k) { const v = this.L[k], S = this.app.game.shop; if (!S.buy(k, v, this.at(k))) { this.app.sound.play('off', { v: 0.6 }); return; } delete this.trial[k]; this.app.sound.play('unlock'); this.app.save.put(); this.draw(); }
  tryRows() {
    const T = this.unpaid(), S = this.app.game.shop, sum = T.reduce((n, k) => n + S.price(k, this.L[k]), 0), miss = sum - S.coins; return [T.length > 1 ? h('div', 'try all', h('div', '', h('b', '', `Everything, ${T.length} things`), h('span', '', miss > 0 ? `You need ${num(miss)} more coins` : 'The whole look at once')), h('button', { class: 'btn small ' + (miss > 0 ? 'poor' : 'green'), onclick: () => this.buyAll() }, 'Buy all', coins(sum)), h('button', { class: 'round', title: 'Put it all back', 'aria-label': 'Put it all back', onclick: () => { for (const k of Object.keys(this.trial)) this.undo(k); this.wear(); } }, glyph('close'))) : null, T.map((k) => this.tryRow(k))];
  }
  tryRow(k) { const v = this.L[k], S = this.app.game.shop, g = good(k, v), p = S.price(k, v), miss = p - S.coins, V = ITEMS[k][v].v, dots = k === this.last && this.tab === 'shop' ? this.dots(k) : null; return [h('div', 'try', h('div', '', h('b', '', g.n), h('span', '', miss > 0 ? `You need ${num(miss)} more coins` : V && V.length > 1 ? `Colorway: ${V[this.at(k)][0]}` : BRANDS[g.b])), h('button', { class: 'btn small ' + (miss > 0 ? 'poor' : 'green'), onclick: () => this.buy(k) }, 'Buy', coins(p)), h('button', { class: 'round', title: 'Put it back', 'aria-label': 'Put it back', onclick: () => { this.undo(k); this.wear(); } }, glyph('close'))), dots]; }
  // One thing with its photo. What is locked says what it costs, or how to win it
  card(k, v, shop) {
    const S = this.app.game.shop, g = this.app.game.goals.locked(k, v), has = S.has(k, v), p = S.price(k, v), full = (good(k, v) || {}).p, on = this.L[k] === v, many = ((ITEMS[k] || {})[v] || {}).v, mine = good(k, v) ? S.mine(k, v) : []; return h('button', { class: `opt photo ${on ? 'on' : ''} ${g || !has ? 'lock' : ''}`, title: g ? giftHow(g) : '', onclick: () => this.put(k, v) }, this.thumbs.get(k, v, this.L, null, on ? this.L[VER[k]] || 0 : mine[0] || 0), g || !has ? h('i', 'lk', icon('lock')) : null, h('b', '', WEAR_N[k][v] || v), shop && many && many.length > 1 ? h('span', 'many', mine.length && mine.length < many.length ? `${mine.length} of ${many.length} colorways` : `${many.length} colorways`) : null, g ? h('small', '', 'You can win it') : !has ? h('small', 'price', coins(p), p < full ? h('s', '', num(full)) : null) : shop ? h('small', 'yours', 'Yours') : null);
  }
  part(t, k) { const S = this.app.game.shop, G = this.app.game.goals, mine = (v) => S.has(k, v) && !G.locked(k, v), a = WEAR[k].filter(mine), b = WEAR[k].filter((v) => !mine(v)); return [h('div', 'h3', t), h('div', 'grid photos', a.map((v) => this.card(k, v))), b.length ? [h('div', 'h3', icon('lock'), 'Not yours yet'), h('div', 'grid photos', b.map((v) => this.card(k, v)))] : null]; }
  shop_() {
    const S = this.app.game.shop, R = S.rack(), n = S.left(); return h('div', '', h('p', 'note', 'Tap something to try it on. Every colorway is sold on its own. You get coins for good lines, challenges, races, golden wheels and new tricks.'), h('div', 'h3', 'Cheaper today', h('em', '', n > 1 ? `new things in ${n} hours` : 'new things soon')), h('div', 'grid photos', R.map((g) => this.card(g.k, g.v, true))), h('div', 'h3', 'Looks', h('em', '', 'tap to try on everything')), this.book(),
      Object.keys(BRANDS).map((b) => [h('div', 'brand b-' + b, h('b', '', BRANDS[b]), h('span', '', ABOUT[b])), h('div', 'grid photos', GOODS.filter((g) => g.b === b).sort((x, y) => x.p - y.p).map((g) => this.card(g.k, g.v, true)))]));
  }

  // One row of choices without photos. Locked ones tell you how to win them
  opts(k, list, at, set, name, pic) { const G = this.app.game.goals; return h('div', 'grid', list.map((v) => { const g = G.locked(k, v); return h('button', { class: `opt ${at === v ? 'on' : ''} ${g ? 'lock' : ''} ${pic ? 'deck' : ''}`, title: g ? giftHow(g) : '', onclick: () => { if (g) return this.app.hud.toast(g.n, { s: giftHow(g), i: 'lock', col: '#8a76d6', ms: 3200 }); set(v); this.wear(); return undefined; } }, pic ? pic(v, g) : null, g ? icon('lock') : null, name(v)); })); }
  sw(t, list, at, set) { const own = at && !list.includes(at); return [h('div', 'h3', t), h('div', 'sw', list.map((c) => h('button', { class: c === at ? 'on' : '', style: 'background:' + c, 'aria-label': c, onclick: () => { set(c); this.wear(); } })), h('label', { class: own ? 'on' : '', title: 'Any color' }, h('input', { type: 'color', value: at || '#ffffff', oninput: (e) => { set(e.target.value); this.app.game.wear(); this.app.save.soon(); } })))]; }
  // Any color you like, but only for the clothes everybody has. Things from the shop come in their own colorways
  free(k) { return !good(k, this.L[k]); }
  color(t, k, L = COLORS.cloth) { return this.sw(t, L, this.L[k], (c) => { this.L[k] = c; }); }
  fits_() { return h('div', '', h('p', 'note', 'Tap one to put it on. Change every piece in the other tabs.'), h('div', 'grid', LOOKS.map((o) => h('button', { class: 'opt fit', onclick: () => { for (const k of Object.keys(this.trial)) this.undo(k); const { n, ...x } = { ...LOOKS[0], ...o }; void n; x.faceC = x.faceC || x.extraC; x.skin = this.L.skin; x.hair = this.L.hair === 'none' ? x.hair : x.hair; Object.assign(this.L, x); this.wear(); } }, h('i', '', [o.hat !== 'none' ? o.hatC : o.hairC, o.topC, o.pantsC, o.shoeC].map((c) => h('u', { style: 'background:' + c }))), o.n)))); }
  me_() { const L = this.L; return h('div', '', this.color('Skin', 'skin', COLORS.skin), this.part('Hair', 'hair'), L.hair !== 'none' ? this.color('Hair color', 'hairC', COLORS.hair) : null, h('div', 'h3', 'Body'), this.opts('size', [0, 1, 2], L.size, (v) => { L.size = v; }, (v) => ['Slim', 'Normal', 'Wide'][v])); }
  hats_() { const L = this.L; return h('div', '', this.vers('hat'), this.vers('face'), L.hat !== 'none' && this.free('hat') ? [this.color('Hat color', 'hatC'), this.color('Second hat color', 'hat2C')] : null, L.face !== 'none' && this.free('face') ? this.color('Color of the glasses', 'faceC') : null, this.part('Hats', 'hat'), this.part('Face', 'face')); }
  // Tops from the shop come with their own picture, so there is nothing to choose
  top_() { const L = this.L, own = !!(ITEMS.top[L.top] || {}).art, pat = (ITEMS.top[L.top] || {}).pat; return h('div', '', this.vers('top'), this.free('top') ? [this.color('Color', 'topC'), this.color('Second color', 'top2C')] : null, this.part('Tops', 'top'), pat ? null : [h('div', 'h3', 'Pattern'), this.opts('pat', PATS.map((_, i) => i), L.pat, (v) => { L.pat = v; }, (v) => PATS[v])], own ? null : [h('div', 'h3', 'Picture'), this.opts('pic', PICS.map((_, i) => i), L.pic, (v) => { L.pic = v; }, (v) => PICS[v])]); }
  low_() { return h('div', '', this.vers('pants'), this.free('pants') ? [this.color('Color', 'pantsC'), this.color('Second color', 'pants2C')] : null, this.part('Pants', 'pants')); }
  feet_() { return h('div', '', this.vers('shoes'), this.free('shoes') ? [this.color('Shoe color', 'shoeC'), this.color('Sole color', 'soleC')] : null, this.part('Shoes', 'shoes')); }
  more_() { const L = this.L; return h('div', '', this.vers('extra'), L.extra !== 'none' && this.free('extra') ? this.color('Color', 'extraC') : null, this.part('Extras', 'extra'), h('div', 'h3', 'Gloves'), this.opts('gloves', [0, 1], L.gloves ? 1 : 0, (v) => { L.gloves = v; }, (v) => ['No', 'Yes'][v])); }
  board_() { const B = this.B, D = deck(B.deck), art = (v) => { const c = h('canvas', { width: 64, height: 240 }); paintDeck(c, v, v === B.deck ? B.deckA : '', v === B.deck ? B.deckB : ''); return c; }; return h('div', '', h('div', 'h3', 'Deck'), this.opts('deck', DECKS.map((d) => d.id), B.deck, (v) => { B.deck = v; B.deckA = B.deckB = ''; }, (v) => deck(v).n, art), this.sw('First deck color', COLORS.cloth, B.deckA || D.a, (c) => { B.deckA = c; }), this.sw('Second deck color', COLORS.cloth, B.deckB || D.b, (c) => { B.deckB = c; }), h('div', 'h3', 'Shape'), this.opts('shape', Object.keys(SHAPES), B.shape, (v) => { B.shape = v; }, (v) => SHAPES[v].n), this.sw('Grip tape', ['#25222b', ...COLORS.cloth], B.gripC, (c) => { B.gripC = c; }), this.sw('Wheels', COLORS.cloth, B.wheelC, (c) => { B.wheelC = c; }), this.sw('Trucks', ['#c9c4d2', ...COLORS.cloth], B.truckC, (c) => { B.truckC = c; })); }
  dice() {
    for (const k of Object.keys(this.trial)) this.undo(k); const G = this.app.game.goals, S = this.app.game.shop, free = (k, L) => L.filter((v) => !G.locked(k, v) && S.has(k, v)), c = () => pick(COLORS.cloth), L = this.L, B = this.B, half = () => Math.random() < 0.5; if (this.tab === 'board') { B.deck = pick(free('deck', DECKS.map((d) => d.id))); B.deckA = B.deckB = ''; B.shape = pick(free('shape', Object.keys(SHAPES))); B.wheelC = c(); B.truckC = Math.random() < 0.6 ? '#c9c4d2' : c(); B.gripC = Math.random() < 0.75 ? '#25222b' : c(); } else {
      // the colors come from two finished outfits, so they always go together. The clothes can be anything you own
      const o = pick(LOOKS), q = pick(LOOKS), b = LOOKS[0]; for (const k of ['top', 'topC', 'top2C', 'pat', 'pic', 'extra', 'extraC']) L[k] = o[k] ?? b[k]; for (const k of ['pants', 'pantsC', 'pants2C', 'shoes', 'shoeC', 'soleC']) L[k] = q[k] ?? b[k]; for (const k of ['top', 'pants', 'shoes']) if (half()) L[k] = pick(free(k, WEAR[k])); if (Math.random() < 0.2) L.extra = pick(free('extra', WEAR.extra));
      L.hair = pick(free('hair', WEAR.hair)); L.hairC = pick(COLORS.hair); L.hat = half() ? 'none' : pick(free('hat', WEAR.hat)); L.hatC = c(); L.hat2C = c(); L.face = Math.random() < 0.65 ? 'none' : pick(free('face', WEAR.face)); L.faceC = half() ? '#2a2330' : c(); if (half()) L.topC = c(); const T = ITEMS.top[L.top] || {}; if (T.art || T.pat) L.pat = L.pic = 0; else { if (Math.random() < 0.35) L.pat = Math.floor(Math.random() * PATS.length); if (Math.random() < 0.35) L.pic = Math.floor(Math.random() * PICS.length); }
      // things from the shop come in one of the colorways you own
      for (const k in VER) { const V = (ITEMS[k][L[k]] || {}).v; if (V) this.colors(k, L[k], good(k, L[k]) ? pick(S.mine(k, L[k])) || 0 : Math.floor(Math.random() * V.length)); else L[VER[k]] = 0; } }
    this.app.sound.play('cloth'); this.wear();
  }
}
