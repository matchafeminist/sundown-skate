// Golden wheels, race gates and the flag at your own spot.
import * as THREE from 'three';
import { U } from './shared.js';
import { T } from './fx.js';

const VERT = 'varying vec3 vN, vP; varying vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }';
const lathe = (P, n = 28) => new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), n);

export class Props {
  constructor(stage) {
    this.st = stage; this.t = 0; this.wheels = []; this.gates = []; this.flag = null;
    this.goldMat = new THREE.ShaderMaterial({ uniforms: { ...U, uHot: { value: 1 } }, vertexShader: VERT, fragmentShader: 'varying vec3 vN, vP; uniform vec3 uSun, uSunC, uSkyC; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); float f = pow(1. - clamp(dot(n, v), 0., 1.), 3.); vec3 c = vec3(1., .7, .2) * (uSkyC * .75 + .35 + uSunC * max(dot(n, uSun), 0.) * .5) + vec3(1., .86, .5) * (pow(max(dot(r, normalize(vec3(.4, .8, .45))), 0.), 24.) * 1.6 + f * .8 + smoothstep(.55, .7, r.y) * .28); gl_FragColor = vec4(c, 1.); }' });
    this.wheelGeo = lathe([[0.0, -0.13], [0.12, -0.13], [0.13, -0.06], [0.2, -0.06], [0.23, -0.12], [0.3, -0.13], [0.345, -0.09], [0.36, 0], [0.345, 0.09], [0.3, 0.13], [0.23, 0.12], [0.2, 0.06], [0.13, 0.06], [0.12, 0.13], [0.0, 0.13]]); this.wheelGeo.rotateZ(Math.PI / 2);
    this.glow = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uA: { value: 1 }, uTime: U.uTime }, vertexShader: VERT, fragmentShader: 'varying vec3 vN, vP; varying vec2 vT; uniform vec3 uC; uniform float uA, uTime; void main() { float a = uA * (.75 + .25 * sin(uTime * 4. + vP.y * 5.)); gl_FragColor = vec4(uC * a, a); }' });
    this.beam = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uA: { value: 1 }, uTime: U.uTime }, vertexShader: VERT, fragmentShader: 'varying vec3 vN, vP; varying vec2 vT; uniform vec3 uC; uniform float uA, uTime; void main() { float a = uA * pow(max(1. - vT.y, 0.), 2.2) * .5; gl_FragColor = vec4(uC * a, a); }' });
  }
  setGold(list, found) { for (const w of this.wheels) w.m.removeFromParent(); this.wheels = list.map((p, i) => { const m = new THREE.Mesh(this.wheelGeo, this.goldMat); m.position.set(p[0], p[1], p[2]); m.visible = !found[i]; this.st.scene.add(m); return { m, p, i, got: !!found[i] }; }); }
  take(i) { const w = this.wheels[i]; if (w) { w.got = true; w.m.visible = false; } }
  // gates: list of [x, y, z, r]. Show the next one bright and the one after that softly
  setGates(list, next) {
    if (this.list !== list) { for (const g of this.gates) { g.g.removeFromParent(); g.a.geometry.dispose(); g.b.geometry.dispose(); g.a.material.dispose(); g.b.material.dispose(); } this.gates = (list || []).map((q, i) => { const r = q[3], g = new THREE.Group(), end = i === list.length - 1, a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 60, Math.PI), this.glow('#ffcf6a')), b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.5, 48, 1, true), this.beam('#ffcf6a')); b.position.y = 0.75; g.add(a, b); const p = list[i - 1] || list[i + 1] || [q[0], 0, q[2] + 1], n = list[i + 1] || q, dx = n[0] - p[0], dz = n[2] - p[2]; a.rotation.y = Math.atan2(dx, dz); g.position.set(q[0], q[1] + 0.03, q[2]); this.st.scene.add(g); return { g, a, b, end }; }); this.list = list; }
    this.gates.forEach((g, i) => { const k = i - next; g.g.visible = k === 0 || k === 1; const c = g.end ? '#ff7fb0' : k === 0 ? '#ffd27a' : '#a99ae0'; for (const m of [g.a, g.b]) { m.material.uniforms.uC.value.set(c); m.material.uniforms.uA.value = k === 0 ? 1.15 : 0.3; } });
  }
  // The place you come back to with R
  setSpot(p, c = '#ff9ac0') { if (this.flag) { this.flag.removeFromParent(); this.flag = null; } if (!p) return; const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 6, 40), this.glow(c)), b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 36, 1, true), this.beam(c)); a.rotation.x = Math.PI / 2; b.position.y = 0.35; g.add(a, b); g.position.set(p.x, p.y + 0.02, p.z); this.st.scene.add(g); this.flag = g; }
  update(dt, p) { this.t += dt; const fx = this.st.fx; for (const w of this.wheels) { if (w.got) continue; const d = Math.hypot(w.p[0] - p[0], w.p[2] - p[2]); w.m.visible = d < 90; if (d > 90) continue; w.m.rotation.y = this.t * 1.6 + w.i; w.m.position.y = w.p[1] + Math.sin(this.t * 2 + w.i) * 0.07; fx.sprite(w.p[0], w.m.position.y, w.p[2], 1.5, '#ffc95a', 0.28, T.glow, 1); if (Math.random() < dt * 2.2) fx.spawn({ x: w.p[0] + (Math.random() - 0.5) * 0.7, y: w.p[1] + (Math.random() - 0.5) * 0.7, z: w.p[2] + (Math.random() - 0.5) * 0.7, vy: 0.2, s: 0.02, s1: 0.13, life: 0.7, c: '#fff0b8', k: 1.6, tile: T.star, add: 1 }); } if (this.flag) this.flag.rotation.y += dt * 0.6; }
  free() { this.setGold([], {}); this.setGates(null, 0); this.setSpot(null); }
}
