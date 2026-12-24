// Remembers the last seconds of everybody's bones, so you can watch your trick again.
import { V, clamp, lerp, damp } from '../util.js';

const HZ = 60, SECS = 24, N = HZ * SECS, W = 172; // 164 numbers for the body, 8 for the board

export class Tape {
  constructor() { this.clear(); }
  clear() { this.n = 0; this.t = 0; this.tracks = new Map(); this.info = []; this.left = 0; }
  // Called every picture. Saves 60 moments a second
  add(dt, g) {
    this.left += dt; let k = 0; while (this.left >= 1 / HZ && k < 4) { this.left -= 1 / HZ; k++; } if (k === 4) this.left = 0; for (; k > 0; k--) { const i = this.n % N; this.put('me', g.me, g.save.d.look, i, true); for (const [id, f] of g.friends) this.put(id, f.rider, f.look, i, f.seen && !f.far); const s = g.sk; this.info[i] = { p: s.p.slice(), v: s.v.slice(), g: s.grind ? (s.grind.rail.kind === 'ledge' ? 1 : 2) : 0, m: s.mode, yaw: g.cam.look, e: g.cam.e ? g.cam.e.slice() : null, c: g.cam.t.slice(), f: g.cam.fov, feel: s.feel, b: g.hoops.spots() }; this.n++; }
  }
  put(id, r, look, i, on) { let q = this.tracks.get(id); if (!q) { q = { d: new Float32Array(N * W), on: new Uint8Array(N), rider: r, look, from: this.n }; this.tracks.set(id, q); } q.rider = r; q.on[i] = on ? 1 : 0; if (!on) return; const P = r.pose, a = i * W; q.d.set(P.J, a); const b = P.board; q.d.set(b.p, a + 164); q.d.set(b.q, a + 167); q.d[a + 171] = r.roll; q.mood = P.mood; }
  get length() { return Math.max(0, Math.min(this.n, N - 2) - 1) / HZ; } // in seconds
  first() { return Math.max(0, this.n - Math.min(this.n, N - 2)); }
  // Everything at a moment. t = seconds from the start of what is remembered
  read(id, t, out) {
    const q = this.tracks.get(id); if (!q) return null; const x = this.first() + t * HZ, i0 = Math.floor(x), k = x - i0, i1 = Math.min(i0 + 1, this.n - 1); if (i0 < q.from) return null; const a = (i0 % N) * W, b = (i1 % N) * W, D = q.d, J = out.J; if (!q.on[i0 % N] || !q.on[i1 % N]) return null; const far = Math.hypot(D[a] - D[b], D[a + 1] - D[b + 1], D[a + 2] - D[b + 2]) > 1.6, z = far ? 0 : k;
    for (let n = 0; n < W; n++) J[n] = D[a + n] + (D[b + n] - D[a + n]) * z; for (let n = 0; n < 8; n++) this.turn(D, a, b, n * 8 + 4, z, J); this.turn(D, a, b, 167, z, J); return out;
  }
  turn(D, a, b, o, k, J) { let d = 0; for (let i = 0; i < 4; i++) d += D[a + o + i] * D[b + o + i]; const s = d < 0 ? -1 : 1; let l = 0; for (let i = 0; i < 4; i++) { const v = D[a + o + i] + (D[b + o + i] * s - D[a + o + i]) * k; J[o + i] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) J[o + i] /= l; }
  at(t) { const x = this.first() + t * HZ, i = Math.floor(x), k = x - i, A = this.info[i % N], B = this.info[Math.min(i + 1, this.n - 1) % N] || A; if (!A) return null; const far = V.dist(A.p, B.p) > 1.6; return { p: far ? A.p : V.lerp(A.p, B.p, k), v: V.lerp(A.v, B.v, k), g: A.g, m: A.m, yaw: A.yaw, e: A.e && B.e ? (far ? A.e : V.lerp(A.e, B.e, k)) : null, c: far ? A.c : V.lerp(A.c, B.c, k), f: A.f, feel: A.feel, b: (A.b || []).map((p, n) => (B.b && B.b[n] && V.dist(p, B.b[n]) < 2 ? V.lerp(p, B.b[n], k) : p)) }; }
}

export const SHOTS = [{ id: 'follow', n: 'Follow' }, { id: 'side', n: 'Side' }, { id: 'low', n: 'Low' }, { id: 'orbit', n: 'Orbit' }, { id: 'tripod', n: 'Tripod' }, { id: 'free', n: 'Free' }];

