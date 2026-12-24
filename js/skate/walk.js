// On foot: walking, running, jumping, vaulting, climbing ledges and ladders.
import { V, clamp, damp, angDamp, angDiff, lerp, smooth } from '../util.js';
import { FEEL } from '../world/build.js';

const UP = [0, 1, 0], WALK = 3.3, RUN = 5.4, G = 11, STEP = 0.46; // STEP: the highest thing you can just walk up on

export function startWalk(sk) {
  const f = sk.f, v = sk.v, back = V.dot(v, f) < 0 ? -1 : 1; if (sk.live) sk.live = null;
  sk.mode = 'foot'; sk.man = null; sk.pivot = null; sk.stall = null; sk.skid = null; sk.slide = 0; sk.push = -1; sk.u = UP.slice();
  sk.foot = { yaw: Math.atan2(f[0] * back, f[2] * back), on: true, vy: 0, air: 0, ph: 0, spd: V.len(v), climb: null, ladder: null, t: 0, vis: sk.p[1], ask: 0, sit: 0, fallY: sk.p[1], rest: 0.2, roll: -1 }; sk.v = [v[0] * 0.7, 0, v[2] * 0.7]; sk.say('off board', {});
}
export function getOn(sk) {
  const F = sk.foot, dir = [Math.sin(F.yaw), 0, Math.cos(F.yaw)], s = sk.s, h = s.ground(sk.p[0], sk.p[1] + 0.4, sk.p[2], F.on ? 0.8 : 0.45); if (F.climb || F.ladder) return;
  sk.foot = null; sk.sw = false; sk.rise = 9; sk.charge = 0;
  if (h && h.n[1] > 0.4) { sk.mode = 'ride'; sk.p = [h.x, h.y, h.z]; sk.u = h.n.slice(); sk.feel = h.feel; sk.f = V.norm(V.flat(dir, sk.u)); sk.v = V.mul(sk.f, Math.max(0, V.dot(sk.v, dir)) * 0.95); sk.lift = 0; sk.land = { t: 0, q: 'clean', v: 1.5, ramp: false }; sk.say('on board', {}); } else { // jump on in the air
    const v = [sk.v[0], F.vy, sk.v[2]]; sk.f = dir; sk.u = UP.slice(); sk.v = v; sk.say('on board', { air: true }); sk.startAir('edge', ''); sk.air.popped = true; sk.air.caveman = true;
  }
}

