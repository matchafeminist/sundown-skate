// The floppy body when you fall, and the board that rolls away without you.
// The body is 11 points held together by sticks.
import { V, Q, clamp, damp, PI } from '../util.js';

// Sizes of the little people, in meters. The drawing code uses them too.
export const BODY = { deck: 0.115, thigh: 0.265, shin: 0.265, foot: 0.064, hip: 0.085, spine: 0.4, shoulder: 0.152, arm: 0.2, fore: 0.2, head: 0.2, stand: 0.68 };
const B = BODY;
export const PT = { head: 0, neck: 1, hips: 2, elbowL: 3, handL: 4, elbowR: 5, handR: 6, kneeL: 7, footL: 8, kneeR: 9, footR: 10 };
const STICKS = [[0, 1, B.head], [1, 2, B.spine], [1, 3, B.arm + 0.1], [3, 4, B.fore], [1, 5, B.arm + 0.1], [5, 6, B.fore], [2, 7, B.thigh + 0.04], [7, 8, B.shin], [2, 9, B.thigh + 0.04], [9, 10, B.shin]];
const APART = [[0, 2, 0.5], [3, 5, 0.3], [7, 9, 0.16], [8, 10, 0.18], [0, 7, 0.42], [0, 9, 0.42], [4, 2, 0.2], [6, 2, 0.2], [1, 8, 0.46], [1, 10, 0.46]];
const R = [0.19, 0.13, 0.13, 0.06, 0.06, 0.06, 0.06, 0.07, 0.07, 0.07, 0.07];

