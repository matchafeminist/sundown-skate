// The skater: rolling, popping, flying, grinding and falling. There is no drawing in here,
// so the same code can be tested without a screen.
import { V, clamp, lerp, damp, DEG, PI, TAU } from '../util.js';
import { FLIPS, FLIP_KEYS, GRABS, GRAB_KEYS, GRINDS, GRIND_KEYS, LIPS, LIP_KEYS, MORE, PLANT_KEYS, dirOf, nameAir } from './tricks.js';
import { FEEL } from '../world/build.js';
import { SKATE as K } from '../config.js';
import { Doll } from './doll.js';
import { walkStep, startWalk } from './walk.js';

const G = K.gravity, STEP = 1 / 120, UP = [0, 1, 0];
// How freely each ground rolls (meters per second lost every second).
const ROLL = { [FEEL.concrete]: 0.13, [FEEL.wood]: 0.11, [FEEL.metal]: 0.1, [FEEL.brick]: 0.5, [FEEL.grass]: 4.2, [FEEL.sand]: 8, [FEEL.asphalt]: 0.17, [FEEL.wall]: 0.4, [FEEL.water]: 9 };
const ease = (s) => 1 - Math.pow(1 - clamp(s), 1.25), unease = (a) => 1 - Math.pow(1 - clamp(a), 0.8);

// How high up your body the safety net looks: on the board, and on foot (0.455: a tiny bit less than STEP in walk.js, so there is no gap between the two)
const CHEST = [0.55], KNEES = [0.455, 0.9, 1.25];
export class Skater {
  constructor(world, o = {}) {
    this.world = world; this.s = world.solid; this.goofy = !!o.goofy; this.help = o.help ?? 1; this.ev = []; this.t = 0; this.boosts = K.boosts; this.boostT = 0;
    this.place(o.spawn || world.spawn || { x: 0, y: 5, z: 0, yaw: 0 });
  }
  say(k, o) { this.ev.push({ k, ...o }); }
  // Stand still on the board at a spot.
  place(q, quiet) {
    this.places = (this.places || 0) + 1;
    const h = this.s.ground(q.x, q.y + 1, q.z, 40), u = h && h.n[1] > 0.5 ? h.n : UP;
    this.p = h ? [h.x, h.y, h.z] : [q.x, q.y, q.z]; this.u = u.slice(); this.f = V.norm(V.flat([Math.sin(q.yaw), 0, Math.cos(q.yaw)], u)); this.v = [0, 0, 0];
    this.mode = 'ride'; this.feel = h ? h.feel : 0; this.lean = 0; this.crouch = 0; this.charge = 0; this.push = -1; this.slide = 0; this.lift = 0; this.pivot = null; this.sw = false; // sw: riding the other way round on purpose
    this.air = null; this.flip = null; this.grab = null; this.grind = null; this.man = null; this.stall = null; this.wall = null; this.doll = null; this.live = null;
    this.land = { t: 9, q: '', v: 0 }; this.pop = 9; this.popNose = false; this.gYaw = 0; this.gPitch = 0; this.gRoll = 0; this.want = 0; this.wantDir = ''; this.wantUp = 0; this.wantPlant = 0; this.curve = 0; this.still = 0; this.stuck = 0; this.wob = 0; this.foot = null; this.down = 0; this.held = false; this.after0 = 0; this.dirLock = 0; this.manWait = 0; this.railRest = 0; this.lastRail = null; this.skid = null; this.turnWait = 0; this.dropT = 0; this.dropArm = false;
    this.safe = [{ x: this.p[0], y: this.p[1], z: this.p[2], yaw: q.yaw }]; this.safeT = 0;
    if (!quiet) this.say('place', {});
  }
  get speed() { return V.len(this.v); }
  get along() { return V.dot(this.v, this.f); }            // + rolling forwards, - rolling backwards
  get yaw() { return Math.atan2(this.f[0], this.f[2]); }
  get right() { return V.cross(this.f, this.u); }
  get rolling() { return this.mode === 'ride'; }
  // Which way of standing this is called.
  stance(nollie) { if (this.along < -0.4) return this.sw ? 'Switch' : 'Fakie'; return nollie ? 'Nollie' : ''; }
  // + when turning left (seen from above) shows your chest first
  get chest() { return (this.goofy ? -1 : 1) * (this.along < -0.4 ? -1 : 1); }

  // ---- one picture's worth of time ---------------------------------------------------------------
  // i: { x, y (stick), ollie, nollie, grab, grind (held), taps: ['flip', 'grab', 'grind', 'nollie', 'board'] }
  step(dt, i) {
    const FREE = ['ride', 'air', 'foot'], tied = () => this.mode === 'foot' && this.foot && (this.foot.climb || this.foot.ladder), m0 = FREE.includes(this.mode) && !tied(), p0 = this.p, u0 = this.u, places = this.places; this.move(dt, i);
    // The last safety net: whatever happened in this step, your body never goes through a wall
    if (!m0 || !FREE.includes(this.mode) || tied() || this.places !== places) return;
    for (const up of this.mode === 'foot' ? KNEES : CHEST) {
      const c0 = V.mad(p0, u0, up), c = V.mad(this.p, this.u, up), d = V.sub(c, c0), l = V.len(d); if (l < 1e-4 || l > 1.6) continue;
      const w = this.s.ray(c0[0], c0[1], c0[2], d[0] / l, d[1] / l, d[2] / l, l); if (!w || Math.abs(w.g[1]) > 0.3) continue;
      this.p = p0.slice(); this.u = u0.slice(); this.f = V.norm(V.flat(this.f, this.u)); const hit = V.dot(this.v, w.g); if (hit < 0) this.v = V.mad(this.v, w.g, -hit * 1.05); if (this.mode === 'foot') this.foot.vis = this.p[1]; return;
    }
  }
  move(dt, i) {
    this.t += dt; this.i = i; let y = i.y; this.boosts = Math.min(K.boosts, this.boosts + dt / K.boostFill); this.boostT = Math.max(0, this.boostT - dt); this.boostW = Math.max(0, (this.boostW || 0) - dt);
    // Something half finished must never stop the game: then you stand up at the last safe place
    if ((this.mode === 'grind' && !this.grind) || (this.mode === 'air' && !this.air) || (this.mode === 'stall' && !this.stall) || (this.mode === 'wall' && !this.wall) || (this.mode === 'bail' && !this.doll) || (this.mode === 'foot' && !this.foot)) this.place(this.safe[this.safe.length - 1]);
    // You may keep holding W to push while you do tricks: W only counts for a trick when you press it just for that
    if (y > 0.3) { if (!this.fwd) { this.fwd = this.u[1] < 0.93 || this.mode === 'air' ? 2 : 1; this.fwdT = 0; this.meant = this.fwd === 2 || i.ollie || this.charge > 0 || !!this.man || this.mode === 'grind' || this.mode === 'stall'; } this.fwdT += dt; if (!this.meant && this.fwdT > 0.3) y = 0; } else this.fwd = 0; this.iy = y; this.dir = dirOf(i.x, y);
    if (this.mode === 'bail') return this.fallen(dt, i);
    if (this.mode === 'foot') { if (this.hoop) this.hoop.step(this, dt, i); else walkStep(this, dt, i); return; }
    for (const k of i.taps || []) this.tap(k, i);
    if (this.mode === 'foot') return;
    // hold to crouch, let go to pop
    const ground = this.mode !== 'air';
    if (i.ollie && ground) this.charge = Math.min(1, this.charge + dt / K.charge);
    if (this.held && !i.ollie) { if (ground) { if (this.charge > 0) this.jump(Math.max(0.05, this.charge)); } else if (this.mode === 'air') this.early = 0.13; }
    this.held = !!i.ollie; if (!ground) this.charge = i.ollie ? 0.0001 : 0;
    if (this.early > 0) { this.early -= dt; if (this.mode === 'ride' && this.land.t < 0.05) { this.early = 0; this.jump(0.35); } }
    if (this.mode === 'air' && !this.air.look--) { this.guess = this.predict(); this.air.look = 1; }
    const n = Math.max(1, Math.ceil(dt / STEP - 0.01)), h = dt / n;
    for (let k = 0; k < n; k++) {
      if (this.mode === 'ride') this.ride(h, i); else if (this.mode === 'air') this.fly(h, i); else if (this.mode === 'grind') this.grinding(h, i); else if (this.mode === 'stall') this.stalling(h, i); else if (this.mode === 'wall') this.walling(h, i); else break;
    }
    this.settle(dt, i);
    if (this.p[1] < this.world.floor) this.drown();
  }

  tap(k, i) {
    const m = this.mode, d = this.dir;
    if (k === 'flip') {
      if (m === 'air') this.kick(d); else if (m === 'ride' || m === 'grind' || m === 'wall') { this.jump(Math.max(0.35, this.charge), null, true); this.kick(d); this.dirLock = 0.3; } else if (m === 'stall') this.stall.deck ? this.dropOff(true, d) : this.dropIn(true, d);
    } else if (k === 'grab') {
      if (m === 'air') this.reachFor(d);
      else if (m === 'ride') { if (this.u[1] < 0.8 && this.v[1] > 1) this.wantPlant = 0.8; else this.plant(PLANT_KEYS[d] || 'boneless'); } else if (m === 'stall' && !this.stall.deck && !LIPS[this.stall.id].plant) this.setStall(d === 'd' ? 'eggplant' : 'invert');
    } else if (k === 'grind') {
      this.dropArm = m === 'ride' && this.speed < 1.6; if (this.dropArm && this.setDrop()) return;
      this.wantUp = this.want > 0 && this.wantDir === d ? 1 : 0; this.want = 0.42; this.wantDir = d;
      if (m === 'grind' && this.grind.t > 0.12) this.regrind(d); else if (m === 'ride') this.manWait = 0.0001;
    } else if (k === 'nollie') { if (m === 'ride' && !i.ollie) { if (this.speed > 1.5) this.turnWait = 0.08; else this.turnAround(); } } else if (k === 'board') { if (m === 'ride' || (m === 'stall')) this.stepOff(); } else if (k === 'boost') this.boost();
  }
  // A short, strong push. You have two, and tricks fill them up again
  boost() {
    const m = this.mode; if (this.boosts < 1 || this.boostW > 0 || (m !== 'ride' && m !== 'air' && m !== 'grind')) { if (this.boosts < 1) this.say('no boost', {}); return; }
    this.boosts -= 1; this.boostT = 0.6; this.boostW = K.boostRest; this.push = -1; if (m === 'air' && this.v[1] < 1.2) this.v = [this.v[0], this.v[1] + 0.9, this.v[2]]; this.say('boost', { v: this.speed });
  }

