// Draws the basketball, the rings and the nets. The nets swing when the ball drops through, and the ring bends when somebody dunks.
import * as THREE from 'three';
import { U, LIGHT, LIN } from './shared.js';
import { BALL, RIM, RING, HOOP, SHAPE, sag } from '../hoops/ball.js';
import { outC, turnOut } from '../hoops/court.js';

const VERT = 'varying vec3 vP, vN, vL; void main() { vL = position; vP = (modelMatrix * vec4(position, 1.)).xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }';
const SHADE = 'float nl = dot(n, uSun), l = clamp(nl * .85 + .15, 0., 1.), st = l > 0. ? still(vP, n) * mix(1., moving(vP, n), smoothstep(.0, .3, nl)) : 0., ao = sky(vP + vec3(0., .2, 0.), n); vec3 li = mix(uGndC, uSkyC, n.y * .5 + .5) * ao + uSunC * l * st + lampsAt(vP + vec3(0., .3, 0.), n);';
// A real basketball: tanned leather with little round pebbles, deep black channels between eight panels, worn where hands and the
// floor touch it, and a print on two of the panels. bump() is how high the leather is; the light follows it.
const FRAG = `varying vec3 vP, vN, vL; uniform sampler2D uLogo; ${LIGHT} ${LIN}
float seam(vec3 q) { return min(min(abs(q.x), abs(q.y)), abs(length(vec2(q.y, abs(q.z) - 1.18)) - .86)); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float pebble(vec3 q) { vec3 i = floor(q), f = q - i; float d = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), r = o + .5 + (h33(i + o) - .5) * .7 - f; d = min(d, dot(r, r)); } return 1. - smoothstep(.02, .42, d); }
void main() {
  vec3 q = normalize(vL), n = normalize(vN), v = normalize(cameraPosition - vP); float w = max(length(fwidth(q)), .0015), r = seam(q), fine = 1. - smoothstep(.012, .05, w);
  float thin = min(1., .05 / (w + .02)), groove = (1. - smoothstep(.018 - w * .3, .03 + w * .6, r)) * thin, edge = (1. - smoothstep(.03, .075, r)) * (1. - groove) * fine;
  float pb = fine > .01 ? pebble(q * 30.) : .5; vec3 cl = texture2D(uNoise, q.xy * .55 + q.z * .31).rga;
  // the print: seen from the side of a panel, above the middle line
  vec2 lu = vec2(-q.z * sign(q.x), q.y - .39) / vec2(1.12, .56) + .5; float ink = abs(q.x) > .45 && lu.x > 0. && lu.x < 1. && lu.y > 0. && lu.y < 1. ? texture2D(uLogo, lu).r : 0.;
  float hgt = (pb * .0052 * fine * (1. - .55 * ink) - groove * .02 - edge * .004) * ${BALL.toFixed(3)} * 2.2;
  vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2); vec3 nb = normalize(abs(det) * n - g * 1.6); n = normalize(mix(nb, n, smoothstep(.03, .08, w)));
  vec3 lea = mix(vec3(.70, .335, .135), vec3(.80, .41, .185), cl.r); lea = mix(lea, vec3(.55, .25, .11), smoothstep(.45, .95, cl.b) * .5); lea *= .85 + .2 * mix(.5, pb, fine); lea = mix(lea, lea * .62, edge);
  vec3 c = lin(mix(mix(lea, vec3(.13, .075, .06), ink * .86), vec3(.055, .045, .048), groove)); ${SHADE}
  vec3 h = normalize(v + uSun), o = c * li * (1. - .45 * groove); float dull = 1. - groove; o += uSunC * st * dull * (pow(max(dot(n, h), 0.), 14.) * .10 + pow(max(dot(n, h), 0.), 60.) * .10 * (.4 + pb)); o += uSkyC * ao * dull * pow(1. - clamp(dot(n, v), 0., 1.), 4.) * .16 + c * uNight * .3 * dull;
  gl_FragColor = vec4(air(o, vP), 1.); }`;
