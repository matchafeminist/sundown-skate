// Dust, sparks, splashes, and which sound belongs to what. Works for you, your friends and replays.
import { T } from '../gfx/fx.js';
import { FEEL } from '../world/build.js';
import { V, clamp, TAU } from '../util.js';

const R = Math.random, DUST = { 0: '#e6d3d0', 1: '#e2c3a0', 2: '#d8d4e2', 3: '#dbb9a8', 4: '#c3b27a', 5: '#ecd2a0', 7: '#e6d3d0', 8: '#cfc0c4' };
const HEAT = ['', '', '', '#ffb255', '#ff7fa6', '#c9a0ff', '#ffd34d'];
const at = (p, s) => ({ x: p[0], y: p[1], z: p[2], far: s });

export class Effects {
  constructor(fx, sound) { this.fx = fx; this.s = sound; this.dark = 1; this.rate = 1; }
  dust(p, n, o = {}) { const c = DUST[o.feel] || DUST[0]; this.fx.burst(n, () => { const a = R() * TAU, q = (o.v ?? 1) * (0.3 + R() * 0.9); return { x: p[0] + Math.cos(a) * 0.12, y: p[1] + 0.05, z: p[2] + Math.sin(a) * 0.12, vx: Math.cos(a) * q + (o.w ? o.w[0] * 0.25 : 0), vy: 0.15 + R() * 0.45, vz: Math.sin(a) * q + (o.w ? o.w[2] * 0.25 : 0), s: 0.12, s1: 0.5 + R() * 0.4, life: 0.5 + R() * 0.5, c, k: this.dark, a: o.a ?? 0.3, tile: T.puff, drag: 2.4, rot: R() * TAU, vr: (R() - 0.5) * 2, fin: 0.08 }; }); }
  sparks(p, n, w, k = 1) { this.fx.burst(n, () => ({ x: p[0] + (R() - 0.5) * 0.12, y: p[1], z: p[2] + (R() - 0.5) * 0.12, vx: -w[0] * (0.1 + R() * 0.35) + (R() - 0.5) * 1.6, vy: 0.5 + R() * 1.9, vz: -w[2] * (0.1 + R() * 0.35) + (R() - 0.5) * 1.6, s: 0.05 + R() * 0.04, s1: 0.015, life: 0.18 + R() * 0.32, c: R() < 0.5 ? '#ffcf70' : '#ff9a4a', k: 2.4 * k, a: 1, tile: T.glow, add: 1, grav: 7, fin: 0.02, st: 1 })); }
  stars(p, n, c = '#ffe08a', v = 1.8) { this.fx.burst(n, (i) => { const a = (i / n) * TAU + R(); return { x: p[0], y: p[1], z: p[2], vx: Math.cos(a) * v * (0.6 + R() * 0.6), vy: 1.2 + R() * 1.4, vz: Math.sin(a) * v * (0.6 + R() * 0.6), s: 0.17, s1: 0.05, life: 0.6 + R() * 0.4, c, k: 1.5, tile: T.star, add: 1, grav: 3.2, drag: 1, rot: R() * TAU, vr: (R() - 0.5) * 6, fin: 0.05 }; }); }
  // Your line got a better word: a ring and a puff of light in its color. k = 1 to 6
  ranked(p, k, c) { this.fx.spawn({ x: p[0], y: p[1] + 0.3, z: p[2], s: 0.4, s1: 1 + k * 0.16, life: 0.26, c, k: 1, a: 0.42, tile: T.ring, add: 1, fin: 0.05 }); if (k > 1) this.stars([p[0], p[1] + 0.5, p[2]], 3 + k * 3, c, 1.2 + k * 0.35); }
  drops(p, n) { this.fx.burst(n, () => { const a = R() * TAU, v = 0.6 + R() * 1.9; return { x: p[0] + Math.cos(a) * 0.2, y: Math.max(p[1], 0) + 0.05, z: p[2] + Math.sin(a) * 0.2, vx: Math.cos(a) * v, vy: 2 + R() * 3.4, vz: Math.sin(a) * v, s: 0.12 + R() * 0.12, s1: 0.05, life: 0.7 + R() * 0.5, c: '#dff3f2', a: 0.75, tile: T.dot, grav: 9, fin: 0.03 }; }); this.fx.spawn({ x: p[0], y: Math.max(p[1], 0) + 0.12, z: p[2], s: 0.6, s1: 3, life: 0.9, c: '#dff3f2', a: 0.5, tile: T.ring }); }