export function walkStep(sk, dt, i) {
  const F = sk.foot, s = sk.s; F.t += dt; F.ask = Math.max(0, F.ask - dt); sk.land.t += dt; sk.rise = 9;
  for (const k of i.taps || []) if (k === 'board') { getOn(sk); return; }
  const press = i.ollie && !sk.held; sk.held = !!i.ollie; if (press) F.ask = 0.16;
  // up a ledge, or over something
  if (F.climb) {
    const c = F.climb, q0 = c.t / c.T; c.t += dt; const q = clamp(c.t / c.T), [f, y] = climbPath(c, q); sk.p = [c.a[0] + c.z[0] * f, c.a[1] + y, c.a[2] + c.z[2] * f]; F.vis = sk.p[1]; F.spd = c.v; sk.v = V.mul(c.z, c.kind === 3 ? c.v : 0); sk.f = c.z.slice(); sk.u = UP.slice(); for (const [t, k] of BEATS[c.kind]) if (q0 < t && q >= t) sk.say(k, { kind: c.kind, feel: c.feel, v: k === 'foot' ? 0.9 : 1 });
    if (q >= 1) { F.climb = null; F.on = !c.drop; F.vy = c.drop ? -2.2 : 0; F.air = 0; F.fallY = sk.p[1]; F.rest = 0.18; F.dip = c.kind === 3 && !c.drop ? 0.3 : 0; F.hold = c.thin ? 0.35 : 0; sk.v = V.mul(c.z, c.kind === 3 ? c.v : !c.thin && Math.hypot(i.x, i.y) > 0.3 ? 1.6 : 0); } return;
  }
  const cam = i.cam || 0, m = Math.min(1, Math.hypot(i.x, i.y)), a = Math.atan2(i.x, i.y), dirY = cam - a, dir = [Math.sin(dirY), 0, Math.cos(dirY)];
  // ladders
  const L = F.ladder; if (L) {
    F.lp = (F.lp || 0) + i.y * dt * 6; const y = sk.p[1] + i.y * 2.3 * dt; F.yaw = angDamp(F.yaw, Math.atan2(-L.nx, -L.nz), 14, dt); sk.p = [damp(sk.p[0], L.x + L.nx * 0.3, 14, dt), y, damp(sk.p[2], L.z + L.nz * 0.3, 14, dt)]; F.vis = sk.p[1]; sk.v = [0, i.y * 2.3, 0];
    if (y > L.y1 - 0.8) { const z = [-L.nx, 0, -L.nz], ed = V.dot(V.sub([L.x, 0, L.z], sk.p), z) + 0.02, H = L.y1 - sk.p[1]; F.ladder = null; F.climb = { kind: H > 0.7 ? 1 : 0, a: sk.p.slice(), z, H, D: ed + 0.42, ed, th: 0, y1: 0, v: 0, t: 0, T: 0.62, feel: 2 }; return; } if (y < L.y0 + 0.02 && i.y < 0) { F.ladder = null; sk.p[1] = L.y0; } if (press) { F.ladder = null; sk.v = [L.nx * 2.5, 0, L.nz * 2.5]; F.vy = 2; F.on = false; F.lt = 0.5; } return;
  }
  F.lt = Math.max(0, (F.lt || 0) - dt); F.rest = Math.max(0, (F.rest || 0) - dt);
  if (m > 0.4 && !F.lt) for (const l of sk.world.ladders || []) { const dx = l.x - sk.p[0], dz = l.z - sk.p[2]; if (dx * dx + dz * dz < 0.55 && sk.p[1] > l.y0 - 0.4 && sk.p[1] < l.y1 - 0.4 && dir[0] * -l.nx + dir[2] * -l.nz > 0.4) { F.ladder = l; F.on = true; F.vy = 0; sk.p[1] = Math.max(sk.p[1], l.y0 + 0.05); sk.say('ladder', {}); return; } }
  // walking around
  F.hold = Math.max(0, (F.hold || 0) - dt); const top = F.hold ? 0 : (i.run ? RUN : WALK) * m, wet = sk.feel === FEEL.sand ? 0.75 : 1, acc = F.on ? 11 : 3; sk.v = [damp(sk.v[0], dir[0] * top * wet, acc, dt), 0, damp(sk.v[2], dir[2] * top * wet, acc, dt)]; if (m > 0.1) F.yaw = angDamp(F.yaw, dirY, F.on ? 13 : 5, dt); F.turn = angDiff(F.yaw, dirY);
  // Space: over it, up on it, or just a jump. When you run you go over low things by yourself
  const fast = Math.hypot(sk.v[0], sk.v[2]); if (F.on && !F.rest && m > 0.5 && fast > 4 && V.dot(sk.v, dir) > fast * 0.85 && vault(sk, V.mul(sk.v, 1 / fast), fast, 0.55)) return;
  if (F.ask > 0 && F.on) { if (!(m > 0.3 && fast > 1.5 && vault(sk, dir, fast, 1)) && !reachUp(sk, dir, m)) { F.vy = 4.7; F.on = false; F.air = 0; sk.say('hopfoot', {}); } F.ask = 0; if (F.climb) return; }
  if (!F.on) { F.vy -= G * dt; F.air += dt; if (F.air > 0.12 && m > 0.3 && reachUp(sk, dir, m)) return; }
  const n = Math.max(1, Math.ceil(dt * 60)); for (let k = 0; k < n; k++) {
    const h = dt / n, was = sk.p, free = room(s, was); sk.p = [sk.p[0] + sk.v[0] * h, sk.p[1] + (F.on ? 0 : F.vy * h), sk.p[2] + sk.v[2] * h];
    for (const y of [0.62, 0.86, 1.1]) { const c = [sk.p[0], sk.p[1] + y, sk.p[2]], o = c.slice(); for (const q of s.push(c, 0.25, 2)) { const w = V.dot([sk.v[0], 0, sk.v[2]], q.n); if (w < 0 && Math.abs(q.n[1]) < 0.7) { sk.v = [sk.v[0] - q.n[0] * w, 0, sk.v[2] - q.n[2] * w]; } if (q.n[1] < -0.5 && F.vy > 0) F.vy = 0; } sk.p[0] += c[0] - o[0]; sk.p[2] += c[2] - o[2]; }
    // rails are solid for your legs too
    const r = s.bar([sk.p[0], sk.p[1] + 0.3, sk.p[2]], [sk.p[0], sk.p[1] + 1.15, sk.p[2]], 0.17); if (r) { let q = [r.n[0], 0, r.n[2]]; if (V.len(q) < 0.2) q = V.mul(sk.v, -1); if (V.len(q) > 0.01) { q = V.norm(q); sk.p = V.mad(sk.p, q, r.d); const w = V.dot(sk.v, q); if (w < 0) sk.v = V.mad(sk.v, q, -w); } }
    const g = s.ground(sk.p[0], sk.p[1] + STEP, sk.p[2], F.on ? 0.86 : STEP + Math.max(0.02, -F.vy * h));
    if (g && (F.on || F.vy <= 0)) {
      if (g.feel === FEEL.water) { sk.foot = null; sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.v = [sk.v[0], -2, sk.v[2]]; sk.drown(); return; }
      if (g.n[1] > 0.6) { if (!F.on) { const v = -F.vy; if (v > 11.5) { sk.foot = null; sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.v = [sk.v[0], -2, sk.v[2]]; sk.bail('hard'); return; } if (v > 2) sk.say('foot', { v: Math.min(1.6, v / 4), feel: g.feel, land: true }); F.dip = Math.min(1, v / 9); /* a long way down: roll, like a real jumper */ if (v > 6.6 && m > 0.3) { F.roll = 0; sk.say('roll', {}); } } F.on = true; F.vy = 0; F.air = 0; sk.p[1] = g.y; sk.feel = g.feel; } else { const d = V.norm(V.flat([0, -1, 0], g.n)); sk.p = [g.x + d[0] * h * 3, Math.max(g.y, sk.p[1] + d[1] * h * 3), g.z + d[2] * h * 3]; F.on = false; F.vy = -2.5; }
    } else if (F.on) { F.on = false; F.vy = 0; F.air = 0; }
    // no room for your head: you can not go in there
    const up = room(s, sk.p); if (up < 0.8 && up < free - 0.01) { sk.p = was; sk.v = [sk.v[0] * 0.5, 0, sk.v[2] * 0.5]; if (F.vy > 0) F.vy = 0; }
  }
  F.vis = Math.abs(F.vis - sk.p[1]) > 0.9 ? sk.p[1] : damp(F.vis, sk.p[1], F.on ? 18 : 40, dt); F.dip = damp(F.dip || 0, 0, 7, dt);
  if (F.roll >= 0) { F.roll += dt / 0.6; if (F.roll >= 1 || !F.on) F.roll = -1; } F.spd = Math.hypot(sk.v[0], sk.v[2]); const was = Math.floor(F.ph / Math.PI); if (F.on) F.ph += dt * (F.spd * 2.05 + (F.spd > 0.3 ? 4.4 : 0)); if (F.on && F.spd > 0.6 && Math.floor(F.ph / Math.PI) !== was) sk.say('foot', { v: 0.5 + F.spd * 0.08, feel: sk.feel });
  sk.f = [Math.sin(F.yaw), 0, Math.cos(F.yaw)]; sk.u = UP.slice(); if (sk.p[1] < sk.world.floor) sk.drown();
  if (F.on && !sk.world.keepOut?.(...sk.p) && sk.feel !== FEEL.sand) { sk.safeT += dt; if (sk.safeT > 0.6) { sk.safeT = 0; sk.safe.push({ x: sk.p[0], y: sk.p[1] + 0.1, z: sk.p[2], yaw: F.yaw }); if (sk.safe.length > 6) sk.safe.shift(); } }
}
// How much room there is above your knees
function room(s, p) { const h = s.ray(p[0], p[1] + 0.47, p[2], 0, 1, 0, 0.9); return h ? h.t : 0.9; }
// ---- climbing and vaulting ----------------------------------------------------------------------------------------
// kind: 0 = one big step, 1 = push yourself up with both arms, 2 = jump, hang, pull yourself up, 3 = over it with one hand.
// a = where you start, z = which way, H = how high it is, D = how far you go, ed = how far away its edge is,
// th = how thick it is and y1 = how high the ground behind it is (only for 3).
export const hump = (q, a, b) => Math.sin(clamp((q - a) / (b - a)) * Math.PI);
// Where your feet would be if you stood: [forwards, up] in meters. q goes from 0 to 1. The drawing code uses it too.
export function climbPath(c, q) {
  const { kind, H, D } = c, n = Math.max(0, c.ed - (kind === 2 ? 0.19 : 0.25)); if (kind === 0) return [D * smooth(0.06, 0.94, q), H * smooth(0.06, 0.7, q)];
  if (kind === 1) return [n * smooth(0, 0.22, q) + (D - n) * smooth(0.5, 0.95, q), H * (0.76 * smooth(0.18, 0.62, q) + 0.24 * smooth(0.58, 0.96, q))];
  if (kind === 2) { const j = H - 1.2; return [n * smooth(0, 0.16, q) + (D - n) * smooth(0.64, 0.95, q), j * smooth(0.04, 0.17, q) - 0.07 * hump(q, 0.15, 0.32) + (H - 0.32 - j) * smooth(0.3, 0.7, q) + 0.32 * smooth(0.68, 0.96, q)]; }
  const top = Math.max(0.12, H - 0.2), a = Math.max(0, c.ed - 0.1), b = c.ed + c.th + 0.1, k = clamp((q - 0.6) / 0.4); return [q < 0.3 ? (a * q) / 0.3 : q < 0.62 ? lerp(a, b, (q - 0.3) / 0.32) : lerp(b, D, (q - 0.62) / 0.38), q < 0.3 ? top * Math.sin((q / 0.3) * Math.PI * 0.5) : q < 0.6 ? top + 0.03 * hump(q, 0.3, 0.6) : lerp(top, c.y1, k * k)];
}
// What you hear on the way, and when
const BEATS = [[[0.4, 'foot'], [0.92, 'foot']], [[0.1, 'slap'], [0.68, 'foot'], [0.95, 'foot']], [[0.14, 'slap'], [0.42, 'foot'], [0.56, 'foot'], [0.8, 'foot'], [0.97, 'foot']], [[0.16, 'slap'], [0.98, 'foot']]];

