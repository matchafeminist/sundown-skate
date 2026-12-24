// The final pass: glow around bright things and soft color grading.
import * as THREE from 'three';

const V = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: `varying vec2 vU; ${frag}`, uniforms, depthTest: false, depthWrite: false });

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.samples = 4;
    this.main = null; this.down = []; this.levels = 5;
    this.first = pass(`uniform sampler2D t; uniform vec2 px; uniform float lo; void main() {
      vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.) * px; vec3 s = clamp(texture2D(t, vU + o).rgb, 0., 64.); if (!(s.r + s.g + s.b >= 0.)) s = vec3(0.); // one broken pixel must not spread
        c += s * min(1., 3.4 / max(max(s.r, max(s.g, s.b)), .001)); } c *= .25;
      float l = max(c.r, max(c.g, c.b)); c *= smoothstep(lo, lo * 2.4, l); gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, lo: { value: 0.62 } });
    this.dn = pass(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vU).rgb * 4.;
      c += texture2D(t, vU + px * vec2(-1., -1.)).rgb + texture2D(t, vU + px * vec2(1., -1.)).rgb + texture2D(t, vU + px * vec2(-1., 1.)).rgb + texture2D(t, vU + px).rgb; gl_FragColor = vec4(c / 8., 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = pass(`uniform sampler2D t, u; uniform vec2 px; uniform float k; void main() { vec3 c = vec3(0.);
      c += texture2D(t, vU + px * vec2(-2., 0.)).rgb + texture2D(t, vU + px * vec2(2., 0.)).rgb + texture2D(t, vU + px * vec2(0., 2.)).rgb + texture2D(t, vU + px * vec2(0., -2.)).rgb;
      c += 2. * (texture2D(t, vU + px).rgb + texture2D(t, vU - px).rgb + texture2D(t, vU + px * vec2(1., -1.)).rgb + texture2D(t, vU + px * vec2(-1., 1.)).rgb);
      gl_FragColor = vec4(c / 12. * k + texture2D(u, vU).rgb, 1.); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.last = pass(`uniform sampler2D t, b; uniform float uLid, uTime, uSleepy, uVig, uExp, uBloom, uFade, uAsp; uniform vec3 uTint;
      // Colors stay as they are, only the very bright ones bend softly towards white.
      vec3 film(vec3 x) { x *= uExp; vec3 h = max(x - .72, 0.); return min(x, .72) + .28 * (1. - exp(-h / .34)); }
      float h(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main() {
        vec2 u = vU; vec2 q = u - .5;
        u += q * dot(q, q) * uSleepy * .05 * sin(uTime * .9) + vec2(sin(u.y * 7. + uTime * 1.1), cos(u.x * 6. + uTime * .9)) * .0035 * uSleepy;
        vec3 c = clamp(texture2D(t, u).rgb, 0., 64.) + texture2D(b, u).rgb * uBloom;
        c = film(c);
        float l = dot(c, vec3(.3, .59, .11));
        c = mix(vec3(l), c, 1.08);
        c = mix(c, c * c * (3. - 2. * c), .1);
        c *= uTint;
        vec2 e = q * vec2(mix(1., uAsp, .35), 1.);
        c *= 1. - smoothstep(.32, .98, length(e)) * uVig;
        float open = (1. - uLid) * .92, y = abs(q.y + .02 * uLid) * 2.;
        float edge = open + .42 * (1. - pow(abs(q.x) * 1.7, 2.)) - .3 * uLid;
        c *= mix(1., 1. - smoothstep(edge - .3, edge, y), step(.001, uLid));
        c *= 1. - uFade;
        c = pow(max(c, 0.), vec3(1. / 2.2));
        c += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 170.;
        gl_FragColor = vec4(c, 1.);
      }`, { t: { value: null }, b: { value: null }, uLid: { value: 0 }, uTime: { value: 0 }, uSleepy: { value: 0 }, uVig: { value: 0.42 }, uExp: { value: 1.05 }, uBloom: { value: 0.7 }, uFade: { value: 0 }, uAsp: { value: 1.6 }, uTint: { value: new THREE.Color(1, 1, 1) } });
  }
  get u() { return this.last.uniforms; }
  size(w, h) {
    if (this.main && this.main.width === w && this.main.height === h && this.main.samples === this.samples) return;
    this.free();
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.samples, depthBuffer: true });
    let a = w, b = h;
    for (let i = 0; i < this.levels; i++) { a = Math.max(2, Math.floor(a / 2)); b = Math.max(2, Math.floor(b / 2)); this.down.push([new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false }), new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })]); }
    this.u.uAsp.value = w / h;
  }
  free() { if (this.main) this.main.dispose(); for (const [a, b] of this.down) { a.dispose(); b.dispose(); } this.down = []; this.main = null; }
  blit(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, n = this.down.length;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const px = (m, tex) => { m.uniforms.t.value = tex.texture; m.uniforms.px.value.set(1 / tex.width, 1 / tex.height); };
    px(this.first, this.main); this.blit(this.first, this.down[0][0]);
    for (let i = 1; i < n; i++) { px(this.dn, this.down[i - 1][0]); this.blit(this.dn, this.down[i][0]); }
    let src = this.down[n - 1][0];
    for (let i = n - 2; i >= 0; i--) { px(this.up, src); this.up.uniforms.u.value = this.down[i][0].texture; this.up.uniforms.k.value = 0.95; this.blit(this.up, this.down[i][1]); src = this.down[i][1]; }
    this.u.t.value = this.main.texture; this.u.b.value = src.texture;
    this.blit(this.last, null);
  }
}
