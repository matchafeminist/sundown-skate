// Faces: the shape of the head, cheeks, jaw, nose, eyes and brows. The numbers live here, the shader pieces too.
// A head is bent in the shader, so hair, hats and glasses bend with it and always fit.
import * as THREE from 'three';

// ---- what you can pick. The first one is what everybody had before version 1.11 --------------------------------
// Heads: [forehead, cheekbones, jaw, chin (how much wider), how much longer, chin forward]
export const HEADS = {
  soft: { n: 'Soft', h: [0, 0, 0, 0, 0, 0] }, oval: { n: 'Oval', h: [-0.03, -0.035, -0.045, 0.02, 0.13, 0.02] }, round: { n: 'Round', h: [0.02, 0.09, 0.13, 0.16, -0.05, 0] },
  square: { n: 'Square', h: [0.02, 0.0, 0.2, 0.62, 0.05, 0.05] }, long: { n: 'Long', h: [-0.055, -0.07, 0.03, 0.26, 0.22, 0.03] }, heart: { n: 'Heart', h: [0.06, 0.035, -0.12, -0.24, 0.13, 0.03] },
  diamond: { n: 'Diamond', h: [-0.075, 0.075, -0.09, -0.16, 0.15, 0.03] }, pear: { n: 'Pear', h: [-0.075, -0.01, 0.2, 0.3, 0.05, 0] },
};
export const CHEEKS = ['Normal', 'Full', 'Slim', 'Hollow', 'Very hollow'], PUFF = [0, 1, -0.5, -0.95, -1.45];
export const NOSES = { button: { n: 'Button', s: [1, 1, 1] }, tiny: { n: 'Tiny', s: [0.72, 0.75, 0.75] }, big: { n: 'Big', s: [1.35, 1.35, 1.35] }, wide: { n: 'Wide', s: [1.62, 0.95, 0.95] }, long: { n: 'Long', s: [0.88, 1.75, 1.1], y: 0.008 }, pointy: { n: 'Pointy', s: [0.8, 0.85, 1.9], y: 0.002 } };
export const MARKS = ['None', 'Freckles', 'Beauty mark', 'Blush', 'Scar'];
// Eyes: a = half width, lid above, lid below, tilt. b = how round above and below (0.5 = round, 1 = pointed), where the highest point is, size of the iris
// fold = line above the lid, deep = shadow under the brow, brow = how much lower the brow sits, hood = skin that hangs over the lid
export const EYES = {
  dots: { n: 'Dots' }, almond: { n: 'Almond', a: [0.138, 0.092, 0.066, 0.07], b: [0.82, 0.8, 0.05, 0.079], fold: 0.026 }, round: { n: 'Round', a: [0.122, 0.118, 0.1, 0], b: [0.52, 0.52, 0, 0.082], fold: 0.024 },
  doe: { n: 'Doe', a: [0.142, 0.138, 0.098, 0.03], b: [0.56, 0.6, 0.02, 0.1], fold: 0.026 }, hunter: { n: 'Hunter', a: [0.152, 0.052, 0.055, 0.15], b: [0.62, 0.85, -0.1, 0.074], fold: 0, deep: 1, brow: 0.055, line: 1.25 },
  up: { n: 'Upturned', a: [0.142, 0.09, 0.062, 0.24], b: [0.8, 0.78, 0.18, 0.078], fold: 0.024 }, down: { n: 'Downturned', a: [0.14, 0.09, 0.07, -0.2], b: [0.72, 0.78, -0.14, 0.078], fold: 0.026 },
  hooded: { n: 'Hooded', a: [0.14, 0.064, 0.066, 0.03], b: [0.55, 0.76, 0.1, 0.077], fold: 0, hood: 1, deep: 0.35 }, mono: { n: 'Monolid', a: [0.146, 0.066, 0.054, 0.1], b: [0.68, 0.85, 0.12, 0.074], fold: 0, line: 0.85 },
  sleepy: { n: 'Sleepy', a: [0.136, 0.034, 0.084, -0.03], b: [0.5, 0.62, 0, 0.08], fold: 0.044, line: 1.2 },
};
export const PUPILS = { round: 'Round', small: 'Small', big: 'Big', cat: 'Cat', goat: 'Goat', heart: 'Heart', star: 'Star', none: 'None' }, PUP = { round: [0, 0.42], small: [0, 0.24], big: [0, 0.66], cat: [1, 0.8], goat: [2, 0.62], heart: [4, 0.8], star: [3, 0.74], none: [0, 0] };
export const LASHES = ['None', 'Short', 'Long', 'Wing'];
// Brows: how thick, how bent, tilt, thinner at the end; length, cut
export const BROWS = { normal: { n: 'Normal', b: [0.02, 1.4, 0, 0, 0.1, 0] }, thin: { n: 'Thin', b: [0.011, 1.9, 0, 0.5, 0.11, 0] }, bushy: { n: 'Bushy', b: [0.032, 1.2, 0, 0.3, 0.125, 0] }, flat: { n: 'Straight', b: [0.02, 0.1, 0.02, 0.35, 0.125, 0] }, arch: { n: 'Arched', b: [0.018, 4.6, 0.16, 0.6, 0.12, 0] }, sharp: { n: 'Sharp', b: [0.024, 1.6, 0.34, 0.65, 0.13, 0] }, soft: { n: 'Worried', b: [0.018, 1.2, -0.34, 0.3, 0.11, 0] }, slit: { n: 'Slit', b: [0.022, 1.4, 0.08, 0.35, 0.125, 1] }, none: { n: 'None', b: [0, 0, 0, 0, 0.1, 0] } };
// Eye colors: the first six are the ones people really have, from most to least common
export const IRIS = [['#17121c', 'Black'], ['#4a2614', 'Dark brown'], ['#85502a', 'Brown'], ['#3f86c4', 'Blue'], ['#8d7a34', 'Hazel'], ['#d08a1e', 'Amber'], ['#8796a4', 'Gray'], ['#4f9a55', 'Green'], ['#9fd6ee', 'Ice blue'], ['#1f3f9a', 'Deep blue'], ['#22a89a', 'Teal'], ['#8a5ad0', 'Violet'], ['#e06aa4', 'Pink'], ['#c9302c', 'Red'], ['#f0c832', 'Gold'], ['#e9e6ee', 'White']];

