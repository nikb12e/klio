/* Klio · World: terrain, water, clouds, vegetation, grass, birds and particles on the hex map. */
import * as THREE from 'three';
import { rtInject } from './rt.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIOMES } from './map.js';
import { rng, makeNoise, GLSL_NOISE, worldToHex, hexToWorld, SQ3, DIRS, clamp } from './util.js';
import { A, U, addWind, alphaFix } from './assets.js';
import { Animals } from './animals.js';
import { clumpMat, crownGeo, trunkGeo } from './foliage.js';
import { Grass } from './grass.js';
export { U };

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
    this.cityU = { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) }; this.cityN = { value: 0 };
    this.scene = scene; this.map = map; this.tier = quality; this.quality = quality.terrain >= 300 ? 'high' : 'low';
    this.R = map.R; this.E = map.R * 1.5 + 4.5; this.big = !!map.big;
    this.N = (this.big ? quality.terrainBig : quality.terrain) || 300;
    this.noise = makeNoise(map.seed + 17);
    this.revealVal = new Float32Array(map.tiles.length);
    this.anims = [];
  }
  async build(onP) {
    const t0 = performance.now(), ms = {};
    let last = performance.now(), base = 0, span = 0;
    this._y = async f => { if (performance.now() - last > 24) { if (onP) onP(Math.min(1, base + span * (f || 0))); await new Promise(r => setTimeout(r, 0)); last = performance.now(); } };
    const step = async (b, sp, fn) => { base = b; span = sp; if (onP) onP(b); await new Promise(r => setTimeout(r, 0)); last = performance.now(); await fn(); };
    await step(0, .45, () => this.buildHeight()); ms.h = performance.now() - t0;
    await step(.45, .12, () => this.buildHexTex()); ms.x = performance.now() - t0;
    await step(.57, .18, () => this.buildTerrain()); ms.t = performance.now() - t0;
    await step(.75, .03, () => { this.buildWater(); this.buildClouds(); });
    await step(.78, .2, () => this.buildFlora()); ms.f = performance.now() - t0;
    await step(.98, .02, () => { this.buildBirds(); try { this.animals = new Animals(this); } catch (e) { console.warn('animals', e); this.animals = null; } this.particles = new Particles(this.scene); });
    if (onP) onP(1);
    this._y = null; this.buildMs = ms;
  }
  async yieldTo(f) { if (this._y) await this._y(f); }

  async buildHeight() {
    const { map } = this, T = map.tiles, N = this.N, E = this.E, n = this.noise;
    const step = this.step = 2 * E / (N - 1);
    const H = this.H = new Float32Array(N * N);
    const W0 = this.W0 = new Float32Array(N * N * 4), W1 = this.W1 = new Float32Array(N * N * 4);
    const RD = new Float32Array(N * N).fill(99), rivers = map.rivers && map.rivers.length ? map.rivers : (map.river && map.river.length ? [map.river] : []);
    this.riverCurves = [];
    for (const rv of rivers) {
      const pts = rv.map(i => new THREE.Vector3(T[i].x, 0, T[i].z));
      if (pts.length > 1) { const last = pts[pts.length - 1], prev = pts[pts.length - 2]; pts.push(last.clone().add(last.clone().sub(prev).multiplyScalar(1.5))); }
      if (pts.length <= 2) continue;
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.riverCurves.push(curve);
      const rc = Math.ceil(.9 / step), sp = curve.getSpacedPoints(pts.length * 14), len = curve.getLength();
      sp.forEach((p, n) => {
        const fromSrc = n / (sp.length - 1) * len, add = map.big ? (1 - smooth(0, 2.4, fromSrc)) * .9 : 0;
        const ci = Math.round((p.x + E) / step), cj = Math.round((p.z + E) / step);
        for (let j = Math.max(0, cj - rc); j <= Math.min(N - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(N - 1, ci + rc); i++) {
          const dx = -E + i * step - p.x, dz = -E + j * step - p.z, d = Math.sqrt(dx * dx + dz * dz) + add, dd = d * d, k = j * N + i; if (dd < RD[k]) RD[k] = dd;
        }
      });
    }
    const sig2 = 2 * .6 * .6;
    for (let j = 0; j < N; j++) { if ((j & 3) === 0) await this.yieldTo(j / N); for (let i = 0; i < N; i++) {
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
      if (RD[k] < 1) {
        const md = Math.sqrt(RD[k]);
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
    } }
    for (const t of T) t.h = this.heightAt(t.x, t.z);
  }
  heightAt(x, z) {
    const N = this.N, E = this.E, s = this.step;
    const fx = clamp((x + E) / s, 0, N - 1.001), fz = clamp((z + E) / s, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = this.H;
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  flattenDisk(cx, cz, R) {
    if (!this.terrain || !this.H) return false;
    const N = this.N, E = this.E, s = this.step, H = this.H, R2 = R * 1.3, hs = [];
    for (let a = 0; a < 24; a++) for (const f of [0, .3, .55, .8]) { const x = cx + Math.cos(a / 24 * Math.PI * 2) * R * f, z = cz + Math.sin(a / 24 * Math.PI * 2) * R * f, h = this.heightAt(x, z); if (h > .05) hs.push(h); }
    if (hs.length < 10) return false;
    hs.sort((a, b) => a - b); const tgt = Math.max(.08, hs[Math.floor(hs.length * .5)]);
    const i0 = Math.max(0, Math.floor((cx - R2 + E) / s)), i1 = Math.min(N - 1, Math.ceil((cx + R2 + E) / s)), j0 = Math.max(0, Math.floor((cz - R2 + E) / s)), j1 = Math.min(N - 1, Math.ceil((cz + R2 + E) / s));
    const pos = this.terrain.geometry.attributes.position; let ch = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = -E + i * s, z = -E + j * s, d = Math.hypot(x - cx, z - cz); if (d > R2) continue;
      const k = j * N + i, h = H[k]; if (h < .04) continue;
      const f = 1 - smooth(R * .86, R2, d); if (f <= 0) continue;
      const nh = Math.max(.05, h + (tgt - h) * f * .95); if (Math.abs(nh - h) < 1e-4) continue;
      H[k] = nh; pos.setY(k, nh); ch++;
    }
    if (!ch) return false;
    pos.needsUpdate = true; this.terrain.geometry.computeVertexNormals(); this.terrain.geometry.computeBoundingSphere();
    if (this.heightTex) { const d = this.heightTex.image.data, S = this.heightTex.image.width;
      const a0 = Math.max(0, Math.floor((cx - R2 + E) / (2 * E) * S)), a1 = Math.min(S - 1, Math.ceil((cx + R2 + E) / (2 * E) * S)), b0 = Math.max(0, Math.floor((cz - R2 + E) / (2 * E) * S)), b1 = Math.min(S - 1, Math.ceil((cz + R2 + E) / (2 * E) * S));
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = -E + (i + .5) / S * 2 * E, z = -E + (j + .5) / S * 2 * E; d[(j * S + i) * 4] = Math.round(clamp((this.heightAt(x, z) + 2.5) / 5, 0, 1) * 255); }
      this.heightTex.needsUpdate = true; }
    for (const t of this.map.tiles) if (Math.hypot(t.x - cx, t.z - cz) < R2 + .6) t.h = this.heightAt(t.x, t.z);
    return true;
  }
  slopeAt(x, z) { const e = .12; const dx = this.heightAt(x + e, z) - this.heightAt(x - e, z), dz = this.heightAt(x, z + e) - this.heightAt(x, z - e); return Math.hypot(dx, dz) / (2 * e); }

  async buildHexTex() {
    const D = this.D = 2 * this.R + 1;
    this.hexData = new Uint8Array(D * D * 4);
    this.hexTex = new THREE.DataTexture(this.hexData, D, D, THREE.RGBAFormat);
    this.hexTex.magFilter = this.hexTex.minFilter = THREE.NearestFilter; this.hexTex.needsUpdate = true;
    const M = this.M = this.big ? 384 : 192, E = this.E;
    this.maskData = new Uint8Array(M * M).fill(255);
    this.maskTex = new THREE.DataTexture(this.maskData, M, M, THREE.RedFormat);
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.LinearFilter; this.maskTex.needsUpdate = true;
    this.maskMap = new Int32Array(M * M * 3);
    for (let j = 0, p = 0; j < M; j++) { if ((j & 7) === 0) await this.yieldTo(j / M * .8); for (let i = 0; i < M; i++, p += 3) {
      const x = -E + (i + .5) / M * 2 * E, z = -E + (j + .5) / M * 2 * E;
      const [q, r] = worldToHex(x, z); const [cx, cz] = hexToWorld(q, r);
      const lx = x - cx, lz = z - cz;
      let best = 0, bd = -9;
      for (let d = 0; d < 6; d++) { const [wx, wz] = hexToWorld(DIRS[d][0], DIRS[d][1]); const dd = (lx * wx + lz * wz) / SQ3; if (dd > bd) { bd = dd; best = d; } }
      this.maskMap[p] = this.map.idx.get(q + ',' + r) ?? -1;
      this.maskMap[p + 1] = this.map.idx.get((q + DIRS[best][0]) + ',' + (r + DIRS[best][1])) ?? -1;
      this.maskMap[p + 2] = Math.round((.866 - bd) * 1000);
    } }
    const nT = this.map.tiles.length, mm = this.maskMap, cnt = new Int32Array(nT + 1);
    for (let p = 0; p < mm.length; p += 3) { if (mm[p] >= 0) cnt[mm[p] + 1]++; if (mm[p + 1] >= 0 && mm[p + 1] !== mm[p]) cnt[mm[p + 1] + 1]++; }
    for (let i = 0; i < nT; i++) cnt[i + 1] += cnt[i];
    const fill = cnt.slice(0, nT), px = new Int32Array(cnt[nT]);
    for (let p = 0, k = 0; p < mm.length; p += 3, k++) { if (mm[p] >= 0) px[fill[mm[p]]++] = k; if (mm[p + 1] >= 0 && mm[p + 1] !== mm[p]) px[fill[mm[p + 1]]++] = k; }
    this.pixOff = cnt; this.pixIdx = px; this.maskTiles = null;
    this.maskDirty = true;
  }
  markMask(i) { if (this.maskTiles) this.maskTiles.add(i); this.maskDirty = true; }
  setHex(i, ch, v) { const t = this.map.tiles[i]; this.hexData[((t.r + this.R) * this.D + (t.q + this.R)) * 4 + ch] = v; this.hexTex.needsUpdate = true; }
  updateMask() {
    const mm = this.maskMap, rv = this.revealVal, md = this.maskData;
    const px = k => { const p = k * 3, s = mm[p] >= 0 ? rv[mm[p]] : 0, nb = mm[p + 1] >= 0 ? rv[mm[p + 1]] : 0, e = mm[p + 2] / 1000;
      const v = (s + nb) / 2 + (s - nb) / 2 * clamp(e / .35, 0, 1); md[k] = Math.round(clamp(1 - v, 0, 1) * 255); };
    const set = this.maskTiles;
    if (!set || !this.pixIdx || set.size > this.map.tiles.length / 6) { for (let k = 0; k < md.length; k++) px(k); }
    else for (const i of set) for (let a = this.pixOff[i], b = this.pixOff[i + 1]; a < b; a++) px(this.pixIdx[a]);
    this.maskTiles = new Set();
    this.maskTex.needsUpdate = true; this.maskDirty = false;
  }

  async buildTerrain() {
    const N = this.N, E = this.E;
    const g = new THREE.PlaneGeometry(2 * E, 2 * E, N - 1, N - 1); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, this.H[k]);
    g.setAttribute('aW0', new THREE.BufferAttribute(this.W0, 4)); g.setAttribute('aW1', new THREE.BufferAttribute(this.W1, 4));
    g.computeVertexNormals(); g.deleteAttribute('uv');
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .5 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tA: { value: A.arrays.albedo }, tN: { value: A.arrays.normal }, tHex: { value: this.hexTex }, uR: { value: this.R }, uTime: U.time, uCity: this.cityU, uNC: this.cityN });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aW0; attribute vec4 aW1; varying vec4 vW0; varying vec4 vW1; varying vec3 vWP; varying vec3 vWN;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vW0 = aW0; vW1 = aW1; vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray tA, tN; uniform sampler2D tHex; uniform int uR; uniform float uTime; uniform vec4 uCity[16]; uniform int uNC;
        varying vec4 vW0; varying vec4 vW1; varying vec3 vWP; varying vec3 vWN;
        ${GLSL_NOISE}
        vec3 tAlb; vec3 tNrm; float tRgh; vec3 tEm; float cloudF = 1.;
        float scl(int i){ return i == 0 ? .42 : i == 1 ? .38 : i == 2 ? .3 : i == 3 ? .28 : i == 4 ? .3 : i == 5 ? .2 : i == 6 ? .3 : i == 7 ? .4 : i == 8 ? .62 : .36; }
        float rgh(int i){ return i == 2 ? .9 : i == 4 ? .84 : i == 6 ? .5 : i == 8 ? .78 : .96; }

        vec4 nAt(int i, vec2 uv){ return texture(tN, vec3(uv * scl(i), float(i))); }
        vec4 nTri(int i, vec3 p, vec3 b){ float s = scl(i); vec4 nx = texture(tN, vec3(p.zy * s, float(i))), ny = texture(tN, vec3(p.xz * s, float(i))), nz = texture(tN, vec3(p.xy * s, float(i)));
          vec2 r = (nx.rg * 2. - 1.) * b.x + (nz.rg * 2. - 1.) * b.z + (ny.rg * 2. - 1.) * b.y; return vec4(r * .5 + .5, nx.b * b.x + ny.b * b.y + nz.b * b.z, 1.); }

        vec3 aAt(int i, vec2 uv, float mv){ float s = scl(i); vec3 a = texture(tA, vec3(uv * s, float(i))).rgb, a2 = texture(tA, vec3(uv * s * .29 + .37, float(i))).rgb; return mix(a, a2, mv * .45); }
        vec3 aTri(int i, vec3 p, vec3 b){ float s = scl(i); return texture(tA, vec3(p.zy * s, float(i))).rgb * b.x + texture(tA, vec3(p.xz * s, float(i))).rgb * b.y + texture(tA, vec3(p.xy * s, float(i))).rgb * b.z; }
        vec2 hexAx(vec2 p){ float q = .57735027 * p.x - p.y / 3., r = .66666667 * p.y; vec3 c = vec3(q, -q - r, r); vec3 rc = floor(c + .5); vec3 d = abs(rc - c);
          if (d.x > d.y && d.x > d.z) rc.x = -rc.y - rc.z; else if (d.y > d.z) rc.y = -rc.x - rc.z; else rc.z = -rc.x - rc.y; return rc.xz; }
        vec4 hexAt(vec2 ax){ ivec2 c = ivec2(ax) + uR; if (c.x < 0 || c.y < 0 || c.x > 2 * uR || c.y > 2 * uR) return vec4(0.); return texelFetch(tHex, c, 0); }

        vec3 pal(float v){
          if (v > .98) return vec3(1., .72, .26);
          int s = int(floor((v * 255. - 40.) / 16. + .5));
          return s == 0 ? vec3(.2, .86, .82) : s == 1 ? vec3(.7, .46, 1.) : s == 2 ? vec3(1., .46, .78) : s == 3 ? vec3(.74, 1., .3) : s == 4 ? vec3(.4, .95, .5) : s == 5 ? vec3(.95, .95, .98)
            : s == 6 ? vec3(1., .5, .14) : s == 7 ? vec3(1., .35, .3) : s == 8 ? vec3(.38, .42, 1.) : s == 9 ? vec3(.82, .2, .42) : s == 10 ? vec3(.35, .65, 1.) : vec3(.98, .95, .4);
        }

        float caus(vec2 p, float t){ float a = kvn(vec3(p * 2.6, t * .35)), b = kvn(vec3(p * 3.7 + 7.3, t * .42 + 3.)); return pow(1. - abs(a - b), 9.); }`)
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
          vec3 bT = pow(abs(N0), vec3(4.)); bT /= (bT.x + bT.y + bT.z);
          float W[8]; W[0] = w0 / tot; W[1] = w1 / tot; W[2] = w2 / tot; W[3] = w3 / tot; W[4] = w4 / tot; W[5] = w5 / tot; W[6] = w6 / tot; W[7] = w7 / tot;
          vec4 NN[8]; float mxh = -9.;
          for (int i = 0; i < 8; i++) { NN[i] = vec4(.5, .5, 0., -9.); if (W[i] < .004) continue; NN[i] = i == 4 ? nTri(4, vWP, bT) : nAt(i, uv); NN[i].a = NN[i].b * (i == 5 ? .3 : .5) + W[i]; mxh = max(mxh, NN[i].a); }
          float ws = 0.;
          for (int i = 0; i < 8; i++) { W[i] = max(NN[i].a - mxh + .22, 0.); ws += W[i]; }
          float mixN = kvn(vec3(uv * .35, 1.)), wu = 0., hb = 0.;
          for (int i = 0; i < 8; i++) hb += NN[i].b * max(NN[i].a - mxh + .22, 0.) / max(ws, 1e-4);

          vec3 Vt = normalize(cameraPosition - vWP); vec2 uvP = uv + Vt.xz / max(Vt.y, .35) * (hb - .5) * .028;
          for (int i = 0; i < 8; i++) { float w = W[i] / max(ws, 1e-4); W[i] = w; if (w < .01) continue;
            tAlb += (i == 4 ? aTri(4, vWP, bT) : aAt(i, uvP, mixN)) * w; tNrm += vec3(NN[i].rg * 2. - 1., 0.) * w; tRgh += rgh(i) * w; wu += w; }
          tAlb /= max(wu, 1e-4); tNrm /= max(wu, 1e-4); tRgh /= max(wu, 1e-4);
          float gr = W[0];
          tAlb = mix(tAlb, tAlb * vec3(.82, 1.12, .66) * 1.12, gr * .7);
          tAlb = mix(tAlb, tAlb * vec3(.78, 1.18, .7), vW1.z * gr * .6);
          tAlb *= .82 + .36 * macro;

          { float cmx = 0., cw = 0., fmx = 0., rdx = 0.; vec3 crop = vec3(0.);
            for (int c = 0; c < 16; c++) { if (c >= uNC) break; vec4 C = uCity[c]; vec2 dv = vWP.xz - C.xy; float rr = length(dv);
              if (rr > C.z + 2.2) continue;
              float cm = 1. - smoothstep(C.z * .62, C.z, rr + (macro - .5) * .18 * (1. + C.z * .25));


              if (C.z > 1.5) { float pl = 1. - smoothstep(.2, .32, rr / C.z), pt = smoothstep(.52, .8, kvn(vec3(vWP.xz * 1.7, 7.)) * .65 + macro * .35) * .6; cm *= max(pl, pt); }
              if (cm > cmx) { cmx = cm; cw = C.w; }
              if (C.z > 1.5 && C.w > .5) { float ang = atan(dv.y, dv.x), kk = floor(ang / 1.0472 + .5), dl = abs(sin(ang - kk * 1.0472)) * rr;
                float rd = (1. - smoothstep(.05, .1, dl)) * smoothstep(.55, .8, rr);
                if (C.z > 2.8) rd = max(rd, (1. - smoothstep(.04, .08, abs(rr - C.z * .62))) * smoothstep(.75, .95, rr));
                rdx = max(rdx, rd * cm); }
              if (C.w > 1.5) {
                float ring = smoothstep(C.z * 1.02, C.z * 1.02 + .1, rr) * (1. - smoothstep(C.z + .9, C.z + 1.8, rr + (macro - .5) * .5));
                float sec = floor((atan(dv.y, dv.x) + 3.1416) / 6.2832 * (9. + C.z * 2.)), hh = fract(sin(sec * 12.9898 + float(c) * 7.31 + 4.1) * 43758.5);
                vec2 sd = vec2(cos(hh * 6.28), sin(hh * 6.28));
                float stripe = smoothstep(.3, .7, abs(fract(dot(vWP.xz, sd) * 7.) - .5) * 2.);
                float fm = ring * smoothstep(.86, .95, N0.y) * smoothstep(-.02, .06, vWP.y) * step(.22, hh);
                if (fm > fmx) { fmx = fm; crop = mix(vec3(.66, .56, .26), vec3(.34, .44, .17), step(.55, hh)) * (.8 + .32 * stripe); } } }
            if (fmx > 0.) tAlb = mix(tAlb, crop * (.9 + .2 * macro), fmx * .88);
            if (cmx > 0.) { vec3 dg = mix(texture(tA, vec3(vWP.xz * scl(9), 9.)).rgb, texture(tA, vec3(vWP.xz * scl(3) * 1.3, 3.)).rgb, .35), cg = cw > 2.5 ? mix(dg, texture(tA, vec3(vWP.xz * scl(8), 8.)).rgb * vec3(.92, .9, .86), .55) : dg * (cw > .5 ? vec3(.95, .9, .82) : vec3(.9, .86, .78));
              tAlb = mix(tAlb, cg * (.85 + .3 * macro), cmx * .88); tRgh = mix(tRgh, .95, cmx); }
            if (rdx > 0.) { vec3 rc = cw > 2.5 ? texture(tA, vec3(vWP.xz * scl(8) * 1.25, 8.)).rgb * vec3(.82, .8, .76) : texture(tA, vec3(vWP.xz * scl(7) * 1.5, 7.)).rgb * vec3(.8, .72, .6);
              tAlb = mix(tAlb, rc * (.9 + .2 * macro), rdx * .85); } }

          float wl = .035 + .025 * sin(uTime * 1.1 + vWP.x * 1.7 + vWP.z * 1.3) + (macro - .5) * .04;
          float wet = (1. - smoothstep(wl - .01, wl + .05, vWP.y)) * smoothstep(-.3, .0, vWP.y);
          tAlb *= 1. - wet * .32; tRgh = mix(tRgh, .28, wet * .8);
          if (vWP.y < .01) { float dd = clamp(-vWP.y, 0., 1.); float cs = caus(vWP.xz, uTime) * (1. - smoothstep(.0, .7, dd)) * smoothstep(-.02, .06, -vWP.y);
            tEm += vec3(.55, .8, .7) * cs * .22; tAlb += vec3(.35, .5, .45) * cs * .25; }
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
            vec3 pc = pal(own);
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
      rtInject(sh);
    };
    this.terrain = new THREE.Mesh(g, m);
    this.terrain.receiveShadow = true; this.terrain.castShadow = true;
    this.scene.add(this.terrain);
    const S = this.big ? 512 : 256, d = new Uint8Array(S * S * 4), tiA = new Int32Array(S * S).fill(-1);
    for (let j = 0; j < S; j++) { if ((j & 7) === 0) await this.yieldTo(.3 + j / S * .6); for (let i = 0; i < S; i++) {
      const x = -E + (i + .5) / S * 2 * E, z = -E + (j + .5) / S * 2 * E, k = (j * S + i) * 4;
      d[k] = Math.round(clamp((this.heightAt(x, z) + 2.5) / 5, 0, 1) * 255); d[k + 3] = 255;
      const [hq, hr] = worldToHex(x, z), ti = this.map.idx.get(hq + ',' + hr); d[k + 1] = ti == null || this.map.tiles[ti].b === 'morje' ? 255 : 0; if (ti != null) tiA[j * S + i] = ti;
      d[k + 2] = 128; d[k + 3] = 128;
    } }
    const best = new Float32Array(S * S).fill(9), cell = 2 * E / S, rc = Math.ceil(.85 / cell);
    for (const curve of this.riverCurves || []) {
      const n = Math.max(8, Math.round(curve.getLength() * 6));
      for (let p = 0; p <= n; p++) {
        const u = p / n, pt = curve.getPointAt(u), tg = curve.getTangentAt(u), ci = Math.floor((pt.x + E) / cell), cj = Math.floor((pt.z + E) / cell);
        for (let j = Math.max(0, cj - rc); j <= Math.min(S - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(S - 1, ci + rc); i++) {
          const x = -E + (i + .5) * cell, z = -E + (j + .5) * cell, dd = (x - pt.x) ** 2 + (z - pt.z) ** 2, q = j * S + i;
          if (dd < best[q] && dd < .72) { best[q] = dd; const k = q * 4, f = Math.min(1, u * 8) * Math.min(1, (1 - u) * 6 + .25); d[k + 2] = Math.round(128 + tg.x * 120 * f); d[k + 3] = Math.round(128 + tg.z * 120 * f); }
        }
      }
    }
    this.heightTex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); this.heightTex.magFilter = this.heightTex.minFilter = THREE.LinearFilter; this.heightTex.needsUpdate = true;
    U.hTex.value = this.heightTex; U.hE.value = E;
    const GD = { travnik: 1, ravnica: .85, gozd: .5, hrib: .62, obala: .12, puscava: .04 }, gd = this.grassDens = new Uint8Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = j * S + i, ti = tiA[q]; if (ti < 0) continue;
      let v = GD[this.map.tiles[ti].b] || 0; if (!v) continue;
      const h = d[q * 4] / 255 * 5 - 2.5; if (h < .075) continue;
      const hx = (d[(j * S + Math.min(i + 1, S - 1)) * 4] - d[(j * S + Math.max(i - 1, 0)) * 4]) / 255 * 5 / (2 * cell), hz = (d[(Math.min(j + 1, S - 1) * S + i) * 4] - d[(Math.max(j - 1, 0) * S + i) * 4]) / 255 * 5 / (2 * cell);
      v *= 1 - clamp((Math.hypot(hx, hz) - .45) / .4, 0, 1); gd[q] = Math.round(v * 255); }
  }
  grassClear(x, z, rad) { if (this.grass) this.grass.clear(x, z, rad); else (this._gq = this._gq || []).push([x, z, rad]); }

  buildWater() {
    const E = this.E;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: U.time, uSun: U.sunDir, uH: { value: this.heightTex }, uE: { value: E }, uNrm: { value: A.tex.water }, uSky: { value: A.hdr }, tRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, uRefOn: { value: 0 }, uFogC: U.fogCol, uFogD: U.fogD,
        uDeep: { value: new THREE.Color(0x06293a) }, uShallow: { value: new THREE.Color(0x1d7d82) }, uSunCol: { value: new THREE.Color(1, .92, .78) } },
      vertexShader: `uniform mat4 uRM; varying vec3 vW; varying vec4 vRU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vRU = uRM * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uE, uRefOn, uFogD; uniform vec3 uSun, uDeep, uShallow, uSunCol, uFogC; uniform sampler2D uH, uNrm, uSky, tRefl; varying vec3 vW; varying vec4 vRU;
        ${GLSL_NOISE}
        vec3 sky(vec3 d){ vec2 uv = vec2(atan(d.z, d.x) * .1591549 + .5, asin(clamp(d.y, -1., 1.)) * .3183099 + .5); return texture2D(uSky, uv).rgb; }
        void main(){
          vec2 uv = (vW.xz + uE) / (2. * uE);
          vec4 hh = texture2D(uH, uv); float th = hh.r * 5. - 2.5, sea = hh.g;
          if (th > .03) discard;
          float depth = max(0., -th);
          vec3 n1 = texture2D(uNrm, vW.xz * .09 + vec2(uTime * .012, uTime * .008)).rgb * 2. - 1.;
          vec3 n2 = texture2D(uNrm, vW.xz * .23 - vec2(uTime * .018, -uTime * .011)).rgb * 2. - 1.;

          vec2 fl = hh.ba * 2. - 1.; float fs = clamp(length(fl) * 1.15, 0., 1.);
          if (fs > .02) {
            float p0 = fract(uTime * .22), p1 = fract(uTime * .22 + .5), wv = abs(p0 * 2. - 1.);
            vec3 f0 = texture2D(uNrm, vW.xz * .32 - fl * p0 * .9).rgb * 2. - 1., f1 = texture2D(uNrm, vW.xz * .32 - fl * p1 * .9 + .37).rgb * 2. - 1.;
            vec3 ff = mix(f0, f1, wv) * 1.4; n1 = mix(n1, ff, fs); n2 = mix(n2, ff * .6, fs);
          }
          vec3 N = normalize(vec3(n1.x + n2.x, 6., n1.y + n2.y));
          vec3 V = normalize(cameraPosition - vW);
          float fres = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          vec3 refl = sky(R) * .9;

          if (uRefOn > .5) { vec4 ru = vRU; ru.xy += (n1.xy + n2.xy) * .022 * ru.w * (1. + fs); refl = texture2DProj(tRefl, ru).rgb; fres = .05 + .95 * pow(1. - max(dot(N, V), 0.), 4.); }
          float spec = pow(max(dot(R, uSun), 0.), 900.) * 5. + pow(max(dot(R, uSun), 0.), 80.) * .12;
          vec3 body = mix(uShallow, uDeep, smoothstep(.0, 1.1, depth)) * (.55 + .45 * max(uSun.y, 0.));
          body = mix(body, vec3(.07, .32, .3), (1. - smoothstep(.12, .45, depth)) * .45);

          body = mix(vec3(.05, .24, .22) * (.6 + .4 * max(uSun.y, 0.)), body, sea);
          vec3 col = mix(body, refl, clamp(fres, 0., .85) * mix(.45, 1., smoothstep(.1, .5, depth)) * mix(.55, 1., sea)) + uSunCol * spec;
          float fn = kvn(vec3(vW.xz * 7., uTime * .5));
          float foam = (1. - smoothstep(.0, mix(.03, .07, sea), depth)) * smoothstep(.35, .75, fn + .3 * sin(uTime * 1.7 + depth * 70.)) * mix(.3, 1., sea);

          float band = sin(depth * 46. - uTime * 2.2 + kvn(vec3(vW.xz * 1.3, uTime * .2)) * 4.);
          foam = max(foam, sea * smoothstep(.82, .97, band) * (1. - smoothstep(.04, .3, depth)) * smoothstep(.0, .015, depth) * smoothstep(.3, .6, fn + .2) * .85);
          if (fs > .02) foam = max(foam, fs * smoothstep(.72, .95, kvn(vec3((vW.xz - fl * uTime * .55) * vec2(5.5), uTime * .15))) * .32);
          col = mix(col, vec3(.92, .95, .94), foam * .8);
          col += vec3(.7, .9, .85) * pow(1. - abs(kvn(vec3(vW.xz * 5., uTime * .45)) * 2. - 1.), 7.) * (1. - smoothstep(.05, .45, depth)) * mix(.12, .3, sea);
          { float fd = length(cameraPosition - vW); col = mix(col, uFogC, 1. - exp(-uFogD * fd * (.32 + .68 * exp(-max(vW.y + .15, 0.) * 1.1)))); }
          float a = max(mix(.35, .96, smoothstep(.0, .5, depth)), foam * .9);
          gl_FragColor = vec4(col, a);
        }`,
    });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(2 * E, 2 * E, 1, 1).rotateX(-Math.PI / 2), m);
    this.water.position.y = -.01; this.water.renderOrder = 2; this.scene.add(this.water);
    if (this.tier.refl) this.setupReflection(m);
  }
  setupReflection(m) {
    const rt = this.reflRT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: this.tier.samples ? 2 : 0 });
    m.uniforms.tRefl.value = rt.texture; m.uniforms.uRefOn.value = 1;
    const cam = new THREE.PerspectiveCamera(), N = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(0, -.01, 0), cw = new THREE.Vector3(), view = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(),
      rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), TM = m.uniforms.uRM.value;
    this.reflPending = true;
    this.water.onBeforeRender = (renderer, scene, camera) => {
      if (!this.reflPending || camera.isOrthographicCamera) return; this.reflPending = false;
      cw.setFromMatrixPosition(camera.matrixWorld); if (cw.y < P.y + .02) return;
      view.subVectors(P, cw).reflect(N).negate().add(P);
      rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cw);
      tgt.subVectors(P, look).reflect(N).negate().add(P);
      cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); cam.lookAt(tgt);
      cam.far = camera.far; cam.near = camera.near; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
      TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); TM.multiply(cam.projectionMatrix); TM.multiply(cam.matrixWorldInverse); TM.multiply(this.water.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(N, P); plane.applyMatrix4(cam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pm = cam.projectionMatrix;
      q.x = (Math.sign(clip.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(clip.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
      clip.multiplyScalar(2 / clip.dot(q)); pm.elements[2] = clip.x; pm.elements[6] = clip.y; pm.elements[10] = clip.z + 1; pm.elements[14] = clip.w;
      const prev = renderer.getRenderTarget(), sau = renderer.shadowMap.autoUpdate;
      this.water.visible = false; if (this.grassMat) this.grassMat.visible = false;
      renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.state.buffers.depth.setMask(true); renderer.clear(); renderer.render(scene, cam);
      renderer.shadowMap.autoUpdate = sau; renderer.setRenderTarget(prev);
      this.water.visible = true; if (this.grassMat) this.grassMat.visible = true;
    };
  }
  resizeRefl(w, h) { if (this.reflRT) this.reflRT.setSize(Math.max(256, Math.round(w * .5)), Math.max(256, Math.round(h * .5))); }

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
  flowerGeo(seed) {
    const r = rng(seed), stems = [], heads = [];
    for (let k = 0; k < 6; k++) {
      const h = .024 + r() * .02, x = (r() - .5) * .09, z = (r() - .5) * .09;
      const st = new THREE.PlaneGeometry(.0025, h, 1, 2); st.translate(0, h / 2, 0); st.rotateY(r() * 3); st.translate(x, 0, z); st.deleteAttribute('uv'); stems.push(st);
      const hd = new THREE.CircleGeometry(.0055 + r() * .003, 5); hd.rotateX(-Math.PI / 2 + (r() - .5) * .6); hd.translate(x, h, z); hd.deleteAttribute('uv'); heads.push(hd);
    }
    return { stems: mergeGeometries(stems), heads: mergeGeometries(heads) };
  }
  async buildFlora() {
    const T = this.map.tiles, r = rng(this.map.seed + 3);
    const q = this.tier.flora, fd = this.big ? .5 : 1;
    const list = {};
    const add = (k, t, x, z, s) => (list[k] = list[k] || []).push({ t: t.i, x, z, y: this.heightAt(x, z), s, ry: r() * 6.28 });
    const rnd = (t, rad) => { const a = r() * 6.28, d = Math.sqrt(r()) * rad; return [t.x + Math.cos(a) * d, t.z + Math.sin(a) * d]; };
    const TV = ['tree', 'tree1', 'tree3'];
    for (const t of T) {
      if ((t.i & 31) === 0) await this.yieldTo(t.i / T.length * .5);
      const B = t.b, tk = () => TV[(r() * 3) | 0];
      const tryAdd = (k, n, rad, s0, s1, max = .7) => { if (k === 'shrub' || k === 'fern') n *= 2; for (let i = 0; i < n; i++) { const [x, z] = rnd(t, rad); if (this.slopeAt(x, z) < max && this.heightAt(x, z) > .06) add(k, t, x, z, s0 + r() * (s1 - s0)); } };
      if (B === 'travnik' || B === 'ravnica') { const n = Math.round((B === 'travnik' ? 3 : 2) * q); for (let f = 0; f < n; f++) tryAdd(['flowerA', 'flowerB', 'flowerC'][(r() * 3) | 0], 1, .88, .8, 1.25, .6); }
      if (B === 'gozd') { tryAdd('pine', Math.round(6 * q + 1), .82, .8, 1.25); for (let n = Math.round(.8 * q + .4); n > 0; n--) tryAdd(tk(), 1, .8, .85, 1.15); tryAdd('shrub', Math.round(3 * fd), .85, .7, 1.2); tryAdd('fern', Math.round(4 * fd), .85, .6, 1); if (r() > .6) tryAdd('mossrock', 1, .8, .7, 1.2); }
      else if (B === 'travnik') { if (r() > .72) tryAdd(tk(), 1, .75, .85, 1.1); tryAdd('shrub', Math.round(2 * fd), .85, .6, 1); if (r() > .5) tryAdd('pine', 1, .8, .7, 1); if (r() > .85) tryAdd('rock', 1, .8, .5, .9); }
      else if (B === 'ravnica') { tryAdd('shrub', 1, .8, .6, .9); if (r() > .55) tryAdd(tk(), 1, .75, .8, 1); }
      else if (B === 'hrib') { if (r() > .72) tryAdd('crag', 1, .6, .75, 1.15, 2); tryAdd('rock', 2, .85, .7, 1.5, 1.4); tryAdd('stone', Math.round(2 * fd), .85, .7, 1.3, 1.4); if (r() > .4) tryAdd('pine', 2, .8, .7, 1.05, 1); tryAdd('shrub', Math.round(2 * fd), .85, .5, .9, 1); }
      else if (B === 'gora') { if (r() > .35) tryAdd('cliff', 1, .4, .85, 1.3, 4); tryAdd('boulder', 2, .8, .7, 1.3, 3); tryAdd('rock', Math.round(3 * fd + .4), .85, .9, 1.8, 3); if (r() > .5) tryAdd('pine', 1, .7, .6, .9, .9); }
      else if (B === 'puscava') { if (r() > .35) tryAdd('quiver', 1, .7, .8, 1.2); tryAdd('rock', 2, .85, .6, 1.2); tryAdd('shrub', 1, .8, .5, .8); }
      else if (B === 'obala') { if (r() > .5 && t.nb.some(j => T[j].b === 'morje')) tryAdd('coast', 1, .75, .8, 1.35, 2); tryAdd('stone', 2, .85, .6, 1.2); if (r() > .6) tryAdd('shrub', 1, .7, .5, .8); }
    }
    const grassN = this.tier.gg ? 0 : (this.big ? this.tier.grassBig : this.tier.grass) || 0, gl = [];
    for (let k = 0, tries = 0; k < grassN && tries < grassN * 4; tries++) {
      const t = T[(r() * T.length) | 0]; if (!['travnik', 'ravnica', 'gozd', 'hrib'].includes(t.b)) continue;
      const [x, z] = rnd(t, .95); const y = this.heightAt(x, z); if (y < .07 || this.slopeAt(x, z) > .6) continue;
      const [hq, hr] = worldToHex(x, z);
      gl.push({ t: this.map.idx.get(hq + ',' + hr) ?? t.i, x, z, y, s: .7 + r() * .6, ry: r() * 6.28, grass: true }); k++;
    }
    list.grass = gl;
    const fromModel = (name, height, byMax) => { const M = A.models[name]; const sc = height / (byMax ? Math.max(M.size.x, M.size.y, M.size.z) : M.h); return M.parts.map(p => ({ geo: p.geo.clone().scale(sc, sc, sc), mat: p.mat })); };
    const kinds = {
      tree: fromModel('island_tree_02', 1.6), tree1: fromModel('island_tree_01', 1.75), tree3: fromModel('island_tree_03', 1.35),
      cliff: fromModel('mountainside', 1.05), crag: fromModel('rock_face_01', .55, true), coast: fromModel('coast_rocks_01', .95, true), quiver: fromModel('quiver_tree_02', 1.2), shrub: fromModel('shrub_02', .15), fern: fromModel('fern_02', .075),
      rock: fromModel('rock_09', .3, true), stone: fromModel('stone_01', .28, true), boulder: fromModel('namaqualand_boulder_02', .75, true), mossrock: fromModel('rock_moss_set_01', .4, true),
      stump: fromModel('tree_stump_01', .06, true), deadtree: fromModel('dead_tree_trunk_02', .7, true),
    };
    const pg = this.pineGeo();
    const bt = A.tex.bark_brown_02.d.clone(); bt.repeat.set(1, 3); bt.needsUpdate = true;
    const barkMat = new THREE.MeshStandardMaterial({ map: bt, normalMap: A.tex.bark_brown_02.n, roughness: .95 });
    const firMat = new THREE.MeshStandardMaterial({ map: A.tex.fir, alphaTest: .5, side: THREE.DoubleSide, roughness: .85, color: 0x96ab86 });
    addWind(firMat, .05); alphaFix(firMat);
    kinds.pine = [{ geo: pg.trunk, mat: barkMat }, { geo: pg.cards, mat: firMat }];
    if (this.big) {
      const crownMat = clumpMat();
      for (const [k, sc, sd] of [['tree', 1, 3], ['tree1', 1.1, 7], ['tree3', .85, 11]]) {
        const cr = crownGeo(sd, .5, new THREE.Vector3(0, 1.1, 0), 24).scale(sc, sc, sc), tr = trunkGeo(sd, .86, .07, 4).scale(sc, sc, sc);
        kinds[k] = [...kinds[k].map(p => ({ ...p, hi: true })), { geo: tr, mat: barkMat, lo: true }, { geo: cr, mat: crownMat, lo: true }];
      }
    }
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4e6a2a, roughness: .9, side: THREE.DoubleSide }); addWind(stemMat, .35);
    const fl = (col, seed) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: .7, emissive: col, emissiveIntensity: .08, side: THREE.DoubleSide }); addWind(m, .35); const g = this.flowerGeo(seed); return [{ geo: g.stems, mat: stemMat, noShadow: true }, { geo: g.heads, mat: m, noShadow: true }]; };
    kinds.flowerA = fl(0xf4f1e6, 11); kinds.flowerB = fl(0xf2c94c, 12); kinds.flowerC = fl(0xb58ad8, 13);
    const blades = [], gr = rng(9);
    for (let k = 0; k < 7; k++) {
      const h = .03 + gr() * .028, b = new THREE.PlaneGeometry(.006, h, 1, 3); const p = b.attributes.position;
      for (let v = 0; v < p.count; v++) { const yy = p.getY(v) + h / 2; p.setX(v, p.getX(v) * (1 - yy / h)); p.setY(v, yy); p.setZ(v, yy * yy * 6); }
      b.rotateY(gr() * 6.28); b.translate((gr() - .5) * .05, 0, (gr() - .5) * .05);
      const c = new Float32Array(p.count * 3); for (let v = 0; v < p.count; v++) { const col = new THREE.Color(0x3e5a1e).lerp(new THREE.Color(0xa8b45a), p.getY(v) / h * .9); c.set([col.r, col.g, col.b], v * 3); }
      b.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.deleteAttribute('uv'); b.computeVertexNormals(); blades.push(b);
    }
    const grassMat = this.grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 }); grassMat.userData.noRT = true;
    addWind(grassMat, .5);
    kinds.grass = [{ geo: mergeGeometries(blades), mat: grassMat, noShadow: true }];
    this.floraByTile = new Map();
    const m4 = this._m = new THREE.Matrix4(), qq = this._q = new THREE.Quaternion(), e = this._e = new THREE.Euler(), v = this._v = new THREE.Vector3(), sc = this._sc = new THREE.Vector3();
    const E = this.E, C = this.big ? 12.5 : 1e9, D1 = new Set(['grass', 'fern', 'flowerA', 'flowerB', 'flowerC', 'stone', 'stump']), D2 = new Set(['shrub', 'rock', 'mossrock']);
    this.floraChunks = []; this.detail = 2;
    let kn = 0; const kt = Object.keys(list).length;
    for (const [k, items] of Object.entries(list)) {
      await this.yieldTo(.6 + (kn++ / kt) * .4);
      const parts = kinds[k]; if (!parts || !items.length) continue;
      const byC = new Map();
      for (const it of items) { const key = C > 1e8 ? '0' : Math.floor((it.x + E) / C) + ',' + Math.floor((it.z + E) / C); (byC.get(key) || byC.set(key, []).get(key)).push(it); }
      for (const arr of byC.values()) {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const it of arr) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y); }
        const sph = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2 + .8, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, y1 - y0) / 2 + 2.2);
        const ch = { vis: [], lod: !this.big ? 0 : D1.has(k) ? 2 : D2.has(k) ? 1 : 0, ims: null };
        ch.ims = parts.map(p => { const im = new THREE.InstancedMesh(p.geo, p.mat, arr.length); im.castShadow = !p.noShadow && k !== 'fern'; im.receiveShadow = true; im.frustumCulled = true; im.boundingSphere = sph; im.visible = false; im.count = 0; im.userData.lo = !!p.lo; im.userData.hi = !!p.hi; this.scene.add(im); return im; });
        this.floraChunks.push(ch);
        arr.forEach(it => {
          it.ims = ch.ims; it.ch = ch; it.slot = -1; it.cur = 0;
          (this.floraByTile.get(it.t) || this.floraByTile.set(it.t, []).get(it.t)).push(it);
        });
      }
    }
    if (this.tier.gg && this.grassDens) { this.grass = new Grass(this, this.tier.gg[0], this.tier.gg[1]); this.grassMat = this.grass.mat; (this._gq || []).forEach(([x, z, r]) => this.grass.clear(x, z, r)); this._gq = null; }
  }
  chunkVis(ch) { const base = ch.vis.length > 0 && ch.lod <= this.detail; for (const im of ch.ims) { const v = base && (im.userData.lo ? this.detail === 0 : im.userData.hi ? this.detail > 0 : true); if (im.visible !== v) im.visible = v; } }
  setDetail(lv) { if (lv === this.detail) return; this.detail = lv; (this.floraChunks || []).forEach(ch => this.chunkVis(ch)); }
  setFloraScale(it, s) {
    const ch = it.ch, was = it.cur > 0, now = s > 0;
    it.cur = s;
    if (now && !was) { it.slot = ch.vis.length; ch.vis.push(it); }
    else if (!now && was) { const last = ch.vis.pop(); if (last !== it) { ch.vis[it.slot] = last; last.slot = it.slot; this.writeFlora(last); } it.slot = -1; }
    if (now) this.writeFlora(it);
    if (now !== was) { for (const im of ch.ims) { im.count = ch.vis.length; im.instanceMatrix.needsUpdate = true; } this.chunkVis(ch); }
  }
  writeFlora(it) {
    this._m.compose(this._v.set(it.x, it.y - (1 - it.cur) * .05, it.z), this._q.setFromEuler(this._e.set(0, it.ry, 0)), this._sc.setScalar(it.s * it.cur));
    for (const im of it.ims) { im.setMatrixAt(it.slot, this._m); im.instanceMatrix.needsUpdate = true; }
  }
  reveal(i, instant) {
    const fl = this.floraByTile.get(i) || [];
    this.setHex(i, 0, 255);
    if (instant || this.revealVal[i] >= 1) { this.revealVal[i] = 1; fl.forEach(p => p.hidden || this.setFloraScale(p, 1)); this.markMask(i); return; }
    this.anims.push({ t: 0, dur: 1.4, fn: k => { this.revealVal[i] = k; fl.forEach(p => p.hidden || this.setFloraScale(p, clamp((k - .2) / .8, 0, 1))); this.markMask(i); } });
  }
  peek(i) { if (this.revealVal[i] >= 1) return; this.revealVal[i] = 1; (this.floraByTile.get(i) || []).forEach(p => p.hidden || this.setFloraScale(p, 1)); this.markMask(i); }
  clearFlora(i, keepGrass, rad = .66) {
    const t = this.map.tiles[i];
    if (!keepGrass) this.grassClear(t.x, t.z, rad * .8);
    const tiles = rad > .8 ? [i, ...t.nb] : [i];
    for (const j of tiles) (this.floraByTile.get(j) || []).forEach(p => { if (keepGrass && p.grass && Math.hypot(p.x - t.x, p.z - t.z) > .5) return; if (Math.hypot(p.x - t.x, p.z - t.z) < rad) { p.hidden = true; this.setFloraScale(p, 0); } });
  }
  setCity(x, z, r, kind) { this.setCities([{ x, z, r, k: kind }]); }
  setCities(list) { const a = this.cityU.value, n = Math.min(16, list.length); for (let k = 0; k < n; k++) a[k].set(list[k].x, list[k].z, list[k].r, list[k].k); this.cityN.value = n; }
  clearDisk(x, z, rad, keepGrass) {
    if (!keepGrass) this.grassClear(x, z, rad);
    for (const t of this.map.tiles) { if (Math.hypot(t.x - x, t.z - z) > rad + 1.1) continue;
      (this.floraByTile.get(t.i) || []).forEach(p => { if (p.hidden || (keepGrass && p.grass)) return; if (Math.hypot(p.x - x, p.z - z) < rad) { p.hidden = true; this.setFloraScale(p, 0); } }); }
  }
  clearAt(x, z, rad, keepGrass) {
    if (!keepGrass) this.grassClear(x, z, rad);
    const [q, r] = worldToHex(x, z), i = this.map.idx.get(q + ',' + r); if (i == null) return;
    const t = this.map.tiles[i];
    for (const j of [i, ...t.nb]) (this.floraByTile.get(j) || []).forEach(p => { if (p.hidden || (keepGrass && p.grass)) return; if (Math.hypot(p.x - x, p.z - z) < rad) { p.hidden = true; this.setFloraScale(p, 0); } });
  }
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
    this.scene.add(this.birds); this.birdC = new THREE.Vector3();
  }
  setBoats(n) {
    (this.boats || []).forEach(b => this.scene.remove(b.g)); this.boats = [];
    if (!n || !this.riverCurves || !this.riverCurves.length) return;
    const hull = new THREE.CapsuleGeometry(.032, .2, 3, 10); hull.rotateZ(Math.PI / 2); hull.scale(1, .42, .85);
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .9 }), skin = new THREE.MeshStandardMaterial({ color: 0x8d5f40, roughness: .8 }), cloth = new THREE.MeshStandardMaterial({ color: 0x9c8058, roughness: .95 });
    const r = rng(this.map.seed + 77);
    this.riverCurves.forEach((curve, ci) => { for (let k = 0; k < n; k++) {
      const g = new THREE.Group(), h = new THREE.Mesh(hull, wood); h.castShadow = true; g.add(h);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(.011, .015, .05, 6), cloth); body.position.set(-.03, .035, 0); body.castShadow = true; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), skin); head.position.set(-.03, .068, 0); g.add(head);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(.002, .002, .13, 4), wood); pad.position.set(-.03, .04, .03); pad.rotation.set(.9, 0, .3); g.add(pad);
      if (k % 2) { const b2 = body.clone(), h2 = head.clone(); b2.position.x = h2.position.x = .07; g.add(b2, h2); }
      g.scale.setScalar(1.7); this.scene.add(g); this.boats.push({ g, pad, curve, u: .12 + r() * .65, dir: r() > .5 ? 1 : -1, sp: .008 + r() * .008 + ci * .0005 });
    } });
  }
  update(dt, t) {
    U.time.value = t;
    for (let k = this.anims.length - 1; k >= 0; k--) { const a = this.anims[k]; a.t += dt; const p = Math.min(1, a.t / a.dur); a.fn(p < 1 ? 1 - Math.pow(1 - p, 3) : 1); if (p >= 1) this.anims.splice(k, 1); }
    if (this.maskDirty) this.updateMask();
    const m = this._m, q = this._q, e = this._e, v = this._v, s = this._sc;
    this.birdData.forEach((b, i) => {
      const ph = t * .16 + b.flock * 3.1, R = 6 + b.flock * 3;
      v.set(this.birdC.x + Math.cos(ph) * R + b.off.x, 2.3 + b.flock * .4 + b.off.y + Math.sin(t + i) * .06, this.birdC.z + Math.sin(ph) * R + b.off.z);
      q.setFromEuler(e.set(0, -ph, 0)); s.setScalar(.4); m.compose(v, q, s); this.birds.setMatrixAt(i, m);
    });
    this.birds.instanceMatrix.needsUpdate = true;
    for (const b of this.boats || []) {
      b.u += b.dir * b.sp * dt; if (b.u > .84 || b.u < .06) { b.dir *= -1; b.u = clamp(b.u, .06, .84); }
      const p = b.curve.getPointAt(b.u), tg = b.curve.getTangentAt(b.u);
      b.g.position.set(p.x, .004 + Math.sin(t * 2 + b.u * 40) * .004, p.z); b.g.rotation.set(Math.sin(t * 1.6 + b.u * 30) * .04, Math.atan2(-tg.z, tg.x) + (b.dir < 0 ? Math.PI : 0), 0);
      b.pad.rotation.z = .3 + Math.sin(t * 3 + b.u * 50) * .5;
    }
    if (this.animals) this.animals.update(dt, t);
    this.particles.update(dt, t);
  }
}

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

export function detailMat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .85, metalness: o.metal ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc, emissive: o.emissive || 0, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  if (o.wind) addWind(m, o.wind);
  return m;
}
