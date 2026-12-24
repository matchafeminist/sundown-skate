// What your player can do on the court: run, dribble, shoot, lay up, dunk, pass, steal and block.
// It sets sk.hoop, and js/hoops/body.js turns that into arms and legs.
import { V, clamp, damp, angDamp, angDiff, smooth, lerp } from '../util.js';
import { SHOT, DUNK, HOOP, RIM, BALL, LOB, sag, shoot, toss, lobTime, green, spinBack } from './ball.js';
import { SIZE, LEN, flip, inC, outC, turnIn, turnOut, toRim } from './court.js';

export const ACTS = ['', 'shoot', 'fake', 'layup', 'dunk', 'cross', 'back', 'reach', 'jump', 'pass', 'guard', 'after', 'spin', 'behind', 'stumble', 'fall', 'call', 'oop', 'dunk2', 'windmill', 'hang'];
export const isDunk = (a) => a === 'dunk' || a === 'dunk2' || a === 'windmill';
export const MOVE = {
  walk: 2.7, run: 4.3, withBall: 0.93, guard: 3.1, // meters per second
  jump: 3.35, shot: 2.0, layup: 2.9,              // how hard you jump
  rise: 0.28,                                     // seconds from pressing to leaving the ground
  dunkFrom: 3.2, dunkRun: 3.1,                    // how close and how fast you have to be. How long it takes is DUNK in ball.js
  reach: 1.0, body: 0.5,
  spin: 0.46, behind: 0.32, cross: 0.28, stumble: 0.8, fall: 1.4, // seconds
  call: 4.6, early: 0.9, tight: 0.2,               // alley-oop: how close to the hoop you can ask for it, and when you may let go (seconds before the ball is there)
};
const G = 9.8, UP = [0, 1, 0];

export class Play {
  // o: { C: the court, i: its number, say(k, o), send(m), others() -> [{ id, q, foe, act, on }], now() }
  constructor(o) { Object.assign(this, o); this.act = ''; this.t = 0; this.hand = -1; this.from = -1; this.ph = 0; this.dir = 0; this.has = false; this.game = null; this.wait = 0; this.tired = 0; this.held = false; this.v = [0, 0, 0]; this.off = null; this.bar = -1; this.flash = 0; this.tipT = 0; this.full = true; this.grace = 0; this.buf = null; this.stop = 0; this.row = 0; }
  // The ball changed sides, so now it is about the other hoop
  side0(C, full) { this.full = full; if (C === this.C) return; this.C = C; if (this.feet) this.feet = flip(this.feet); /* on the way to the wrong hoop? Then stop that */ if (this.has && this.full && ['shoot', 'layup', 'dunk', 'dunk2', 'windmill', 'back'].includes(this.act)) this.set(''); }
  set(act) { this.act = act; this.t = 0; }
  get busy() { return ['shoot', 'layup', 'dunk', 'pass', 'after', 'spin', 'stumble', 'fall', 'oop', 'dunk2', 'windmill', 'hang'].includes(this.act); }
  get locked() { return !!this.game && (this.game.ph === 'count' || this.game.ph === 'check'); }

  // Somebody close by who is on the other side. How much are they in the way of your shot? 0 to 1
  cover(q) { let k = 0; const l = toRim(q) || 1; for (const o of this.others()) { if (!o.foe) continue; const d = Math.hypot(o.q[0] - q[0], o.q[2] - q[2]); if (d > 2) continue; const f = ((o.q[0] - q[0]) * (HOOP[0] - q[0]) + (o.q[2] - q[2]) * (HOOP[2] - q[2])) / ((d || 1) * l), up = o.q[1] > 0.15 || o.act === 'jump' ? 1 : o.act === 'guard' ? 0.85 : 0.65; k = Math.max(k, smooth(1.85, 0.7, d) * up * (f > 0.1 ? 1 : 0.4)); } return k; }

