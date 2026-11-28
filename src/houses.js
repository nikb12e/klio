/* Klio · Procedural houses for every age: huts, longhouses, farmhouses, flat roofed houses and townhouses. */
import * as THREE from 'three';
import { MAT } from './models.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const hs = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function mesh(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
}
const box = (g, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) => mesh(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
const cyl = (g, rt, rb, h, seg, mat, x, y, z, rx = 0, ry = 0, rz = 0) => mesh(g, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);

function fray(geo, yMax, amt, seed = 3) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < yMax) p.setY(i, y - hs(Math.round(p.getX(i) * 300), Math.round(p.getZ(i) * 300), seed) * amt); }
  p.needsUpdate = true; geo.computeVertexNormals(); return geo;
}

function gableRoof(g, w, d, h, pitch, o) {
  const over = o.over ?? .03, thick = o.thick ?? .02, tn = Math.tan(pitch), tv = thick / Math.cos(pitch);
  const X = d / 2 + over, ye = h - over * tn, yr = h + d / 2 * tn, L = w + over * 2;
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-X, ye), V2(0, yr), V2(X, ye), V2(X, ye + tv), V2(0, yr + tv), V2(-X, ye + tv)]), { depth: L, bevelEnabled: false });
  geo.rotateY(Math.PI / 2); geo.translate(-L / 2, 0, 0);
  if (o.fray) fray(geo, ye + tv * .55, o.fray, o.seed);
  mesh(g, geo, o.mat);
  if (o.ridge === 'round') cyl(g, tv * .75, tv * .75, L * .98, 7, o.ridgeMat || o.mat, 0, yr + tv * .55, 0, 0, 0, Math.PI / 2);
  else if (o.ridge) box(g, L * .98, tv * .7, tv * 1.6, o.ridgeMat || o.mat, 0, yr + tv * .8, 0);
  if (o.gable) { const tri = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-d / 2 + .002, 0), V2(d / 2 - .002, 0), V2(0, d / 2 * tn - .002)]), { depth: w - .004, bevelEnabled: false });
    tri.rotateY(Math.PI / 2); tri.translate(-(w - .004) / 2, h, 0); mesh(g, tri, o.gable); }
  return yr + tv;
}
function shedRoof(g, w, d, hHigh, hLow, mat, x, z) {
  const ang = Math.atan2(hHigh - hLow, d), len = Math.hypot(d, hHigh - hLow) + .03;
  box(g, w + .03, .012, len, mat, x, (hHigh + hLow) / 2 + .006, z, ang, 0, 0);
}
function timber(g, w, d, h, mat, front = true) {
  const t = .011, e = .003;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, t, h, t, mat, sx * (w / 2 + e - t / 2 + .002), h / 2, sz * (d / 2 + e - t / 2 + .002));
  for (const sz of [-1, 1]) { box(g, w + .006, t, t * .8, mat, 0, h - t / 2, sz * (d / 2 + e)); box(g, w + .006, t, t * .8, mat, 0, t / 2 + .012, sz * (d / 2 + e)); }
  for (const sx of [-1, 1]) { box(g, t * .8, t, d + .006, mat, sx * (w / 2 + e), h - t / 2, 0); box(g, t * .8, t, d + .006, mat, sx * (w / 2 + e), t / 2 + .012, 0); }
  if (!front) return;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const x0 = sx * w * .46, x1 = sx * w * .2, L = Math.hypot(x0 - x1, h * .8);
    box(g, t * .7, L, t * .7, mat, (x0 + x1) / 2, h * .5, sz * (d / 2 + e), 0, 0, Math.atan2(x0 - x1, h * .8));
    box(g, t * .8, h, t * .8, mat, sx * w * .2, h / 2, sz * (d / 2 + e));
  }
}
function door(g, x, z, h, o = {}) {
  const t = .01, dw = o.w ?? .042, dh = Math.min(h * .82, o.h ?? .07);
  box(g, dw, dh, .006, o.panel || MAT.vlogs, x, dh / 2 + .012, z + .002);
  for (const s of [-1, 1]) box(g, t, dh + .01, t, MAT.beamDark, x + s * (dw / 2 + t / 2), (dh + .01) / 2 + .012, z + .004);
  box(g, dw + t * 2.6, t, t * 1.2, MAT.beamDark, x, dh + .017, z + .005);
  box(g, dw + .02, .01, .026, MAT.found, x, .005, z + .016);
}
function windowW(g, x, y, z, o = {}) {
  const ww = o.w ?? .026, wh = o.h ?? .026;
  box(g, ww, wh, .004, MAT.dark, x, y, z + .001);
  box(g, ww + .008, .006, .008, MAT.beamDark, x, y - wh / 2 - .002, z + .004);
  box(g, ww + .008, .005, .006, MAT.beamDark, x, y + wh / 2 + .002, z + .003);
  if (o.shutters !== false) for (const s of [-1, 1]) box(g, ww / 2 + .002, wh + .002, .003, o.sMat || MAT.wood, x + s * (ww * .75 + .004), y, z + .004);
}
function chimney(g, x, z, y0, y1) {
  box(g, .032, y1 - y0, .032, MAT.found, x, (y0 + y1) / 2, z);
  box(g, .04, .01, .04, MAT.stone, x, y1 + .005, z);
  box(g, .022, .004, .022, MAT.dark, x, y1 + .011, z);
  (g.userData.smoke = g.userData.smoke || []).push(new THREE.Vector3(x, y1 + .03, z));
}
const plinth = (g, w, d, mat = MAT.found) => box(g, w + .016, .32, d + .016, mat, 0, -.144, 0);