  // ---- rolling -------------------------------------------------------------------------------------------
  ride(h, i) {
    // S + Shift: the board goes sideways and you slide until you stand still
    const both = i.nollie && i.y < -0.4 && !this.man && !i.ollie && !this.pivot && this.u[1] > 0.8;
    if (this.turnWait > 0) { this.turnWait -= h; if (both || i.ollie) this.turnWait = 0; else if (this.turnWait <= 0) this.turnAround(); }
    if (!both) { if (this.skid && !this.skid.done && this.speed < 1.3) this.say('skidstop', { v: this.skid.v }); this.skid = null; } else if (!this.skid && this.speed > 1.5) { this.skid = { t: 0, dir: (this.goofy ? -1 : 1) * (this.along < 0 ? -1 : 1), v: this.speed, done: false }; this.turnWait = 0; this.push = -1; this.say('skid', { v: this.speed }); }
    const sk = this.skid; if (sk) sk.t += h;
    // you held the grind button before you got to the edge
    if (!i.grind) this.dropArm = false; else if (this.dropArm && this.speed < 1 && !this.man && (this.dropT -= h) <= 0) { this.dropT = 0.12; if (this.setDrop()) return undefined; }
    const s = this.s; let { p, u, f, v } = this, sp = V.dot(v, f), spd = Math.abs(sp);
    const steep = 1 - u[1], man = this.man, soft = this.feel === FEEL.grass || this.feel === FEEL.sand, pv = this.pivot;
    // turning
    const want = man ? i.x * 0.22 : i.x;
    this.lean = damp(this.lean, want, 10, h);
    let rate = this.lean * Math.min(Math.max(spd / K.turn, 2.7 * (1 - spd / 1.5)), (K.carve * (1 + steep * 1.3)) / Math.max(spd, 0.5));
    if (sk) rate *= 0.45; else if (i.y < -0.4 && spd > 3.5) rate *= 0.75;
    if (pv) { // sliding the board around half a turn
      const a = (PI * h) / 0.3 * pv.dir; pv.a += Math.abs(a); f = V.norm(V.flat(V.spin(f, u, a), u)); v = V.mul(v, 1 - 0.45 * h);
      if (pv.a >= PI) { this.pivot = null; const vt = V.len(v), sg = V.dot(v, f) < 0 ? -1 : 1; if (vt > 0.05) f = V.mul(V.norm(V.flat(v, u)), sg); this.sw = !pv.auto && sg < 0; this.say('revert', {}); }
    } else if (rate) { f = V.norm(V.flat(V.spin(f, u, -rate * h), u)); }
    // slow on a steep wall: the nose falls towards the way down
    if (!pv && steep > 0.12 && spd < 2.2) { const dn = V.flat([0, -1, 0], u), r = V.cross(f, u), k = V.dot(dn, r) * (sp >= 0 && f[1] < 0.35 ? 1 : f[1] > 0 ? -1 : 1); f = V.norm(V.flat(V.spin(f, u, -clamp(k * 1.6 * (1 - spd / 2.2), -2, 2) * h), u)); }
    // forces along the board
    if (!pv) {
      const fr = (ROLL[this.feel] ?? 0.15) * (spd < 0.05 ? 0 : 1), brake = sk ? K.skid * clamp(sk.t / 0.16) * (soft ? 0.6 : 1) : i.y < -0.4 && !man && !i.ollie && !(u[1] < 0.88 && (v[1] > 0 || i.grind || this.want > 0)) ? K.brake * (spd > 4 && Math.abs(i.x) > 0.4 ? 1.7 : 1) : 0;
      this.slide = damp(this.slide, sk ? (spd > 0.4 ? 1 : 0) : brake && spd > 4 && Math.abs(i.x) > 0.4 ? 1 : 0, sk ? 14 : 9, h);
      let a = -G * f[1]; const lose = fr + K.drag * spd * spd * (this.crouch > 0.5 ? 0.75 : 1) + brake;
      // pushing
      const canPush = !man && !i.ollie && u[1] > 0.86 && spd < K.topPush && f[1] * Math.sign(sp || 1) < 0.3;
      if (this.push < 0 && i.y > 0.45 && canPush && this.land.t > 0.25 && sp < -0.4 && !this.sw && this.help) this.turnAround(true); // pushing turns you the right way round first
      else if (this.push < 0 && i.y > 0.45 && canPush && this.land.t > 0.25) { this.push = 0; this.pushV = K.push * Math.pow(clamp(1 - spd / (K.topPush + 1.2)), 0.55) * (soft ? 1.25 : 1); this.say('push', { v: spd }); }
      if (this.push >= 0) { const q = this.push; this.push += h / K.pushTime; if (q >= 0.22 && q < 0.56 && u[1] > 0.7) { const dv = (this.pushV * h) / (0.34 * K.pushTime); sp += dv * (sp < -0.3 ? -1 : 1); if (sp < -0.4) this.sw = true; } if (this.push >= 1 || !canPush && q > 0.6) this.push = -1; }
      // pumping: curved ramps give speed back if you work with them
      if (this.curve > 0.05 && spd > 1 && spd < K.topPump && i.y > -0.4) a += Math.sign(sp) * K.pump * Math.min(1, this.curve * 2.2) * (i.y > 0.3 || i.ollie ? 1 : 0.32) * (1 - spd / K.topPump) * 1.7;
      sp += a * h; sp = sp > 0 ? Math.max(0, sp - lose * h) : Math.min(0, sp + lose * h);
      if (this.boostT > 0 && spd < 14) sp += (sp < -0.3 ? -1 : 1) * (K.boost / 0.6) * h * clamp((14 - spd) / 4);
      if (Math.abs(sp) < 0.12 && Math.abs(a) < 0.35 && this.push < 0 && !(this.boostT > 0)) sp = 0;
      if (sk && !sk.done && Math.abs(sp) < 0.15) { sk.done = true; this.say('skidstop', { v: sk.v }); }
      v = V.mul(f, sp);
    } else v = V.mad(v, V.flat([0, -G, 0], u), h);
    spd = V.len(v); const tr = spd > 0.02 ? V.mul(v, 1 / spd) : f;
    // Something hard in front of the wheels?
    if (spd > 0.05) {
      const o = V.mad(p, u, 0.075), low = s.ray(o[0], o[1], o[2], tr[0], tr[1], tr[2], 0.4 + spd * h), o2 = V.mad(p, u, 0.42), w = low || s.ray(o2[0], o2[1], o2[2], tr[0], tr[1], tr[2], 0.4 + spd * h); // the second look finds things that hang above the ground, like a car
      // along a wall: slide, do not go in
      if (w && V.dot(w.n, u) < 0.3) { const a = V.dot(w.n, tr); if (a < 0 && a >= -0.35 && w.t * -a < 0.13) { const wn = V.norm(V.flat(w.n, u)), hit = -V.dot(v, wn); if (hit > 0) { const l = V.len(v), q = V.norm(V.flat(V.mad(v, wn, hit * 1.02), u)), k = V.dot(v, f) < 0 ? -1 : 1; v = V.mul(q, l * 0.985); f = V.norm(V.flat(V.mul(q, k), u)); } } }
      if (w && V.dot(w.n, u) < 0.5 && V.dot(w.n, tr) < -0.35) {
        const wn = w.n.slice(), t = w.t, top = V.mad(V.mad(p, tr, t + 0.07), u, 0.6), d = s.ray(top[0], top[1], top[2], -u[0], -u[1], -u[2], 0.62), a2 = V.mad(p, u, 0.3), tall = s.ray(a2[0], a2[1], a2[2], tr[0], tr[1], tr[2], t + 0.14) /* a wall, even if the floor goes on behind it */, H = d && !tall && V.dot(d.n, u) > 0.7 ? 0.6 - d.t : 9;
        if (H <= 0.2 && this.help && u[1] > 0.9) { if (t < 0.3 + spd * 0.045) { if (spd < 1.4) { p = V.mad(V.mad(p, u, H + 0.01), tr, t + 0.1); this.say('bump', { v: spd }); } else { this.take(p, V.mad(V.mul(tr, spd * 0.95), u, Math.sqrt(2 * G * (H + 0.07))), u, f); this.startAir('hop'); this.say('hop', {}); return; } } } else if (t < 0.32 + spd * h) {
          const hit = -V.dot(v, wn);
          if (hit > 3.6) { this.take(p, v, u, f); return this.bail('wall', wn); }
          const back = V.flat(wn, u); v = V.mad(V.flat(v, V.norm(back)), V.norm(back), Math.min(0.9, hit * 0.25)); sp = V.dot(v, f); v = V.mul(f, sp * 0.7); if (hit > 0.7) this.say('bump', { v: hit }); this.push = -1;
        }
      }
    }
    if (u[1] > 0.95 && spd > 0.15 && spd < 4 && this.railRest <= 0 && this.want <= 0 && !i.grind) { const c = s.findRail(V.mad(p, tr, 0.12), 0.16 + spd * 0.02, (q) => q.rail.kind === 'coping' && Math.abs(q.p[1] - p[1]) < 0.12); if (c && Math.abs(V.dot(tr, c.d)) < 0.94 && this.leanIn(tr, spd)) return undefined; }
    // roll, then find the ground again
    let q = V.mad(p, v, h); const o = V.mad(q, u, 0.5), g = s.ray(o[0], o[1], o[2], -u[0], -u[1], -u[2], 0.5 + 0.13);
    if (!g) { this.take(q, v, u, f); return this.edge(i); }
    const n = g.n, turn = V.dot(n, u), vn = V.dot(v, n);
    if (g.t < 0.5 - 0.055 - spd * h * 1.2 && turn > 0.97) { // a step that is too high to roll over
      this.take(p, V.mul(v, -0.15), u, f); if (spd > 3.6) return this.bail('trip'); this.say('bump', { v: spd }); return undefined;
    }
    if (turn < 0.55 && vn < -2.4) { this.take(p, v, u, f); if (-vn > 3.6) return this.bail('wall', n); v = V.mul(v, 0.2); }
    // Does the ground fall away faster than we do? Then we fly.
    this.lift = Math.max(0, this.lift * 0.9 + vn - G * Math.max(0, u[1]) * h - 0.01);
    if (vn > 0.95 || this.lift > 0.55 || (g.t > 0.5 + 0.09 && spd > 1.2)) { this.take(q, V.mad(v, UP, -G * h), u, f); this.lift = 0; if (this.coping(i)) return undefined; this.startAir(u[1] < 0.72 ? 'lip' : 'edge'); return undefined; }
    // follow the surface without losing speed on smooth curves
    const bend = V.sub(n, u), kk = -V.dot(bend, tr) / Math.max(spd * h, 0.004); this.curve = damp(this.curve, spd > 0.3 ? clamp(kk, -2, 2) : 0, 30, h);
    f = V.norm(V.flat(f, n)); let k = spd; if (turn < 0.985) k *= lerp(1, 0.86, clamp((0.985 - turn) / 0.35)); const vt = V.flat(v, n), vl = V.len(vt); v = vl > 1e-6 ? V.mul(vt, k / vl) : [0, 0, 0];
    this.feel = g.feel; this.take([g.x, g.y, g.z], v, n, f);
    if (g.feel === FEEL.water) return this.drown();
    // your body can bump into walls too
    if (this.squeeze(0.8, 0.27) || this.bump(false)) return undefined;
    if (man) this.manual(h, i);
    // top of a ramp: grind it, stand on it, or go for air
    if (u[1] < 0.8 && v[1] > 0.2 && (this.want > 0 || i.grind || this.wantPlant > 0)) this.coping(i);
    return undefined;
  }
  take(p, v, u, f) { this.p = p; this.v = v; this.u = u; this.f = f; }
  // Push the body out of walls. True if it ended in a fall.
  squeeze(up, r) {
    const c = V.mad(this.p, this.u, up), o = c.slice(), T = this.s.push(c, r, 2); if (!T.length) return false;
    let worst = 0, wn = null; for (const q of T) { if (V.dot(q.n, this.u) > 0.6) continue; const w = -V.dot(this.v, q.n); if (w > worst) { worst = w; wn = q.n; } }
    const d = V.flat(V.sub(c, o), this.u); this.p = V.add(this.p, d);
    if (!wn) return false;
    if (worst > 4.4) { this.bail('wall', wn); return true; }
    const sp = this.speed; let v = V.mad(this.v, wn, worst * 1.02); if (this.mode === 'ride') { v = V.flat(v, this.u); const l = V.len(v); if (l > 0.3) { const a = V.dot(v, this.f) < 0 ? -1 : 1; this.f = V.norm(V.bend(this.f, V.mul(v, a / l), 0.35)); } v = V.mul(this.f, V.dot(v, this.f)); }
    this.v = v; if (worst > 1.2 && sp > 1.2) this.say('bump', { v: worst });
    return false;
  }