  step(sk, dt, i) {
    if (this.stop > 0) { this.stop -= dt; dt *= 0.08; } // the slam: for a blink you stand still in the air
    const F = sk.foot, C = this.C, q = inC(C, sk.p); this.t += dt; this.wait = Math.max(0, this.wait - dt); F.t += dt; sk.land.t += dt; sk.rise = 9; F.ladder = F.climb = null; F.roll = -1; const has = this.has, live = !this.game || this.game.ph === 'live', press = (i.ollie && !this.held) || (this.next && i.ollie && !this.busy), let0 = !i.ollie && this.held; this.held = !!i.ollie; this.next = !!i.ollie && (this.next || press) && this.act === 'spin'; /* pressed in the middle of a spin: you shoot right after it */ const fresh = this.locked ? [] : i.taps || [], d = toRim(q);
    // Pressed a bit too early, while another move is still going on? It is remembered for a moment, so moves can be chained
    this.grace = Math.max(0, this.grace - dt); if (this.buf && (this.buf.t -= dt) <= 0) this.buf = null; let taps = fresh; const move = fresh.find((k) => k === 'flip' || k === 'grind' || (k === 'grab' && this.act !== 'fake' && this.act !== '')); if (has && move && (this.wait > 0 || ['spin', 'cross', 'behind', 'back'].includes(this.act))) { this.buf = { k: move, t: 0.6, x: i.x, y: i.y }; taps = fresh.filter((k) => k !== move); } else if (has && this.buf && !this.wait && !['spin', 'cross', 'behind', 'back'].includes(this.act)) { taps = [...fresh, this.buf.k]; if (Math.hypot(i.x, i.y) < 0.3) i = { ...i, x: this.buf.x, y: this.buf.y }; this.buf = null; } if (!has) this.buf = null;
    // ---- which way. The stick is about what you see
    const cam = i.cam || 0, still = has && this.grace > 0 && i.y < -0.3 && Math.abs(i.x) < 0.5, m = this.locked || still ? 0 : Math.min(1, Math.hypot(i.x, i.y)), /* holding S for a move does not walk you backwards */ a = cam - Math.atan2(i.x, i.y), dir = [Math.sin(a), 0, Math.cos(a)], rimW = outC(C, HOOP), toHoop = Math.atan2(rimW[0] - sk.p[0], rimW[2] - sk.p[2]);
    // ---- buttons
    if (live && F.on && !this.busy) {
      if (has) {
        if (press) this.jumpShot(sk, q, d, i, dir, m);
        else for (const k of taps) {
          if (k === 'flip' && !this.wait) { const u = Math.abs(i.x) < 0.42 * Math.hypot(i.x, i.y) && Math.hypot(i.x, i.y) > 0.3; if (u && i.y > 0) this.spin(sk, dir); else if (u) this.behind(sk, toHoop); else this.cross(sk, toHoop, dir, m); }
          else if (k === 'grind' && !this.wait) { this.burst = [-Math.sin(toHoop), 0, -Math.cos(toHoop)]; this.set('back'); this.wait = 0.4; this.grace = 0.45; this.trick('back', 'back'); }
          else if (k === 'grab' && this.act !== 'fake') { this.set('fake'); this.say('fake'); }
          else if (k === 'boost') this.pass(sk, q);
        }
      } else {
        if (this.act === 'call') this.calling(sk, q, let0); else if (press && this.mateHas() && d < MOVE.call) { this.set('call'); this.say('call'); }
        else if (press) { this.set('jump'); F.vy = MOVE.jump; F.on = false; F.air = 0; this.blocked = false; this.say('hop'); }
        else if (this.game && taps.includes('flip') && !this.wait) { this.set('reach'); this.wait = 0.95; this.asked = false; this.say('reach'); }
      }
    }
    if (!has && F.on && (this.act === '' || this.act === 'guard')) { const g = i.grab && !!this.game; if (g !== (this.act === 'guard')) this.set(g ? 'guard' : ''); }
    const A = this.act; if (A === 'shoot' || A === 'layup') { this.aim(sk, q, let0, dt); } else if (isDunk(A) || A === 'hang') { this.dunk(sk, dt); return; } else if (A === 'oop') { this.oop(sk, dt); if (this.act === 'oop' || this.act === 'after' || this.act === 'hang') return; } else if ((A === 'cross' && this.t > MOVE.cross) || (A === 'back' && this.t > 0.3) || (A === 'fake' && this.t > 0.42) || (A === 'pass' && this.t > 0.26) || (A === 'after' && this.t > (this.after === 'dunk' ? 0.3 : 0.42) && F.on) || (A === 'reach' && this.t > 0.42) || (A === 'jump' && F.on && this.t > 0.1) || (A === 'spin' && this.t > MOVE.spin) || (A === 'behind' && this.t > MOVE.behind) || (A === 'stumble' && this.t > MOVE.stumble) || (A === 'fall' && this.t > MOVE.fall) || (A === 'call' && (!i.ollie || (!this.mateHas() && !this.lob())))) this.set('');
    if (A === 'reach' && !this.asked && this.t > 0.09) { this.asked = true; this.send({ a: 'steal' }); }

    // ---- moving
    const run = i.run && !(A === 'guard'), slow = A === 'reach' ? 0.45 : A === 'fake' ? 0.15 : A === 'after' ? 0.3 : A === 'pass' ? 0.5 : A === 'stumble' ? 0.18 : A === 'fall' ? 0 : 1, top = (A === 'guard' ? MOVE.guard : (run ? MOVE.run : MOVE.walk) * (has ? MOVE.withBall : 1)) * m * slow;
    const L0 = MOVE[A]; if (['cross', 'behind'].includes(A) && this.act === A) { // sideways fast, and what you had forwards stays. Never backwards
      const k = 1 - smooth(0.55, 1, this.t / L0), w = V.mul(dir, top), s = V.mul(this.burst, 1); sk.v = V.lerp(w, s, Math.max(k, 0)); const h = [Math.sin(toHoop), 0, Math.cos(toHoop)], f = V.dot(sk.v, h); if (f < 0) sk.v = V.mad(sk.v, h, -f); }
    else if (A === 'spin' && this.act === 'spin') { const k = smooth(0.1, 0.34, this.t), v = V.mul(V.norm(V.lerp(this.burst, this.ahead, k)), lerp(this.speed0, run ? MOVE.run * MOVE.withBall : 3.3, smooth(0, 0.2, this.t))); sk.v = v; }
    else if (A === 'back' && this.t < 0.24) sk.v = V.mul(this.burst, 4.3 * (1 - this.t * 1.8)); else if (F.on && (A === 'shoot' || A === 'layup')) { const k = A === 'layup' ? 0.6 : 5; sk.v = [damp(sk.v[0], 0, k, dt), 0, damp(sk.v[2], 0, k, dt)]; } else { const acc = A === 'fall' || A === 'stumble' ? 5 : F.on ? 13 : A === 'jump' ? 1.6 : 0.4; sk.v = [damp(sk.v[0], dir[0] * top, acc, dt), 0, damp(sk.v[2], dir[2] * top, acc, dt)]; }
    // where you look: at the hoop when you shoot, at the one with the ball when you defend, or else where you go
    const sp = Math.hypot(sk.v[0], sk.v[2]); let want = F.yaw; const foe = this.game && !has ? this.others().find((o) => o.ball && o.foe) : null; if (A === 'shoot' || A === 'layup' || A === 'fake' || A === 'back' || A === 'after') want = toHoop; else if (foe && (A === 'guard' || A === 'reach' || A === 'jump' || Math.hypot(foe.q[0] - q[0], foe.q[2] - q[2]) < 2.6)) { const w = outC(C, foe.q); want = Math.atan2(w[0] - sk.p[0], w[2] - sk.p[2]); } else if (A === 'cross' || A === 'behind') want = toHoop + clamp(angDiff(toHoop, Math.atan2(sk.v[0], sk.v[2])), -0.5, 0.5); else if (A === 'stumble' || A === 'fall') want = F.yaw; else if (has && m > 0.1 && !(run && Math.abs(angDiff(toHoop, a)) > 2.1)) want = toHoop + clamp(angDiff(toHoop, a), -0.95, 0.95) * (Math.abs(angDiff(toHoop, a)) > 2.1 ? 0.2 : 1); /* with the ball you keep your eyes on the hoop, also when you go sideways or back */ else if (m > 0.1) want = a; else if (this.game || has) want = toHoop;
    F.yaw = angDamp(F.yaw, want, A === 'shoot' ? 18 : 12, dt); F.turn = 0; if (this.act === 'spin') F.yaw = this.yaw0 + this.side * Math.PI * 2 * smooth(0, 1, this.t / MOVE.spin); if (A === 'stumble') F.yaw += Math.sin(this.t * 17) * 0.05; this.dir = sp > 0.4 ? angDamp(this.dir, angDiff(F.yaw, Math.atan2(sk.v[0], sk.v[2])), 16, dt) : damp(this.dir, 0, 10, dt);
    // ---- up and down. The court is flat
    const drop = A === 'after' && this.after === 'dunk'; if (!F.on) { F.vy -= G * (drop ? 0.5 : 1) * dt; F.air += dt; } sk.p = [sk.p[0] + sk.v[0] * dt, sk.p[1] + (F.on ? 0 : F.vy * dt), sk.p[2] + sk.v[2] * dt]; this.floor(sk, F); this.others0(sk, dt); this.walls(sk, has);
    if (A === 'jump' && this.game && !this.blocked) this.tryBlock(sk);
    F.vis = F.on ? damp(F.vis, sk.p[1], 24, dt) : sk.p[1]; F.dip = damp(F.dip || 0, 0, 8, dt); F.spd = Math.hypot(sk.v[0], sk.v[2]); this.walkCycle(sk, F, dt);
    // the ball goes up and down on its own beat
    if (has && !['shoot', 'fake', 'layup', 'pass', 'dunk', 'behind'].includes(this.act)) { const was = this.ph; this.ph += dt * (this.act === 'cross' || this.act === 'spin' ? 3.6 : 1.55 + Math.min(1, F.spd / 4) * 0.75); if (Math.floor(was + 0.5) !== Math.floor(this.ph + 0.5)) this.say('dribble', { v: 0.6 + F.spd * 0.08 }); } else this.ph = 0;
    sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.u = UP.slice(); sk.feel = 8; if (F.on) { sk.safeT += dt; if (sk.safeT > 0.8) { sk.safeT = 0; sk.safe.push({ x: sk.p[0], y: sk.p[1] + 0.1, z: sk.p[2], yaw: F.yaw }); if (sk.safe.length > 6) sk.safe.shift(); } }
  }
  floor(sk, F) { const y = this.C.o[1]; if (sk.p[1] <= y || F.on) { if (!F.on) { const hard = this.act === 'after' && this.after === 'dunk'; F.dip = hard ? 0.85 : Math.min(1, -F.vy / 7); if (hard) this.say('landed'); sk.say('foot', { v: 0.9, feel: 8, land: true }); } sk.p[1] = y; F.on = true; F.vy = 0; F.air = 0; F.fallY = y; } }
  walkCycle(sk, F, dt) { const was = Math.floor(F.ph / Math.PI); if (F.on) F.ph += dt * (F.spd * 2.05 + (F.spd > 0.3 ? 4.4 : 0)); if (F.on && F.spd > 0.6 && Math.floor(F.ph / Math.PI) !== was) sk.say('foot', { v: 0.45 + F.spd * 0.07, feel: 8 }); }
  // Bodies are solid. You can not run through somebody, and somebody in front of you holds you up
  others0(sk) { if (isDunk(this.act) || this.act === 'hang') return; for (const o of this.others()) { if (!o.on) continue; const w = outC(this.C, o.q), dx = sk.p[0] - w[0], dz = sk.p[2] - w[2], l = Math.hypot(dx, dz); if (l >= MOVE.body || Math.abs(sk.p[1] - w[1]) > 0.9) continue; const n = l > 0.01 ? [dx / l, 0, dz / l] : [1, 0, 0], k = MOVE.body - l; sk.p[0] += n[0] * k; sk.p[2] += n[2] * k; const s = V.dot(sk.v, n); if (s < 0) sk.v = V.mad(sk.v, n, -s); } }
  // In a game nobody leaves the court. The one with the ball stays inside the lines
  walls(sk, has) { const C = this.C, q = inC(C, sk.p); if (this.game) { const e = has ? -0.12 : 0.55, u = clamp(q[0], -SIZE.u - e, SIZE.u + e), w = clamp(q[2], has ? 0.15 : -0.35, (this.full ? LEN : SIZE.w) + e); if (u !== q[0] || w !== q[2]) sk.p = outC(C, [u, q[1], w]); } else { if (C.cage) { const u = clamp(q[0], -SIZE.u - 1.45, SIZE.u + 1.45), w = clamp(q[2], -1.45, LEN + 1.45); if (u !== q[0] || w !== q[2]) { q[0] = u; q[2] = w; sk.p = outC(C, q); } } for (const z of [-0.6, LEN + 0.6]) { const dx = q[0], dw = q[2] - z, l = Math.hypot(dx, dw); if (l < 0.33) sk.p = outC(C, [(dx / (l || 1)) * 0.33, q[1], z + (dw / (l || 1)) * 0.33]); } } }

