// Turns "what the skater is doing" into where every knee, hand and foot goes.
// Nothing here is a recorded animation: legs and arms reach for their spots by themselves.
import { V, Q, clamp, lerp, damp, smooth, angDiff, PI, TAU, DEG } from '../util.js';
import { climbPath, hump } from './walk.js';
import { FLIPS, GRABS, GRINDS, LIPS } from './tricks.js';
import { BODY as B, PT } from './doll.js';
import { body } from '../hoops/body.js';

const UP = [0, 1, 0], SOLE = [B.foot, -0.1, 0.158] /* the bottom of a shoe, seen from the ankle: how far down, the heel, the toes */, MID = 0.09; // MID: middle of the deck above the wheels' lowest point
const ease = (s) => 1 - Math.pow(1 - clamp(s), 1.25);
// J holds everything the drawing code needs: 8 stiff parts (place, size, turn) and 5 bendy ones (3 points, 2 side ways).
export const PARTS = { hips: 0, head: 1, handL: 2, handR: 3, footL: 4, footR: 5, tail: 6, chest: 7 }, LIMBS = { armL: 0, armR: 1, legL: 2, legR: 3, body: 4 }, JOINTS = 41;

// Bend a two-part limb from a to b. pole = which way the knee points.
function reach(a, b, l1, l2, pole) {
  let d = V.sub(b, a), L = V.len(d); const max = (l1 + l2) * 0.995; if (L > max) { d = V.mul(d, max / L); L = max; b = V.add(a, d); } if (L < 0.06) { d = V.add(d, [0, -0.06, 0]); L = Math.max(0.06, V.len(d)); }
  const n = V.mul(d, 1 / L), x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = V.flat(pole, n); if (V.len(p) < 1e-3) p = V.flat([0.3, 0.2, 1], n); return [V.mad(V.mad(a, n, x), V.norm(p), h), b];
}
const turned = (v, axis, a) => V.spin(v, axis, a);
// Where the pushing foot is. t: 0 to 1, the whole push. v: how fast you roll. on: its place on the board. S: how far beside the board it goes. go: 1 forwards, -1 backwards.
// All places are [side, up, ahead, how far the toes point down]. On the ground it goes back as fast as the ground does, so it does not slide.
const STEP = 0.6, FROM = 0.23; // how long one push on the ground is, and how far ahead it starts (meters)
export const contact = (v) => [0.24, 0.24 + clamp(STEP / Math.max(v, 0.1), 0.11, 0.3) / 0.92];
export function stride(t, v, on, S, go) {
  const [t0, t1] = contact(v), F = B.foot, mid = lerp(t1 + 0.08, 0.9, 0.5), run = [0, 0, (-STEP / (t1 - t0)) * go, 0.9], K = [
    [0, ...on, 0], [0.1, lerp(on[0], S, 0.5), on[1] + 0.05, lerp(on[2], FROM * go, 0.4), 0.2], [t0 - 0.05, S, F + 0.06, (FROM + 0.04) * go, -0.1], [t0, S, F, FROM * go, 0],
    [t1, S, F + 0.03, (FROM - STEP) * go, 0.4], [t1 + 0.08, S * 0.95, F + 0.13, (FROM - STEP - 0.09) * go, 1], [mid, S * 0.75, on[1] + 0.11, -0.36 * go, 0.8], [0.9, lerp(S, on[0], 0.75), on[1] + 0.05, lerp(-0.36 * go, on[2], 0.8), 0.15], [1, ...on, 0]];
  let j = 0; while (j < K.length - 2 && K[j + 1][0] <= t) j++; const a = K[j], b = K[j + 1], h = b[0] - a[0], q = clamp((t - a[0]) / h), q2 = q * q, q3 = q2 * q;
  const way = (n, c) => (n === 3 || n === 4 ? run[c - 1] : n === 0 || n === K.length - 1 ? 0 : (K[n + 1][c] - K[n - 1][c]) / (K[n + 1][0] - K[n - 1][0]));
  return [1, 2, 3, 4].map((c) => (2 * q3 - 3 * q2 + 1) * a[c] + (q3 - 2 * q2 + q) * h * way(j, c) + (3 * q2 - 2 * q3) * b[c] + (q3 - q2) * h * way(j + 1, c));
}

export class Pose {
  constructor() {
    this.J = new Float32Array(JOINTS * 4); this.old = new Float32Array(JOINTS * 4); this.blend = 0; this.board = { p: [0, 0, 0], q: [0, 0, 0, 1] }; this.t = Math.random() * 9;
    this.bu = UP.slice(); this.rev = 0; this.fam = ''; this.was = null; this.k = { crouch: 0, tuck: 0, bend: 0.2, twist: 0.3, arm: 0.2, lean: 0, push: 0, sway: 0, face: 0, off: 0, grab: 0, h: 0.66, back: 0, down: 0, tilt: 0, acc: 0, strap: 0 }; this.hand = [[0.2, -0.2, 0.05], [-0.2, -0.2, 0.05]]; this.mood = { blink: 0, smile: 0.5, open: 0, brow: 0, lx: 0, ly: 0 }; this.next = 2; this.sw = [0, 0, 0, 0]; this.last = null; this.stepL = 0;
  }
  // s = a skater, or anything with the same fields (a friend's skater on your screen)
  update(s, dt, look) {
    this.dt = dt;
    this.t += dt; const fam = s.mode === 'bail' ? 'doll' : s.mode === 'foot' ? 'foot' : 'ride';
    if (fam !== this.fam) { this.old.set(this.J); this.blend = this.fam && this.last && V.dist(this.last, s.p) < 2.5 ? (fam === 'doll' ? 0.05 : 0.26) : 0; this.b0 = { p: this.board.p.slice(), q: this.board.q.slice() }; this.bt = this.blend; this.fam = fam; if (fam === 'ride') { this.rev = 0; this.bu = s.u.slice(); } }
    // putting the tail on an edge while you stand still: over there softly
    if (fam === 'ride' && s.mode === 'stall' && this.md === 'ride' && this.slow && this.blend <= 0) { this.old.set(this.J); this.b0 = { p: this.board.p.slice(), q: this.board.q.slice() }; this.blend = this.bt = 0.26; } this.md = s.mode; this.slow = V.len(s.v) < 1.8;
    this.last = s.p.slice(); this.face(s, dt);
    if (fam === 'doll') this.fall(s); else if (fam === 'foot') this.walk(s, dt, look); else this.ride(s, dt, look);
    if (this.blend > 0) { const k = 1 - smooth(0, 1, this.blend / this.bt), J = this.J, O = this.old; this.blend -= dt; for (let i = 0; i < J.length; i++) J[i] = O[i] + (J[i] - O[i]) * k; for (let i = 0; i < 8; i++) { const a = i * 8 + 4, l = Math.hypot(J[a], J[a + 1], J[a + 2], J[a + 3]) || 1; for (let q = 0; q < 4; q++) J[a + q] /= l; } if (fam !== 'doll') { this.board.p = V.lerp(this.b0.p, this.board.p, k); this.board.q = Q.slerp(this.b0.q, this.board.q, k); } }
  }
  // ---- eyes and mouth
  face(s, dt) {
    const m = this.mood; this.next -= dt; if (this.next < 0) this.next = 1.8 + Math.random() * 3.6; const bl = this.next < 0.13 ? 1 : 0, ouch = s.mode === 'bail', air = s.mode === 'air' && s.air && s.air.t > 0.25;
    m.blink = ouch ? 1 : damp(m.blink, bl, 40, dt); m.smile = damp(m.smile, ouch ? -0.6 : s.land && s.land.t < 1.2 && s.land.q === 'clean' && s.was ? 1 : air ? 0.2 : 0.55, 7, dt); m.open = damp(m.open, ouch ? 0.8 : air ? 0.55 : 0, 9, dt); m.brow = damp(m.brow, ouch ? 1 : s.grind || s.man ? -0.7 : 0, 8, dt);
  }

