// What the lessons look like: arrows on the street, rings, a bar to jump over, a practice rail.
// When and where they stand is decided in js/game/coach.js.
import * as THREE from 'three';
import { U } from './shared.js';
import { clamp, smooth } from '../util.js';

const MINT = '#3ff0d2', GOLD = '#ffd36b';
const VERT = 'varying vec3 vN, vP; varying vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }';
// Things painted on the street. uKind: 0 = running arrows, 1 = the strip for manuals, 2 = boost arrows, 3 = a circle
const PAINT = `varying vec2 vT; uniform vec3 uC; uniform float uA, uTime, uLen, uWide, uFill, uKind, uIn;
void main() { float x = abs(vT.x), y = vT.y, a = 0., k = 1.; vec3 c = uC;
  if (uKind < .5) { float q = fract((y + x * .5 - uTime * 1.7) / 1.2); a = smoothstep(0., .05, q) * (1. - smoothstep(.36, .41, q)) * (1. - smoothstep(.88, .98, x)) * smoothstep(0., 1.4, y) * (1. - smoothstep(uLen - .7, uLen, y)) * .85; }
  else if (uKind < 1.5) { float d = min((1. - x) * uWide * .5, min(y, uLen - y)), l = 1. - smoothstep(.055, .08, d), s = smoothstep(.45, .5, fract((y + vT.x * uWide * .5) * .9)) * (1. - smoothstep(.95, 1., fract((y + vT.x * uWide * .5) * .9))), f = 1. - smoothstep(uFill - .02, uFill + .02, y); a = max(l * .95, max(s * .2, f * .62)); k = 1. + f * .35; }
  else if (uKind < 2.5) { float g = uLen / 3., n = floor(y / g), q = (y - n * g) / g + x * .55 - .28, w = pow(max(sin(uTime * 7. - n * 1.3), 0.), 2.); a = smoothstep(.12, .16, q) * (1. - smoothstep(.56, .6, q)) * (1. - smoothstep(.9, .97, x)) * (.45 + .55 * w); k = 1. + w * .5; }
  else { float r = length(vT), t = atan(vT.y, vT.x); a = smoothstep(.8, .83, r) * (1. - smoothstep(.95, .98, r)) * smoothstep(.12, .16, fract(t * 1.273 + uTime * .35)) + .3 * (1. - smoothstep(.0, .8, abs(r - fract(uTime * .7) * .8) * 9.)) * (1. - r); y = 0.; }
  a *= uA * (1. - smoothstep(uIn * (uLen + 1.) - .8, uIn * (uLen + 1.), y)); if (a < .004) discard; gl_FragColor = vec4(c * k, a); }`;
// Neon: bright, with a little shape to it. A light runs along it
const NEON = `varying vec3 vN, vP; varying vec2 vT; uniform vec3 uC; uniform float uA, uTime, uRun; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float f = clamp(dot(n, v), 0., 1.), w = uRun > 0. ? pow(.5 + .5 * sin(vT.x * uRun - uTime * 5.), 6.) : 0.; gl_FragColor = vec4(mix(uC * .8, vec3(1.), .25 * f + w * .55) * (1. + w * .5), uA); }`;
// Shiny metal for the practice rail
const METAL = `varying vec3 vN, vP; uniform vec3 uC, uSun, uSunC, uSkyC; uniform float uA; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); float f = pow(1. - clamp(dot(n, v), 0., 1.), 3.); vec3 c = uC * (uSkyC * .7 + .42 + uSunC * max(dot(n, uSun), 0.) * .5) + vec3(1.) * (smoothstep(.5, .72, r.y) * .3 + f * .5); gl_FragColor = vec4(c, uA); }`;
const FILM = 'varying vec2 vT; uniform vec3 uC; uniform float uA, uTime; void main() { float r = length(vT - .5) * 2., w = .5 + .5 * sin(r * 13. - uTime * 4.); gl_FragColor = vec4(uC * uA * (.06 + .1 * w * r), 0.); }';
const GLOW = 'varying vec2 vT; uniform vec3 uC; uniform float uA, uTime; void main() { float a = uA * pow(max(1. - vT.y, 0.), 1.7) * (.42 + .1 * sin(uTime * 3.)); gl_FragColor = vec4(uC * a, 0.); }';

