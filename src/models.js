/* Klio game · building and people models (procedural, with hand-tuned details) */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { detailMat } from './world.js';
import { A, U, triMat } from './assets.js';
import { rng, makeNoise, GLSL_NOISE } from './util.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const MAT = {};
export function initMaterials() {
  const D = THREE.DoubleSide;
  Object.assign(MAT, {
    wood: triMat('rough_wood', { scale: 6, tint: 0xc0a080 }),
    woodDark: triMat('rough_wood', { scale: 6, tint: 0x7a6250 }),
    bark: triMat('bark_brown_02', { scale: 5 }),
    hide: triMat('brown_leather', { scale: 3, side: D, tint: 0xd8b088 }),
    hideDark: triMat('fabric_leather_02', { scale: 3, side: D, tint: 0xa88060 }),
    thatch: triMat('reed_roof_04', { scale: 3 }),
    thatchDark: triMat('thatch_roof_angled', { scale: 3, tint: 0xe0c8a0 }),
    leaves: triMat('reed_roof_04', { scale: 4, tint: 0x8aa060 }),
    clay: triMat('patterned_clay_plaster', { scale: 2, tint: 0xe0b890 }),
    plaster: triMat('patterned_clay_plaster', { scale: 2 }),
    mud: triMat('clay_plaster', { scale: 2, tint: 0xb08a62 }),
    brick: triMat('medieval_red_brick', { scale: 3.2, tint: 0xe8c09a }),
    stone: triMat('rock_wall_02', { scale: 4 }),
    stoneLight: triMat('large_sandstone_blocks', { scale: 4, tint: 0xe6dccb }),
    marble: triMat('white_plaster_rough_01', { scale: 2, tint: 0xf6f2ea, rough: .7 }),
    sandstone: triMat('sandstone_blocks_05', { scale: 3.2 }),
    soil: triMat('clay_plaster', { scale: 3, tint: 0x6a4a30 }),
    wheat: detailMat(0xd8b45a, { rough: .9, wind: .35 }),
    wheatGreen: detailMat(0x8fa448, { rough: .9, wind: .35 }),
    copper: detailMat(0x4fa08a, { rough: .6, metal: .3, flat: true }),
    bronze: detailMat(0xb07a3a, { rough: .35, metal: .9 }),
    iron: detailMat(0x4b4a48, { rough: .5, metal: .8 }),
    gold: detailMat(0xe0b04a, { rough: .25, metal: 1 }),
    cloth: triMat('fabric_leather_02', { scale: 4, side: D, tint: 0xc0503a }),
    clothBlue: triMat('fabric_leather_02', { scale: 4, side: D, tint: 0x5070a8 }),
    waterBlue: new THREE.MeshStandardMaterial({ color: 0x23464a, roughness: .08, metalness: .2, envMapIntensity: 1.2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 1 }),
    glow: new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a1a, emissiveIntensity: 3.2, roughness: 1 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: .08, metalness: .6, emissive: 0x1a2a38, emissiveIntensity: .4 }),
    beam: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, .5), transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }),
  });
}

/* flame: animated cones with additive blending */
const flameMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uTime: U.time },
  vertexShader: `uniform float uTime; varying vec2 vUv; varying float vY; ${GLSL_NOISE}
    void main(){ vUv = uv; vec3 p = position; vY = p.y;
      float w = kvn(vec3(p.x * 9., p.y * 6. - uTime * 6., p.z * 9.));
      p.xz *= .75 + w * .5; p.x += sin(uTime * 7. + p.y * 9.) * .02 * p.y * 6.;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vY; ${GLSL_NOISE}
    void main(){ float n = kvn(vec3(vUv * vec2(6., 3.) - vec2(0., uTime * 4.), uTime));
      float a = smoothstep(1., .25, vUv.y) * (.55 + n * .6);
      vec3 c = mix(vec3(6., 1.8, .3), vec3(7., 4.5, 1.6), smoothstep(.6, .0, vUv.y));
      gl_FragColor = vec4(c * a, a); }`,
});

/* ---------- helpers ---------- */
function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sh = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = sh; m.receiveShadow = true; g.add(m); return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, r);
const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
function rockG(r, seed, flat = .7) {
  const g = new THREE.DodecahedronGeometry(r, 0), N = makeNoise(seed), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .8 + N.n2(x * 20 + y * 7, z * 20) * .4; p.setXYZ(i, x * n, y * n * flat, z * n); }
  g.computeVertexNormals(); return g;
}
function log(g, len, r, x, y, z, ry, rz = Math.PI / 2) { return add(g, cyl(r, r * 1.08, len, 7), MAT.bark, x, y, z, 0, ry, rz); }
/* soft contact shadow on the ground (instead of expensive AO) */
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
})();
function blob(g, r, x = 0, z = 0, o = .8) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: o }));
  m.position.set(x, .004, z); m.renderOrder = 1; g.add(m); return m;
}
function fire(g, x, y, z, s = 1, light) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.scale.setScalar(s); g.add(f);
  const r = rng(Math.round(x * 100 + z * 37));
  prop(f, 'stone_fire_pit', .1, 0, 0, r() * 6);
  log(f, .17, .014, 0, .03, 0, .4); log(f, .17, .014, 0, .045, 0, 2.1); log(f, .15, .013, 0, .06, 0, 1.2);
  add(f, cyl(.05, .07, .02, 10), MAT.glow, 0, .022, 0, 0, 0, 0, false);
  const fl1 = add(f, new THREE.ConeGeometry(.055, .22, 10, 6, true), flameMat, 0, .15, 0, 0, 0, 0, false);
  const fl2 = add(f, new THREE.ConeGeometry(.035, .16, 8, 6, true), flameMat, .025, .12, .01, 0, 1, 0, false);
  fl1.renderOrder = fl2.renderOrder = 6;
  g.userData.emit = g.userData.emit || [];
  g.userData.emit.push({ p: V3(x, y + .12 * s, z), kind: 'fire', rate: s }, { p: V3(x, y + .2 * s, z), kind: 'ember', rate: s }, { p: V3(x, y + .3 * s, z), kind: 'smoke', rate: s * .8 });
  if (light) { const L = new THREE.PointLight(0xff8a3a, 1.6, 2.6, 2); L.position.set(x, y + .25, z); g.add(L); g.userData.flicker = L; }
  return f;
}