  // Rails are solid too. You bounce off them, or fall over them when you are fast. True if it ended in a fall
  bump(air) {
    const { p, u } = this, c = this.s.bar(V.mad(p, u, 0.24), V.mad(p, u, 1.15), 0.17, air || this.railRest > 0 ? (r) => !(r === this.lastRail && this.railRest > 0) : null); if (!c) return false;
    let n = V.flat(c.n, u); if (V.len(n) < 0.2) n = V.flat(this.outSide || V.cross(this.f, u), u); n = V.norm(n); this.p = V.mad(p, n, c.d); const hit = -V.dot(this.v, n); if (hit <= 0) return false;
    if (hit > 4) { this.bail('rail', n); return true; }
    let v = V.mad(this.v, n, hit * 1.15); if (!air) { const l = V.len(v); if (l > 0.3) { const a = V.dot(v, this.f) < 0 ? -1 : 1; this.f = V.norm(V.flat(V.bend(this.f, V.mul(v, a / l), 0.35), u)); } v = V.mul(this.f, V.dot(v, this.f)); if (hit > 1.5) this.push = -1; } this.v = v; if (hit > 0.9) this.say('bump', { v: hit, rail: 1 }); return false;
  }

  turnAround(auto) {
    if (this.pivot || this.man) return;
    const d = this.i.x > 0.2 ? -1 : this.i.x < -0.2 ? 1 : this.chest, rev = this.land.t < 0.5 && this.land.ramp;
    this.pivot = { a: 0, dir: d, auto }; this.push = -1; this.say('pivot', { v: this.speed });
    if (rev && !auto) this.trick('Revert', MORE.revert.p, 'revert');
  }
  // Rolled past an edge: drop into a ramp, or fly.
  edge(i) {
    const { p, u, v, f } = this, spd = V.len(v);
    if (this.coping(i)) return;
    if (u[1] > 0.85 && spd > 0.05 && spd < 4.2 && this.leanIn(V.mul(v, 1 / spd), spd)) return;
    this.startAir(u[1] < 0.72 ? 'lip' : 'edge');
  }

  // Slowly over the top of a ramp: lean in and drop in.
  leanIn(t, spd) {
    const { p, f } = this; t = V.norm([t[0], 0, t[2]]); const a = V.mad(V.mad(p, t, 0.6), UP, -0.4), w = this.s.ray(a[0], a[1], a[2], -t[0], -t[1], -t[2], 0.95);
    if (!w || V.dot(w.n, t) < 0.4 || w.n[1] < -0.05 || w.n[1] > 0.88) return false;
    if (w.n[1] < 0.1 && !this.s.findRail(p, 0.5, (q) => q.rail.kind === 'coping')) return false; // just a wall
    const n = w.n.slice(), sg = V.dot(f, t) < 0 ? -1 : 1, down = V.norm(V.flat(V.add([0, -1, 0], V.mul(V.flat(t, n), 0.3)), n)); if (this.man) this.endManual(true);
    this.p = [w.x, w.y, w.z]; this.u = n; this.f = V.mul(down, sg); this.v = V.mul(down, Math.max(1.9, spd)); this.feel = w.feel; this.lift = 0; this.push = -1; this.railRest = 0.3; this.land = { t: 0, q: 'clean', v: 1, ramp: true }; this.say('dropin', {}); return true;
  }

  // ---- popping ----------------------------------------------------------------------------------------------
  jump(power, plant, still) {
    if (this.stall) { if (this.stall.deck) { this.v = V.mul(this.stall.n, 1.5); this.p = V.mad(this.p, this.stall.n, 0.2); } else if (this.live) this.trick(this.live.n, this.live.p, 'stall', { id: this.stall.id, rail: this.stall.rail.id || this.stall.rail.name }); this.live = null; this.stall = null; }
    const m = this.mode, { u } = this; let v = this.v.slice(), nose = !!this.i.nollie && !plant; if (this.man && this.man.id === 'nosemanual') nose = true;
    const k = lerp(K.ollieMin, K.ollieMax, clamp(power)) * (nose ? 0.94 : 1) * (this.feel === FEEL.grass || this.feel === FEEL.sand ? 0.72 : 1) * lerp(1, 0.42, clamp((0.75 - u[1]) / 0.6)), st = this.stance(nose);
    if (m === 'grind') { this.endGrind(true); v = this.v.slice(); const r = V.cross(V.norm([v[0], 0, v[2]]), UP); v = V.mad(v, UP, k * 0.86); if (Math.abs(this.i.x) > 0.3) v = V.mad(v, r, this.i.x * 1.5); else if (this.outSide) v = V.mad(v, this.outSide, 0.25); } else if (m === 'wall') { const n = this.wall.n; v = V.mad(V.mad(v, n, 2.7), UP, k * 0.8); this.endWall(); this.trick('Wallie', MORE.wallie.p, 'wall'); } else {
      if (this.man) this.endManual(true);
      const up = u[1] < 0.6 ? V.norm(V.add(V.mul(u, 0.35), V.mul(UP, 0.75))) : V.norm(V.add(V.mul(u, 0.7), V.mul(UP, 0.5)));
      if (V.dot(v, u) < 0) v = V.flat(v, u); v = V.mad(v, up, k * (plant ? 1.12 : 1));
      if (plant && plant !== 'hippy') v = [v[0] * 0.93, v[1], v[2] * 0.93];
    }
    this.v = v; this.pop = 0; this.popNose = nose; this.push = -1; this.pivot = null; this.charge = 0;
    const lip = m === 'ride' && u[1] < 0.72 && this.v[1] > 0.5;
    this.startAir(lip ? 'lip' : m === 'grind' ? 'rail' : 'pop', st, this.i.x); this.air.plant = plant || null; this.air.popped = true;
    // Turning before the jump winds you up for a spin.
    if (still) this.air.free = false; else if (Math.abs(this.i.x) > 0.5 && !plant && m !== 'grind') { this.air.wind = -Math.sign(this.i.x); this.air.sv = this.air.wind * K.spin * 0.62; }
    this.say(plant ? 'plant' : 'pop', { v: power, nose, id: plant });
  }
  plant(id) { if (this.speed < 0.3 && id !== 'boneless') id = 'boneless'; this.jump(id === 'boneless' || id === 'fastplant' ? 0.95 : id === 'hippy' ? 0.7 : 0.75, id); if (id === 'boneless') { this.grab = { id: 'indy', t: 0, w: 1, held: true, boneless: true }; } }

