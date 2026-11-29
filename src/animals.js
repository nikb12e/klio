/* Klio · Animals: deer and sheep herds with walking legs animated in the shader. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, worldToHex } from './util.js';

const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const AS = .3;
const part = (geo, hex, [x, y, z], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => { geo.scale(sx, sy, sz); geo.rotateX(rx); geo.rotateY(ry); geo.rotateZ(rz); geo.translate(x, y, z); return col(geo.index ? geo.toNonIndexed() : geo, hex); };

const shade = (geo, top, belly, leg = 0, split = .5) => {
  const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count * 3), A = new Float32Array(p.count), T = new THREE.Color(top), Bc = new THREE.Color(belly), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(n.getY(i), -split, .6); c.copy(Bc).lerp(T, k); a.set([c.r, c.g, c.b], i * 3); A[i] = leg; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.setAttribute('aLeg', new THREE.BufferAttribute(A, 1)); return geo;
};
const ni = g => (g.index ? g.toNonIndexed() : g);
const V2 = (x, y) => new THREE.Vector2(x, y);
function torso(prof, sy, sz) { const g = new THREE.LatheGeometry(prof.map(([x, r]) => V2(r, x)), 18); g.rotateZ(-Math.PI / 2); g.scale(1, sy, sz); return g; }
function leg(x, z, h, r0, hind, col, hoof, id) {
  const P = [], k = h * .5, up = new THREE.CylinderGeometry(r0 * .75, r0, k, 7).translate(0, -k / 2, 0);
  up.rotateZ(hind ? -.32 : .05); up.translate(x, h, z); P.push(shade(ni(up), col, col, id));
  const jx = x + (hind ? -Math.sin(.32) * k : Math.sin(.05) * k), jy = h - k * Math.cos(hind ? .32 : .05);
  const lo = new THREE.CylinderGeometry(r0 * .42, r0 * .58, jy - .012, 6).translate(0, -(jy - .012) / 2, 0); lo.rotateZ(hind ? .14 : 0); lo.translate(jx, jy, z); P.push(shade(ni(lo), col, col, id));
  const hf = new THREE.CylinderGeometry(r0 * .45, r0 * .62, .014, 6).translate(jx + (hind ? Math.sin(.14) * (jy - .012) : 0), .007, z); P.push(shade(ni(hf), hoof, hoof, id));
  const jt = new THREE.SphereGeometry(r0 * .62, 6, 5).translate(jx, jy, z); P.push(shade(ni(jt), col, col, id));
  return P;
}
function deerGeo(male) {
  const TOP = 0x7d5233, BEL = 0xd9c6a2, LEGC = 0x6a4428, HOOF = 0x231a14, P = [];
  const tor = torso([[-.16, .004], [-.15, .03], [-.13, .05], [-.08, .058], [-.02, .056], [.05, .06], [.1, .055], [.135, .035], [.145, .004]], 1.12, .82);
  { const p = tor.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i);
      if (y < 0) p.setY(i, y * (1.18 - .38 * THREE.MathUtils.smoothstep(-x, -.06, .1)));
      else p.setY(i, y + .012 * Math.exp(-Math.pow((x - .07) / .04, 2))); } tor.computeVertexNormals(); }
  tor.translate(0, .2, 0); P.push(shade(ni(tor), TOP, BEL, 0, .25));
  const rump = new THREE.SphereGeometry(.036, 10, 8).scale(.6, 1, 1.05).translate(-.15, .21, 0); P.push(shade(ni(rump), 0xf2ead8, 0xf2ead8));
  const tail = new THREE.ConeGeometry(.012, .045, 6).rotateZ(Math.PI * .62).translate(-.168, .225, 0); P.push(shade(ni(tail), 0x5a3a22, 0xf0e6d4));
  const neck = new THREE.CylinderGeometry(.021, .036, .17, 12, 1, true).scale(1, 1, .85).rotateZ(-.7).translate(.16, .275, 0); P.push(shade(ni(neck), TOP, BEL, 0, .1));
  const head = new THREE.LatheGeometry([V2(.001, 0), V2(.02, .006), V2(.027, .03), V2(.022, .06), V2(.013, .085), V2(.009, .095), V2(.001, .098)], 12);
  head.scale(1, 1, .85); head.rotateZ(-Math.PI / 2 - .55); head.translate(.21, .345, 0); P.push(shade(ni(head), TOP, 0xcfbb96, 0, .2));
  const nose = new THREE.SphereGeometry(.008, 6, 5).translate(.283, .3, 0); P.push(shade(ni(nose), 0x1d1714, 0x1d1714));
  for (const sd of [-1, 1]) {
    const eye = new THREE.SphereGeometry(.005, 6, 5).translate(.232, .345, sd * .019); P.push(shade(ni(eye), 0x0d0b0a, 0x0d0b0a));
    const ear = new THREE.SphereGeometry(.02, 8, 6).scale(.35, 1.3, .7).rotateX(sd * .6).rotateZ(.4).translate(.2, .385, sd * .03); P.push(shade(ni(ear), 0x6e4a30, 0xcbb18c));
  }
  P.push(...leg(.085, .028, .15, .016, false, LEGC, HOOF, 1), ...leg(.085, -.028, .15, .016, false, LEGC, HOOF, 2), ...leg(-.1, .03, .17, .02, true, LEGC, HOOF, 3), ...leg(-.1, -.03, .17, .02, true, LEGC, HOOF, 4));
  if (male) for (const sd of [-1, 1]) {
    const AC = 0xcbb594, seg = (x0, y0, z0, x1, y1, z1, r) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b), c = new THREE.CylinderGeometry(r * .65, r, L, 5);
      c.translate(0, L / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); c.translate(x0, y0, z0); P.push(shade(ni(c), AC, AC)); };
    const z = sd * .018, pts = [[.205, .375, z], [.19, .43, sd * .05], [.16, .48, sd * .07], [.13, .51, sd * .075]];
    for (let k = 0; k < 3; k++) seg(...pts[k], ...pts[k + 1], .006 - k * .0012);
    seg(.193, .42, sd * .045, .235, .45, sd * .055, .0035); seg(.165, .47, sd * .068, .19, .52, sd * .08, .003); seg(.14, .5, sd * .074, .14, .55, sd * .085, .0028);
  }
  return mergeGeometries(P);
}
function sheepGeo() {
  const W = 0xeae3d3, Wd = 0xc9bfac, K = 0x2f2722, P = [], r = rng(77);
  const core = torso([[-.085, .004], [-.08, .045], [-.03, .062], [.03, .062], [.075, .048], [.085, .004]], 1, 1.02).translate(0, .11, 0); P.push(shade(ni(core), W, Wd, 0, .4));
  for (let k = 0; k < 34; k++) { const a = r() * Math.PI * 2, b = (r() - .25) * Math.PI * .8, x = (r() - .5) * .15, R = .055, y = .11 + Math.sin(b) * R * .9, z = Math.cos(b) * Math.sin(a) * R;
    const lump = new THREE.IcosahedronGeometry(.02 + r() * .012, 1).translate(x, y, z); P.push(shade(ni(lump), W, Wd, 0, .3)); }
  const head = new THREE.LatheGeometry([V2(.001, 0), V2(.018, .006), V2(.022, .025), V2(.016, .05), V2(.009, .062), V2(.001, .064)], 10);
  head.rotateZ(-Math.PI / 2 - .5); head.translate(.085, .15, 0); P.push(shade(ni(head), K, K));
  const poll = new THREE.IcosahedronGeometry(.022, 1).translate(.08, .165, 0); P.push(shade(ni(poll), W, Wd));
  for (const sd of [-1, 1]) {
    P.push(shade(ni(new THREE.SphereGeometry(.004, 5, 4).translate(.112, .158, sd * .015)), 0x0a0908, 0x0a0908));
    P.push(shade(ni(new THREE.SphereGeometry(.014, 6, 5).scale(.4, .5, 1.4).rotateX(sd * .3).translate(.09, .152, sd * .03)), K, K));
  }
  P.push(...leg(.045, .028, .075, .008, false, K, 0x15110f, 1), ...leg(.045, -.028, .075, .008, false, K, 0x15110f, 2), ...leg(-.045, .028, .08, .009, true, K, 0x15110f, 3), ...leg(-.045, -.028, .08, .009, true, K, 0x15110f, 4));
  const tail = new THREE.IcosahedronGeometry(.016, 1).translate(-.09, .12, 0); P.push(shade(ni(tail), W, Wd));
  return mergeGeometries(P);
}
function walkMat(piv) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = { value: 0 }; sh.uniforms.uPiv = { value: new THREE.Vector4(...piv) }; mat.userData.sh = sh;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLeg; attribute vec2 aWalk; uniform float uTime; uniform vec4 uPiv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aLeg > .5) { vec2 pv = aLeg < 2.5 ? uPiv.xy : uPiv.zw; float ph = (aLeg < 1.5 || aLeg > 3.5) ? 0. : 3.14159;
          float ang = sin(uTime * 9. + aWalk.x + ph) * .42 * aWalk.y; vec2 q = transformed.xy - pv;
          float c = cos(ang), s = sin(ang); transformed.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + pv; }`);
  };
  return mat;
}

export class Animals {
  constructor(world) {
    this.w = world; this.T = world.map.tiles; this.r = rng(world.map.seed + 404);
    const mats = this.mats = { deer: walkMat([.085, .15, -.1, .17]), sheep: walkMat([.045, .075, -.045, .08]) };
    this.kinds = {};
    const mk = (name, geo, n) => { geo.setAttribute('aWalk', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); const im = new THREE.InstancedMesh(geo, name === 'sheep' ? mats.sheep : mats.deer, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; world.scene.add(im); this.kinds[name] = { im, list: [] }; };
    const land = this.T.filter(t => (t.b === 'travnik' || t.b === 'gozd' || t.b === 'ravnica') && t.nb.length === 6);
    const herds = Math.max(3, Math.round(land.length / (world.big ? 45 : 30)));
    mk('deer', deerGeo(false), herds * 4); mk('stag', deerGeo(true), herds); mk('sheep', sheepGeo(), 40);
    this.herds = [];
    const pick = [...land].sort(() => this.r() - .5);
    for (let h = 0; h < herds && h < pick.length; h++) {
      const t = pick[h], c = { x: t.x, z: t.z, rad: .9 };
      const n = 2 + ((this.r() * 3) | 0);
      for (let k = 0; k < n; k++) this.spawn('deer', c);
      this.spawn('stag', c);
    }
    this.flocks = '';
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
  }
  spawn(kind, c) {
    const K = this.kinds[kind]; if (K.list.length >= K.im.instanceMatrix.count) return;
    const a = this.r() * 6.28, d = Math.sqrt(this.r()) * c.rad;
    K.list.push({ c, x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, ang: this.r() * 6.28, tx: null, tz: null, wait: this.r() * 4, ph: this.r() * 6.28, sp: kind === 'sheep' ? .035 : .07 + this.r() * .03, s: AS * (kind === 'stag' ? 1.08 : kind === 'sheep' ? .95 + this.r() * .15 : .9 + this.r() * .15) });
  }
  setFlocks(tiles) {
    const key = tiles.join(','); if (key === this.flocks) return; this.flocks = key;
    const K = this.kinds.sheep; K.list = [];
    for (const i of tiles.slice(0, 6)) { const t = this.T[i]; if (!t) continue; const zc = this.inCity(t.x, t.z), off = zc ? zc.r + .5 : 1; const c = { x: t.x + off * .87, z: t.z + off * .5, rad: .55 }; for (let k = 0; k < 5; k++) this.spawn('sheep', c); }
  }
  inCity(x, z) { for (const c of this.w.cityZones || []) if (Math.hypot(x - c.x, z - c.z) < c.r) return c; return null; }
  ok(x, z, wild = true) { return this.w.heightAt(x, z) > .07 && this.w.slopeAt(x, z) < .55 && !(wild && this.inCity(x, z)); }
  update(dt, t) {
    const W = this.w, m = this._m, q = this._q, e = this._e, v = this._v, s = this._s;
    for (const M of Object.values(this.mats)) if (M.userData.sh) M.userData.sh.uniforms.uTime.value = t;
    for (const K of Object.values(this.kinds)) {
      let n = 0;
      for (const a of K.list) {
        if (a.wait > 0) a.wait -= dt;
        else {
          if (a.tx == null) { const zc = this.inCity(a.c.x, a.c.z); if (zc) { const dx0 = a.c.x - zc.x, dz0 = a.c.z - zc.z, l = Math.hypot(dx0, dz0) || 1; a.c = { x: zc.x + dx0 / l * (zc.r + 1), z: zc.z + dz0 / l * (zc.r + 1), rad: a.c.rad }; }
            for (let k = 0; k < 6; k++) { const ang = this.r() * 6.28, d = Math.sqrt(this.r()) * a.c.rad, x = a.c.x + Math.cos(ang) * d, z = a.c.z + Math.sin(ang) * d; if (this.ok(x, z)) { a.tx = x; a.tz = z; break; } } if (a.tx == null) { a.wait = 1; continue; } }
          const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
          if (dist < .01) { a.tx = null; a.wait = 2 + this.r() * 5; }
          else { const st = Math.min(dist, a.sp * dt); a.x += dx / dist * st; a.z += dz / dist * st; const ta = Math.atan2(-dz, dx); let da = ta - a.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); a.ang += da * Math.min(1, dt * 5); }
        }
        if (K !== this.kinds.sheep) { const zc = this.inCity(a.x, a.z); if (zc) { const dx0 = a.x - zc.x, dz0 = a.z - zc.z, l = Math.hypot(dx0, dz0) || 1; a.x = zc.x + dx0 / l * (zc.r + .35); a.z = zc.z + dz0 / l * (zc.r + .35); a.tx = null; } }
        const [hq, hr] = worldToHex(a.x, a.z), ti = W.map.idx.get(hq + ',' + hr);
        if (ti == null || W.revealVal[ti] < .98) continue;
        const walking = a.wait <= 0; a.wk = (a.wk || 0) + ((walking ? 1 : 0) - (a.wk || 0)) * Math.min(1, dt * 6);
        const y = W.heightAt(a.x, a.z) + Math.abs(Math.sin(t * 9 + a.ph)) * .006 * AS * a.wk;
        const aw = K.im.geometry.attributes.aWalk; aw.array[n * 2] = a.ph; aw.array[n * 2 + 1] = a.wk;
        const graze = walking ? 0 : (Math.sin(t * .7 + a.ph) > -.2 ? -.22 : 0);
        m.compose(v.set(a.x, y, a.z), q.setFromEuler(e.set(0, a.ang, graze + Math.sin(t * 9 + a.ph) * .015 * a.wk, 'YXZ')), s.setScalar(a.s));
        K.im.setMatrixAt(n++, m);
      }
      if (K.im.count !== n || n) { K.im.count = n; K.im.instanceMatrix.needsUpdate = true; K.im.geometry.attributes.aWalk.needsUpdate = true; }
    }
  }
}
