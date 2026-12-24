// Turns the shapes from world/build.js into the town you see. One big shader draws every
// kind of surface: concrete, plywood, bricks, windows, murals and more.
import * as THREE from 'three';
import { U, LIGHT, LIN } from './shared.js';

const LOOKS = `
float hsh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float line(float x, float w, float f) { float d = abs(fract(x - .5) - .5); return (1. - smoothstep(w, w + f * 1.3 + 1e-4, d)) * min(1., (2. * w) / max(f, 1e-4) + .1); }
float checks(vec2 p, vec2 w) { w = max(w, .001); vec2 i = 2. * (abs(fract((p - .5 * w) * .5) - .5) - abs(fract((p + .5 * w) * .5) - .5)) / w; return .5 - .5 * i.x * i.y; }
vec3 fun(float i) { i = mod(i, 7.); if (i < 1.) return vec3(.86, .2, .13); if (i < 2.) return vec3(.93, .52, .1); if (i < 3.) return vec3(.05, .36, .36); if (i < 4.) return vec3(.93, .8, .62); if (i < 5.) return vec3(.12, .16, .36); if (i < 6.) return vec3(.9, .36, .38); return vec3(.24, .5, .62); }
vec3 look(int k, vec2 u, vec3 c, vec3 d, float s, vec3 p, inout vec3 n, inout float gl, inout float em) {
  vec2 f = fwidth(u); float ff = max(f.x, f.y); vec4 big = texture2D(uNoise, u * .017), mid = texture2D(uNoise, u * .11), fine = texture2D(uNoise, u * .83), gr = texture2D(uNoise, vec2(u.x * .09, u.y * 1.9)), wide = texture2D(uNoise, u * .0043); s = max(s, .02);
  if (k == 0) return c * (.97 + .06 * mid.r);
  if (k == 1) { c *= .9 + .13 * mid.r + .1 * (fine.b - .5) * (1. - smoothstep(.0, .02, ff)); c = mix(c, d, smoothstep(.5, .85, big.g) * .55); c *= .95 + .1 * wide.r; float j = max(line(u.x / s, .009 / s, f.x / s), line(u.y / s, .009 / s, f.y / s)); return c * (1. - .2 * j); }
  if (k == 2) { c *= .88 + .18 * mid.r + .2 * (fine.b - .5) * (1. - smoothstep(0., .03, ff)); c = mix(c, d, smoothstep(.55, .75, wide.g) * .5); float cr = smoothstep(.007 + ff * .05, .001, abs(mid.a - .5)) * smoothstep(.5, .64, big.r) * (1. - smoothstep(.02, .08, ff)); return c * (1. - .2 * cr); }
  if (k == 3) { vec2 q = u / (vec2(2.4, 1.2) * s); q.x += .5 * mod(floor(q.y), 2.); float t = hsh(floor(q)); c *= .88 + .17 * t; c = mix(c, d, gr.r * .5); vec2 w = f / (vec2(2.4, 1.2) * s); float j = max(line(q.x, .0022, w.x), line(q.y, .0044, w.y)); vec2 e = fract(q) * vec2(2.4, 1.2) * s, b = vec2(fract(e.x / .3 - .5) - .5, 0.) * .3; float sc = length(vec2(b.x, min(e.y, 1.2 * s - e.y) - .05)); c *= 1. - .45 * smoothstep(.012 + ff, .008, sc) * step(ff, .02); gl = .22 + .1 * t; return c * (1. - .4 * j); }
  if (k == 4) { vec2 q = u / (vec2(.27, .095) * s); q.x += .5 * mod(floor(q.y), 2.); float t = hsh(floor(q)), fade = smoothstep(.3, .9, f.y / (.095 * s)); c *= mix(.84 + .3 * t, .98, fade) * (.94 + .1 * mid.r); vec2 w = f / (vec2(.27, .095) * s); float j = max(line(q.x, .02, w.x), line(q.y, .055, w.y)) * (1. - fade * .7); return mix(c, d, j * .8); }
  if (k == 5) { float t = checks(u / s, f / s); c = mix(c, d, t); c *= .93 + .1 * mid.r + .05 * (hsh(floor(u / s)) - .5); float j = max(line(u.x / s, .006 / s, f.x / s), line(u.y / s, .006 / s, f.y / s)); gl = .2; return c * (1. - .22 * j); }
  if (k == 6) { vec2 q = u / s, i = floor(q); float t = hsh(i), fade = smoothstep(.35, 1., ff / s); c = mix(c, d, mix(step(.72, t), .28, fade)); c *= mix(.9 + .16 * fract(t * 7.3), .98, fade); float j = max(line(q.x, .035, f.x / s), line(q.y, .035, f.y / s)); gl = .55; return mix(c, vec3(.8, .76, .74), j * .55 * (1. - fade * .6)); }
  if (k == 7) { float t = mid.r * .55 + fine.r * .3 + big.r * .3; c = mix(d, c, smoothstep(.32, .78, t)); c *= .9 + .24 * fine.g; n = normalize(n + vec3(fine.r - .5, 0., fine.g - .5) * .5 * (1. - smoothstep(0., .1, ff))); gl = 0.; return c; }
  if (k == 8) { c = mix(c, d, smoothstep(.45, .8, big.r) * .6); c *= .93 + .1 * mid.r + .12 * (fine.b - .5) * (1. - smoothstep(0., .02, ff)); float w = sin((u.x * .8 + u.y * .5 + mid.g * 3.) * 7.); n = normalize(n + vec3(w, 0., w * .6) * .06 * (1. - smoothstep(.02, .15, ff))); gl = .02; return c; }
  if (k == 9) { vec2 q = u / (vec2(.24, .3) * s); float i = floor(q.y), t = hsh(floor(q + vec2(0., .5))), fade = smoothstep(.25, .8, max(f.x / .24, f.y / .3) / s); float b = cos(fract(q.x) * 6.2832); c *= mix(.8 + .2 * (1. - b) * .5 + .22 * t, 1., fade); c = mix(c, d, step(.8, t) * .4); c *= 1. - .38 * smoothstep(.75, 1., fract(q.y)) * (1. - fade); return c * (.94 + .1 * big.r); }
  if (k == 10) { // houses with windows, for places you only see from far away
    vec2 cell = vec2(1.9, 3.1) * s, q = u / cell, i = floor(q), e = fract(q); vec2 w = f / cell * 1.2 + .002; float t = hsh(i + floor(c.rg * 90.));
    float a = smoothstep(.2, .2 + w.x, e.x) * smoothstep(.8, .8 - w.x, e.x) * smoothstep(.24, .24 + w.y, e.y) * smoothstep(.82, .82 - w.y, e.y); a *= step(0., q.y); float on = step(mix(.84, .46, uNight), t);
    c *= .94 + .1 * mid.r; vec3 g = mix(d, vec3(1., .62, .28), on); em += on * a * mix(.55, 1.5, uNight) * (.5 + .5 * fract(t * 17.)); gl = mix(gl, .7, a * (1. - on)); return mix(c, g, a); }
  if (k == 11) { float x = u.x / s, w = max(f.x / s, .001), t = clamp((abs(fract(x) - .5) - .25) / w + .5, 0., 1.); return mix(c, d, t) * (.95 + .08 * mid.r); }
  if (k == 12) { c *= .84 + .2 * gr.r + .08 * mid.r; gl = max(gl, .6); return c; }
  if (k == 13) { float x = u.x / (.3 * s), fade = smoothstep(.2, .6, f.x / (.3 * s)), w = cos(x * 6.2832); vec3 t = normalize(cross(vec3(0., 1., 0.), n) + 1e-4); n = normalize(n + t * clamp(w * 2., -1., 1.) * .55 * (1. - fade)); c *= .9 + .12 * mid.r; c = mix(c, d, smoothstep(.62, .8, big.g + .15 * fine.r) * .55); return c * (.88 + .12 * clamp(sin(x * 6.2832) * 2., -1., 1.) * (1. - fade)); }
  if (k == 14) { // big painted walls
    float seed = floor(dot(c, vec3(31., 57., 91.)) * 9.); vec2 q = u / max(s, .2); float wv = texture2D(uNoise, q * .021 + seed * .137).r * 2.6 + texture2D(uNoise, q * .009 - seed * .071).g * 3.; float x = q.y * .34 + q.x * .1 + wv * 1.25, i = floor(x * 1.6), e = fract(x * 1.6), w = max(fwidth(x) * 1.6, .002);
    vec3 a = mix(fun(i + seed), fun(i + 1. + seed), smoothstep(1. - w * 1.5, 1., e)); vec2 o = vec2(6. + 5. * hsh(vec2(seed, floor(q.x / 13.))) , 2.2), z = vec2(mod(q.x, 13.), q.y) - o; float r = length(z), rr = 1.25 + .5 * hsh(vec2(seed + 3., floor(q.x / 13.)));
    a = mix(a, fun(seed + 3. + floor(q.x / 13.)), smoothstep(rr + ff, rr, r)); a = mix(a, fun(seed + 5. + floor(q.x / 13.)), smoothstep(rr * .66 + ff, rr * .66, r)); a = mix(a, fun(seed + 1.), smoothstep(rr * .3 + ff, rr * .3, r)); a = mix(a, c, smoothstep(.55, .8, mid.r + fine.r * .15) * .25); return a * (.93 + .1 * mid.g); }
  if (k == 15) { vec2 q = u / s, e = fract(q) - .5; return mix(c, d, smoothstep(.27 + ff / s, .27, length(e))); }
  if (k == 16) { c *= .94 + .1 * mid.r; c = mix(c, d, smoothstep(.52, .8, big.r) * .45); return c * (.96 + .06 * wide.g); }
  if (k == 17) { float t = fine.r * .5 + mid.g * .55; c = mix(d, c, smoothstep(.32, .68, t)); n = normalize(n + (vec3(fine.r, mid.g, fine.g) - .5) * 1.2); gl = .03; return c * (.86 + .26 * fine.g); }
  if (k == 18) { float t = mid.r * .6 + fine.r * .3 + .1 * sin(p.y * 5. + big.r * 9.); c = mix(c, d, smoothstep(.35, .7, t)); n = normalize(n + (vec3(mid.r, fine.g, mid.g) - .5) * .7); gl = .04; return c * (.9 + .16 * fine.g); }
  if (k == 19) return mix(c, d, smoothstep(.56, .72, mid.g * .7 + fine.r * .35) * .65);
  if (k == 20) { em *= .9 + .1 * sin(uTime * 3. + p.x * .4 + p.z * .3); return c; }
  if (k == 21) { vec2 q = u / max(s, .2); float t = uTime * .35, i = floor(t + hsh(floor(c.rg * 50.)) * 9.); vec2 z = q * (1.2 + hsh(vec2(i, 1.)) * 1.5); float a = sin(z.x * 2. + t * 5. + sin(z.y * 3. + t * 4.)) * .5 + .5, b = step(.5, fract(z.y * 1.5 - z.x * .8 * (hsh(vec2(i, 4.)) - .5) + t * 1.4)); vec3 g = mix(fun(i), fun(i + 2.), smoothstep(.45, .55, a)); g = mix(g, fun(i + 4.), b * .55); vec2 px = abs(fract(u * 9.) - .5); g *= 1. - .4 * smoothstep(.3, .5, max(px.x, px.y)) * (1. - smoothstep(.03, .1, ff)); em = 1.7; gl = .3; return g * .8 + .05; }
  if (k == 22) { float q = u.y / (.15 * s), i = floor(q), t = hsh(vec2(i, floor(u.x / 3.1 + hsh(vec2(i, 3.)) * 3.))), fade = smoothstep(.3, .9, f.y / (.15 * s)); c *= mix(.82 + .3 * t, .96, fade); c = mix(c, d, gr.r * .45); float j = max(line(q, .045, f.y / (.15 * s)), line(u.x / 3.1 + hsh(vec2(i, 3.)) * 3., .0025, f.x / 3.1) * .7) * (1. - .5 * fade); return c * (1. - .55 * j); }
  float g = max(line(u.x / .09, .16, f.x / .09), line(u.y / .09, .16, f.y / .09)); gl = .5; return mix(c * .22, c, g);
}`;