// Every cord of the net is a thin strip that turns towards you
const CORD = 'attribute vec3 other; attribute float side; varying vec3 vP, vN; varying float vS; void main() { vP = position; vec3 v = normalize(cameraPosition - position), d = normalize(other - position), s = normalize(cross(d, v)); float w = max(.0052, .0009 * distance(cameraPosition, position)); vP += s * side * w; vN = v; vS = side; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }';
const NET = `varying vec3 vP, vN; varying float vS; ${LIGHT} void main() { vec3 n = normalize(vN * .4 + vec3(0., 1., 0.)); ${SHADE} gl_FragColor = vec4(air(vec3(.93, .9, .85) * li * (1. - .4 * vS * vS), vP), 1.); }`;
const STEEL = `varying vec3 vP, vN, vL; uniform vec3 uCol; ${LIGHT} ${LIN} void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP), h = normalize(v + uSun); ${SHADE} vec3 c = lin(uCol), o = c * li + uSunC * st * pow(max(dot(n, h), 0.), 40.) * .5 + c * uNight * .5; gl_FragColor = vec4(air(o, vP), 1.); }`;

let print = null; // the word on the ball, drawn once
function logo() {
  if (print) return print; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(256, 112); g.transform(1, 0, -0.16, 1, 0, 0); g.font = 'italic 900 84px "Arial Black", Arial, sans-serif'; g.fillText('SUNDOWN', 0, 0, 400); g.restore(); g.fillRect(70, 164, 372, 7); g.font = '700 27px Arial, sans-serif'; g.fillText('STREET  ·  SIZE 7', 256, 196); g.lineWidth = 7; g.beginPath(); g.arc(256, 58, 24, Math.PI, 0); g.stroke(); g.fillRect(222, 56, 68, 6);
  print = new THREE.CanvasTexture(cv); print.colorSpace = THREE.NoColorSpace; print.anisotropy = 8; return print;
}

export class BallMesh {
  constructor(stage) {
    this.mat = new THREE.ShaderMaterial({ uniforms: { ...U, uLogo: { value: logo() } }, vertexShader: VERT, fragmentShader: FRAG }); this.dep = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'uniform mat4 uDyM; void main() { gl_Position = uDyM * modelMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.); }' });
    const g = new THREE.SphereGeometry(BALL, 40, 28); this.mesh = new THREE.Mesh(g, this.mat); this.cast = new THREE.Mesh(g, this.dep); this.mesh.frustumCulled = this.cast.frustumCulled = false; stage.scene.add(this.mesh); stage.casters.add(this.cast); this.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 1.35, 0.12)); this.a = new THREE.Vector3(); this.d = new THREE.Quaternion();
  }
  // p = where, w = how it spins (in the world)
  set(p, w, dt) { const l = Math.hypot(w[0], w[1], w[2]); if (l > 0.01 && dt > 0) { this.a.set(w[0] / l, w[1] / l, w[2] / l); this.d.setFromAxisAngle(this.a, l * dt); this.q.premultiply(this.d).normalize(); } for (const m of [this.mesh, this.cast]) { m.position.set(p[0], p[1], p[2]); m.quaternion.copy(this.q); } }
  show(on) { this.mesh.visible = this.cast.visible = on; }
  free() { this.mesh.removeFromParent(); this.cast.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); this.dep.dispose(); }
}

