// The sky, the sea and the soft glow around lamps.
import * as THREE from 'three';
import { U, LIGHT } from './shared.js';

const col = (c) => ({ value: new THREE.Color(c) });
export const S = { uTop: col('#8e819e'), uMid: col('#af9db1'), uLow: col('#f3c9ae'), uLowA: col('#d5bebb'), uCloudC: col('#ffe9d6'), uCloudD: col('#c3a5b4'), uCloudK: { value: 1 }, uRidge: col('#8a828e'), uSky: { value: null }, uTurn: { value: 0 }, uStars: { value: 0 }, uDeep: col('#2f5b78'), uShal: col('#7fb5b5'), uSeaY: { value: 0 }, uDisc: { value: 1 }, uGlowC: col('#ff9ad0'), uGlowK: { value: 0 }, uMoon: { value: new THREE.Vector4(0, 1, 0, 0) } };
// The whole sky, for one direction. The sea uses it too, for its reflections (then rich is false: no stars, no moon).
const DOME = `uniform vec3 uTop, uMid, uLow, uLowA, uCloudC, uCloudD, uGlowC, uRidge; uniform vec4 uMoon; uniform float uStars, uDisc, uGlowK, uCloudK, uTurn; uniform sampler2D uSky;
vec3 dome(vec3 d, bool rich) {
  float y = max(d.y, 0.), s = max(dot(d, uSun), 0.), t = dot(d.xz / max(length(d.xz), .001), uSun.xz / max(length(uSun.xz), .001)) * .5 + .5; vec3 h = haze(d), c = mix(h, mix(uLowA, uLow, t), smoothstep(.0, .15, y)); c = mix(c, uMid, smoothstep(.06, .4, y)); c = mix(c, uTop, smoothstep(.2, .95, y)); c += uGlowC * uGlowK * exp(-y * 6.5);
  // the air glows around the sun
  c += uSunC * uDisc * (pow(s, 6.) * .045 + pow(s, 28.) * .1 + pow(s, 190.) * .3);
  // stars: many small ones, a few bright ones, and none where the lights of the town are too strong
  if (rich && uStars > 0.) { for (int k = 0; k < 2; k++) { vec3 q = d * (k == 0 ? 95. : 230.), i = floor(q), f = fract(q) - .5; float r = fract(sin(dot(i, vec3(127.1, 311.7, 74.7))) * 43758.5453); vec3 o = (vec3(fract(r * 17.), fract(r * 53.), fract(r * 91.)) - .5) * .6; float b = fract(r * 371.), e = step(k == 0 ? .989 : .98, r) * smoothstep(k == 0 ? .11 : .24, .0, length(f - o)) * (k == 0 ? 1.1 + 3.4 * b * b * b : .7 + .8 * b); c += e * uStars * smoothstep(.05, .36, y) * (.8 + .25 * sin(uTime * (1. + r * 4.) + r * 90.)) * mix(vec3(1., .86, .74), vec3(.78, .87, 1.), fract(r * 29.)); } }
  if (rich && uMoon.w > 0.) {
    vec3 a = normalize(cross(vec3(0., 1., 0.), uMoon.xyz)), b = cross(uMoon.xyz, a); vec2 q = vec2(dot(d, a), dot(d, b)) / uMoon.w; float l = length(q), on = step(0., dot(d, uMoon.xyz)), e = smoothstep(1.02, .97, l) * on; vec3 n = vec3(q, sqrt(max(0., 1. - l * l))); float sun = smoothstep(-.1, .42, dot(n, normalize(vec3(-.8, .3, .52)))), dark = texture2D(uNoise, q * .3 + vec2(.31, .62)).a * .6 + texture2D(uNoise, q * .34 + .17).r * .4;
    c = mix(c, c * .9 + vec3(1., .94, .84) * (1. - smoothstep(.36, .62, dark) * .34) * sun * .92 + vec3(.05, .05, .09) * (1. - sun), e); c += vec3(.72, .7, .95) * on * (exp(-l * .8) * .1 + exp(-l * .2) * .08); }
  // clouds and the land far away. They are painted once, when the map loads (see PAINT)
  vec4 k = texture2D(uSky, vec2(atan(d.x, d.z) * .15915494 + uTurn, sqrt(y))); vec3 g = mix(uCloudD, uCloudC, k.g) + uSunC * uDisc * (pow(s, 5.) * .16 + pow(s, 40.) * .5) * (1. - k.r * .55); g = mix(h, g, smoothstep(-.05, .17, y)); c = mix(c, g, k.r * uCloudK);
  c += uSunC * uDisc * smoothstep(.99945, .99965, s) * 5. * (1. - k.r * .5);
  vec4 far = texture2D(uSky, vec2(atan(d.x, d.z) * .15915494, max(sqrt(y), .025))) * smoothstep(-.004, .001, d.y); return mix(c, uRidge, far.a) + vec3(1., .74, .42) * far.b * .9; }`;