  ride(s, dt, look) {
    const k = this.k, c = s.goofy ? -1 : 1, { f, u, p } = s, L = V.cross(u, f), air = s.mode === 'air', G = s.grind, st = s.stall, T = st ? LIPS[st.id] : null, spd = V.len(s.v), along = V.dot(s.v, f), go = along < -0.4 ? -1 : 1, steep = 1 - u[1];
    // ---- the board
    const F = s.flip ? FLIPS[s.flip.id] : null, e = F ? ease(s.flip.s) : 0; if (this.was && !s.flip && Math.abs(FLIPS[this.was].yaw) % 2 && s.mode !== 'bail') this.rev ^= 1; this.was = s.flip ? s.flip.id : null;
    let yaw = (this.rev ? PI : 0) + (s.gYaw || 0) * DEG * 1, pitch = (s.gPitch || 0) * DEG, roll = (s.gRoll || 0) * DEG, spinY = 0, flip = 0, wrap = 0; if (F) { spinY = -F.yaw * PI * c * e; flip = -F.roll * TAU * c * e; wrap = (F.wrap || 0) * TAU * e * go; }
    const popped = air && s.air && s.air.popped, tp = s.pop, nose = s.popNose ? -1 : 1; let kick = 0; if (popped && tp < 0.5) kick = 40 * DEG * smooth(0, 0.06, tp) * (1 - smooth(0.1, 0.34, tp)) * nose * go; if (air && !F && !s.grab) pitch += clamp(s.v[1] * 0.02, -0.12, 0.12) * go * (1 - steep);
    const g = s.grab ? GRABS[s.grab.id] : null, gw = s.grab ? smooth(0, 1, s.grab.w) : 0; if (g) { pitch += (g.pitch || 0) * gw * go; roll += (g.tilt || 0) * gw * c * -1; }
    const wob = s.wob > 0 ? Math.sin(this.t * 34) * s.wob * 0.07 : 0; roll += wob + (s.mode === 'ride' ? clamp((s.lean || 0) * Math.min(1, spd / 3), -1, 1) * 0.1 * go * -1 : 0) * -1;
    const base = Q.basis(L, u, f); let q = base; q = Q.mul(q, Q.axis([0, 1, 0], yaw)); const calm = q; q = Q.mul(q, Q.axis([1, 0, 0], -pitch - kick)); q = Q.mul(q, Q.axis([0, 0, 1], roll)); const still = q;
    if (F) { if (spinY) q = Q.mul(q, Q.axis([0, 1, 0], spinY)); if (wrap) q = Q.mul(q, Q.axis([1, 0, 0], -wrap)); if (flip) q = Q.mul(q, Q.axis([0, 0, 1], flip)); }
    let C; // the middle of the deck
    if (G) { const R = GRINDS[G.id], K = [0, (R.h === 't' ? 0.045 : 0.082) - MID, ({ 0: 0, 1: 0.21, '-1': -0.21, 2: 0.33, '-2': -0.33 })[R.at] * go * (Math.abs(R.yaw) > 60 ? go : 1)]; if (R.roll === 180) K[1] = 0.03; C = V.sub(p, Q.rot(q, K)); } else if (st && !T.plant) { const n = st.n, at = ({ 0: 0, 0.5: 0.1, 2: 0.33, '-2': -0.33, 1: 0.21, '-1': -0.21 })[T.at]; q = Q.mul(Q.basis(V.cross(UP, V.mul(n, -1)), UP, V.mul(n, -1)), Q.axis([0, 1, 0], T.yaw * DEG * c)); q = Q.mul(q, Q.axis([1, 0, 0], -(T.pitch + (s.gPitch || 0)) * DEG)); C = V.sub(V.mad(p, UP, 0.02), Q.rot(q, [0, 0.045 - MID, at])); } else if (s.man) { const w = s.man.id === 'manual' ? -0.21 : 0.21; C = V.sub(V.mad(p, f, w * go), Q.rot(q, [0, -MID, w * go])); } else { C = V.mad(p, u, MID); if (kick) { const up = Math.max(0, Math.sin(Math.abs(kick)) * 0.36 - (s.p[1] - (s.air ? s.air.y0 : s.p[1]))); C = V.mad(C, u, up); } }
    if (air && !F && this.k.off > 0.02) C = V.mad(C, u, -0.02 * this.k.off);
    // Tricks where the board goes on a little trip of its own
    const lift = F ? Math.sin(Math.min(1, s.flip.s * 1.08) * PI) : 0; if (F && wrap) C = V.mad(C, u, 0.05 * lift); this.board.q = q; this.board.p = V.sub(C, Q.rot(q, [0, MID, 0]));

    // ---- the body
    const planted = st && T.plant, plant = s.air && s.air.plant && s.air.t < 0.2; let want = V.norm(V.lerp(UP, u, air ? 0.8 : s.mode === 'wall' ? 0.72 : 0.35 + 0.6 * Math.min(1, steep * 1.6))); const tip = st && st.id === 'tail' ? clamp(-(s.gPitch || 0) / 90) : 0, side = s.mode === 'ride' && s.slide > 0.02 ? clamp(Math.abs(s.gYaw || 0) / 70) * s.slide : 0; if (st) want = V.norm(V.mad(UP, st.n, 0.12 + tip * 0.8)); if (side) want = V.norm(V.mad(want, f, -0.42 * side * go)); this.bu = V.norm(V.lerp(this.bu, want, 1 - Math.exp(-(air ? 9 : 16) * dt))); k.lean = damp(k.lean, s.mode === 'ride' ? (s.lean || 0) * Math.min(1, spd / 6) * 0.42 : 0, 8, dt);
    let bu = V.norm(V.mad(this.bu, V.cross(f, u), k.lean)); const pt = s.mode === 'ride' && s.push >= 0 ? s.push : -1; if (pt >= 0 && !(this.pt >= 0 && pt >= this.pt)) this.pv = spd; this.pt = pt;
    // push: how much of the body is busy with it. dip: down on the front leg while the other foot is on the ground
    const T1 = contact(this.pv || 0)[1], push = pt >= 0 ? smooth(0, 0.2, pt) * (1 - smooth(0.62, 0.98, pt)) : 0, dip = pt >= 0 ? smooth(0, 0.2, pt) * (1 - smooth(T1 - 0.04, T1 + 0.22, pt)) : 0; k.push = damp(k.push, push, 17, dt); k.dip = damp(k.dip || 0, dip, 17, dt);
    // cruise: rolling along with nothing to do. Soft knees, and a body that never stands quite still
    const easy = s.mode === 'ride' && !s.man && !(s.charge > 0.05) && !(s.wob > 0.3) && !s.slide && !s.pivot ? Math.min(1, spd / 2.5) : 0; k.easy = damp(k.easy || 0, easy, 5, dt); const E = k.easy * (1 - k.push * 0.7), sea = Math.sin(this.t * 1.15) * 0.6 + Math.sin(this.t * 0.47 + 1.3) * 0.4, buzz = (Math.sin(this.t * 7.3) + Math.sin(this.t * 11.9 + 2)) * 0.0016 * Math.min(1, spd / 6), carve = Math.abs(k.lean) * E;
    const apex = air ? 1 - clamp(Math.abs(s.v[1]) / 3.4) : 0, bigAir = air && s.air && s.air.vert ? 0.6 : 1; k.tuck = damp(k.tuck, air ? Math.max(apex * 0.8 * bigAir, F ? 0.75 : 0, g ? (g.tuck ?? 0.8) * gw : 0, popped && tp < 0.09 ? -0.15 : 0.1) : 0, 15, dt); k.crouch = damp(k.crouch, Math.max(s.crouch || 0, G ? 0.38 : 0, st ? 0.45 : 0, s.man ? 0.3 : 0, s.mode === 'wall' ? 0.6 : 0, s.slide * 0.45 + side * 0.2, s.pivot ? 0.3 : 0, steep * 0.45 * (air ? 0 : 1)), 18, dt);
    const low = clamp(Math.max(k.crouch * 0.95, k.tuck)), breathe = Math.sin(this.t * 1.9) * 0.006 * (1 - Math.min(1, spd / 3)); k.bend = damp(k.bend, 0.12 + low * 0.72 + k.push * 0.2 + k.dip * 0.2 + E * (0.07 + sea * 0.025) + carve * 0.3 + (g ? 0.25 * gw : 0) - (g && g.arch ? g.arch * 0.9 * gw : 0), 13, dt);
    // chest: which way the body faces. Regular skaters show it to the right side of the street
    const toe = V.mul(L, -c), spin = air && s.air ? clamp(s.air.sv || 0, -9, 9) : 0, open = (G || st ? 0.3 : 0.42) + k.push * 0.85 + E * (0.16 + sea * 0.05); let tw = open * go; if (air) tw = 0.25 * go; k.twist = damp(k.twist, tw, 9, dt); k.sway = damp(k.sway, spin * 0.055 + (s.charge > 0.05 && s.i ? (s.i.x || 0) * 0.45 : 0), 12, dt); if (s.gYaw) k.face = damp(k.face, clamp(s.gYaw, -90, 90) * DEG * (s.mode === 'ride' && !s.man ? 0.62 : 0.35), 12, dt); else k.face = damp(k.face, 0, 12, dt);
    const hipYaw = (k.push * 1.05 + E * 0.12) * c * go, Zh = V.norm(V.flat(turned(toe, bu, hipYaw + k.face), bu)), Xh = V.cross(bu, Zh), chestYaw = k.twist * c + k.sway + k.face, Zc0 = V.norm(V.flat(turned(toe, bu, chestYaw), bu));
    k.h = damp(k.h, B.stand - low * 0.3 - k.push * 0.01 - k.dip * 0.115 - E * (0.042 + sea * 0.008) - carve * 0.14 + buzz + breathe, 30, dt); const feetUp = F ? 0.05 * lift : 0;
    let H = V.mad(V.mad(V.mad(V.sub(C, V.mul(u, MID)), bu, k.h + feetUp), Zh, -0.05 - low * 0.11), f, (-0.02 + k.push * 0.05 + E * sea * 0.012) * go); if (k.push > 0.01) H = V.mad(H, toe, k.push * 0.045);
    if (s.man) H = V.mad(H, f, (s.man.id === 'manual' ? -0.09 : 0.09) * go); if (G && GRINDS[G.id].at) H = V.mad(H, Q.rot(calm, [0, 0, 1]), Math.sign(GRINDS[G.id].at) * 0.1 * go); if (s.slide > 0.05) H = V.mad(H, V.cross(f, u), -s.slide * 0.1 * Math.sign(s.lean || 1));
    if (side) H = V.mad(H, f, -0.1 * side * go); if (st && st.id === 'tail') H = V.mad(H, st.n, -0.24 * (1 - tip));
    if (planted) return this.handstand(s, dt, st, T, c);

    // ---- feet: where they stand on the board
    const front = c > 0 ? 0 : 1, back = 1 - front, foot = [null, null], turnF = [null, null], onb = (x, y, z, Qq = q) => V.add(C, Q.rot(Qq, [x, y - MID, z])), ch = clamp(s.charge || 0), ankle = 0.115 + B.foot, flat = Q.mul(base, Q.axis([0, 1, 0], (s.gYaw || 0) * DEG)), nz = this.rev ? -1 : 1, dir = nose * go;
    const zF = lerp(0.2, 0.05, ch) * (F ? 1.1 : 1), zB = -lerp(0.24, 0.33, ch), fz = dir > 0 ? zF : -zB, bz = dir > 0 ? zB : -zF; const qF = F ? still : q;
    for (const [i, z, isF] of [[front, fz, 1], [back, bz, 0]]) { // feet belong to the way you stand, not to the painted nose
      let P = [0, ankle, z * nz], w = 0; if (F) { const out = smooth(0, 0.18, s.flip.s) * (1 - smooth(0.72, 0.97, s.flip.s)), kickX = isF ? (F.roll ? Math.sign(F.roll) * 0.15 * c * nz : 0) : F.yaw ? -Math.sign(F.yaw) * 0.12 * c * nz : 0; P = [kickX * out, ankle + (0.17 + (wrap && !isF ? -0.09 : 0)) * out, z * nz * (1 - 0.15 * out)]; w = out; }
      foot[i] = onb(...P, F ? (w > 0 ? Q.slerp(q, qF, 1) : qF) : q); const yy = Q.rot(F ? qF : q, UP), face = turned(V.norm(V.flat(toe, yy)), yy, ((isF ? 0.32 : 0.05) * c + (isF ? k.push * 0.9 * c : 0)) * go + k.face); turnF[i] = [yy, V.norm(V.flat(face, yy))];
    }
    if (g && g.off && gw > 0) this.kickOut(g, gw, foot, turnF, front, back, H, bu, toe, f, C, c);
    // pushing: the back foot leaves the board, runs along the ground and comes back
    if (pt >= 0 && u[1] > 0.6) { const i = go > 0 ? back : front, d = V.sub(foot[i], p), on = [V.dot(d, L), V.dot(d, u), V.dot(d, f)], [x, y, z, down] = stride(pt, this.pv, on, -0.19 * c, go); foot[i] = V.add(p, V.add(V.add(V.mul(L, x), V.mul(u, y)), V.mul(f, z))); this.leg = z * go; const w = smooth(0, 0.18, pt) * (1 - smooth(0.78, 1, pt)), to = V.norm(V.lerp(turnF[i][1], V.mul(f, go), w)), cs = Math.cos(down), sn = Math.sin(down); turnF[i] = [V.add(V.mul(u, cs), V.mul(to, sn)), V.sub(V.mul(to, cs), V.mul(u, sn))]; }
    if (plant) { const i = s.air.plant === 'nocomply' || s.air.plant === 'hippy' ? front : back; if (s.air.plant !== 'hippy') foot[i] = V.mad(V.mad(V.add(p, [0, s.air.y0 - p[1] + B.foot, 0]), toe, 0.24), f, -0.1 * go); }
    if (st) this.stallFeet(T, foot, turnF, front, back, C, q, st, c, ankle);

    // Legs too short? Then the hips come down.
    for (let n = 0; n < 2; n++) for (const i of [0, 1]) { const hj = V.mad(H, Xh, i === 0 ? B.hip : -B.hip), d = V.sub(foot[i], hj), l = V.len(d), max = (B.thigh + B.shin) * 0.985; if (l > max) H = V.mad(H, d, ((l - max) / l) * 0.8); }
    this.finish(s, dt, { H, bu, Zh, Xh, Zc0, foot, turnF, c, go, g, gw, C, q, air, spd, low, front, back, look, F });
  }

