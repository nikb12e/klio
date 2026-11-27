/* Klio game · 3D world: continuous terrain with photoscanned materials, clouds instead of fog, water, vegetation */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIOMES } from './map.js';
import { rng, makeNoise, GLSL_NOISE, worldToHex, hexToWorld, SQ3, DIRS, clamp } from './util.js';
import { A, U, addWind } from './assets.js';
export { U };

/* material weights per biome: [grass, forest, sand, dry, rock, mud, fertile] */
const BW = {
  morje: [0, 0, .5, 0, 0, .5, 0], reka: [0, 0, .2, 0, 0, .8, 0], obala: [0, 0, 1, 0, 0, 0, 0],
  ravnica: [1, 0, 0, 0, 0, 0, 1], travnik: [1, .1, 0, 0, 0, 0, 0], gozd: [.35, 1, 0, 0, 0, 0, 0],
  hrib: [.6, .15, 0, .1, .5, 0, 0], gora: [.1, 0, 0, 0, 1, 0, 0], puscava: [.1, 0, .35, 1, 0, 0, 0],
};
const DETAIL = { morje: .12, reka: .02, obala: .02, ravnica: .03, travnik: .06, gozd: .07, hrib: .2, gora: .6, puscava: .07 };
function baseH(t) {
  if (t.b === 'morje') return Math.min(-.35, t.h * 1.3);
  if (t.b === 'reka') return -.05;
  if (t.b === 'gora') return 1.2 + (t.h - 1) * 1.6;
  if (t.b === 'hrib') return .5 + (t.h - .5) * 1.2;
  return Math.max(.08, t.h);
}
function smooth(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

export class World {
  constructor(scene, map, quality) {
    this.cityU = { value: new THREE.Vector4(0, 0, 0, 0) };
    this.scene = scene; this.map = map; this.tier = quality; this.quality = quality.terrain >= 300 ? 'high' : 'low';
    this.R = map.R; this.E = map.R * 1.5 + 4.5;
    this.N = quality.terrain || 300;
    this.noise = makeNoise(map.seed + 17);
    this.revealVal = new Float32Array(map.tiles.length);
    this.anims = [];
    this.buildHeight();
    this.buildHexTex();
    this.buildTerrain();
    this.buildWater();
    this.buildClouds();
    this.buildFlora();
    this.buildBirds();
    this.particles = new Particles(scene);
  }

  /* ---------- height field ---------- */
  buildHeight() {
    const { map } = this, T = map.tiles, N = this.N, E = this.E, n = this.noise;
    const step = this.step = 2 * E / (N - 1);
    const H = this.H = new Float32Array(N * N);
    const W0 = this.W0 = new Float32Array(N * N * 4), W1 = this.W1 = new Float32Array(N * N * 4);
    const pts = map.river.map(i => new THREE.Vector3(T[i].x, 0, T[i].z));
    if (pts.length > 1) { const last = pts[pts.length - 1], prev = pts[pts.length - 2]; pts.push(last.clone().add(last.clone().sub(prev).multiplyScalar(1.5))); }
    const rp = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(pts.length * 14) : [];
    const sig2 = 2 * .6 * .6;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -E + i * step, z = -E + j * step, k = j * N + i;
      const [q, r] = worldToHex(x, z);
      let hs = 0, ws = 0, det = 0; const wa = [0, 0, 0, 0, 0, 0, 0];
      for (let d = -1; d < 6; d++) {
        const qq = d < 0 ? q : q + DIRS[d][0], rr = d < 0 ? r : r + DIRS[d][1];
        const ti = map.idx.get(qq + ',' + rr);
        const [cx, cz] = hexToWorld(qq, rr);
        const w = Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / sig2);
        const t = ti != null ? T[ti] : null;
        const bkey = t ? t.b : 'morje';
        hs += (t ? baseH(t) : -1.6) * w; ws += w; det += DETAIL[bkey] * w;
        const bw = BW[bkey]; for (let m = 0; m < 7; m++) wa[m] += bw[m] * w;
      }
      let h = hs / ws; det /= ws;
      const ridge = 1 - Math.abs(n.fbm(x * .45 + 3, z * .45 - 7, 5) * 2 - 1);
      h += (n.fbm(x * .6, z * .6, 5) - .5) * 2 * det * .55 + (ridge * ridge - .35) * det * .9;
      const ti0 = map.idx.get(q + ',' + r);
      if (ti0 != null) { const t = T[ti0]; if (BIOMES[t.b].land && t.b !== 'gora') { const f = (1 - smooth(.3, .62, Math.hypot(x - t.x, z - t.z))) * .9; h += (baseH(t) - h) * f; } }
      if (rp.length) {
        let md = 99; for (let p = 0; p < rp.length; p++) { const dx = x - rp[p].x, dz = z - rp[p].z; const dd = dx * dx + dz * dz; if (dd < md) md = dd; }
        md = Math.sqrt(md);
        const wR = .26 + n.n2(x * .5, z * .5) * .14, f = 1 - smooth(wR, wR + .42, md);
        if (f > 0) { h += (Math.min(h, -.24) - h) * f; wa[5] += f * 1.5; wa[2] += f * .5 * (1 - f); }
      }
      const edge = smooth(E * .82, E * .98, Math.max(Math.abs(x), Math.abs(z)));
      h += (-1.8 - h) * edge;
      H[k] = h;
      const tot = wa.reduce((a, b) => a + b, 0) || 1, nz = (n.n2(x * 1.3 + 50, z * 1.3) - .5) * .35;
      W0[k * 4] = Math.max(0, wa[0] / tot + nz); W0[k * 4 + 1] = Math.max(0, wa[1] / tot - nz); W0[k * 4 + 2] = wa[2] / tot; W0[k * 4 + 3] = wa[3] / tot;
      W1[k * 4] = wa[4] / tot; W1[k * 4 + 1] = wa[5] / tot; W1[k * 4 + 2] = wa[6] / tot;
      if (h < .02) { const s = smooth(.02, -.25, h); W1[k * 4 + 1] = Math.max(W1[k * 4 + 1], s * .7); W0[k * 4 + 2] = Math.max(W0[k * 4 + 2], (1 - s) * .6); }
    }
    for (const t of T) t.h = this.heightAt(t.x, t.z);
  }
  heightAt(x, z) {
    const N = this.N, E = this.E, s = this.step;
    const fx = clamp((x + E) / s, 0, N - 1.001), fz = clamp((z + E) / s, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = this.H;
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  slopeAt(x, z) { const e = .12; const dx = this.heightAt(x + e, z) - this.heightAt(x - e, z), dz = this.heightAt(x, z + e) - this.heightAt(x, z - e); return Math.hypot(dx, dz) / (2 * e); }

  /* ---------- tile data for shaders, cloud mask ---------- */
  buildHexTex() {
    const D = this.D = 2 * this.R + 1;
    this.hexData = new Uint8Array(D * D * 4);
    this.hexTex = new THREE.DataTexture(this.hexData, D, D, THREE.RGBAFormat);
    this.hexTex.magFilter = this.hexTex.minFilter = THREE.NearestFilter; this.hexTex.needsUpdate = true;
    const M = this.M = 192, E = this.E;
    this.maskData = new Uint8Array(M * M).fill(255);
    this.maskTex = new THREE.DataTexture(this.maskData, M, M, THREE.RedFormat);
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.LinearFilter; this.maskTex.needsUpdate = true;
    this.maskMap = new Int32Array(M * M * 3);
    for (let j = 0, p = 0; j < M; j++) for (let i = 0; i < M; i++, p += 3) {
      const x = -E + (i + .5) / M * 2 * E, z = -E + (j + .5) / M * 2 * E;
      const [q, r] = worldToHex(x, z); const [cx, cz] = hexToWorld(q, r);
      const lx = x - cx, lz = z - cz;
      let best = 0, bd = -9;
      for (let d = 0; d < 6; d++) { const [wx, wz] = hexToWorld(DIRS[d][0], DIRS[d][1]); const dd = (lx * wx + lz * wz) / SQ3; if (dd > bd) { bd = dd; best = d; } }
      this.maskMap[p] = this.map.idx.get(q + ',' + r) ?? -1;
      this.maskMap[p + 1] = this.map.idx.get((q + DIRS[best][0]) + ',' + (r + DIRS[best][1])) ?? -1;
      this.maskMap[p + 2] = Math.round((.866 - bd) * 1000);
    }
    this.maskDirty = true;
  }
  setHex(i, ch, v) { const t = this.map.tiles[i]; this.hexData[((t.r + this.R) * this.D + (t.q + this.R)) * 4 + ch] = v; this.hexTex.needsUpdate = true; }
  updateMask() {
    const mm = this.maskMap, rv = this.revealVal, md = this.maskData;
    for (let k = 0, p = 0; k < md.length; k++, p += 3) {
      const s = mm[p] >= 0 ? rv[mm[p]] : 0, nb = mm[p + 1] >= 0 ? rv[mm[p + 1]] : 0, e = mm[p + 2] / 1000;
      const v = (s + nb) / 2 + (s - nb) / 2 * clamp(e / .35, 0, 1);
      md[k] = Math.round(clamp(1 - v, 0, 1) * 255);
    }
    this.maskTex.needsUpdate = true; this.maskDirty = false;
  }

  /* ---------- terrain ---------- */
  buildTerrain() {
    const N = this.N, E = this.E;
    const g = new THREE.PlaneGeometry(2 * E, 2 * E, N - 1, N - 1); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, this.H[k]);
    g.setAttribute('aW0', new THREE.BufferAttribute(this.W0, 4)); g.setAttribute('aW1', new THREE.BufferAttribute(this.W1, 4));
    g.computeVertexNormals(); g.deleteAttribute('uv');
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .5 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tA: { value: A.arrays.albedo }, tN: { value: A.arrays.normal }, tHex: { value: this.hexTex }, uR: { value: this.R }, uTime: U.time, uCity: this.cityU });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aW0; attribute vec4 aW1; varying vec4 vW0; varying vec4 vW1; varying vec3 vWP; varying vec3 vWN;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vW0 = aW0; vW1 = aW1; vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray tA, tN; uniform sampler2D tHex; uniform int uR; uniform float uTime; uniform vec4 uCity;
        varying vec4 vW0; varying vec4 vW1; varying vec3 vWP; varying vec3 vWN;
        ${GLSL_NOISE}
        vec3 tAlb; vec3 tNrm; float tRgh; vec3 tEm; float cloudF = 1.;
        float scl(int i){ return i == 0 ? .42 : i == 1 ? .38 : i == 2 ? .3 : i == 3 ? .28 : i == 4 ? .3 : i == 5 ? .26 : i == 6 ? .3 : .4; }
        void lay(int i, float w, vec2 uv){
          if (w < .01) return;
          float s = scl(i);
          vec3 a = texture(tA, vec3(uv * s, float(i))).rgb, a2 = texture(tA, vec3(uv * s * .29 + .37, float(i))).rgb;
          vec4 nn = texture(tN, vec3(uv * s, float(i)));
          float mixv = kvn(vec3(uv * .35, float(i)));
          tAlb += mix(a, a2, mixv * .45) * w; tNrm += vec3(nn.rg * 2. - 1., 0.) * w; tRgh += nn.b * w;
        }
        void layTri(int i, float w, vec3 p, vec3 n){
          if (w < .01) return;
          float s = scl(i); vec3 b = pow(abs(n), vec3(4.)); b /= (b.x + b.y + b.z);
          vec3 a = texture(tA, vec3(p.zy * s, float(i))).rgb * b.x + texture(tA, vec3(p.xz * s, float(i))).rgb * b.y + texture(tA, vec3(p.xy * s, float(i))).rgb * b.z;
          vec4 nx = texture(tN, vec3(p.zy * s, float(i))), nz = texture(tN, vec3(p.xy * s, float(i))), ny = texture(tN, vec3(p.xz * s, float(i)));
          tAlb += a * w; tNrm += vec3((nx.rg * 2. - 1.) * b.x + (nz.rg * 2. - 1.) * b.z + (ny.rg * 2. - 1.) * b.y, 0.) * w; tRgh += (nx.b * b.x + ny.b * b.y + nz.b * b.z) * w;
        }
        vec2 hexAx(vec2 p){ float q = .57735027 * p.x - p.y / 3., r = .66666667 * p.y; vec3 c = vec3(q, -q - r, r); vec3 rc = floor(c + .5); vec3 d = abs(rc - c);
          if (d.x > d.y && d.x > d.z) rc.x = -rc.y - rc.z; else if (d.y > d.z) rc.y = -rc.x - rc.z; else rc.z = -rc.x - rc.y; return rc.xz; }
        vec4 hexAt(vec2 ax){ ivec2 c = ivec2(ax) + uR; if (c.x < 0 || c.y < 0 || c.x > 2 * uR || c.y > 2 * uR) return vec4(0.); return texelFetch(tHex, c, 0); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          tAlb = vec3(0.); tNrm = vec3(0.); tRgh = 0.; tEm = vec3(0.);
          vec3 N0 = normalize(vWN);
          float cliff = smoothstep(.3, .55, 1. - N0.y);
          float macro = kfbm(vec3(vWP.xz * .12, 3.));
          float snow = smoothstep(1.75, 2.15, vWP.y + (macro - .5) * .5) * smoothstep(.45, .7, N0.y);
          float fl = (1. - cliff) * (1. - snow);
          float w0 = vW0.x * fl, w1 = vW0.y * fl, w2 = vW0.z * fl, w3 = vW0.w * fl, w4 = cliff * (1. - snow), w5 = vW1.x * fl, w6 = snow, w7 = vW1.y * fl;
          float tot = max(w0 + w1 + w2 + w3 + w4 + w5 + w6 + w7, .001);
          vec2 uv = vWP.xz;
          lay(0, w0 / tot, uv); lay(1, w1 / tot, uv); lay(2, w2 / tot, uv); lay(3, w3 / tot, uv);
          layTri(4, w4 / tot, vWP, N0); lay(5, w5 / tot, uv); lay(6, w6 / tot, uv); lay(7, w7 / tot, uv);
          float gr = w0 / tot;
          tAlb = mix(tAlb, tAlb * vec3(.82, 1.12, .66) * 1.12, gr * .7);
          tAlb = mix(tAlb, tAlb * vec3(.78, 1.18, .7), vW1.z * gr * .6);
          tAlb *= .82 + .36 * macro;
          if (uCity.z > 0.) { float cd = length(vWP.xz - uCity.xy) + (macro - .5) * .18; float cm = 1. - smoothstep(uCity.z * .62, uCity.z, cd);
            vec3 cg = uCity.w > 2.5 ? texture(tA, vec3(vWP.xz * scl(4), 4.)).rgb * vec3(1.05, 1., .92) : texture(tA, vec3(vWP.xz * scl(5), 5.)).rgb * (uCity.w > .5 ? vec3(1.08, .98, .86) : vec3(.95, .9, .82));
            tAlb = mix(tAlb, cg * (.85 + .3 * macro), cm * .92); tRgh = mix(tRgh, .95, cm); }
          /* fields around the settlement from the Neolithic: bands of grain and vegetables in sectors */
          if (uCity.w > 1.5) { vec2 dv = vWP.xz - uCity.xy; float rr = length(dv);
            float ring = smoothstep(uCity.z * 1.02, uCity.z * 1.12, rr) * (1. - smoothstep(uCity.z * 1.7, uCity.z * 2.05, rr + (macro - .5) * .5));
            float sec = floor((atan(dv.y, dv.x) + 3.1416) / 6.2832 * 9.), hh = fract(sin(sec * 12.9898 + 4.1) * 43758.5);
            vec2 sd = vec2(cos(hh * 6.28), sin(hh * 6.28));
            float stripe = smoothstep(.3, .7, abs(fract(dot(vWP.xz, sd) * 7.) - .5) * 2.);
            vec3 crop = mix(vec3(.66, .56, .26), vec3(.34, .44, .17), step(.55, hh)) * (.8 + .32 * stripe);
            float fm = ring * smoothstep(.86, .95, N0.y) * smoothstep(-.02, .06, vWP.y) * step(.22, hh);
            tAlb = mix(tAlb, crop * (.9 + .2 * macro), fm * .88); }
          tAlb *= mix(.55, 1., smoothstep(-.6, .0, vWP.y));
          vec2 ax = hexAx(vWP.xz);
          vec2 c = vec2(1.7320508 * (ax.x + ax.y * .5), 1.5 * ax.y);
          vec2 l = vWP.xz - c; vec2 al = abs(l);
          float e = .8660254 - max(al.x, dot(al, vec2(.5, .8660254)));
          float ang = atan(l.y, l.x);
          int sector = int(mod(floor((ang + .5235988) / 1.0471976) + 6., 6.));
          vec2 dn = sector == 0 ? vec2(1., 0.) : sector == 1 ? vec2(0., 1.) : sector == 2 ? vec2(-1., 1.) : sector == 3 ? vec2(-1., 0.) : sector == 4 ? vec2(0., -1.) : vec2(1., -1.);
          vec4 hs = hexAt(ax), hn = hexAt(ax + dn);
          float land = smoothstep(-.06, .04, vWP.y);
          float grid = (1. - smoothstep(.0, .022, e)) * land * hs.r;
          tAlb *= 1. - grid * .16;
          float own = hs.g, ownN = hn.g;
          if (own > .01 && abs(own - ownN) > .01) {
            float b = 1. - smoothstep(.02, .085, e);
            vec3 pc = own > .9 ? vec3(1., .72, .26) : own > .7 ? vec3(.35, .65, 1.) : own > .5 ? vec3(1., .35, .3) : vec3(.4, .95, .5);
            tEm += pc * b * .5 * land; tAlb = mix(tAlb, pc, b * .3 * land);
          }
          float pulse = .65 + .35 * sin(uTime * 4.);
          tEm += vec3(1., .85, .55) * (1. - smoothstep(.0, .07, e)) * hs.b * pulse * 1.1 * land;
          tEm += vec3(.4, .7, 1.) * (1. - smoothstep(.0, .045, e)) * hs.a * (.22 + .18 * sin(uTime * 2.5)) * land;
          diffuseColor.rgb = tAlb;
        }`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(tRgh * 1.05, .45, 1.);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 nw = normalize(normalize(vWN) + vec3(tNrm.x, 0., -tNrm.y) * .9); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); }
        cloudF = 1. - .4 * smoothstep(.46, .66, kfbm(vec3(vWP.xz * .075 + vec2(uTime * .028, uTime * .014), 11.)));`)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.split('RE_Direct( directLight').join('directLight.color *= cloudF; RE_Direct( directLight'))
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += tEm;`);
    };
    this.terrain = new THREE.Mesh(g, m);
    this.terrain.receiveShadow = true; this.terrain.castShadow = true;
    this.scene.add(this.terrain);
    const S = 256, d = new Uint8Array(S * S * 4);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = -E + (i + .5) / S * 2 * E, z = -E + (j + .5) / S * 2 * E, k = (j * S + i) * 4;
      d[k] = Math.round(clamp((this.heightAt(x, z) + 2.5) / 5, 0, 1) * 255); d[k + 3] = 255;
    }
    this.heightTex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); this.heightTex.magFilter = this.heightTex.minFilter = THREE.LinearFilter; this.heightTex.needsUpdate = true;
  }

  /* ---------- water ---------- */
  buildWater() {
    const E = this.E;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: U.time, uSun: U.sunDir, uH: { value: this.heightTex }, uE: { value: E }, uNrm: { value: A.tex.water }, uSky: { value: A.hdr },
        uDeep: { value: new THREE.Color(0x06293a) }, uShallow: { value: new THREE.Color(0x1d7d82) }, uSunCol: { value: new THREE.Color(1, .92, .78) } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uE; uniform vec3 uSun, uDeep, uShallow, uSunCol; uniform sampler2D uH, uNrm, uSky; varying vec3 vW;
        ${GLSL_NOISE}
        vec3 sky(vec3 d){ vec2 uv = vec2(atan(d.z, d.x) * .1591549 + .5, asin(clamp(d.y, -1., 1.)) * .3183099 + .5); return texture2D(uSky, uv).rgb; }
        void main(){
          vec2 uv = (vW.xz + uE) / (2. * uE);
          float th = texture2D(uH, uv).r * 5. - 2.5;
          if (th > .03) discard;
          float depth = max(0., -th);
          vec3 n1 = texture2D(uNrm, vW.xz * .09 + vec2(uTime * .012, uTime * .008)).rgb * 2. - 1.;
          vec3 n2 = texture2D(uNrm, vW.xz * .23 - vec2(uTime * .018, -uTime * .011)).rgb * 2. - 1.;
          vec3 N = normalize(vec3(n1.x + n2.x, 6., n1.y + n2.y));
          vec3 V = normalize(cameraPosition - vW);
          float fres = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          vec3 refl = sky(R) * .9;
          float spec = pow(max(dot(R, uSun), 0.), 900.) * 5. + pow(max(dot(R, uSun), 0.), 80.) * .12;
          vec3 body = mix(uShallow, uDeep, smoothstep(.0, 1.1, depth)) * (.55 + .45 * max(uSun.y, 0.));
          vec3 col = mix(body, refl, clamp(fres, 0., .85)) + uSunCol * spec;
          float fn = kvn(vec3(vW.xz * 7., uTime * .5));
          float foam = (1. - smoothstep(.0, .07, depth)) * smoothstep(.35, .75, fn + .3 * sin(uTime * 1.7 + depth * 70.));
          col = mix(col, vec3(.92, .95, .94), foam * .8);
          col += vec3(.7, .9, .85) * pow(1. - abs(kvn(vec3(vW.xz * 5., uTime * .45)) * 2. - 1.), 7.) * (1. - smoothstep(.05, .45, depth)) * .3;
          float a = max(mix(.35, .96, smoothstep(.0, .5, depth)), foam * .9);
          gl_FragColor = vec4(col, a);
        }`,
    });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(2 * E, 2 * E, 1, 1).rotateX(-Math.PI / 2), m);
    this.water.position.y = -.01; this.water.renderOrder = 2; this.scene.add(this.water);
  }

  /* ---------- clouds over unexplored land ---------- */
  buildClouds() {
    const E = this.E;
    const mk = (y, seed, opac) => {
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uTime: U.time, uSun: U.sunDir, uMask: { value: this.maskTex }, uE: { value: E }, uSeed: { value: seed }, uOp: { value: opac } },
        vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform float uTime, uE, uSeed, uOp; uniform vec3 uSun; uniform sampler2D uMask; varying vec3 vW;
          ${GLSL_NOISE}
          float ch(vec2 p){ return kfbm(vec3(p * .32 + vec2(uTime * .012, uTime * .006), uSeed)); }
          void main(){
            vec2 uv = (vW.xz + uE) / (2. * uE);
            float m = (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) ? 1. : texture2D(uMask, uv).r;
            float n = ch(vW.xz);
            float dens = smoothstep(.18, .62, m * 1.25 + (n - .55) * .9);
            if (dens < .004) discard;
            float e = .25; float hx = ch(vW.xz + vec2(e, 0.)) - n, hz = ch(vW.xz + vec2(0., e)) - n;
            vec3 N = normalize(vec3(-hx * 9., 1., -hz * 9.));
            float lit = clamp(dot(N, normalize(uSun + vec3(0., .3, 0.))), 0., 1.);
            float puff = smoothstep(.25, .85, n);
            vec3 col = mix(vec3(.47, .52, .62), vec3(.97, .95, .92), lit * .7 + puff * .3);
            col = mix(col, vec3(1.), pow(lit, 8.) * .25);
            gl_FragColor = vec4(col * .92, dens * uOp);
          }`,
      });
      const c = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 1, 1).rotateX(-Math.PI / 2), m);
      c.position.y = y; c.renderOrder = 8; this.scene.add(c); return c;
    };
    this.clouds = [mk(2.75, 1.3, .96), mk(3.15, 7.7, .85)];
    this.updateMask();
  }

  /* ---------- vegetation ---------- */
  pineGeo() {
    const trunk = new THREE.CylinderGeometry(.016, .04, 1.05, 7, 4).translate(0, .52, 0);
    const r = rng(3), cards = [], whorls = 9;
    for (let w = 0; w < whorls; w++) {
      const y = .22 + w / whorls * .92, len = .5 * (1 - w / whorls) + .1, n = 7 - Math.floor(w / 3);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + w * .7 + r() * .4;
        const g = new THREE.PlaneGeometry(len, len * .7, 3, 1); g.translate(len / 2 - .02, 0, 0);
        const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const x = p.getX(v); p.setY(v, p.getY(v) - x * x * .55 - x * .12); }
        g.rotateX(-Math.PI / 2 + .35); g.rotateY(-a); g.translate(0, y, 0);
        const nr = g.attributes.normal; for (let v = 0; v < p.count; v++) { const vx = p.getX(v), vy = p.getY(v) - .7, vz = p.getZ(v); const l = Math.hypot(vx, vy * .6, vz) || 1; nr.setXYZ(v, vx / l, Math.max(.35, vy * .6 / l + .4), vz / l); }
        cards.push(g);
      }
    }
    cards.push(new THREE.PlaneGeometry(.16, .3).translate(0, 1.32, 0), new THREE.PlaneGeometry(.16, .3).rotateY(Math.PI / 2).translate(0, 1.32, 0));
    return { trunk, cards: mergeGeometries(cards) };
  }
  buildFlora() {
    const T = this.map.tiles, r = rng(this.map.seed + 3);
    const q = this.tier.flora;
    const list = {};
    const add = (k, t, x, z, s) => (list[k] = list[k] || []).push({ t: t.i, x, z, y: this.heightAt(x, z), s, ry: r() * 6.28 });
    const rnd = (t, rad) => { const a = r() * 6.28, d = Math.sqrt(r()) * rad; return [t.x + Math.cos(a) * d, t.z + Math.sin(a) * d]; };
    for (const t of T) {
      const B = t.b;
      const tryAdd = (k, n, rad, s0, s1, max = .7) => { for (let i = 0; i < n; i++) { const [x, z] = rnd(t, rad); if (this.slopeAt(x, z) < max && this.heightAt(x, z) > .06) add(k, t, x, z, s0 + r() * (s1 - s0)); } };
      if (B === 'gozd') { tryAdd('pine', Math.round(6 * q + 1), .82, .8, 1.25); tryAdd('tree', Math.round(.8 * q), .8, .85, 1.15); tryAdd('shrub', 3, .85, .7, 1.2); tryAdd('fern', 4, .85, .6, 1); if (r() > .6) tryAdd('mossrock', 1, .8, .7, 1.2); }
      else if (B === 'travnik') { if (r() > .75) tryAdd('tree', 1, .75, .85, 1.1); tryAdd('shrub', 2, .85, .6, 1); if (r() > .5) tryAdd('pine', 1, .8, .7, 1); if (r() > .85) tryAdd('rock', 1, .8, .5, .9); }
      else if (B === 'ravnica') { tryAdd('shrub', 1, .8, .6, .9); if (r() > .55) tryAdd('tree', 1, .75, .8, 1); }
      else if (B === 'hrib') { tryAdd('rock', 2, .85, .7, 1.5, 1.4); tryAdd('stone', 2, .85, .7, 1.3, 1.4); if (r() > .4) tryAdd('pine', 2, .8, .7, 1.05, 1); tryAdd('shrub', 2, .85, .5, .9, 1); }
      else if (B === 'gora') { tryAdd('boulder', 2, .8, .7, 1.3, 3); tryAdd('rock', 3, .85, .9, 1.8, 3); if (r() > .5) tryAdd('pine', 1, .7, .6, .9, .9); }
      else if (B === 'puscava') { if (r() > .35) tryAdd('quiver', 1, .7, .8, 1.2); tryAdd('rock', 2, .85, .6, 1.2); tryAdd('shrub', 1, .8, .5, .8); }
      else if (B === 'obala') { tryAdd('stone', 2, .85, .6, 1.2); if (r() > .6) tryAdd('shrub', 1, .7, .5, .8); }
    }
    const grassN = this.tier.grass, gl = [];
    for (let k = 0, tries = 0; k < grassN && tries < grassN * 4; tries++) {
      const t = T[(r() * T.length) | 0]; if (!['travnik', 'ravnica', 'gozd', 'hrib'].includes(t.b)) continue;
      const [x, z] = rnd(t, .95); const y = this.heightAt(x, z); if (y < .07 || this.slopeAt(x, z) > .6) continue;
      const [hq, hr] = worldToHex(x, z);
      gl.push({ t: this.map.idx.get(hq + ',' + hr) ?? t.i, x, z, y, s: .7 + r() * .6, ry: r() * 6.28, grass: true }); k++;
    }
    list.grass = gl;
    const fromModel = (name, height, byMax) => { const M = A.models[name]; const sc = height / (byMax ? Math.max(M.size.x, M.size.y, M.size.z) : M.h); return M.parts.map(p => ({ geo: p.geo.clone().scale(sc, sc, sc), mat: p.mat })); };
    const kinds = {
      tree: fromModel('island_tree_02', 1.6), quiver: fromModel('quiver_tree_02', 1.2), shrub: fromModel('shrub_02', .42), fern: fromModel('fern_02', .32),
      rock: fromModel('rock_09', .3, true), stone: fromModel('stone_01', .28, true), boulder: fromModel('namaqualand_boulder_02', .75, true), mossrock: fromModel('rock_moss_set_01', .4, true),
      stump: fromModel('tree_stump_01', .26, true), deadtree: fromModel('dead_tree_trunk_02', .7, true),
    };
    const pg = this.pineGeo();
    const bt = A.tex.bark_brown_02.d.clone(); bt.repeat.set(1, 3); bt.needsUpdate = true;
    const barkMat = new THREE.MeshStandardMaterial({ map: bt, normalMap: A.tex.bark_brown_02.n, roughness: .95 });
    const firMat = new THREE.MeshStandardMaterial({ map: A.tex.fir, alphaTest: .5, side: THREE.DoubleSide, roughness: .85, color: 0x7f9478 });
    addWind(firMat, .05);
    kinds.pine = [{ geo: pg.trunk, mat: barkMat }, { geo: pg.cards, mat: firMat }];
    const blades = [], gr = rng(9);
    for (let k = 0; k < 7; k++) {
      const h = .07 + gr() * .07, b = new THREE.PlaneGeometry(.012, h, 1, 3); const p = b.attributes.position;
      for (let v = 0; v < p.count; v++) { const yy = p.getY(v) + h / 2; p.setX(v, p.getX(v) * (1 - yy / h)); p.setY(v, yy); p.setZ(v, yy * yy * 2.5); }
      b.rotateY(gr() * 6.28); b.translate((gr() - .5) * .09, 0, (gr() - .5) * .09);
      const c = new Float32Array(p.count * 3); for (let v = 0; v < p.count; v++) { const col = new THREE.Color(0x3e5a1e).lerp(new THREE.Color(0xa8b45a), p.getY(v) / h * .9); c.set([col.r, col.g, col.b], v * 3); }
      b.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.deleteAttribute('uv'); b.computeVertexNormals(); blades.push(b);
    }
    const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 });
    addWind(grassMat, .5);
    kinds.grass = [{ geo: mergeGeometries(blades), mat: grassMat, noShadow: true }];
    this.floraByTile = new Map();
    const m4 = this._m = new THREE.Matrix4(), qq = this._q = new THREE.Quaternion(), e = this._e = new THREE.Euler(), v = this._v = new THREE.Vector3(), sc = this._sc = new THREE.Vector3();
    for (const [k, items] of Object.entries(list)) {
      const parts = kinds[k]; if (!parts || !items.length) continue;
      const ims = parts.map(p => { const im = new THREE.InstancedMesh(p.geo, p.mat, items.length); im.castShadow = !p.noShadow && k !== 'fern'; im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); return im; });
      items.forEach((it, i) => {
        it.ims = ims; it.i = i; it.cur = 0;
        (this.floraByTile.get(it.t) || this.floraByTile.set(it.t, []).get(it.t)).push(it);
        m4.compose(v.set(it.x, it.y, it.z), qq.setFromEuler(e.set(0, it.ry, 0)), sc.set(0, 0, 0)); ims.forEach(im => im.setMatrixAt(i, m4));
      });
    }
  }
  setFloraScale(it, s) {
    it.cur = s; this._m.compose(this._v.set(it.x, it.y - (1 - s) * .05, it.z), this._q.setFromEuler(this._e.set(0, it.ry, 0)), this._sc.setScalar(it.s * s));
    for (const im of it.ims) { im.setMatrixAt(it.i, this._m); im.instanceMatrix.needsUpdate = true; }
  }
  reveal(i, instant) {
    const fl = this.floraByTile.get(i) || [];
    this.setHex(i, 0, 255);
    if (instant) { this.revealVal[i] = 1; fl.forEach(p => p.hidden || this.setFloraScale(p, 1)); this.maskDirty = true; return; }
    this.anims.push({ t: 0, dur: 1.4, fn: k => { this.revealVal[i] = k; fl.forEach(p => p.hidden || this.setFloraScale(p, clamp((k - .2) / .8, 0, 1))); this.maskDirty = true; } });
  }
  clearFlora(i, keepGrass, rad = .66) {
    const t = this.map.tiles[i];
    const tiles = rad > .8 ? [i, ...t.nb] : [i];
    for (const j of tiles) (this.floraByTile.get(j) || []).forEach(p => { if (keepGrass && p.grass && Math.hypot(p.x - t.x, p.z - t.z) > .5) return; if (Math.hypot(p.x - t.x, p.z - t.z) < rad) { p.hidden = true; this.setFloraScale(p, 0); } });
  }
  setCity(x, z, r, kind) { this.cityU.value.set(x, z, r, kind); }
  setOwn(i, v) { this.setHex(i, 1, v === 1 ? 255 : v); }
  setSel(i) { if (this._sel != null) this.setHex(this._sel, 2, 0); this._sel = i; if (i != null) this.setHex(i, 2, 255); }
  setTargets(list) { for (let i = 0; i < this.map.tiles.length; i++) this.setHex(i, 3, 0); (list || []).forEach(i => this.setHex(i, 3, 255)); }

  buildBirds() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .06, -.14, 0, -.02, 0, 0, -.02, 0, 0, .06, 0, 0, -.02, .14, 0, -.02]), 3)); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0x2a2622, side: THREE.DoubleSide, roughness: 1 });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\n float ph = float(gl_InstanceID) * 1.7; transformed.y += abs(position.x) * sin(uTime * 9. + ph) * .9;`); };
    this.birds = new THREE.InstancedMesh(g, mat, 12); this.birds.castShadow = true; this.birds.frustumCulled = false;
    this.birdData = Array.from({ length: 12 }, (_, k) => ({ flock: k < 6 ? 0 : 1, off: new THREE.Vector3((Math.random() - .5), (Math.random() - .5) * .3, (Math.random() - .5)) }));
    this.scene.add(this.birds);
  }
  update(dt, t) {
    U.time.value = t;
    for (let k = this.anims.length - 1; k >= 0; k--) { const a = this.anims[k]; a.t += dt; const p = Math.min(1, a.t / a.dur); a.fn(p < 1 ? 1 - Math.pow(1 - p, 3) : 1); if (p >= 1) this.anims.splice(k, 1); }
    if (this.maskDirty) this.updateMask();
    const m = this._m, q = this._q, e = this._e, v = this._v, s = this._sc;
    this.birdData.forEach((b, i) => {
      const ph = t * .16 + b.flock * 3.1, R = 6 + b.flock * 3;
      v.set(Math.cos(ph) * R + b.off.x, 2.3 + b.flock * .4 + b.off.y + Math.sin(t + i) * .06, Math.sin(ph) * R + b.off.z);
      q.setFromEuler(e.set(0, -ph, 0)); s.setScalar(.4); m.compose(v, q, s); this.birds.setMatrixAt(i, m);
    });
    this.birds.instanceMatrix.needsUpdate = true;
    this.particles.update(dt, t);
  }
}

