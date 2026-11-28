/* Klio · Landmark buildings: the museum, the Tower of Time and the irrigation canal. */
import * as THREE from 'three';
import { MAT } from './models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clumpMat, crownGeo } from './foliage.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
function m(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sh = true) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function inst(g, geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], k) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(k, o.matrix); });
  im.castShadow = im.receiveShadow = true; g.add(im); return im;
}
function column(h, r) {
  const sh = new THREE.CylinderGeometry(r * .84, r, h * .84, 32, 6, false), p = sh.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) / (h * .84) + .5, a = Math.atan2(z, x);
    const ent = 1 + Math.sin(y * Math.PI) * .035, fl = 1 - .055 * Math.pow(Math.max(0, Math.cos(a * 16)), 2);
    p.setX(i, x * ent * fl); p.setZ(i, z * ent * fl); }
  sh.computeVertexNormals(); sh.translate(0, h * .5 + h * .02, 0);
  const base = new THREE.TorusGeometry(r * 1.02, r * .14, 6, 24).rotateX(Math.PI / 2).translate(0, h * .035, 0);
  const plinth = new THREE.CylinderGeometry(r * 1.18, r * 1.18, h * .03, 24).translate(0, h * .015, 0);
  const ech = new THREE.LatheGeometry([V2(r * .84, 0), V2(r * 1.02, h * .025), V2(r * 1.2, h * .05), V2(r * 1.22, h * .055)], 24).translate(0, h * .9, 0);
  const aba = B(r * 2.6, h * .045, r * 2.6).translate(0, h * .977, 0);
  return [sh, base, plinth, ech, aba];
}

export function museum() {
  const g = new THREE.Group(), W = .82, D = .64;
  for (let k = 0; k < 3; k++) m(g, B(W + .1 - k * .05, .032, D + .1 - k * .05), MAT.marble, 0, .016 + k * .032, 0);
  const y0 = .096;
  m(g, B(W - .2, .3, D - .2), MAT.stoneLight, 0, y0 + .15, -.03);
  m(g, B(.14, .2, .01), MAT.bronze, 0, y0 + .1, D / 2 - .124);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m(g, B(.05, .05, .006), MAT.gold, s * .033, y0 + .04 + k * .062, D / 2 - .117);
  m(g, B(.18, .02, .02), MAT.marble, 0, y0 + .21, D / 2 - .12); for (const s of [-1, 1]) m(g, B(.02, .21, .02), MAT.marble, s * .08, y0 + .105, D / 2 - .12);
  const ch = .3, cr = .022, parts = column(ch, cr), cols = [];
  for (let k = 0; k < 6; k++) cols.push([-W / 2 + .06 + k * (W - .12) / 5, y0, D / 2 - .05]);
  for (let k = 1; k < 4; k++) for (const s of [-1, 1]) cols.push([s * (W / 2 - .06), y0, D / 2 - .05 - k * (D - .1) / 4]);
  for (let k = 0; k < 6; k++) cols.push([-W / 2 + .06 + k * (W - .12) / 5, y0, -D / 2 + .05]);
  for (const geo of parts) inst(g, geo, MAT.marble, cols);
  const ey = y0 + ch;
  m(g, B(W - .02, .04, D - .02), MAT.marble, 0, ey + .02, 0);
  m(g, B(W - .03, .045, D - .03), MAT.stoneLight, 0, ey + .062, 0);
  const tri = []; const nf = 11;
  for (let k = 0; k <= nf; k++) { const x = -W / 2 + .03 + k * (W - .06) / nf; tri.push([x, ey + .062, D / 2 - .012]); tri.push([x, ey + .062, -D / 2 + .012]); }
  inst(g, B(.026, .044, .008), MAT.marble, tri);
  const grooves = []; for (const [x, y, z] of tri) for (const o of [-.006, .006]) grooves.push([x + o, y, z + Math.sign(z) * .0045]);
  inst(g, B(.003, .036, .002), MAT.dark, grooves);
  m(g, B(W + .03, .016, D + .03), MAT.marble, 0, ey + .093, 0);
  const pw = W / 2 + .015, ph = .12, py = ey + .101;
  const ped = new THREE.Shape([V2(-pw, 0), V2(pw, 0), V2(0, ph)]);
  for (const s of [-1, 1]) {
    m(g, new THREE.ExtrudeGeometry(ped, { depth: .02, bevelEnabled: false }), MAT.marble, 0, py, s > 0 ? D / 2 - .005 : -D / 2 - .015);
    const inner = new THREE.Shape([V2(-pw + .05, .012), V2(pw - .05, .012), V2(0, ph - .028)]);
    m(g, new THREE.ExtrudeGeometry(inner, { depth: .004, bevelEnabled: false }), MAT.stoneLight, 0, py, s > 0 ? D / 2 + .013 : -D / 2 - .019);
    m(g, new THREE.CylinderGeometry(.022, .022, .004, 20), MAT.gold, 0, py + .045, s * (D / 2 + .018), Math.PI / 2, 0, 0);
    for (const sx of [-1, 1]) { const L = Math.hypot(pw, ph); m(g, B(L + .02, .012, .03), MAT.marble, sx * pw / 2, py + ph / 2 + .006, s * (D / 2 + .002), 0, 0, -sx * Math.atan2(ph, pw)); }
    m(g, new THREE.ConeGeometry(.016, .04, 4), MAT.marble, 0, py + ph + .02, s * (D / 2 + .005));
    for (const sx of [-1, 1]) m(g, new THREE.ConeGeometry(.013, .03, 4), MAT.marble, sx * (pw - .01), py + .02, s * (D / 2 + .005));
  }
  const L = D + .04, sl = Math.atan2(ph, pw), rw = Math.hypot(pw, ph) + .02;
  for (const sx of [-1, 1]) m(g, B(rw, .014, L), MAT.tiles, sx * pw / 2, py + ph / 2 + .014, 0, 0, 0, -sx * sl);
  m(g, new THREE.CylinderGeometry(.01, .01, L, 8), MAT.tiles, 0, py + ph + .012, 0, Math.PI / 2, 0, 0);
  for (let k = 0; k < 3; k++) m(g, B(.26, .02, .04), MAT.marble, 0, .01 + k * .02, D / 2 + .11 - k * .03);
  for (const s of [-1, 1]) { m(g, new THREE.CylinderGeometry(.006, .008, .52, 8), MAT.iron, s * (W / 2 + .06), .26, D / 2 + .08);
    m(g, new THREE.PlaneGeometry(.1, .16, 4, 4), s > 0 ? MAT.cloth : MAT.clothBlue, s * (W / 2 + .06) + s * .05, .42, D / 2 + .08, 0, s > 0 ? 0 : Math.PI, 0); }
  return g;
}