  // Everything above the hips, shared by riding and walking.
  finish(s, dt, o) {
    const k = this.k, { H, bu, Zh, Xh, Zc0, foot, turnF, c, go, g, gw, C, q, air, spd, front, back } = o, Xc0 = V.cross(bu, Zc0), up = V.norm(turned(bu, V.cross(bu, Zh), k.bend)); let Zc = V.norm(V.flat(Zc0, up)), Xc = V.cross(up, Zc);
    const N = V.mad(H, up, B.spine), M = V.mad(V.mad(H, up, B.spine * 0.5), Zh, -0.035 - k.bend * 0.05), S = [V.mad(V.mad(N, Xc, B.shoulder), up, -0.07), V.mad(V.mad(N, Xc, -B.shoulder), up, -0.07)];
    // head: looks where you go
    let ahead = o.look || (spd > 0.6 && !o.walk ? V.mul(s.v, 1 / spd) : o.walk ? Zc : V.norm(V.add(V.mul(Zc, 0.8), V.mul(s.f, 0.6 * go)))); ahead = V.norm(V.add(V.flat(ahead, up), V.mul(up, clamp(V.dot(ahead, up), -0.6, 0.6) * 0.75))); const cz = V.dot(V.norm(V.flat(ahead, up)), Zc); if (cz < 0.05) ahead = V.norm(V.lerp(ahead, Zc, 0.45)); this.hd = this.hd ? V.norm(V.lerp(this.hd, ahead, 1 - Math.exp(-11 * dt))) : ahead; if (!(V.len(this.hd) > 0.5)) this.hd = ahead; const tum = o.tumble || 0; if (tum) this.hd = V.norm(V.lerp(this.hd, Zc, tum));
    const hu = V.norm(V.flat(V.norm(V.add(V.mul(up, 0.6 + tum), V.mul(UP, 0.7 * (1 - tum)))), this.hd)), HD = V.mad(V.mad(N, up, 0.075), hu, 0.12);
    // arms
    const bal = s.grind || s.man || s.stall ? 1 : 0, hang = air ? 0.75 + (o.F ? 0.2 : 0) : bal ? 0.95 : s.mode === 'ride' && s.pop < 0.05 ? 0.2 : 0.18 + Math.min(0.24, spd * 0.03) + (s.charge > 0.05 ? -0.1 : 0) + Math.abs(k.lean) * 0.5 + (s.wob || 0) * 0.6; k.arm = damp(k.arm, hang, 10, dt); const tip = (s.grind ? s.grind.bal : s.man ? s.man.bal : s.stall ? s.stall.bal || 0 : 0) || 0, a = k.arm, el = [], hands = [];
    for (const i of [0, 1]) {
      const sg = i === 0 ? 1 : -1, fr = i === front ? 1 : -1; let P = [sg * (0.08 + a * 0.27), -0.33 + a * 0.36 + tip * sg * 0.12, 0.05 + 0.05 * (1 - a) + (i === front ? 0.02 : 0)];
      if (k.push > 0.02 && !o.walk) { /* like walking: the arm on the side of the pushing leg goes the other way */ const sw = clamp((this.leg || 0) * 2.2, -1.2, 1) * k.push * fr * go; P = V.add(P, [sg * 0.03 * k.push, 0.04 * k.push + Math.max(0, sw) * 0.1, sw * 0.23]); } else if (!o.walk && s.mode === 'ride' && k.easy > 0.02) { const e = k.easy; P = V.add(P, [sg * (0.02 + 0.012 * Math.sin(this.t * 1.15 + i * 1.9)) * e, (i === front ? 0.03 : 0.005) * e + Math.sin(this.t * 0.9 + i * 2.4) * 0.012 * e, (i === front ? 0.045 : -0.015) * e + Math.sin(this.t * 1.15 + i * PI) * 0.018 * e]); } if (s.crouch > 0.3 && !air) P = V.add(P, [sg * 0.03, 0.02, 0.07 * s.crouch]); P[0] += Math.sin(this.t * 1.7 + i * 2) * 0.006; P[2] += k.sway * 0.2 * sg;
      if (o.hands && o.hands[i]) P = o.hands[i]; this.hand[i] = V.lerp(this.hand[i], P, 1 - Math.exp(-(o.hands ? 22 : 13) * dt)); const l = this.hand[i]; let W = V.add(S[i], V.add(V.add(V.mul(Xc, l[0]), V.mul(up, l[1])), V.mul(Zc, l[2])));
      if (g && gw > 0 && (g.hand === 'a' || (g.hand === 'f') === (i === front))) { const at = V.add(C, Q.rot(q, [(g.side || 0) * -0.12 * c + (g.hand === 'a' ? sg * 0.09 : 0), 0.02, g.x * (g.x > 0.4 || g.x < -0.4 ? 0.92 : 0.8) * (this.rev ? -1 : 1) * go])); W = V.lerp(W, at, gw); }
      if (o.handAt && o.handAt[i]) W = V.lerp(W, o.handAt[i][0], o.handAt[i][1]); const [E, T] = reach(S[i], W, B.arm, B.fore, V.add(V.add(V.mul(Zc, -0.8), V.mul(up, -0.55 + a * 0.3)), V.mul(Xc, sg * 0.45))); el[i] = E; hands[i] = T;
    }
    // knees
    const kn = [], ft = []; for (const i of [0, 1]) { const sg = i === 0 ? 1 : -1, hj = V.mad(H, Xh, sg * B.hip), [K, T] = reach(hj, foot[i], B.thigh, B.shin, V.add(V.add(V.mul(Zh, 0.6), V.mul(turnF[i][1], 0.75)), V.mul(Xh, sg * 0.22))); kn[i] = K; ft[i] = T; }
    this.write({ H, N, M, HD, bu, up, Xh, Zh, Xc, Zc, S, el, hands, kn, ft, turnF, hz: this.hd, hu });
  }

