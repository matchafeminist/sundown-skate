// Basketball on the screen: the score, the shot bar next to you, the line at the court, and a short list of keys.
// It stays small, and it is only there when you are at a court or in line.
import { h, put, sty, cls } from './dom.js';
import { icon } from './icons.js';
import { RULE } from '../hoops/court.js';

const LETTER = (C) => h('i', { class: 'ab', style: `--c:${C.c}` }, C.n);
export class Courtside {
  constructor(app, hud) {
    this.app = app; this.hud = hud; const go = (m) => () => { if (this.H.near >= 0) this.H.join(this.H.near, m); };
    this.sc = h('div', 'hs'); this.bar = h('div', 'shot', this.zone = h('i', 'z'), this.fill = h('i', 'f')); this.word = h('div', 'shotw'); this.pills = [h('button', { onclick: go(1) }, '1v1'), h('button', { onclick: go(2) }, '2v2'), h('button', { onclick: go(0) }, 'No line')];
    this.line = h('div', 'hline', this.lineA = h('span', 'abw'), h('div', '', this.lineT = h('b'), this.lineS = h('span')), h('div', 'seg', this.pills), this.lineK = h('kbd')); this.wait = h('div', 'hwait', this.waitA = h('span', 'abw'), this.waitT = h('b')); this.keys = h('div', 'hkeys'); this.key = '';
    hud.tc.prepend(this.sc); hud.tc.append(this.wait); hud.bc.insertBefore(this.keys, hud.tip); hud.bc.insertBefore(this.line, hud.tip); hud.tags.append(this.bar, this.word); this.H.on = (k, o) => this.hear(k, o);
  }
  get H() { return this.app.game.hoops; }
  say(t, good, ms = 1500, c = '') { if (this.last) this.last.remove(); return (this.last = this.hud.pop(t, 'hoop ' + (good ? 'good ' : 'badp ') + c, ms)); }
  hear(k, o) {
    const T = (t, x) => this.hud.toast(t, x); if (k === 'called') { this.app.menu.close(); if (this.app.closet.on) this.app.closet.close(); if (this.app.replay.on) this.app.closeReplay(); this.app.menuChanged(); T(`Your game on Court ${o.C.n}`, { s: `First to ${RULE.to}. Baskets count 1, from outside the line 2`, i: 'ball', col: o.C.c, ms: 3400 }); }
    else if (k === 'ankles') this.say(o.mine ? ['You slipped! ', h('em', '', 'Watch the ball, not the feet')] : o.by === this.H.me ? 'Ankles broken!' : `${o.name} slipped!`, !o.mine && o.us, 1700, 'bigp'); else if (k === 'say') this.say(o.s ? [o.t, h('em', '', ' ' + o.s)] : o.t, o.good, o.soft ? 1100 : 1500); else if (k === 'need line') this.say('Take it behind the line first', false, 1300); else if (k === 'nobody') this.say('Nobody to pass to', false, 900); else if (k === 'busy') T('Finish this game first', { i: 'people', col: '#8a76d6' });
    else if (k === 'goal') { const w = o.perfect && o.mine ? (this.row > 1 ? `Perfect ×${this.row}` : 'Perfect swish!').replace(' swish', o.swish ? ' swish' : '') : o.dunk ? 'Slam dunk!' : o.swish ? 'Swish!' : o.mine || o.game ? 'It’s in!' : ''; if (o.game) this.say([o.mine ? '' : o.name + ' scores ', h('em', '', o.mine && w !== 'It’s in!' ? w + ' ' : ''), '+' + o.n], this.H.g.hoops.team(this.H.game || {}, o.id) === this.H.team(this.H.game || {}, this.H.me), 1700, 'bigp'); else if (o.mine && w) this.say(w, true, o.perfect || o.dunk ? 1700 : 1300, 'bigp' + (o.perfect ? ' perf' : '')); }
    else if (k === 'release') { const e = Math.abs(o.off) - o.half, t = o.green ? 'Perfect' : (e < 0.05 ? 'A bit ' : e < 0.12 ? '' : 'Way too ') + (o.off < 0 ? 'early' : 'late'); put(this.word, t[0].toUpperCase() + t.slice(1) + (o.cover > 0.62 ? ', tight defense' : o.cover > 0.3 ? ', guarded' : '')); this.row = o.row; if (o.green && o.row > 1) put(this.word, `Perfect ×${o.row}`); this.wordC = o.green ? 'g' : e < 0.05 ? 'y' : 'r'; this.wordT = 1.25; this.app.input.rumble(o.green ? 0.4 : 0.1, 0.4, 70); }
    else if (k === 'over') { const v = o.v, g = v.g, T0 = this.H.team(v, this.H.me); T(o.won ? 'You win!' : 'Good game', { s: `${g.s[T0]} to ${g.s[1 - T0]}${g.quit ? (o.won ? '. They left' : '') : ''}${o.n ? `  ·  ${o.n} coins` : ''}`, i: o.won ? 'trophy' : 'ball', col: o.won ? '#ffc04d' : '#8a76d6', ms: 5200 }); }
  }
  // ---- every picture
  update() {
    const H = this.H, a = this.app, me = a.game.sk, p = me.hoop, v = H.game, g = v && v.g, live = !!g && g.ph !== 'over'; cls(this.hud.el, 'ingame', live); for (const [id, e] of this.hud.names) { const T = live ? H.team(v, id) : -1; cls(e, 'mate', T >= 0 && T === H.team(v, H.me)); cls(e, 'foe', T >= 0 && T !== H.team(v, H.me)); } this.score(H, v, g); this.meter(a, H, p, me); this.queue(H, v, g); this.help(a, H, p, v, g);
  }
  score(H, v, g) {
    cls(this.sc, 'on', !!g); if (!g) return; const T = H.team(v, H.me), t = H.now(), left = Math.ceil((g.sc - t) / 1000), names = (i) => g.T[i].map((id) => (id === H.me ? 'You' : H.name(id))).join(' + '), st = g.ph === 'count' ? `Starts in ${Math.max(1, Math.ceil((g.e - t) / 1000))}` : g.ph === 'check' ? (g.ps === T ? 'Your ball' : 'Their ball') : g.ph === 'over' ? (g.win === T ? 'You win!' : `${names(1 - T)} won`) : g.ph === 'live' ? (left <= 7 && v.b && v.b.o ? `${Math.max(0, left)}` : g.ps === T && !g.cl ? 'Behind the line first' : g.ps === T ? 'Score!' : 'Defend') : ''; const key = [v.i, g.s, st, g.ps, names(0), names(1)].join('|'); if (key === this.sk) return; this.sk = key;
    this.sc.replaceChildren(LETTER(v.C), h('div', 't ' + (g.ps === T ? 'b' : ''), h('span', '', names(T)), h('b', '', g.s[T])), h('div', 't r ' + (g.ps !== T ? 'b' : ''), h('b', '', g.s[1 - T]), h('span', '', names(1 - T))), h('em', left <= 7 && g.ph === 'live' && st === String(Math.max(0, left)) ? 'hot' : '', st));
  }
  spot(q, x) { const cam = this.app.stage.cam; this.vec = this.vec || cam.position.clone(); const w = this.vec.set(q[0], q[1], q[2]).project(cam); return w.z > 1 ? null : `translate(${((w.x + 1) * innerWidth * 0.5 + x).toFixed(1)}px,${((1 - w.y) * innerHeight * 0.5).toFixed(1)}px)`; }
  meter(a, H, p, me) {
    const on = !!p && ((p.act === 'shoot' || p.act === 'layup') ? !p.sent : p.act === 'call' && p.bar >= 0); if (on) { const z = p.zone || [0.7, 0.8]; sty(this.fill, 'transform', `scaleY(${Math.max(0, p.bar).toFixed(3)})`); sty(this.zone, 'bottom', (z[0] * 100).toFixed(1) + '%'); sty(this.zone, 'height', ((Math.min(1, z[1]) - z[0]) * 100).toFixed(1) + '%'); cls(this.bar, 'in', p.bar >= z[0] && p.bar <= z[1]); this.barT = 0.3; } else if (this.barT > 0) this.barT -= 0.016; const show = on || this.barT > 0; cls(this.bar, 'on', show); cls(this.bar, 'hit', show && !on && this.wordC === 'g'); const P = this.spot([me.p[0], (me.foot ? me.foot.vis : me.p[1]) + 0.75, me.p[2]], Math.min(92, innerWidth * 0.11)); if (show && P) sty(this.bar, 'transform', P + ' translate(-50%,-50%)');
    if (this.wordT > 0) { this.wordT -= 0.016; const Q = this.spot([me.p[0], (me.foot ? me.foot.vis : me.p[1]) + 1.62, me.p[2]], 0); if (Q) sty(this.word, 'transform', Q + ' translate(-50%,-100%)'); } cls(this.word, 'on', this.wordT > 0); if (this.wordC !== this.wc) { this.wc = this.wordC; this.word.className = 'shotw ' + this.wordC; this.word._c = {}; }
  }
  queue(H, v, g) {
    const L = H.line, near = H.near >= 0 && !g ? H.V[H.near] : null, mine = L && near && L.v === near, on = !!near && !this.app.party.game; cls(this.line, 'on', on); const key = [on && near.i, mine && L.m, L && L.n, L && L.all, L && L.king, near && near.g && near.g.s.join(), near && near.q.length, this.hud.dev].join('|');
    if (on && key !== this.lk) {
      this.lk = key; this.lineA.replaceChildren(LETTER(near.C)); const n = near.q.length, busy = near.g; put(this.lineT, `Court ${near.C.n}`); put(this.lineS, mine ? this.where(L) : L ? `You’re in line on Court ${L.v.C.n}` : busy ? `${near.g.m}v${near.g.m} on now, ${near.g.s.join(' to ')}${n ? `, ${n} in line` : ''}` : near.y ? `${H.name(near.y[1])} won and wait${near.y[1] === H.me ? '' : 's'} for the next one` : n ? `${n} in line for ${near.q[0][1]}v${near.q[0][1]}` : 'Get in line to play'); put(this.lineK, this.hud.nameOf('go')); const m = mine ? L.m : 0; [1, 2, 0].forEach((k, i) => this.pills[i].classList.toggle('on', k === m));
    }
    const w = !on && L && !g; cls(this.wait, 'on', !!w); if (w) { const k2 = L.v.i + this.where(L); if (k2 !== this.wk) { this.wk = k2; this.waitA.replaceChildren(LETTER(L.v.C)); put(this.waitT, `${L.m}v${L.m}: ${this.where(L)}`); } }
  }
  where(L) { const need = 2 * L.m - L.all, v = L.v, busy = !!v.g; if (L.king) return 'You stay. Waiting for the next one'; if (busy || (v.y && v.y[0] === L.m)) { const n = Math.floor(L.n / L.m); return n ? `${n} in front of you` : L.m === 2 && L.all < 2 ? 'You need a partner in line' : 'You’re next'; } return need > 0 ? `Waiting for ${need} more` : 'Get ready'; }
  // Which key does what. Always there while you play, and when you stand on a court
  help(a, H, p, v, g) {
    const live = g && g.ph !== 'over', on = (!!p || (H.near >= 0 && a.game.sk.mode === 'foot' && !(H.V[H.near].g && H.V[H.near].g.ph !== 'over'))) && !(g && g.ph === 'over'); cls(this.keys, 'on', on); if (!on) return; const has = !!p && p.has, call = !!p && !has && p.mateHas(), mates = !!p && H.others(H.V[p.i]).some((o) => !o.foe), k = (call ? 'c' : '') + (mates ? 'm' : '') + (has ? 'b' : live ? 'd' : 'n') + (live ? g.m : 0) + this.hud.dev; if (k === this.key) return; this.key = k; const t = has ? ['{ollie} Hold, let go in the green', '{run} + {ollie} Dunk near the hoop', '{flip} Cross over', '{up} + {flip} Spin', '{down} + {flip} Behind the back', '{grind} Step back', '{grab} Fake', mates ? '{boost} Pass' : '', live ? '' : '{board} Put it down'] : call ? ['{ollie} Hold it close to the hoop for an alley-oop, let go in the green to jump'] : live ? ['{ollie} Jump and block', '{flip} Steal', '{grab} Guard'] : ['Walk to the ball to pick it up', '{run} Run', '{ollie} Jump']; this.keys.replaceChildren(...t.filter(Boolean).map((x) => h('span', '', this.hud.words(x).flat())));
  }
  // What the round buttons on a phone are called now
  names(p) { if (!p) return null; const g = p.game; if (!p.has && p.mateHas()) return [p.act === 'call' ? 'Let go' : 'Call', '', '', '', 'Run', g ? '' : 'Skate', '']; return p.has ? ['Shoot', 'Cross', 'Fake', 'Back', 'Run', g ? '' : 'Drop', this.H.others(this.H.V[p.i]).some((o) => !o.foe) ? 'Pass' : ''] : g ? ['Jump', 'Steal', 'Guard', '', 'Run', '', ''] : ['Jump', '', '', '', 'Run', 'Skate', '']; }
}