export function timeTower() {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) m(g, B(.84 - k * .07, .03, .84 - k * .07), MAT.found, 0, .015 + k * .03, 0);
  let y = .09;
  const a = .5, ah = .3;
  m(g, B(a, ah, a), MAT.stoneLight, 0, y + ah / 2, 0);
  const cols = [], parts = column(ah, .016);
  for (let s = 0; s < 4; s++) for (let k = 0; k < 4; k++) { const t = -a / 2 + .06 + k * (a - .12) / 3, ang = s * Math.PI / 2;
    const x = Math.cos(ang) * (a / 2 + .018) - Math.sin(ang) * t, z = Math.sin(ang) * (a / 2 + .018) + Math.cos(ang) * t; cols.push([x, y, z]); }
  for (const geo of parts) inst(g, geo, MAT.marble, cols);
  m(g, B(a + .07, .03, a + .07), MAT.marble, 0, y + ah + .015, 0); y += ah + .03;
  const b = .44, bh = .3;
  m(g, B(b, bh, b), MAT.brick, 0, y + bh / 2, 0);
  const slits = [], corb = [], merl = [];
  for (let s = 0; s < 4; s++) { const ang = s * Math.PI / 2, c = Math.cos(ang), sn = Math.sin(ang);
    for (const t of [-.1, .1]) slits.push([c * (b / 2 + .002) - sn * t, y + bh * .5, sn * (b / 2 + .002) + c * t, -ang + Math.PI / 2]);
    for (let k = 0; k < 7; k++) { const t = -b / 2 + .03 + k * (b - .06) / 6; corb.push([c * (b / 2 + .015) - sn * t, y + bh - .012, sn * (b / 2 + .015) + c * t, -ang]);
      if (k % 2 === 0) merl.push([c * (b / 2 + .02) - sn * t, y + bh + .04, sn * (b / 2 + .02) + c * t, -ang]); } }
  inst(g, B(.012, .07, .006), MAT.dark, slits);
  inst(g, B(.03, .03, .03), MAT.wallStone, corb);
  m(g, B(b + .07, .025, b + .07), MAT.wallStone, 0, y + bh + .012, 0);
  inst(g, B(.05, .05, .045), MAT.wallStone, merl); y += bh + .025;
  const c0 = .36, chh = .3;
  m(g, B(c0, chh, c0), MAT.plasterM, 0, y + chh / 2, 0);
  const pil = [];
  for (let s = 0; s < 4; s++) { const ang = s * Math.PI / 2, c = Math.cos(ang), sn = Math.sin(ang);
    for (const t of [-c0 / 2 + .02, c0 / 2 - .02]) pil.push([c * (c0 / 2 + .006) - sn * t, y + chh / 2, sn * (c0 / 2 + .006) + c * t, -ang]);
    const cg = new THREE.Group(); cg.position.set(c * (c0 / 2 + .004), y + chh * .58, sn * (c0 / 2 + .004)); cg.rotation.y = -ang + Math.PI / 2; g.add(cg);
    m(cg, new THREE.CylinderGeometry(.075, .075, .012, 40), MAT.marble, 0, 0, 0, Math.PI / 2, 0, 0);
    m(cg, new THREE.TorusGeometry(.075, .008, 6, 40), MAT.gold, 0, 0, .006);
    for (let h = 0; h < 12; h++) { const ha = h / 12 * Math.PI * 2; m(cg, B(.006, h % 3 ? .012 : .02, .004), MAT.dark, Math.sin(ha) * .062, Math.cos(ha) * .062, .008, 0, 0, -ha, false); }
    m(cg, B(.006, .05, .004), MAT.dark, .012, .018, .011, 0, 0, -.6, false); m(cg, B(.005, .065, .004), MAT.dark, -.018, .026, .012, 0, 0, .55, false);
    m(cg, new THREE.CylinderGeometry(.007, .007, .006, 10), MAT.gold, 0, 0, .013, Math.PI / 2, 0, 0, false); }
  inst(g, B(.024, chh, .012), MAT.marble, pil);
  m(g, B(c0 + .05, .02, c0 + .05), MAT.marble, 0, y + chh + .01, 0);
  const bal = []; for (let s = 0; s < 4; s++) for (let k = 0; k < 9; k++) { const ang = s * Math.PI / 2, t = -c0 / 2 + k * c0 / 8; bal.push([Math.cos(ang) * (c0 / 2 + .015) - Math.sin(ang) * t, y + chh + .045, Math.sin(ang) * (c0 / 2 + .015) + Math.cos(ang) * t]); }
  inst(g, new THREE.CylinderGeometry(.006, .008, .05, 8), MAT.marble, bal);
  m(g, B(c0 + .05, .01, c0 + .05), MAT.marble, 0, y + chh + .075, 0); y += chh + .02;
  const d = .26, dh = .46;
  m(g, B(d, dh, d), MAT.glass, 0, y + dh / 2, 0);
  const mul = [], band = [];
  for (let s = 0; s < 4; s++) { const ang = s * Math.PI / 2, c = Math.cos(ang), sn = Math.sin(ang);
    for (let k = 0; k <= 4; k++) { const t = -d / 2 + k * d / 4; mul.push([c * (d / 2 + .002) - sn * t, y + dh / 2, sn * (d / 2 + .002) + c * t, -ang]); } }
  for (let k = 0; k <= 6; k++) band.push([0, y + k * dh / 6, 0]);
  inst(g, B(.006, dh, .006), MAT.iron, mul);
  inst(g, B(d + .012, .008, d + .012), MAT.iron, band);
  m(g, B(d + .03, .02, d + .03), MAT.iron, 0, y + dh + .01, 0); y += dh + .02;
  m(g, new THREE.CylinderGeometry(.004, .012, .34, 8), MAT.iron, 0, y + .17, 0);
  for (let k = 0; k < 3; k++) m(g, new THREE.TorusGeometry(.025 - k * .006, .002, 4, 16), MAT.iron, 0, y + .08 + k * .07, 0, Math.PI / 2, 0, 0);
  m(g, new THREE.SphereGeometry(.035, 16, 12), MAT.gold, 0, y + .36, 0);
  const beam = m(g, new THREE.CylinderGeometry(.012, .04, 5, 16, 1, true), MAT.beam, 0, y + 2.9, 0, 0, 0, 0, false); beam.renderOrder = 7;
  return g;
}