// Paints the clouds once, into one long picture of the sky: from left to right the compass, from bottom to top the height.
// red = how much cloud, green = how much light falls on it, blue = tiny lights, alpha = land far away
const PAINT = `precision highp float; varying vec2 vU; uniform vec3 uSun; uniform vec4 uHigh, uFlat, uLand; uniform float uTown;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p, int n) { float v = 0., a = .5, w = 0.; for (int i = 0; i < 7; i++) { if (i >= n) break; v += a * vn(p); w += a; p = mat2(.8, .6, -.6, .8) * p * 2.07 + 17.3; a *= .52; } return v / w; }
  // noise around the compass without a seam. x = compass, f = how many waves
  float ringN(float x, float f, float z, int n) { return fbm(vec2(cos(x), sin(x)) * f + z * 7.3, n); }
  // high up: thin streaks of ice, pulled long by the wind
  float high(vec2 p) {
    vec2 w = vec2(.93, .36), q = vec2(dot(p, w), dot(p, vec2(-w.y, w.x))) + uHigh.w; q += (vec2(fbm(q * .4 + 3., 2), fbm(q * .4 + 40., 2)) - .5) * vec2(.7, 1.1); q.y += (fbm(q * vec2(1.3, 2.6) + 60., 3) - .5) * .16;
    float area = smoothstep(uHigh.x, uHigh.x + .3, fbm(q * vec2(.55, 1.05) + 11., 4)), f = fbm(q * vec2(.8, 5.), 5), g = fbm(q * vec2(3.2, 13.) + 9., 5); return area * smoothstep(.3, 1.02, f * .62 + g * .38 + area * .26) * uHigh.y; }
  // far away, just over the horizon: long clouds with a flat bottom. e = height in degrees
  float flats(float x, float e) {
    float v = 0.; for (int i = 0; i < 4; i++) { float f = float(i), lo = 1.7 + f * 2.3 + (ringN(x, 1.6, f + 3., 2) - .5) * 3.4, on = ringN(x, 3.6 - f * .35, f * 2.7 + uFlat.w, 4), T = max(0., on - uFlat.x) * (15. + f * 5.); if (T <= 0.) continue; vec2 c = vec2(cos(x), sin(x)); float puff = fbm(c * (17. - f * 1.5) + vec2(e * .42 + f * 5., e * .27), 6), fine = fbm(c * 60. + vec2(e * 1.6, f * 9. - e), 4), top = lo + T * (.1 + 1.35 * puff), k = smoothstep(0., .5 + T * .55, top - e + (fine - .5) * .5) * smoothstep(-.35, .75, e - lo + (fine - .5) * .7); v = max(v, k * smoothstep(0., 1.3, T)); }
    return v * uFlat.y; }
  void main() {
    float x = vU.x * 6.2831853, y = vU.y * vU.y, r = sqrt(max(0., 1. - y * y)), e = degrees(asin(min(y, 1.))); vec3 d = vec3(sin(x) * r, y, cos(x) * r); vec2 p = d.xz / (y + .12), sd = normalize(uSun.xz); float t = dot(normalize(d.xz + 1e-4), sd);
    float a = high(p) * smoothstep(.03, .2, y), a2 = high(p + sd * .16), lit = clamp(.62 + (a - a2) * 1.5, 0., 1.);
    float sx = atan(uSun.x, uSun.z), dx = sin(sx - x) * .035, b = flats(x, e), b2 = flats(x + dx, e + .75), lb = clamp(.42 + (b - b2) * 1.2 - t * .16, 0., 1.);
    float A = max(a, b), G = b > a ? lb : lit;
    // land: soft mountains (bay) or the towers of the next town (city)
    float land = 0., lamp = 0.;
    for (int i = 0; i < 3; i++) { float f = float(i), H, w = uLand.w + f * 3.1; if (uTown > .5) { float n = 210. - f * 38., cx = floor(x / 6.2831853 * n), q = hash(vec2(cx, w)), z = hash(vec2(floor(cx / 7.), w + 5.)); H = (.8 + q * q * 3.6 + z * 2.6) * uLand.x * (.75 + f * .22); }
      else { float m = smoothstep(uLand.y, uLand.y + .22, ringN(x, 1.25, w, 2)); H = m * (.35 + 2.6 * pow(1. - abs(ringN(x, 5., w + 1., 5) * 2. - 1.), 1.6)) * uLand.x * (1.25 - f * .3); }
      float in1 = smoothstep(0., .05, H - e) * (uTown > .5 ? 1. : smoothstep(.18, .95, H)); if (in1 > 0.) { land = mix(land, uLand.z * (.34 + f * .3) * (uTown > .5 ? 1. : .5 + .5 * smoothstep(0., .8, e / max(H, .01))), in1); if (uTown > .5) { vec2 c = vec2(x * 290., e * 3.6), g = fract(c); lamp = step(.72, hash(floor(c) + f * 40.)) * step(.25, g.x) * step(g.x, .75) * step(.3, g.y) * step(g.y, .75) * in1 * step(e, H - .15) * (.35 + f * .3); } } }
    gl_FragColor = vec4(A, G, lamp, land); }`;

