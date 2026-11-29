/* Klio · Procedural 3D models: buildings by age, people with skeletons, props and shared materials. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { detailMat } from './world.js';
import { A, U, triMat } from './assets.js';
if (typeof location !== 'undefined' && location.hostname === 'localhost') window.__A = A;
import { clumpMat, crownGeo } from './foliage.js';
import { rng, makeNoise, GLSL_NOISE } from './util.js';
import { smithy, tabletHouse } from './houses.js';
import { museum, timeTower, canal } from './landmarks.js';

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
    thatch: triMat('reed_roof_04', { scale: 3, tint: 0xcdb894 }),
    thatchDark: triMat('thatch_roof_angled', { scale: 3, tint: 0xe0c8a0 }),
    leaves: triMat('reed_roof_04', { scale: 4, tint: 0x8aa060 }),
    clay: triMat('patterned_clay_plaster', { scale: 2, tint: 0xe0b890 }),
    plaster: triMat('patterned_clay_plaster', { scale: 2 }),
    mud: triMat('clay_plaster', { scale: 2, tint: 0xc9a67e }),
    brick: triMat('medieval_red_brick', { scale: 3.2, tint: 0xe8c09a }),
    stone: triMat('rock_wall_02', { scale: 4 }),
    stoneLight: triMat('large_sandstone_blocks', { scale: 4, tint: 0xe6dccb }),
    marble: triMat('white_plaster_rough_01', { scale: 2, tint: 0xf6f2ea, rough: .7 }),
    sandstone: triMat('sandstone_blocks_05', { scale: 3.2 }),
    soil: triMat('clay_plaster', { scale: 3, tint: 0x6a4a30 }),
    plasterW: triMat('white_plaster_rough_01', { scale: 2.6, tint: 0xd2c8b6, rough: .92 }),
    ochre: triMat('patterned_clay_plaster', { scale: 2.4, tint: 0xc48a54 }),
    roofMud: triMat('clay_plaster', { scale: 3, tint: 0xc2a888 }),
    mudDark: triMat('clay_plaster', { scale: 3, tint: 0x7a6048 }),
    veg: triMat('reed_roof_04', { scale: 9, tint: 0x6f8a46 }),
    crown: triMat('reed_roof_04', { scale: 6, tint: 0x7a9650 }),
    wheat: detailMat(0xc8a35a, { rough: .9, wind: .35 }),
    wheatGreen: detailMat(0x80934a, { rough: .9, wind: .35 }),
    copper: detailMat(0x4fa08a, { rough: .6, metal: .3, flat: true }),
    bronze: detailMat(0xb07a3a, { rough: .35, metal: .9 }),
    iron: detailMat(0x4b4a48, { rough: .5, metal: .8 }),
    gold: detailMat(0xe0b04a, { rough: .25, metal: 1 }),
    logs: triMat('beam_wall_01', { scale: 7 }),
    vlogs: triMat('wood_trunk_wall', { scale: 6 }),
    found: triMat('rustic_stone_wall_02', { scale: 7 }),
    wallStone: triMat('castle_wall_slates', { scale: 5.5 }),
    tiles: triMat('clay_roof_tiles_02', { scale: 8, tint: 0xc9a796 }),
    plasterM: triMat('medieval_wall_01', { scale: 3.2 }),
    shingle: triMat('roof_slates_02', { scale: 8, tint: 0xd8ccbc }),
    wattle: triMat('patterned_clay_wall', { scale: 4.5, tint: 0xd8c0a0 }),
    beamDark: triMat('rough_wood', { scale: 9, tint: 0x5e4a3a }),
    thatchThick: triMat('thatch_roof_angled', { scale: 5, tint: 0xd8c09a, side: D }),
    cloth: triMat('fabric_leather_02', { scale: 4, side: D, tint: 0xc0503a }),
    clothBlue: triMat('fabric_leather_02', { scale: 4, side: D, tint: 0x5070a8 }),
    waterBlue: new THREE.MeshStandardMaterial({ color: 0x23464a, roughness: .08, metalness: .2, envMapIntensity: 1.2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 1 }),
    glow: new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a1a, emissiveIntensity: 3.2, roughness: 1 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: .08, metalness: .6, emissive: 0x1a2a38, emissiveIntensity: .4 }),
    beam: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, .5), transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }),
  });
}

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
function log(g, len, r, x, y, z, ry, rz = Math.PI / 2) { r *= .55; if (rz === Math.PI / 2 && Math.abs(y - r / .55) < 1e-6) y = r; return add(g, cyl(r, r * 1.08, len, 7), MAT.bark, x, y, z, 0, ry, rz); }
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
  s *= .7; const f = new THREE.Group(); f.position.set(x, y, z); f.scale.setScalar(s); g.add(f);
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

export function prop(g, name, height, x, z, ry = 0, y = 0) {
  const M = A.models[name]; if (!M) return null;
  if (!prop.real) height *= .4;
  const s = height / M.h, grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.scale.setScalar(s);
  M.parts.forEach(p => { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; grp.add(m); });
  g.add(grp); return grp;
}
export function propM(g, name, metres, x, z, ry = 0, y = 0) { prop.real = true; const o = prop(g, name, metres / 16, x, z, ry, y); prop.real = false; return o; }

const B = {};

B.tabor = (r) => {
  const g = new THREE.Group();
  fire(g, 0, 0, 0, 1.1, true);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .3; log(g, .2, .028, Math.cos(a) * .3, .028, Math.sin(a) * .3, -a + Math.PI / 2); }
  const lean = new THREE.Group(); lean.position.set(-.4, 0, -.32); lean.rotation.y = .6; lean.scale.setScalar(.6); g.add(lean);
  for (let k = 0; k < 7; k++) add(lean, cyl(.012, .016, .46, 5), MAT.bark, -.18 + k * .06, .17, 0, -.55, 0, (r() - .5) * .1);
  add(lean, box(.48, .02, .3), MAT.leaves, 0, .2, .05, -.55 + Math.PI / 2 - Math.PI / 2, 0, 0);
  add(lean, cyl(.018, .018, .5, 6), MAT.bark, 0, .37, -.1, 0, 0, Math.PI / 2);
  add(g, rockG(.05, 4, .5), MAT.stone, .32, .02, -.18);
  add(g, new THREE.CircleGeometry(.12, 10).rotateX(-Math.PI / 2), MAT.hide, -.12, .006, .34, 0, .4, 0);
  prop(g, 'dry_branches_medium_01', .12, .34, .16, 1.2); prop(g, 'wooden_bowl_01', .04, -.2, .26, 0);
  blob(g, .5);
  return g;
};
B.gnezdo = (r) => {
  const g = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const t = new THREE.Group(); t.position.set(k ? .26 : -.18, 0, k ? -.14 : .12); t.rotation.y = r() * 6.28; g.add(t);
    const hgt = .78 + r() * .2;
    add(t, cyl(.035, .06, hgt, 7), MAT.bark, 0, hgt / 2, 0, (r() - .5) * .12, 0, (r() - .5) * .12);
    for (let b = 0; b < 4; b++) { const a = b / 4 * 6.28 + r(); add(t, cyl(.012, .022, .32, 5), MAT.bark, Math.cos(a) * .1, hgt * .78, Math.sin(a) * .1, Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    { const cr = new THREE.Mesh(crownGeo(k * 13 + 5, .3, new THREE.Vector3(0, hgt + .1, 0), 16), clumpMat()); cr.castShadow = cr.receiveShadow = true; t.add(cr); }
    add(t, new THREE.TorusGeometry(.085, .028, 5, 12).rotateX(Math.PI / 2), MAT.bark, .02, hgt * .74, .03);
    add(t, new THREE.CircleGeometry(.08, 10).rotateX(-Math.PI / 2), MAT.leaves, .02, hgt * .74 + .01, .03);
  }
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
  mk(-.12, -.05, .6, 0); mk(.22, .2, .48, 1.2);
  add(g, cyl(.006, .006, .12, 5), MAT.wood, -.38, .06, .28); add(g, cyl(.006, .006, .12, 5), MAT.wood, -.26, .06, .33);
  add(g, cyl(.005, .005, .14, 5), MAT.wood, -.32, .115, .305, 0, -.4, Math.PI / 2);
  add(g, new THREE.PlaneGeometry(.12, .08), MAT.hide, -.32, .075, .305, 0, -.4 + Math.PI / 2 - Math.PI / 2, 0);
  return g;
};
B.delavnica = (r) => {
  const g = new THREE.Group();
  add(g, rockG(.16, 21, .55), MAT.stone, 0, .06, 0);
  add(g, rockG(.1, 22, .6), MAT.stone, .3, .04, .12);
  log(g, .3, .045, -.25, .045, .18, .8);
  for (let k = 0; k < 5; k++) {
    const ax = new THREE.SphereGeometry(.014, 7, 5); ax.scale(.65, .25, 1.15);
    const p = ax.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setX(i, p.getX(i) * (1 - p.getZ(i) * 34));
    ax.computeVertexNormals();
    add(g, ax, MAT.stoneLight, -.06 + k * .03, .118 + (k % 2) * .004, -.02 + (k % 2) * .03, 0, r() * 3, 0);
  }
  for (let k = 0; k < 26; k++) add(g, new THREE.TetrahedronGeometry(.004 + r() * .005), MAT.stoneLight, (r() - .5) * .55, .008, (r() - .5) * .55, r() * 3, r() * 3, 0, false);
  add(g, rockG(.035, 23, .9), MAT.stone, .12, .14, .05);
  prop(g, 'wicker_basket_02', .12, .32, -.25, .3);
  blob(g, .5);
  return g;
};
B.ognjisce = (r) => {
  const g = new THREE.Group();
  fire(g, 0, 0, 0, 1.35, true);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; log(g, .24, .03, Math.cos(a) * .36, .03, Math.sin(a) * .36, -a + Math.PI / 2); }
  add(g, cyl(.005, .005, .13, 5), MAT.woodDark, -.07, .062, 0, 0, 0, .25); add(g, cyl(.005, .005, .13, 5), MAT.woodDark, .07, .062, 0, 0, 0, -.25);
  add(g, cyl(.004, .004, .17, 5), MAT.woodDark, 0, .118, 0, 0, 0, Math.PI / 2);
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
  add(g, cyl(.004, .005, .15, 5), MAT.wood, .35, .075, -.3); add(g, new THREE.ConeGeometry(.007, .018, 5), MAT.stoneLight, .35, .159, -.3);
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
    const lad = new THREE.Group(); lad.position.set(w * .2, h, 0); lad.rotation.z = .15; t.add(lad);
    add(lad, cyl(.005, .005, .22, 4), MAT.wood, -.025, .1, 0); add(lad, cyl(.005, .005, .22, 4), MAT.wood, .025, .1, 0);
    for (let k = 0; k < 4; k++) add(lad, cyl(.004, .004, .05, 4), MAT.wood, 0, .03 + k * .05, 0, 0, 0, Math.PI / 2);
    add(t, box(.06, .05, .01), MAT.dark, -w * .2, h * .6, d / 2 + .002);
    add(t, box(.08, .04, .01), MAT.dark, w * .25, h * .66, d / 2 + .002);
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
  const n = 2600, stalk = new THREE.CylinderGeometry(.0014, .0019, .055, 4).translate(0, .0275, 0);
  const head = new THREE.CylinderGeometry(.0028, .0018, .017, 6).translate(0, .062, 0);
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
  const sc = new THREE.Group(); sc.position.set(.45, 0, -.2); sc.scale.setScalar(.38); g.add(sc);
  add(sc, cyl(.008, .008, .34, 5), MAT.wood, 0, .17, 0); add(sc, cyl(.006, .006, .2, 5), MAT.wood, 0, .26, 0, 0, 0, Math.PI / 2);
  add(sc, new THREE.ConeGeometry(.06, .14, 7), MAT.cloth, 0, .19, 0); add(sc, new THREE.SphereGeometry(.03, 8, 6), MAT.thatch, 0, .33, 0);
  for (let k = 0; k < 4; k++) add(g, new THREE.ConeGeometry(.02, .07, 9), MAT.thatch, -.55 + k * .04, .035, .45);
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
  const sh = new THREE.Group(); sh.position.set(.22, 0, -.3); g.add(sh);
  add(sh, cyl(.018, .022, .42, 6), MAT.wood, -.05, .21, 0); add(sh, cyl(.018, .022, .42, 6), MAT.wood, .05, .21, 0);
  add(sh, cyl(.01, .01, .14, 5), MAT.woodDark, 0, .4, 0, 0, 0, Math.PI / 2);
  const arm = new THREE.Group(); arm.position.set(0, .4, 0); arm.userData.dyn = true; sh.add(arm);
  add(arm, cyl(.009, .012, .8, 5), MAT.wood, 0, 0, 0, Math.PI / 2, 0, 0);
  add(arm, rockG(.05, 77), MAT.stone, 0, -.03, -.36);
  add(arm, cyl(.002, .002, .25, 3), MAT.woodDark, 0, -.12, .39);
  add(arm, cyl(.035, .028, .05, 8, true), MAT.clay, 0, -.25, .39);
  g.userData.tick = t => { arm.rotation.x = Math.sin(t * 1.1) * .32; };
  prop(g, 'wooden_bucket_01', .08, .38, -.12, 0);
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
  const tr = new THREE.Group(); tr.position.set(-.08, 0, .32); tr.scale.setScalar(.45); g.add(tr);
  for (let k = 0; k < 9; k++) add(tr, box(.16, .012, .025), MAT.woodDark, 0, .006, .06 + k * .07, 0, 0, 0, false);
  add(tr, box(.008, .01, .62), MAT.iron, -.05, .014, .34, 0, 0, 0, false); add(tr, box(.008, .01, .62), MAT.iron, .05, .014, .34, 0, 0, 0, false);
  add(tr, rbox(.13, .07, .17, .01), MAT.wood, 0, .065, .4);
  for (let k = 0; k < 6; k++) add(tr, rockG(.025, k + 120, .9), k % 2 ? MAT.copper : MAT.bronze, (r() - .5) * .08, .11, .4 + (r() - .5) * .1);
  for (let k = 0; k < 4; k++) add(tr, cyl(.016, .016, .01, 8), MAT.iron, k % 2 ? .07 : -.07, .025, .34 + (k > 1 ? .12 : 0), 0, 0, Math.PI / 2);
  for (let k = 0; k < 7; k++) add(g, rockG(.04, k + 140), k % 3 ? MAT.stone : MAT.copper, .3 + (r() - .5) * .2, .02, .1 + (r() - .5) * .3);
  add(g, cyl(.003, .003, .06, 4), MAT.wood, .2, .015, .35, 0, 0, 1.2); add(g, new THREE.ConeGeometry(.005, .025, 4), MAT.iron, .228, .027, .35, 0, 0, -.4);
  blob(g, .6);
  return g;
};
B.kovacnica = (r) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(.09, .16, .32, 12), MAT.mud, -.15, .16, -.05);
  add(g, new THREE.CylinderGeometry(.05, .09, .12, 12), MAT.clay, -.15, .37, -.05);
  add(g, new THREE.CircleGeometry(.05, 12), MAT.glow, -.15, .08, .1, 0, 0, 0, false).rotation.x = -.1;
  add(g, new THREE.CylinderGeometry(.045, .045, .01, 12), MAT.glow, -.15, .43, -.05, 0, 0, 0, false);
  g.userData.emit = [{ p: V3(-.15, .45, -.05), kind: 'smoke', rate: 1.2 }, { p: V3(-.15, .45, -.05), kind: 'ember', rate: .7 }];
  add(g, new THREE.SphereGeometry(.06, 10, 8).scale(1.4, .6, 1), MAT.hideDark, -.38, .06, .02);
  add(g, cyl(.01, .01, .16, 5), MAT.wood, -.29, .07, .04, 0, 0, Math.PI / 2 + .2);
  add(g, rockG(.07, 66, .8), MAT.stone, .2, .05, .1); add(g, box(.12, .04, .06), MAT.bronze, .2, .12, .1);
  add(g, cyl(.006, .006, .12, 5), MAT.wood, .29, .15, .14, 0, 0, .7); add(g, box(.03, .02, .02), MAT.iron, .33, .19, .14);
  for (const [x, z] of [[-.42, -.32], [.42, -.32], [-.42, .32], [.42, .32]]) add(g, cyl(.016, .018, .42, 6), MAT.wood, x, .21, z);
  const roof = new THREE.Group(); roof.position.set(0, .44, 0); g.add(roof);
  add(roof, box(.98, .03, .4), MAT.thatch, 0, .06, -.17, .32, 0, 0); add(roof, box(.98, .03, .4), MAT.thatch, 0, .06, .17, -.32, 0, 0);
  add(roof, cyl(.014, .014, 1, 6), MAT.woodDark, 0, .12, 0, 0, 0, Math.PI / 2);
  for (let k = 0; k < 4; k++) add(g, box(.07, .02, .03), MAT.bronze, .32, .012 + (k > 1 ? .02 : 0), -.2 + (k % 2) * .04);
  prop(g, 'brass_pot_01', .07, .1, -.22, 0); prop(g, 'wooden_crate_01', .1, -.46, -.42, .3); prop(g, 'Barrel_01', .14, .52, .4, 1);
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
B.kovacnica = (r) => { const g = smithy(r); prop(g, 'Barrel_01', .14, .56, .42, 1); prop(g, 'wooden_crate_01', .1, -.5, -.42, .3); blob(g, .7); return g; };
B.muzej = (r) => { const g = museum(); prop(g, 'antique_ceramic_vase_01', .1, -.4, .5, 0); prop(g, 'brass_pot_01', .07, .4, .5, 0); blob(g, .75); return g; };
B.stolp = (r) => { const g = timeTower(); blob(g, .7); return g; };
B.kanal = (r, ctx) => { const g = canal(r, ctx && ctx.dir != null ? ctx.dir : 0); prop(g, 'wooden_bucket_01', .08, .38, -.12, 0); return g; };
B.arhiv = (r) => { const g = tabletHouse(r); prop(g, 'jug_01', .08, -.38, .32, 0); prop(g, 'antique_ceramic_vase_01', .1, .4, .22, 1); blob(g, .65); return g; };
export function buildModel(type, seed, ctx) {
  const r = rng(seed || 1); const g = (B[type] || B.tabor)(r, ctx); g.userData.type = type; g.scale.setScalar(1.3); return g;
}

const BN = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'shL', 'uaL', 'faL', 'haL', 'shR', 'uaR', 'faR', 'haR', 'thL', 'snL', 'ftL', 'thR', 'snR', 'ftR'];
const BP = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 1, 14, 15, 1, 17, 18];
const BX = Object.fromEntries(BN.map((n, i) => [n, i]));
const SKIN = [0xb88262, 0xa8714f, 0x9a6444, 0x8a593b, 0xc28e6b, 0x7a4e33];
const HAIR = [0x1c1410, 0x2a1d15, 0x3f2b1d, 0x5a3f28, 0x765537, 0x231912, 0x8a6a48];
const FUR = [0x3a2a1c, 0x4a3422, 0x30241a, 0x55402c];
const CL = { linen: 0xc9bc9c, wool: 0xb39d78, brown: 0x7a5a3a, red: 0x93392a, blue: 0x3d5777, yellow: 0xbc983c, green: 0x5b6a39, dark: 0x463a30, white: 0xebe5d6, ochre: 0xa9733a };
const LEATHER = [0x6a4a2e, 0x4c3420, 0x7d5d3c];
const HIDE = [0x8a6a48, 0x6f5338, 0x987854, 0x5e4630];
let pMat;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color(), _Y = new THREE.Vector3(0, 1, 0);
const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function personBuilder() {
  const P = [], N = [], C = [], SI = [], SW = [], I = [];
  return {
    add(geo, m, hex, wf, o = {}) {
      const pos = geo.attributes.position, nor = geo.attributes.normal, base = P.length / 3; _nm.getNormalMatrix(m);
      const cc = new THREE.Color(hex), gl = o.glow || 1;
      for (let k = 0; k < pos.count; k++) {
        _v.fromBufferAttribute(pos, k).applyMatrix4(m); _n.fromBufferAttribute(nor, k).applyMatrix3(_nm).normalize();
        if (o.jag) _v.y -= o.jag(_v);
        P.push(_v.x, _v.y, _v.z); N.push(_n.x, _n.y, _n.z);
        const sh = (o.flat ? 1 : .74 + .26 * (_n.y * .5 + .5)) * (1 + (hsh(_v.x * 40, _v.y * 40, _v.z * 40) - .5) * (o.noise ?? .1)) * gl;
        _c.copy(cc); if (o.tint) o.tint(_v, _c);
        C.push(_c.r * sh, _c.g * sh, _c.b * sh);
        const w = wf(_v); let tot = 0; for (const x of w) tot += x[1];
        for (let q = 0; q < 4; q++) { const x = w[q]; SI.push(x ? x[0] : 0); SW.push(x ? x[1] / tot : 0); }
      }
      if (geo.index) for (let k = 0; k < geo.index.count; k++) I.push(base + geo.index.getX(k)); else for (let k = 0; k < pos.count; k++) I.push(base + k);
      geo.dispose();
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
      g.setIndex(I); return g;
    },
  };
}
function tubeGeo(ra, rb, len, rs = 8, bulge = 0, bp = .4) {
  const pts = [];
  for (let k = 0; k <= 3; k++) { const a = -Math.PI / 2 + k / 3 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * ra, Math.sin(a) * ra)); }
  for (let k = 1; k < 7; k++) { const s = k / 7; pts.push(new THREE.Vector2(ra + (rb - ra) * s + bulge * ra * Math.exp(-Math.pow((s - bp) / .26, 2)), s * len)); }
  for (let k = 0; k <= 3; k++) { const a = k / 3 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * rb, len + Math.sin(a) * rb)); }
  return new THREE.LatheGeometry(pts, rs);
}
const M4 = (pos, q, sc) => new THREE.Matrix4().compose(pos, q || new THREE.Quaternion(), sc || new THREE.Vector3(1, 1, 1));
function along(a, b, sx = 1, sz = 1) { const d = b.clone().sub(a), len = d.length(); return { m: M4(a, new THREE.Quaternion().setFromUnitVectors(_Y, d.normalize()), new THREE.Vector3(sx, 1, sz)), len }; }
function segW(a, b, self, prev, next) {
  const d = b.clone().sub(a), l2 = d.lengthSq();
  return v => { const s = Math.min(1, Math.max(0, _w.copy(v).sub(a).dot(d) / l2));
    if (prev != null && s < .22) return [[self, .5 + .5 * s / .22], [prev, .5 - .5 * s / .22]];
    if (next != null && s > .78) return [[self, 1 - .5 * (s - .78) / .22], [next, .5 * (s - .78) / .22]];
    return [[self, 1]]; };
}
function yW(stops) {
  return v => { const y = v.y; if (y <= stops[0][0]) return [[stops[0][1], 1]];
    for (let k = 1; k < stops.length; k++) if (y <= stops[k][0]) { const f = (y - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]); return [[stops[k - 1][1], 1 - f], [stops[k][1], f]]; }
    return [[stops[stops.length - 1][1], 1]]; };
}
const one = b => () => [[b, 1]];

export function buildPerson(look, r) {
  if (!pMat) pMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .7 });
  const pick = a => a[(r() * a.length) | 0];
  const H = .33 * look.h, st = look.stage ?? (look.tunic ? 7 : look.fur ? 1 : 4), fem = r() < .5, fur = !!look.fur, civ = look.civ || null;
  const wF = Math.min(1.35, Math.max(.85, (look.w || 4.4) / 4.6)) * (fem ? .93 : 1);
  const hipY = H * look.leg * (fem ? .99 : 1), kneeY = hipY * .53, ankY = H * .045, shY = H * .815, nkY = H * .872;
  const span = shY - hipY, sx = H * .108 * wF * (fem ? .92 : 1), hx = H * .056 * wF * (fem ? 1.1 : 1);
  const armL = H * (look.arm + .05), ua = armL * .44, fa = armL * .36, hd = armL * .2;
  const J = {
    root: [0, 0, 0], hips: [0, hipY, 0], spine: [0, hipY + span * .3, 0], chest: [0, hipY + span * .62, 0], neck: [0, shY + H * .012, -H * .006], head: [0, nkY, 0],
    shL: [H * .02, shY - H * .012, 0], uaL: [sx, shY - H * .016, 0], faL: [sx + H * .014, shY - H * .016 - ua, -H * .01], haL: [sx + H * .018, shY - H * .016 - ua - fa, H * .004],
    thL: [hx, hipY, 0], snL: [hx * .92, kneeY, H * .008], ftL: [hx * .86, ankY, -H * .006],
  };
  for (const k of ['sh', 'ua', 'fa', 'ha', 'th', 'sn', 'ft']) { const v = J[k + 'L']; J[k + 'R'] = [-v[0], v[1], v[2]]; }
  const V = n => new THREE.Vector3(...J[n]), b = BX;
  const skin = fur ? pick(FUR) : look.brow ? pick(SKIN.slice(2)) : pick(SKIN), hair = fur ? skin : (st >= 6 && r() < .07 ? 0x8b8680 : pick(HAIR));
  const face = fur ? new THREE.Color(skin).lerp(new THREE.Color(0x6e5040), .55).getHex() : skin;
  const pb = personBuilder();
  const C = {};
  if (civ === 'egi' && st >= 10) { C.top = fem ? CL.white : null; C.skirt = CL.white; C.long = fem; C.collar = 0x2f6aa0; C.hairBob = true; }
  else if (civ === 'mez' && st >= 10) { C.top = pick([CL.wool, CL.red, CL.blue, CL.linen]); C.long = true; C.fringe = true; }
  else if (civ === 'ind' && st >= 10) { C.top = pick([CL.ochre, CL.red, CL.white, CL.yellow]); C.long = fem; C.shawl = pick([CL.red, CL.green, CL.yellow]); }
  else if (civ === 'kit' && st >= 10) { C.top = pick([CL.dark, CL.blue, CL.brown, CL.green]); C.long = true; C.wide = true; C.bun = true; }
  else if (st >= 6 || look.tunic) { C.top = st >= 8 ? pick([CL.linen, CL.wool, CL.red, CL.blue, CL.brown, CL.green, CL.yellow]) : pick([CL.linen, CL.wool, CL.brown, CL.wool]); C.long = fem && st >= 7; C.cloak = st >= 8 && r() < .4 ? pick([CL.brown, CL.dark, CL.red, CL.blue]) : null; C.trousers = !fem && st >= 8 && r() < .45 ? pick([CL.brown, CL.dark, CL.wool]) : null; }
  else if (look.brow || st >= 3) { C.loin = pick(HIDE); C.cape = r() < .7 ? pick(HIDE) : null; }
  const shoe = C.top || C.skirt ? pick(LEATHER) : null;
  const legC = C.trousers || (fur ? skin : skin);
  const torsoProfile = (inf, bot) => { const R = (h, w) => new THREE.Vector2(w * wF + inf, h); return [
    new THREE.Vector2(0, bot), R(bot + H * .025, H * .07), R(hipY - H * .02, (fem ? .112 : .1) * H), R(hipY + span * .2, (fem ? .102 : .096) * H), R(hipY + span * .4, (fem ? .08 : .09) * H),
    R(hipY + span * .7, (fem ? .096 : .106) * H), R(shY - H * .03, .112 * H), R(shY + H * .004, .085 * H), new THREE.Vector2(H * .04 + inf, shY + H * .02), new THREE.Vector2(H * .034, nkY + H * .01)]; };
  const twY = yW([[hipY, b.hips], [hipY + span * .3, b.spine], [hipY + span * .62, b.chest], [shY + H * .02, b.chest], [nkY, b.neck]]);
  const shoulderW = (base, side) => v => { const w = base(v), ax = Math.abs(v.x), f = Math.min(1, Math.max(0, (ax - H * .07) / (H * .045))) * Math.min(1, Math.max(0, 1 - (shY - v.y) / (H * .09))) * .45;
    if (f <= 0) return w; return [...w.map(x => [x[0], x[1] * (1 - f)]).slice(0, 3), [v.x > 0 ? b.uaL : b.uaR, f]]; };
  const torsoC = C.top || skin;
  pb.add(new THREE.LatheGeometry(torsoProfile(0, hipY - H * .085), 14), M4(new THREE.Vector3(0, 0, -H * .004), null, new THREE.Vector3(1, 1, fem ? .66 : .62)), torsoC, shoulderW(twY), { tint: C.top || fur ? null : (v, c) => { if (v.y < hipY + span * .1) c.multiplyScalar(.92); } });
  const nk0 = new THREE.Vector3(0, shY - H * .01, -H * .006), nk1 = new THREE.Vector3(0, nkY + H * .03, 0), NK = along(nk0, nk1);
  pb.add(tubeGeo(H * .033 * wF, H * .03, NK.len, 8), NK.m, face, segW(nk0, nk1, b.neck, b.chest, b.head));
  const hc = new THREE.Vector3(0, nkY + H * .066, H * .006), pro = fur || look.brow ? H * .022 : 0;
  const ell = (c, rx, ry, rz, ws = 12, hs = 9, rot) => { const g = new THREE.SphereGeometry(1, ws, hs); return [g, M4(c, rot ? new THREE.Quaternion().setFromEuler(rot) : null, new THREE.Vector3(rx, ry, rz))]; };
  const add = (gm, hex, w, o) => pb.add(gm[0], gm[1], hex, w, o);
  add(ell(hc, H * .054, H * .067, H * .061), face, one(b.head));
  add(ell(new THREE.Vector3(0, nkY + H * .03, H * .026 + pro), H * .044, H * .034, H * .044, 10, 7), face, one(b.head));
  add(ell(new THREE.Vector3(0, nkY + H * .062, H * .066 + pro * .6), H * .01, H * .017, H * .013, 6, 5), face, one(b.head), { noise: .02 });
  for (const s of [-1, 1]) { add(ell(new THREE.Vector3(s * H * .022, nkY + H * .074, H * .066), H * .008, H * .006, H * .005, 6, 4), 0x1a120d, one(b.head), { flat: true, noise: 0 });
    add(ell(new THREE.Vector3(s * H * .057, nkY + H * .066, -H * .002), H * .008, H * .016, H * .012, 6, 5), face, one(b.head)); }
  if (look.brow || fur) add(ell(new THREE.Vector3(0, nkY + H * .086, H * .052 + pro * .6), H * .056, H * .014, H * .022, 10, 5), face, one(b.head));
  const capG = new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI * (C.hairBob ? .66 : .56));
  pb.add(capG, M4(hc.clone().add(new THREE.Vector3(0, H * .006, -H * .006)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.42, 0, 0)), new THREE.Vector3(H * .059, H * .072, H * .067)), hair, one(b.head), { noise: .25 });
  const hstyle = fur ? 'none' : C.bun ? 'bun' : C.hairBob ? 'none' : fem ? pick(['long', 'long', 'braid', 'bun']) : pick(['none', 'none', 'long']);
  if (hstyle === 'long') add(ell(new THREE.Vector3(0, nkY + H * (fem ? .02 : .04), -H * .042), H * .054, H * (fem ? .09 : .055), H * .03, 10, 7), hair, yW([[nkY - H * .06, b.neck], [nkY + H * .03, b.head]]), { noise: .2 });
  if (hstyle === 'bun') add(ell(new THREE.Vector3(0, nkY + H * .118, -H * .05), H * .026, H * .024, H * .026, 8, 6), hair, one(b.head), { noise: .2 });
  if (hstyle === 'braid') { const a0 = new THREE.Vector3(0, nkY + H * .04, -H * .062), a1 = new THREE.Vector3(0, shY - H * .13, -H * .08), T = along(a0, a1); pb.add(tubeGeo(H * .016, H * .01, T.len, 6), T.m, hair, yW([[shY - H * .1, b.chest], [nkY, b.neck], [nkY + H * .04, b.head]]), { noise: .2 }); }
  if (!fem && !fur && (st >= 3 && r() < (C.fringe ? .9 : .45))) add(ell(new THREE.Vector3(0, nkY + H * .028, H * .046 + pro * .8), H * .046, H * .042, H * .03, 10, 7), hair, one(b.head), { noise: .22 });
  for (const S of ['L', 'R']) {
    const s0 = V('ua' + S), e = V('fa' + S), w = V('ha' + S), U = along(s0, e), F = along(e, w);
    pb.add(tubeGeo(H * .036 * wF, H * .027 * wF, U.len, 8, .14, .35), U.m, C.wide ? C.top : skin, segW(s0, e, b['ua' + S], b['sh' + S], b['fa' + S]));
    pb.add(tubeGeo(H * .027 * wF, H * .02, F.len, 8, .2, .25), F.m, C.wide ? C.top : skin, segW(e, w, b['fa' + S], b['ua' + S], b['ha' + S]));
    add(ell(w.clone().add(new THREE.Vector3(0, -hd * .45, H * .004)), H * .017, hd * .5, H * .024, 8, 6), fur ? face : skin, one(b['ha' + S]));
    if (C.top && !C.wide) { const m = s0.clone().lerp(e, .5), T = along(s0.clone().add(new THREE.Vector3(0, H * .01, 0)), m); pb.add(tubeGeo(H * .044 * wF, H * .039 * wF, T.len, 8), T.m, C.top, segW(s0, m, b['ua' + S], b['sh' + S], null)); }
    if (C.wide) { const T = along(e.clone().add(new THREE.Vector3(0, H * .02, 0)), w.clone().add(new THREE.Vector3(0, H * .02, 0))); pb.add(tubeGeo(H * .034, H * .055, T.len, 8), T.m, C.top, segW(e, w, b['fa' + S], b['ua' + S], null)); }
    const h0 = V('th' + S), k = V('sn' + S), a = V('ft' + S), Tg = along(h0, k), Sh = along(k, a);
    pb.add(tubeGeo(H * .062 * wF, H * .039, Tg.len, 8, .1, .3), Tg.m, legC, segW(h0, k, b['th' + S], b.hips, b['sn' + S]));
    pb.add(tubeGeo(H * .039, H * .025, Sh.len, 8, .24, .3), Sh.m, C.trousers ? legC : skin, segW(k, a, b['sn' + S], b['th' + S], b['ft' + S]));
    add(ell(a.clone().add(new THREE.Vector3(0, -H * .022, H * .042)), H * .028, H * .022, H * .07, 8, 6), shoe || (fur ? face : skin), one(b['ft' + S]));
  }
  const skirtW = (hem) => v => { if (v.y >= hipY) return shoulderW(twY)(v);
    const s = Math.min(1, (hipY - v.y) / Math.max(.001, hipY - hem)) * (C.long ? .22 : .6), tL = Math.min(1, Math.max(0, .5 + v.x / (hx * 3.2)));
    return [[b.hips, 1 - s], [b.thL, s * tL], [b.thR, s * (1 - tL)]]; };
  if (C.top || C.skirt) {
    const hem = C.long ? ankY + H * .05 : C.skirt && !C.top ? hipY - H * .17 : hipY - H * .17, top = C.top ? shY + H * .006 : hipY + H * .04;
    const flare = (C.long ? 1.75 : 1.45) * H * .108 * wF, prof = [];
    const base = torsoProfile(H * .007, hipY);
    for (const p of base) if (p.y >= top - H * .001 && p.y <= top + .0001 || (p.y < top && p.y > hipY - H * .01)) prof.push(p);
    prof.sort((p, q) => p.y - q.y);
    const pts = [new THREE.Vector2(flare, hem), new THREE.Vector2(flare * .93, hem + (hipY - hem) * .35), new THREE.Vector2(H * .13 * wF, hipY - H * .015), new THREE.Vector2(H * .118 * wF, hipY + H * .01), ...prof.filter(p => p.y > hipY + H * .015 && p.y <= top), new THREE.Vector2(H * .04, top + H * .008)];
    pb.add(new THREE.LatheGeometry(pts, 14), M4(new THREE.Vector3(0, 0, -H * .004), null, new THREE.Vector3(1, 1, fem ? .72 : .7)), C.top || C.skirt, skirtW(hem), { jag: C.fringe ? v => (v.y < hem + H * .01 ? hsh(v.x * 90, 0, v.z * 90) * H * .02 : 0) : null,
      tint: (v, c) => { if (v.y < hem + H * .03) c.multiplyScalar(.82); } });
    if (!C.wide) pb.add(new THREE.TorusGeometry(H * .1 * wF + H * .012, H * .008, 5, 18).rotateX(Math.PI / 2), M4(new THREE.Vector3(0, hipY + span * .18, -H * .004), null, new THREE.Vector3(1, 1, .66)), pick(LEATHER), yW([[hipY, b.hips], [hipY + span * .3, b.spine]]), { noise: .05 });
  }
  if (C.collar) pb.add(new THREE.TorusGeometry(H * .055, H * .016, 5, 16).rotateX(Math.PI / 2 - .25), M4(new THREE.Vector3(0, shY + H * .008, H * .006), null, new THREE.Vector3(1.1, 1, .9)), C.collar, one(b.chest), { tint: (v, c) => { if (hsh(v.x * 200, v.z * 200, 0) > .55) c.setHex(0xd8a640); } });
  if (C.shawl) { const g = new THREE.CylinderGeometry(H * .12, H * .13, H * .06, 14, 1, true).rotateZ(.5); pb.add(g, M4(new THREE.Vector3(0, shY - H * .07, -H * .004), null, new THREE.Vector3(1, 1, .7)), C.shawl, one(b.chest)); }
  if (C.loin) pb.add(new THREE.CylinderGeometry(H * .118 * wF, H * .14 * wF, H * .12, 12, 2, true), M4(new THREE.Vector3(0, hipY - H * .03, -H * .004), null, new THREE.Vector3(1, 1, .74)), C.loin, skirtW(hipY - H * .09),
    { jag: v => (v.y < hipY - H * .08 ? hsh(v.x * 70, 1, v.z * 70) * H * .03 : 0), noise: .2 });
  if (C.cape) pb.add(new THREE.CylinderGeometry(H * .1, H * .15 * wF, span * .62, 14, 3, true), M4(new THREE.Vector3(0, shY - span * .28, -H * .006), null, new THREE.Vector3(1.04, 1, .78)), C.cape, yW([[shY - span * .6, b.spine], [shY - H * .04, b.chest]]),
    { jag: v => (v.y < shY - span * .5 ? hsh(v.x * 60, 2, v.z * 60) * H * .05 : 0), noise: .28, tint: (v, c) => c.multiplyScalar(.85 + hsh(v.x * 30, v.y * 30, 9) * .3) });
  if (C.cloak) { const hemY = kneeY - H * .02; pb.add(new THREE.CylinderGeometry(H * .1, H * .17, shY - hemY, 12, 4, true, Math.PI * .58, Math.PI * .84), M4(new THREE.Vector3(0, (shY + hemY) / 2 - H * .01, -H * .02), null, new THREE.Vector3(1, 1, .82)), C.cloak, yW([[hipY - H * .05, b.hips], [hipY + span * .3, b.spine], [shY - H * .03, b.chest]]), { tint: (v, c) => { if (v.y < hemY + H * .03) c.multiplyScalar(.8); } });
    add(ell(new THREE.Vector3(sx * .62, shY - H * .01, H * .05), H * .012, H * .012, H * .008, 6, 5), 0xd8a640, one(b.chest), { flat: true, noise: 0 }); }
  const hR = V('haR').add(new THREE.Vector3(0, -hd * .45, H * .01)), hL = V('haL').add(new THREE.Vector3(0, -hd * .45, H * .01));
  const tipC = st >= 9 ? 0x6c6a66 : st >= 8 ? 0xa8783a : 0x8a8478;
  const shaft = (p0, p1, rad, hex, bone) => { const T = along(p0, p1); pb.add(new THREE.CylinderGeometry(rad, rad, T.len, 5).translate(0, T.len / 2, 0), T.m, hex, one(bone), { noise: .05 }); };
  if (look.prop === 'spear') { const p0 = hR.clone().add(new THREE.Vector3(0, -H * .3, H * .03)), p1 = hR.clone().add(new THREE.Vector3(0, H * .72, H * .05)); shaft(p0, p1, H * .007, 0x8a6a44, b.haR);
    pb.add(new THREE.ConeGeometry(H * .016, H * .07, 5).translate(0, H * .035, 0), along(p1, p1.clone().add(new THREE.Vector3(0, 1, .07))).m, tipC, one(b.haR), { flat: true }); }
  if (look.prop === 'basket') { pb.add(new THREE.CylinderGeometry(H * .058, H * .044, H * .075, 10), M4(hL.clone().add(new THREE.Vector3(H * .03, -H * .055, 0))), 0xb08e58, one(b.haL), { noise: .3, tint: (v, c) => { if (hsh(0, v.y * 300, 0) > .5) c.multiplyScalar(.8); } });
    pb.add(new THREE.TorusGeometry(H * .058, H * .006, 4, 12).rotateX(Math.PI / 2), M4(hL.clone().add(new THREE.Vector3(H * .03, -H * .018, 0))), 0x8a6a3e, one(b.haL)); }
  if (look.prop === 'stone') add(ell(hR.clone().add(new THREE.Vector3(0, -H * .01, H * .012)), H * .028, H * .022, H * .026, 6, 4), 0x8c867a, one(b.haR), { flat: true });
  if (look.prop === 'fire') { const p0 = hR.clone().add(new THREE.Vector3(0, -H * .06, 0)), p1 = hR.clone().add(new THREE.Vector3(0, H * .22, H * .1)); shaft(p0, p1, H * .008, 0x6a4a2e, b.haR);
    add(ell(p1.clone().add(new THREE.Vector3(0, H * .03, H * .01)), H * .03, H * .05, H * .03, 7, 5), 0xffa040, one(b.haR), { flat: true, noise: 0, glow: 5 }); }
  if (look.prop === 'axe' || look.prop === 'hoe') { const p0 = hR.clone().add(new THREE.Vector3(0, -H * .04, -H * .02)), p1 = hR.clone().add(new THREE.Vector3(0, look.prop === 'hoe' ? H * .55 : H * .26, H * .06)); shaft(p0, p1, H * .008, 0x7a5a38, b.haR);
    pb.add(new THREE.BoxGeometry(H * .012, H * (look.prop === 'hoe' ? .03 : .045), H * (look.prop === 'hoe' ? .08 : .06)), M4(p1.clone().add(new THREE.Vector3(0, 0, H * .03))), tipC, one(b.haR), { flat: true }); }
  if (look.prop === 'bundle') for (let q = 0; q < 5; q++) { const o = (q - 2) * H * .016, p0 = new THREE.Vector3(-H * .1 + o, hipY + span * .2, -H * .08 - q % 2 * H * .01), p1 = new THREE.Vector3(H * .12 + o, shY + H * .1, -H * .085); shaft(p0, p1, H * .011, 0x7a5a38, b.chest); }
  const bones = BN.map(n => { const bo = new THREE.Bone(); bo.name = n; return bo; });
  BN.forEach((n, k) => { const p = BP[k]; const v = V(n); if (p >= 0) { v.sub(V(BN[p])); bones[p].add(bones[k]); } bones[k].position.copy(v); });
  const geo = pb.geometry(), mesh = new THREE.SkinnedMesh(geo, pMat);
  mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H * .5, 0), H * 1.1);
  const g = new THREE.Group(); g.add(mesh);
  const sh = blob(g, H * .3, 0, 0, .65); sh.position.y = .006;
  const B = Object.fromEntries(BN.map((n, k) => [n, bones[k]]));
  const lean = (look.lean || 0) * Math.PI / 180;
  g.userData = { b: B, H, lean, quad: !!look.quad || (look.lean || 0) > 60, f: 6, seed: r(), Lt: hipY - kneeY, Ls: kneeY - ankY, ank: ankY, hipY, mode: 'idle', prop: look.prop || null, fem };
  return g;
}
export function animatePerson(p, t, moving, mode) {
  const u = p.userData, B = u.b; if (!B) return;
  for (const k in B) B[k].rotation.set(0, 0, 0);
  const L = u.lean, sd = u.seed, md = moving ? 'walk' : (mode || u.mode || 'idle');
  B.spine.rotation.x = L * .55; B.chest.rotation.x = L * .32; B.neck.rotation.x = -L * .3; B.head.rotation.x = -L * .45;
  const aB = -(L * .87) * (u.quad ? 1.02 : .85);
  let thL = -L * .32, thR = -L * .32, knL = L * .5, knR = L * .5, uaL = aB, uaR = aB, faL = -.14, faR = -.14, zL = .07, zR = -.07;
  if (md === 'walk') {
    const ph = t * u.f, sL = Math.sin(ph);
    thL += -sL * .46; thR += sL * .46;
    knL += .05 + .95 * Math.pow(Math.max(0, Math.cos(ph + .35)), 1.6); knR += .05 + .95 * Math.pow(Math.max(0, Math.cos(ph + Math.PI + .35)), 1.6);
    uaL += sL * .4; uaR -= sL * .4; faL += -.12 - .32 * Math.max(0, -sL); faR += -.12 - .32 * Math.max(0, sL);
    B.hips.rotation.y = sL * .11; B.chest.rotation.y = -sL * .17; B.hips.rotation.z = Math.cos(ph * 2) * .025; B.head.rotation.y = sL * .05;
    if (u.prop === 'basket') { uaL = aB - .05; faL = -.5; }
  } else if (md === 'work') {
    const c = Math.sin(t * 2.3 + sd * 5);
    B.spine.rotation.x += .5 + c * .04; B.chest.rotation.x += .32; B.head.rotation.x -= .38;
    thL -= .62; thR -= .22; knL += 1.05; knR += .42;
    uaL += -.75 + c * .32; uaR += -.95 - c * .32; faL -= .38; faR -= .5;
  } else if (md === 'hammer') {
    const k = (t * 1.25 + sd) % 1, sw = k < .62 ? Math.sin(k / .62 * Math.PI / 2) : Math.max(0, 1 - (k - .62) / .1), sw2 = Math.max(0, Math.min(1, sw));
    B.spine.rotation.x += .14 + (1 - sw2) * .12; B.chest.rotation.y = -.25; thL -= .2; knL += .25; knR += .12;
    uaR = aB - .5 - 1.9 * sw2; faR = -.3 - .9 * sw2; uaL = aB - .45; faL = -.75; zR = -.18;
  } else if (md === 'talk') {
    const g1 = Math.sin(t * 2.4 + sd * 3), g2 = Math.sin(t * 1.3 + sd * 7);
    faR += -.8 - g1 * .3; uaR += -.28 - g2 * .08; faL += -.2 - Math.max(0, g2) * .5; uaL += -.08;
    B.head.rotation.y = Math.sin(t * .6 + sd) * .32; B.head.rotation.x += Math.sin(t * 2.9 + sd) * .05; B.chest.rotation.x += Math.sin(t * 1.6) * .02;
    const w = Math.sin(t * .4 + sd * 6); B.hips.rotation.z = -w * .03; knL += Math.max(0, w) * .14; knR += Math.max(0, -w) * .14;
  } else {
    const w = Math.sin(t * .42 + sd * 6), br = Math.sin(t * 1.7 + sd * 4);
    B.hips.rotation.z = -w * .035; B.chest.rotation.z = w * .03; B.chest.rotation.x += br * .018; B.neck.rotation.x += br * .01;
    knL += .04 + Math.max(0, w) * .16; knR += .04 + Math.max(0, -w) * .16; thL -= Math.max(0, w) * .06; thR -= Math.max(0, -w) * .06;
    B.head.rotation.y = Math.sin(t * .31 + sd * 9) * Math.sin(t * .13 + sd) * .7; B.head.rotation.x += Math.sin(t * .47 + sd) * .05;
    uaL += br * .02; uaR += br * .02; faL -= .06; faR -= .06;
    if (u.prop === 'basket') faL = -.5;
  }
  B.thL.rotation.x = thL; B.thR.rotation.x = thR; B.snL.rotation.x = knL; B.snR.rotation.x = knR;
  B.ftL.rotation.x = -(thL + knL) * .9; B.ftR.rotation.x = -(thR + knR) * .9;
  B.uaL.rotation.x = uaL; B.uaR.rotation.x = uaR; B.uaL.rotation.z = zL; B.uaR.rotation.z = zR; B.faL.rotation.x = faL; B.faR.rotation.x = faR;
  const hL = u.Lt * Math.cos(thL) + u.Ls * Math.cos(thL + knL), hR = u.Lt * Math.cos(thR) + u.Ls * Math.cos(thR + knR);
  B.hips.position.y = Math.max(hL, hR) + u.ank;
}

export function bake(g, keep = false) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), groups = new Map(), done = [];
  const dyn = o => { for (let p = o; p && p !== g; p = p.parent) if (p.userData.dyn) return true; return false; };
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.geometry.morphAttributes.position || (keep && dyn(o))) return;
    const geo = o.geometry, sig = o.material.uuid + '|' + Object.keys(geo.attributes).sort().join(',') + '|' + (geo.index ? 1 : 0);
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (m.determinant() < 0) return;
    let gg = geo.clone(); gg.applyMatrix4(m); for (const k of Object.keys(gg.morphAttributes)) delete gg.morphAttributes[k]; gg.groups = [];
    (groups.get(sig) || groups.set(sig, { mat: o.material, list: [], shadow: o.castShadow }).get(sig)).list.push(gg); done.push(o);
  });
  for (const o of done) o.parent && o.parent.remove(o);
  if (!keep) { const lights = []; g.traverse(o => { if (o.isLight) lights.push(o); }); lights.forEach(L => L.parent.remove(L)); delete g.userData.flicker; }
  for (const { mat, list, shadow } of groups.values()) {
    const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = shadow; mesh.receiveShadow = true; g.add(mesh);
    if (list.length > 1) list.forEach(x => x.dispose());
  }
  return g;
}