/* photoscanned props (Poly Haven) */
function prop(g, name, height, x, z, ry = 0, y = 0) {
  const M = A.models[name]; if (!M) return null;
  const s = height / M.h, grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.scale.setScalar(s);
  M.parts.forEach(p => { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; grp.add(m); });
  g.add(grp); return grp;
}

/* ---------- buildings ---------- */
const B = {};

B.tabor = (r) => {
  const g = new THREE.Group();
  fire(g, 0, 0, 0, 1.1, true);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .3; log(g, .2, .028, Math.cos(a) * .3, .028, Math.sin(a) * .3, -a + Math.PI / 2); }
  /* windbreak of branches */
  const lean = new THREE.Group(); lean.position.set(-.4, 0, -.32); lean.rotation.y = .6; g.add(lean);
  for (let k = 0; k < 7; k++) add(lean, cyl(.012, .016, .46, 5), MAT.bark, -.18 + k * .06, .17, 0, -.55, 0, (r() - .5) * .1);
  add(lean, box(.48, .02, .3), MAT.leaves, 0, .2, .05, -.55 + Math.PI / 2 - Math.PI / 2, 0, 0);
  add(lean, cyl(.018, .018, .5, 6), MAT.bark, 0, .37, -.1, 0, 0, Math.PI / 2);
  /* stone tools and a hide */
  add(g, rockG(.05, 4, .5), MAT.stone, .32, .02, -.18);
  add(g, new THREE.CircleGeometry(.12, 10).rotateX(-Math.PI / 2), MAT.hide, -.12, .006, .34, 0, .4, 0);
  prop(g, 'dry_branches_medium_01', .12, .34, .16, 1.2); prop(g, 'wooden_bowl_01', .04, -.2, .26, 0);
  blob(g, .5);
  return g;
};
/* tree nests: early ancestors and Australopithecus live in trees and on the ground, without fire or shelters */
B.gnezdo = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const t = new THREE.Group(); t.position.set(k ? .26 : -.18, 0, k ? -.14 : .12); t.rotation.y = r() * 6.28; g.add(t);
    const hgt = .78 + r() * .2;
    add(t, cyl(.035, .06, hgt, 7), MAT.bark, 0, hgt / 2, 0, (r() - .5) * .12, 0, (r() - .5) * .12);
    for (let b = 0; b < 4; b++) { const a = b / 4 * 6.28 + r(); add(t, cyl(.012, .022, .32, 5), MAT.bark, Math.cos(a) * .1, hgt * .78, Math.sin(a) * .1, Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    for (let c = 0; c < 4; c++) { const a = c / 4 * 6.28 + .4; add(t, new THREE.IcosahedronGeometry(.17 + r() * .05, 1), MAT.leaves, Math.cos(a) * .15, hgt + .06 + r() * .08, Math.sin(a) * .15); }
    /* a nest of bent branches */
    add(t, new THREE.TorusGeometry(.085, .028, 5, 12).rotateX(Math.PI / 2), MAT.bark, .02, hgt * .74, .03);
    add(t, new THREE.CircleGeometry(.08, 10).rotateX(-Math.PI / 2), MAT.leaves, .02, hgt * .74 + .01, .03);
  }
  /* fruit and stones on the ground, no fire */
  for (let k = 0; k < 4; k++) add(g, rockG(.025 + r() * .02, 9 + k, .6), MAT.stone, (r() - .5) * .5, .012, (r() - .5) * .5);
  prop(g, 'dry_branches_medium_01', .1, -.32, -.2, .8);
  blob(g, .55);
  return g;
};
B.zavetje = (r) => {
  const g = new THREE.Group();
  const mk = (x, z, s, rot) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = rot; g.add(t);
    const geo = new THREE.ConeGeometry(.28, .5, 9, 3, true); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getZ(i), p.getX(i)); const sag = Math.cos(a * 9) * .012 * (1 - Math.abs(y) * 2); const l = Math.hypot(p.getX(i), p.getZ(i)) + sag; p.setX(i, Math.cos(a) * l); p.setZ(i, Math.sin(a) * l); }
    geo.computeVertexNormals();
    add(t, geo, r() > .5 ? MAT.hide : MAT.hideDark, 0, .25, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(t, cyl(.008, .01, .64, 4), MAT.woodDark, Math.cos(a) * .12, .32, Math.sin(a) * .12, Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
    add(t, box(.12, .2, .01), MAT.dark, 0, .1, .2, -.5);
    add(t, new THREE.PlaneGeometry(.12, .22), MAT.hideDark, .07, .12, .21, -.45, .6, 0);
    blob(t, .38);
  };
  mk(-.12, -.05, 1, 0); mk(.3, .25, .75, 1.2);
  /* hide drying rack */
  add(g, cyl(.01, .01, .36, 5), MAT.wood, -.42, .18, .28); add(g, cyl(.01, .01, .36, 5), MAT.wood, -.18, .18, .38);
  add(g, cyl(.008, .008, .3, 5), MAT.wood, -.3, .34, .33, 0, -.4, Math.PI / 2);
  add(g, new THREE.PlaneGeometry(.22, .18), MAT.hide, -.3, .24, .33, 0, -.4 + Math.PI / 2 - Math.PI / 2, 0);
  return g;
};
B.delavnica = (r) => {
  const g = new THREE.Group();
  add(g, rockG(.16, 21, .55), MAT.stone, 0, .06, 0);
  add(g, rockG(.1, 22, .6), MAT.stone, .3, .04, .12);
  log(g, .3, .045, -.25, .045, .18, .8);
  /* hand axes (Acheulean, teardrop shaped) */
  for (let k = 0; k < 5; k++) {
    const ax = new THREE.SphereGeometry(.04, 7, 5); ax.scale(.65, .25, 1.15);
    const p = ax.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setX(i, p.getX(i) * (1 - p.getZ(i) * 12));
    ax.computeVertexNormals();
    add(g, ax, MAT.stoneLight, -.1 + k * .07, .13 + (k % 2) * .01, -.02 + (k % 2) * .04, 0, r() * 3, 0);
  }
  for (let k = 0; k < 26; k++) add(g, new THREE.TetrahedronGeometry(.012 + r() * .012), MAT.stoneLight, (r() - .5) * .55, .008, (r() - .5) * .55, r() * 3, r() * 3, 0, false);
  add(g, rockG(.035, 23, .9), MAT.stone, .12, .14, .05);
  prop(g, 'wicker_basket_02', .12, .32, -.25, .3);
  blob(g, .5);
  return g;
};
B.ognjisce = (r) => {
  const g = new THREE.Group();
  fire(g, 0, 0, 0, 1.35, true);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; log(g, .24, .03, Math.cos(a) * .36, .03, Math.sin(a) * .36, -a + Math.PI / 2); }
  /* spits and firewood */
  add(g, cyl(.008, .008, .34, 5), MAT.woodDark, -.13, .16, 0, 0, 0, .25); add(g, cyl(.008, .008, .34, 5), MAT.woodDark, .13, .16, 0, 0, 0, -.25);
  add(g, cyl(.006, .006, .3, 5), MAT.woodDark, 0, .3, 0, 0, 0, Math.PI / 2);
  for (let k = 0; k < 6; k++) log(g, .3, .022, .42, .02 + (k % 3) * .04, -.3 + (k / 3 | 0) * .05, 0, Math.PI / 2);
  prop(g, 'dry_branches_medium_01', .14, -.42, .22, .4); prop(g, 'carved_wooden_plate', .03, .26, .3, 0); prop(g, 'wicker_basket_02', .12, -.34, -.3, 1);
  blob(g, .6);
  return g;
};
B.koca = (r) => {
  const g = new THREE.Group();
  const mk = (x, z, s, ry) => {
    const h = new THREE.Group(); h.position.set(x, 0, z); h.scale.setScalar(s); h.rotation.y = ry; g.add(h);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI; const t = new THREE.TorusGeometry(.26, .009, 4, 16, Math.PI); add(h, t, MAT.bark, 0, 0, 0, 0, a, 0); }
    const dome = new THREE.SphereGeometry(.27, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); const p = dome.attributes.position; const N = makeNoise(x * 99 | 0);
    for (let i = 0; i < p.count; i++) { const n = 1 + (N.n2(p.getX(i) * 30, p.getZ(i) * 30 + p.getY(i) * 20) - .5) * .18; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); }
    dome.computeVertexNormals();
    add(h, dome, MAT.leaves, 0, 0, 0);
    add(h, box(.11, .15, .08), MAT.dark, 0, .07, .24);
    for (let k = 0; k < 10; k++) add(h, cyl(.004, .006, .2, 3), MAT.bark, (r() - .5) * .3, .26 + r() * .04, (r() - .5) * .3, r() - .5, r() * 3, r() - .5);
    blob(h, .4);
  };
  mk(-.15, -.1, 1, 0); mk(.28, .22, .75, 2);
  add(g, cyl(.01, .012, .5, 5), MAT.wood, .35, .25, -.3); add(g, new THREE.ConeGeometry(.02, .05, 5), MAT.stoneLight, .35, .52, -.3);
  return g;
};
B.svetisce = (r) => {
  const g = new THREE.Group();
  const mound = new THREE.SphereGeometry(.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); mound.scale(1, .35, 1.3);
  add(g, mound, MAT.soil, 0, 0, 0);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; add(g, rockG(.04, k + 40), MAT.stone, Math.cos(a) * .3, .02, Math.sin(a) * .39); }
  add(g, rbox(.08, .42, .05, .015), MAT.stoneLight, 0, .21, -.48, 0, .1, .04);
  for (let k = 0; k < 8; k++) add(g, new THREE.SphereGeometry(.01, 5, 4), new THREE.MeshStandardMaterial({ color: [0xd8c05a, 0xc8a0a8, 0xe8e4dc][k % 3], roughness: .8 }), (r() - .5) * .35, .1, (r() - .5) * .45, 0, 0, 0, false);
  blob(g, .55);
  return g;
};
B.krog = (r) => {
  const g = new THREE.Group();
  fire(g, 0, 0, 0, .8, false);
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; log(g, .2, .032, Math.cos(a) * .36, .032, Math.sin(a) * .36, -a + Math.PI / 2); }
  add(g, cyl(.012, .016, .6, 6), MAT.woodDark, -.3, .3, -.4);
  const totem = new THREE.Group(); totem.position.set(-.3, 0, -.4); g.add(totem);
  for (let k = 0; k < 3; k++) add(totem, cyl(.06 - k * .008, .065 - k * .008, .12, 8), [MAT.wood, MAT.clay, MAT.woodDark][k], 0, .12 + k * .13, 0);
  add(totem, new THREE.ConeGeometry(.05, .08, 8), MAT.cloth, 0, .48, 0);
  blob(g, .55);
  return g;
};
B.hisa = (r) => {
  const g = new THREE.Group();
  const mk = (x, z, w, d, h, ry) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    add(t, rbox(w, h, d, .025), MAT.plaster, 0, h / 2, 0);
    add(t, rbox(w + .03, .03, d + .03, .01), MAT.clay, 0, h + .012, 0);
    for (let k = 0; k < 4; k++) add(t, cyl(.008, .008, d + .06, 5), MAT.woodDark, -w / 2 + .05 + k * (w - .1) / 3, h - .015, 0, Math.PI / 2, 0, 0);
    /* ladder on the roof (entrance through the roof as in Çatalhöyük) */
    const lad = new THREE.Group(); lad.position.set(w * .2, h, 0); lad.rotation.z = .15; t.add(lad);
    add(lad, cyl(.005, .005, .22, 4), MAT.wood, -.025, .1, 0); add(lad, cyl(.005, .005, .22, 4), MAT.wood, .025, .1, 0);
    for (let k = 0; k < 4; k++) add(lad, cyl(.004, .004, .05, 4), MAT.wood, 0, .03 + k * .05, 0, 0, 0, Math.PI / 2);
    add(t, box(.06, .05, .01), MAT.dark, -w * .2, h * .6, d / 2 + .002);
    add(t, box(.08, .04, .01), MAT.dark, w * .25, h * .66, d / 2 + .002);
    /* pots */
    prop(t, 'ceramic_pot', .07, -w / 2 - .06, d * .3, 0); prop(t, 'antique_ceramic_vase_01', .09, -w / 2 - .07, d * .3 + .1, 1);
    prop(t, 'planter_pot_clay', .05, w / 2 + .05, -d * .2, 0); prop(t, 'wicker_basket_01', .07, w / 2 + .06, d * .2, .5);
    blob(t, Math.max(w, d) * .85);
  };
  mk(-.12, -.08, .42, .34, .22, .1); mk(.28, .26, .3, .26, .18, -.3); mk(-.34, .34, .24, .22, .16, .5);
  return g;
};
B.polje = (r) => {
  const g = new THREE.Group();
  const soil = new THREE.CylinderGeometry(.86, .86, .02, 6); soil.rotateY(Math.PI / 6);
  add(g, soil, MAT.soil, 0, .005, 0, 0, 0, 0, false);
  for (let k = 0; k < 10; k++) add(g, box(1.4, .025, .04), MAT.soil, 0, .02, -.7 + k * .155, 0, 0, 0, false);
  /* grain: instanced stalks with ears */
  const n = 720, stalk = new THREE.CylinderGeometry(.004, .005, .16, 3).translate(0, .08, 0);
  const head = new THREE.CylinderGeometry(.009, .006, .045, 5).translate(0, .175, 0);
  const iS = new THREE.InstancedMesh(stalk, MAT.wheatGreen, n), iH = new THREE.InstancedMesh(head, MAT.wheat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let c = 0;
  for (let i = 0; c < n && i < n * 3; i++) {
    const x = (r() - .5) * 1.5, z = -.7 + Math.floor(r() * 10) * .155 + (r() - .5) * .04;
    if (Math.abs(z) * .577 + Math.abs(x) > .82 || Math.abs(z) > .74) continue;
    m.compose(v.set(x, .02, z), q.setFromEuler(e.set((r() - .5) * .25, r() * 3, (r() - .5) * .25)), s.setScalar(.8 + r() * .45));
    iS.setMatrixAt(c, m); iH.setMatrixAt(c, m); c++;
  }
  iS.count = iH.count = c; iS.castShadow = iH.castShadow = true; iS.receiveShadow = iH.receiveShadow = true;
  g.add(iS, iH);
  /* scarecrow and sheaves */
  add(g, cyl(.008, .008, .34, 5), MAT.wood, .45, .17, -.2); add(g, cyl(.006, .006, .2, 5), MAT.wood, .45, .26, -.2, 0, 0, Math.PI / 2);
  add(g, new THREE.ConeGeometry(.06, .14, 7), MAT.cloth, .45, .19, -.2); add(g, new THREE.SphereGeometry(.03, 8, 6), MAT.thatch, .45, .33, -.2);
  for (let k = 0; k < 3; k++) add(g, new THREE.ConeGeometry(.05, .14, 9), MAT.thatch, -.55 + k * .08, .07, .45);
  prop(g, 'wicker_basket_01', .09, -.3, .55, .2); prop(g, 'wicker_basket_02', .1, -.18, .58, 1.4);
  return g;
};
B.kanal = (r, ctx) => {
  const g = new THREE.Group();
  const dir = ctx && ctx.dir != null ? ctx.dir : 0;
  const ch = new THREE.Group(); ch.rotation.y = dir; g.add(ch);
  add(ch, box(.1, .03, 1.15), MAT.waterBlue, 0, .01, -.08, 0, 0, 0, false);
  for (let k = 0; k < 11; k++) { add(ch, rockG(.026, k + 60), MAT.stone, -.075, .02, -.62 + k * .108); add(ch, rockG(.026, k + 90), MAT.stone, .075, .02, -.62 + k * .108); }
  add(ch, box(.06, .02, .5), MAT.waterBlue, .2, .008, .12, 0, Math.PI / 3, 0, false);
  add(ch, box(.06, .02, .5), MAT.waterBlue, -.2, .008, .12, 0, -Math.PI / 3, 0, false);
  /* shaduf: a lever for drawing water */
  const sh = new THREE.Group(); sh.position.set(.22, 0, -.3); g.add(sh);
  add(sh, cyl(.018, .022, .42, 6), MAT.wood, -.05, .21, 0); add(sh, cyl(.018, .022, .42, 6), MAT.wood, .05, .21, 0);
  add(sh, cyl(.01, .01, .14, 5), MAT.woodDark, 0, .4, 0, 0, 0, Math.PI / 2);
  const arm = new THREE.Group(); arm.position.set(0, .4, 0); sh.add(arm);
  add(arm, cyl(.009, .012, .8, 5), MAT.wood, 0, 0, 0, Math.PI / 2, 0, 0);
  add(arm, rockG(.05, 77), MAT.stone, 0, -.03, -.36);
  add(arm, cyl(.002, .002, .25, 3), MAT.woodDark, 0, -.12, .39);
  add(arm, cyl(.035, .028, .05, 8, true), MAT.clay, 0, -.25, .39);
  g.userData.tick = t => { arm.rotation.x = Math.sin(t * 1.1) * .32; };
  prop(g, 'wooden_bucket_01', .08, .38, -.12, 0);
  /* green field by the canal */
  for (let k = 0; k < 40; k++) { const a = r() * 6.28, d = .15 + r() * .45; add(g, new THREE.ConeGeometry(.03, .08, 5), MAT.wheatGreen, Math.cos(a) * d, .04, Math.sin(a) * d, 0, r() * 3, 0); }
  return g;
};
B.rudnik = (r) => {
  const g = new THREE.Group();
  const hill = new THREE.SphereGeometry(.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); hill.scale(1, .55, 1);
  { const p = hill.attributes.position, N = makeNoise(13); for (let i = 0; i < p.count; i++) { const n = 1 + (N.n2(p.getX(i) * 9, p.getZ(i) * 9) - .5) * .25; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } hill.computeVertexNormals(); }
  add(g, hill, MAT.stone, -.08, 0, -.12);
  add(g, box(.2, .2, .1), MAT.dark, -.08, .1, .24);
  add(g, box(.03, .26, .03), MAT.wood, -.2, .13, .3); add(g, box(.03, .26, .03), MAT.wood, .04, .13, .3); add(g, box(.3, .035, .04), MAT.wood, -.08, .27, .3);
  /* rails and an ore cart */
  for (let k = 0; k < 7; k++) add(g, box(.16, .012, .025), MAT.woodDark, -.08, .006, .38 + k * .07, 0, 0, 0, false);
  add(g, box(.008, .01, .5), MAT.iron, -.13, .014, .58, 0, 0, 0, false); add(g, box(.008, .01, .5), MAT.iron, -.03, .014, .58, 0, 0, 0, false);
  add(g, rbox(.13, .07, .17, .01), MAT.wood, -.08, .065, .6);
  for (let k = 0; k < 6; k++) add(g, rockG(.025, k + 120, .9), k % 2 ? MAT.copper : MAT.bronze, -.08 + (r() - .5) * .08, .11, .6 + (r() - .5) * .1);
  for (let k = 0; k < 4; k++) add(g, cyl(.016, .016, .01, 8), MAT.iron, -.08 + (k % 2 ? .07 : -.07), .025, .54 + (k > 1 ? .12 : 0), 0, 0, Math.PI / 2);
  for (let k = 0; k < 7; k++) add(g, rockG(.04, k + 140), k % 3 ? MAT.stone : MAT.copper, .3 + (r() - .5) * .2, .02, .1 + (r() - .5) * .3);
  add(g, cyl(.006, .006, .2, 4), MAT.wood, .2, .05, .35, 0, 0, 1.2); add(g, new THREE.ConeGeometry(.012, .07, 4), MAT.iron, .29, .09, .35, 0, 0, -.4);
  blob(g, .6);
  return g;
};
B.kovacnica = (r) => {
  const g = new THREE.Group();
  /* smelting furnace */
  add(g, new THREE.CylinderGeometry(.09, .16, .32, 12), MAT.mud, -.15, .16, -.05);
  add(g, new THREE.CylinderGeometry(.05, .09, .12, 12), MAT.clay, -.15, .37, -.05);
  add(g, new THREE.CircleGeometry(.05, 12), MAT.glow, -.15, .08, .1, 0, 0, 0, false).rotation.x = -.1;
  add(g, new THREE.CylinderGeometry(.045, .045, .01, 12), MAT.glow, -.15, .43, -.05, 0, 0, 0, false);
  g.userData.emit = [{ p: V3(-.15, .45, -.05), kind: 'smoke', rate: 1.2 }, { p: V3(-.15, .45, -.05), kind: 'ember', rate: .7 }];
  /* bellows */
  add(g, new THREE.SphereGeometry(.06, 10, 8).scale(1.4, .6, 1), MAT.hideDark, -.38, .06, .02);
  add(g, cyl(.01, .01, .16, 5), MAT.wood, -.29, .07, .04, 0, 0, Math.PI / 2 + .2);
  /* anvil and tools */
  add(g, rockG(.07, 66, .8), MAT.stone, .2, .05, .1); add(g, box(.12, .04, .06), MAT.bronze, .2, .12, .1);
  add(g, cyl(.006, .006, .12, 5), MAT.wood, .29, .15, .14, 0, 0, .7); add(g, box(.03, .02, .02), MAT.iron, .33, .19, .14);
  /* canopy */
  for (const [x, z] of [[-.42, -.32], [.42, -.32], [-.42, .32], [.42, .32]]) add(g, cyl(.016, .018, .42, 6), MAT.wood, x, .21, z);
  const roof = new THREE.Group(); roof.position.set(0, .44, 0); g.add(roof);
  add(roof, box(.98, .03, .4), MAT.thatch, 0, .06, -.17, .32, 0, 0); add(roof, box(.98, .03, .4), MAT.thatch, 0, .06, .17, -.32, 0, 0);
  add(roof, cyl(.014, .014, 1, 6), MAT.woodDark, 0, .12, 0, 0, 0, Math.PI / 2);
  /* ingots */
  for (let k = 0; k < 4; k++) add(g, box(.07, .02, .03), MAT.bronze, .32, .012 + (k > 1 ? .02 : 0), -.2 + (k % 2) * .04);
  prop(g, 'brass_pot_01', .07, .1, -.22, 0); prop(g, 'wooden_crate_01', .1, -.46, -.42, .3); prop(g, 'wooden_barrels_01', .2, .52, .4, 1);
  blob(g, .65);
  return g;
};
B.arhiv = (r) => {
  const g = new THREE.Group();
  add(g, rbox(.7, .05, .55, .01), MAT.sandstone, 0, .025, 0);
  add(g, rbox(.56, .3, .4, .015), MAT.brick, 0, .2, -.02);
  for (let k = 0; k < 4; k++) add(g, cyl(.025, .03, .3, 10), MAT.stoneLight, -.24 + k * .16, .2, .22);
  add(g, rbox(.66, .045, .52, .01), MAT.sandstone, 0, .37, 0);
  add(g, box(.12, .17, .01), MAT.dark, 0, .135, .185);
  /* clay tablets with writing */
  for (let k = 0; k < 6; k++) { const t = add(g, rbox(.05, .07, .012, .004), MAT.clay, -.28 + k * .02, .085, .3 + (k % 2) * .01, -.3, 0, 0); }
  for (let k = 0; k < 5; k++) add(g, rbox(.07, .012, .05, .004), MAT.clay, .26, .06 + k * .013, .3, 0, r() * .4, 0);
  add(g, cyl(.004, .004, .1, 4), MAT.wood, .2, .06, .33, 0, 0, 1.3);
  prop(g, 'jug_01', .08, -.36, .3, 0); prop(g, 'antique_ceramic_vase_01', .1, .36, .2, 1); prop(g, 'wooden_crate_01', .09, .38, -.25, .4);
  blob(g, .6);
  return g;
};
B.muzej = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) add(g, rbox(.86 - k * .06, .035, .62 - k * .06, .006), MAT.marble, 0, .018 + k * .035, 0);
  add(g, rbox(.66, .3, .36, .01), MAT.marble, 0, .26, -.06);
  for (let k = 0; k < 6; k++) {
    const col = cyl(.022, .026, .32, 14); add(g, col, MAT.marble, -.3 + k * .12, .27, .17);
    add(g, box(.05, .015, .05), MAT.marble, -.3 + k * .12, .435, .17);
  }
  add(g, rbox(.76, .04, .48, .006), MAT.marble, 0, .46, 0);
  const ped = new THREE.Shape(); ped.moveTo(-.38, 0); ped.lineTo(.38, 0); ped.lineTo(0, .13); ped.closePath();
  add(g, new THREE.ExtrudeGeometry(ped, { depth: .44, bevelEnabled: false }), MAT.marble, 0, .48, -.22);
  add(g, box(.36, .03, .01), MAT.gold, 0, .43, .2);
  add(g, box(.1, .18, .01), MAT.dark, 0, .2, .12);
  prop(g, 'antique_ceramic_vase_01', .1, -.36, .32, 0); prop(g, 'brass_pot_01', .07, .36, .32, 0);
  blob(g, .7);
  return g;
};
B.spomenik = (r, ctx) => {
  const g = new THREE.Group(), civ = ctx && ctx.civ || 'egi';
  if (civ === 'egi') {
    add(g, rbox(1.3, .03, 1.3, .01), MAT.sandstone, 0, .015, 0);
    const steps = 14;
    for (let k = 0; k < steps; k++) { const w = 1.05 * (1 - k / steps); add(g, box(w, .07, w), MAT.sandstone, 0, .065 + k * .07, 0, 0, 0, 0); }
    add(g, new THREE.ConeGeometry(.08, .11, 4), MAT.gold, 0, .065 + steps * .07 + .015, 0, 0, Math.PI / 4, 0);
    for (const s of [-1, 1]) { add(g, box(.05, .32, .05), MAT.sandstone, s * .62, .16, .6); add(g, new THREE.ConeGeometry(.036, .06, 4), MAT.gold, s * .62, .35, .6, 0, Math.PI / 4, 0); }
  } else if (civ === 'mez') {
    const tiers = [[1.1, .2], [.8, .18], [.52, .16]]; let y = 0;
    tiers.forEach(([w, h]) => { add(g, rbox(w, h, w * .85, .01), MAT.brick, 0, y + h / 2, 0); y += h; });
    add(g, rbox(.26, .16, .22, .01), MAT.plaster, 0, y + .08, 0); add(g, box(.28, .02, .24), MAT.clothBlue, 0, y + .17, 0);
    add(g, box(.14, .02, .6), MAT.sandstone, 0, .2, .46, -.6, 0, 0);
    add(g, box(.12, .02, .36), MAT.sandstone, 0, .45, .3, -.75, 0, 0);
  } else if (civ === 'ind') {
    add(g, rbox(1.2, .16, 1.1, .01), MAT.brick, 0, .08, 0);
    add(g, box(.5, .02, .34), MAT.waterBlue, -.15, .165, .05);
    for (let k = 0; k < 4; k++) add(g, box(.56 - k * .02, .02, .02), MAT.brick, -.15, .17 + k * .012, -.13 + k * .005);
    for (let k = 0; k < 5; k++) add(g, rbox(.14, .14, .14, .01), MAT.brick, .38, .23, -.42 + k * .2);
    add(g, rbox(.22, .4, .22, .01), MAT.brick, .38, .36, .4); add(g, box(.24, .03, .24), MAT.sandstone, .38, .57, .4);
  } else {
    for (const [x, z, w, d] of [[0, -.5, 1.2, .1], [-.6, 0, .1, 1.1], [.6, 0, .1, 1.1]]) add(g, rbox(w, .26, d, .01), MAT.mud, x, .13, z);
    add(g, rbox(.5, .26, .1, .01), MAT.mud, -.35, .13, .5); add(g, rbox(.5, .26, .1, .01), MAT.mud, .35, .13, .5);
    add(g, rbox(.3, .16, .16, .01), MAT.woodDark, 0, .34, .5);
    const roof = new THREE.ConeGeometry(.26, .12, 4); roof.scale(1.3, 1, .7); add(g, roof, MAT.brick, 0, .48, .5, 0, Math.PI / 4, 0);
    add(g, cyl(.012, .012, .3, 6), MAT.wood, .3, .45, -.5); add(g, new THREE.PlaneGeometry(.14, .09), MAT.cloth, .37, .54, -.5);
  }
  blob(g, .9);
  return g;
};
B.stolp = (r) => {
  const g = new THREE.Group();
  add(g, rbox(.8, .06, .8, .01), MAT.stone, 0, .03, 0);
  /* four layers: Antiquity, the Middle Ages, the Modern Age, the Contemporary Age */
  add(g, rbox(.48, .32, .48, .015), MAT.sandstone, 0, .22, 0);
  for (let k = 0; k < 4; k++) add(g, cyl(.025, .03, .3, 10), MAT.stoneLight, -.18 + k * .12, .22, .25);
  add(g, rbox(.42, .3, .42, .01), MAT.stone, 0, .53, 0);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(g, box(.06, .06, .06), MAT.stone, Math.cos(a) * .19, .71, Math.sin(a) * .19); }
  add(g, rbox(.34, .32, .34, .01), MAT.plaster, 0, .9, 0);
  add(g, cyl(.08, .08, .01, 20), MAT.stoneLight, 0, .95, .172, Math.PI / 2, 0, 0);
  add(g, box(.005, .06, .004), MAT.dark, 0, .965, .18); add(g, box(.045, .005, .004), MAT.dark, .018, .95, .18);
  add(g, rbox(.26, .42, .26, .008), MAT.glass, 0, 1.27, 0);
  for (let k = 0; k < 5; k++) add(g, box(.27, .008, .27), MAT.iron, 0, 1.08 + k * .09, 0);
  add(g, cyl(.006, .01, .3, 6), MAT.iron, 0, 1.63, 0);
  const beam = add(g, new THREE.CylinderGeometry(.012, .04, 5, 16, 1, true), MAT.beam, 0, 4.2, 0, 0, 0, 0, false); beam.renderOrder = 7;
  add(g, new THREE.SphereGeometry(.05, 14, 10), MAT.gold, 0, 1.79, 0);
  blob(g, .7);
  return g;
};
export function buildModel(type, seed, ctx) {
  const r = rng(seed || 1); const g = (B[type] || B.tabor)(r, ctx); g.userData.type = type; g.scale.setScalar(1.3); return g;
}

