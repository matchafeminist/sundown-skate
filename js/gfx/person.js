// The little skaters: one smooth body per person, with clothes, hair and a face that is drawn by the shader.
// The hair is in hair.js, the hats in hats.js, the clothes in clothes.js and the pictures on them in prints.js.
import * as THREE from 'three';
import { U, LIGHT } from './shared.js';
import { ball, cyl } from './geo.js';
import { Parts, HEAD, CHEST, C, F, headBend } from './parts.js';
import { HAIR, HAIR_N } from './hair.js';
import { HATS, HATS_N, FACES, fitFor } from './hats.js';
import { TOPS, PANTS, SHOES, EXTRAS, sewTop, sewPants, sewShoes, hidesShoe, matOf, pmatOf } from './clothes.js';
import { paintPrints, S as PS } from './prints.js';
import { camoTex } from './gator.js';
import { SKULL, EYESHADER, NOSES, faceU, setFace } from './face.js';
import { hang, inVersion, VER } from './versions.js';
import { JOINTS } from '../skate/pose.js';

const names = (L) => Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.n]));
// Everything you can wear, and what it is called
export const WEAR_N = { hair: HAIR_N, hat: HATS_N, face: names(FACES), top: names(TOPS), pants: names(PANTS), shoes: names(SHOES), extra: names(EXTRAS) };
export const WEAR = Object.fromEntries(Object.entries(WEAR_N).map(([k, v]) => [k, Object.keys(v)]));
export const ITEMS = hang({ hat: HATS, face: FACES, top: TOPS, pants: PANTS, shoes: SHOES, extra: EXTRAS });
// The things in a look, each in the version you picked
const SPARE = { top: 'tee', pants: 'baggy', shoes: 'low', hat: 'none' };
const worn = (o, k) => inVersion(ITEMS[k][o[k]] || ITEMS[k][SPARE[k]], o[VER[k]]);
export { TOPS, PANTS, SHOES };

function tailor(o) {
  const b = new Parts(), T = worn(o, 'top'), P = worn(o, 'pants'), S = worn(o, 'shoes'), H = worn(o, 'hat'), up = T.hood === 2, hat = up && o.hat !== 'phones' && (T.face || !['cap', 'snap', 'trucker', 'camp', 'valcap', 'otterhat', 'dealfive', 'hogcap'].includes(o.hat)) ? HATS.none : H;
  // head
  b.put(ball(0.2, 48, 36), HEAD, C.skin, { flag: F.face, bend: headBend }); if (hat.fit !== 'hood') for (const s of [-1, 1]) b.put(ball(0.038, 12, 10), HEAD, C.skin, { at: [s * 0.192, -0.02, -0.004], s: [0.55, 1.05, 0.85], flag: F.nose });
  const nose = NOSES[o.nose] || NOSES.button, ns = nose.s; b.put(ball(0.02, 16, 12), HEAD, C.skin, { at: [0, -0.043 + (nose.y || 0), 0.194], s: [1.15 * ns[0], 0.85 * ns[1], 0.9 * ns[2]], flag: F.nose }); b.put(cyl(0.05, 0.057, 0.15, 18, true), CHEST, C.skin, { at: [0, 0.03, 0.004], r: [-0.05, 0, 0] });
  // hair, pressed flat where the hat sits
  b.fit = fitFor(up ? 'hood' : hat.fit); (HAIR[o.hair] || HAIR.short)(b, !!(b.fit && !['band', 'phones'].includes(hat.fit))); b.fit = null;
  if (hat.f && !(up && hat !== HATS.phones)) hat.f(b); const L = FACES[o.face]; if (L && L.f) L.f(b);
  sewTop(b, T, o); sewPants(b, P, T, S); sewShoes(b, S, P, hidesShoe(P)); const E = EXTRAS[o.extra]; if (E && E.f) E.f(b, T);
  return b.build();
}