  startAir(from, stance, x) {
    const f0 = this.f.slice(); if (this.man) this.endManual(false);
    this.mode = 'air'; this.lift = 0; this.pivot = null; this.skid = null; this.push = -1;
    this.air = { t: 0, spin: 0, sv: 0, wind: 0, from, flips: [], grabs: [], stance: stance ?? this.stance(false), chest: this.chest, p0: this.p.slice(), y0: this.p[1], top: this.p[1], vert: null, f0, look: 0, held: x ? Math.sign(x) : 0, free: true, plant: null, popped: false, speed: this.speed };
    if (from === 'lip') this.offTheLip();
    this.guess = this.predict();
  }
  // Leaving the top of a ramp. Come back down into it, or go over it if you hold forward.
  offTheLip() {
    const { u } = this; let v = this.v; const hn = V.norm([u[0], 0, u[2]]), out = V.dot(v, hn), over = this.fwd && (this.fwd === 2 || v[1] < 2.3);
    this.air.lipN = hn; this.air.lipY = this.p[1];
    if (over) { // over the top
      if (v[1] < 2.2) v = [v[0], 2.2, v[2]]; const need = -1.5; if (out > need) v = V.mad(v, hn, need - out); this.air.transfer = true;
    } else if (v[1] > 0.3) {
      // The time in the air decides how much drift brings you back just inside the coping.
      const T = Math.max(0.35, (2 * v[1]) / G), drift = clamp(0.32 / T, 0.12, 0.6); v = V.mad(v, hn, drift - out); this.air.vert = hn; { const r = V.cross(this.f, this.u), side = V.dot(v, r); this.air.turn = Math.abs(side) > 0.5 ? -Math.sign(side) : this.goofy ? 1 : -1; if (this.f[1] < 0) this.air.turn *= -1; this.air.auto = T > 0.42; }
      this.p = V.mad(this.p, hn, 0.03);
    }
    this.v = v;
  }