function roundHut(r, st) {
  const g = new THREE.Group(), R = .078 + r() * .03, h = .066 + r() * .02, rise = R * (1.12 + r() * .18), over = .03, th = .03;
  cyl(g, R * 1.08, R * 1.16, .32, 16, MAT.found, 0, -.146, 0);
  mesh(g, new THREE.CylinderGeometry(R, R * 1.03, h, 18, 1, true), r() < .5 ? MAT.wattle : MAT.mud, 0, h / 2, 0);
  const ye = h - over * rise / R;
  const pts = [V2(.0005, h + rise - .004), V2(R * .52, h + rise * .5 - .006), V2(R + over - .008, ye - .002), V2(R + over, ye + th * .45), V2(R * .56, h + rise * .48 + th * 1.05), V2(.0005, h + rise + th)];
  const roof = fray(new THREE.LatheGeometry(pts, 18), ye + th * .6, .014, r() * 9 | 0);
  mesh(g, roof, r() < .6 ? MAT.thatchThick : MAT.thatchDark);
  cyl(g, R * .14, R * .2, R * .22, 8, MAT.thatchDark, 0, h + rise + th + R * .06, 0);
  for (let k = 0; k < 3; k++) cyl(g, .003, .004, R * .5, 4, MAT.bark, 0, h + rise + th + R * .14, 0, .5, k * 2.1, .4);
  door(g, 0, R * .99, h, { w: .036, h: .058 });
  box(g, R * .9, .006, .05, MAT.found, 0, .002, R + .03);
  g.userData.smoke = [new THREE.Vector3(0, h + rise + th + .05, 0)];
  return g;
}
function longHouse(r) {
  const g = new THREE.Group(), w = .32 + r() * .1, d = .14 + r() * .02, h = .048;
  plinth(g, w, d); box(g, w, h, d, MAT.logs, 0, h / 2 + .012, 0);
  gableRoof(g, w, d, h + .012, .98, { over: .04, thick: .032, mat: MAT.thatchThick, ridge: 'round', ridgeMat: MAT.thatchDark, gable: MAT.vlogs, fray: .016, seed: r() * 9 | 0 });
  door(g, -w * .18, d / 2, h + .03, { w: .04, h: .056 });
  if (r() < .5) box(g, .05, .03, .05, MAT.bark, w / 2 + .04, .015, 0);
  g.userData.smoke = [new THREE.Vector3(w * .15, h + d * .9, 0)];
  return g;
}
function farmHouse(r, st) {
  const g = new THREE.Group(), w = .2 + r() * .08, d = .14 + r() * .04, h = .082 + r() * .016, metal = st >= 8;
  plinth(g, w, d);
  const y0 = .016;
  const wg = new THREE.Group(); wg.position.y = y0; g.add(wg);
  box(wg, w, h, d, metal ? MAT.plasterM : MAT.wattle, 0, h / 2, 0);
  timber(wg, w, d, h, MAT.beamDark, metal);
  const shingle = metal && r() < .55;
  const top = gableRoof(wg, w, d, h, shingle ? .7 : .8 + r() * .1, shingle
    ? { over: .026, thick: .012, mat: MAT.shingle, ridge: true, ridgeMat: MAT.beamDark, gable: MAT.plasterM }
    : { over: .034, thick: .028, mat: MAT.thatchThick, ridge: 'round', ridgeMat: MAT.thatchDark, gable: metal ? MAT.plasterM : MAT.wattle, fray: .013, seed: r() * 9 | 0 });
  door(wg, (r() - .5) * w * .3, d / 2, h);
  if (metal) for (const s of [-1, 1]) windowW(wg, s * w * .3, h * .62, d / 2);
  else windowW(wg, w * .3, h * .6, d / 2, { shutters: false, w: .02, h: .018 });
  if (metal && r() < .5) chimney(wg, w * .26, -d * .18, h * .6, top + .02);
  else (g.userData.smoke = g.userData.smoke || []).push(new THREE.Vector3(0, y0 + top + .02, 0));
  if (r() < .3) { const aw = d * .7, ad = .07, ax = w / 2 + ad / 2; box(g, ad, h * .7, aw, MAT.vlogs, ax, y0 + h * .35, 0, 0, 0, 0);
    const ar = new THREE.Group(); ar.position.set(ax, y0, 0); ar.rotation.y = Math.PI / 2; g.add(ar); shedRoof(ar, aw, ad, h * .95, h * .66, shingle ? MAT.shingle : MAT.thatchThick, 0, 0); }
  else if (r() < .5) for (let q = 0; q < 4; q++) cyl(g, .008, .008, .07, 6, MAT.bark, -w / 2 - .016, .008 + q * .014, -d * .2 + (q % 2) * .006, Math.PI / 2, 0, 0);
  if (wg.userData.smoke) g.userData.smoke = (g.userData.smoke || []).concat(wg.userData.smoke.map(v => v.clone().setY(v.y + y0)));
  return g;
}
function townHouse(r, st) {
  const g = new THREE.Group(), w = .2 + r() * .07, d = .15 + r() * .03, h1 = .074, h2 = .07, j = .012;
  plinth(g, w, d, MAT.wallStone);
  box(g, w, h1 + .06, d, MAT.wallStone, 0, (h1 - .06) / 2 + .014, 0);
  const up = new THREE.Group(); up.position.y = h1 + .014; g.add(up);
  box(up, w + j * 2, h2, d + j * 2, MAT.plasterM, 0, h2 / 2, 0);
  for (const sz of [-1, 1]) box(up, w + j * 2 + .01, .012, .016, MAT.beamDark, 0, .004, sz * (d / 2 + j));
  timber(up, w + j * 2, d + j * 2, h2, MAT.beamDark, true);
  const tiled = r() < .6;
  const top = gableRoof(up, w + j * 2, d + j * 2, h2, .82, { over: .024, thick: .014, mat: tiled ? MAT.tiles : MAT.shingle, ridge: true, ridgeMat: tiled ? MAT.tiles : MAT.beamDark, gable: MAT.plasterM });
  door(g, -w * .22, d / 2, h1 + .01, { w: .04, h: .066 });
  windowW(g, w * .22, h1 * .62 + .014, d / 2, { shutters: false });
  for (const s of [-1, 1]) windowW(up, s * w * .26, h2 * .55, d / 2 + j);
  if (r() < .6) chimney(up, -w * .25, -d * .15, h2 * .5, top + .03);
  if (up.userData.smoke) g.userData.smoke = up.userData.smoke.map(v => v.clone().setY(v.y + h1 + .014));
  return g;
}
function flatHouse(r, st, civ) {
  const g = new THREE.Group(), w = .18 + r() * .09, d = .15 + r() * .05, h = .085 + r() * .035, q = r();
  const wall = civ === 'egi' ? (q < .42 ? MAT.plasterW : q < .72 ? MAT.sandstone : MAT.ochre) : civ === 'ind' ? (q < .6 ? MAT.brick : MAT.mud) : (q < .5 ? MAT.mud : q < .78 ? MAT.plasterW : MAT.ochre);
  box(g, w + .012, .32, d + .012, MAT.found, 0, -.154, 0);
  box(g, w, h, d, wall, 0, h / 2 + .006, 0);
  box(g, w + .003, .02, d + .003, MAT.mudDark, 0, .016, 0);
  const top = h + .006;
  box(g, w + .01, .012, d + .01, MAT.roofMud, 0, top + .006, 0);
  const py = top + .012;
  for (const [sx, sz, lw, ld] of [[0, 1, w + .01, .008], [0, -1, w + .01, .008], [1, 0, .008, d + .01], [-1, 0, .008, d + .01]]) box(g, lw, .014, ld, wall, sx * (w / 2 + .001), py + .007, sz * (d / 2 + .001));
  for (let k = -2; k <= 2; k++) cyl(g, .0045, .0045, .022, 5, MAT.beamDark, k * w * .2, top - .008, d / 2 + .008, Math.PI / 2, 0, 0);
  door(g, -w * .2, d / 2, h, { w: .036, h: .062, panel: MAT.beamDark });
  windowW(g, w * .24, h * .7, d / 2, { shutters: false, w: .022, h: .016 });
  if (w > .22) windowW(g, w * .04, h * .7, d / 2, { shutters: false, w: .012, h: .016 });
  for (const sx of [-1, 1]) { const sg = new THREE.Group(); sg.position.x = sx * w / 2; sg.rotation.y = sx * Math.PI / 2; g.add(sg); windowW(sg, 0, h * .72, 0, { shutters: false, w: .014, h: .014 }); }
  let room = null;
  if (r() < .5) { const uw = w * .48, ud = d * .52, uh = h * .62, ux = -w * .22, uz = -d * .18; room = [ux, uz, uw, ud];
    box(g, uw, uh, ud, wall, ux, py + uh / 2, uz); box(g, uw + .008, .01, ud + .008, MAT.roofMud, ux, py + uh + .005, uz);
    windowW(g, ux, py + uh * .55, uz + ud / 2, { shutters: false, w: .016, h: .014 }); door(g, ux + uw * .25, uz + ud / 2, uh, { w: .026, h: .042, panel: MAT.beamDark }); }
  else if (r() < .75) { for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(g, .005, .052, .005, MAT.beamDark, px * w * .3, py + .026, pz * d * .3);
    box(g, w * .66, .005, d * .66, r() < .5 ? MAT.cloth : MAT.thatch, 0, py + .054, 0, .06, 0, 0); }
  const spots = [[w * .3, -d * .25], [w * .36, d * .2], [-w * .34, d * .26], [w * .12, d * .28], [-w * .05, -d * .3]].filter(([x, z]) => !room || Math.abs(x - room[0]) > room[2] / 2 + .012 || Math.abs(z - room[1]) > room[3] / 2 + .012);
  for (const [x, z] of spots) { const k = r();
    if (k < .4) { cyl(g, .007, .0105, .022, 7, MAT.clay, x, py + .011, z); cyl(g, .005, .006, .005, 6, MAT.clay, x, py + .024, z); }
    else if (k < .65) { const m = mesh(g, new THREE.SphereGeometry(.013, 7, 5), MAT.hide, x, py + .008, z); m.scale.set(1, .62, 1.15); }
    else if (k < .82) cyl(g, .008, .008, .07, 6, MAT.thatch, x * .8, py + .008, z, 0, r() * 3, Math.PI / 2); }
  for (let k = 0; k < 4; k++) box(g, .03, .012 + k * .021, .016, wall, w / 2 + .016, (.012 + k * .021) / 2, d * .3 - k * .016);
  return g;
}
function hideTent(r) {
  const g = new THREE.Group(), R = .075 + r() * .025, h = .15 + r() * .04;
  mesh(g, new THREE.ConeGeometry(R, h, 11, 1, true), r() < .5 ? MAT.hide : MAT.hideDark, 0, h / 2, 0);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .3, x = Math.cos(a) * R * .95, z = Math.sin(a) * R * .95, L = Math.hypot(R, h) * 1.22;
    const m = cyl(g, .0035, .0045, L, 4, MAT.bark, x * .45, h * .58, z * .45); m.lookAt(0, h * 1.2, 0); m.rotateX(Math.PI / 2); }
  box(g, .032, .06, .006, MAT.dark, 0, .03, R * .78, -.36, 0, 0);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, m = mesh(g, new THREE.DodecahedronGeometry(.012, 0), MAT.stone, Math.cos(a) * R * 1.02, .006, Math.sin(a) * R * 1.02); m.scale.y = .6; }
  return g;
}
function branchHut(r) {
  const g = new THREE.Group(), R = .085 + r() * .025;
  const dome = new THREE.SphereGeometry(R, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, .82, 1.1);
  const p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) { const n = 1 + (hs(Math.round(p.getX(i) * 300), Math.round(p.getY(i) * 300), Math.round(p.getZ(i) * 300)) - .5) * .16; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); }
  dome.computeVertexNormals(); mesh(g, dome, r() < .6 ? MAT.leaves : MAT.thatchDark);
  for (let k = 0; k < 5; k++) mesh(g, new THREE.TorusGeometry(R * 1.02, .004, 4, 14, Math.PI), MAT.bark, 0, 0, 0, 0, k / 5 * Math.PI, 0).scale.set(1, .84, 1.12);
  box(g, .036, .05, .012, MAT.dark, 0, .024, R * 1.04);
  for (let k = 0; k < 6; k++) cyl(g, .003, .004, R * 1.1, 3, MAT.bark, (r() - .5) * R, R * .8, (r() - .5) * R, r() - .5, r() * 3, r() - .5);
  return g;
}
function clayHouse(r) {
  const g = new THREE.Group(), w = .16 + r() * .07, d = .14 + r() * .05, h = .085 + r() * .025;
  box(g, w, h + .08, d, r() < .6 ? MAT.clay : MAT.mud, 0, (h - .08) / 2, 0);
  box(g, w + .01, .012, d + .01, MAT.mud, 0, h + .006, 0);
  for (let k = 0; k < 4; k++) cyl(g, .0045, .0045, d + .03, 5, MAT.beamDark, -w / 2 + .02 + k * (w - .04) / 3, h - .006, 0, Math.PI / 2, 0, 0);
  box(g, .03, .004, .03, MAT.dark, w * .18, h + .013, 0);
  const lad = new THREE.Group(); lad.position.set(w * .18, h + .01, 0); lad.rotation.z = .2; g.add(lad);
  for (const s of [-1, 1]) cyl(lad, .003, .003, .1, 4, MAT.wood, s * .012, .05, 0);
  for (let k = 0; k < 4; k++) cyl(lad, .0025, .0025, .026, 4, MAT.wood, 0, .015 + k * .023, 0, 0, 0, Math.PI / 2);
  windowW(g, -w * .2, h * .72, d / 2, { shutters: false, w: .02, h: .014 });
  g.userData.smoke = [new THREE.Vector3(-w * .25, h + .04, -d * .2)];
  return g;
}
export function kindFor(stage, civ, r) {
  const q = r();
  if (stage >= 11) return q < .7 ? 'mestna' : 'hisa';
  if (stage >= 10) return civ === 'kit' ? (q < .7 ? 'mestna' : 'hisa') : q < .85 ? 'ravna' : 'glina';
  if (stage >= 9) return q < .6 ? 'ravna' : q < .85 ? 'hisa' : 'glina';
  if (stage >= 8) return q < .6 ? 'hisa' : q < .8 ? 'dolga' : 'koca';
  if (stage >= 7) return q < .5 ? 'glina' : q < .75 ? 'koca' : 'dolga';
  return q < .5 ? 'sotor' : 'koliba';
}
export function house(kind, r, stage = 7, civ = null) {
  return kind === 'koca' ? roundHut(r, stage) : kind === 'dolga' ? longHouse(r) : kind === 'mestna' ? townHouse(r, stage)
    : kind === 'ravna' ? flatHouse(r, stage, civ) : kind === 'glina' ? clayHouse(r) : kind === 'sotor' ? hideTent(r) : kind === 'koliba' ? branchHut(r) : farmHouse(r, stage);
}