// ---- drawing --------------------------------------------------------------------------------------------
const SKIN = `
attribute vec4 aK; uniform vec4 uJ[${JOINTS}]; uniform float uWide, uHip; ${SKULL}
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 far(vec3 P, vec3 A, vec3 B, float r0, float r1) { vec3 d = B - A; float s = clamp(dot(P - A, d) / max(dot(d, d), 1e-6), 0., 1.), r = mix(r0, r1, smoothstep(0., .4, s)); vec3 o = P - A - d * s; float l = length(o); return l < r && l > 1e-5 ? P + o * (r / l - 1.) : P; }
void body(out vec3 P, out vec3 N) {
  int b = int(aK.x + .5); vec3 X = position, Y = normal; if (uHdB.w > .5 && (b == 1 || b == 13)) skullN(X, Y);
  // hair and capes: stiff at the top, swinging at the bottom
  if (b >= 13) { int k = b == 13 ? 2 : 14; vec4 a = uJ[k], q = uJ[k + 1], sw = uJ[13]; float w = b == 13 ? smoothstep(.05, -.22, position.y) : 1.3 * smoothstep(-.05, -.5, position.y); vec4 m = normalize(vec4(sw.xyz * w, 1.)); P = a.xyz + turn(q, turn(m, X)); N = turn(q, turn(m, Y)); if (b == 14 && position.y < -.03) { P = far(P, uJ[36].xyz, uJ[37].xyz, .138, .138); P = far(P, uJ[37].xyz, uJ[38].xyz, .138, .138); } return; }
  if (b < 8) { vec4 a = uJ[b * 2], q = uJ[b * 2 + 1]; P = a.xyz + turn(q, X); N = turn(q, Y); return; }
  int i = 16 + (b - 8) * 5; vec3 A = uJ[i].xyz, B = uJ[i + 1].xyz, C = uJ[i + 2].xyz; float t = position.z, u = t * 2., e = .42; vec3 c, g;
  if (u < 1. - e) { c = mix(A, B, u); g = B - A; } else if (u > 1. + e) { c = mix(B, C, u - 1.); g = C - B; } else { float w = (u - 1. + e) / (2. * e); vec3 p = mix(A, B, 1. - e), q = mix(B, C, e); c = mix(mix(p, B, w), mix(B, q, w), w); g = mix(normalize(B - p), normalize(q - B), w); }
  g = normalize(g); vec3 s = mix(uJ[i + 3].xyz, uJ[i + 4].xyz, clamp(t, 0., 1.)); s = normalize(s - g * dot(s, g)); vec3 o = cross(g, s); float w = b == 12 ? uWide : mix(1., uWide, .7); P = c + (s * position.x + o * position.y) * w; N = normalize(s * normal.x + o * normal.y + g * normal.z);
  // the shirt lies on top of the hips and the legs, so the pants never come through
  if (b == 12 && t < .5) { float lay = .004 + max(0., length(position.xy) - .13) * .45, hw = min(1.08, uHip); vec4 hq = uJ[1]; vec3 hs = vec3(.146 * hw, .106, .116) + lay, l = turn(vec4(-hq.xyz, hq.w), P - uJ[0].xyz) + vec3(0., .012, 0.); float d = length(l / hs); if (d < 1. && d > 1e-4) { l /= d; P = uJ[0].xyz + turn(hq, l - vec3(0., .012, 0.)); }
    for (int i = 0; i < 2; i++) { vec3 a = uJ[26 + i * 5].xyz, k = uJ[27 + i * 5].xyz; P = far(P, a, k, .078 + lay, .099 * uHip + lay); } }
}`;
const VERT = `${SKIN} varying vec3 vP, vN, vL; flat varying vec4 vK; void main() { body(vP, vN); vL = position; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const FRAG = `
varying vec3 vP, vN, vL; flat varying vec4 vK; ${LIGHT}
uniform vec3 uPal[19]; uniform vec4 uFace, uTop, uMat, uLeg, uArtS, uArtP, uHalf, uSpl; uniform float uPls, uSho, uWord; uniform sampler2D uArt, uCamo; uniform vec2 uLook; uniform float uFlash, uGhost;
float band(float d, float w) { return 1. - smoothstep(-w, w, d); }
float hump(float x) { return exp(-x * x); }
${EYESHADER}
vec3 faceOn(vec3 c, vec3 q) {
  if (q.z < 0.) return c; vec2 a = vec2(atan(q.x, q.z), asin(clamp(q.y / .98, -1., 1.))); float w = fwidth(a.y) + .004; vec2 m = vec2(abs(a.x), a.y);
  c = cheeksOn(c, a, m, w); c = eyeOn(c, a, m, w); c = browOn(c, a, m, w);
  float o = uFace.z, x = a.x / .165, y = a.y + .365 + uFace.y * .085 * (1. - x * x) - .03 * uFace.y; if (o > .03) { float z = length(vec2(a.x / .095, (a.y + .385) / (.03 + .1 * o))) - 1.; c = mix(c, vec3(.16, .02, .03), band(z * .06, w)); c = mix(c, vec3(.75, .2, .2), band(z * .06, w) * step(a.y, -.4 - .03 * o)); } else c = mix(c, vec3(.2, .05, .05), band(max(abs(y) - .0135, abs(a.x) - .165), w * .8));
  return c;
}
// Little pictures for shirts. p goes from -1 to 1.
float pic(int k, vec2 p) {
  float r = length(p), a = atan(p.y, p.x); if (k == 1) { float s = r - (.92 + .0 * a); float rays = abs(fract(a * 12. / 6.2832) - .5) * 2.; return min(r - .5, max(r - .98, max(.62 - r, (.5 - rays) * .3))); }
  if (k == 2) { float eyes = min(length((p - vec2(-.32, .28)) * vec2(1.6, 1.)) - .19, length((p - vec2(.32, .28)) * vec2(1.6, 1.)) - .19), m = max(abs(length(p - vec2(0., .1)) - .58) - .08, p.y + .02); return max(r - .95, -min(eyes, m)); }
  if (k == 3) { float n = 6.2832 / 5., q = mod(a + 1.5708 * 3. + n * .5, n) - n * .5; vec2 z = r * vec2(cos(q), abs(sin(q))); return dot(z - vec2(.95, 0.), normalize(vec2(.55, .72))) ; }
  if (k == 4) { vec2 z = vec2(abs(p.x), p.y + .1) * 1.05; return (z.y + z.x > 1. ? length(z - vec2(.25, .75)) - .3536 : sqrt(min(dot(z - vec2(0., 1.), z - vec2(0., 1.)), dot(z - .5 * max(z.x + z.y, 0.), z - .5 * max(z.x + z.y, 0.)))) * sign(z.x - z.y)); }
  if (k == 5) { vec2 z = p; z.x += z.y * -.45; float u = max(abs(z.x + .16) - .26, abs(z.y - .42) - .55), l = max(abs(z.x - .16) - .26, abs(z.y + .42) - .55); return min(max(u, -(z.x + z.y * .2 + .5)), max(l, z.x - .5 - z.y * .45)); }
  if (k == 6) { float y = p.y + .28 * sin(p.x * 5.) ; return max(min(min(abs(y) - .11, abs(y - .45) - .11), abs(y + .45) - .11), r - 1.); }
  if (k == 7) { float m = max(p.y - (.7 - abs(p.x + .25) * 1.35), -p.y - .6), n = max(p.y - (.35 - abs(p.x - .42) * 1.3), -p.y - .6); return min(min(m, n), length(p - vec2(.55, .65)) - .2); }
  if (k == 8) { float cap = max(length((p - vec2(0., .05)) * vec2(1., 1.25)) - .85, -p.y - .0), st = max(abs(p.x) - .25, max(-p.y - .8, p.y - .05)); return min(max(cap, -min(length(p - vec2(-.35, .35)) - .14, min(length(p - vec2(.3, .25)) - .12, length(p - vec2(.02, .55)) - .1))), st); }
  if (k == 9) { float b2 = max(abs(p.x) - .72, abs(p.y + .05) - .5), h2 = length(vec2(abs(p.x) - .5, p.y - .52)) - .24; return max(min(b2, h2), -min(length(vec2(abs(p.x) - .3, p.y)) - .14, max(abs(p.x) - .2, abs(p.y + .32) - .045))); }
  float e = max(length(p * vec2(1., 1.) - vec2(0., .55)) - 1.12, length(p + vec2(0., .55)) - 1.12); return max(e, -(max(r - .4, -(r - .2)))); }
