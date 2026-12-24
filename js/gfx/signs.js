// Every word on a wall: shop names, park names, neon. All of them share one picture.
import * as THREE from 'three';
import { U, LIGHT } from './shared.js';

const FONT = '900 72px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, "Trebuchet MS", system-ui, sans-serif', ROW = 104, CAP = 53;

export class Signs {
  constructor(scene) { this.scene = scene; this.mesh = null; }
  // list: { t: text, p: [x, y, z] middle, yaw, s: height of the letters in meters, c: color, glow }
  load(list) {
    this.free(); if (!list.length) return; const c = document.createElement('canvas'), g = c.getContext('2d'), W = 2048; g.font = FONT; const spots = new Map(); let x = 4, y = 0;
    for (const s of list) { if (spots.has(s.t)) continue; const w = Math.min(W - 8, Math.ceil(g.measureText(s.t).width) + 24); if (x + w > W - 4) { x = 4; y += ROW; } spots.set(s.t, { x, y, w }); x += w + 6; } let H = 256; while (H < y + ROW) H *= 2; c.width = W; c.height = H; g.font = FONT; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (const [t, q] of spots) g.fillText(t, q.x + q.w / 2, q.y + ROW / 2 + 3, q.w - 8);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.flipY = false; const P = [], N = [], T = [], C = [], I = [], k = new THREE.Color(); let n = 0;
    for (const s of list) { const q = spots.get(s.t), m = s.s / CAP, hw = (q.w * m) / 2, hh = (ROW * m) / 2, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); k.set(s.c || '#ffffff'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(s.p[0] + cy * hw * a + sy * 0.012, s.p[1] + hh * b, s.p[2] - sy * hw * a + cy * 0.012); N.push(sy, 0, cy); T.push((q.x + (q.w * (a + 1)) / 2) / W, (q.y + (ROW * (1 - b)) / 2) / H); C.push(k.r, k.g, k.b, s.glow || 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setAttribute('tone', new THREE.Float32BufferAttribute(C, 4)); G.setIndex(I);
    this.mesh = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { ...U, uText: { value: tex } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 tone; varying vec3 vP, vN; varying vec2 vT; varying vec4 vC; void main() { vP = position; vN = normal; vT = uv; vC = tone; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vP, vN; varying vec2 vT; varying vec4 vC; uniform sampler2D uText; ${LIGHT} void main() { float a = smoothstep(.3, .62, texture2D(uText, vT).r); if (a < .02) discard; vec3 n = normalize(vN), c = vC.rgb; vec3 o = c * (uSkyC * .9 * sky(vP, n) + uSunC * max(dot(n, uSun), 0.) * still(vP, n)) + c * lampsAt(vP, n) + c * vC.a; gl_FragColor = vec4(air(o, vP), a); }` }));
    this.tex = tex; this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.scene.add(this.mesh);
  }
  free() { if (!this.mesh) return; this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tex.dispose(); this.mesh = null; }
}
