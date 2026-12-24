// The camera: low and close behind you, and it never goes through walls.
import { V, clamp, damp, angDamp, angDiff, smooth, PI } from '../util.js';

// How far behind, how high, how wide, and how high it looks
export const VIEWS = [{ n: 'Close', d: 3.0, h: 1.0, fov: 60, look: 0.85 }, { n: 'Normal', d: 4.0, h: 1.4, fov: 58, look: 0.85 }, { n: 'Far', d: 6.2, h: 2.5, fov: 56, look: 0.8 }, { n: 'Filmer', d: 2.5, h: 0.42, fov: 78, look: 0.72 }];

export class Camera {
  constructor(cam) { this.cam = cam; this.view = 1; this.reset({ p: [0, 0, 0], yaw: 0 }); }
  reset(sk) { this.yaw = sk.yaw || 0; this.off = 0; this.tilt = 0; this.pitch = 0; this.t = [sk.p[0], sk.p[1] + 0.85, sk.p[2]]; this.d = VIEWS[this.view].d; this.h = VIEWS[this.view].h; this.fov = VIEWS[this.view].fov; this.turnT = 0; this.shake = 0; this.y = sk.p[1]; this.fresh = true; this.side = 1; this.roll = 0; this.time = 0; this.hit = 0; this.quake = 0; this.quakeT = 0; }
  bump(k) { this.shake = Math.min(1, this.shake + k); }
  // A dunk: the picture gets pushed down and shakes longer
  slam(k) { this.quake = k; this.quakeT = 0; this.punch(0.85 * k); }
  // The picture jumps wide open for a moment: a good line, or a boost
  punch(k) { this.hit = Math.max(this.hit, Math.min(1, k)); }
  // i = input. o.lift = how much higher than normal (the lessons use it)
  update(dt, sk, i, solid, o = {}) {
    const M = VIEWS[this.view], foot = sk.mode === 'foot', bail = sk.mode === 'bail', v = sk.v, hs = Math.hypot(v[0], v[2]), vert = sk.mode === 'air' && sk.air && sk.air.vert; this.time += dt;
    // ---- which way to look
    if (i) { this.off -= i.lookX; this.tilt = clamp(this.tilt + i.lookY, -0.75, 1.0); if (i.zoom) this.zoom = clamp((this.zoom || 0) + i.zoom, -0.5, 1); }
    const age = i ? i.lookAge : 9, idle = age > (foot ? 1.4 : 0.9);
    if (o.hoop) { this.yaw = angDamp(this.yaw + this.off, o.hoop.yaw, o.hoop.turn || 4.5, dt); this.off = 0; this.tilt = damp(this.tilt, 0, 4, dt); } else if (foot) { this.yaw += this.off; this.off = 0; if (idle && hs > 1) { const w = Math.atan2(v[0], v[2]), a = angDiff(this.yaw, w); if (Math.abs(a) < 2.3) this.yaw = angDamp(this.yaw, w, 1.25, dt); } if (idle) this.tilt = damp(this.tilt, 0.05, 1, dt); } else {
      let want = this.yaw, k = 0; const f = sk.f, fl = Math.hypot(f[0], f[2]);
      if (bail) k = 0; else if (vert || sk.mode === 'stall') { const n = sk.air ? sk.air.lipN : sk.stall.deck ? V.mul(sk.stall.n, -1) : sk.stall.n; if (n) { want = Math.atan2(-n[0], -n[2]) + clamp(angDiff(Math.atan2(-n[0], -n[2]), this.yaw), -0.9, 0.9); k = 1.8; } } else if (hs > 0.7) { want = Math.atan2(v[0], v[2]); k = smooth(0.5, 3, hs) * (sk.mode === 'air' ? 2.2 : 4.4) * (sk.u[1] < 0.75 ? 0.45 : 1); } else if (fl > 0.4 && sk.mode === 'ride') { want = Math.atan2(f[0], f[2]); if (Math.abs(angDiff(this.yaw, want)) > PI * 0.62 && !(i && i.y > 0.3)) want = this.yaw; k = 1.4; }
      const a = angDiff(this.yaw, want); // coming back down a ramp: wait a moment, then swing around calmly
      if (Math.abs(a) > 1.9) { this.turnT += dt; if (this.turnT < 0.22) k = 0; else k = Math.min(k, 2.6); if (Math.abs(a) > 2.9) want = this.yaw + this.side * 2.6; else this.side = Math.sign(a) || 1; } else this.turnT = 0;
      const step = clamp(angDiff(this.yaw, want) * (1 - Math.exp(-k * dt)), -4.2 * dt, 4.2 * dt); this.yaw += step; if (idle) { this.off = damp(this.off, 0, 2.6, dt); this.tilt = damp(this.tilt, 0, 2.6, dt); }
    }
    // ---- what to look at: a point a bit above the board, slightly ahead
    const p = sk.p, lead = foot || bail ? 0 : 0.1, up = bail ? 0.35 : foot ? 1.0 : M.look, T = [p[0] + v[0] * lead, (foot ? sk.foot.vis : p[1]) + up, p[2] + v[2] * lead]; if (o.hoop) { T[0] += o.hoop.lead[0]; T[1] = sk.foot ? sk.foot.vis * 0.35 + this.floor0(sk) * 0.65 + 1.15 + o.hoop.near * 0.25 : T[1]; T[2] += o.hoop.lead[2]; } if (this.fresh) { this.t = T.slice(); this.fresh = false; }
    const ky = sk.mode === 'air' ? 13 : 15; this.t[0] = damp(this.t[0], T[0], 22, dt); this.t[2] = damp(this.t[2], T[2], 22, dt); this.t[1] = damp(this.t[1], T[1], ky, dt); if (V.dist(this.t, T) > 6) this.t = T.slice();
    // ---- going downhill the camera tips down, so you see what is coming
    const slope = foot || vert || hs < 1.5 ? 0 : clamp(Math.atan2(v[1], hs), -0.6, 0.35); this.pitch = damp(this.pitch, sk.mode === 'air' ? this.pitch * 0.6 : slope, sk.mode === 'air' ? 1.5 : 4, dt);
    const z = this.zoom || 0, fast = smooth(4, 13, V.len(v)); this.d = damp(this.d, (M.d + fast * 0.7 + (vert ? 0.9 : 0) + (bail ? 0.8 : 0) + (foot ? -0.3 : 0) + (o.hoop ? 1.3 + o.hoop.foe * 0.7 - (o.hoop.fly || 0) * 1.1 : 0)) * (1 + z * 0.8), 5, dt); this.h = damp(this.h, M.h + (vert ? -0.5 : 0) + (foot ? 0.2 : 0) + (o.hoop ? 0.75 + o.hoop.foe * 0.95 : 0) + (o.lift || 0), o.lift ? 2.2 : 4, dt);
    const yaw = this.yaw + this.off, el = clamp(Math.atan2(this.h - (M.look - 0.45), M.d) - this.pitch * 0.85 + this.tilt, -0.9, 1.35), c = Math.cos(el), dir = [-Math.sin(yaw) * c, Math.sin(el), -Math.cos(yaw) * c];
    // ---- walls push the camera in, never through
    let L = this.d; if (solid) { const s = solid.ray(this.t[0], this.t[1], this.t[2], dir[0], dir[1], dir[2], L + 0.3, true); if (s) L = Math.max(0.55, s.t - 0.28); const r = [dir[2], 0, -dir[0]], n = Math.hypot(r[0], r[2]) || 1; for (const q of [-0.32, 0.32]) { const w = solid.ray(this.t[0] + (r[0] / n) * q, this.t[1], this.t[2] + (r[2] / n) * q, dir[0], dir[1], dir[2], L + 0.15, true); if (w) L = Math.max(0.55, Math.min(L, w.t - 0.15)); } }
    this.near = this.near === undefined || L < this.near ? L : damp(this.near, L, 3.5, dt); const e = V.mad(this.t, dir, Math.min(this.near, this.d)); if (solid) { const g = solid.ground(e[0], e[1] + 0.8, e[2], 1.1); if (g && e[1] < g.y + 0.26) e[1] = g.y + 0.26; }
    this.shake = damp(this.shake, 0, 7, dt); const s = o.shake === false ? 0 : this.shake * 0.07, t = this.time; e[0] += Math.sin(t * 47) * s; e[1] += Math.sin(t * 53 + 1) * s; if (this.quake > 0.01 && o.shake !== false) { const u = (this.quakeT += dt), q = this.quake * Math.exp(-5.5 * u); e[1] -= Math.sin(u * 34) * q * 0.13; e[0] += Math.sin(u * 61) * q * 0.045; e[2] += Math.sin(u * 53 + 2) * q * 0.045; if (u > 1) this.quake = 0; }
    const wide = this.cam.aspect < 0.8 ? 14 : this.cam.aspect < 1.2 ? 6 : 0; const go = sk.boostT > 0 ? 9 : 0; this.fov = damp(this.fov, M.fov + fast * 9 + wide + go, go ? 9 : 4, dt); this.hit = damp(this.hit, 0, 4.5, dt); const F = this.fov + (o.shake === false ? 0 : this.hit * 11);
    // phone held upright: leave room for the thumbs
    this.put(e, this.cam.aspect < 0.8 ? [this.t[0], this.t[1] - 0.42, this.t[2]] : this.t, F);
  }
  // On a basketball court the picture does not jump along with you
  floor0(sk) { const h = sk.hoop; return h ? h.C.o[1] : sk.foot.vis; }
  put(e, t, fov = this.fov) { const c = this.cam; c.position.set(e[0], e[1], e[2]); c.up.set(0, 1, 0); c.lookAt(t[0], t[1], t[2]); if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); } this.e = e; }
  get look() { return this.yaw + this.off; }
}