// Watching a replay
export class Replay {
  constructor(game) { this.g = game; this.on = false; this.t = 0; this.speed = 1; this.play = true; this.shot = 'follow'; this.buf = { J: new Float32Array(W) }; this.free = { yaw: 0, tilt: 0.25, d: 4 }; this.who = 'me'; }
  open() { const T = this.g.tape; if (T.length < 1) return false; this.len = T.length; this.a = 0; this.b = this.len; this.t = Math.max(0, this.len - 8); this.on = true; this.play = true; this.speed = 1; this.stand = null; this.orb = 0; this.free.yaw = this.g.cam.look; this.c = null; this.g.st.fx.clear(); return true; }
  close() { this.on = false; const g = this.g; g.me.show(true); for (const f of g.friends.values()) f.rider.show(!!f.seen && !f.far); g.snd.slow = 1; }
  seek(t) { this.t = clamp(t, 0, this.len); this.stand = null; this.c = null; }
  update(dt, i) {
    const g = this.g, T = g.tape, k = this.play ? this.speed : 0; g.snd.slow = this.speed < 1 ? lerp(0.62, 1, this.speed) : 1; if (this.play) { this.t += dt * this.speed; if (this.t >= this.b) { this.t = this.a; this.stand = null; this.c = null; } }
    for (const [id, q] of T.tracks) { const o = T.read(id, this.t, this.buf); q.rider.show(!!o); if (o) { const J = o.J; q.rider.still(J.subarray(0, 164), J.subarray(164, 172), q.mood); if (id === 'me') this.head = [J[0], J[1], J[2]]; } }
    const s = T.at(this.t); if (!s) return; g.hoops.still(s.b); this.camera(dt, s, i); if (this.play && Math.random() < 40 * dt * k) { if (s.g === 2) g.effects.sparks(s.p, 2, s.v); else if (s.g === 1 && Math.random() < 0.5) g.effects.dust(s.p, 1, { a: 0.28, w: s.v }); } this.sfx(s, k); g.ambient.update(dt * k, s.p); g.props.update(dt * k, s.p);
  }
  sfx(s, k) { const g = this.g, sp = V.len(s.v); g.snd.ride({ roll: s.m === 'ride' && sp > 0.2 && k ? 1 : 0, speed: sp * Math.max(0.4, k), feel: s.feel, wind: 0.2, grind: !k ? '' : s.g === 2 ? 'metal' : s.g === 1 ? 'stone' : '', slide: 0 }, { on: true, sea: g.sea ? 0.4 : 0, town: g.map.look.night ? 0.6 : 0 }); }
  camera(dt, s, i) {
    const g = this.g, h = this.head || s.p, body = V.lerp(h, [s.p[0], s.p[1] + 0.5, s.p[2]], 0.35), F = this.free, vh = Math.hypot(s.v[0], s.v[2]); if (i) { F.yaw -= i.lookX; F.tilt = clamp(F.tilt + i.lookY, -0.4, 1.3); F.d = clamp(F.d * (1 + i.zoom * 1.4), 1.4, 14); if (Math.abs(i.lookX) + Math.abs(i.lookY) > 0.002 && this.shot !== 'free' && this.shot !== 'orbit') { this.shot = 'free'; if (this.onShot) this.onShot(); } }
    if (vh > 1 && s.m !== 'bail') { const y = Math.atan2(s.v[0], s.v[2]); this.dir = this.dir === undefined ? y : this.dir + Math.atan2(Math.sin(y - this.dir), Math.cos(y - this.dir)) * (1 - Math.exp(-3 * dt)); } const dir = this.dir ?? s.yaw, a = [Math.sin(dir), 0, Math.cos(dir)], r = [a[2], 0, -a[0]]; let e, fov = 50, look = body;
    if (this.shot === 'follow' && s.e) { e = s.e; look = s.c; fov = s.f; } else if (this.shot === 'side') e = V.add(body, V.add(V.mul(r, 3.4), V.add(V.mul(a, 0.7), [0, 0.35, 0]))); else if (this.shot === 'low') { e = V.add([s.p[0], s.p[1] + 0.22, s.p[2]], V.add(V.mul(a, 2.3), V.mul(r, 0.75))); fov = 74; } else if (this.shot === 'orbit') { this.orb += dt * 0.55; const q = this.orb + F.yaw; e = V.add(body, [Math.sin(q) * F.d * 0.95, 0.4 + F.tilt * 2.4, Math.cos(q) * F.d * 0.95]); } else if (this.shot === 'tripod') { if (!this.stand || V.dist(this.stand, body) > 15) { const q = g.tape.at(Math.min(this.len, this.t + 0.9)) || s, w = [Math.sin(dir + 0.75), 0, Math.cos(dir + 0.75)]; this.stand = V.add(q.p, V.add(V.mul(w, 4.2), [0, 0.6, 0])); } e = this.stand; fov = clamp(62 - V.dist(e, body) * 2.4, 26, 62); } else { const c = Math.cos(F.tilt); e = V.add(body, [-Math.sin(F.yaw) * c * F.d, Math.sin(F.tilt) * F.d, -Math.cos(F.yaw) * c * F.d]); }
    if (this.shot !== 'follow') { const d = V.sub(e, look), l = V.len(d), w = g.solid.ray(look[0], look[1], look[2], d[0] / l, d[1] / l, d[2] / l, l + 0.25); if (w) e = V.mad(look, d, Math.max(0.5, w.t - 0.25) / l); const q = g.solid.ground(e[0], e[1] + 0.6, e[2], 0.9); if (q && e[1] < q.y + 0.16) e[1] = q.y + 0.16; const soft = this.shot === 'tripod' ? 1 : 1 - Math.exp(-11 * dt); this.c = this.c && V.dist(this.c, e) < 5 ? V.lerp(this.c, e, soft) : e; this.l = this.l && V.dist(this.l, look) < 3 ? V.lerp(this.l, look, 1 - Math.exp(-16 * dt)) : look; e = this.c; look = this.l; }
    this.fov = damp(this.fov ?? fov, fov, 8, dt); g.cam.put(e, look, this.fov);
  }
}