  // ---- shooting
  jumpShot(sk, q, d, i, dir, m) {
    const F = sk.foot, G0 = this.game; if (G0 && !G0.cl) { this.say('need line'); return; } const v = sk.v, sp = Math.hypot(v[0], v[2]), n = d || 1, rw = turnOut(this.C, [(HOOP[0] - q[0]) / n, 0, (HOOP[2] - q[2]) / n]), at = sp > 0.3 ? V.dot(v, rw) / sp : 0; this.feet = q.slice(); this.speed = sp; this.shotAt = d; this.off = null; this.sent = false; this.say('gather');
    // running at the hoop with nobody in the way: up you go
    if (i.run && sp > MOVE.dunkRun && at > 0.75 && d > 0.9 && d < MOVE.dunkFrom && q[2] > 1.0 && !this.lane(q)) { const e = [(q[0] - HOOP[0]) / n, 0, (q[2] - HOOP[2]) / n]; if (e[2] < 0.25) { e[2] = 0.25; const l = Math.hypot(e[0], e[2]); e[0] /= l; e[2] /= l; } const R = Math.random(); this.set(d > 2.1 && R < 0.36 ? 'windmill' : R < 0.66 ? 'dunk' : 'dunk2'); this.a = sk.p.slice(); this.z = outC(this.C, [HOOP[0] + e[0] * 0.42, 0, HOOP[2] + e[2] * 0.42]); this.done = this.wound = false; F.on = false; F.air = 0; this.say('takeoff'); return; }
    this.set(d < 2.7 && (sp > 1.5 && at > 0.4 || d < 1.1) ? 'layup' : 'shoot');
  }
  // ---- getting past somebody
  // The referee hears about every move: he decides if somebody trips over their own feet
  trick(k, s) { const b = turnIn(this.C, V.norm(this.burst)); this.say(s); if (this.game) this.send({ a: 'move', k, d: [Math.round(b[0] * 100) / 100, Math.round(b[2] * 100) / 100] }); }
  // From one hand to the other, to the side you push. Without a side the ball just changes hands
  cross(sk, th, dir, m) { const h = [Math.sin(th), 0, Math.cos(th)], L = [h[2], 0, -h[0]], o = m > 0.3 ? V.dot(dir, L) : 0, s = Math.abs(o) > 0.35 ? Math.sign(o) : -this.hand, f = Math.max(0, V.dot(sk.v, h), m > 0.3 ? V.dot(dir, h) * 2.6 : 0); this.from = this.hand; this.hand = s; this.burst = V.add(V.mul(L, s * 3.7), V.mul(h, Math.max(0.9, f))); this.set('cross'); this.wait = 0.44; this.grace = 0.5; this.trick('cross', 'cross'); }
  // All the way around with your back to the defender, and the ball goes to the other hand
  spin(sk, dir) { const F = sk.foot, s = -this.hand; this.ahead = dir.slice(); const L = [dir[2], 0, -dir[0]]; this.burst = V.norm(V.add(dir, V.mul(L, s * 1.15))); this.side = s; this.yaw0 = F.yaw; this.from = this.hand; this.hand = s; this.speed0 = clamp(Math.hypot(sk.v[0], sk.v[2]), 2.4, 4.2); this.set('spin'); this.wait = 0.48; this.trick('spin', 'spin'); }
  // The ball goes around your back to the other hand. Hard to steal
  behind(sk, th) { const s = -this.hand, h = [Math.sin(th), 0, Math.cos(th)], L = [h[2], 0, -h[0]], f = Math.max(0.7, V.dot(sk.v, h)); this.from = this.hand; this.hand = s; this.burst = V.add(V.mul(L, s * 2.7), V.mul(h, f)); this.set('behind'); this.wait = 0.46; this.grace = 0.6; this.trick('behind', 'behind'); }
  // Somebody shook you off
  slip(hard) { if (this.has || this.act === 'oop') return; this.set(hard ? 'fall' : 'stumble'); this.wait = 0.4; }