// A look keeps these words and numbers. The sliders go from -3 to 3
export const FACE0 = { head: 'soft', cheek: 0, jaw: 0, chin: 0, nose: 'button', mark: 0, eye: 'dots', eyeC: '#17121c', eye2C: '', ringC: '', pupil: 'round', eyeS: 0, eyeT: 0, eyeG: 0, lash: 0, brow: 'normal' };
const LISTS = { head: HEADS, nose: NOSES, eye: EYES, pupil: PUPILS, brow: BROWS }, COUNT = { cheek: CHEEKS.length, mark: MARKS.length, lash: LASHES.length }, SLIDE = ['jaw', 'chin', 'eyeS', 'eyeT', 'eyeG'], COLOR = /^#[0-9a-f]{6}$/i;
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// Only known words, whole numbers and real colors. Faces also come from friends
export function cleanFace(o) {
  const L = { ...FACE0 }; for (const k in LISTS) if (has(LISTS[k], o[k])) L[k] = o[k]; for (const k in COUNT) if (Number.isInteger(o[k]) && o[k] >= 0 && o[k] < COUNT[k]) L[k] = o[k];
  for (const k of SLIDE) if (Number.isFinite(o[k])) L[k] = Math.max(-3, Math.min(3, Math.round(o[k]))); for (const k of ['eyeC', 'eye2C', 'ringC']) if (COLOR.test(o[k])) L[k] = o[k]; return L;
}
const pick = (L) => L[Math.floor(Math.random() * L.length)], step = () => Math.max(-3, Math.min(3, Math.round((Math.random() + Math.random() + Math.random() - 1.5) * 2.6)));
// A new face by chance: mostly natural, now and then something wild
export function anyFace() {
  const c = () => (Math.random() < 0.82 ? pick(IRIS.slice(1, 8)) : pick(IRIS))[0], wild = Math.random() < 0.15; return { ...FACE0, head: pick(Object.keys(HEADS)), cheek: pick([0, 0, 1, 2, 3, 4]), jaw: step(), chin: step(), nose: pick(Object.keys(NOSES)), mark: Math.random() < 0.6 ? 0 : 1 + Math.floor(Math.random() * 4), eye: pick(Object.keys(EYES)), eyeC: c(), eye2C: Math.random() < 0.08 ? c() : '', ringC: Math.random() < 0.12 ? c() : '', pupil: wild ? pick(Object.keys(PUPILS)) : pick(['round', 'round', 'small', 'big']), eyeS: step(), eyeT: step(), eyeG: step(), lash: pick([0, 0, 1, 2, 3]), brow: pick(Object.keys(BROWS).filter((b) => b !== 'none')) };
}

