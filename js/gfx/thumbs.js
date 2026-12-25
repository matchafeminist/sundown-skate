// Little photos of clothes for the closet and the shop. Each one is taken once, one per picture of the game.
import * as THREE from 'three';
import { U } from './shared.js';
import { Person, ITEMS } from './person.js';
import { FACE0 } from './face.js';
import { coat } from './versions.js';
import { Pose } from '../skate/pose.js';
import { Ghost } from '../skate/ghost.js';

const W = 184, H = 200, Y = 400; // far above the map, where no shadow falls
// how far away, how high the camera is, what it looks at, from which side
const SHOT = { hair: [1.5, 0.12, 0.03, 0.55], hat: [1.75, 0.2, 0.1, 0.5], face: [1.2, 0.05, 0, 0.42], top: [1.6, 0.12, -0.36, 0.4], pants: [1.6, 0.14, -0.2, 0.45, 1], shoes: [0.98, 0.34, -0.44, -0.75, 1], extra: [1.65, 0.16, -0.26, 0.42], look: [3.4, 0.2, -0.4, 0.42], head: [1.3, 0, -0.012, 0.16], cheek: [1.15, 0, -0.03, 0.5], nose: [0.86, 0, -0.02, 0.62], mark: [0.98, 0, -0.03, 0.42], eye: [0.77, 0, 0.002, 0], pupil: [0.44, 0, -0.006, 0.37], lash: [0.52, 0, 0, 0.44], brow: [0.8, 0, 0.012, 0.12] };
// photos of the face show your own face with one thing changed
const FACE = { head: 1, cheek: 1, nose: 1, mark: 1, eye: 1, pupil: 1, lash: 1, brow: 1 }, faceOf = (L) => Object.fromEntries(Object.keys(FACE0).map((k) => [k, L[k] ?? FACE0[k]]));
const BEHIND = { pack: 1, wings: 1, cape: 1, bear: 1, wallet: 1 }, HIGH = { tophat: 1, propel: 1, halo: 1, bunny: 1, crown: 1, shark: 1, mushroom: 1, cowboy: 1, frog: 1 };
// the light of the photos
const LIGHTS = { uSun: new THREE.Vector3(0.45, 0.6, 0.66).normalize(), uSunC: new THREE.Color(0.98, 0.9, 0.8), uSkyC: new THREE.Color(0.5, 0.48, 0.55), uGndC: new THREE.Color(0.42, 0.35, 0.36), uFog: new THREE.Color(0.9, 0.8, 0.8), uFogS: new THREE.Color(1, 0.86, 0.74), uFogD: 0, uLampK: 0, uNight: 0 };
const DOLL = { hair: 'short', hairC: '#4a2f27', hat: 'none', hatC: '#e99e54', hat2C: '#f6e6c8', face: 'none', faceC: '#2a2330', top: 'tee', topC: '#efe3d6', top2C: '#d9c9bd', pat: 0, pic: 0, pants: 'baggy', pantsC: '#3a5a8c', pants2C: '#28324f', shoes: 'low', shoeC: '#c9473d', soleC: '#f7efe2', extra: 'none', extraC: '#c9473d', size: 1 };