export function smithy(r) {
  const g = new THREE.Group(), w = .4, d = .28, h = .15, S = 1.35;
  const m = new THREE.Group(); m.scale.setScalar(S); g.add(m);
  plinth(m, w, d);
  const y0 = .016, wg = new THREE.Group(); wg.position.y = y0; m.add(wg);
  box(wg, w, h, .02, MAT.plasterM, 0, h / 2, -d / 2 + .01);
  for (const s of [-1, 1]) box(wg, .02, h, d, MAT.plasterM, s * (w / 2 - .01), h / 2, 0);
  timber(wg, w, d, h, MAT.beamDark, false);
  for (const x of [-w * .18, w * .18]) box(wg, .014, h, .014, MAT.beamDark, x, h / 2, d / 2);
  const top = gableRoof(wg, w, d, h, .62, { over: .035, thick: .014, mat: MAT.shingle, ridge: true, ridgeMat: MAT.beamDark, gable: MAT.plasterM });
  box(wg, .12, .07, .09, MAT.found, -w * .25, .035, -d * .28);
  box(wg, .08, .012, .06, MAT.glow, -w * .25, .072, -d * .26);
  box(wg, .06, top - .07 + .05, .05, MAT.found, -w * .25, .07 + (top - .07 + .05) / 2, -d * .36);
  box(wg, .07, .01, .06, MAT.stone, -w * .25, top + .055, -d * .36);
  mesh(wg, new THREE.SphereGeometry(.035, 10, 7).scale(1.3, .5, 1), MAT.hideDark, -w * .42, .05, -d * .2);
  box(wg, .06, .006, .05, MAT.wood, -w * .42, .068, -d * .2);
  cyl(wg, .026, .03, .05, 10, MAT.bark, w * .08, .025, d * .12);
  box(wg, .05, .022, .026, MAT.iron, w * .08, .061, d * .12);
  mesh(wg, new THREE.ConeGeometry(.012, .03, 6), MAT.iron, w * .08 + .036, .061, d * .12, 0, 0, -Math.PI / 2);
  box(wg, .07, .035, .04, MAT.vlogs, w * .3, .018, d * .2); box(wg, .062, .004, .032, MAT.waterBlue, w * .3, .034, d * .2);
  box(wg, .1, .006, .012, MAT.beamDark, w * .28, .1, -d / 2 + .028);
  for (let k = 0; k < 4; k++) { cyl(wg, .0025, .0025, .05, 4, MAT.wood, w * .24 + k * .025, .075, -d / 2 + .03); box(wg, .012, .008, .006, MAT.iron, w * .24 + k * .025, .052, -d / 2 + .03); }
  for (let k = 0; k < 4; k++) box(wg, .03, .008, .012, MAT.bronze, -w * .02 + (k % 2) * .034, .004 + (k > 1 ? .009 : 0), -d * .1);
  for (let k = 0; k < 6; k++) cyl(m, .009, .009, .1, 6, MAT.bark, w / 2 + .03, .01 + (k % 3) * .017, -d * .25 + (k > 2 ? .02 : 0), Math.PI / 2, 0, 0);
  mesh(m, new THREE.ConeGeometry(.04, .035, 8), MAT.dark, -w / 2 - .04, .017, d * .2);
  const ch = new THREE.Vector3(-w * .25, y0 + top + .07, -d * .36).multiplyScalar(S * 1.3);
  g.userData.emit = [{ p: ch, kind: 'smoke', rate: 1.1 }, { p: ch.clone(), kind: 'ember', rate: .6 }];
  return g;
}
export function tabletHouse(r) {
  const g = new THREE.Group(), S = 1.3, m = new THREE.Group(); m.scale.setScalar(S); g.add(m);
  box(m, .5, .09, .4, MAT.mud, 0, .01, 0);
  for (let k = 0; k < 4; k++) box(m, .12, .016, .03, MAT.mud, 0, .008 + k * .016, .2 + .03 * (4 - k) - .015);
  const W = .34, D = .24, H = .16, y = .055;
  box(m, W, H, D, MAT.clay, 0, y + H / 2, -.03);
  for (let k = -3; k <= 3; k++) { if (Math.abs(k) === 0) continue; box(m, .016, H, .012, MAT.clay, k * W / 7, y + H / 2, -.03 + D / 2 + .005); }
  for (let k = -2; k <= 2; k++) box(m, .012, H * .6, .006, MAT.dark, k * W / 6 + W / 14, y + H * .45, -.03 + D / 2 + .001);
  box(m, W + .016, .016, D + .016, MAT.mud, 0, y + H + .008, -.03);
  for (const [sx, sz, lw, ld] of [[0, 1, W, .012], [0, -1, W, .012], [1, 0, .012, D], [-1, 0, .012, D]]) box(m, lw + .01, .022, ld + .01, MAT.clay, sx * (W / 2), y + H + .027, -.03 + sz * (D / 2));
  box(m, .07, .1, .008, MAT.dark, 0, y + .05, -.03 + D / 2 + .012);
  box(m, .1, .014, .02, MAT.beamDark, 0, y + .106, -.03 + D / 2 + .014);
  for (let k = -2; k <= 2; k++) cyl(m, .004, .004, .03, 4, MAT.beamDark, k * W / 5, y + H - .01, -.03 + D / 2 + .012, Math.PI / 2, 0, 0);
  box(m, .12, .1, .14, MAT.mud, W / 2 + .05, y + .05, -.06);
  for (const [px, pz] of [[-.08, -.08], [.08, -.08], [-.08, .02], [.08, .02]]) box(m, .006, .06, .006, MAT.beamDark, px, y + H + .045, -.06 + pz);
  box(m, .2, .006, .14, MAT.leaves, 0, y + H + .078, -.09);
  for (const sx of [-1, 1]) { const rx = sx * .19, rz = .17;
    for (const px of [-.04, .04]) box(m, .006, .05, .006, MAT.beamDark, rx + px, .025 + .055, rz);
    box(m, .1, .006, .03, MAT.wood, rx, .07 + .055, rz);
    for (let k = 0; k < 6; k++) box(m, .012, .016, .004, MAT.clay, rx - .035 + k * .014, .081 + .055, rz, -.2, 0, 0); }
  box(m, .08, .014, .025, MAT.wood, .08, .062, .14);
  g.userData.emit = [];
  return g;
}