// ---- for the shader ------------------------------------------------------------------------------------------
export const faceU = () => ({ uHdA: { value: new THREE.Vector4() }, uHdB: { value: new THREE.Vector4() }, uEyA: { value: new THREE.Vector4() }, uEyB: { value: new THREE.Vector4() }, uEyC: { value: new THREE.Vector4() }, uEyD: { value: new THREE.Vector4(0, 1, 0, 0) }, uEyE: { value: new THREE.Vector4() }, uEyR: { value: new THREE.Vector4() }, uEyL: { value: [new THREE.Color(), new THREE.Color()] }, uBrA: { value: new THREE.Vector4() }, uBrB: { value: new THREE.Vector4() } });
export function setFace(u, look) {
  const o = { ...FACE0, ...look }, h = (HEADS[o.head] || HEADS.soft).h, e = EYES[o.eye] || EYES.dots, a = e.a || [0, 0, 0, 0], b = e.b || [0, 0, 0, 0], p = PUP[o.pupil] || PUP.round, w = (BROWS[o.brow] || BROWS.normal).b, puff = PUFF[o.cheek] || 0, S = (k, ...v) => u[k].value.set(...v);
  const on = h.some((q) => q) || o.jaw || o.chin || puff ? 1 : 0; S('uHdA', h[0], h[1], h[2] + o.jaw * 0.045, h[3] + o.jaw * 0.075); S('uHdB', h[4] + o.chin * 0.045, puff, h[5] + o.chin * 0.014, on);
  S('uEyA', a[0], a[1], a[2], a[3] + o.eyeT * 0.065); S('uEyB', b[0], b[1], b[2], b[3]); S('uEyC', p[0], p[1], o.lash, e.fold || 0); S('uEyD', o.eyeG * 0.016, (e.a ? 1.17 : 1) * (1 + o.eyeS * 0.075), e.deep || 0, e.a ? 1 : 0); S('uEyE', e.hood || 0, e.line || 1, o.mark, 0);
  u.uEyL.value[0].set(o.eyeC || FACE0.eyeC); u.uEyL.value[1].set(o.eye2C || o.eyeC || FACE0.eyeC); INK.set(o.ringC || '#000000'); S('uEyR', INK.r, INK.g, INK.b, o.ringC ? 1 : 0); S('uBrA', w[0], w[1], w[2], w[3]); S('uBrB', w[4], w[5], e.brow || 0, 0);
}
const INK = new THREE.Color();
// Bends the head. p = a place on the head, 0.2 = how big the head is
export const SKULL = `
uniform vec4 uHdA, uHdB;
float hump(float x) { return exp(-x * x); }
vec3 skull(vec3 p) {
  vec3 q = p / .2; float r = length(q); if (r < .01) return p; vec3 n = q / r; float y = n.y, k = 1. - smoothstep(1.7, 3., r), f = smoothstep(-1., -.2, n.z), a = atan(abs(n.x), n.z);
  q.x *= 1. + k * (uHdA.x * hump((y - .45) / .42) + uHdA.y * hump((y + .1) / .3) + f * (uHdA.z * hump((y + .58) / .27) + uHdA.w * hump((y + .95) / .22)));
  float low = smoothstep(.15, -1., y); q.y -= k * uHdB.x * low; q.z += k * uHdB.z * hump((y + .78) / .24) * smoothstep(.1, .6, n.z);
  float s = uHdB.y; if (s > 0.) q += n * k * s * .06 * hump(length(vec2((a - .74) / .5, (y + .38) / .27))); else if (s < 0.) q += n * k * -s * (.028 * hump(length(vec2((a - .92) / .36, (y + .1) / .15))) - .078 * hump(length(vec2((a - 1.) / .44, (y + .45) / .2))));
  return q * .2;
}
void skullN(inout vec3 p, inout vec3 n) { vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), b = cross(n, t), o = skull(p); vec3 m = cross(skull(p + t * .002) - o, skull(p + b * .002) - o); if (dot(m, m) > 1e-14) n = normalize(m); p = o; }`;
// Draws eyes, brows, cheeks and marks. a = where on the face (left to right, up and down), m = the same with both halves on top of each other
export const EYESHADER = `
uniform vec4 uHdB, uEyA, uEyB, uEyC, uEyD, uEyE, uEyR, uBrA, uBrB; uniform vec3 uEyL[2];
float pic(int k, vec2 p);
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
vec3 eyeOn(vec3 c, vec2 a, vec2 m, float w) {
  float sd = a.x > 0. ? 1. : -1., Z = uEyD.y; vec3 col = sd > 0. ? uEyL[0] : uEyL[1], ink = uPal[13]; vec2 e = m - vec2(.37 + uEyD.x, -.035); vec2 look = vec2(uLook.x * .05 * sd, uLook.y * .05);
  if (uEyD.w < .5) {
    e = (e - look) / Z; w /= Z; float h = mix(.155, .014, uFace.x), d = length(e / vec2(.082, h)) - 1.; vec3 q = mix(col, ink, smoothstep(-.1, .03, e.y)); if (uEyR.w > .5) q = mix(q, uEyR.rgb, hump((length(e / vec2(.082, .155)) - .62) / .16));
    c = mix(c, q, band(d * min(.08, h), w * .8)); if (uFace.x < .5) c = mix(c, vec3(1.), band(length(vec2(e.x * sd + .028, e.y - .06)) - .027, w)); return c;
  }
  // the shadow of a deep eye, close to the nose and under the brow
  if (uEyD.z > 0.) c *= mix(vec3(1.), vec3(.6, .48, .46), uEyD.z * .62 * max(hump(length((e - vec2(-.075, .055)) / vec2(.13, .07))), .8 * hump(length((e - vec2(.03, .09)) / vec2(.19, .05)))));
  e /= Z; w /= Z; look /= Z; float ct = cos(uEyA.w), st = sin(uEyA.w); vec2 p = vec2(ct * e.x + st * e.y, ct * e.y - st * e.x); float W = uEyA.x, x = p.x / W, k = x - uEyB.z * (1. - x * x), t = max(1. - k * k, .0), ts = max(t, .03), sl = 2. * abs(k) / W;
  float open = 1. - uFace.x, uo = uEyA.y * pow(t, uEyB.x), lo0 = -uEyA.z * pow(t, uEyB.y), shut = lo0 * .55, up = mix(shut, uo, open), lo = mix(shut, lo0, open);
  float gu = sqrt(1. + pow(mix(.4, uEyA.y * uEyB.x * pow(ts, uEyB.x - 1.) * sl, open), 2.)), gl = sqrt(1. + pow(uEyA.z * uEyB.y * pow(ts, uEyB.y - 1.) * sl, 2.)), edge = abs(p.x) - W;
  // the fold above the lid, or skin that hangs over it
  if (uEyC.w > 0.) { float f = uEyA.y * 1.04 * pow(max(1. - k * k * .86, 0.), uEyB.x) + uEyC.w; c = mix(c, c * vec3(.5, .38, .36), .62 * band(abs(p.y - f) / gu - .0035, w) * smoothstep(1.02, .8, abs(x)) * step(0., p.y + .02)); }
  if (uEyE.x > .5) { float f = p.y - uo; c = mix(c, c * vec3(.62, .5, .48), .75 * smoothstep(.055, .0, f) * step(-.01, f) * smoothstep(1.25, .85, abs(x + .05))); c = mix(c, c * vec3(1.1, 1.05, 1.03), .6 * hump((f - .075) / .03) * smoothstep(1.2, .7, abs(x))); }
  // the white of the eye, darker under the lid
  float in_ = band(max(max((p.y - up) / gu, (lo - p.y) / gl), edge), w * .8); vec3 q = vec3(.84, .82, .81) * (1. - .42 * smoothstep(-.055, .0, p.y - up)); q = mix(q, vec3(.72, .36, .33), .5 * smoothstep(-.8, -1., x));
  float R = uEyB.w; vec2 i = e - look - vec2(-.006, (uEyA.y - uEyA.z) * .3); float r = length(i) / R, an = atan(i.y, i.x);
  vec3 ic = col * (.62 + .7 * smoothstep(.7, -.8, i.y / R)) + col * .25 * hump((r - .55) / .22); ic *= 1. + .16 * sin(an * 17. + sin(an * 5.) * 2.) * smoothstep(.2, .6, r) * clamp(1.5 - w * 90., 0., 1.); if (uEyR.w > .5) ic = mix(ic, uEyR.rgb * 1.1, smoothstep(.78, .6, r + .04 * sin(an * 11.)));
  ic *= mix(1., .3, smoothstep(.76, .97, r)); q = mix(q, ic, band((r - 1.) * R, w));
  int pk = int(uEyC.x + .5); float ps = uEyC.y; if (ps > 0.) { vec2 z = i / (R * ps); z.x *= sd; float d = pk == 0 ? length(z) - 1. : pk == 1 ? max(length(vec2(abs(z.x) + .92, z.y * .9)) - 1.2, -9.) : pk == 2 ? max(abs(z.x) - 1., abs(z.y) - .38) : pic(pk, z * 1.02); q = mix(q, ink * .6, band(d * R * ps, w)); }
  q *= 1. - .4 * smoothstep(-.05, .005, p.y - up); q = mix(q, vec3(1.), band(length(vec2(i.x * sd + .34 * R, i.y - .36 * R)) - (pk > 2 ? .17 : .25) * R, w)); q = mix(q, vec3(1.), .55 * band(length(vec2(i.x * sd - .36 * R, i.y + .4 * R)) - .11 * R, w)); c = mix(c, q, in_);
  // the lower rim, the dark line of the upper lid and the lashes
  c = mix(c, c * vec3(.45, .32, .3), .6 * band(max(abs(p.y - lo) / gl - .004, edge), w));
  float L = uEyC.z, th = (.0085 + .0045 * smoothstep(-.6, 1., x)) * uEyE.y * (L > .5 ? 1.3 : 1.) + (L > 2.5 ? .009 * smoothstep(-.2, .7, x) : 0.); if (L > 2.5) th *= 1. - .8 * smoothstep(.68, 1., x); float d = max((p.y > up ? (p.y - up) / gu : up - p.y) - th * (1. - .45 * smoothstep(.75, 1., abs(x)) * step(L, 2.5)), edge - .003);
  if (L > 2.5) { float ks = .72 - uEyB.z * .4816; vec2 o = vec2(.72 * W, mix(-uEyA.z * .55 * pow(max(1. - ks * ks, 0.), uEyB.y), uEyA.y * pow(max(1. - ks * ks, 0.), uEyB.x), open)), v = vec2(1.46 * W, mix(.0, .058, open)) - o; float g = clamp(dot(p - o, v) / dot(v, v), 0., 1.); d = min(d, seg(p, o, o + v) - .0175 * (1. - g) - .0008); }
  else if (L > .5) for (int j = 0; j < 4; j++) { float s = .28 + float(j) * .235, ks = s - uEyB.z * (1. - s * s), yy = mix(-uEyA.z * .55 * pow(max(1. - ks * ks, 0.), uEyB.y), uEyA.y * pow(max(1. - ks * ks, 0.), uEyB.x), open), l = (L > 1.5 ? .066 : .036) * (.75 + .25 * s); vec2 o = vec2(s * W, yy), v = normalize(vec2(.25 + s * .95, mix(-.5, 1., open))) * l; float g = clamp(dot(p - o, v) / (l * l), 0., 1.); d = min(d, seg(p, o, o + v) - .0072 * (1. - g * .85)); }
  return mix(c, ink, band(d, w * .8));
}
vec3 cheeksOn(vec3 c, vec2 a, vec2 m, float w) {
  float s = uHdB.y, b = .55 * (s < 0. ? max(1. + s * .75, .0) : 1. + s * .25); int k = int(uEyE.z + .5); if (k == 3) b = .95; c = mix(c, c * vec3(1.12, .7, .62), min(b, 1.) * (1. - smoothstep(.02, k == 3 ? .22 : .17, length((m - vec2(.66, -.27)) * vec2(1., 1.35)))));
  // hollow cheeks: a soft shadow from the ear to the corner of the mouth, light on the bone above it
  if (s < 0.) { vec2 d = vec2(.88, .42) / length(vec2(.88, .42)), q = m - vec2(.78, -.4); float u = dot(q, d), v = dot(q, vec2(-d.y, d.x)), l = hump(u / .4); c *= mix(vec3(1.), vec3(.7, .56, .54), min(-s * .74, 1.) * l * smoothstep(.1, .0, v) * smoothstep(-.3, -.02, v)); c *= 1. + .1 * min(-s, 1.) * l * hump((v - .15) / .07); }
  if (k == 1) { vec2 q = vec2(a.x, a.y + .17) / .052; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q); float h = fract(sin(dot(id, vec2(27.1, 61.7))) * 951.3), g = fract(h * 41.7); vec2 o = vec2(fract(h * 7.1), fract(h * 31.3)) * .5 - .25; c = mix(c, c * vec3(.62, .42, .32), .75 * step(.3, h) * band((length(fract(q) - .5 - o) - .1 - .1 * g) * .052, w * .7) * smoothstep(1., .75, length(vec2(m.x - .36, a.y + .2) / vec2(.46, .15)))); }
  if (k == 2) c = mix(c, vec3(.05, .025, .02), band(length(a - vec2(.33, -.3)) - .0155, w));
  if (k == 4) { vec2 q = a - vec2(.6, -.27); q = vec2(q.x * .94 + q.y * .34, q.y * .94 - q.x * .34); float d = max(abs(q.x + .012 * sin(q.y * 30.)) - .0085 * smoothstep(.135, .06, abs(q.y)), abs(q.y) - .13); d = min(d, max(abs(q.y - .045) - .0055, abs(q.x) - .032)); d = min(d, max(abs(q.y + .035) - .0055, abs(q.x) - .032)); c = mix(c, c * vec3(.86, .5, .47) + vec3(.03, .0, .0), .9 * band(d, w)); }
  return c;
}
vec3 browOn(vec3 c, vec2 a, vec2 m, float w) {
  if (uBrA.x <= 0.) return c; vec2 r = m - vec2(.38 + uEyD.x, .2 + uFace.y * .03 - uBrB.z); r.y -= r.x * (uFace.w * .55 + uBrA.z); r.y += r.x * r.x * uBrA.y; float s = clamp(r.x / uBrB.x * .5 + .5, 0., 1.), d = max(abs(r.x) - uBrB.x, abs(r.y) - uBrA.x * (1. - uBrA.w * s * s)); if (uBrB.y > .5 && a.x > 0.) d = max(d, .011 - abs(r.x - .055 + r.y * .5)); return mix(c, uPal[1] * .55, band(d, w * .9));
}`;