  // Long hair and capes hang on a soft spring: they lag behind when you speed up and swing when you turn.
  // It goes to the drawing code as a small turn, in the place of body part 6.
  swing(p, x, y, z) {
    const w = this.sw, dt = clamp(this.dt || 0.016, 0.001, 0.05), at = w.p || p, far = V.len(V.sub(p, at)) > 1.5, v = far || !w.p ? [0, 0, 0] : V.mul(V.sub(p, at), 1 / dt), a = V.mul(V.sub(v, w.v || v), 1 / dt); w.p = p.slice(); w.v = V.lerp(w.v || v, v, Math.min(1, dt * 12));
    const g = V.add(V.add([0, -9.8, 0], V.mul(v, -0.75)), V.mul(a, -0.12)), want = [clamp(V.dot(g, z) / 24, -0.34, 0.07), clamp(V.dot(g, x) / 26, -0.26, 0.26)];
    for (const i of [0, 1]) { w[i + 2] += ((want[i] - w[i]) * 90 - w[i + 2] * 9) * dt; w[i] = clamp(w[i] + w[i + 2] * dt, i ? -0.32 : -0.42, i ? 0.32 : 0.1); if (!Number.isFinite(w[i])) w[i] = w[i + 2] = 0; }
    const J = this.J; J[48] = p[0]; J[49] = p[1]; J[50] = p[2]; J[51] = 1; J[52] = -w[0] / 2; J[53] = 0; J[54] = w[1] / 2; J[55] = 1; void y;
  }
  write(o) {
    const J = this.J, part = (i, p, x, y, z) => { const a = i * 8, q = Q.basis(x, y, z); J[a] = p[0]; J[a + 1] = p[1]; J[a + 2] = p[2]; J[a + 3] = 1; J[a + 4] = q[0]; J[a + 5] = q[1]; J[a + 6] = q[2]; J[a + 7] = q[3]; }, limb = (i, A, M, Z, s0, s1) => { let a = 64 + i * 20; for (const v of [A, M, Z, s0, s1]) { J[a] = v[0]; J[a + 1] = v[1]; J[a + 2] = v[2]; J[a + 3] = 1; a += 4; } };
    part(0, o.H, o.Xh, o.bu, o.Zh); const hx = V.norm(V.cross(o.hu, o.hz)), hy = V.cross(o.hz, hx); part(1, o.HD, hx, hy, o.hz); part(7, o.N, o.Xc, o.up, o.Zc);
    this.swing(o.HD, hx, hy, o.hz);
    for (const i of [0, 1]) { const sg = i === 0 ? 1 : -1, d = V.norm(V.sub(o.hands[i], o.el[i])), z = V.norm(V.flat(V.add(o.Zc, V.mul(o.Xc, -sg * 0.6)), d)), x = V.cross(V.mul(d, -1), z); part(2 + i, o.hands[i], x, V.mul(d, -1), z); const [y, tz] = o.turnF[i]; part(4 + i, o.ft[i], V.cross(y, tz), y, tz); const as = V.norm(V.flat(z, V.norm(V.sub(o.el[i], o.S[i])))); limb(i, o.S[i], o.el[i], o.hands[i], as, z); limb(2 + i, V.mad(o.H, o.Xh, sg * B.hip), o.kn[i], o.ft[i], o.Xh, V.cross(y, tz)); }
    limb(4, V.mad(o.H, o.bu, -0.07), o.M, o.N, o.Xh, o.Xc);
  }
  // Feet that leave the board during a grab: airwalk, judo, madonna...
  kickOut(g, w, foot, turnF, fr, bk, H, bu, toe, f, C, c) {
    const to = (i, P) => { foot[i] = V.lerp(foot[i], P, w); }, at = (a, b, z) => V.add(V.add(V.mad(H, bu, a), V.mul(toe, b)), V.mul(f, z)); if (g.off === 'f') to(fr, g.kick > 0 ? at(-0.22, 0.42, 0.22) : at(-0.42, -0.3, 0.3)); else if (g.off === 'b') to(bk, at(-0.44, -0.12, -0.42)); else if (g.off === 'w') { const s = Math.sin(this.t * 9); to(fr, at(-0.42, 0.24 * s, 0.26)); to(bk, at(-0.42, -0.24 * s, -0.24)); } else if (g.off === 's') { to(fr, at(-0.3, -0.36, 0.1)); to(bk, at(-0.36, -0.36, -0.12)); } else if (g.off === 'c') { to(fr, at(-0.54, 0, 0.07)); to(bk, at(-0.54, 0, -0.07)); }
  }
  stallFeet(T, foot, turnF, fr, bk, C, q, st, c, ankle) { const z = Q.rot(q, [0, 0, 1]), y = Q.rot(q, UP), t = V.norm(V.flat(V.mul(V.cross(z, y), c), y)); for (const [i, a] of [[fr, 0.2], [bk, -0.24]]) { foot[i] = V.add(C, Q.rot(q, [0, ankle - MID, a])); turnF[i] = [y, t]; } }
  // Upside down on one hand.
  handstand(s, dt, st, T, c) {
    const n = st.n, k = smooth(0, 0.28, st.t), out = 1 - smooth(0.85, 1.05, st.t) * (s.i && s.i.grab ? 0 : 1), w = k, d = V.cross(UP, n), side = T.front ? -1 : 1, p = V.mad(s.p, UP, 0.05), body = V.norm(V.add(V.mul(UP, -lerp(0.15, 1, w)), V.mul(n, lerp(0.9, 0.24, w)))), H = V.add(V.mad(p, UP, lerp(0.35, 0.92, w)), V.mul(n, lerp(0.45, 0.12, w))), Zh = V.norm(V.flat(V.mul(d, side), body)), Xh = V.cross(body, Zh), C = V.mad(V.mad(H, body, -0.36), n, 0.1 * w), f = V.norm(V.flat(V.mul(n, -1), body)), by = V.norm(V.mul(body, 1)), q = Q.basis(V.cross(by, f), by, f);
    this.board.q = q; this.board.p = V.sub(C, Q.rot(q, [0, MID, 0])); const foot = [], turnF = [], fr = c > 0 ? 0 : 1; for (const [i, a] of [[fr, 0.2], [1 - fr, -0.22]]) { foot[i] = V.add(C, Q.rot(q, [0, 0.115 + B.foot - MID, a])); turnF[i] = [by, V.norm(V.flat(Zh, by))]; }
    const hand = T.front ? fr : 1 - fr, handAt = []; handAt[hand] = [p, w]; handAt[1 - hand] = [V.add(C, Q.rot(q, [0.1 * c, 0, 0.05])), w]; this.k.bend = 0.1; this.bu = body; void out; this.finish(s, dt, { H, bu: body, Zh, Xh, Zc0: Zh, foot, turnF, c, go: 1, g: null, gw: 0, C, q, air: false, spd: 0, front: fr, back: 1 - fr, handAt, look: V.norm(V.mad(n, UP, -0.4)) });
  }