export function canal(r, dir = 0) {
  const g = new THREE.Group(), ch = new THREE.Group(); ch.rotation.y = dir; g.add(ch);
  const L = 1.25, z0 = -.62;
  const trench = (gg, len, w, x, z, ry) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; gg.add(t);
    m(t, B(w + .02, .012, len), MAT.mudDark, 0, -.004, len / 2, 0, 0, 0, false);
    m(t, B(w, .012, len), MAT.waterBlue, 0, .012, len / 2, 0, 0, 0, false);
    for (const s of [-1, 1]) {
      const bank = new THREE.CylinderGeometry(.035, .035, len, 10, 1, false, 0, Math.PI); bank.rotateZ(Math.PI / 2); bank.rotateY(Math.PI / 2); bank.scale(1, .7, 1);
      m(t, bank, MAT.soil, s * (w / 2 + .03), .004, len / 2, 0, s > 0 ? 0 : Math.PI, 0);
      const n = Math.round(len / .045), st = [];
      for (let k = 0; k < n; k++) st.push([s * (w / 2 + .006), .016, (k + .5) * len / n, r() * .3, .9 + r() * .3, .8 + r() * .4, 1]);
      inst(t, new THREE.DodecahedronGeometry(.012, 0), MAT.found, st);
    }
    return t;
  };
  trench(ch, L, .08, 0, z0, 0);
  for (const s of [-1, 1]) trench(ch, .5, .045, s * .03, .05, s * Math.PI / 3);
  const gate = new THREE.Group(); gate.position.set(0, 0, .0); ch.add(gate);
  for (const s of [-1, 1]) m(gate, B(.014, .12, .014), MAT.beamDark, s * .055, .06, 0);
  m(gate, B(.13, .014, .016), MAT.beamDark, 0, .12, 0); m(gate, B(.09, .06, .01), MAT.wood, 0, .045, 0);
  m(gate, new THREE.CylinderGeometry(.004, .004, .08, 6), MAT.iron, 0, .1, .004);
  const plants = [], ridges = [];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (.2 + k * .06), zc = .3;
    ridges.push([x, .006, zc, 0, 1, 1, 1]);
    for (let j = 0; j < 9; j++) plants.push(crownGeo((k * 9 + j) * 7 + (s > 0 ? 3 : 1), .026 + r() * .01, new THREE.Vector3(x + (r() - .5) * .01, .026, zc - .22 + j * .055 + (r() - .5) * .01), 7, .75)); }
  inst(ch, B(.03, .014, .5), MAT.soil, ridges);
  m(ch, mergeGeometries(plants), clumpMat());
  const sh = new THREE.Group(); sh.position.set(.16, 0, -.34); g.add(sh);
  for (const s of [-1, 1]) m(sh, new THREE.CylinderGeometry(.012, .016, .38, 7), MAT.wood, s * .045, .19, 0);
  m(sh, new THREE.CylinderGeometry(.008, .008, .12, 6), MAT.beamDark, 0, .36, 0, 0, 0, Math.PI / 2);
  const arm = new THREE.Group(); arm.position.set(0, .36, 0); arm.userData.dyn = true; sh.add(arm);
  m(arm, new THREE.CylinderGeometry(.006, .009, .72, 7), MAT.wood, 0, 0, 0, Math.PI / 2, 0, 0);
  const w = new THREE.DodecahedronGeometry(.04, 1); w.scale(1, .8, 1); m(arm, w, MAT.stone, 0, -.025, -.33);
  m(arm, new THREE.CylinderGeometry(.0015, .0015, .22, 3), MAT.beamDark, 0, -.11, .35);
  m(arm, new THREE.LatheGeometry([V2(.012, 0), V2(.024, .006), V2(.028, .03), V2(.026, .04)], 12), MAT.clay, 0, -.25, .35);
  g.userData.tick = t => { arm.rotation.x = Math.sin(t * 1.1) * .3; };
  const jars = [[-.14, -.42], [-.18, -.38], [.3, -.5]];
  for (const [x, z] of jars) m(g, new THREE.LatheGeometry([V2(.001, 0), V2(.022, .006), V2(.03, .03), V2(.022, .055), V2(.012, .062), V2(.014, .07)], 12), MAT.clay, x, 0, z);
  return g;
}
