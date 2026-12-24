// Everything needed to draw the game: camera, quality levels, shadows and the final glow.
import * as THREE from 'three';
import { U, noiseTex } from './shared.js';
import { Post } from './post.js';
import { Pace } from './pace.js';
import { Sky } from './sky.js';
import { FX } from './fx.js';
import { WorldMesh } from './worldmesh.js';
import { Signs } from './signs.js';

// From prettiest to plainest. px = sharpest picture, msaa = smooth edges, dyn = shadow size of moving things
const LEVELS = [{ px: 2, k: 1, msaa: 4, dyn: 2048, sun: 4096 }, { px: 1.5, k: 1, msaa: 4, dyn: 1536, sun: 4096 }, { px: 1.15, k: 1, msaa: 4, dyn: 1024, sun: 4096 }, { px: 1, k: 0.85, msaa: 2, dyn: 1024, sun: 2048 }, { px: 1, k: 0.66, msaa: 0, dyn: 768, sun: 2048 }];

export class Stage {
  constructor(canvas, { phone = false, beat = 0, saved = null } = {}) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false }); this.r.autoClear = false; this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.info.autoReset = true;
    this.phone = phone; this.scene = new THREE.Scene(); this.casters = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.08, 1400); this.nocam = new THREE.Camera(); this.dcam = new THREE.OrthographicCamera(-9, 9, 9, -9, 1, 60); this.post = new Post(this.r); this.sky = new Sky(this.scene); this.fx = new FX(this.scene); this.signs = new Signs(this.scene); this.focus = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 1, 0); this.reach = 9;
    U.uNoise.value = noiseTex(); this.pace = new Pace(LEVELS.length, phone ? 2 : 1); this.pace.start(phone ? 2 : 1, saved, beat); this.world = null; this.dyn = null; this.fixed = null; this.quality();
    addEventListener('resize', () => this.size()); this.size();
  }
  get level() { return LEVELS[this.fixed ?? this.pace.q]; }
  // q: null = pick by itself, or 0 (best) to 4
  setQuality(q) { this.fixed = q; this.quality(); this.size(); this.pace.rest(1500); }
  quality() {
    const L = this.level; this.post.samples = L.msaa; if (!this.dyn || this.dyn.width !== L.dyn) { if (this.dyn) { this.dyn.depthTexture.dispose(); this.dyn.dispose(); } const t = new THREE.DepthTexture(L.dyn, L.dyn, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; this.dyn = new THREE.WebGLRenderTarget(L.dyn, L.dyn, { depthTexture: t, depthBuffer: true, generateMipmaps: false }); U.uDyn.value = t; U.uDyP.value.set(1 / L.dyn, 0.0009, 1, 0); }
  }
  size() { const L = this.level, k = Math.min(devicePixelRatio || 1, L.px) * L.k, w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.w = w; this.h = h; this.post.size(Math.floor(w * k), Math.floor(h * k)); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  // Put a map on the stage. m = { build, look, size: [x0, z0, w, d] }
  // solid (what you can touch) tells how far down each lamp shines
  load(m, solid = null) {
    this.solid = solid;
    if (this.world) this.world.free(); const k = m.look, C = (u, c, s = 1) => u.value.set(c).multiplyScalar(s); U.uSun.value.set(...k.sun).normalize(); C(U.uSunC, k.sunC, k.sunK); C(U.uSkyC, k.skyC, k.skyK ?? 1); C(U.uGndC, k.gndC, k.gndK ?? k.skyK ?? 1); C(U.uFog, k.fog); C(U.uFogS, k.fogS || k.fog); U.uFogD.value = k.fogD; U.uNight.value = k.night || 0; U.uLampK.value = k.lampK ?? 1; U.uMap.value.set(...m.size); this.sky.set(k, this.r, this.phone ? 2048 : 4096);
    this.dir.set(...(k.cast || k.sun)).normalize(); const p = this.post.u; p.uExp.value = k.exp ?? 1.05; p.uBloom.value = k.bloom ?? 0.7; p.uVig.value = k.vig ?? 0.3; p.uTint.value.set(k.tint || '#ffffff'); this.post.first.uniforms.lo.value = k.bloomFrom ?? 0.8;
    this.world = new WorldMesh(m.build, this.scene); this.world.bakeSun(this.r, this.phone ? 2048 : LEVELS[this.pace.q].sun); this.world.bakeHeight(this.r, 1024); if (k.floors && solid) for (const l of m.build.lamps) { const h = solid.ray(l.x, l.y - 0.15, l.z, 0, -1, 0, l.r + 6); l.low = h ? h.y : l.y - l.r; } this.world.bakeLamps(this.r, m.build.lamps, k.floors); this.signs.load(m.build.signs); this.sky.halos(m.build.lamps, k.halo ?? k.night ?? 0); this.pace.rest(3000);
  }
  // A picture of the whole map from straight above, for the round map in the corner. Call it after load.
  picture(m, n = 1024) {
    const [x0, z0, w, d] = m.size, c = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 1, 500), H = Math.round((n * d) / w), t = new THREE.WebGLRenderTarget(n, H, { samples: 4, type: THREE.HalfFloatType }), r = this.r, fog = U.uFogD.value, hid = []; c.position.set(x0 + w / 2, 260, z0 + d / 2); c.up.set(0, 0, -1); c.lookAt(x0 + w / 2, 0, z0 + d / 2); c.updateMatrixWorld();
    for (const o of this.scene.children) if (o.visible && o !== this.world.group && o !== this.sky.sea) { hid.push(o); o.visible = false; } r.setRenderTarget(this.dyn); r.clear(); r.render(this.casters, this.nocam); U.uFogD.value = 0; r.setRenderTarget(t); r.clear(); r.render(this.scene, c); const px = new Uint16Array(n * H * 4); r.readRenderTargetPixels(t, 0, 0, n, H, px); r.setRenderTarget(null); t.dispose(); U.uFogD.value = fog; for (const o of hid) o.visible = true;
    const cv = document.createElement('canvas'); cv.width = n; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(n, H), L = new Uint8Array(65536), k = m.look.night ? 2.4 : 0.92; // half floats to normal colors, with soft highlights
    for (let i = 0; i < 31744; i++) { const e = i >> 10, f = (i & 1023) / 1024, v = (e ? 2 ** (e - 15) * (1 + f) : 2 ** -14 * f) * k; L[i] = 255 * Math.pow(Math.min(1, (v * (1 + v * 0.18)) / (1 + v * 0.55)), 1 / 2.2); }
    for (let y = 0; y < H; y++) { let a = (H - 1 - y) * n * 4, b = y * n * 4; for (let x = 0; x < n; x++, a += 4, b += 4) { im.data[b] = L[px[a]]; im.data[b + 1] = L[px[a + 1]]; im.data[b + 2] = L[px[a + 2]]; im.data[b + 3] = 255; } } g.putImageData(im, 0, 0); return cv;
  }
  // How close may the picture begin? The further away, the better it can tell two things apart that lie almost in the same place
  // (glass on a wall, paint on a road), and they do not flicker. Only with something right in front of the camera it starts close
  begin(p) { const c = this.cam.position, S = this.solid; if (!S || (p && Math.hypot(p[0] - c.x, p[1] + 0.7 - c.y, p[2] - c.z) < 1.5)) return 0.08; return S.push([c.x, c.y, c.z], 0.55, 1).length ? 0.08 : 0.3; }
  // p = where the action is
  render(dt, p) {
    if (dt > 0) U.uTime.value += dt; this.sky.tick(U.uTime.value); // (never a broken number, or the whole picture stays black)
    const c = this.dcam; if (p) this.focus.set(p[0], p[1], p[2]); c.left = c.bottom = -this.reach; c.right = c.top = this.reach; c.position.copy(this.focus).addScaledVector(this.dir, 30); c.up.set(0, Math.abs(this.dir.y) > 0.97 ? 0 : 1, Math.abs(this.dir.y) > 0.97 ? 1 : 0); c.lookAt(this.focus); c.updateMatrixWorld(); c.updateProjectionMatrix(); U.uDyM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const r = this.r; r.setRenderTarget(this.dyn); r.clear(); r.render(this.casters, this.nocam); this.post.u.uTime.value = U.uTime.value; const n = this.begin(p); if (this.cam.near !== n) { this.cam.near = n; this.cam.updateProjectionMatrix(); } this.cam.updateMatrixWorld(); this.fx.end(); this.post.render(this.scene, this.cam);
  }
  tick(ms, calm) { if (this.fixed !== null) return false; if (this.pace.tick(ms, calm)) { this.quality(); this.size(); return true; } return false; }
}
