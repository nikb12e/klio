/* Klio · GPU grass: instanced tufts positioned, coloured and moved by the wind in the vertex shader. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from './assets.js';
import { rng } from './util.js';

function tuft() {
  const r = rng(21), parts = [];
  for (let k = 0; k < 3; k++) {
    const h = .032 + r() * .026, w = .0055 + r() * .0025, b = new THREE.PlaneGeometry(w, h, 1, 3), p = b.attributes.position;
    const lean = (r() - .5) * .5;
    for (let v = 0; v < p.count; v++) { const yy = p.getY(v) + h / 2, t = yy / h; p.setX(v, p.getX(v) * (1 - t * .92)); p.setY(v, yy); p.setZ(v, t * t * h * (.35 + lean)); }
    b.rotateY(k * 2.094 + r() * .6); b.translate((r() - .5) * .016, 0, (r() - .5) * .016);
    const c = new Float32Array(p.count * 3); for (let v = 0; v < p.count; v++) { const t = p.getY(v) / h, col = new THREE.Color(0x34501c).lerp(new THREE.Color(0xa9b862), Math.pow(Math.max(0, Math.min(1, t)), .8)); c.set([col.r, col.g, col.b], v * 3); }
    b.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.deleteAttribute('uv'); parts.push(b);
  }
  return mergeGeometries(parts);
}

export class Grass {
  constructor(world, side, R) {
    this.w = world; this.side = side; this.R0 = R;
    const E = world.E, S = world.big ? 512 : 256;
    this.S = S; this.data = world.grassDens; this.dirty = false;
    this.tex = new THREE.DataTexture(this.data, S, S, THREE.RedFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    this.u = { uGC: { value: new THREE.Vector3() }, uGR: { value: R }, uSide: { value: side }, uE: { value: E }, uTime: U.time,
      tGD: { value: this.tex }, tGH: U.hTex, tGM: { value: world.maskTex || blank }, uCity: world.cityU, uNC: world.cityN };
    const m = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .86 });
    m.userData.noRT = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform vec3 uGC; uniform float uGR, uSide, uE, uTime; uniform sampler2D tGD, tGH, tGM; uniform vec4 uCity[16]; uniform int uNC;
        varying float vGT; varying vec2 vGW;
        float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
        .replace('#include <begin_vertex>', `
          float sp = 2. * uGR / uSide, fid = float(gl_InstanceID);
          vec2 W = floor(uGC.xz / sp) + vec2(mod(fid, uSide), floor(fid / uSide)) - uSide * .5;
          vec2 wp = (W + vec2(gh(W), gh(W + 17.3))) * sp, uv = wp / (2. * uE) + .5;
          float dens = texture2D(tGD, uv).r, cm = texture2D(tGM, uv).r, rr = length(wp - uGC.xz) / uGR;
          float keep = dens * (1. - smoothstep(.72, 1., rr)) * (1. - smoothstep(.08, .3, cm));
          for (int k = 0; k < 16; k++) { if (k >= uNC) break; vec4 c = uCity[k]; if (distance(wp, c.xy) < c.z * .93) keep = 0.; }
          float s = keep > gh(W + 5.1) ? (.62 + gh(W + 9.7) * .7) * (.35 + .65 * smoothstep(0., .45, keep)) : 0.;
          float ang = gh(W + 3.3) * 6.2831853, ca = cos(ang), sa = sin(ang);
          vec3 p = position * s; p.xz = vec2(ca * p.x - sa * p.z, sa * p.x + ca * p.z);
          float hg = max(position.y, 0.) * s, wv = sin(uTime * 1.6 + wp.x * 1.1 + wp.y * .8) * .6 + sin(uTime * 2.9 + wp.x * 2.7 - wp.y * 1.9) * .25;
          p.x += wv * hg * hg * 15.; p.z += wv * hg * hg * 7.5;
          vec3 transformed = vec3(wp.x, texture2D(tGH, uv).r * 5. - 2.5 - .006, wp.y) + p;
          vGT = gh(W + 1.7); vGW = wp;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vGT; varying vec2 vGW;
        float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), b = fract(sin(dot(i + vec2(1., 0.), vec2(127.1, 311.7))) * 43758.5), c = fract(sin(dot(i + vec2(0., 1.), vec2(127.1, 311.7))) * 43758.5), d = fract(sin(dot(i + 1., vec2(127.1, 311.7))) * 43758.5); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { float dry = smoothstep(.45, .8, gn(vGW * .55) * .7 + gn(vGW * 2.1) * .3);
            diffuseColor.rgb *= mix(vec3(.9, 1., .86), vec3(1.16, 1.04, .7), dry) * (.88 + vGT * .24); }`);
    };
    m.customProgramCacheKey = () => 'gpugrass';
    const n = side * side;
    this.mesh = new THREE.InstancedMesh(tuft(), m, n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = false;
    world.scene.add(this.mesh);
  }
  setCenter(tg, dist) {
    this.u.uGC.value.copy(tg);
    const R = dist > 26 ? this.R0 * 1.7 : dist > 15 ? this.R0 * 1.3 : this.R0;
    if (this.u.uGR.value !== R) this.u.uGR.value = R;
    if (this.w.maskTex && this.u.tGM.value !== this.w.maskTex) this.u.tGM.value = this.w.maskTex;
    if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; }
  }
  clear(x, z, rad) {
    const S = this.S, E = this.w.E, cs = 2 * E / S, ci = (x + E) / cs, cj = (z + E) / cs, rc = rad / cs + 1;
    for (let j = Math.max(0, Math.floor(cj - rc)); j <= Math.min(S - 1, Math.ceil(cj + rc)); j++) for (let i = Math.max(0, Math.floor(ci - rc)); i <= Math.min(S - 1, Math.ceil(ci + rc)); i++) {
      const d = Math.hypot(i + .5 - ci, j + .5 - cj) * cs; if (d < rad) this.data[j * S + i] = 0; else if (d < rad + cs) this.data[j * S + i] = Math.min(this.data[j * S + i], 90); }
    this.dirty = true;
  }
}