// Is there a wall that goes on above the edge? Then you would end up inside it
const wallAt = (s, p, d, H, far) => [0.22, 0.6, 1.05].some((y) => s.ray(p[0], p[1] + H + y, p[2], d[0], 0, d[2], far));
// Something low in front of us? Over it, if there is room behind. d = which way, v = how fast, far = how far ahead to look
function vault(sk, d, v, far) {
  const F = sk.foot, s = sk.s, p = sk.p, at = (f, y) => [p[0] + d[0] * f, p[1] + y, p[2] + d[2] * f]; let ed = 9, H = 0, th = 0.08, feel = 2;
  for (const y of [0.3, 0.55, 0.85]) { const w = s.ray(p[0], p[1] + y, p[2], d[0], 0, d[2], far); if (w && Math.abs(w.n[1]) < 0.5) ed = Math.min(ed, w.t); }
  if (ed < 9) { const g = s.ground(...at(ed + 0.1, 1.6), 1.6); if (!g || g.n[1] < 0.75) return false; H = g.y - p[1]; feel = g.feel; if (H < 0.38 || H > 1.12) return false; let end = 0; for (let f = ed + 0.2; f < ed + 1.05; f += 0.1) { const q = s.ground(...at(f, H + 0.3), H + 3); if (!q || q.y - p[1] < H - 0.3) { end = f; break; } if (q.y - p[1] > H + 0.12) return false; } if (!end) return false; th = end - ed; }
  else { let c = null; for (let f = 0.3; f <= far && !c; f += 0.18) c = s.bar(at(f, 0.3), at(f, 1.15), 0.1); if (!c) return false; ed = V.dot(V.sub(c.p, p), d); if (ed < 0.12) return false; for (let k = 0; k < 4 && c; k++) { H = Math.max(H, c.p[1] - p[1] + 0.04); c = s.bar(at(ed, H + 0.12), at(ed, 1.5), 0.08); } if (H < 0.3 || H > 1.14) return false; }
  const D = ed + th + 0.5, g = s.ground(...at(D, H + 0.35), H + 3.2); if (!g || g.n[1] < 0.7 || g.feel === FEEL.water || sk.world.keepOut?.(...at(D, 0))) return false; const y = g.y - p[1], y1 = Math.max(y, -0.15); /* by yourself you only go over it when it is safe behind it */ if (far < 0.6) { const n = s.ground(...at(D + 1.1, H + 0.35), H + 1.6); if (y < -0.7 || !n || n.feel === FEEL.water) return false; } if (y > 0.3 || H - y1 < 0.3 || wallAt(s, p, d, H, D + 0.2)) return false;
  if (s.push(at(D, y1 + 0.75), 0.22, 1).length || s.push(at(ed + th / 2, H + 0.6), 0.2, 1).length || s.bar(at(D, y1 + 0.3), at(D, y1 + 1.1), 0.12)) return false;
  F.climb = { kind: 3, a: p.slice(), z: [d[0], 0, d[2]], H, D, ed, th, y1, drop: y < -0.2, v: clamp(v, 2.8, 5.4), t: 0, T: clamp(D / (Math.max(v, 2.6) * 0.66), 0.44, 0.72), feel }; F.yaw = Math.atan2(d[0], d[2]); sk.say('vault', {}); return true;
}
// Is there a ledge in front of us that we can climb?
function reachUp(sk, dir, m) {
  const F = sk.foot, s = sk.s, p = sk.p, d = m > 0.2 ? dir : [Math.sin(F.yaw), 0, Math.cos(F.yaw)], max = F.on ? 2.1 : 1.75;
  let wall = null; for (const y of [0.3, 0.8, 1.3]) { const w = s.ray(p[0], p[1] + y, p[2], d[0], 0, d[2], 0.75); if (w && Math.abs(w.n[1]) < 0.5) { wall = w; break; } } if (!wall) return false; let z = V.norm([-wall.n[0], 0, -wall.n[2]]); if (V.len(z) < 0.5) z = d; const ed = Math.max(0.05, wall.t * V.dot(d, z));
  // the top of it. On a thin wall you stand on the middle and stop there. (The solid world always gives back the same object, so copy what you need)
  const top = (f) => { const q = s.ground(p[0] + z[0] * (ed + f), p[1] + max + 0.25, p[2] + z[2] * (ed + f), max + 0.2); return q && q.n[1] > 0.8 && q.feel !== FEEL.water && q.y - p[1] > 0.4 ? { y: q.y, feel: q.feel } : null; }; let g = top(0.3) || top(0.11), thin = 0; if (!g) return false; for (let f = 0.17; f < 0.72 && !thin; f += 0.06) { const q = top(f); if (!q || q.y < g.y - 0.25) thin = f - 0.03; }
  const D = ed + (thin ? clamp(thin / 2, 0.08, 0.3) : 0.3), x = p[0] + z[0] * D, w = p[2] + z[2] * D; if (thin) g = top(D - ed) || g;
  const H = g.y - p[1]; if (H < 0.42 || H > max || wallAt(s, p, z, H, D + 0.2)) return false; if (s.push([x, g.y + 0.75, w], 0.22, 1).length || s.ray(p[0], p[1] + 0.5, p[2], 0, 1, 0, H + 0.6)) return false;
  const kind = H < 0.7 ? 0 : H < 1.25 ? 1 : 2; F.climb = { kind, a: p.slice(), z, H, D, ed, th: 0, y1: 0, v: 0, thin, t: 0, T: [0.32 + H * 0.2, 0.58 + H * 0.2, 0.7 + H * 0.22][kind], feel: g.feel }; F.yaw = Math.atan2(z[0], z[2]); sk.say('climb', { kind }); return true;
}