  // One thing that happened. e = event, s = the skater, mine = it was you
  react(e, s, mine) {
    const S = this.s, p = e.at || s.p, v = mine ? 1 : 0.75, o = mine ? { v } : { ...at(p, 9), v }, sp = Math.min(1, V.len(s.v) / 8), play = (k, q) => S.play(k, { ...o, ...q, v: (q && q.v !== undefined ? q.v : 1) * v });
    switch (e.k) {
      case 'boost': play('boost'); if (!mine) s.boostT = 0.6; this.dust(p, 7, { feel: s.feel, a: 0.32, w: s.v, v: 1.1 }); this.fx.spawn({ x: p[0], y: p[1] + 0.2, z: p[2], s: 0.3, s1: 1.7, life: 0.32, c: '#ffd79a', k: 1.3, a: 0.7, tile: T.ring, add: 1, fin: 0.05 }); break;
      case 'push': play('push', { p: 0.9 + R() * 0.25 }); break;
      case 'pop': play('pop', { k: 0.4 + (e.v || 0.5) * 0.6, p: 0.94 + R() * 0.12, feel: s.feel }); if (s.feel !== FEEL.wood) this.dust(p, 3, { feel: s.feel, a: 0.22, w: s.v }); break;
      case 'plant': play('pop', { k: 0.5, p: 0.8, feel: s.feel }); play('step', { feel: s.feel }); break;
      case 'hop': play('off', { v: 0.6 }); break;
      case 'flip': play('flip'); break;
      case 'catch': play('catch', { p: 0.92 + R() * 0.16 }); break;
      case 'grab': play('cloth'); break;
      case 'land': play('land', { k: clamp((e.v || 2) / 8), p: 0.93 + R() * 0.14, feel: e.feel }); if (e.v > 2.4) this.dust(p, Math.min(10, 2 + Math.round(e.v)), { feel: e.feel, v: 0.6 + e.v * 0.12, a: 0.3, w: s.v }); if (e.q === 'sketchy') play('scrape', { v: 0.6 }); break;
      case 'grind': case 'switch': { const kind = e.kind === 'rail' || e.feel === FEEL.metal ? 'metal' : 'stone'; play('lock', { kind, k: 0.4 + sp * 0.6, p: 0.94 + R() * 0.12 }); if (kind === 'metal') this.sparks(p, 9, s.v); else this.dust(p, 4, { a: 0.3, w: s.v }); break; }
      case 'stall': play('lock', { kind: 'metal', k: 0.6 }); this.sparks(p, 5, [0, 0, 0]); break;
      case 'off': play('off'); break;
      case 'wall': play('land', { k: 0.4, feel: FEEL.wall }); this.dust(p, 3, { a: 0.25 }); break;
      case 'dropin': play('land', { k: 0.25, feel: s.feel, v: 0.7 }); break;
      case 'skid': play('revert', { v: 0.6 + sp * 0.6, p: 0.85 }); this.dust(p, 5, { feel: s.feel, a: 0.3, w: s.v, v: 0.9 }); break;
      case 'skidstop': play('catch', { p: 0.75, v: 0.5 }); this.dust(p, 6, { feel: s.feel, a: 0.28, v: 0.8 }); break;
      case 'setdrop': play('lock', { kind: e.ramp ? 'metal' : 'stone', k: 0.2, v: 0.6 }); break;
      case 'pivot': play('revert', { v: 0.5 + sp * 0.5 }); break;
      case 'scrape': play('scrape'); break;
      case 'bump': play('bump', { k: clamp((e.v || 1) / 5) }); break;
      case 'bail': play('oof', { p: 0.92 + R() * 0.2, v: 0.8 }); play('slam', { k: clamp((e.v || 3) / 9) }); if (e.why !== 'water') play('clatter', { v: 0.7 }); this.dust(p, 8, { feel: s.feel, v: 1.2, a: 0.34 }); this.stars([p[0], p[1] + 0.9, p[2]], 5, '#ffe9b0', 1.2); break;
      case 'thud': play('slam', { k: clamp((e.v || 2) / 9), v: 0.55 }); this.dust(p, 3, { feel: s.feel, a: 0.26 }); break;
      case 'splash': play('splash'); this.drops(e.p || p, 26); break;
      case 'foot': play('step', { feel: e.feel, v: Math.min(1.4, e.v || 0.6), p: 0.9 + R() * 0.2 }); if (e.land || e.feel === FEEL.sand) this.dust(p, e.land ? 5 : 1, { feel: e.feel, a: 0.25, v: 0.6 }); break;
      case 'hopfoot': play('cloth', { v: 0.8 }); break;
      case 'climb': case 'vault': play('cloth', { p: e.k === 'vault' ? 1.15 : 0.95 }); if (e.k === 'vault') play('step', { feel: s.feel, v: 1 }); break;
      case 'slap': play('step', { feel: e.feel, v: 1.15, p: 1.25 }); this.dust([p[0] + s.f[0] * 0.3, p[1] + 0.9, p[2] + s.f[2] * 0.3], 1, { feel: e.feel, a: 0.16, v: 0.3 }); break;
      case 'roll': play('cloth', { p: 0.8 }); play('land', { feel: 4, k: 0.4, v: 0.7 }); this.dust(p, 5, { feel: s.feel, a: 0.25, v: 0.9 }); break;
      case 'ladder': play('step', { feel: 2, v: 0.6 }); break;
      case 'off board': play('catch', { p: 0.8 }); break;
      case 'on board': play('land', { k: 0.2, feel: s.feel }); break;
    }
  }
  // Things that go on for a while: sparks on rails, dust when you slide
  always(s, dt, dark) {
    const p = s.p, n = (k) => (R() < k * dt * this.rate ? 1 : 0);
    // light behind the wheels: while you boost, and while your line is Wild or better
    if ((s.boostT > 0 || s.heat > 2) && s.mode !== 'bail' && s.mode !== 'foot' && V.len(s.v) > 1) { const b = s.boostT > 0, c = s.heat > 2 ? HEAT[s.heat] : '#ffc873'; if (n(b ? 80 : 14 + s.heat * 9)) this.fx.spawn({ x: p[0] - s.f[0] * 0.25 + (R() - 0.5) * 0.24, y: p[1] + 0.05 + R() * 0.12, z: p[2] - s.f[2] * 0.25 + (R() - 0.5) * 0.24, vx: s.v[0] * 0.18, vy: 0.25 + R() * 0.5, vz: s.v[2] * 0.18, s: b ? 0.3 : 0.2, s1: 0.03, life: 0.35 + R() * 0.3, c, k: 1.7, a: 0.85, tile: R() < 0.3 ? T.star : T.glow, add: 1, fin: 0.05 }); }
    if (s.grind) { const r = s.grind.rail, metal = r ? r.kind === 'rail' || r.kind === 'coping' : s.grind.metal; if (metal) { if (n(46)) this.sparks(p, 2, s.v, dark ? 1.3 : 1); } else if (n(22)) this.dust(p, 1, { a: 0.28, w: s.v, v: 0.5 }); }
    if (s.mode === 'ride') { const sp = V.len(s.v); if ((s.slide > 0.3 || s.pivot) && sp > 1.2 && n(Math.abs(s.gYaw || 0) > 40 ? 110 : 40)) { const L = V.cross(s.u, s.f), o = Math.abs(s.gYaw || 0) > 40 ? (R() - 0.5) * 0.7 : 0; this.dust([p[0] + L[0] * o, p[1] + L[1] * o, p[2] + L[2] * o], 1, { feel: s.feel, a: 0.32, w: s.v, v: 0.7 }); } if ((s.feel === FEEL.grass || s.feel === FEEL.sand) && sp > 1 && n(26)) this.dust(p, 1, { feel: s.feel, a: 0.34, w: s.v, v: 0.8 }); }
    if (s.mode === 'bail' && s.doll) { if (s.doll.thud > 1.8 && !s.doll.wet) { const q = s.doll.thud; s.doll.thud = 0; this.react({ k: 'thud', v: q }, s, s.mine); } }
  }
}