  // ---- alley-oop: ask for the ball at the hoop, jump at the right moment, and dunk it out of the air
  mateHas() { const b = this.ball(); return !!b && !!b.o && b.o !== b.me && !b.foe; }
  // How many seconds until the lob for you is there? null = there is none
  lob() { const b = this.ball(); return b && b.F && b.k === 'lob' && b.to === b.me && !b.F.floor && !b.F.rim && !b.F.board ? { n: b.n, left: lobTime(b.p, b.v) - (this.now() - b.t) / 1000 } : null; }
  calling(sk, q, let0) {
    const L = this.lob(); this.bar = -1; if (L) { this.bar = clamp(1 - L.left / 1.3, 0, 1); this.zone = [1 - MOVE.early / 1.3, 1 - MOVE.tight / 1.3]; } if (!let0) return; const F = sk.foot, up = () => { this.set('jump'); F.vy = MOVE.jump; F.on = false; F.air = 0; this.blocked = true; this.say('hop'); };
    if (!L) { this.set(''); return; } const d = toRim(q) || 1, e = [(q[0] - HOOP[0]) / d, 0, (q[2] - HOOP[2]) / d]; if (e[2] < 0.25) { e[2] = 0.25; const l = Math.hypot(e[0], e[2]); e[0] /= l; e[2] /= l; } const z = [HOOP[0] + e[0] * 0.46, 0, HOOP[2] + e[2] * 0.46], far = Math.hypot(z[0] - q[0], z[2] - q[2]);
    if (L.left > MOVE.early || L.left < MOVE.tight || far / Math.max(0.1, L.left) > 7.5) { up(); return; } this.set('oop'); this.lobN = L.n; this.T = L.left; this.a = sk.p.slice(); this.z = outC(this.C, z); this.done = false; F.on = false; F.air = 0; this.say('takeoff');
  }
  oop(sk, dt) {
    const F = sk.foot, T = this.T, y = this.C.o[1], high = RIM + BALL + 0.03 - 1.4, b = this.ball(); if (!this.done && (!b || b.n !== this.lobN) && this.t < T) { this.set('jump'); this.blocked = true; F.vy = 0; F.on = false; return; } // somebody got to the ball first
    const k = Math.min(1, this.t / T), h = high * Math.sin(k * Math.PI * 0.5), hang = this.t > T ? 0.05 * Math.sin((this.t - T) * 11) : 0, x = lerp(this.a[0], this.z[0], k), z = lerp(this.a[2], this.z[2], k); sk.v = k < 1 ? [(x - sk.p[0]) / (dt || 1), 0, (z - sk.p[2]) / (dt || 1)] : [0, 0, 0]; sk.p = [x, y + h - hang, z]; F.vy = 0.5; F.on = false; F.air += dt; F.vis = sk.p[1]; F.spd = 0;
    if (this.t >= T && !this.done) { this.done = true; const q = inC(this.C, sk.p); this.send({ a: 'oop', n: this.lobN, p: [HOOP[0], RIM + 0.1, HOOP[2]], v: [0, -4.4, 0], w: [0, 0, 0], f: [q[0], q[2]] }); this.say('dunk', { kind: 'oop' }); this.set('hang'); this.stop = 0.075; sk.v = [0, 0, 0]; }
    const r = outC(this.C, HOOP); F.yaw = angDamp(F.yaw, Math.atan2(r[0] - sk.p[0], r[2] - sk.p[2]) || F.yaw, 16, dt); sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.u = UP.slice();
  }
  // Is somebody standing between you and the hoop?
  lane(q) { const l = toRim(q) || 1, n = [(HOOP[0] - q[0]) / l, (HOOP[2] - q[2]) / l]; return this.others().some((o) => { if (!o.foe) return false; const x = o.q[0] - q[0], z = o.q[2] - q[2], f = x * n[0] + z * n[1]; return f > 0.1 && f < l + 0.3 && Math.abs(x * n[1] - z * n[0]) < 0.5; }); }
  aim(sk, q, let0, dt) {
    const F = sk.foot, easy = this.act === 'layup', was = this.t - dt; if (was < MOVE.rise && this.t >= MOVE.rise && !this.sent) { F.on = false; F.vy = easy ? MOVE.layup : MOVE.shot; F.air = 0; this.say('jump'); }
    if (this.sent) return; this.bar = clamp((this.t / SHOT.ideal) * SHOT.bar, 0, 1); const cover = this.cover(q), half = green(this.shotAt, cover, this.speed, easy); this.zone = [(1 - half / SHOT.ideal) * SHOT.bar, (1 + half / SHOT.ideal) * SHOT.bar];
    if (let0 && this.off === null) this.off = this.t - dt * 0.5 - SHOT.ideal; if (this.t >= SHOT.late && this.off === null) this.off = SHOT.late - SHOT.ideal; if (this.off === null || this.t < 0.2) return;
    const p = this.hands ? inC(this.C, this.hands) : [q[0], q[1] + 1.4, q[2]], L = shoot(p, { off: this.off, cover, move: this.speed, easy }); this.sent = true; this.has = false; this.flash = 1.3; this.row = L.green && !easy ? this.row + 1 : L.green ? this.row : 0; /* perfect shots in a row */ this.res = { green: L.green, easy, row: this.row, off: this.off, cover, half }; this.send({ a: 'shot', p: L.p, v: L.v, w: L.w, f: [this.feet[0], this.feet[2]], g: L.green ? 1 : 0, c: cover }); this.say('release', this.res); this.set('after'); this.after = easy ? 'layup' : 'shoot';
  }
  dunk(sk, dt) {
    const F = sk.foot, y = this.C.o[1], t = this.t, { rise, float, slam, high } = DUNK; F.on = false; F.air += dt; F.spd = 0;
    if (this.act === 'hang') { // both hands or one on the ring. Then you let go and come down slowly
      sk.p = [this.z[0], y + high - sag(t), this.z[2]]; sk.v = [0, 0, 0]; F.vy = 0; if (t > DUNK.hang) { this.set('after'); this.after = 'dunk'; this.say('let go'); }
    } else {
      if (!this.has) { this.set('after'); this.after = ''; F.vy = 0; return; }
      const s = t < rise ? 0.88 * (0.7 * (t / rise) + 0.3 * smooth(0, 1, t / rise)) : lerp(0.88, 1, smooth(0, 1, (t - rise) / (slam - rise))), top = high + 0.17, h = t < rise ? top * Math.sin((t / rise) * Math.PI * 0.5) : t < float ? top + 0.015 * Math.sin(((t - rise) / (float - rise)) * Math.PI) : lerp(top, high, Math.pow(Math.min(1, (t - float) / (slam - float)), 1.6)), x = lerp(this.a[0], this.z[0], s), z = lerp(this.a[2], this.z[2], s);
      sk.v = [(x - sk.p[0]) / (dt || 1), 0, (z - sk.p[2]) / (dt || 1)]; sk.p = [x, y + h, z]; F.vy = t < rise ? 1.5 : 0; if (!this.wound && t > rise) { this.wound = true; this.say('wind up'); }
      if (t >= slam && !this.done) { this.done = true; this.has = false; this.send({ a: 'shot', p: [HOOP[0], RIM + 0.06, HOOP[2]], v: [0, -5.4, 0], w: [0, 0, 0], f: [this.feet[0], this.feet[2]], g: 2, c: 0 }); this.say('dunk', { kind: this.act }); this.set('hang'); this.stop = 0.075; sk.v = [0, 0, 0]; }
    }
    F.vis = sk.p[1]; const r = outC(this.C, HOOP); F.yaw = angDamp(F.yaw, Math.atan2(r[0] - sk.p[0], r[2] - sk.p[2]) || F.yaw, 14, dt); sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.u = UP.slice();
  }
  // The ball is gone while you were busy with it: somebody took or blocked it
  lose() { if (['shoot', 'layup', 'dunk', 'dunk2', 'windmill', 'fake', 'cross', 'back', 'pass', 'spin', 'behind'].includes(this.act)) this.set('after'); this.after = ''; this.has = false; }