const VERT = `
attribute vec4 aC, aD, aA; varying vec3 vP, vN; varying vec2 vU; varying vec4 vC, vD; flat varying ivec2 vK; varying float vS; uniform float uTime; ${LIN}
void main() { vec3 p = position; float w = aA.z; if (w > 0.) { float t = uTime * 1.1 + p.x * .35 + p.z * .28; p.xz += vec2(sin(t) + .5 * sin(t * 2.3 + 1.), cos(t * .8) + .4 * sin(t * 2.7)) * .07 * w; }
  vP = p; vN = normal; vU = uv; vC = vec4(lin(aC.rgb), aC.a * 4.); vD = vec4(lin(aD.rgb), aD.a); vK = ivec2(int(aA.x * 255. + .5), 0); vS = aA.y * 8.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FRAG = `
varying vec3 vP, vN; varying vec2 vU; varying vec4 vC, vD; flat varying ivec2 vK; varying float vS; ${LIGHT} ${LOOKS}
void main() {
  float nq = dot(vN, vN); vec3 n = nq > 1e-8 ? vN / sqrt(nq) : vec3(0., 1., 0.); if (!gl_FrontFacing) n = -n; vec3 g = n; float gl = vD.a, em = vC.a; int kk = vK.x; if (!gl_FrontFacing && (kk == 9 || kk == 10)) kk = 22; vec3 c = look(kk, vU, vC.rgb, vD.rgb, vS, vP, n, gl, em);
  vec3 v = normalize(cameraPosition - vP); float nl = dot(n, uSun), leaf = vK.x == 17 ? 1. : vK.x == 7 ? smoothstep(.1, .5, g.y) : 0., l = mix(clamp(nl, 0., 1.), clamp(nl * .6 + .4, 0., 1.), leaf), sh = l > 0. ? still(vP, g) : 0., mv = moving(vP, g), ao = sky(vP, g);
  vec3 lp = lampsAt(vP, n), li = mix(uGndC, uSkyC, n.y * .5 + .5) * ao * mix(.72, 1., mv) + uSunC * l * sh * mv + lp * mix(.3, 1., mv);
  vec3 o = c * li; vec3 h = normalize(v + uSun); o += uSunC * pow(max(dot(n, h), 0.), mix(18., 190., gl)) * gl * gl * 1.8 * sh * mv * step(0., nl);
  float fr = pow(1. - clamp(dot(n, v), 0., 1.), 4.); o += (uSkyC * ao + lp * .5) * fr * (.05 + .75 * gl) * mix(.4, 1., mv); if (leaf > .5) o += c * uSunC * pow(max(dot(-v, uSun), 0.), 3.) * .35 * sh;
  o += c * em * 1.25; gl_FragColor = vec4(air(o, vP), 1.);
}`;

export const worldMat = (side = THREE.FrontSide, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side, ...o });
// Every surface also has an inside: the underside of a roof, a box without a bottom, a thin wall from behind.
// It lies a hair deeper, so it never flickers against another wall in the same place.
const inside = () => worldMat(THREE.BackSide, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 });

// ---- pictures of the whole map from above and from the sun, made once -----------------------
const flatMat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: { uShM: U.uShM, uMap: U.uMap, ...o.uniforms }, vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o.set });

export class WorldMesh {
  constructor(build, scene) {
    this.group = new THREE.Group(); this.all = []; scene.add(this.group); const a = worldMat(), b = worldMat(THREE.DoubleSide), c = inside(); this.mats = [a, b, c]; this.backs = [];
    for (const q of build.parts.values()) {
      const g = new THREE.BufferGeometry(), F = (n, d, s, C) => g.setAttribute(n, new THREE.BufferAttribute(new C(d), s, C !== Float32Array));
      F('position', q.P, 3, Float32Array); F('normal', q.N, 3, Float32Array); F('uv', q.U, 2, Float32Array); F('aC', q.C, 4, Uint8Array); F('aD', q.D, 4, Uint8Array); F('aA', q.A, 4, Uint8Array);
      g.setIndex(q.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(q.I), 1) : new THREE.BufferAttribute(new Uint16Array(q.I), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, q.k === 's' ? b : a); m.matrixAutoUpdate = false; m.userData.k = q.k; this.group.add(m); this.all.push(m); if (q.k !== 's') { const w = new THREE.Mesh(g, c); w.matrixAutoUpdate = false; w.renderOrder = 1; this.group.add(w); this.backs.push(w); } q.P = q.N = q.C = q.D = q.A = q.U = q.I = null;
    }
  }
  // Draw all shapes with a special material into a picture.
  into(r, target, mat, far = false) { const s = new THREE.Scene(), cam = new THREE.Camera(); for (const m of this.all) { if (m.userData.k === 'n' || (m.userData.k === 'f' && !far)) continue; const c = new THREE.Mesh(m.geometry, mat); c.frustumCulled = false; c.matrixAutoUpdate = false; s.add(c); } r.setRenderTarget(target); r.clear(); r.render(s, cam); r.setRenderTarget(null); }
  bakeSun(r, size) {
    if (this.sun) { this.sun.depthTexture.dispose(); this.sun.dispose(); }
    const t = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter;
    this.sun = new THREE.WebGLRenderTarget(size, size, { depthTexture: t, depthBuffer: true, generateMipmaps: false });
    // Fit the sun's camera around the map.
    const M = U.uMap.value, c = new THREE.Vector3(M.x + M.z / 2, 0, M.y + M.w / 2), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900), up = Math.abs(U.uSun.value.y) > 0.98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    cam.up.copy(up); cam.position.copy(c).addScaledVector(U.uSun.value, 450); cam.lookAt(c); cam.updateMatrixWorld(); const b = new THREE.Box3(), p = new THREE.Vector3(); for (const x of [0, 1]) for (const z of [0, 1]) for (const y of [-12, 45]) b.expandByPoint(p.set(M.x + M.z * x, y, M.y + M.w * z).applyMatrix4(cam.matrixWorldInverse));
    cam.left = b.min.x; cam.right = b.max.x; cam.bottom = b.min.y; cam.top = b.max.y; cam.near = -b.max.z - 5; cam.far = -b.min.z + 5; cam.updateProjectionMatrix(); U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.into(r, this.sun, flatMat('uniform mat4 uShM; void main() { gl_Position = uShM * vec4(position, 1.); }', 'void main() { gl_FragColor = vec4(1.); }')); U.uShade.value = t; const texel = Math.max((b.max.x - b.min.x), (b.max.y - b.min.y)) / size; U.uShP.value.set(1.15 / size, 0.05 / (cam.far - cam.near), Math.max(0.7, texel * 9), 0);
  }
  // How high is everything, seen from above? Blurred twice: a little (r) and a lot (g).
  bakeHeight(r, size = 1024) {
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, a = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: true }), b = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: false }), old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setClearColor(new THREE.Color(-4, -4, -4), 1);
    this.into(r, a, flatMat('uniform vec4 uMap; varying float vY; void main() { vY = position.y; vec2 q = (position.xz - uMap.xy) / uMap.zw * 2. - 1.; gl_Position = vec4(q, -position.y / 400., 1.); }', 'varying float vY; void main() { gl_FragColor = vec4(vY, vY, vY, 1.); }')); r.setClearColor(old, oa);
    const cam = new THREE.Camera(), m = new THREE.ShaderMaterial({ uniforms: { t: { value: a.texture }, d: { value: new THREE.Vector2() }, w: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform vec2 d, w; void main() { vec4 o = texture2D(t, vU); float r = 0., g = 0., k = 0.; for (int i = -6; i <= 6; i++) { float x = float(i) / 6., e = exp(-x * x * 2.2); r += texture2D(t, vU + d * x * w.x).r * e; g += texture2D(t, vU + d * x * w.y).g * e; k += e; } gl_FragColor = vec4(r / k, g / k, o.b, 1.); }', depthTest: false, depthWrite: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q);
    const M = U.uMap.value; let A = a, B = b; for (let k = 0; k < 4; k++) { m.uniforms.t.value = A.texture; m.uniforms.d.value.set(k % 2 ? 0 : 1 / M.z, k % 2 ? 1 / M.w : 0); m.uniforms.w.value.set(k < 2 ? 0.9 : 0.5, k < 2 ? 7 : 4); r.setRenderTarget(B); r.render(s, cam); [A, B] = [B, A]; }
    r.setRenderTarget(null); if (this.hgt) this.hgt.dispose(); this.hgt = A; B.dispose(); U.uHgt.value = A.texture; m.dispose();
  }
  // All street lamps in one picture, seen from above. The alpha remembers how high the lamp hangs.
  // floors: heights where a new floor starts. Every floor gets its own part of the picture, so light can't leak through.
  bakeLamps(r, list, floors = null) {
    const gx = floors ? 4 : 1, gy = floors ? 2 : 1, cell = floors ? 512 : 1024, F = [-1e4, ...(floors || [])]; while (F.length < 8) F.push(1e4); U.uLay.value = F; U.uLaG.value.set(gx, gy); const lamps = [], L = []; for (const l of list) for (let k = 0; k < (floors ? 8 : 1); k++) { if (floors && Math.min(l.y + 0.6, F[k + 1] ?? 1e4) - Math.max((l.low ?? l.y - l.r) - 0.5, F[k]) < 0.35) continue; lamps.push(l); L.push(k); }
    const t = new THREE.WebGLRenderTarget(cell * gx, cell * gy, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }), n = lamps.length, g = new THREE.InstancedBufferGeometry(), P = new Float32Array(Math.max(1, n) * 4), C = new Float32Array(Math.max(1, n) * 4), c = new THREE.Color();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); lamps.forEach((l, i) => { P.set([l.x, l.y, l.z, l.r], i * 4); c.set(l.color); C.set([c.r * l.k, c.g * l.k, c.b * l.k, 1], i * 4); });
    g.setAttribute('iL', new THREE.InstancedBufferAttribute(new Float32Array(L.length ? L : [0]), 1)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = n;
    const m = flatMat('uniform vec4 uMap; uniform vec2 uLaG; attribute vec4 iP, iC; attribute float iL; varying vec2 vQ, vM; varying vec4 vC; varying float vH; void main() { vQ = position.xy; vC = iC; vH = iP.y; vM = (iP.xz + position.xy * iP.w - uMap.xy) / uMap.zw; gl_Position = vec4((vM + vec2(mod(iL, uLaG.x), floor(iL / uLaG.x))) / uLaG * 2. - 1., 0., 1.); }', 'varying vec2 vQ, vM; varying vec4 vC; varying float vH; void main() { if (min(vM.x, vM.y) < 0. || max(vM.x, vM.y) > 1.) discard; float d = length(vQ), a = max(0., 1. - d); a = a * a * (1. + .8 * a); gl_FragColor = vec4(vC.rgb * a, mix(-50., vH, step(.02, a))); }', { uniforms: { uLaG: U.uLaG }, set: { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false } });
    const s = new THREE.Scene(), q = new THREE.Mesh(g, m); q.frustumCulled = false; if (n) s.add(q); const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setClearColor(0x000000, 0); r.setRenderTarget(t); r.clear(); r.render(s, new THREE.Camera()); r.setRenderTarget(null); r.setClearColor(old, oa); if (this.lamp) this.lamp.dispose(); this.lamp = t; U.uLamp.value = t.texture;
  }
  free() { for (const m of this.all) m.geometry.dispose(); for (const m of this.mats) m.dispose(); this.group.removeFromParent(); for (const t of [this.sun, this.hgt, this.lamp]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } }
}