export class Sky {
  constructor(scene) {
    this.scene = scene; this.u = { ...U, ...S }; const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }', fragmentShader: `varying vec3 vD; ${LIGHT} ${DOME} void main() { gl_FragColor = vec4(dome(normalize(vD), true), 1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.dome.frustumCulled = false; this.dome.renderOrder = 4; scene.add(this.dome);
    const w = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 vP; uniform float uSeaY; void main() { vP = vec3(position.x, uSeaY, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', side: THREE.DoubleSide, fragmentShader: `varying vec3 vP; uniform vec3 uDeep, uShal; ${LIGHT} ${DOME}
      void main() { vec3 v = cameraPosition - vP; float d = length(v); v /= d; vec2 u = vP.xz; float t = uTime; vec4 a = texture2D(uNoise, u * .013 + t * .006), b = texture2D(uNoise, u * .05 + vec2(-t * .011, t * .008)), c = texture2D(uNoise, u * .19 + vec2(t * .021, t * .013)); float k = 1. / (1. + d * .012); vec2 g = (a.rg - .5) * .16 + ((b.gr - .5) * .36 + (c.rg - .5) * .34) * k; vec3 n = normalize(vec3(g.x, 1., g.y));
        vec2 m = mapUv(vP); float h = m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1. ? texture2D(uHgt, m).b : -9., dep = clamp((vP.y - h) / 3.5, 0., 1.); if (h > vP.y + .3) dep = .5; vec3 o = mix(uShal, uDeep, sqrt(dep)); float sh = still(vP + vec3(0., .05, 0.), vec3(0., 1., 0.)); o *= uSkyC * .95 + uSunC * .55 * max(uSun.y, .2) * mix(.45, 1., sh); vec3 r = reflect(-v, n); r.y = abs(r.y) + .02; float f = .03 + .8 * pow(1. - clamp(dot(n, v), 0., 1.), 4.); vec3 s = dome(normalize(r), false); o = mix(o, s, f); o += uSunC * pow(max(dot(normalize(r), uSun), 0.), 220.) * 2.4 * sh; vec4 l = texture2D(uLamp, mapUv(vP + vec3(g.x * 14., 0., g.y * 14.) - v * 5.)); o += l.rgb * uLampK * .4 * f * 2.;
        float e = vP.y - h; if (e < .9 && e > -.3) { float w = sin(e * 9. + t * 1.1 + a.r * 9.) * .5 + .5, q = smoothstep(.75, .0, e) * smoothstep(.35, .62, w * .55 + c.r * .5 + (1. - smoothstep(0., .22, e)) * .4); o = mix(o, (uSkyC + uSunC * .6 * sh) * .9, q * .85); } gl_FragColor = vec4(air(o, vP), 1.); }` });
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), w); this.sea.frustumCulled = false; this.sea.renderOrder = 3; this.sea.visible = false; scene.add(this.sea); this.halo = null;
  }
  // Everything about the sky of a map. r = the renderer, n = how wide the picture of the clouds may be
  set(k, r, n = 4096) { const C = (u, c) => c && u.value.set(c); C(S.uTop, k.top); C(S.uMid, k.mid); C(S.uLow, k.low || k.mid); C(S.uLowA, k.lowA || k.low || k.mid); C(S.uRidge, k.ridge || k.fog); S.uCloudK.value = k.cloudK ?? 1; if (k.moon) { const v = new THREE.Vector3(...k.moon).normalize(); S.uMoon.value.set(v.x, v.y, v.z, k.moonR || 0.03); } else S.uMoon.value.w = 0; if (r) this.paint(r, k, n); C(S.uCloudC, k.cloudC); C(S.uCloudD, k.cloudD); C(S.uDeep, k.deep); C(S.uShal, k.shallow); C(S.uGlowC, k.glowC); S.uGlowK.value = k.glowK || 0; S.uStars.value = k.stars || 0; S.uDisc.value = k.disc ?? 1; this.sea.visible = k.sea !== undefined && k.sea !== null; S.uSeaY.value = k.sea || 0; }
  paint(r, k, n) {
    if (this.pic && this.pic.width !== n) { this.pic.dispose(); this.pic = null; } if (!this.pic) this.pic = new THREE.WebGLRenderTarget(n, n > 3000 ? 768 : 512, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
    const v = (a) => new THREE.Vector4(...a), m = new THREE.ShaderMaterial({ uniforms: { uSun: U.uSun, uHigh: { value: v(k.high || [0.5, 1, 0, 0]) }, uFlat: { value: v(k.flat || [0.5, 1, 0, 0]) }, uLand: { value: v(k.land || [0, 0.5, 0, 0]) }, uTown: { value: k.night ? 1 : 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PAINT, depthTest: false, depthWrite: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); r.setRenderTarget(this.pic); r.render(s, new THREE.Camera()); r.setRenderTarget(null); q.geometry.dispose(); m.dispose(); S.uSky.value = this.pic.texture;
  }
  // The clouds drift, very slowly
  tick(t) { S.uTurn.value = 0.03 * Math.sin(t * 0.0021); }
  // One soft light ball per lamp.
  halos(lamps, k) {
    if (this.halo) { this.halo.removeFromParent(); this.halo.geometry.dispose(); this.halo.material.dispose(); this.halo = null; } const L = lamps.filter((l) => l.halo !== 0); if (!L.length || !k) return; const g = new THREE.InstancedBufferGeometry(), P = [], C = [], c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const l of L) { P.push(l.x, l.y, l.z, (l.halo || 0.16 * l.r)); c.set(l.color); C.push(c.r * k, c.g * k, c.b * k); } g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.instanceCount = L.length;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'attribute vec4 iP; attribute vec3 iC; varying vec2 vQ; varying vec3 vC; uniform float uFogD; void main() { vQ = position.xy; vec4 c = viewMatrix * vec4(iP.xyz, 1.); float d = -c.z; vC = iC * exp(-pow(max(d, 0.) * uFogD, 1.35)) * smoothstep(.3, 2., d); c.xy += position.xy * iP.w * (1. + d * .006); c.z += .35; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main() { float d = length(vQ), a = max(0., 1. - d); gl_FragColor = vec4(vC * (a * a * .32 + pow(a, 9.) * .9), 1.); }' });
    this.halo = new THREE.Mesh(g, m); this.halo.frustumCulled = false; this.halo.renderOrder = 6; this.scene.add(this.halo);
  }
}
