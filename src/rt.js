/* Klio · Custom ray tracing: height map sun shadows in every material, screen space contact shadows and global illumination. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './assets.js';

export const RT = { steps: { value: 0 } };

const PARS = `
uniform sampler2D tRtH; uniform float uRtE, uRtSteps; uniform vec3 uRtSun;
float klioRT(vec3 vp) {
  if (uRtSteps < .5) return 1.;
  vec3 L = normalize(uRtSun); if (L.y < .03) return 1.;
  mat3 R = mat3(viewMatrix); vec3 wp = transpose(R) * (vp - viewMatrix[3].xyz);
  float inv = .5 / uRtE, res = 1., t = .1 + fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .06;
  for (int i = 0; i < 48; i++) {
    if (float(i) >= uRtSteps) break;
    vec3 p = wp + L * t;
    if (p.y > 2.6) break;
    vec2 uv = p.xz * inv + .5;
    if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break;
    float d = p.y - (texture2D(tRtH, uv).r * 5. - 2.5);
    res = min(res, 9. * d / t);
    if (res < -.05) break;
    t += clamp(d * .55, .07, .9) * (1. + t * .03);
  }
  return smoothstep(0., 1., clamp(res, 0., 1.));
}
`;
export function rtInject(sh) {
  let f = sh.fragmentShader;
  if (f.includes('klioRT(')) return;
  if (f.includes('#include <lights_fragment_begin>')) f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin);
  if (!f.includes('getDirectionalLightInfo( directionalLight, directLight );') || !f.includes('vec3 geometryPosition = - vViewPosition;')) return;
  f = f.replace('vec3 geometryPosition = - vViewPosition;', 'vec3 geometryPosition = - vViewPosition;\nfloat klioRtSun = klioRT( geometryPosition );')
    .split('getDirectionalLightInfo( directionalLight, directLight );').join('getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= klioRtSun;')
    .replace('#include <common>', '#include <common>\n' + PARS);
  sh.fragmentShader = f;
  sh.uniforms.tRtH = U.hTex; sh.uniforms.uRtE = U.hE; sh.uniforms.uRtSteps = RT.steps; sh.uniforms.uRtSun = U.sunDir;
}
THREE.Material.prototype.onBeforeCompile = function (sh) { if (this && this.userData && this.userData.noRT) return; rtInject(sh); };

const COMMON = `
uniform sampler2D tDepth; uniform mat4 uProj, uInvProj; uniform vec2 uRes;
varying vec2 vUv;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float dAt(vec2 uv) { return texture2D(tDepth, uv).r; }
vec3 vpos(vec2 uv, float d) { vec4 c = uInvProj * vec4(uv * 2. - 1., d * 2. - 1., 1.); return c.xyz / c.w; }
vec3 vposAt(vec2 uv) { return vpos(uv, dAt(uv)); }
vec2 proj(vec3 p) { vec4 c = uProj * vec4(p, 1.); return c.xy / c.w * .5 + .5; }
bool outside(vec2 s) { return s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.; }
vec3 nrmAt(vec2 uv, vec3 P) {
  vec2 px = 1. / uRes;
  vec3 a = vposAt(uv + vec2(px.x, 0.)) - P, b = P - vposAt(uv - vec2(px.x, 0.)), c = vposAt(uv + vec2(0., px.y)) - P, e = P - vposAt(uv - vec2(0., px.y));
  vec3 dx = abs(a.z) < abs(b.z) ? a : b, dy = abs(c.z) < abs(e.z) ? c : e;
  return normalize(cross(dx, dy));
}
`;
const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const TRACE = COMMON + `
uniform sampler2D tColor; uniform float uFrame, uRays, uThick;
void main() {
  float d = dAt(vUv); if (d >= 1.) { gl_FragColor = vec4(0.); return; }
  vec3 P = vpos(vUv, d), N = nrmAt(vUv, P);
  vec3 T = normalize(abs(N.y) < .95 ? cross(N, vec3(0., 1., 0.)) : cross(N, vec3(1., 0., 0.))), B = cross(N, T);
  vec3 acc = vec3(0.); float occ = 0.;
  float n0 = ign(gl_FragCoord.xy + uFrame * 5.588238), n1 = ign(gl_FragCoord.yx * 1.31 + uFrame * 3.17 + 17.);
  for (int r = 0; r < 4; r++) {
    if (float(r) >= uRays) break;
    float u1 = fract(n0 + float(r) * .6180339), u2 = fract(n1 + float(r) * .7548776), rr = sqrt(u1), ph = 6.2831853 * u2;
    vec3 dir = normalize(T * (rr * cos(ph)) + B * (rr * sin(ph)) + N * sqrt(max(0., 1. - u1)));
    float t = .025 + .02 * fract(n0 * 7.13 + float(r) * .31);
    vec3 o = P + N * .012;
    for (int i = 0; i < 12; i++) {
      vec3 q = o + dir * t; vec2 s = proj(q); if (outside(s)) break;
      vec3 S = vposAt(s); float dz = S.z - q.z;
      if (dz > .006 && dz < uThick + t * .35) { acc += texture2D(tColor, s).rgb; occ += 1.; break; }
      t *= 1.42;
    }
  }
  gl_FragColor = vec4(acc / uRays, occ / uRays);
}
`;
const TEMPORAL = COMMON + `
uniform sampler2D tCur, tHist; uniform mat4 uInvView, uPrevVP; uniform float uReset, uBlend; uniform vec2 uHalf;
void main() {
  vec4 cur = texture2D(tCur, vUv);
  float d = dAt(vUv); if (d >= 1. || uReset > .5) { gl_FragColor = cur; return; }
  vec3 W = (uInvView * vec4(vpos(vUv, d), 1.)).xyz; vec4 pc = uPrevVP * vec4(W, 1.); vec2 puv = pc.xy / pc.w * .5 + .5;
  if (outside(puv)) { gl_FragColor = cur; return; }
  vec4 mn = cur, mx = cur; vec2 tx = 1. / uHalf;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec4 c = texture2D(tCur, vUv + vec2(i, j) * tx); mn = min(mn, c); mx = max(mx, c); }
  vec4 h = texture2D(tHist, puv), e = (mx - mn) * .35; h = clamp(h, mn - e, mx + e);
  gl_FragColor = mix(h, cur, uBlend);
}
`;
const COMP = COMMON + `
uniform sampler2D tColor, tGI, tMask; uniform vec3 uSunV, uCam; uniform float uCs, uCsLen, uCsStr, uGiOn, uGiStr, uAoStr, uE; uniform vec2 uHalf; uniform mat4 uInvView;
void main() {
  vec4 col = texture2D(tColor, vUv);
  float d = dAt(vUv); if (d >= 1.) { gl_FragColor = col; return; }
  vec3 P = vpos(vUv, d), N = nrmAt(vUv, P), c = col.rgb; float dist = -P.z;

  vec3 W = (uInvView * vec4(P, 1.)).xyz;
  if (W.y < -.012) { gl_FragColor = col; return; }
  float vis = 1.;
  if (uE > 0. && uCam.y > 2.9 && W.y < 2.9) { vec3 X = mix(uCam, W, (uCam.y - 2.9) / (uCam.y - W.y)); vec2 mu = (X.xz + uE) / (2. * uE);
    float m = (mu.x < 0. || mu.y < 0. || mu.x > 1. || mu.y > 1.) ? 1. : texture2D(tMask, mu).r; vis = 1. - smoothstep(.08, .4, m); }
  if (vis < .01) { gl_FragColor = col; return; }
  vec3 c0 = c;
  if (uGiOn > .5) {
    vec4 gi = vec4(0.); float ws = 0.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 su = vUv + vec2(i, j) / uHalf; float w = exp(-abs(vposAt(su).z - P.z) * 24.) * (i == 0 && j == 0 ? 2. : 1.);
      gi += texture2D(tGI, su) * w; ws += w; }
    gi /= max(ws, 1e-4);
    float fade = exp(-dist * .018), lum = dot(c, vec3(.2126, .7152, .0722));
    vec3 alb = c / (lum + .35) * .5;
    c *= 1. - uAoStr * gi.a * fade;
    c += alb * gi.rgb * uGiStr * fade;
  }
  if (uCs > .5 && dot(N, uSunV) > .04) {
    float j = ign(gl_FragCoord.xy), stp = uCsLen / uCs, sh = 0.;
    for (int i = 1; i <= 24; i++) {
      if (float(i) > uCs) break;
      vec3 q = P + N * .005 + uSunV * stp * (float(i) - j); vec2 s = proj(q); if (outside(s)) break;
      float dz = vposAt(s).z - q.z;
      if (dz > .004 + dist * .0012 && dz < .16) { sh = 1. - (float(i) - 1.) / uCs * .55; break; }
    }
    c *= 1. - sh * uCsStr * smoothstep(40., 14., dist);
  }
  gl_FragColor = vec4(mix(c0, c, vis), col.a);
}
`;

export class RTPass extends Pass {
  constructor(camera, o = {}, eng = null) {
    super();
    this.camera = camera; this.eng = eng; this.o = { cs: 12, gi: 1, ...o }; this.frame = 0; this.prevVP = new THREE.Matrix4(); this.reset = true;
    const mk = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.giRT = mk(); this.hA = mk(); this.hB = mk();
    const base = () => ({ tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) } });
    this.trace = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: TRACE, depthTest: false, depthWrite: false,
      uniforms: { ...base(), tColor: { value: null }, uFrame: { value: 0 }, uRays: { value: this.o.gi }, uThick: { value: .22 } } });
    this.temporal = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: TEMPORAL, depthTest: false, depthWrite: false,
      uniforms: { ...base(), tCur: { value: null }, tHist: { value: null }, uInvView: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uReset: { value: 1 }, uBlend: { value: .12 }, uHalf: { value: new THREE.Vector2(1, 1) } } });
    this.comp = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: COMP, depthTest: false, depthWrite: false,
      uniforms: { ...base(), tColor: { value: null }, tGI: { value: null }, uSunV: { value: new THREE.Vector3() }, uCs: { value: this.o.cs }, uCsLen: { value: .34 }, uCsStr: { value: .42 },
        uGiOn: { value: this.o.gi > 0 ? 1 : 0 }, uGiStr: { value: .9 }, uAoStr: { value: .5 }, uHalf: { value: new THREE.Vector2(1, 1) },
        tMask: { value: null }, uE: { value: 0 }, uCam: { value: new THREE.Vector3() }, uInvView: { value: new THREE.Matrix4() } } });
    this.quad = new FullScreenQuad(null);
  }
  setSize(w, h) {
    const hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
    this.giRT.setSize(hw, hh); this.hA.setSize(hw, hh); this.hB.setSize(hw, hh); this.reset = true;
    for (const m of [this.trace, this.temporal, this.comp]) m.uniforms.uRes.value.set(w, h);
    this.temporal.uniforms.uHalf.value.set(hw, hh); this.comp.uniforms.uHalf.value.set(hw, hh);
  }
  render(renderer, writeBuffer, readBuffer) {
    const cam = this.camera, depth = readBuffer.depthTexture;
    if (!depth) { this.quad.material = this.comp; this.comp.uniforms.uCs.value = 0; this.comp.uniforms.uGiOn.value = 0; }
    for (const m of [this.trace, this.temporal, this.comp]) { m.uniforms.tDepth.value = depth; m.uniforms.uProj.value.copy(cam.projectionMatrix); m.uniforms.uInvProj.value.copy(cam.projectionMatrixInverse); }
    const gi = this.o.gi > 0 && depth;
    if (gi) {
      this.frame = (this.frame + 1) % 4096;
      const t = this.trace.uniforms; t.tColor.value = readBuffer.texture; t.uFrame.value = this.frame;
      this.quad.material = this.trace; renderer.setRenderTarget(this.giRT); this.quad.render(renderer);
      const m = this.temporal.uniforms; m.tCur.value = this.giRT.texture; m.tHist.value = this.hA.texture; m.uInvView.value.copy(cam.matrixWorld); m.uPrevVP.value.copy(this.prevVP); m.uReset.value = this.reset ? 1 : 0;
      this.quad.material = this.temporal; renderer.setRenderTarget(this.hB); this.quad.render(renderer);
      [this.hA, this.hB] = [this.hB, this.hA]; this.reset = false;
      this.prevVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    }
    const c = this.comp.uniforms; c.tColor.value = readBuffer.texture; c.tGI.value = this.hA.texture;
    c.uSunV.value.copy(U.sunDir.value).transformDirection(cam.matrixWorldInverse);
    c.uInvView.value.copy(cam.matrixWorld); c.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    const w = this.eng && this.eng.world; c.tMask.value = w && w.maskTex || null; c.uE.value = w && w.maskTex ? w.E : 0;
    this.quad.material = this.comp;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
  dispose() { this.giRT.dispose(); this.hA.dispose(); this.hB.dispose(); this.trace.dispose(); this.temporal.dispose(); this.comp.dispose(); this.quad.dispose(); }
}
