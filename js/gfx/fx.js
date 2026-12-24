// Dust, sparks, splashes, leaves and confetti.
import * as THREE from 'three';
import { U } from './shared.js';
import { TAU, lerp } from '../util.js';

const MAX = 1700;
export const T = { glow: 0, dot: 1, puff: 2, star: 3, leaf: 4, z: 5, heart: 6, feather: 7, ring: 8, bang: 9, rain: 10, flake: 11, note: 12, bolt: 13, spark: 14, confetti: 15 };

function atlas() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 4;
  const g = cv.getContext('2d');
  const at = (i, f) => { g.save(); g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; f(g); g.restore(); };
  const rad = (stops, r = 62) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
  at(T.glow, () => rad([[0, 1], [0.12, 0.62], [0.3, 0.27], [0.6, 0.07], [1, 0]]));
  at(T.dot, () => rad([[0, 1], [0.55, 1], [0.75, 0.35], [1, 0]], 40));
  at(T.puff, () => { for (const [x, y, r, a] of [[0, 0, 44, 0.55], [-20, 8, 30, 0.4], [18, 12, 32, 0.4], [6, -18, 30, 0.4], [-14, -16, 24, 0.35]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.6, `rgba(255,255,255,${a * 0.6})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); } });
  at(T.star, () => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, r = i % 2 ? 11 : 54; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); rad([[0, 0.9], [0.4, 0.3], [1, 0]], 34); });
  at(T.leaf, () => { g.beginPath(); g.moveTo(-46, 0); g.quadraticCurveTo(0, -36, 48, 0); g.quadraticCurveTo(0, 36, -46, 0); g.fill(); });
  at(T.z, () => { g.lineWidth = 17; g.beginPath(); g.moveTo(-30, -34); g.lineTo(30, -34); g.lineTo(-30, 34); g.lineTo(32, 34); g.stroke(); });
  at(T.heart, () => { g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-74, -8, -34, -60, 0, -22); g.bezierCurveTo(34, -60, 74, -8, 0, 44); g.fill(); });
  at(T.feather, () => { g.rotate(-0.5); g.beginPath(); g.moveTo(-50, 6); g.quadraticCurveTo(-10, -34, 50, -6); g.quadraticCurveTo(6, 26, -50, 6); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.beginPath(); g.moveTo(-46, 5); g.lineTo(38, -4); g.moveTo(4, 14); g.lineTo(-6, 4); g.moveTo(20, 8); g.lineTo(10, -1); g.stroke(); });
  at(T.ring, () => { g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); });
  at(T.bang, () => { g.lineWidth = 22; g.beginPath(); g.moveTo(0, -42); g.lineTo(0, 8); g.stroke(); g.beginPath(); g.arc(0, 42, 13, 0, TAU); g.fill(); });
  at(T.rain, () => { const q = g.createLinearGradient(0, -60, 0, 60); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = q; g.fillRect(-2.5, -60, 5, 120); });
  at(T.flake, () => rad([[0, 1], [0.5, 0.8], [1, 0]], 30));
  at(T.note, () => { g.beginPath(); g.ellipse(-14, 32, 19, 14, -0.3, 0, TAU); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(3, 30); g.lineTo(3, -42); g.quadraticCurveTo(20, -30, 30, -14); g.stroke(); });
  at(T.bolt, () => { g.beginPath(); g.moveTo(10, -54); g.lineTo(-28, 8); g.lineTo(-2, 8); g.lineTo(-12, 54); g.lineTo(28, -12); g.lineTo(2, -12); g.closePath(); g.fill(); });
  at(T.spark, () => { g.scale(1, 0.22); rad([[0, 1], [0.4, 0.8], [1, 0]], 60); });
  at(T.confetti, () => { g.fillRect(-26, -16, 52, 32); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false;
  return t;
}

export class FX {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n, c) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * c), c); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = mk('iP', 4); this.aC = mk('iC', 4); this.aI = mk('iI', 4);
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uTex: { value: atlas() }, uFog: U.uFog, uFogD: U.uFogD, uHgt: U.uHgt, uMap: U.uMap },
      vertexShader: `attribute vec4 iP, iC, iI; varying vec2 vU; varying vec4 vC, vS; varying float vAdd, vF; uniform float uFogD;
        void main() { vec4 c = viewMatrix * vec4(iP.xyz, 1.); float s = sin(iI.x), k = cos(iI.x); vec2 q = position.xy * vec2(iP.w, iP.w * iI.w);
          vec2 e = vec2(q.x * k - q.y * s, q.x * s + q.y * k); c.xy += e; gl_Position = projectionMatrix * c;
          vS = vec4(iP.xyz + e.x * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) + e.y * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), abs(iI.y - 2.) < .5 ? iP.w * .4 : 0.);
          vec2 t = vec2(mod(iI.y, 4.), floor(iI.y / 4.)); vU = (t + vec2(position.x + .5, .5 - position.y) * .96 + .02) / 4.; vC = iC; vAdd = iI.z; vF = exp(-pow(max(-c.z, 0.) * uFogD, 1.4)); }`,
      fragmentShader: `uniform sampler2D uTex, uHgt; uniform vec3 uFog; uniform vec4 uMap; varying vec2 vU; varying vec4 vC, vS; varying float vAdd, vF;
        void main() { float a = texture2D(uTex, vU).a * vC.a;
          // smoke and dust melt into the ground instead of being cut off by it
          if (vS.w > 0.) { float h = texture2D(uHgt, (vS.xz - uMap.xy) / uMap.zw).b; a *= mix(smoothstep(-.02, vS.w, vS.y - h), 1., step(1.2, h - vS.y)); }
          if (a < .004) discard; vec3 c = mix(uFog, vC.rgb, vAdd > .5 ? 1. : vF); a *= vAdd > .5 ? (.25 + .75 * vF) : 1.; gl_FragColor = vec4(c * a, a * (1. - vAdd)); }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
    scene.add(this.mesh);
    this.list = [];
    this.n = 0;
    this.c = new THREE.Color();
  }
  // Add a particle that lives on its own.
  spawn(o) {
    if (this.list.length > MAX - 420) this.list.shift();
    const c = new THREE.Color(o.c || '#fff');
    this.list.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, t: 0, life: o.life || 1, s0: o.s ?? 0.2, s1: o.s1 ?? o.s ?? 0.2,
      r: c.r * (o.k || 1), g: c.g * (o.k || 1), b: c.b * (o.k || 1), a: o.a ?? 1, tile: o.tile ?? T.dot, add: o.add ?? 0, g0: o.grav || 0, drag: o.drag || 0,
      rot: o.rot ?? 0, vr: o.vr || 0, st: o.st || 1, floor: o.floor, sway: o.sway || 0, fin: o.fin ?? 0.12, ph: Math.random() * 9,
    });
  }
  burst(n, f) { for (let i = 0; i < n; i++) this.spawn(f(i, Math.random)); }
  // Draw something for just this frame.
  sprite(x, y, z, s, c, a = 1, tile = T.glow, add = 1, rot = 0, st = 1, k = 1) {
    if (this.n >= MAX) return;
    this.c.set(c);
    this.put(x, y, z, s, this.c.r * k, this.c.g * k, this.c.b * k, a, rot, tile, add, st);
  }
  put(x, y, z, s, r, g, b, a, rot, tile, add, st) {
    const i = this.n++ * 4, P = this.aP.array, C = this.aC.array, I = this.aI.array;
    P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = s; C[i] = r; C[i + 1] = g; C[i + 2] = b; C[i + 3] = a; I[i] = rot; I[i + 1] = tile; I[i + 2] = add; I[i + 3] = st;
  }
  begin(dt) {
    this.n = 0;
    const L = this.list; let w = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.t += dt;
      if (p.t >= p.life) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g0 * dt;
      p.x += (p.vx + (p.sway ? Math.sin(p.t * 3 + p.ph) * p.sway : 0)) * dt; p.y += p.vy * dt; p.z += (p.vz + (p.sway ? Math.cos(p.t * 2.3 + p.ph) * p.sway : 0)) * dt; p.rot += p.vr * dt;
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; p.vr *= 0.5; }
      const k = p.t / p.life, fade = Math.min(1, k / p.fin) * Math.min(1, (1 - k) / 0.35);
      if (this.n < MAX) this.put(p.x, p.y, p.z, lerp(p.s0, p.s1, k), p.r, p.g, p.b, p.a * fade, p.rot, p.tile, p.add, p.st);
      L[w++] = p;
    }
    L.length = w;
  }
  end() {
    this.geo.instanceCount = this.n;
    for (const a of [this.aP, this.aC, this.aI]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
  }
  clear() { this.list.length = 0; }
}