/* ---------- people (their look changes as the species evolves) ---------- */
let skinMat, furMat, tunicMats, skinMats, hairMats;
function personMats() { if (skinMat) return; skinMat = detailMat(0x6e4a32, { rough: .7 }); skinMats = [skinMat, detailMat(0x8a5a3c, { rough: .7 }), detailMat(0x5a3a26, { rough: .7 }), detailMat(0xa06e4c, { rough: .65 })]; hairMats = [detailMat(0x1c140e, { rough: .9 }), detailMat(0x2e2016, { rough: .9 }), detailMat(0x4a3424, { rough: .9 })]; furMat = triMat('fabric_leather_02', { scale: 9, tint: 0x5a4030 }); tunicMats = [MAT.hide, MAT.hideDark, MAT.cloth, MAT.clothBlue, triMat('brown_leather', { scale: 5, tint: 0xe8d8b8 })]; }
export function buildPerson(look, r) {
  personMats();
  /* look: { h, lean, arm, leg, fur, tunic, quad } from the species data */
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const H = .44 * look.h, fur = look.fur;
  const legL = H * look.leg, torso = H * .34, armL = H * look.arm;
  const tm = fur ? furMat : tunicMats[(r() * tunicMats.length) | 0];
  const skin = fur ? furMat : skinMats[(r() * skinMats.length) | 0], hair = hairMats[(r() * hairMats.length) | 0];
  const hip = new THREE.Group(); hip.position.y = legL; body.add(hip);
  const mkLimb = (len, rad, mat) => { const p = new THREE.Group(); const m = add(p, new THREE.CapsuleGeometry(rad, len - rad * 2, 3, 6), mat, 0, -len / 2, 0); m.castShadow = true; return p; };
  const lL = mkLimb(legL, H * .045, skin), lR = mkLimb(legL, H * .045, skin);
  lL.position.set(-H * .05, 0, 0); lR.position.set(H * .05, 0, 0); hip.add(lL, lR);
  const spine = new THREE.Group(); spine.rotation.x = look.lean * Math.PI / 180; hip.add(spine);
  add(spine, new THREE.CapsuleGeometry(H * .085, torso - H * .1, 3, 8), tm, 0, torso / 2, 0).scale.set(1, 1, .75);
  if (!fur && look.tunic) add(spine, new THREE.CylinderGeometry(H * .09, H * .12, H * .16, 8), tm, 0, H * .02, 0);
  const head = new THREE.Group(); head.position.y = torso + H * .06; spine.add(head);
  add(head, new THREE.SphereGeometry(H * .075, 12, 10).scale(1, 1.08, 1.05), skin, 0, H * .04, 0);
  add(head, new THREE.SphereGeometry(H * .079, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55), hair, 0, H * .05, -H * .012);
  if (!fur) add(head, new THREE.BoxGeometry(H * .018, H * .03, H * .03), skin, 0, H * .035, H * .075);
  if (look.brow) add(head, new THREE.BoxGeometry(H * .11, H * .022, H * .04), skin, 0, H * .07, H * .055);
  if (fur || look.brow) add(spine, new THREE.CylinderGeometry(H * .1, H * .14, H * .1, 9, 1, true), furMat, 0, torso - H * .05, 0);
  if (look.tunic) add(spine, new THREE.TorusGeometry(H * .095, H * .012, 5, 14).rotateX(Math.PI / 2), MAT.hideDark, 0, H * .06, 0);
  const aL = mkLimb(armL, H * .036, skin), aR = mkLimb(armL, H * .036, skin);
  aL.position.set(-H * .11, torso - H * .02, 0); aR.position.set(H * .11, torso - H * .02, 0); spine.add(aL, aR);
  if (look.prop === 'spear') add(aR, new THREE.CylinderGeometry(.004, .004, H * 1.3, 4), MAT.wood, 0, -armL, .02, Math.PI / 2 - .3, 0, 0);
  if (look.prop === 'stone') add(aR, new THREE.DodecahedronGeometry(H * .045, 0), MAT.stoneLight, 0, -armL, 0);
  if (look.prop === 'fire') { add(aR, new THREE.CylinderGeometry(.005, .006, H * .5, 4), MAT.wood, 0, -armL + H * .1, .02, -.6, 0, 0); add(aR, new THREE.SphereGeometry(H * .04, 6, 5), MAT.glow, 0, -armL + H * .3, .14, 0, 0, 0, false); }
  if (look.prop === 'basket') add(aR, new THREE.CylinderGeometry(H * .07, H * .05, H * .08, 8), MAT.thatch, 0, -armL, .03);
  const sh = blob(g, H * .35, 0, 0, .7); sh.position.y = .006;
  g.userData = { lL, lR, aL, aR, body, H };
  return g;
}
export function animatePerson(p, t, moving) {
  const u = p.userData, s = moving ? Math.sin(t * 9) : 0;
  u.lL.rotation.x = s * .6; u.lR.rotation.x = -s * .6; u.aL.rotation.x = -s * .5; u.aR.rotation.x = s * .5 - (moving ? 0 : .2);
  u.body.position.y = moving ? Math.abs(Math.cos(t * 9)) * u.H * .04 : Math.sin(t * 2) * u.H * .006;
}