/* ---------- particles: fire, sparks, smoke ---------- */
export class Particles {
  constructor(scene) {
    this.N = 900; this.emitters = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 3); this.dat = new Float32Array(this.N * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aDat', new THREE.BufferAttribute(this.dat, 4));
    this.p = Array.from({ length: this.N }, () => ({ life: 0 }));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uScale: { value: 300 } },
      vertexShader: `attribute vec4 aDat; uniform float uScale; varying vec4 vD; void main(){ vD = aDat; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aDat.y * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vD; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float soft = smoothstep(.5, .0, d); float life = vD.x; int k = int(vD.z + .5); vec4 col;
        if (k == 0) { vec3 fc = mix(vec3(4., 1.1, .25), vec3(6., 3.2, 1.), smoothstep(.5, 1., life)); col = vec4(fc, soft * smoothstep(0., .3, life)); }
        else if (k == 1) { col = vec4(vec3(5., 2.2, .6), smoothstep(.2, .0, d) * life); }
        else { float a = soft * .3 * smoothstep(0., .25, life) * smoothstep(1., .7, life); col = vec4(mix(vec3(.5, .48, .45), vec3(.78, .76, .72), 1. - life), a); }
        gl_FragColor = col; }`,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points); this.cur = 0;
  }
  add(pos, kind = 'fire', rate = 1) { const e = { pos: pos.clone(), kind, rate, acc: 0 }; this.emitters.push(e); return e; }
  remove(e) { this.emitters = this.emitters.filter(x => x !== e); }
  spawn(e) {
    const p = this.p[this.cur]; this.cur = (this.cur + 1) % this.N;
    p.kind = e.kind === 'fire' ? 0 : e.kind === 'ember' ? 1 : 2;
    p.x = e.pos.x + (Math.random() - .5) * .06; p.y = e.pos.y; p.z = e.pos.z + (Math.random() - .5) * .06;
    if (p.kind === 0) { p.vx = (Math.random() - .5) * .05; p.vy = .35 + Math.random() * .3; p.vz = (Math.random() - .5) * .05; p.max = .45 + Math.random() * .3; p.size = .09; }
    else if (p.kind === 1) { p.vx = (Math.random() - .5) * .2; p.vy = .5 + Math.random() * .5; p.vz = (Math.random() - .5) * .2; p.max = 1 + Math.random(); p.size = .025; }
    else { p.y += .15; p.vx = .05 + Math.random() * .05; p.vy = .22 + Math.random() * .12; p.vz = (Math.random() - .5) * .05; p.max = 3.5 + Math.random() * 2; p.size = .14; }
    p.life = p.max;
  }
  update(dt) {
    for (const e of this.emitters) { const rate = (e.kind === 'fire' ? 26 : e.kind === 'ember' ? 4 : 5) * e.rate; e.acc += dt * rate; while (e.acc >= 1) { e.acc--; this.spawn(e); } }
    for (let i = 0; i < this.N; i++) {
      const p = this.p[i], o = i * 3, d = i * 4;
      if (p.life > 0) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.kind === 2) p.vx += dt * .02;
        const lf = Math.max(0, p.life / p.max);
        this.pos[o] = p.x; this.pos[o + 1] = p.y; this.pos[o + 2] = p.z;
        this.dat[d] = lf; this.dat[d + 1] = p.kind === 2 ? p.size * (1 + (1 - lf) * 3) : p.size * (p.kind === 0 ? (.4 + lf * .8) : 1); this.dat[d + 2] = p.kind;
      } else { this.dat[d + 1] = 0; this.pos[o + 1] = -99; }
    }
    this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.aDat.needsUpdate = true;
  }
}

/* helper for simple grainy materials (people, special parts) */
export function detailMat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .85, metalness: o.metal ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc, emissive: o.emissive || 0, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.wind) addWind(m, o.wind);
  return m;
}
