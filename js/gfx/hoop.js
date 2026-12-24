// Draws the basketball and the nets. The nets swing when the ball drops through.
import * as THREE from 'three';
import { U, LIGHT, LIN } from './shared.js';
import { BALL, RIM, RING, HOOP, SHAPE } from '../hoops/ball.js';
import { outC } from '../hoops/court.js';

const VERT = 'varying vec3 vP, vN, vL; void main() { vL = position; vP = (modelMatrix * vec4(position, 1.)).xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }';
const SHADE = 'float nl = dot(n, uSun), l = clamp(nl * .85 + .15, 0., 1.), st = l > 0. ? still(vP, n) * mix(1., moving(vP, n), smoothstep(.0, .3, nl)) : 0., ao = sky(vP + vec3(0., .2, 0.), n); vec3 li = mix(uGndC, uSkyC, n.y * .5 + .5) * ao + uSunC * l * st + lampsAt(vP + vec3(0., .3, 0.), n);';
// Eight panels like on every basketball: two circles around it, and two bows on the sides
const FRAG = `varying vec3 vP, vN, vL; ${LIGHT} ${LIN} void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP), q = normalize(vL); float w = max(fwidth(q.x) + fwidth(q.y) + fwidth(q.z), .012), r = min(min(abs(q.x), abs(q.y)), abs(length(vec2(q.y, abs(q.z) - 1.18)) - .86)); r = min(r, 1.); float s = 1. - smoothstep(.022, .022 + w, r), g = texture2D(uNoise, q.xy * 3. + q.z).b; vec3 c = mix(lin(vec3(.93, .47, .2)) * (.9 + .2 * g), lin(vec3(.17, .11, .12)), s); ${SHADE} vec3 o = c * li, h = normalize(v + uSun); o += uSunC * pow(max(dot(n, h), 0.), 24.) * .16 * st * (1. - s); o += uSkyC * ao * pow(1. - clamp(dot(n, v), 0., 1.), 4.) * .25; gl_FragColor = vec4(air(o, vP), 1.); }`;
const NET = `varying vec3 vP, vN, vL; ${LIGHT} void main() { vec3 n = vec3(0., 1., 0.); ${SHADE} gl_FragColor = vec4(air(vec3(.95, .92, .88) * li, vP), 1.); }`;

export class BallMesh {
  constructor(stage) {
    this.mat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VERT, fragmentShader: FRAG }); this.dep = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'uniform mat4 uDyM; void main() { gl_Position = uDyM * modelMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.); }' });
    const g = new THREE.SphereGeometry(BALL, 28, 20); this.mesh = new THREE.Mesh(g, this.mat); this.cast = new THREE.Mesh(g, this.dep); this.mesh.frustumCulled = this.cast.frustumCulled = false; stage.scene.add(this.mesh); stage.casters.add(this.cast); this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.d = new THREE.Quaternion();
  }
  // p = where, w = how it spins (in the world)
  set(p, w, dt) { const l = Math.hypot(w[0], w[1], w[2]); if (l > 0.01 && dt > 0) { this.a.set(w[0] / l, w[1] / l, w[2] / l); this.d.setFromAxisAngle(this.a, l * dt); this.q.premultiply(this.d).normalize(); } for (const m of [this.mesh, this.cast]) { m.position.set(p[0], p[1], p[2]); m.quaternion.copy(this.q); } }
  show(on) { this.mesh.visible = this.cast.visible = on; }
  free() { this.mesh.removeFromParent(); this.cast.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); this.dep.dispose(); }
}

const ROWS = 5, N = 10; // knots from top to bottom, and around
export class NetMesh {
  constructor(stage, C) {
    this.C = C; this.k = 0; this.t = 0; this.x = this.z = 0; const I = []; for (let r = 0; r < ROWS; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = (r + 1) * N + i, c = (r + 1) * N + ((i + (r % 2 ? 1 : N - 1)) % N); I.push(a, b, a, c); }
    this.P = new Float32Array((ROWS + 1) * N * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.P.length), 3)); g.setIndex(I); this.mat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VERT, fragmentShader: NET }); this.mesh = new THREE.LineSegments(g, this.mat); this.mesh.frustumCulled = false; stage.scene.add(this.mesh); this.draw();
  }
  // The ball went through (k = how hard), or touched the ring (small k)
  hit(k) { this.k = Math.max(this.k, k); this.t = 0; }
  update(dt) { if (this.k < 0.01) return; this.t += dt; this.k *= Math.exp(-2.6 * dt); this.draw(); }
  draw() {
    const { C, P, k, t } = this, c = outC(C, HOOP); for (let r = 0; r <= ROWS; r++) { const f = r / ROWS, wave = Math.sin(t * 17 - f * 3) * k * f, bulge = Math.exp(-(((f - Math.min(1.2, t * 5.5)) / 0.22) ** 2)) * Math.min(1, k * 1.6) * 0.035, R = RING * (1 - 0.42 * Math.sqrt(f) + 0.03 * f) + bulge + Math.abs(wave) * 0.03, up = k * f * f * 0.12 * Math.sin(t * 13); for (let i = 0; i < N; i++) { const a = ((i + (r % 2) * 0.5) / N) * Math.PI * 2, j = (r * N + i) * 3; P[j] = c[0] + Math.cos(a) * R + wave * 0.05; P[j + 1] = c[1] - f * (SHAPE.net + 0.02) + up; P[j + 2] = c[2] + Math.sin(a) * R + wave * 0.03; } }
    this.mesh.geometry.attributes.position.needsUpdate = true; void RIM;
  }
  free() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