export class Thumbs {
  constructor(stage) { this.st = stage; this.done = new Map(); this.todo = []; }
  // A canvas that gets its photo as soon as it is ready
  // i = which version. For a whole look: the versions of its things
  get(k, v, L, w, i = 0) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const key = [k, v, w ? '' : i, L.skin, FACE[k] ? Object.values({ ...faceOf(L), [k]: v }).join() : '', FACE[k] || k === 'hair' || k === 'hat' || k === 'look' ? L.hairC : ''].join(), im = this.done.get(key); if (im) cv.getContext('2d').drawImage(im, 0, 0); else { const t = this.todo.find((q) => q.key === key); if (t) t.cv.push(cv); else this.todo.push({ key, k, v, w, i, skin: L.skin, hairC: L.hairC, f: FACE[k] ? faceOf(L) : null, cv: [cv] }); } return cv; }
  // Take the next photos. Pictures nobody can see any more are left out
  step(n = 1) { this.todo = this.todo.filter((t) => t.cv.some((c) => c.isConnected)); while (n-- > 0 && this.todo.length) { const t = this.todo.shift(), im = this.shoot(t); this.done.set(t.key, im); if (t.f) { this.faces = (this.faces || []).concat(t.key); if (this.faces.length > 160) this.done.delete(this.faces.shift()); } for (const c of t.cv) c.getContext('2d').drawImage(im, 0, 0); } }
  look(t) {
    if (t.f) return { ...DOLL, ...t.f, skin: t.skin, hairC: t.hairC, hair: t.k === 'head' || t.k === 'cheek' ? 'buzz' : 'none', [t.k]: t.v };
    if (t.w) { const L = { ...DOLL, skin: t.skin, hairC: t.hairC }, I = t.i || {}; for (const k in t.w) { L[k] = t.w[k]; Object.assign(L, coat(k, t.w[k], I[k] || 0)); } if (['bala', 'bunny'].includes(L.hat)) L.hair = 'none'; return L; }
    const o = (ITEMS[t.k] || {})[t.v] || {}, c = o.c, L = { ...DOLL, skin: t.skin, [t.k]: t.v }; if (t.k === 'hair' || t.k === 'hat') L.hairC = t.hairC; if (t.k === 'hat' && ['bala', 'bunny'].includes(t.v)) L.hair = 'none'; if (t.k === 'shoes') L.pants = 'shorts'; if (t.k === 'extra' && t.v !== 'none') L.top2C = '#efe3d6';
    if (!c) { if (t.k === 'top') { L.topC = '#e99e54'; L.top2C = '#f7efe2'; } return L; } return Object.assign(L, coat(t.k, t.v, t.i || 0));
  }
  shoot(t) {
    const r = this.st.r, look = this.look(t); if (!this.set) {
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 20); this.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }); this.px = new Uint16Array(W * H * 4); this.set = new Person({ scene: this.scene, casters: new THREE.Scene() }, look);
      const g = new Ghost(), p = new Pose(); g.mode = 'foot'; g.p = [0, Y, 0]; g.foot = { yaw: 0, ph: 0, spd: 0, vis: Y, dip: 0, on: true, climb: null, ladder: null, lp: 0, roll: -1 }; for (let i = 0; i < 60; i++) p.update(g, 1 / 60); this.J = p.J.slice(); this.set.set(this.J, { blink: 0, smile: 0.6, open: 0, brow: 0, lx: 0, ly: 0 });
      this.L = new Uint8Array(65536); for (let i = 0; i < 31744; i++) { const e = i >> 10, f = (i & 1023) / 1024, v = e ? 2 ** (e - 15) * (1 + f) : 2 ** -14 * f; this.L[i] = 255 * Math.pow(Math.min(1, (v * (1 + v * 0.16)) / (1 + v * 0.5)), 1 / 2.2); }
    } else this.set.wear(look);
    const S = SHOT[t.k], J = this.J, a = t.k === 'extra' && BEHIND[t.v] ? 2.65 : S[3], far = t.k === 'hat' && HIGH[t.v] ? 1.22 : t.k === 'extra' && t.v === 'cape' ? 1.35 : 1, y = (S[4] ? J[1] - 0.05 : J[9]) + S[2] + (far > 1.2 && t.k === 'hat' ? 0.05 : 0) - (t.k === 'extra' && t.v === 'wallet' ? 0.3 : 0), d = S[0] * far; this.cam.position.set(J[0] + Math.sin(a) * d, y + S[1], J[2] + Math.cos(a) * d); this.cam.lookAt(J[0], y, J[2]); this.cam.updateMatrixWorld();
    const was = {}; for (const k in LIGHTS) { was[k] = U[k].value; U[k].value = LIGHTS[k]; } const al = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(this.rt); r.clear(); try { r.render(this.scene, this.cam); r.readRenderTargetPixels(this.rt, 0, 0, W, H, this.px); } finally { r.setRenderTarget(null); r.setClearAlpha(al); for (const k in was) U[k].value = was[k]; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), px = this.px, F = this.L, A = (v) => Math.min(1, v >= 15360 ? 1 : (v >> 10 ? 2 ** ((v >> 10) - 15) * (1 + (v & 1023) / 1024) : 0));
    for (let y2 = 0; y2 < H; y2++) for (let x = 0, i = (H - 1 - y2) * W * 4, o = y2 * W * 4; x < W; x++, i += 4, o += 4) { const q = A(px[i + 3]); if (q <= 0) continue; im.data[o] = F[px[i]]; im.data[o + 1] = F[px[i + 1]]; im.data[o + 2] = F[px[i + 2]]; im.data[o + 3] = 255 * q; } g.putImageData(im, 0, 0); return cv;
  }
}