// One thing in the world. It grows in, can flash, and fades out again
class Thing {
  constructor(teach) { this.t = 0; this.g = new THREE.Group(); this.mats = []; this.geos = []; this.left = -1; this.won = false; this.v = teach; teach.root.add(this.g); teach.list.push(this); }
  mat(frag, u = {}, o = {}) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: !!o.solid, side: o.side ?? THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: !!o.flat, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uTime: U.uTime, uSun: U.uSun, uSunC: U.uSunC, uSkyC: U.uSkyC, uC: { value: new THREE.Color(MINT) }, uA: { value: 1 }, uRun: { value: 0 }, ...u }, vertexShader: VERT, fragmentShader: frag }); m.k = o.k ?? 1; this.mats.push(m); return m; }
  mesh(geo, mat) { this.geos.push(geo); const m = new THREE.Mesh(geo, mat); this.g.add(m); return m; }
  out(won) { if (this.left >= 0) return; this.left = 0.4; this.won = won; if (won) for (const m of this.mats) m.uniforms.uC.value.set(GOLD); }
  hit() { this.flash = 1; }
  // Something that lies on the street, w meters wide
  lay(P, w, kind) {
    const n = P.length, pos = [], uv = [], idx = []; let l = 0; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, sx = (dz / q) * w * 0.5, sz = (-dx / q) * w * 0.5; if (i) l += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) * (i < n - 1 || n === 1 ? 1 : 1); pos.push(p[0] + sx, p[1] + 0.03, p[2] + sz, p[0] - sx, p[1] + 0.03, p[2] - sz); uv.push(-1, l, 1, l); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); this.paint = this.mat(PAINT, { uLen: { value: l }, uWide: { value: w }, uFill: { value: 0 }, uKind: { value: kind }, uIn: { value: 0 } }, { flat: true }); const m = this.mesh(g, this.paint); m.renderOrder = 2; return this;
  }
  fill(m) { this.paint.uniforms.uFill.value = m; }
  // The bar falls off when you roll into it, and jumps back up
  knock() { if (!this.fell && this.bar) this.fell = 0.001; }
  update(dt) {
    this.t += dt; let a = clamp(this.t / 0.3); if (this.left >= 0) { this.left -= dt; a *= clamp(this.left / 0.4); if (this.left <= 0) return false; } if (this.flash) this.flash = Math.max(0, this.flash - dt * 2.5); const pop = 1 + (1 - Math.min(1, this.t / 0.42)) * -0.9 + Math.sin(clamp(this.t / 0.42) * Math.PI) * 0.12;
    for (const m of this.mats) { m.uniforms.uA.value = a * m.k; if (m.uniforms.uIn) m.uniforms.uIn.value = smooth(0, 0.7, this.t); }
    if (this.up) this.g.scale.y = Math.max(0.01, this.left >= 0 ? clamp(this.left / 0.4) : pop); if (this.round) { const k = this.left >= 0 && this.won ? 1 + (0.4 - this.left) * 1.6 : pop; this.round.scale.setScalar(Math.max(0.01, k)); }
    if (this.fell) { this.fell += dt; const q = this.fell, d = q < 1.1 ? Math.min(1, (q / 0.32) ** 2) : 1 - smooth(1.1, 1.5, q); this.bar.position.y = -this.h * d * 0.92; this.bar.rotation.x = d * 0.5; if (q > 1.5) this.fell = 0; } if (this.arrow) { this.arrow.position.y = this.h + Math.sin(this.t * 4) * 0.16; this.arrow.rotation.y += dt * 1.8; }
    return true;
  }
  free() { this.g.removeFromParent(); for (const q of this.geos) q.dispose(); for (const q of this.mats) q.dispose(); }
}