  // ---- flying ----------------------------------------------------------------------------------------------------
  predict() {
    let p = this.p, v = this.v.slice(); const h = 1 / 45, s = this.s;
    for (let k = 0; k < 150; k++) {
      const vy = v[1] - G * h, q = [p[0] + v[0] * h, p[1] + ((v[1] + vy) / 2) * h, p[2] + v[2] * h]; v[1] = vy;
      const d = V.sub(q, p), l = V.len(d), w = l > 1e-6 ? s.ray(p[0], p[1], p[2], d[0] / l, d[1] / l, d[2] / l, l) : null;
      if (w && k > 1) return { at: this.air ? this.air.t : 0, t: (k + w.t / l) * h, p: [w.x, w.y, w.z], n: w.n, feel: w.feel, v: v.slice() };
      p = q;
    }
    return null;
  }
  fly(h, i) {
    const A = this.air, s = this.s; A.t += h;
    // ---- turning your body
    const held = Math.abs(i.x) > 0.35 ? Math.sign(i.x) : 0; if (held !== A.held) { A.held = held; A.free = true; }
    const g = this.guess, left = g ? Math.max(0.02, g.t - (A.t - g.at)) : 1, canSpin = held && A.free && (A.wind || this.dirLock <= 0) && !(this.want > 0 && this.wantDir.length) && A.t > 0.05;
    if (this.magnet) A.sv *= Math.exp(-6 * h);
    else if (this.help && (!canSpin || left < 0.3)) { // finish the nearest half turn by itself
      const flat = V.flat(this.v, this.u), fast = V.len(flat); let a = Math.round(A.spin / PI) * PI - A.spin; let force = false; if (A.vert && A.auto && !A.held && !A.wind && this.i.y > -0.4 && Math.abs(A.spin) < PI * 1.05 && A.t > 0.08) { force = true; a = (Math.abs(A.sv) > 1.5 ? Math.sign(A.sv) : A.turn) * PI - A.spin; }
      if (fast > 1.2 && !A.vert) { const t = V.mul(flat, 1 / fast); a = Math.acos(clamp(V.dot(this.f, t), -1, 1)) * (Math.sign(V.dot(V.cross(this.f, t), this.u)) || 1); if (Math.abs(a) > PI / 2) a -= Math.sign(a) * PI; }
      const free = A.sv * (canSpin ? left : Math.min(left, 0.28)), can = K.spin * 1.25 * Math.max(0, left - 0.03) + 0.3; let e = force ? a : a + Math.round((free - a) / PI) * PI; if (!Number.isFinite(e)) e = 0; for (let q = 0; q < 12 && Math.abs(e) > can && Math.abs(e) > PI / 2; q++) { e -= Math.sign(e) * PI; force = false; }
      const need = clamp(e / (force ? Math.max(0.1, left * 0.72) : Math.max(0.07, Math.min(left * 0.75, 0.24))), -K.spin * 1.3, K.spin * 1.3); A.sv += clamp(need - A.sv, -K.spinUp * 1.8 * h, K.spinUp * 1.8 * h);
    } else if (canSpin) A.sv += clamp(-held * K.spin * (A.vert ? 1.4 : 1) * (this.grab ? 0.92 : 1) - A.sv, -K.spinUp * h, K.spinUp * h); else A.sv *= Math.exp(-1.2 * h);
    const da = A.sv * h; A.spin += da; let f = V.spin(this.f, this.u, da), u = this.u;
    if (A.vert && this.fwd === 2 && A.t < 0.4 && !A.transfer) { A.transfer = true; const hn = A.vert; A.vert = null; this.v = V.mad(this.v, hn, -1.6 - V.dot(this.v, hn)); if (this.v[1] < 1.5) this.v[1] = 1.5; this.guess = this.predict(); }
    // ---- lean towards the way the ground will be
    if (g && A.t > 0.06) { const k = 1 - Math.exp(-h * clamp(3.2 / Math.max(left, 0.1), 2, 16)); let to = g.n; if (to[1] < -0.1 || this.isWall(to, g.v)) to = UP; u = V.bend(u, to, k); } else if (!A.vert) u = V.bend(u, UP, 1 - Math.exp(-h * 1.5));
    f = V.norm(V.flat(f, u));
    // ---- board tricks
    if (this.flip) this.flipping(h, left);
    if (this.grab) this.grabbing(h, i, left);
    // ---- rails pull you in a little when you ask for one
    this.magnet = false; let v = [this.v[0], this.v[1] - G * h, this.v[2]]; if (this.boostT > 0) { const l = Math.hypot(v[0], v[2]), d = l > 0.5 ? [v[0] / l, 0, v[2] / l] : [this.f[0], 0, this.f[2]]; if (l < 14 && !A.vert) v = V.mad(v, d, (K.boost / 0.6) * 0.6 * h); }
    if ((this.want > 0 || i.grind) && this.railRest <= 0 && !(this.flip && this.flip.s < 0.55)) { const r = this.tryRail(h, v); if (r === true) return undefined; if (r) v = r; }
    const p0 = this.p, p = [p0[0] + v[0] * h, p0[1] + ((this.v[1] + v[1]) / 2) * h, p0[2] + v[2] * h]; this.v = v; this.f = f; this.u = u; A.top = Math.max(A.top, p[1]);
    // ---- landing. Look from a little above the old spot down to the new one.
    const a = V.mad(p0, u, 0.42), d = V.sub(V.mad(p, u, -0.01), a), l = V.len(d), w = s.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l);
    if (w && V.dot(v, w.n) < 0.3 && (A.t > 0.045 || V.dot(v, w.n) < -0.6)) { const n = w.n.slice(), feel = w.feel, at = [w.x, w.y, w.z]; 
      if (this.isWall(n, v)) { // a wall, not a ramp
        if ((this.want > 0 || i.grind) && this.wallOn(n, at)) return undefined;
        const hit = -V.dot(v, n); this.p = V.mad(at, n, 0.02); if (hit > 4.2) return this.bail('wall', n); this.v = V.mad(v, n, hit * 1.1); if (hit > 1) this.say('bump', { v: hit }); return undefined;
      }
      return this.touchDown(at, n, feel);
    }
    this.p = p;
    if (this.squeeze(0.75, 0.25) || (!(this.want > 0 || i.grind) && this.bump(true))) return undefined;
    if ((this.want > 0 || i.grind) && A.t > 0.08) this.feelWall();
    if (A.vert && this.v[1] < 0.6 && (this.want > 0 || i.grind || this.wantPlant > 0) && this.p[1] < A.lipY + 0.5) this.coping(i);
    return undefined;
  }
  // Too steep to land on? Dropping down along a steep ramp is fine, flying straight into it is not.
  isWall(n, v) { return n[1] < 0.35 && !this.air.vert && (v[1] > -0.62 * V.len(v) || -(v[0] * n[0] + v[2] * n[2]) > 4 * Math.hypot(n[0], n[2])); }
  kick(d) {
    const F = this.flip, id = FLIP_KEYS[d] || 'kickflip'; if (!(this.air.wind && this.air.held)) this.dirLock = 0.24;
    if (this.grab && !this.grab.boneless) return; if (this.air.held) this.air.free = this.air.wind ? this.air.free : false;
    if (F) {
      const up = FLIPS[F.id].up; if (!up || F.s > 0.8 || (d !== F.d && d !== '')) return;
      const a = ease(F.s), T = FLIPS[up], from = FLIPS[F.id], full = Math.max(Math.abs(from.roll), Math.abs(from.yaw), Math.abs(from.wrap || 0)), now = Math.max(Math.abs(T.roll), Math.abs(T.yaw), Math.abs(T.wrap || 0));
      F.r0 += (from.roll - T.roll) * a * 0; F.id = up; F.s = clamp(unease((a * full) / now), 0, 0.95); this.air.flips[this.air.flips.length - 1].id = up; this.say('flip', { id: up }); return;
    }
    this.flip = { id, d, s: 0, r0: 0, t: 0 }; this.air.flips.push({ id, late: this.air.t > 0.3 && this.v[1] < -0.3 }); this.say('flip', { id });
  }
  flipping(h, left) {
    const F = this.flip, T = FLIPS[F.id]; F.t += h; let k = 1; const need = (1 - F.s) * T.t;
    if (this.help && need > left - 0.05 && F.s > 0.3) k = Math.min(1.45, need / Math.max(0.05, left - 0.05)); // hurry up a bit if the ground is close
    F.s += (h / T.t) * k; if (F.s >= 1) { this.flip = null; this.say('catch', {}); if (this.i.grab && this.wantGrab) this.reachFor(this.dir); }
  }
  reachFor(d) {
    const id = GRAB_KEYS[d] || 'indy'; this.dirLock = 0.24; if (this.air.held) this.air.free = this.air.wind ? this.air.free : false;
    if (this.flip) { this.wantGrab = true; return; } this.wantGrab = false;
    if (this.grab) { const up = GRABS[this.grab.id].up; if (up && !this.grab.held) { this.grab.id = up; this.grab.held = true; } else if (this.grab.id !== id) { this.grab.id = id; this.grab.held = true; } } else this.grab = { id, t: 0, w: 0, held: true };
    const L = this.air.grabs, last = L[L.length - 1]; if (last && last.live) last.id = this.grab.id; else L.push({ id: this.grab.id, t: 0, live: true }); this.say('grab', { id: this.grab.id });
  }
  grabbing(h, i, left) {
    const g = this.grab; if (g.boneless) { g.t += h; g.w = g.t < 0.16 ? 1 : Math.max(0, g.w - h * 7); if (g.w <= 0) this.grab = null; return; }
    if (!i.grab) g.held = false; if (this.help && left < 0.17) g.held = false;
    g.w = clamp(g.w + (g.held ? h / 0.13 : -h / 0.13)); if (g.w > 0.6) { g.t += h; const L = this.air.grabs; if (L.length) L[L.length - 1].t += h; }
    if (g.w <= 0 && !g.held) { this.grab = null; const L = this.air.grabs; if (L.length) L[L.length - 1].live = false; }
  }

  touchDown(at, n, feel) {
    const A = this.air, v = this.v, hard = -V.dot(v, n), up = V.dot(this.u, n), vt = V.flat(v, n), sp = V.len(vt);
    this.p = at; this.u = n; this.feel = feel; if (feel === FEEL.water) return this.drown();
    let f = V.norm(V.flat(this.f, n)); const strict = this.help ? 1 : 0.75;
    // Reasons to fall
    const unfinished = this.flip && this.flip.s < (this.help ? 0.8 : 0.9), t = sp > 0.01 ? V.mul(vt, 1 / sp) : f, c = V.dot(f, t), off = Math.acos(clamp(Math.abs(c), 0, 1)) / DEG;
    if (feel === FEEL.wall && n[1] < 0.5) return this.bail('wall', n);
    if (unfinished) return this.bail('flip'); if (hard > K.slam) return this.bail('hard'); if (up < 0.42) return this.bail('tilt'); if (sp > 2.4 && off > K.okAngle * strict) return this.bail('sideways');
    if (this.grab && this.grab.w > 0.75 && !this.grab.boneless && (!this.help || hard > 4)) return this.bail('grab');
    const messy = hard > K.sketchy || (sp > 2 && off > K.cleanAngle * strict) || up < 0.7 || (this.flip && this.flip.s < 0.95) || (this.grab && this.grab.w > 0.5 && !this.grab.boneless);
    // Roll on in the direction the board points.
    const back = c < 0 ? -1 : 1; if (sp > 0.4) f = V.mul(V.norm(V.lerp(f, V.mul(t, back), off < 60 ? 1 : 0)), 1);
    let keep = messy ? 0.8 : 1; if (hard > 5.5) keep *= 1 - (hard - 5.5) * 0.03; this.f = V.norm(V.flat(f, n)); this.v = V.mul(this.f, sp * keep * back); this.sw = back < 0 && A.stance === 'Switch' && Math.round(Math.abs(A.spin) / PI) % 2 === 0;
    const ramp = n[1] < 0.93, air = A.top - Math.max(A.y0, at[1]);
    this.mode = 'ride'; this.lift = 0; this.curve = 0; this.flip = null; this.grab = null; this.wantGrab = false; this.pivot = null;
    this.land = { t: 0, q: messy ? 'sketchy' : 'clean', v: hard, ramp }; this.wob = messy ? 1 : 0; this.score(A, messy, at); this.air = null; this.magnet = false;
    this.say('land', { q: this.land.q, v: hard, h: air, feel });
    if (this.i.grind && !ramp) this.manWait = 0.0001;
    return undefined;
  }
  // What was that jump called, and what is it worth?
  score(A, messy, at, toRail) {
    const spin = (A.spin / DEG), turns = Math.round(Math.abs(spin) / 180), hi = A.vert ? Math.max(0, A.top - A.lipY) : 0, plain = !A.flips.length && !A.grabs.length && !A.plant, dist = A.p0 ? Math.hypot((at || this.p)[0] - A.p0[0], (at || this.p)[2] - A.p0[2]) : 0;
    if (plain && (toRail || (!A.popped && !A.vert && !A.transfer) || (turns === 0 && !A.popped && hi < 0.25))) { if (!(turns && A.t > 0.35)) return; }
    if (plain && A.vert && hi < 0.12) return;
    const a = nameAir({ flips: A.flips, grabs: A.grabs.filter((g) => g.t > 0.1), spin, fs: spin * A.chest > 0, stance: A.stance, h: hi, plant: A.plant, vert: !!A.vert, transfer: A.transfer });
    this.trick(a.n, a.p * (messy ? 0.5 : 1), 'air', { messy, h: hi, dist, flips: A.flips.map((f) => f.id), grabs: A.grabs.filter((g) => g.t > 0.1).map((g) => g.id), spin: turns * 180, stance: A.stance, plant: A.plant || '', vert: !!A.vert, over: !!A.transfer });
  }
  trick(n, p, kind, o) { this.say('trick', { n, p: Math.round(p / 5) * 5, kind, ...o }); }

  // ---- grinding --------------------------------------------------------------------------------------------------------
  tryRail(h, v) {
    const R = this.help ? K.railReach : K.railReach * 0.6, p = V.mad(this.p, this.u, 0.05), A = this.air, hv = Math.hypot(v[0], v[2]);
    const ok = (c) => { if (c.rail === this.lastRail && this.railRest > 0) return false; const a = Math.abs(v[0] * c.d[0] + v[2] * c.d[2]) / Math.max(hv, 0.5), dy = p[1] - c.p[1]; return hv * a > 0.9 && a > 0.42 && dy > -0.2 && !(A.vert && c.rail.kind !== 'coping'); };
    const c = this.s.findRail(p, R, ok);
    if (c) {
      const dy = p[1] - c.p[1], dx = Math.hypot(p[0] - c.p[0], p[2] - c.p[2]);
      if (dy < 0.3 && dy > -0.2 && dx < R * 0.8 && v[1] < 1.4 && (dy < 0.14 || v[1] < 0.2)) { this.lock(c); return true; }
    }
    if (!this.help) return null;
    // Steer a little towards the rail we are about to pass.
    const g = this.guess ? Math.min(0.6, this.guess.t) : 0.4; let best = null;
    for (let t = 0.05; t < g; t += 0.07) { const q = [p[0] + v[0] * t, p[1] + v[1] * t - 0.5 * G * t * t, p[2] + v[2] * t], r = this.s.findRail(q, 0.95, ok); if (r && q[1] - r.p[1] > -0.15 && v[1] - G * t < 0.5) { const D = Math.hypot(q[0] - r.p[0], q[2] - r.p[2]); if (!best || r.D < best.D) best = { D: r.D, t, dx: r.p[0] - q[0], dz: r.p[2] - q[2], far: D }; } }
    if (!best) return null;
    this.magnet = true; const k = clamp(1 / Math.max(0.08, best.t), 0, 9), a = 15 * h, wx = clamp(best.dx * k, -a, a), wz = clamp(best.dz * k, -a, a); return [v[0] + wx, v[1], v[2] + wz];
  }
  lock(c) {
    if (this.man) this.endManual(true);
    const { rail: r, d } = c, v = this.v, al = V.dot(v, d), dir = al < 0 ? -1 : 1, tr = V.mul(d, dir), hv = Math.hypot(v[0], v[2]), A = this.air || { flips: [], grabs: [], spin: 0, t: 0, chest: this.chest, stance: '' };
    const right = V.norm(V.cross(tr, UP)), sd = V.dot(V.sub(c.p, this.p), right), lat = V.dot(v, right), side = Math.abs(sd) > 0.05 ? Math.sign(sd) : lat ? Math.sign(lat) : 1;
    // Turned sideways on purpose? Then it is a slide.
    const fl = V.norm([this.f[0], 0, this.f[2]]), cs = V.dot(fl, V.norm([tr[0], 0, tr[2]])), sn = V.dot(fl, right); let id = GRIND_KEYS[this.wantDir || this.dir] || 'fifty';
    if (Math.abs(cs) < 0.55 && !this.wantDir) id = sn * side > 0 ? 'boardslide' : 'lipslide'; if (this.wantUp && GRINDS[id].up) id = GRINDS[id].up;
    if (r.kind === 'rail' && Math.abs(lat) > hv * 0.4 && !this.wantDir) id = Math.sign(lat) === side ? 'boardslide' : 'lipslide';
    if (this.flip && this.flip.s < 0.55) return this.bail('flip');
    if (this.air) this.score(this.air, false, null, true);
    const back = V.dot(this.f, tr) < -0.2 ? -1 : 1, u = V.norm(V.flat(UP, d));
    this.mode = 'grind'; this.flip = null; this.grab = null; this.air = null; this.want = 0; this.wantUp = 0; this.magnet = false; this.push = -1;
    const fs = side * (this.goofy ? -1 : 1) * back > 0, first = Math.sign(Math.random() - 0.5) || 1;
    this.grind = { rail: r, s: c.s, dir, id, side, back, fs, t: 0, bal: 0.08 * first, bv: 0.25 * first, sp: Math.max(1.4, Math.abs(al) * 0.55 + hv * 0.45), len: 0, n: 0, stance: back < 0 ? 'Switch' : '' };
    this.f = V.mul(tr, back); this.u = u; this.v = V.mul(tr, this.grind.sp); this.p = V.mad(c.p, u, r.r); this.outSide = r.out && r.kind === 'ledge' ? r.out : V.mul(right, -side);
    this.live = this.liveGrind(); this.say('grind', { id, kind: r.kind, feel: r.feel, v: this.grind.sp, name: r.name, rail: r.id || r.name });
    return true;
  }
  grindName() { const g = this.grind, T = GRINDS[g.id]; return `${g.stance ? g.stance + ' ' : ''}${g.fs ? 'Frontside' : 'Backside'} ${T.n}`; }
  liveGrind() { const g = this.grind; return { n: this.grindName(), p: GRINDS[g.id].p * (g.stance ? 1.2 : 1) + g.len * 14, bal: g.bal, k: 'grind' }; }
  regrind(d) { const g = this.grind; let id = GRIND_KEYS[d] || 'fifty'; if (this.wantUp && GRINDS[id].up) id = GRINDS[id].up; if (id === g.id) return; this.trick(this.live.n, this.live.p, 'grind', { len: g.len, rail: g.rail.id || '', name: g.rail.name || '', id: g.id }); g.id = id; g.len = 0; g.n++; g.t = 0.13; g.bv += (Math.random() - 0.5) * 0.9; this.live = this.liveGrind(); this.say('switch', { id }); }
  // Staying up gets harder the longer it lasts.
  tip(o, h, x, hard) {
    const k = K.balance * hard, far = Math.abs(o.bal), back = x * o.bal < 0, H = this.help; o.t += h;
    // Leaning back to the middle calms you down, so one long press does not throw you over to the other side
    const grow = Math.min(2.3, 0.55 + o.t * 0.22) * k, push = x * 7.4 * (back ? Math.min(1, (H ? 0.3 : 0.5) + far * 1.2) : H ? 0.45 : 0.75);
    o.bv += (o.bal * 4.6 * grow + Math.sin(this.t * 2.3 + o.t * 3.1) * 0.5 * k + push) * h; o.bv *= Math.exp(-1.35 * h); if (back && o.bal * o.bv < 0) o.bv *= Math.exp(-(H ? 12 : 6) * h * (1 - clamp(far / 0.55))); if (H && far > 0.62 && !x) o.bv *= Math.exp(-1.2 * h); o.bal += o.bv * h; return Math.abs(o.bal) > 1;
  }
  grinding(h, i) {
    const g = this.grind, r = g.rail, T = GRINDS[g.id], a = this.s.along(r, g.s), t = V.mul(a.d, g.dir), slide = T.h === 'd';
    const fr = (r.kind === 'ledge' ? (slide ? 1.0 : 0.8) : slide ? 0.55 : 0.4) * (g.sp < 2 ? 1.5 : 1); g.sp += -G * t[1] * h - Math.max(0, fr) * h; if (this.boostT > 0) g.sp += (K.boost / 0.6) * 0.8 * h; g.sp = Math.min(g.sp, 15);
    g.s += g.sp * g.dir * h; g.len += g.sp * h; g.t += 0; const lim = r.closed ? null : g.s < 0 || g.s > r.len, e = this.s.along(r, r.closed ? g.s : clamp(g.s, 0, r.len)), tr = V.mul(e.d, g.dir);
    this.u = V.norm(V.lerp(this.u, V.norm(V.flat(UP, e.d)), 1 - Math.exp(-14 * h))); this.f = V.norm(V.flat(V.mul(tr, g.back), this.u)); this.v = V.mul(tr, g.sp); this.p = V.mad(e.p, this.u, r.r);
    this.live = this.liveGrind();
    if (lim) { this.endGrind(); return; }
    if (g.sp < 0.45) { this.endGrind(); this.v = V.add(V.mul(this.outSide, 0.9), [0, 1.3, 0]); return; }
    if (this.tip(g, h, i.x, T.bal * (r.easy ? 1 - r.easy : 1))) { if (g.t < 0.5 && this.help) g.bal = Math.sign(g.bal) * 0.9; else { const sd = Math.sign(g.bal); this.v = V.mad(this.v, V.norm(V.cross(tr, UP)), sd * 1.6); this.lastRail = r; this.railRest = 0.6; this.live = null; this.grind = null; this.mode = 'air'; this.startAir('rail'); this.bail('balance'); return; } }
    // your body must not go through walls next to the rail
    const c = V.mad(this.p, this.u, 0.85); for (const q of this.s.push(c, 0.2, 1)) { const w = -V.dot(this.v, q.n); if (w > 3) { this.bail('wall', q.n); return; } }
  }
  endGrind(jump) {
    const g = this.grind, v = this.v.slice(); this.trick(this.live.n, this.live.p, 'grind', { len: g.len, rail: g.rail.id || '', name: g.rail.name || '', id: g.id }); this.live = null; this.lastRail = g.rail; this.railRest = 0.32; this.grind = null; this.say('off', {});
    this.v = v; if (!jump) { this.startAir('rail', g.stance); this.v = V.mad(V.mad(v, UP, 0.55), this.outSide, 0.12); this.guess = this.predict(); }
  }

  // ---- standing on the coping ------------------------------------------------------------------------------------------------
  coping(i) {
    const { p, v, u } = this; if (!(this.want > 0 || i.grind || this.wantPlant > 0) || this.railRest > 0) return false;
    const c = this.s.findRail(V.mad(p, u, 0.05), 0.72, (q) => q.rail.kind === 'coping'); if (!c || (this.mode === 'ride' && v[1] > 0 && (c.p[1] - p[1]) > 0.1 + v[1] * 0.05)) return false;
    const al = Math.abs(V.dot(v, c.d)); if (al > 1.5 && !(this.wantPlant > 0)) { this.lock(c); return true; }
    if (Math.abs(v[1]) > 5.5) return false; if (this.man) this.endManual(true);
    const hn = u[1] < 0.9 ? V.norm([u[0], 0, u[2]]) : V.norm(V.flat(V.mul(v, 1), UP)); if (this.air) this.score(this.air, false, null, true);
    this.mode = 'stall'; this.air = null; this.flip = null; this.grab = null; this.push = -1; this.pivot = null; this.stall = { rail: c.rail, s: c.s, n: hn, t: 0, id: 'axle', bal: 0.05, bv: 0.2, back: v[1] < 0 ? -1 : 1, slip: V.dot(v, c.d) * 0.5, go: false }; this.p = c.p.slice(); this.v = [0, 0, 0];
    this.setStall(this.wantPlant > 0 ? (this.dir === 'd' ? 'eggplant' : 'invert') : LIP_KEYS[this.wantDir || this.dir] || 'axle'); this.want = 0; this.wantPlant = 0; return true;
  }
  setStall(id) { const s = this.stall; s.id = id; s.t = 0; s.n = s.n || UP; this.live = { n: LIPS[id].n, p: LIPS[id].p, k: 'stall', bal: 0 }; this.say('stall', { id, rail: s.rail.id || s.rail.name }); }
  stalling(h, i) {
    if (this.stall.deck) return this.atEdge(h, i);
    const s = this.stall, T = LIPS[s.id]; s.t += h; s.slip *= Math.exp(-5 * h); s.s += s.slip * h; const a = this.s.along(s.rail, s.rail.closed ? s.s : clamp(s.s, 0, s.rail.len)); this.p = a.p; this.u = UP.slice(); this.f = V.mul(s.n, -s.back); this.v = [0, 0, 0];
    const min = T.plant ? 0.85 : 0.32, max = T.plant ? 1.5 : 2.6, on = T.plant ? i.grab : i.grind; this.live = { n: T.n, p: T.p + Math.max(0, s.t - 0.4) * 60, k: 'stall', bal: T.plant ? 0 : s.bal };
    if (!T.plant && this.tip(s, h * 0.5, i.x, 0.9)) { this.live = null; this.stall = null; this.startAir('edge'); this.v = V.mul(s.n, 1.6); this.bail('balance'); return; }
    if (s.t > max || (s.t > min && !on)) this.dropIn();
  }
  dropIn(pop, d) {
    const s = this.stall, T = LIPS[s.id]; this.trick(this.live.n, this.live.p, 'stall', { id: s.id, rail: s.rail.id || s.rail.name }); this.live = null; this.stall = null; this.railRest = 0.5; this.lastRail = s.rail;
    const a = V.mad(V.mad(this.p, s.n, 0.55), UP, -0.4), w = this.s.ray(a[0], a[1], a[2], -s.n[0], 0, -s.n[2], 1.1);
    if (pop || !w || w.n[1] > 0.95) { this.mode = 'ride'; this.u = UP.slice(); this.v = V.mul(s.n, 0.8); this.f = V.mul(s.n, T.out * s.back); this.charge = 0.6; this.jump(0.7); if (pop) this.kick(d); return; }
    const n = w.n.slice(), dn = V.norm(V.flat([0, -1, 0], n)); this.mode = 'ride'; this.p = [w.x, w.y, w.z]; this.u = n; this.f = V.mul(dn, T.out * s.back); this.v = V.mul(dn, 2.1); this.sw = false; this.feel = w.feel; this.land = { t: 0, q: 'clean', v: 1, ramp: true }; this.lift = 0; this.say('dropin', {});
  }

  // ---- dropping in from the top --------------------------------------------------------------------------------------------------
  // The closest edge around you: the top of a ramp, a ledge, a wall. Gives back where it is, which way is out and what is below
  findEdge() {
    const { p, u, s } = this; if (u[1] < 0.93 || this.feel === FEEL.grass || this.feel === FEEL.sand || this.feel === FEEL.water) return null;
    const go = V.dot(this.v, this.f) < -0.2 ? -1 : 1, h = V.norm([this.f[0] * go, 0, this.f[2] * go]), N = 24, D = (a) => [Math.sin(a), 0, Math.cos(a)];
    // how far is it that way? 9 = no edge there
    const reach = (a) => {
      const d = D(a), at = (r, y) => { const q = s.ground(p[0] + d[0] * r, y + 0.25, p[2] + d[2] * r, 0.38); return !q || (q.n[1] < 0.95 && V.dot(q.n, d) > 0) ? 1 : q.n[1] < 0.95 || q.y > y + 0.09 ? null : q; };
      let y = p[1], r0 = 0; for (let r = 0.1; r < 1.2; r += 0.1) { const q = at(r, y); if (!q) return [9, y]; if (q !== 1) { y = q.y; r0 = r; continue; } let r1 = r; for (let k = 0; k < 6; k++) { const m = (r0 + r1) / 2, g = at(m, y); if (g && g !== 1) { r0 = m; y = g.y; } else r1 = m; } return [r1, y]; } return [9, y];
    };
    const R = []; for (let k = 0; k < N; k++) R.push(reach((k * TAU) / N)[0]); let best = null, b = 9;
    for (let k = 0; k < N; k++) { if (R[k] > 2 || R[k] > R[(k + 1) % N] || R[k] > R[(k + N - 1) % N]) continue; const c = R[k] + 0.45 * (1 - V.dot(D((k * TAU) / N), h)); if (c < b) { b = c; best = (k * TAU) / N; } }
    if (best === null) return null; for (let w = PI / 24; w > 0.01; w /= 2) { const l = reach(best - w)[0], m = reach(best)[0], r = reach(best + w)[0]; if (l < m && l <= r) best -= w; else if (r < m) best += w; }
    const [r, y] = reach(best), n = D(best), e = [p[0] + n[0] * r, y, p[2] + n[2] * r]; if (r > 2) return null;
    // room for you and the board? No wall, fence or handrail in the way
    if (s.ray(p[0], p[1] + 0.35, p[2], n[0], 0, n[2], r + 0.85) || s.ray(p[0], p[1] + 1.1, p[2], n[0], 0, n[2], r + 0.7) || s.bar([e[0], y + 0.25, e[2]], [e[0], y + 1.2, e[2]], 0.2)) return null;
    const a = V.mad(V.mad(e, n, 0.6), UP, -0.4), copy = (c) => c && { x: c.x, y: c.y, z: c.z, n: c.n.slice(), feel: c.feel }, w = copy(s.ray(a[0], a[1], a[2], -n[0], 0, -n[2], 0.95)), o = V.mad(e, n, 0.35), q = copy(s.ground(o[0], y + 0.1, o[2], 40));
    if (w && V.dot(w.n, n) > 0.4 && w.n[1] > -0.05 && w.n[1] < 0.9 && w.feel !== FEEL.water && (w.n[1] > 0.1 || s.findRail(e, 0.5, (c) => c.rail.kind === 'coping'))) return { n, e, w: { p: [w.x, w.y, w.z], n: w.n.slice(), feel: w.feel }, h: 0 };
    if (!q || q.feel === FEEL.water || (this.world.keepOut && this.world.keepOut(q.x, q.y, q.z))) return null;
    if (y - q.y < 0.6 && q.n[1] < 0.96 && V.dot(q.n, n) > 0.2) return { n, e, w: { p: [q.x, q.y, q.z], n: q.n.slice(), feel: q.feel }, h: 0 };
    const fall = y - q.y; if (fall < 0.14) return null;
    // and room to land in
    return s.ray(o[0], q.y + 0.5, o[2], n[0], 0, n[2], 0.7 + 1.9 * Math.sqrt((2 * fall) / G)) ? null : { n, e, w: null, h: fall };
  }
  // Put the tail on the edge. The rest of the board hangs over it. Let go of the button to drop in
  setDrop() {
    const E = this.findEdge(); if (!E) return false; if (this.man) this.endManual(true);
    this.mode = 'stall'; this.push = -1; this.pivot = null; this.skid = null; this.manWait = 0; this.want = 0; this.dropArm = false; this.live = null; this.charge = 0; this.slide = 0;
    this.stall = { deck: true, rail: null, s: 0, id: 'tail', n: E.n, t: 0, bal: 0, bv: 0, back: 1, slip: 0, E, from: this.p.slice(), lean: 0 }; this.v = [0, 0, 0]; this.say('setdrop', { ramp: !!E.w }); return true;
  }
  atEdge(h, i) {
    const s = this.stall, E = s.E, k = clamp(s.t / 0.26), q = k * k * (3 - 2 * k); s.t += h; this.p = V.mad(V.lerp(s.from, E.e, q), UP, Math.sin(q * PI) * 0.07); this.u = UP.slice(); this.f = E.n.slice(); this.v = [0, 0, 0];
    if (s.t < 0.36) return; if (!s.lean) { if (i.y < -0.4) { if (!i.grind) { this.stall = null; this.mode = 'ride'; this.p = V.mad(E.e, E.n, -0.45); const g = this.s.ground(this.p[0], this.p[1] + 0.3, this.p[2], 0.6); if (g) { this.p = [g.x, g.y, g.z]; this.u = g.n.slice(); this.f = V.norm(V.flat(E.n, this.u)); } } return; } if (i.grind && !(i.y > 0.5) || i.ollie) return; }
    // lean on the front foot: the board tips over the edge
    s.lean = Math.min(1, s.lean + h / 0.22); const deg = E.w ? Math.min(84, Math.acos(clamp(E.w.n[1], 0, 1)) / DEG) : 26; this.gPitch = -(LIPS.tail.pitch + deg) * s.lean * s.lean; if (s.lean >= 1) this.dropOff();
  }
  dropOff(pop, d) {
    const s = this.stall, { E } = s, n = E.n; if (s.t < 0.26) return; if (pop) { this.jump(0.7, null, true); this.kick(d); return; }
    this.stall = null; this.live = null; this.railRest = 0.5; this.lift = 0; this.sw = false; this.trick('Drop In', MORE.dropin.p + Math.min(3, E.h) * 30, 'dropin'); this.say('dropin', { h: E.h });
    if (E.w) { const w = E.w, dn = V.norm(V.flat(V.add([0, -1, 0], V.mul(n, 0.3)), w.n)); this.mode = 'ride'; this.p = w.p.slice(); this.u = w.n.slice(); this.f = dn; this.v = V.mul(dn, 2.3); this.feel = w.feel; this.gPitch = 0; this.land = { t: 0, q: 'clean', v: 1.5, ramp: true }; return; }
    this.gPitch = -26; this.p = V.mad(E.e, n, 0.36); this.u = UP.slice(); this.f = n.slice(); this.v = V.mad([0, -0.4, 0], n, 1.9); this.startAir('edge', '');
  }

  // ---- walls -------------------------------------------------------------------------------------------------------------------
  feelWall() { const { v, p } = this, hv = [v[0], 0, v[2]], l = V.len(hv); if (l < 2.6) return; const o = V.mad(p, UP, 0.25), r = V.cross(V.mul(hv, 1 / l), UP); for (const d of [r, V.mul(r, -1), V.mul(hv, 1 / l)]) { const w = this.s.ray(o[0], o[1], o[2], d[0], d[1], d[2], 0.42); if (w && Math.abs(w.n[1]) < 0.3 && this.wallOn(w.n.slice(), [w.x, w.y, w.z])) return; } }
  wallOn(n, at) {
    const v = this.v, hv = [v[0], 0, v[2]], sp = V.len(hv), hn = V.norm([n[0], 0, n[2]]), into = -V.dot(hv, hn); if (sp < 2.6 || into < -0.6 || into > sp * 0.86 || this.railRest > 0 || (this.flip && this.flip.s < 0.6) || this.air.walled) return false;
    if (this.air) this.score(this.air, false, null, true); const t = V.norm(V.flat(hv, hn)), sg = V.dot(this.f, t) < 0 ? -1 : 1;
    this.mode = 'wall'; this.wall = { n: hn, t: 0, sp: Math.max(2.4, sp * 0.9), vy: Math.min(2.4, Math.max(v[1], 0) * 0.5 + 1.0), d: t, len: 0 }; this.p = V.mad(at, hn, 0.01); this.u = hn; this.f = V.mul(t, sg); this.air = null; this.flip = null; this.grab = null; this.want = 0; this.live = { n: 'Wallride', p: MORE.wallride.p, k: 'wall', bal: 0 }; this.say('wall', {}); return true;
  }
  walling(h, i) {
    const w = this.wall; w.t += h; w.sp = Math.max(0, w.sp - 1.1 * h); w.vy -= G * 0.42 * h; const v = V.add(V.mul(w.d, w.sp), [0, w.vy, 0]), q = V.mad(this.p, v, h), o = V.mad(q, w.n, 0.4), r = this.s.ray(o[0], o[1], o[2], -w.n[0], 0, -w.n[2], 0.55); w.len += w.sp * h; this.v = v; this.live = { n: 'Wallride', p: MORE.wallride.p + w.len * 25, k: 'wall', bal: 0 };
    if (!r || Math.abs(r.n[1]) > 0.35 || w.t > 1.5 || w.sp < 1.4) { this.p = q; this.endWall(); this.startAir('wall'); this.v = V.mad(v, w.n, 1.1); this.air.walled = true; this.guess = this.predict(); return; }
    this.p = [r.x, r.y, r.z]; w.n = V.norm([r.n[0], 0, r.n[2]]); w.d = V.norm(V.flat(w.d, w.n)); this.u = w.n; const sg = V.dot(this.f, w.d) < 0 ? -1 : 1; this.f = V.norm(V.flat(V.mul(V.norm(V.add(V.mul(w.d, w.sp), [0, w.vy, 0])), sg), w.n));
    const g = this.s.ground(this.p[0] + w.n[0] * 0.3, this.p[1] + 0.2, this.p[2] + w.n[2] * 0.3, 0.5); if (g && w.vy < 0) { const d = w.d, sp = w.sp; this.endWall(); this.mode = 'ride'; this.p = [g.x, g.y, g.z]; this.u = g.n.slice(); this.f = V.norm(V.flat(V.mul(d, sg), this.u)); this.v = V.mul(this.f, sp * sg * 0.95); this.land = { t: 0, q: 'clean', v: 2, ramp: false }; this.lift = 0; this.say('land', { q: 'clean', v: 2, h: 0, feel: g.feel }); }
  }
  endWall() { this.trick('Wallride', this.live.p, 'wall'); this.live = null; this.wall = null; this.railRest = 0.35; }

  // ---- two wheels -------------------------------------------------------------------------------------------------------------------
  manual(h, i) {
    const m = this.man, nose = m.id === 'nosemanual', x = clamp(i.x - this.iy * (nose ? -1 : 1), -1, 1) * 0.85; m.len += this.speed * h; const lost = this.tip(m, h, x, nose ? 0.78 : 0.62);
    this.live = { n: (m.stance ? m.stance + ' ' : '') + MORE[m.id].n, p: MORE[m.id].p + m.len * 12, k: 'manual', bal: m.bal };
    if (lost && m.bal > 0) { this.v = V.mul(this.v, 0.72); this.say('scrape', {}); this.wob = 1; this.endManual(true, true); } else if (lost || !i.grind || this.speed < 0.5 || this.u[1] < 0.8) this.endManual(true);
  }
  endManual(ok, bad) { const m = this.man; if (!m) return; if (this.live && this.live.k === 'manual' && (m.t > 0.25 || m.len > 1)) this.trick(this.live.n, this.live.p * (bad ? 0.5 : 1), 'manual', { len: m.len }); this.man = null; this.live = null; this.manWait = 0; }

  // ---- falling and getting up ----------------------------------------------------------------------------------------------------------
  bail(why, n) {
    if (this.mode === 'bail') return undefined;
    this.live = null; this.grind = null; this.man = null; this.stall = null; this.wall = null; this.flip = null; this.grab = null; this.pivot = null; this.push = -1; this.charge = 0; this.magnet = false; const was = this.air; this.air = null; this.mode = 'bail'; this.down = 0; this.why = why;
    let v = this.v.slice(); if (n) v = V.mad(v, n, Math.max(0, -V.dot(v, n)) * 1.25); if (why === 'trip') v = V.mad(v, UP, 1.6); if (why === 'rail') v = V.mad(V.mul(this.v, 0.6), UP, 1.9); this.doll = new Doll(this, v, why, was); this.say('bail', { why, v: this.speed }); return undefined;
  }
  fallen(dt, i) {
    this.down += dt; const d = this.doll; d.step(dt, this.s, this.world); this.p = d.center(); this.v = d.speed();
    const skip = (i.taps && i.taps.length) || (i.ollie && !this.held); this.held = !!i.ollie; const calm = V.len(this.v) < 0.5;
    if (!d.wet && (this.p[1] < this.world.floor || d.splash)) this.drown(); if (d.wet) { if (this.down > 1) this.getUp(true); return; } if (this.down > 3.4 || (this.down > 1.25 && calm) || (this.down > 0.45 && skip)) this.getUp(false);
  }
  getUp(far) {
    const c = this.doll.center(), S = this.s, free = (x, z) => { const q = S.ground(x, c[1] + 0.6, z, 3); return q && q.n[1] > 0.9 && q.feel !== FEEL.water && q.feel !== FEEL.wall && !this.world.keepOut?.(q.x, q.y, q.z) && !S.push([q.x, q.y + 0.8, q.z], 0.3, 1).length ? q : null; };
    // Get up right here, or a step or two to the side. Only if there is no room at all you go back to where you were before
    let g = far ? null : free(c[0], c[2]); for (let k = 0; !g && !far && k < 24; k++) { const r = [0.6, 1.2, 2][k >> 3], a = ((k & 7) * TAU) / 8, x = Math.sin(a), z = Math.cos(a); if (!S.ray(c[0], c[1] + 0.35, c[2], x, 0, z, r + 0.25)) g = free(c[0] + x * r, c[2] + z * r); } const here = !!g;
    const last = this.safe[Math.max(0, this.safe.length - 2)], q = here ? { x: g.x, y: g.y + 0.1, z: g.z, yaw: this.doll.yaw } : last, keep = this.safe; this.place(q, true); this.safe = keep; this.rise = 0; this.say('up', { far: !here });
  }
  drown() { if (this.mode === 'bail' && this.doll.wet) return; this.say('splash', { p: this.p.slice() }); if (this.mode !== 'bail') this.bail('water'); this.doll.wet = true; this.down = 0; }
  stepOff() { startWalk(this); }

  // ---- little timers, and remembering safe ground -----------------------------------------------------------------------------------------
  settle(dt, i) {
    this.land.t += dt; this.pop += dt; this.want = Math.max(0, this.want - dt); this.wantPlant = Math.max(0, this.wantPlant - dt); this.dirLock = Math.max(0, this.dirLock - dt); this.railRest = Math.max(0, this.railRest - dt); this.wob = Math.max(0, this.wob - dt * 1.6); this.rise = (this.rise ?? 9) + dt;
      this.crouch = damp(this.crouch, this.mode === 'air' ? 0 : i.ollie ? 0.35 + 0.65 * this.charge : this.land.t < 0.35 ? clamp(this.land.v / 9) * (1 - this.land.t / 0.35) : 0, 14, dt);
    const T = this.grind ? GRINDS[this.grind.id] : null, sd = this.grind ? this.grind.side * this.grind.back : 1; if (this.mode !== 'ride') { this.skid = null; this.turnWait = 0; } this.gYaw = damp(this.gYaw, T ? T.yaw * sd : this.skid ? 84 * this.skid.dir : 0, T ? 20 : this.skid ? 13 : 15, dt); if (!(this.stall && this.stall.deck)) this.gPitch = damp(this.gPitch, T ? T.pitch * (this.grind.back > 0 ? 1 : 1) : this.man ? (this.man.id === 'manual' ? 13 + this.man.bal * 7 : -13 - this.man.bal * 7) : 0, 16, dt); this.gRoll = damp(this.gRoll, T ? T.roll * sd : 0, 18, dt);
    if (this.manWait > 0 && this.mode === 'ride') { this.manWait += dt; if (!i.grind) this.manWait = 0; else if (this.manWait > 0.05 && this.speed > 0.8 && this.u[1] > 0.9 && !this.man && this.land.t > 0.02) { const nose = this.iy > 0.4, sg = Math.random() < 0.5 ? -1 : 1; this.man = { id: nose ? 'nosemanual' : 'manual', t: 0, bal: 0.06 * sg, bv: 0.2 * sg, len: 0, stance: this.stance(false) }; this.push = -1; this.manWait = 0; this.live = { n: MORE[this.man.id].n, p: MORE[this.man.id].p, k: 'manual', bal: 0 }; this.say('manual', { id: this.man.id }); } }
    if (this.mode === 'ride' && this.u[1] > 0.93 && this.feel !== FEEL.sand && this.feel !== FEEL.grass && !this.world.keepOut?.(...this.p)) { this.safeT += dt; if (this.safeT > 0.5) { this.safeT = 0; const l = this.safe[this.safe.length - 1]; if (V.dist([l.x, l.y, l.z], this.p) > 1.5) { this.safe.push({ x: this.p[0], y: this.p[1] + 0.1, z: this.p[2], yaw: Math.atan2(this.v[0] || this.f[0], this.v[2] || this.f[2]) }); if (this.safe.length > 6) this.safe.shift(); } } } else this.safeT = 0;
  }
}
export { G, TAU, ease };