const ROWS = 6, N = 12, PIVOT = SHAPE.board.w1; // knots from top to bottom, and around
// One ring with its net. C = the court, seen from this hoop
export class NetMesh {
  constructor(stage, C) {
    this.C = C; this.k = 0; this.t = 0; this.a = 0; this.sT = -1; this.dir = [1, 0]; const L = this.L = []; for (let r = 0; r < ROWS; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = (r + 1) * N + i, c = (r + 1) * N + ((i + (r % 2 ? 1 : N - 1)) % N); L.push([a, b], [a, c]); }
    this.K = new Float32Array((ROWS + 1) * N * 3); this.P = new Float32Array(L.length * 12); this.O = new Float32Array(L.length * 12); const S = new Float32Array(L.length * 4), I = []; L.forEach((_, i) => { S.set([-1, 1, 1, -1], i * 4); const j = i * 4; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('other', new THREE.BufferAttribute(this.O, 3)); g.setAttribute('side', new THREE.BufferAttribute(S, 1)); g.setIndex(I); this.mat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: CORD, fragmentShader: NET, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(g, this.mat);
    // the ring: a steel tube, with an arm to the board. It hangs on a hinge, so it can give way
    this.steel = new THREE.ShaderMaterial({ uniforms: { ...U, uCol: { value: new THREE.Color().setRGB(1, 0.36, 0.13, THREE.LinearSRGBColorSpace) } }, vertexShader: VERT, fragmentShader: STEEL }); const T = new THREE.TorusGeometry(RING, 0.015, 8, 40), A = new THREE.BoxGeometry(0.1, 0.045, HOOP[2] - RING - PIVOT + 0.02); T.rotateX(Math.PI / 2); T.translate(0, 0, HOOP[2] - PIVOT); A.translate(0, -0.012, (HOOP[2] - RING - PIVOT) / 2); this.hinge = new THREE.Group(); this.hinge.add(new THREE.Mesh(T, this.steel), new THREE.Mesh(A, this.steel)); const h = outC(C, [0, RIM, PIVOT]), f = turnOut(C, [0, 0, 1]); this.hinge.position.set(h[0], h[1], h[2]); this.hinge.rotation.order = 'YXZ'; this.hinge.rotation.y = Math.atan2(f[0], f[2]);
    for (const m of [this.mesh, ...this.hinge.children]) m.frustumCulled = false; stage.scene.add(this.mesh, this.hinge); this.draw();
  }
  show(on) { this.mesh.visible = this.hinge.visible = on; }
  // The ball went through (k = how hard), or touched the ring (small k)
  hit(k) { this.k = Math.max(this.k, k); this.t = 0; }
  // Somebody hangs on the ring: it bends down, and springs back when they let go
  slam() { this.sT = 0; }
  update(dt) {
    const on = this.sT >= 0; if (on) { this.sT += dt; const t = this.sT, H = 0.5; this.a = t < H ? sag(t) * 1.9 : sag(H) * 1.9 * Math.exp(-5 * (t - H)) * Math.cos((t - H) * 27); if (t > H + 1.4) { this.sT = -1; this.a = 0; } this.hinge.rotation.x = this.a; }
    if (this.k < 0.01 && !on) return; this.t += dt; this.k *= Math.exp(-2.7 * dt); this.draw();
  }
  draw() {
    const { C, K, k, t, L, P, O } = this, c = Math.cos(this.a), s = Math.sin(this.a), arm = HOOP[2] - PIVOT, out = Math.min(1.5, k); // the ball pushes the net open on its way down, then the end of it whips up
    for (let r = 0; r <= ROWS; r++) {
      const f = r / ROWS, wave = Math.sin(t * 16 - f * 3.2) * k * f, wide = Math.exp(-(((f - Math.min(1.25, t * 7)) / 0.24) ** 2)) * Math.min(1.2, out) * 0.04, whip = Math.exp(-(((t - 0.2) / 0.085) ** 2)) * out * f * f * 0.2, up = whip + k * f * f * 0.05 * Math.sin(t * 13), R = RING * (1 - 0.44 * Math.sqrt(f) + 0.05 * f) + wide + whip * 0.35 + Math.abs(wave) * 0.018;
      for (let i = 0; i < N; i++) { const a = ((i + (r % 2) * 0.5) / N) * Math.PI * 2, x = Math.cos(a) * R + wave * 0.035, w = arm + Math.sin(a) * R + wave * 0.028, y = -f * (SHAPE.net + 0.03) + up - s * w * (1 - f * 0.25), q = outC(C, [x, RIM + y, PIVOT + w * (r ? 1 : c)]), j = (r * N + i) * 3; K[j] = q[0]; K[j + 1] = q[1]; K[j + 2] = q[2]; }
    }
    L.forEach(([a, b], i) => { for (let m = 0; m < 4; m++) { const u = (m < 2 ? a : b) * 3, w = (m < 2 ? b : a) * 3, j = (i * 4 + m) * 3; for (let d = 0; d < 3; d++) { P[j + d] = K[u + d]; O[j + d] = K[w + d]; } } }); this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.other.needsUpdate = true;
  }
  free() { this.mesh.removeFromParent(); this.hinge.removeFromParent(); this.mesh.geometry.dispose(); for (const m of this.hinge.children) m.geometry.dispose(); this.mat.dispose(); this.steel.dispose(); }
}