export class Teach {
  constructor(stage) { this.st = stage; this.root = new THREE.Group(); this.list = []; stage.scene.add(this.root); }
  // Arrows that run along the street
  path(P, w) { return new Thing(this).lay(P, w, 0); }
  // Where you do the manual. It fills up behind you
  strip(P, w) { return new Thing(this).lay(P, w, 1); }
  pad(P, w) { const t = new Thing(this).lay(P, w, 2); t.paint.uniforms.uC.value.set('#ffb347'); return t; }
  // A ring to skate through
  ring(p, yaw, r, n = 0) {
    const t = new Thing(this), g = new THREE.Group(), m = t.mat(NEON, { uRun: { value: 18.85 } }, { solid: true }), ring = t.mesh(new THREE.TorusGeometry(r, 0.06, 12, 80), m), film = t.mesh(new THREE.CircleGeometry(r * 0.97, 48), t.mat(FILM, {}, { add: true })); g.add(ring, film); g.position.y = r * 0.84; t.round = g; t.g.add(g); t.g.position.set(p[0], p[1], p[2]); t.g.rotation.y = yaw; if (n) m.k = 0.9; const u = t.update.bind(t); t.update = (dt) => { const ok = u(dt); if (t.flash) film.material.uniforms.uA.value = 1 + t.flash * 6; return ok; }; return t;
  }
  // A bar to jump over
  bar(a, b, h) {
    const t = new Thing(this), l = Math.hypot(b[0] - a[0], b[2] - a[2]), m = t.mat(NEON, {}, { solid: true }), w = t.mat(NEON, { uC: { value: new THREE.Color('#ffffff') } }, { solid: true }), bar = new THREE.Group(); t.h = h; t.up = true; const n = 9; for (let i = 0; i < n; i++) { const c = t.mesh(new THREE.CylinderGeometry(0.03, 0.03, l / n, 10, 1), i % 2 ? w : m); c.rotation.z = Math.PI / 2; c.position.set(-l / 2 + (i + 0.5) * (l / n), h, 0); bar.add(c); } t.bar = bar; t.g.add(bar);
    for (const s of [-1, 1]) { const q = t.mesh(new THREE.CylinderGeometry(0.035, 0.045, h + 0.1, 12), m), f = t.mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.035, 20), w); q.position.set(s * (l / 2 + 0.03), (h + 0.1) / 2, 0); f.position.set(s * (l / 2 + 0.03), 0.018, 0); }
    t.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); t.g.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); return t;
  }
  // The practice rail grows out of the street.
  // S = the solid world, to find the street under it
  rail(a, b, S) {
    const t = new Thing(this), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), m = t.mat(METAL, { uC: { value: new THREE.Color('#5fe6d3') } }, { solid: true, side: THREE.FrontSide }), y0 = Math.min(a[1], b[1]); t.up = true; const top = t.mesh(new THREE.CapsuleGeometry(0.035, l, 6, 14), m); d.normalize(); top.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); let low = 1e9; const P = []; for (const k of l > 4 ? [0.06, 0.5, 0.94] : [0.08, 0.92]) { const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k, g = S && S.ground(x, y, z, 2), f = g ? g.y : y0 - 0.34; low = Math.min(low, f); P.push([x, y, z, f]); }
    top.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - low, (a[2] + b[2]) / 2); for (const [x, y, z, f] of P) { const h = y - f, q = t.mesh(new THREE.CylinderGeometry(0.028, 0.028, h, 12), m), c = t.mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.025, 20), m); q.position.set(x, f + h / 2 - low, z); c.position.set(x, f + 0.013 - low, z); } t.g.position.y = low; return t;
  }
  // The circle around you when you save a spot
  spot(p) { const t = new Thing(this), g = new THREE.PlaneGeometry(1.7, 1.7), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 - 1, u.getY(i) * 2 - 1); g.rotateX(-Math.PI / 2); t.paint = t.mat(PAINT, { uLen: { value: 1 }, uWide: { value: 1 }, uFill: { value: 0 }, uKind: { value: 3 }, uIn: { value: 1 } }, { flat: true }); t.mesh(g, t.paint); t.g.position.set(p[0], p[1] + 0.03, p[2]); t.pin = p; const w = t.update.bind(t); t.update = (dt) => { t.g.position.set(t.pin[0], t.pin[1] + 0.03, t.pin[2]); return w(dt); }; return t; }
  // A tall light you can see from far away, with an arrow that points down
  beam(p) { const t = new Thing(this), g = t.mesh(new THREE.CylinderGeometry(0.75, 0.75, 9, 40, 1, true), t.mat(GLOW, {}, { add: true })); g.position.y = 4.5; t.h = 2.5; const a = new THREE.Group(), m = t.mat(NEON, {}, { solid: true }), c = t.mesh(new THREE.ConeGeometry(0.24, 0.42, 4), m); c.rotation.x = Math.PI; a.add(c); t.arrow = a; t.g.add(a); t.g.position.set(p[0], p[1], p[2]); return t; }
  update(dt, on) { this.root.visible = on; for (const t of this.list.slice()) if (!t.update(dt)) { t.free(); this.list.splice(this.list.indexOf(t), 1); } }
  wipe() { for (const t of this.list) t.free(); this.list = []; }
}