  // ---- falling: the body follows the floppy doll
  fall(s) {
    const P = s.doll.P, H = P[PT.hips], N = P[PT.neck], up = V.norm(V.sub(N, H)); let x = V.add(V.sub(P[PT.kneeL], P[PT.kneeR]), V.sub(P[PT.elbowL], P[PT.elbowR])); x = V.norm(V.flat(x, up)); const z = V.cross(x, up), hz = V.norm(V.flat(z, V.norm(V.sub(P[PT.head], N)))), S = [V.mad(V.mad(N, x, B.shoulder), up, -0.07), V.mad(V.mad(N, x, -B.shoulder), up, -0.07)], turnF = [0, 1].map((i) => { const k = P[i ? PT.kneeR : PT.kneeL], t = P[i ? PT.footR : PT.footL], y = V.norm(V.sub(k, t)); return [y, V.norm(V.flat(z, y))]; });
    this.hd = hz; this.write({ H, N, M: V.mad(V.lerp(H, N, 0.5), z, -0.03), HD: V.mad(P[PT.head], up, 0), bu: up, up, Xh: x, Zh: z, Xc: x, Zc: z, S, el: [P[PT.elbowL], P[PT.elbowR]], hands: [P[PT.handL], P[PT.handR]], kn: [P[PT.kneeL], P[PT.kneeR]], ft: [P[PT.footL], P[PT.footR]], turnF, hz, hu: up });
    this.board.p = V.sub(s.doll.board.p, Q.rot(s.doll.board.q, [0, MID, 0])); this.board.q = s.doll.board.q;
  }

