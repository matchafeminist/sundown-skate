// The light that everything in the game shares: sun, sky, street lamps, shadows and haze.
import * as THREE from 'three';
import { rng } from '../util.js';

const col = (c = '#fff') => ({ value: new THREE.Color(c) });
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.5, 0.5, 0.5).normalize() }, uSunC: col(), uSkyC: col(), uGndC: col(), uFog: col(), uFogS: col(), uFogD: { value: 0.004 },
  uShade: { value: null }, uShM: { value: new THREE.Matrix4() }, uShP: { value: new THREE.Vector4(1 / 4096, 0.0004, 1, 0) },
  uDyn: { value: null }, uDyM: { value: new THREE.Matrix4() }, uDyP: { value: new THREE.Vector4(1 / 1024, 0.002, 1, 0) },
  uLamp: { value: null }, uHgt: { value: null }, uMap: { value: new THREE.Vector4(-160, -160, 320, 320) }, uLampK: { value: 0 }, uLay: { value: [-1e4, 1e4, 1e4, 1e4, 1e4, 1e4, 1e4, 1e4] }, uLaG: { value: new THREE.Vector2(1, 1) }, uNight: { value: 0 }, uNoise: { value: null },
};

// A picture full of soft noise that repeats without seams. r and g = clouds, b = grain, a = big blobs.
export function noiseTex(N = 256) {
  const D = new Uint8Array(N * N * 4), cloud = (seed, cells, oct) => {
    const F = new Float32Array(N * N); let amp = 1;
    for (let o = 0; o < oct; o++, amp *= 0.52) {
      const C = cells << o, r = rng(seed + o * 77), g = Array.from({ length: C * C }, () => r());
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = (x / N) * C, fy = (y / N) * C, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[j * C + i], b = g[j * C + ((i + 1) % C)], c = g[((j + 1) % C) * C + i], d = g[((j + 1) % C) * C + ((i + 1) % C)]; F[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v); }
    }
    let lo = 1e9, hi = -1e9; for (const q of F) { if (q < lo) lo = q; if (q > hi) hi = q; } return F.map((q) => (q - lo) / (hi - lo));
  };
  const a = cloud(3, 5, 5), b = cloud(91, 9, 4), c = cloud(17, 3, 2), r = rng(5);
  for (let i = 0; i < N * N; i++) { D[i * 4] = a[i] * 255; D[i * 4 + 1] = b[i] * 255; D[i * 4 + 2] = r() * 255; D[i * 4 + 3] = c[i] * 255; }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const LIGHT = `
uniform float uTime, uFogD, uLampK, uNight; uniform vec3 uSun, uSunC, uSkyC, uGndC, uFog, uFogS; uniform mat4 uShM, uDyM; uniform vec4 uShP, uDyP, uMap; uniform float uLay[8]; uniform vec2 uLaG;
uniform sampler2D uLamp, uHgt, uNoise; uniform highp sampler2DShadow uShade, uDyn;
float inBox(vec3 c) { vec3 a = step(vec3(0.), c) * step(c, vec3(1.)); return a.x * a.y * a.z; }
// Shadows of the town. Made once, because the sun does not move.
float still(vec3 p, vec3 n) {
  vec3 c = (uShM * vec4(p + n * uShP.z * .09, 1.)).xyz * .5 + .5; if (inBox(c) < .5) return 1.; float e = uShP.x, z = c.z - uShP.y;
  float a = texture(uShade, vec3(c.xy, z)) * 2.;
  a += texture(uShade, vec3(c.xy + vec2(e, e * .4), z)) + texture(uShade, vec3(c.xy + vec2(-e * .4, e), z)) + texture(uShade, vec3(c.xy + vec2(-e, -e * .4), z)) + texture(uShade, vec3(c.xy + vec2(e * .4, -e), z)); return a / 6.;
}
// Shadows of things that move: skaters and boards.
float moving(vec3 p, vec3 n) {
  vec3 c = (uDyM * vec4(p + n * .025, 1.)).xyz * .5 + .5; if (inBox(c) < .5) return 1.; float e = uDyP.x * 1.3, z = c.z - uDyP.y;
  float a = texture(uDyn, vec3(c.xy + vec2(e, e * .4), z)) + texture(uDyn, vec3(c.xy + vec2(-e * .4, e), z)) + texture(uDyn, vec3(c.xy + vec2(-e, -e * .4), z)) + texture(uDyn, vec3(c.xy + vec2(e * .4, -e), z)); vec2 q = abs(c.xy - .5) * 2.; return mix(a * .25, 1., smoothstep(.85, 1., max(q.x, q.y)));
}
vec2 mapUv(vec3 p) { return (p.xz - uMap.xy) / uMap.zw; }
// How much of the sky can you see from here? Corners and covered places get darker.
float sky(vec3 p, vec3 n) { vec2 h = texture2D(uHgt, mapUv(p + n * .35)).rg; return 1. - .4 * clamp((h.r - p.y - .08) / 1.3, 0., 1.) - .26 * clamp((h.g - p.y - .5) / 8., 0., 1.); }
// Lamps on different floors of a building live in different parts of the lamp picture.
vec3 lampsAt(vec3 p, vec3 n) { float k = 0., y = p.y + n.y * .1; for (int i = 1; i < 8; i++) k += step(uLay[i], y); vec4 l = texture2D(uLamp, (clamp(mapUv(p + n * .3), .002, .998) + vec2(mod(k, uLaG.x), floor(k / uLaG.x))) / uLaG); float v = smoothstep(l.a + .6, l.a - .5, p.y) * exp(-max(l.a - p.y - 4., 0.) / 6.); return l.rgb * v * (.45 + .55 * max(n.y, 0.)) * uLampK; }
// The color of the air at the horizon: golden on the side of the sun, dusty on the other side.
vec3 haze(vec3 d) { float t = dot(d.xz / max(length(d.xz), .001), uSun.xz / max(length(uSun.xz), .001)) * .5 + .5; t *= t; return mix(uFog, uFogS, t * t * (3. - 2. * t)); }
vec3 air(vec3 c, vec3 p) { vec3 v = p - cameraPosition; float d = length(v); v /= d; float f = 1. - exp(-pow(d * uFogD, 1.35)); f *= 1. - .55 * clamp(p.y / 90., 0., 1.); return mix(c, haze(v), f); }
`;

// Colors arrive as normal web colors. The light math needs them "linear".
export const LIN = 'vec3 lin(vec3 c) { return c * c * (c * .305306 + .682171) + c * .012523; }';