// The small things a map does by itself: fountain, fires, leaves.
export class Ambient {
  constructor(fx, map) { this.fx = fx; this.things = map.build.things; this.id = map.id; this.night = map.look.night || 0; this.t = 0; }
  update(dt, p) {
    this.t += dt; const fx = this.fx, go = (k) => R() < k * dt;
    for (const q of this.things) {
      const d = Math.hypot(q.x - p[0], q.z - p[2]); if (d > 55) continue;
      if (q.k === 'spray') { if (go(60)) { const a = R() * TAU, v = 0.5 + R() * 0.55; fx.spawn({ x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * v, vy: 2.5 + R() * 0.7, vz: Math.sin(a) * v, s: 0.09, s1: 0.05, life: 0.85, c: '#eefaf6', a: 0.8, tile: T.dot, grav: 6.5, fin: 0.04 }); } } else if (q.k === 'fire') {
        const f = 0.85 + Math.sin(this.t * 13) * 0.08 + Math.sin(this.t * 7.3) * 0.08; fx.sprite(q.x, q.y + 0.35, q.z, 1.5 * f, '#ff8a3a', 0.35, T.glow, 1); if (go(26)) fx.spawn({ x: q.x + (R() - 0.5) * 0.3, y: q.y, z: q.z + (R() - 0.5) * 0.3, vy: 0.9 + R() * 0.7, s: 0.34, s1: 0.06, life: 0.5 + R() * 0.3, c: R() < 0.5 ? '#ffb04a' : '#ff7a35', k: 1.7, a: 0.85, tile: T.glow, add: 1, sway: 0.2 }); if (go(3)) fx.spawn({ x: q.x, y: q.y + 0.4, z: q.z, vy: 1.3 + R(), s: 0.04, s1: 0.02, life: 1.2, c: '#ffc070', k: 2, tile: T.glow, add: 1, sway: 0.5 });
      } else if (q.k === 'steam') { if (go(5)) fx.spawn({ x: q.x, y: q.y, z: q.z, vx: 0.2, vy: 0.55, s: 0.4, s1: 1.6, life: 2.4, c: '#c9bce6', a: 0.14, tile: T.puff, sway: 0.15, rot: R() * TAU, vr: 0.3 }); }
    }
    if (!this.night && go(2.6)) { const a = R() * TAU, r = 4 + R() * 12, c = ['#e8a25a', '#d97a4a', '#e8c070', '#c98a8a'][Math.floor(R() * 4)]; fx.spawn({ x: p[0] + Math.cos(a) * r, y: p[1] + 2.5 + R() * 3.5, z: p[2] + Math.sin(a) * r, vx: 0.7, vy: -0.45, vz: 0.35, s: 0.13, s1: 0.13, life: 6, c, a: 0.95, tile: T.leaf, sway: 0.7, rot: R() * TAU, vr: (R() - 0.5) * 4, fin: 0.1 }); }
    if (this.night && go(1.6)) { const a = R() * TAU, r = 3 + R() * 12; fx.spawn({ x: p[0] + Math.cos(a) * r, y: p[1] + 0.3 + R() * 3, z: p[2] + Math.sin(a) * r, vx: 0.1, vy: 0.12, s: 0.05, s1: 0.04, life: 5, c: ['#ff9ad0', '#8fe0ff', '#ffd890'][Math.floor(R() * 3)], k: 1.3, a: 0.6, tile: T.glow, add: 1, sway: 0.25, fin: 0.3 }); }
  }
}
