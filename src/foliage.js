/* Klio · Leaf clump crowns and trunks for broadleaf trees. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { A, addWind, alphaFix } from './assets.js';
import { rng } from './util.js';

let mat = null;
export function clumpMat() {
  if (mat) return mat;
  mat = new THREE.MeshStandardMaterial({ map: A.tex.clump, alphaTest: .45, side: THREE.DoubleSide, roughness: .8, vertexColors: true, color: 0xc4d2a8 });
  addWind(mat, .045); alphaFix(mat);
  return mat;
}

const Z = new THREE.Vector3(0, 0, 1);
function card(size, dir, p, roll, c, R, sq, dark = 1) {
  const g = new THREE.PlaneGeometry(size, size);
  g.rotateZ(roll); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z, dir)); g.translate(p.x + c.x, p.y + c.y, p.z + c.z);
  const pos = g.attributes.position, nr = g.attributes.normal, col = new Float32Array(pos.count * 3), v3 = new THREE.Vector3();
  for (let v = 0; v < pos.count; v++) {
    const dx = pos.getX(v) - c.x, dy = pos.getY(v) - c.y, dz = pos.getZ(v) - c.z, L = Math.hypot(dx, dy / sq, dz) || 1;
    v3.set(dx / L, dy / L + .25, dz / L).normalize(); nr.setXYZ(v, v3.x, v3.y, v3.z);
    const up = Math.min(1, Math.max(0, (dy / (R * sq) + 1) * .5)), out = Math.min(1, L / R);
    const ao = (.56 + .44 * Math.min(1, up * .7 + .3) * (.6 + .4 * out)) * dark; col.set([ao, ao * 1.01, ao * .97], v * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export function crownGeo(seed, R = .46, c = new THREE.Vector3(0, 1.08, 0), n = 26, sq = .82) {
  const r = rng(seed), parts = [];
  for (let k = 0; k < n; k++) {
    const y = 1 - (k + .5) / n * 1.75, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = k * 2.399963 + r() * .5;
    const dir = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).normalize();
    const lump = .72 + r() * .34 + .08 * Math.sin(th * 3 + y * 4);
    const p = new THREE.Vector3(dir.x * R * lump, dir.y * R * sq * lump, dir.z * R * lump);
    parts.push(card(R * (.82 + r() * .38), dir, p, r() * 6.28, c, R, sq));
  }
  for (let k = 0; k < 3; k++) { const d = new THREE.Vector3(Math.cos(k * 2.1), .25, Math.sin(k * 2.1)).normalize();
    parts.push(card(R * 1.45, d, new THREE.Vector3(0, -R * .05, 0), k, c, R, sq, .86)); }
  return mergeGeometries(parts);
}
export function trunkGeo(seed, h = .8, r0 = .07, branches = 4) {
  const r = rng(seed + 9), parts = [new THREE.CylinderGeometry(r0 * .62, r0, h, 7).translate(0, h / 2, 0)];
  for (let k = 0; k < branches; k++) {
    const a = k / branches * 6.28 + r(), L = h * (.38 + r() * .2), g = new THREE.CylinderGeometry(r0 * .22, r0 * .4, L, 5);
    g.translate(0, L / 2, 0); g.rotateZ(.75 + r() * .3); g.rotateY(a); g.translate(0, h * (.62 + r() * .25), 0); parts.push(g);
  }
  return mergeGeometries(parts);
}