  // ---- on foot, with the board under one arm
  // On foot. Every step is worked out from the rhythm of your walk (F.ph), so your feet fit your speed.
  walk(s, dt, look) {
    const F = s.foot, k = this.k, c = s.goofy ? -1 : 1, z = [Math.sin(F.yaw), 0, Math.cos(F.yaw)], x = V.cross(UP, z), p = [s.p[0], F.vis, s.p[2]], ph = F.ph, em = s.emote, sit = em && em.id === 'sit' ? smooth(0, 0.4, em.t) : 0, car = c > 0 ? 1 : 0, free = 1 - car, sg = [1, -1], dip = Math.min(1, F.dip || 0);
    const jog = smooth(1.2, 4, F.spd), run = smooth(3.6, 5.2, F.spd), mv = F.on ? Math.min(1, F.spd / 1.2) : 0, st = lerp(0.62, 0.36, jog), mid = ph - PI * st, bob = Math.cos(2 * mid), calm = 1 - mv;
    // lean into turns, and forwards when you speed up
    const rate = this.y0 === undefined || dt <= 0 ? 0 : clamp(angDiff(this.y0, F.yaw) / dt, -6, 6), acc = dt > 0 && this.s0 !== undefined ? clamp((F.spd - this.s0) / dt, -14, 14) : 0; this.y0 = F.yaw; this.s0 = F.spd; k.tilt = damp(k.tilt, F.climb ? 0 : rate * Math.min(1, F.spd / 4) * 0.055, 8, dt); k.acc = damp(k.acc, F.climb ? 0 : acc * 0.014, 7, dt);
    let bu = V.norm(V.mad(UP, x, k.tilt)), Z = z, bend = 0.04 + jog * 0.1 + run * 0.13 + k.acc + dip * 0.5 + sit * 0.1 + Math.sin(this.t * 1.9) * 0.012 * calm, H = V.mad(p, UP, 0.565 - jog * 0.022 + bob * lerp(0.014, -0.034, jog) * mv - dip * 0.2 - sit * 0.4); H = V.mad(V.mad(H, x, Math.cos(mid) * 0.016 * mv + Math.sin(this.t * 0.8) * 0.012 * calm * (1 - sit)), z, jog * 0.02);
    // feet: on the ground they go straight back, then they swing forwards again
    const BB = s.hoop || null, go = BB && BB.dir && F.on ? V.spin(z, UP, BB.dir) : z, S = lerp(0.15, 0.34, smooth(0.5, 4.5, F.spd)), foot = [], turnF = [], hold = [null, null]; let tumble = 0;
    for (const i of [0, 1]) {
      const f = (((ph / TAU + i / 2) % 1) + 1) % 1; let y, zz, tip; if (f < st) { const r = f / st; zz = lerp(S, -S, r); y = smooth(0.62, 1, r) * 0.05; tip = smooth(0.55, 1, r) * 0.7 - (1 - smooth(0, 0.22, r)) * 0.34; } else { const r = (f - st) / (1 - st); zz = lerp(-S, S, smooth(0, 1, r)); y = Math.sin(Math.pow(r, 0.8) * PI) * (0.05 + jog * 0.13 + run * 0.05) + 0.05 * (1 - smooth(0, 0.4, r)); tip = 0.7 * (1 - smooth(0.1, 0.7, r)) - 0.34 * smooth(0.6, 1, r); }
      y *= mv; tip *= mv; zz = lerp(i === free ? 0.035 : -0.03, zz, mv); if (!F.on) { const u = smooth(-2.5, 2.5, F.vy || 0), l = i === free; zz = lerp(l ? 0.11 : -0.05, l ? 0.15 : -0.17, u); y = lerp(l ? 0.02 : 0.07, l ? 0.22 : 0.05, u); tip = lerp(0.35, l ? 0.2 : 0.9, u); } if (sit) { y = lerp(y, 0.02, sit); zz = lerp(zz, 0.42, sit); }
      foot[i] = V.add(p, V.add(V.add(V.mul(x, sg[i] * (0.085 - jog * 0.02 + sit * 0.05 + (BB && BB.act === 'guard' ? 0.07 : 0))), V.mul(go, zz)), [0, y + B.foot, 0])); const t = V.norm(V.add(V.mad(z, x, sg[i] * (0.14 + calm * 0.12)), [0, -tip * 0.6, 0])); turnF[i] = [V.norm(V.flat(UP, t)), t];
    }
    // arms: the free one swings against the legs, the other one carries the board
    let hands = []; for (const i of [0, 1]) { const w = -Math.cos(ph + i * PI) * mv; hands[i] = i === car ? [sg[i] * 0.13, -0.3 - bob * 0.012 * mv, 0.06 + w * 0.05] : [sg[i] * (0.07 - run * 0.03 * w), lerp(-0.34, -0.2 + 0.1 * Math.max(0, w), jog), lerp(0.04 + w * 0.13, 0.08 + w * 0.22, jog)]; if (!F.on) { const u = smooth(-2.5, 2.5, F.vy || 0); hands[i] = i === car ? [sg[i] * 0.2, -0.16, 0.08] : [sg[i] * lerp(0.3, 0.14, u), lerp(0.14, 0.05, u), lerp(0.02, 0.24, u)]; } }
    // ladders: hands and feet hold on to real steps, one after the other
    if (F.ladder) { const u = p[1] / 0.3, top = (F.ladder.y1 ?? 1e9) + 0.03, step = (o) => { const q = (u + o) / 2, n = Math.floor(q); return (n * 2 - o + 2 * smooth(0.55, 1, q - n)) * 0.3; }; for (const i of [0, 1]) { hold[i] = [V.add(V.mad(V.mad([p[0], 0, p[2]], x, sg[i] * 0.13), z, 0.28), [0, Math.min(top, step(i) + 1.12), 0]), 1]; foot[i] = V.add(V.mad(V.mad([p[0], 0, p[2]], x, sg[i] * 0.09), z, 0.2), [0, step(1 - i) + 0.34, 0]); } H = V.mad(H, z, -0.05); bend = 0.08; }
    let gaze = null; if (F.climb) { const o = this.clamber(F.climb, clamp(F.climb.t / F.climb.T), p, x, z, free); H = o.hip; bend = o.bend; bu = o.bu; gaze = o.gaze; hands = o.hands; for (const i of [0, 1]) { foot[i] = o.foot[i]; turnF[i] = o.turnF[i]; hold[i] = o.hold[i]; } }
    // a roll after a long way down: head first, around like a ball, and up again
    else if (F.roll >= 0) { const r = F.roll, a = smooth(0, 0.16, r) * (1 - smooth(0.76, 1, r)), th = TAU * smooth(0.03, 0.9, r); bu = V.spin(UP, x, th); Z = V.spin(z, x, th); tumble = a; const m = V.mad(p, UP, 0.29); H = V.lerp(H, V.mad(V.mad(m, bu, -0.13), Z, -0.05), a); bend = lerp(bend, 1.25, a); for (const i of [0, 1]) { foot[i] = V.lerp(foot[i], V.mad(V.mad(V.mad(H, Z, 0.2), bu, -0.14), x, sg[i] * 0.09), a); turnF[i] = [V.norm(V.lerp(turnF[i][0], bu, a)), V.norm(V.lerp(turnF[i][1], Z, a))]; hands[i] = V.lerp(hands[i], [sg[i] * 0.04, -0.3, 0.2], a); } }
    // with a basketball (js/hoops/body.js)
    this.ball = null; if (BB) { const o = body(BB, p, x, z, F.spd, !F.on); H = V.mad(H, UP, -o.low); if (o.back) H = V.mad(H, z, -o.back); bend += o.bend; const hs = o.hands || []; for (const i of [0, 1]) { if (hs[i]) hands[i] = hs[i]; else if (i === car && F.on && !o.hold[i]) { const w = -Math.cos(ph + i * PI) * mv; hands[i] = [sg[i] * (0.07 - run * 0.03 * w), lerp(-0.34, -0.2 + 0.1 * Math.max(0, w), jog), lerp(0.04 + w * 0.13, 0.08 + w * 0.22, jog)]; } if (o.hold[i]) hold[i] = o.hold[i]; } 
      // legs for dunks: [to the side, up, ahead], seen from the spot below you
      if (o.feet) for (const i of [0, 1]) { const f = o.feet[i], w = o.feetK, t = V.norm(V.mad(z, UP, -(o.toe || 0) * 1.3)); foot[i] = V.lerp(foot[i], V.add(p, V.add(V.add(V.mul(x, sg[i] * f[0]), V.mul(z, f[2])), [0, f[1] + B.foot, 0])), w); const t2 = V.norm(V.lerp(turnF[i][1], t, w)); turnF[i] = [V.norm(V.flat(UP, t2)), t2]; }
      // the ball never jumps when one move turns into the next one
      if (o.ball) { const d = V.sub(o.ball, p); let q = [V.dot(d, x), d[1], V.dot(d, z)]; if (BB.act !== this.bAct) { this.b0 = this.b1; this.bT = 0.12; this.bAct = BB.act; } if (this.bT > 0 && this.b0) { const w = smooth(0, 1, 1 - this.bT / 0.12), n = V.lerp(this.b0, q, w), m = V.sub(n, q), D = V.add(V.add(V.mul(x, m[0]), V.mul(z, m[2])), [0, m[1], 0]); o.ball = V.add(o.ball, D); for (const i of [0, 1]) if (o.hold[i]) hold[i] = [V.add(o.hold[i][0], D), o.hold[i][1]]; q = n; } this.bT = Math.max(0, (this.bT || 0) - dt); this.b1 = q; } else { this.b1 = null; this.bAct = BB.act; this.bT = 0; }
      this.ball = o.ball; gaze = o.look || BB.look || gaze; }
    // no jumps between two kinds of moving: the old legs melt into the new ones
    const key = F.climb ? 10 + F.climb.kind : F.ladder ? 2 : F.roll >= 0 ? 4 : F.on ? 1 : 3, rel = (a) => V.sub(a, p); if (key !== this.fk) { this.f0 = this.blend > 0 ? null : this.f1; this.fb = 0.13; this.fk = key; } if (this.fb > 0 && this.f0) { const w = smooth(0, 1, 1 - this.fb / 0.13), o = this.f0; H = V.add(p, V.lerp(o.H, rel(H), w)); bu = V.norm(V.lerp(o.bu, bu, w)); for (const i of [0, 1]) { foot[i] = V.add(p, V.lerp(o.foot[i], rel(foot[i]), w)); const t = V.norm(V.lerp(o.t[i], turnF[i][1], w)); turnF[i] = [V.norm(V.flat(turnF[i][0], t)), t]; } this.fb -= dt; } this.f1 = { H: rel(H), bu, foot: foot.map(rel), t: turnF.map((q) => q[1]) };
    // no shoe goes into the ground: a foot that tilts is lifted until its heel and toes are on top of it
    if (F.on && !F.climb && !F.ladder && !(F.roll >= 0)) for (const i of [0, 1]) { const [n, t] = turnF[i], low = foot[i][1] - p[1] - SOLE[0] * n[1] + Math.min(SOLE[1] * t[1], SOLE[2] * t[1]); if (low < 0.001) foot[i] = V.mad(foot[i], UP, 0.001 - low); }
    k.bend = F.climb || F.roll >= 0 ? damp(k.bend, bend, 26, dt) : damp(k.bend, bend, 12, dt); if (em) this.emote(em, hands, car);
    // hips and shoulders turn against each other
    const hy = Math.cos(ph) * 0.15 * mv * (F.climb ? 0 : 1), X = V.norm(V.mad(x, z, hy)), Zh = tumble ? Z : V.norm(V.cross(X, UP)), Zc0 = tumble ? Z : V.norm(V.mad(z, x, Math.cos(ph) * 0.16 * mv)); if (F.climb) bu = V.norm(bu);
    this.finish(s, dt, { H, bu, Zh, Xh: tumble ? x : X, Zc0, foot, turnF, c, go: 1, g: null, gw: 0, C: p, q: [0, 0, 0, 1], air: false, spd: F.spd, front: car ? 0 : 1, back: car, walk: true, hands, handAt: hold, tumble, look: gaze || (tumble ? null : look || z) }); this.bu = UP.slice();
    // the board hangs at your side, or on your back when you need both hands
    const sc = sg[car], J = this.J, hb = 16 + car * 8, hp = [J[hb], J[hb + 1], J[hb + 2]], fw = V.norm(V.mad(Z, bu, 0.28)), out = V.norm(V.flat(V.mul(x, -sc), fw)); this.board.q = Q.basis(V.cross(out, fw), out, fw); this.board.p = V.add(hp, V.mad(V.mul(x, sc * 0.055), bu, 0.03));
    k.strap = damp(k.strap, BB || F.ladder || (F.climb && F.climb.kind && F.climb.kind < 3) ? 1 : 0, 15, dt); if (k.strap > 0.01) { const N = [J[56], J[57], J[58]], sp = V.norm(V.sub(N, H)), w2 = V.norm(V.flat(Z, sp)), bk = V.mad(V.lerp(H, N, 0.55), w2, -0.24), up2 = V.norm(V.mad(sp, x, 0.35)), o2 = V.norm(V.flat(w2, up2)); this.board.q = Q.slerp(this.board.q, Q.basis(V.cross(o2, up2), o2, up2), k.strap); this.board.p = V.lerp(this.board.p, bk, k.strap); }
    // sitting, clapping and dancing need both hands: the board waits on the ground
    k.down = damp(k.down, em && (sit || em.id === 'clap' || em.id === 'dance') ? 1 : 0, 13, dt); if (k.down > 0.01) { this.board.q = Q.slerp(this.board.q, Q.basis(x, UP, z), k.down); this.board.p = V.lerp(this.board.p, V.add(p, V.mul(x, sc * 0.4)), k.down); }
  }
  // Climbing and vaulting. Hands and feet go to real spots on the wall. q = how far along (0 to 1). See climbPath in walk.js
  clamber(C, q, p, x, z, free) {
    const [f0, y0] = climbPath(C, q), A = V.mad(V.mad(p, z, -f0), UP, -y0), at = (f, y, side = 0) => V.mad(V.mad(V.mad(A, z, f), UP, y), x, side), sg = [1, -1], { kind, H, D, ed, th } = C, on = Math.min(ed + 0.15, D + 0.03), a = free, b = 1 - free, foot = [], turnF = [], hold = [null, null], hands = [[0.1, -0.2, 0.15], [-0.1, -0.2, 0.15]]; let hip = p, bend = 0.1, bu = UP, gaze = null;
    // a foot on its way from one spot to another, t = 0 to 1, arc = how high it swings. tip: toes down
    const go = (i, t, A0, B0, arc, wide = 0) => { foot[i] = at(lerp(A0[0], B0[0], t), lerp(A0[1], B0[1], t) + Math.sin(t * PI) * arc + B.foot, sg[i] * (0.085 + Math.sin(t * PI) * wide)); }, toes = (i, tip) => { const t = V.norm(V.mad(z, UP, -tip)); turnF[i] = [V.norm(V.flat(UP, t)), t]; };
    if (kind === 0) { // one big step: foot up, hand on the knee, push
      const u = smooth(0.02, 0.42, q), v = smooth(0.4, 0.95, q), h = hump(q, 0, 0.98); go(a, u, [0.04, 0], [on, H], 0.1); go(b, v, [-0.05, 0], [D, H], 0.12); toes(a, 0.4 * hump(q, 0, 0.42)); toes(b, 0.8 * hump(q, 0.2, 0.9)); hip = V.mad(V.mad(p, UP, 0.565 - 0.09 * h), z, 0.05 * h); bend = 0.08 + 0.62 * h; hold[a] = [V.mad(V.mad(foot[a], UP, 0.28), z, 0.06), smooth(0.2, 0.4, q) * (1 - smooth(0.62, 0.85, q))];
    } else if (kind === 1) { // both hands on top, push up, one foot over the edge, then the other
      const w = smooth(0.02, 0.15, q) * (1 - smooth(0.76, 0.93, q)), sq = hump(q, 0, 0.27), lean = smooth(0.26, 0.5, q) * (1 - smooth(0.74, 0.99, q)), up = smooth(0.19, 0.34, q), hang = [ed - 0.08, y0 + 0.03]; for (const i of [0, 1]) hold[i] = [at(ed + 0.07, H + 0.035, sg[i] * 0.17), w];
      hip = V.mad(V.mad(p, UP, 0.565 - 0.17 * sq - 0.04 * lean), z, -0.1 * lean); bend = 0.1 + 0.35 * sq + 0.95 * lean; const u = smooth(0.42, 0.7, q), v = smooth(0.68, 0.98, q); if (u > 0) go(a, u, hang, [on, H], 0.08, 0.07); else go(a, up, [0.04, 0], hang, 0); if (v > 0) go(b, v, [ed - 0.08, y0 + 0.03], [D, H], 0.08, 0.05); else go(b, up, [-0.04, 0], hang, 0); toes(a, 0.9 * up * (1 - u)); toes(b, 0.9 * up * (1 - v));
    } else if (kind === 2) { // jump, hang from the edge, walk up the wall, over it
      const w = smooth(0.05, 0.14, q) * (1 - smooth(0.84, 0.96, q)), sq = hump(q, 0, 0.12), pull = smooth(0.3, 0.66, q), lean = smooth(0.52, 0.72, q) * (1 - smooth(0.82, 1, q)), wall = smooth(0.13, 0.27, q); for (const i of [0, 1]) { hold[i] = [at(ed + 0.05, H + 0.03, sg[i] * 0.18), w]; hands[i] = q < 0.3 ? [sg[i] * 0.09, 0.38, 0.14] : [sg[i] * 0.1, -0.2, 0.15]; }
      hip = V.mad(V.mad(p, UP, 0.565 - 0.12 * sq), z, -0.07 * wall * (1 - lean) - 0.06 * lean); bend = 0.04 + 0.35 * sq + 0.14 * pull * (1 - lean) + 1 * lean; const u = smooth(0.62, 0.82, q), v = smooth(0.79, 0.99, q); for (const i of [0, 1]) { const m = pull * 2.6 + i * 0.5, l = Math.abs(Math.sin(m * PI)), W = [ed - 0.075 - l * 0.05 * (1 - Math.abs(Math.cos(m * PI))), y0 + 0.08 + l * 0.17], t = i === a ? u : v; if (t > 0) go(i, t, W, [i === a ? on : D, H], 0.08, 0.08); else { const j = smooth(0.03, 0.12, q); go(i, wall, [lerp(i ? -0.04 : 0.04, -0.1, j), y0 + lerp(0, 0.02, j)], W, 0); } toes(i, lerp(0.9 * smooth(0.04, 0.12, q), -0.25, wall) * (1 - t)); } if (q < 0.62) gaze = V.norm(V.mad(z, UP, 0.9 * (1 - smooth(0.4, 0.62, q))));
    } else { // one hand on top, both legs swing past on the other side
      const sf = sg[a], h = smooth(0.05, 0.3, q) * (1 - smooth(0.62, 0.93, q)), swing = lerp(-0.26, 0.28, smooth(0.14, 0.74, q)); hold[a] = [at(ed + Math.min(th * 0.5, 0.3), H + 0.035, sf * 0.24), smooth(0.03, 0.17, q) * (1 - smooth(0.6, 0.78, q))]; hands[a] = [sf * 0.16, lerp(-0.15, 0.05, h), 0.12]; hands[b] = [-sf * 0.3, -0.02 + 0.08 * h, 0]; bu = V.norm(V.mad(V.mad(UP, x, sf * 0.52 * h), z, 0.14 * h)); hip = V.mad(V.mad(p, UP, 0.565 - 0.1 * hump(q, 0.86, 1.14)), x, -sf * 0.08 * h); bend = 0.12 + 0.3 * h;
      for (const i of [0, 1]) { const l = i === a ? 0.07 : -0.07; foot[i] = at(f0 + (swing + l) * Math.max(h, 0.5), y0 + 0.36 * h + (i === a ? 0.04 * h : 0) + B.foot, lerp(sg[i] * 0.085, -sf * 0.36 + sg[i] * 0.05, h)); toes(i, 0.55 * h); }
    }
    return { hip, bend, bu, foot, turnF, hold, hands, gaze };
  }
  emote(em, h, car) { const t = em.t, w = Math.sin(t * 9); if (em.id === 'wave') h[1 - car] = [(car ? 1 : -1) * (0.16 + w * 0.09), 0.27, 0.06]; else if (em.id === 'cheer') { h[0] = [0.13, 0.3 + w * 0.04, 0.03]; h[1] = [-0.13, 0.3 - w * 0.04, 0.03]; } else if (em.id === 'clap') { const a = Math.abs(w) * 0.12; h[0] = [-0.1 + a, -0.05, 0.25]; h[1] = [0.1 - a, -0.05, 0.25]; } else if (em.id === 'dance') { h[0] = [0.22, 0.02 + w * 0.16, 0.12]; h[1] = [-0.22, 0.02 - w * 0.16, 0.12]; } else if (em.id === 'sit') { h[0] = [0.1, -0.3, -0.12]; h[1] = [-0.1, -0.3, -0.12]; } }
}
export { TAU };