// Where on the cloth we are for spots and dirt. On the body the joints are at the sides, where real seams are
float WX;
// The gator camo: flowing shapes and gators, painted in gator.js. One picture goes around the body exactly once, so there is no seam
vec3 ottery(vec3 c, vec3 d, vec2 p, float w) {
  vec3 f = fwidth(vL); float px = max(max(f.x, f.y), min(f.z * .47, .02)); vec3 m = textureLod(uCamo, p / .47, log2(max(px * 760., 1.))).rgb; float k = clamp(px * 70., .05, .5);
  c = mix(c, mix(c, d, .42) * 1.04, smoothstep(.5 - k, .5 + k, m.r)); c = mix(c, d, smoothstep(.5 - k, .5 + k, m.g)); return mix(c, d * .34, smoothstep(.5 - k, .5 + k, m.b));
}
// Camo in shades of one color, so a picture on top keeps its own
vec3 camo(vec3 c, vec2 p) { float n = texture2D(uNoise, p * .75).r, m = texture2D(uNoise, p * .62 + .4).g, l = texture2D(uNoise, p.yx * .8).r; vec3 a = c; c = mix(c, a * .5, smoothstep(.5, .53, n)); c = mix(c, a * .22, smoothstep(.6, .63, m)); return mix(c, a + (1. - a) * .22, smoothstep(.62, .65, l)); }
// The pots of paint: a different color for every drop
vec3 pot(float g) { return g < .2 ? vec3(.05, .16, .5) : g < .36 ? vec3(.68, .07, .05) : g < .52 ? vec3(.85, .55, .06) : g < .68 ? vec3(.02, .02, .03) : g < .82 ? vec3(.07, .32, .16) : vec3(.88, .86, .82); }
// Paint and dirt on shoes. 1 = drops in many colors, 2 = drops in one color, 3 = a big brush, 4 = scribbles, 6 = dirty
vec3 paint(vec3 c, vec3 p, int k, vec3 ink) {
  if (k < 3) for (int i = 0; i < 3; i++) { float s = i == 0 ? .03 : i == 1 ? .019 : .011; vec3 q = p / s + float(i) * 3.7, id = floor(q); float h = fract(sin(dot(id, vec3(27.1, 61.7, 12.4))) * 951.3), r = .12 + .3 * fract(h * 41.7); vec3 o = (vec3(fract(h * 7.1), fract(h * 31.3), fract(h * 53.9)) - .5) * .35; c = mix(c, k == 2 ? ink : pot(fract(h * 17.3)), step(.6, h) * band((length(fract(q) - .5 - o) - r) * s, .0008)); }
  else if (k == 3) { float a = texture2D(uNoise, vec2(p.z * 1.6 + p.x * .7, p.y * 5.)).r, b = texture2D(uNoise, vec2(p.z * .9, p.x * 1.4 + p.y * 1.2) + .3).r; c = mix(c, ink * (.86 + .2 * texture2D(uNoise, vec2(p.z * 2., p.y * 14.)).b), smoothstep(.43, .47, a * .6 + b * .42 + clamp(p.y + .02, 0., .05) * .5) * .97); }
  else if (k == 4) { // made-up letters in rows, written with a thin pen
    vec2 q = vec2((p.z + abs(p.x) * .5 + p.y * .12) / .0105, (p.y + .08 + .002 * sin(p.z * 60.)) / .0165), id = floor(q), e = (fract(q) - .5) * vec2(.0105, .0165); float h = fract(sin(dot(id, vec2(27.1, 61.7))) * 951.3), g = fract(h * 13.7), d = g < .3 ? abs(length(e * vec2(1., .9)) - .0033) : g < .5 ? abs(e.x + e.y * .3) : g < .7 ? abs(e.x - e.y * .5) : g < .85 ? min(abs(e.x + .002), abs(e.y - .001)) : abs(e.y - .004 * sin(e.x * 900.));
    c = mix(c, vec3(.03, .03, .06), band(d - .0007, .0008) * step(.2, h) * step(max(abs(e.x) - .0042, abs(e.y) - .0055), 0.)); }
  else { float n = texture2D(uNoise, p.zy * 3. + p.x).r; c = mix(c, c * vec3(.5, .4, .28), clamp(smoothstep(.02, -.06, p.y) * .5 + smoothstep(.42, .7, n) * .7, 0., .8)); }
  return c;
}
vec3 cloth(int k, vec3 c, vec3 d, float x, float t, bool sleeve) {
  float L = sleeve ? .4 : .47, y = t * L, w = fwidth(y) + .0015;
  if (k == 1) c = mix(c, d, band(abs(fract(y / .072) - .5) * .072 - .018, w)); else if (k == 2) { float a = band(abs(fract(y / .085) - .5) * .085 - .021, w), b = band(abs(fract(x / .085) - .5) * .085 - .021, fwidth(x) + .0015); c = mix(c, d, .5 * a + .5 * b); c = mix(c, vec3(.9), .45 * band(abs(fract(y / .085 + .25) - .5) * .085 - .003, w)); }
  else if (k == 3) c = mix(c, d, sleeve ? 0. : band(.56 - t, .008)); else if (k == 4) { vec4 n = texture2D(uNoise, vec2(x, y) * .5); float a = atan(y - .24, x) + length(vec2(x, y - .24)) * 26. + n.r * 3.; c = mix(mix(c, d, .5 + .5 * sin(a * 2.)), vec3(.95, .9, .85), .5 * smoothstep(.4, 1., sin(a * 2. + 1.7))); }
  else if (k == 5) { vec2 q = floor(vec2(x, y) / .05); c = mix(c, d, mod(q.x + q.y, 2.)); } else if (k == 6) { vec2 q = vec2(x, y) / .062; q.x += .5 * mod(floor(q.y), 2.); c = mix(c, d, band((length(fract(q) - .5) - .24) * .062, w)); }
  else if (k == 7) c = mix(d, c, smoothstep(.1, .8, t)); else if (k == 8) { float n = texture2D(uNoise, vec2(x, y) * .75).r, m = texture2D(uNoise, vec2(x, y) * .62 + .4).g; c = mix(c, d, smoothstep(.5, .53, n)); c = mix(c, c * .42, smoothstep(.6, .63, m)); } else if (k == 9) c = mix(c, d, sleeve ? 1. : 0.); else if (k == 10) c = mix(c, d, band(abs(t - .5) - .11, .006) * (sleeve ? 0. : 1.));
  else if (k == 11) { vec2 q = vec2(x, y) / .13; q.x += .5 * mod(floor(q.y), 2.); vec2 e = fract(q) - .5; float r = length(e * vec2(1., 1.05)), h = floor(q.y); c = mix(c, vec3(.95, .82, .5), band((r - .3) * .13, w) * step(-.02, e.y)); c = mix(c, d, band((r - .3) * .13, w) * step(e.y, -.02) * step(.4, fract(e.y * 9.))); vec2 l = fract(q + .5) - .5; float a = atan(l.y, l.x), n = length(l) - .1 - .16 * pow(abs(cos(a * 3.5)), 1.5); c = mix(c, d, band(n * .13, w)); }
  else if (k == 12) c = mix(c, d, band(abs(fract(y / .15 + .1) - .5) * .15 - .0375, w));
  else if (k == 13) c = ottery(c, d, vec2(WX, y) * (sleeve ? 1.2467 : 1.), w);
  else if (k == 15) c = camo(c, vec2(WX, y));
  else if (k == 16) { float h = sleeve ? abs(t - .35) - .075 : abs(t - .56) - .1; c = mix(c, vec3(.9, .87, .8), band(h - .026, .006)); c = mix(c, d, band(h, .006)); }
  else if (k == 14) { float s = band(abs(fract(x / .058 + .5) - .5) * .058 - .0026, fwidth(x) + .0008); c = mix(c, d, sleeve ? 0. : s * .85); }
  return c;
}
// What the cloth is made of: 1 knit, 2 cord, 3 fuzzy, 4 satin, 5 nylon, 6 denim, 7 leather, 8 argyle
vec3 weave(vec3 c, int m, float x, float y, float old, inout float sh, inout float fz) {
  vec4 n = texture2D(uNoise, vec2(WX, y) * 1.1); float px = fwidth(y) + fwidth(x), near = clamp(1.6 - px * 260., 0., 1.);
  if (m == 1 || m == 8) { float r = x * 95., z = y * 80. + abs(fract(r) - .5) * 1.4; c *= 1. - near * (.2 * smoothstep(.55, 1., abs(fract(r) - .5) * 2.) + .13 * smoothstep(.6, 1., fract(z))); }
  if (m == 2) c *= .8 + .26 * mix(.7, sqrt(abs(sin(x * 330.))), clamp(1.5 - px * 180., 0., 1.)); if (m == 3) { float g = texture2D(uNoise, vec2(x * 5., y * 2.3)).b; c *= .84 + .3 * g; fz = 1.; }
  if (m == 4) sh = max(sh, .34); if (m == 5) { sh = max(sh, .28); c *= .95 + .1 * n.g; } if (m == 7) { sh = max(sh, .55); c *= .85 + .3 * n.r; }
  if (m == 6) { float s = texture2D(uNoise, vec2(x * 7. + y * 5., y * 7. - x * 5.)).b; c *= .9 + .2 * s * near; }
  if (old > 0.) c = mix(c, c * .62 + vec3(.33, .32, .3), min(old, 1.) * smoothstep(.42, .78, n.r * .7 + n.a * .4) * (old > 1.5 ? .5 : .85)); return c;
}
void main() {
  int pal = int(vK.y + .5), f = int(vK.z + .5); vec3 c = uPal[pal], n = normalize(vN), v = normalize(cameraPosition - vP); float sh = vK.w / 255., skin = pal == 0 ? 1. : 0., fz = 0.; vec3 dl = fwidth(vL); WX = vL.x;
  if (f == 1) c = faceOn(c, vL / .2); else if (f == 5) c *= vec3(1.03, .84, .8);
  else if (f == 3) { vec4 q = texture2D(uNoise, vec2(atan(vL.x, vL.z) * .7, vL.y * .6)); c *= .82 + .4 * q.g; sh = .22; }
  else if (f == 12) { float g = texture2D(uNoise, vL.xy * 5. + vL.z * 3.7).b, r = texture2D(uNoise, vL.zy * 7. + vL.x * 2.3).b; c *= .72 + .3 * g + .26 * r; fz = 1.; if (uSho > .5 && pal == 6 && vL.y > -.03) { vec2 q = vec2(vL.x / .05, (.066 - vL.z) / .05); if (max(abs(q.x), abs(q.y)) < 1.) { vec4 t = textureLod(uArt, vec2(.75 + q.x * .25, .75 - q.y * .25), log2(max(128. * max(dl.x, dl.z) / .05, 1.))); c = mix(c, t.rgb * t.rgb, t.a * .92); } } }
  else if (f == 13) { float r = length(vL.xz); c *= .86 + .2 * abs(sin(r * 420. + vL.y * 300.)) * clamp(1.4 - fwidth(r) * 200., 0., 1.); }
  else if (f == 14) { vec2 q = vec2(atan(vL.x, vL.z) * 26., vL.y * 130.); q.x += .5 * mod(floor(q.y), 2.); c *= 1. - .55 * step(length(fract(q) - .5), .26) * clamp(1.4 - fwidth(vL.y) * 150., 0., 1.); }
  else if (f == 11) { if (uArtS.z > 0. && vL.z > .05) { vec2 q = vec2(vL.x, vL.y - uArtS.w) / uArtS.z; if (max(abs(q.x), abs(q.y)) < 1.) { vec4 t = textureLod(uArt, vec2(.25 + q.x * .25, .75 - q.y * .25), log2(max(128. * max(dl.x, dl.y) / uArtS.z, 1.))); c = mix(c, t.rgb * t.rgb, t.a); } } }
  else if (f == 16) { vec2 q = vec2(vL.x + vL.y * .7, vL.y + vL.z * .47) / .075; vec2 e = floor(fract(q * .5) * 2.); c = mix(c, vec3(.93, .87, .74), e.x * .55); c = mix(c, mix(vec3(.12, .17, .34), vec3(.62, .13, .16), e.x), e.y * .55); float g = texture2D(uNoise, vL.xy * 5. + vL.z * 3.7).b; c *= .8 + .4 * g; fz = 1.; }
  else if (f == 15) { if (pal == 2 && uTop.x > 12.5) { vec2 q = vK.x < 1.5 && vK.x > 0.5 ? (vL.y > .68 * length(vL) ? vL.xz * 1.1 + vec2(.03, .4) : vec2(atan(vL.x, vL.z) * .2244, vL.y * 1.1)) : vec2(vL.x, vL.y + vL.z * .47); bool other = uHalf.w > .5 && vL.x > 0.; if (other) c = uHalf.rgb; if (uTop.x < 13.5) c = ottery(c, other ? c * .35 : uPal[3], q, .004); else if (uTop.x > 14.5) c = camo(c, q); } c = weave(c, int(uMat.x + .5), vL.x, vL.y + vL.z * .47, uMat.y > 1.5 ? 0. : uMat.y, sh, fz); }
  else if (f == 18) { vec2 q = (vK.x > 11.5 ? vec2(vL.x, vL.z * .47) : vec2(vL.x + vL.z * .5, vL.y)) / .017; q.x += .5 * mod(floor(q.y), 2.); c = mix(c, vec3(.9, .87, .8), band((length(fract(q) - .5) - .2) * .017, .001) * clamp(1.5 - fwidth(q.y) * 1.6, 0., 1.)); sh = .3; }
  else if (f == 17) c *= .5 + .16 * smoothstep(-.05, .16, vL.z);
  else if (f == 4) { float a = b2a(); c *= .84 + .2 * a; }
  else if (f == 2 || f == 7) { float a = atan(vL.x, -vL.y), x = a * (f == 7 ? .06 : .13); WX = f == 7 ? x : .155 * asin(clamp(vL.x / (length(vL.xy) + 1e-4), -1., 1.)) + (vL.y > 0. ? .47 : 0.); int m = int(uMat.x + .5); bool other = uHalf.w > .5 && (f == 7 ? vK.x < 8.5 : vL.x > 0.); if (other) c = uHalf.rgb; c = cloth(int(uTop.x + .5), c, other ? c * .35 : uPal[3], x, vL.z, f == 7); if (m == 8 && f == 2) { vec2 q = vec2(x / .075, vL.z * .47 / .1), e = abs(fract(q) - .5), l = fract(q + .5) - .5; c = mix(c, uPal[3], step(e.x + e.y, .5) * step(.5, fract(floor(q.x) * .5 + .25)) ); c = mix(c, vec3(.95, .92, .86), band(min(abs(abs(l.x) - abs(l.y)), 1.) * .05 - .0012, .0012)); }
    c = weave(c, m, x, vL.z * (f == 7 ? .4 : .47), uMat.y, sh, fz);
    // white paint, put on with a big brush. It cracks where the cloth moves
    if (uMat.y > 2.5) { float y = vL.z * .47, b1 = texture2D(uNoise, vec2(WX * 3.2, y * .5) + .2).r, b2 = texture2D(uNoise, vec2(WX, y) * 1.6).r, k = smoothstep(.37, .41, b1 * .7 + b2 * .33) * smoothstep(-.04, .1, vL.z); c = mix(c, vec3(.88, .86, .82) * (.9 + .16 * texture2D(uNoise, vec2(x * 9., y * .8)).b), k * .96); } else
    // sprayed and worn: pale along the seams, thin threads at the edges
    if (uMat.y > 1.5) { float g = texture2D(uNoise, vec2(x, vL.z * .45) * 2.4).b, s = abs(abs(a) - 1.5708) * (f == 7 ? .06 : .13), end = f == 7 ? (.99 - vL.z) * .4 : (vL.z + .045) * .47, k = .55 * exp(-s / .02) + .5 * exp(-end / .028) + (f == 2 ? .45 * smoothstep(.86, .98, vL.z) : .4 * exp(-abs(vL.z) / .12)); c = mix(c, c * .5 + vec3(.34, .33, .32), clamp(k * (.55 + .8 * g), 0., .8)); float th = step(.45, fract(x * 210. + g * 3.)); c = mix(c, c * .45 + vec3(.42), th * smoothstep(.007, .002, end) * .8); c *= 1. - .22 * band(abs(end - .013) - .0008, .0008); }
    // the picture on the front and on the back
    if (f == 2) { bool bk = vL.y > 0.; float r = bk ? uArtS.y : uArtS.x; if (r > 0.) { vec2 q = vec2((bk ? -1. : 1.) * (.15 * asin(clamp(vL.x / .155, -1., 1.))) - (bk ? 0. : uArtP.x), (vL.z - .6) * .47 - (bk ? uArtP.z : uArtP.y)) / r; if (max(abs(q.x), abs(q.y)) < 1.) { vec4 t = textureLod(uArt, vec2((bk ? .75 : .25) + q.x * .25, .25 - q.y * .25), log2(max(128. * max(dl.x, dl.z * .47) / r, 1.))); c = mix(c, t.rgb * t.rgb, t.a * (1. - min(uMat.y, 1.) * .35 * texture2D(uNoise, vL.xz * 2.).b)); } } }
    // a tank top shows your shoulders
    if (f == 2 && uMat.z > .5) { float s = abs(vL.x), e = max(s - mix(.17, .072, smoothstep(.66, .9, vL.z)), max(.02 - s * .0, 0.) * 0. + (vL.z - mix(.84, 1.2, smoothstep(.02, .085, s))) * .47); float k = band(-e, .0015); c = mix(c, uPal[3], band(abs(e) - .005, .0015)); c = mix(c, uPal[0], band(-e + .005, .0015)); skin = max(skin, band(-e + .005, .0015)); k = 0.; }
    if (f == 7 && uMat.w > .5) { float s = abs(abs(a) - 1.5708); c = mix(c, uPal[3], band(s * .06 - .006, .002) * step(.1, vL.z) * step(vL.z, .8)); } if (f == 2 && vL.y < 0. && uTop.y > .5) { vec2 p = vec2(-vL.x, (vL.z - .6) * .47 - .012) / uTop.z; float w = fwidth(p.y) * 1.2; p.x = -p.x; c = mix(c, uPal[3], band(pic(int(uTop.y + .5), p), w)); } if (f == 2 && uTop.w > .5 && vL.y < 0.) { float z = abs(vL.x); c = mix(c, uPal[12] * .92, band(z - .035, .003)); c *= 1. - .35 * band(abs(z - .037) - .003, .002); } }
  else if (f == 8) { float g = abs(sin(vL.z * 17.)); c *= .72 + .34 * smoothstep(0., .35, g); sh = .35; }
  else if (f == 6) { bool leg = vK.x > 9.5 && vK.x < 11.5; float sg = vK.x > 10.5 ? -1. : 1., a = atan(vL.y, vL.x * sg), x = a * .09, y = leg ? vL.z * .53 : vL.y + vL.z * .47; int m = int(uLeg.x + .5); WX = x; float old = uLeg.w, px = fwidth(y) + .0012;
    if (m == 2) c = weave(c, 2, x, y, old, sh, fz); else if (m == 1) { float knee = leg ? exp(-pow((vL.z - .47) / .16, 2.)) * smoothstep(.2, 1.5, a) * smoothstep(3., 1.6, a) : 0.; c = mix(c, c * .6 + vec3(.32, .33, .34), (.25 + .5 * old) * knee); c = weave(c, 6, x, y, old * .8, sh, fz); }
    else if (m == 4) { float p = band(abs(fract(y / .07) - .5) * .07 - .0175, px), q = band(abs(fract(x / .07) - .5) * .07 - .0175, fwidth(x) + .0012); c = mix(c, uPal[5], .5 * p + .5 * q); c = mix(c, vec3(.92), .5 * band(abs(fract(y / .07 + .25) - .5) * .07 - .0025, px)); }
    else if (m == 5) { float n = texture2D(uNoise, vec2(x, y) * .9 + .1 * sg).r, k = texture2D(uNoise, vec2(x, y) * .75 + .4).g; c = mix(c, uPal[5], smoothstep(.5, .52, n)); c = mix(c, c * .38, smoothstep(.6, .62, k)); c = mix(c, uPal[4] + (1. - uPal[4]) * .28, smoothstep(.62, .64, texture2D(uNoise, vec2(y, x) * .8).r)); }
    else if (m == 9) { c = weave(c, 6, x, y, .5, sh, fz); for (int i = 0; i < 3; i++) { float s = i == 0 ? .05 : i == 1 ? .031 : .018; vec2 q = vec2(x, y) / s + float(i) * 3.7 + sg, id = floor(q); float h = fract(sin(dot(id, vec2(27.1, 61.7))) * 951.3), r = .08 + .3 * fract(h * 17.); vec2 o = vec2(fract(h * 7.), fract(h * 31.)) * .3 - .15; vec3 pc = uPls > .5 ? pot(fract(h * 43.)) : h > .985 ? vec3(.7, .12, .1) : h > .97 ? vec3(.1, .2, .5) : vec3(.9, .88, .83); c = mix(c, pc, step(.74, h) * band((length((fract(q) - .5 - o) * vec2(1., .8)) - r) * s, .001)); } }
    else if (m == 8) c = weave(ottery(c, uPal[5], vec2(x, y), .004), 0, x, y, 0., sh, fz); else if (m == 7) c = weave(cloth(11, c, uPal[5], x, y / .47, false), 4, x, y, 0., sh, fz); else if (m == 6) { c *= .85 + .3 * texture2D(uNoise, vec2(x, y) * 2.).r; } else c = weave(c, 0, x, y, old, sh, fz) * (.94 + .1 * texture2D(uNoise, vL.xz * vec2(3., 1.6)).r);
    if (leg && pal == 4) { float s = abs(a) * .09; if (uLeg.y > .5) { c = mix(c, uPal[5], band(s - .0135, .0015)); c = mix(c, uPal[4], band(abs(s - .0045) - .0018, .001)); } else if (m == 1) { vec3 th = vec3(.8, .52, .22); float dash = step(.35, fract(y / .009)); c *= 1. - .3 * band(s - .0014, .0014); c = mix(c, th, .75 * band(abs(s - .0055) - .0008, .0008) * dash * clamp(1.6 - px * 260., 0., 1.)); c = mix(c, th, .7 * band(abs(vL.z - uLeg.z * 0. - .955) * .53 - .0008, .001) * step(.35, fract(x / .009)) * clamp(1.6 - px * 260., 0., 1.)); }
      // a word down the front of one leg
      if (uWord > .5 && sg > 0.) { vec2 q = vec2((vL.z - .63) * .53, (1.15 - a) * .068) / .125; if (max(abs(q.x), abs(q.y)) < 1.) { vec4 t = textureLod(uArt, vec2(.75 + q.x * .25, .75 - q.y * .25), log2(max(128. * dl.z * .53 / .125, 1.))); c = mix(c, t.rgb * t.rgb, t.a * .95); } }
      // holes over the knee with threads across
      if (uLeg.z > .5) { float n = texture2D(uNoise, vec2(x * 3., y * 5.)).r - .5; vec2 q = vec2((a - 1.57) / .62, (vL.z - (sg > 0. ? .47 : .5)) / .062); float h = length(q) - 1. + n * .7; vec2 q2 = vec2((a - 1.3) / .4, (vL.z - .25) / .022); if (sg > 0.) h = min(h, length(q2) - 1. + n * .8); float in_ = band(h * .06, .003), th2 = step(.62, fract(y / .0062 + n * 1.2)); c = mix(c, c * .5 + .5, band(abs(h) * .06 - .008, .003) * .8); c = mix(c, mix(uPal[0] * .92, vec3(.86, .87, .88), th2 * .8), in_); } } }
  else if (f == 9) { vec3 q = floor(vL * vec3(1., 1.15, 1.) / .021 + vec3(.5, .2, .1)); c = mix(c, uPal[12], mod(q.x + q.y + q.z, 2.)); }
  // paint on the shoes. Gator camo only on the upper
  if (uSpl.w > .5) { int k = int(uSpl.w + .5); if (k == 5) { if (pal == 6) c = ottery(c, uPal[16], vec2(vL.z + .3, vL.y + abs(vL.x) * .8) * 1.7, .002); } else if (pal == 6 || pal == 16 || (pal == 7 && k < 3)) c = paint(c, vL, k, uSpl.rgb); }
  float nl = dot(n, uSun), l = smoothstep(-.18 - .22 * skin, .85, nl), st = l > 0. ? still(vP, n) * mix(1., moving(vP, n), smoothstep(0., .3, nl)) : 0., ao = sky(vP + vec3(0., .3, 0.), n);
  vec3 sunP = mix(uSunC, vec3(dot(uSunC, vec3(.3, .59, .11))), .45) * .92; vec3 amb = mix(uGndC, uSkyC, n.y * .5 + .5) * ao, lamp = lampsAt(vP + vec3(0., .4, 0.), n) * 1.15, li = amb * 1.06 + sunP * l * st + lamp; li += sunP * skin * vec3(.1, .03, .02) * (1. - abs(nl)) * st; li *= 1. + .42 * skin * (1. - smoothstep(.08, .5, dot(c, vec3(.3, .59, .11)))); /* so you can always see the face */
  vec3 o = c * li; vec3 h = normalize(v + uSun); o += uSunC * pow(max(dot(n, h), 0.), mix(14., 120., sh)) * (.04 + sh * .8) * st; float fr = pow(1. - clamp(dot(n, v), 0., 1.), 3.); o += (uSkyC * ao + uSunC * max(dot(-v, uSun), 0.) * st * .7 + lamp * .5) * fr * (.2 + sh * .6); if (f == 10) { if (pal == 7) o = mix(o, c * 1.25, .75) + c * uNight * .5; else { float g = smoothstep(-.2, .5, reflect(-v, n).y); o = o * mix(.22, .5, g) + mix(uFog * .5, uSkyC, g) * .34; } } if (fz > 0.) o += c * li * pow(1. - clamp(dot(n, v), 0., 1.), 2.2) * .9;
  o = mix(o, vec3(1.6), uFlash); if (uGhost > 0.) { float gk = pow(1. - clamp(dot(n, v), 0., 1.), 1.5), gl = .86 + .14 * sin(vP.y * 110. - uTime * 7.); vec3 gc = mix(o * .5 + dot(o, vec3(.33)) * .35 + .08, vec3(.3, 1.05, .95), .45 + .45 * gk); gl_FragColor = vec4(gc * gl * (1. + .6 * gk), uGhost * (.5 + .45 * gk)); } else gl_FragColor = vec4(air(o, vP), 1.);
}`.replace('b2a()', '(.5 + .5 * sin((atan(vL.x, abs(vL.z) > .5 ? -vL.y : vL.z)) * 44.))');

const depthFrag = 'void main() { gl_FragColor = vec4(1.); }';
const INK = new THREE.Color();
export class Person {
  constructor(stage, look) {
    this.stage = stage; this.u = { ...U, uJ: { value: new Float32Array(JOINTS * 4) }, uPal: { value: Array.from({ length: 19 }, () => new THREE.Color('#888')) }, uFace: { value: new THREE.Vector4(0, 0.6, 0, 0) }, uTop: { value: new THREE.Vector4() }, uMat: { value: new THREE.Vector4() }, uLeg: { value: new THREE.Vector4() }, uArtS: { value: new THREE.Vector4() }, uArtP: { value: new THREE.Vector4() }, uHalf: { value: new THREE.Vector4() }, uSpl: { value: new THREE.Vector4() }, uPls: { value: 0 }, uSho: { value: 0 }, uWord: { value: 0 }, uCamo: { value: camoTex() }, uArt: { value: null }, uHip: { value: 1 }, uLook: { value: new THREE.Vector2() }, uFlash: { value: 0 }, uGhost: { value: 0 }, uWide: { value: 1 }, ...faceU() };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG }); this.dep = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `uniform mat4 uDyM; ${SKIN} void main() { vec3 p, n; body(p, n); gl_Position = uDyM * vec4(p, 1.); }`, fragmentShader: depthFrag, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.cast = new THREE.Mesh(this.mesh.geometry, this.dep); this.mesh.frustumCulled = this.cast.frustumCulled = false; stage.scene.add(this.mesh); stage.casters.add(this.cast); this.key = ''; this.wear(look);
  }
  // look = what the closet saves
  wear(o) {
    const T = worn(o, 'top'), L = worn(o, 'pants'), H = worn(o, 'hat'), K = worn(o, 'shoes'), key = [o.top, o.pants, o.shoes, o.hat, o.hair, o.face, o.extra, o.nose || '', o.gloves ? 1 : 0, T.shine || 0, K.shine || 0].join(); if (key !== this.key) { this.key = key; this.mesh.geometry.dispose(); this.mesh.geometry = this.cast.geometry = tailor(o); }
    setFace(this.u, o); const P = this.u.uPal.value, S = (i, c) => P[i].set(c || '#888888'), Q = (v, c, w) => { INK.set(c || '#000000'); v.set(INK.r, INK.g, INK.b, w); }; S(0, o.skin); S(1, o.hairC); S(2, o.topC); S(3, o.top2C); S(4, o.pantsC); S(5, o.pants2C || o.pantsC); S(6, o.shoeC); S(7, o.soleC || '#f6efe4'); S(8, o.hatC); S(9, o.hat2C); S(10, '#1c1822'); S(11, o.extraC || '#e99e54'); S(12, '#f7f1e8'); S(13, '#17121c'); S(14, '#c9c4d2'); S(15, '#f0c24a'); S(16, (K.c && K.c[2]) || o.soleC || '#f7f1e8'); S(17, '#b9793f'); S(18, o.faceC || o.extraC);
    const art = T.art || ['', ''], at = T.at || [0, 0], own = !!T.art; this.u.uTop.value.set(o.pat || T.pat || 0, own ? 0 : o.pic || 0, 0.082, T.open ? 1 : 0); this.u.uMat.value.set(matOf(T), T.wash || 0, o.top === 'tank' ? 1 : 0, T.arms || 0); this.u.uLeg.value.set(pmatOf(L), L.side || 0, L.rip || 0, L.wash || 0); Q(this.u.uHalf.value, T.half, T.half ? 1 : 0); Q(this.u.uSpl.value, K.ink, K.spl || 0); this.u.uPls.value = L.spl || 0; this.u.uSho.value = K.logo && !L.word ? 1 : 0; this.u.uWord.value = L.word ? 1 : 0; this.u.uHip.value = L.w; this.u.uWide.value = [0.92, 1, 1.13][o.size ?? 1] || 1;
    this.u.uArtS.value.set(art[0] ? T.as[0] : 0, art[1] ? T.as[1] : 0, H.logo ? H.ls || 0.05 : 0, H.ly || 0.137); this.u.uArtP.value.set(at[0], at[1], at[2] || 0.02, 0); this.print([[art[0], o.top2C, o.topC], [art[1], o.top2C, o.topC], [H.logo || '', o.hat2C, o.hatC], L.word ? [L.word, o.pants2C, o.pantsC] : [K.logo || '', (K.c && K.c[2]) || '#f7f1e8', o.shoeC]]);
  }
  // Pictures on clothes are painted onto a little canvas, only when somebody wears one
  print(L) {
    const k = L.some((q) => q[0]) ? L.join() : ''; if (k === this.art) return; this.art = k; if (!k) return; if (!this.cv) { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = PS * 2; const t = (this.tex = new THREE.CanvasTexture(this.cv)); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.u.uArt.value = t; }
    paintPrints(this.cv, L); this.tex.needsUpdate = true;
  }
  show(on) { this.mesh.visible = on; this.cast.visible = on && !this.u.uGhost.value; }
  // See-through, for the skater that shows you things in the lessons
  ghost(a) { this.u.uGhost.value = a; this.cast.visible = false; if (!this.mat.transparent) { this.mat.transparent = true; this.mat.needsUpdate = true; } }
  set(J, mood) { this.u.uJ.value.set(J); if (mood) { this.u.uFace.value.set(mood.blink, mood.smile, mood.open, mood.brow); this.u.uLook.value.set(mood.lx, mood.ly); } }
  free() { this.mesh.removeFromParent(); this.cast.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); this.dep.dispose(); if (this.tex) this.tex.dispose(); }
}