  // ---- passing and defending
  pass(sk, q) {
    const F = sk.foot, up = !this.game || this.game.cl ? this.others().find((o) => o.on && !o.foe && o.act === 'call' && toRim(o.q) < MOVE.call + 0.4) : null; if (up) { this.throwLob(sk, q, up); return; } let to = null, k = 1e9; for (const o of this.others()) { if (!o.on || o.foe) continue; const l = Math.hypot(o.q[0] - q[0], o.q[2] - q[2]); if (l < 0.8 || l > 13) continue; if (l < k) { k = l; to = o; } } if (!to) { this.say('nobody'); return; }
    const p = [q[0], q[1] + 0.95, q[2]], n = 0.12 + k / 9, aim = [to.q[0] + (to.v ? to.v[0] * n : 0), 0.85, to.q[2] + (to.v ? to.v[2] * n : 0)], v = toss(p, aim, k < 3 ? 14 : 22) || toss(p, aim, 45); if (!v) return; const w = outC(this.C, to.q); F.yaw = Math.atan2(w[0] - sk.p[0], w[2] - sk.p[2]); this.set('pass'); this.has = false; this.send({ a: 'pass', p, v, w: spinBack(v, 2), to: to.id }); this.say('pass');
  }
  // High to the front of the ring, so your partner can catch it up there
  throwLob(sk, q, o) {
    const F = sk.foot, d = toRim(o.q) || 1, aim = [HOOP[0] + ((o.q[0] - HOOP[0]) / d) * 0.3, LOB, HOOP[2] + ((o.q[2] - HOOP[2]) / d) * 0.3], p = [q[0], q[1] + 1.25, q[2]]; let v = null; for (const a of [64, 70, 58, 76, 80, 84]) { v = toss(p, aim, a); if (v && lobTime(p, v) > 0.85 && lobTime(p, v) < 1.9) break; } if (!v) return;
    const w = outC(this.C, HOOP); F.yaw = Math.atan2(w[0] - sk.p[0], w[2] - sk.p[2]); this.set('pass'); this.has = false; this.send({ a: 'lob', p, v, w: spinBack(v, 2), to: o.id }); this.say('pass');
  }
  // In the air next to a shot: do your hands get to it?
  tryBlock(sk) {
    const q = inC(this.C, sk.p), hand = [q[0], q[1] + 1.32, q[2]], b = this.ball(); if (!b) return; if (b.F) { if ((b.k !== 'shot' && b.k !== 'lob') || !b.foe || (b.k === 'shot' && b.F.t > 0.45) || b.F.rim || b.F.board || b.F.v[1] < -1) return; const p = b.F.p; if (Math.hypot(p[0] - hand[0], p[2] - hand[2]) > 0.29 || p[1] - hand[1] > 0.15 || p[1] < q[1] + 0.4) return; this.swat(q, b, 0); } else { const o = this.others().find((x) => x.ball && x.foe && isDunk(x.act)); if (o && Math.hypot(o.q[0] - q[0], o.q[2] - q[2]) < 0.62 && q[1] > 0.32 && o.q[1] > 0.25 && toRim(q) < toRim(o.q) + 0.1) this.swat(q, b, 1); }
  }
  swat(q, b, d) { this.blocked = true; const l = toRim(q) || 1, s = q[0] > 0 ? 1 : -1; this.send({ a: 'block', n: b.n, d, v: [((q[0] - HOOP[0]) / l) * 2 + s * 0.8, 1.4, ((q[2] - HOOP[2]) / l) * 2.4 + 0.6] }); this.say('swat'); }
}