export class Doll {
  constructor(sk, v, why, air) {
    const { p, u, f } = sk, r = V.cross(f, u), at = (x, y, z) => V.add(p, V.add(V.add(V.mul(r, x), V.mul(u, y)), V.mul(f, z))), c = sk.goofy ? -1 : 1;
    this.P = [at(0.03 * c, 1.28, 0.02), at(0, 1.1, 0), at(0, 0.68, 0), at(0.1 * c, 0.95, 0.28), at(0.15 * c, 0.85, 0.46), at(-0.05 * c, 0.95, -0.28), at(-0.05 * c, 0.85, -0.46), at(0.1 * c, 0.42, 0.18), at(0, 0.16, 0.22), at(0.1 * c, 0.42, -0.2), at(0, 0.16, -0.25)];
    // Tripping throws the top of your body forwards. Landing on your board sideways tips you over it.
    const s = V.len(v), t = s > 0.3 ? V.mul(v, 1 / s) : V.mul(r, c), trip = why === 'trip' || why === 'sideways' ? 0.55 : why === 'wall' ? 0.1 : why === 'balance' ? 0.25 : 0.32, rnd = () => (Math.random() - 0.5) * 1.6, spin = air ? clamp(air.sv, -5, 5) : 0;
    this.O = this.P.map((q, i) => { const hgt = clamp(V.dot(V.sub(q, p), u) / 1.2), w = V.cross(u, V.sub(q, p)); let k = V.add(v, V.mul(t, (hgt - 0.35) * trip * Math.min(6, s + 1))); k = V.add(V.add(k, V.mul(w, spin * 0.6)), [rnd() * 0.5, rnd() * 0.4 + (why === 'hard' ? 0.4 : 0.9), rnd() * 0.5]); return V.mad(q, k, -1 / 120); });
    this.wet = false; this.t = 0; this.yaw = Math.atan2(t[0], t[2]); this.hits = 0; this.thud = 0; this.y0 = p[1];
    const z = f, y = u, x = V.cross(y, z); this.board = { p: at(0, 0.1, 0), v: V.add(V.mul(v, why === 'wall' ? 0.3 : 0.85), [rnd() * 0.5, 0.8 + Math.random(), rnd() * 0.5]), q: Q.basis(x, y, z), w: [rnd() * 3, rnd() * 3 + spin, rnd() * 5], rest: 0 };
  }
  center() { return this.P[2].slice(); }
  speed() { return V.mul(V.sub(this.P[2], this.O[2]), 120); }
  step(dt, s) {
    this.t += dt; this.thud = 0; const n = Math.max(1, Math.min(8, Math.round(dt * 120)));
    for (let k = 0; k < n; k++) {
      const h = 1 / 120;
      for (let i = 0; i < 11; i++) {
        const p = this.P[i], o = this.O[i]; let vx = (p[0] - o[0]) * 0.9992, vy = (p[1] - o[1]) * 0.9992, vz = (p[2] - o[2]) * 0.9992;
        if (this.wet) { vx *= 0.96; vz *= 0.96; vy = vy * 0.93 + 9.8 * h * h * 0.98; }
        this.O[i] = p.slice(); this.P[i] = [p[0] + vx, p[1] + vy - 9.8 * h * h, p[2] + vz];
      }
      for (let q = 0; q < 5; q++) {
        for (const [a, b, L] of STICKS) this.tie(a, b, L, 0);
        for (const [a, b, L] of APART) this.tie(a, b, L, 1);
      }
      for (let i = 0; i < 11; i++) {
        // Fast parts look along their way first, so nothing slips through a thin floor.
        const o = this.O[i], w = V.sub(this.P[i], o), l = V.len(w); if (l > R[i] * 0.7) { const r = s.ray(o[0], o[1], o[2], w[0] / l, w[1] / l, w[2] / l, l + R[i] * 0.5); if (r && V.dot(w, r.n) < 0) this.P[i] = [r.x + r.n[0] * R[i] * 0.9, r.y + r.n[1] * R[i] * 0.9, r.z + r.n[2] * R[i] * 0.9]; }
        const c = this.P[i], b = c.slice(), T = s.push(c, R[i], 1); if (!T.length) continue;
        if (T[0].feel === 6 && i < 3) this.splash = true; const N = T[0].n, v = V.sub(b, this.O[i]), vn = V.dot(v, N), hit = -vn * 120; if (hit > 1.4 && i < 3 && hit > this.thud) this.thud = hit;
        const vt = V.mad(v, N, -vn), grip = i < 3 ? 0.982 : 0.965; this.O[i] = V.sub(c, V.mad(V.mul(vt, grip), N, vn < 0 ? -vn * 0.18 : vn));
      }
      this.plank(h, s);
    }
    if (this.thud > 1.8) this.hits++;
  }
  tie(a, b, L, min) {
    const p = this.P[a], q = this.P[b], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dy, dz) || 1e-6; if (min && d >= L) return;
    const k = ((d - L) / d) * 0.5 * (min ? 0.6 : 1); p[0] += dx * k; p[1] += dy * k; p[2] += dz * k; q[0] -= dx * k; q[1] -= dy * k; q[2] -= dz * k;
  }
  plank(h, s) {
    const b = this.board; if (b.rest > 1) return;
    b.v[1] -= 9.8 * h; if (this.wet && b.p[1] < 0.1) { b.v = V.mul(b.v, 0.96); b.v[1] += 9.8 * h * 1.4; } { const l = V.len(b.v) * h, r = l > 0.07 ? s.ray(b.p[0], b.p[1], b.p[2], b.v[0] * h / l, b.v[1] * h / l, b.v[2] * h / l, l + 0.05) : null; b.p = r && V.dot(b.v, r.n) < 0 ? [r.x + r.n[0] * 0.08, r.y + r.n[1] * 0.08, r.z + r.n[2] * 0.08] : V.mad(b.p, b.v, h); }
    const c = b.p.slice(), T = s.push(c, 0.1, 1), a = V.len(b.w); if (a > 1e-4) b.q = Q.norm(Q.mul(Q.axis(V.mul(b.w, 1 / a), a * h), b.q));
    if (T.length) {
      const N = T[0].n, vn = V.dot(b.v, N); b.p = c; if (vn < 0) { b.v = V.mad(b.v, N, -vn * (vn < -1 ? 1.35 : 1)); if (vn < -1.2) b.w = V.add(V.mul(b.w, 0.55), [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 5]); }
      // Settle flat, on the wheels or on the grip tape.
      const up = Q.rot(b.q, [0, 1, 0]), to = V.dot(up, N) >= 0 ? N : V.mul(N, -1), k = V.cross(up, to); b.w = V.add(V.mul(b.w, Math.exp(-7 * h)), V.mul(k, 90 * h));
      const fw = Q.rot(b.q, [0, 0, 1]), wheels = V.dot(up, N) > 0.7, al = V.dot(b.v, fw), side = V.mad(b.v, fw, -al); b.v = V.add(V.mul(fw, al * Math.exp(-(wheels ? 0.25 : 3) * h)), V.mul(side, Math.exp(-6 * h)));
      if (V.len(b.v) < 0.08 && V.len(b.w) < 0.3) b.rest += h; else b.rest = 0;
    }
  }
}
export { damp, PI };
