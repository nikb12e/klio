/* Klio · Town quarters: streets, ring road, square, walls, gardens and houses placed by footprint. */
import * as THREE from 'three';
import { MAT, bake, propM } from './models.js';
import { rng } from './util.js';
import { house, kindFor } from './houses.js';
import { clumpMat, crownGeo } from './foliage.js';

export const ROAD_A = Math.PI / 3;
const HS = 1.62;
export const groundR = L => [1.02, 2.1, 3.0, 3.6, 4.6][L - 1] || 1.02;
export function nearRoad(dx, dz, gR, pad = 0) {
  const rr = Math.hypot(dx, dz); if (rr < .75) return false;
  const a = Math.atan2(dz, dx), k = Math.round(a / ROAD_A), dl = Math.abs(Math.sin(a - k * ROAD_A)) * rr;
  if (dl < .085 + pad) return true;
  return gR > 2.8 && Math.abs(rr - gR * .62) < .08 + pad;
}
const box = (g, w, h, d, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
const cyl = (g, rt, rb, h, seg, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
const cone = (g, r, h, seg, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
export function buildDistrict(o) {
  const g = new THREE.Group(), r = rng(o.seed), gR = groundR(o.L), ch = o.h(o.cx, o.cz);
  g.position.set(o.cx, ch, o.cz);
  const yAt = (x, z) => o.h(o.cx + x, o.cz + z) - ch;
  const flat = (x, z, e = .16) => { const y0 = o.h(o.cx + x, o.cz + z); return Math.abs(o.h(o.cx + x + e, o.cz + z) - y0) < .1 && Math.abs(o.h(o.cx + x - e, o.cz + z - e) - y0) < .1 && y0 > .035; };
  const want = Math.round([0, 18, 38, 54, 74][o.L - 1] * (o.dens || 1)), placed = [], smoke = [], why = { slot: 0, free: 0, site: 0 };
  const wR = gR * .97, plaza = o.plaza ?? 1.05;
  const obst = (o.obst || []).map(b => ({ x: b.x - o.cx, z: b.z - o.cz, r: b.r }));
  const hit = (A, B, m) => {
    if (A.hx != null && B.hx != null) { const ax = [[Math.cos(A.a), -Math.sin(A.a)], [Math.sin(A.a), Math.cos(A.a)], [Math.cos(B.a), -Math.sin(B.a)], [Math.sin(B.a), Math.cos(B.a)]];
      const ext = (R, [u, v]) => { const c = Math.cos(R.a), sn = Math.sin(R.a); return Math.abs(c * u - sn * v) * R.hx + Math.abs(sn * u + c * v) * R.hz; };
      return ax.every(([u, v]) => Math.abs((A.x - B.x) * u + (A.z - B.z) * v) < ext(A, [u, v]) + ext(B, [u, v]) + m); }
    if (B.hx != null) [A, B] = [B, A];
    if (A.hx != null) { const dx = B.x - A.x, dz = B.z - A.z, c = Math.cos(A.a), sn = Math.sin(A.a), u = dx * c - dz * sn, v = dx * sn + dz * c;
      return Math.hypot(Math.max(0, Math.abs(u) - A.hx), Math.max(0, Math.abs(v) - A.hz)) < B.r + m; }
    return Math.hypot(A.x - B.x, A.z - B.z) < A.r + B.r + m; };
  const free = (x, z, rad, R) => { const c = R || { x, z, r: rad }; return Math.hypot(x, z) > plaza + rad && obst.every(b => !hit(c, b, 0)) && placed.every(p => !hit(c, p, p.hx != null && c.hx != null ? .004 : .03)); };
  const site = (x, z, rad) => { let lo = 9, hi = -9;
    for (let q = 0; q < 13; q++) { const a = (q % 6) / 6 * Math.PI * 2 + (q > 6 ? .52 : 0), f = q === 12 ? 0 : q < 6 ? rad * .5 : rad * .95, px = x + Math.cos(a) * f, pz = z + Math.sin(a) * f, y = o.h(o.cx + px, o.cz + pz);
      if (y < .035) { why.sw = (why.sw || 0) + 1; return false; } if (!o.ok(o.cx + px, o.cz + pz)) { why.so = (why.so || 0) + 1; return false; } lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (hi - lo < .075 + rad * .08) return { lo, hi }; why.ss = (why.ss || 0) + 1; return false; };
  const baseY = (x, z, st) => Math.min(yAt(x, z), st.lo - ch + (st.hi - st.lo) * .3) - .004;
  const PROPS = o.stage >= 7 ? [['Barrel_01', .9], ['wooden_crate_02', .55], ['wooden_crate_01', .5], ['wooden_bucket_02', .35], ['painted_wooden_bench', .45], ['wooden_stool_02', .45], ['wicker_basket_01', .4], ['wooden_ladder', 3]] : [];
  const houseProps = (x, z, a, hx, hz) => { if (!PROPS.length || r() > .62) return; const own = placed.pop();
    const n = 1 + (r() < .35 ? 1 : 0), side = r() < .5 ? -1 : 1, ca = Math.cos(a), sa = Math.sin(a);
    for (let q = 0; q < n; q++) { const [nm, ht] = PROPS[(r() * PROPS.length) | 0], ladder = nm === 'wooden_ladder';
      const lx = side * (hx + (ladder ? .012 : .03)), lz = ladder ? (r() - .5) * hz : (q ? -1 : 1) * hz * (.25 + r() * .45), px = x + ca * lx + sa * lz, pz = z - sa * lx + ca * lz;
      if (!free(px, pz, .02) || !site(px, pz, .03)) continue;
      const pg = propM(g, nm, ht, px, pz, ladder ? a + side * Math.PI / 2 : r() * 6.28, yAt(px, pz) - .004); if (!pg) continue;
      if (ladder) pg.rotation.set(0, a + (side > 0 ? -Math.PI / 2 : Math.PI / 2), 0, 'YXZ'), pg.rotateX(-.24);
      placed.push({ x: px, z: pz, r: .02 }); }
    placed.unshift(own); };
  const wa = ROAD_A / 2 + r() * .1, wx = Math.cos(wa) * (plaza + .08), wz = Math.sin(wa) * (plaza + .08);
  if (o.L >= 2 && site(wx, wz, .1)) { const w = new THREE.Group(); w.position.set(wx, yAt(wx, wz), wz); w.scale.setScalar(1.6); cyl(w, .045, .05, .07, 10, MAT.found, 0, .012, 0); cyl(w, .036, .036, .01, 10, MAT.waterBlue, 0, .042, 0);
    for (const s2 of [-1, 1]) box(w, .008, .09, .008, MAT.beamDark, s2 * .04, .06, 0); box(w, .1, .008, .03, MAT.beamDark, 0, .105, 0); cyl(w, .006, .006, .07, 5, MAT.wood, 0, .1, 0); g.add(w);
    placed.push({ x: wx, z: wz, r: .12 }); o.clear(o.cx + wx, o.cz + wz, .16); }
  if (o.L >= 3) for (let q = 0; q < 5; q++) {
    const a = ROAD_A * (q + .5) + .2, rr = plaza + .22 + (q % 2) * .12, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (!site(x, z, .12) || !free(x, z, .12)) continue;
    const st = new THREE.Group(); st.position.set(x, yAt(x, z), z); st.rotation.y = -a + Math.PI / 2; st.scale.setScalar(1.6);
    for (const [px, pz] of [[-.05, -.03], [.05, -.03], [-.05, .03], [.05, .03]]) box(st, .006, .07, .006, MAT.beamDark, px, .035, pz);
    box(st, .12, .006, .08, q % 2 ? MAT.cloth : MAT.clothBlue, 0, .072, 0, 0, .18); box(st, .1, .025, .03, MAT.wood, 0, .03, .02);
    for (let k = 0; k < 3; k++) cyl(st, .008, .006, .012, 6, [MAT.clay, MAT.wheat, MAT.copper][k], -.03 + k * .03, .05, .02);
    g.add(st); placed.push({ x, z, r: .13 }); o.clear(o.cx + x, o.cz + z, .12);
    if (PROPS.length) for (const [nm, ht, u] of [[q % 2 ? 'wooden_crate_02' : 'Barrel_01', q % 2 ? .55 : .9, .12], ['wicker_basket_02', .4, -.11], ['wooden_bucket_02', .35, .15]]) { const bx = x + Math.cos(a) * u, bz = z + Math.sin(a) * u;
      if (free(bx, bz, .02)) { propM(g, nm, ht, bx, bz, r() * 6.28, yAt(bx, bz)); placed.push({ x: bx, z: bz, r: .02 }); } }
  }
  const bb = new THREE.Box3(), sz = new THREE.Vector3(), ring = gR > 2.8 ? gR * .62 : 0, RW = .085, walk = .05, tight = o.L >= 4;
  const cur = [];
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
    cur.push({ ra: k * ROAD_A, s, t: plaza + .06 + r() * .06, row: 0 });
    if (o.L >= 3) cur.push({ ra: k * ROAD_A, s, t: plaza + .4 + r() * .12, row: 1 });
  }
  if (ring) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) cur.push({ ring: true, s, ph: k * ROAD_A + (RW + .26) / ring, end: (k + 1) * ROAD_A - (RW + .26) / ring, row: 0 });
  const prio = c => (c.ring ? ring + .25 : c.t) + c.row * .7;
  const houseSlot = (c, hx, hz) => {
    if (c.ring) { const Rh = ring + c.s * (RW + walk + hz), dp = hx / Rh, ph = c.ph + dp; if (ph + dp > c.end) { c.done = true; return null; }
      return { x: Math.cos(ph) * Rh, z: Math.sin(ph) * Rh, a: Math.atan2(-c.s * Math.cos(ph), -c.s * Math.sin(ph)), adv: g2 => { c.ph = ph + dp + g2 / Rh; }, skip: () => { c.ph += .05 / Rh; } }; }
    const off = RW + walk + hz + c.row * .46, tc = c.t + hx, ux = Math.cos(c.ra), uz = Math.sin(c.ra), x = ux * tc - uz * c.s * off, z = uz * tc + ux * c.s * off;
    if (Math.hypot(x, z) + Math.hypot(hx, hz) > wR - .06) { c.done = true; return null; }
    if (ring && Math.abs(tc - ring) < hx + RW + .05) return { jump: () => { c.t = ring + RW + .07; } };
    return { x, z, a: c.s > 0 ? Math.PI - c.ra : -c.ra, adv: g2 => { c.t = tc + hx + g2; }, skip: () => { c.t += .05; } };
  };
  let pend = null, guard = 0;
  let nh = 0;
  while (nh < want && guard++ < 4000) {
    const live = cur.filter(c => !c.done); if (!live.length) break;
    const c = live.reduce((a, b) => prio(a) <= prio(b) ? a : b);
    if (!pend) { const m = house(kindFor(o.stage, o.civ, r), r, o.stage, o.civ), sc = (.92 + r() * .2) * HS;
      m.scale.setScalar(sc); m.updateMatrixWorld(true); bb.setFromObject(m).getSize(sz); pend = { m, hx: sz.x / 2, hz: sz.z / 2 }; }
    const { m, hx, hz } = pend, sl = houseSlot(c, hx, hz);
    if (!sl) { why.slot++; continue; }
    if (sl.jump) { sl.jump(); continue; }
    const rad = Math.hypot(hx, hz), Rc = { x: sl.x, z: sl.z, hx: hx * .97, hz: hz * .97, a: sl.a };
    const fr = free(sl.x, sl.z, rad * .7, Rc), stH = fr && site(sl.x, sl.z, rad * .92);
    if (!stH) { why[fr ? 'site' : 'free']++; sl.skip(); continue; }
    m.rotation.y = sl.a + (r() - .5) * .035;
    m.position.set(sl.x, baseY(sl.x, sl.z, stH), sl.z); g.add(m); pend = null;
    placed.push({ ...Rc, r: rad, house: true }); nh++; houseProps(sl.x, sl.z, m.rotation.y, hx, hz);
    sl.adv((tight ? .004 + r() * .018 : .035 + r() * .06) + (r() < .16 ? .11 : 0));
    o.clear(o.cx + sl.x, o.cz + sl.z, rad + .04);
    if (m.userData.smoke && smoke.length < (o.smokeMax ?? 4) && r() < .5) { m.updateMatrix(); smoke.push(m.userData.smoke[0].clone().applyMatrix4(m.matrix).add(g.position)); }
    if (o.stage >= 6 && c.row === 0 && r() < .45) { const bx = sl.x - Math.sin(sl.a) * (hz + .08), bz = sl.z - Math.cos(sl.a) * (hz + .08);
      if (site(bx, bz, .05) && free(bx, bz, .055)) {
        if (r() < .5) cone(g, .06, .1, 8, MAT.thatch, bx, yAt(bx, bz) + .045, bz);
        else for (let q = 0; q < 4; q++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .13, 6), MAT.bark); lg.rotation.set(0, sl.a, Math.PI / 2); lg.position.set(bx + Math.cos(sl.a) * (q % 3 - 1) * .026, yAt(bx, bz) + .014 + (q > 2 ? .024 : 0), bz - Math.sin(sl.a) * (q % 3 - 1) * .026); lg.castShadow = true; g.add(lg); }
        placed.push({ x: bx, z: bz, r: .06 }); } }
  }
  for (let q = 0; q < want * 70 && nh < want; q++) {
    const a = r() * Math.PI * 2, rr = plaza + .2 + Math.sqrt(r()) * Math.max(.1, wR - plaza - .36), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (!pend) { const m = house(kindFor(o.stage, o.civ, r), r, o.stage, o.civ), sc = (.88 + r() * .22) * HS;
      m.scale.setScalar(sc); m.updateMatrixWorld(true); bb.setFromObject(m).getSize(sz); pend = { m, hx: sz.x / 2, hz: sz.z / 2 }; }
    const { m, hx, hz } = pend, k = Math.round(a / ROAD_A), ra = k * ROAD_A, dl = Math.abs(Math.sin(a - ra)) * rr, half = Math.min(hx, hz);
    if (dl < RW + walk * .6 + half || (ring && Math.abs(rr - ring) < RW + walk * .6 + half)) { why.froad = (why.froad || 0) + 1; continue; }
    const sd = Math.sin(a - ra) >= 0 ? 1 : -1, toRing = ring && Math.abs(rr - ring) < dl, ang = (toRing ? -a + (rr > ring ? -Math.PI / 2 : Math.PI / 2) : (sd > 0 ? Math.PI - ra : -ra)) + (r() - .5) * .16;
    const rad = Math.hypot(hx, hz), Rc = { x, z, hx: hx * .97, hz: hz * .97, a: ang };
    if (Math.hypot(x, z) + rad > wR - .06) { why.fw = (why.fw || 0) + 1; continue; }
    const fr2 = free(x, z, rad * .7, Rc), stH = fr2 && site(x, z, rad * .92);
    if (!stH) { why[fr2 ? 'fsite' : 'ffree'] = (why[fr2 ? 'fsite' : 'ffree'] || 0) + 1; continue; }
    m.rotation.y = ang; m.position.set(x, baseY(x, z, stH), z); g.add(m); pend = null;
    placed.push({ ...Rc, r: rad, house: true }); nh++; o.clear(o.cx + x, o.cz + z, rad + .04); houseProps(x, z, ang, hx, hz);
    if (m.userData.smoke && smoke.length < (o.smokeMax ?? 4) && r() < .4) { m.updateMatrix(); smoke.push(m.userData.smoke[0].clone().applyMatrix4(m.matrix).add(g.position)); }
  }
  if (o.L >= 2 && o.stage >= 7) { const nG = Math.round((o.L >= 4 ? 9 : 5) * (o.dens || 1));
    const rows = [], fence = [], trees = [];
    for (let q = 0, made = 0; q < nG * 6 && made < nG; q++) {
      const a = (Math.floor(r() * 6) + .5) * ROAD_A + (r() - .5) * .5, rr = plaza + .6 + r() * (wR - plaza - .9), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const gw = .26 + r() * .14, gd = .2 + r() * .1, ga = -a + (r() - .5) * .3, Rg = { x, z, hx: gw / 2, hz: gd / 2, a: ga };
      if (!free(x, z, .1, Rg) || !site(x, z, Math.hypot(gw, gd) * .5)) continue;
      made++; placed.push({ ...Rg, r: Math.hypot(gw, gd) / 2 }); const y = yAt(x, z), c = Math.cos(ga), sn = Math.sin(ga);
      box(g, gw, .012, gd, MAT.soil, x, y + .002, z, ga);
      if (r() < .3) { trees.push([x, y, z, .7 + r() * .4]); continue; }
      for (let k = 0; k < 4; k++) { const v = -gd / 2 + gd * (k + .5) / 4, n = Math.max(4, Math.round(gw / .042)); for (let j = 0; j < n; j++) { const u = -gw * .43 + gw * .86 * (j + .5) / n; rows.push([x + u * c + v * sn, y + .014, z - u * sn + v * c, r() * 6, .8 + r() * .5]); } }
      for (const [u, v, L, rot] of [[0, gd / 2, gw, 0], [0, -gd / 2, gw, 0], [gw / 2, 0, gd, Math.PI / 2], [-gw / 2, 0, gd, Math.PI / 2]]) fence.push([x + u * c + v * sn, y + .02, z - u * sn + v * c, ga + rot, L]);
    }
    const inst = (geo, mat, list, fn, sh = true) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
      list.forEach((it, k) => { fn(d, it); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }); im.castShadow = sh; im.receiveShadow = true; g.add(im); };
    inst(new THREE.IcosahedronGeometry(.017, 0), MAT.veg, rows, (d, [x, y, z, a, k]) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.scale.set(k, k * .75, k); });
    inst(new THREE.BoxGeometry(1, .03, .006), MAT.beamDark, fence, (d, [x, y, z, a, L]) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.scale.set(L, 1, 1); });
    for (const [x, y, z, s] of trees) { const tg = new THREE.Group(); tg.position.set(x, y, z); tg.scale.setScalar(s);
      cyl(tg, .011, .017, .16, 6, MAT.bark, 0, .08, 0);
      const cr = new THREE.Mesh(crownGeo(Math.round(x * 97 + z * 31), .1, new THREE.Vector3(0, .2, 0), 14), clumpMat()); cr.castShadow = true; tg.add(cr);
      g.add(tg); }
  }
  if (o.L >= 2) {
    const stone = o.stage >= 8, step = stone ? .125 : .044, n = Math.floor(Math.PI * 2 * wR / step), seg = [];
    const gateA = q => { const a = q / n * Math.PI * 2, k = Math.round(a / ROAD_A); return Math.abs(Math.sin(a - k * ROAD_A)) * wR < .13; };
    for (let q = 0; q < n; q++) {
      const a = q / n * Math.PI * 2, x = Math.cos(a) * wR, z = Math.sin(a) * wR;
      if (gateA(q) || !o.ok(o.cx + x, o.cz + z) || o.h(o.cx + x, o.cz + z) < .03) continue;
      seg.push([x, z, a]);
    }
    const inst = (geo, mat, list, fn) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
      list.forEach((it, k) => { fn(d, it, k); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }); im.castShadow = true; im.receiveShadow = true; im.userData.wall = true; g.add(im); };
    if (stone) {
      inst(new THREE.BoxGeometry(step * 1.05, .3, .085), MAT.wallStone, seg, (d, [x, z, a]) => { d.position.set(x, yAt(x, z) + .12, z); d.rotation.set(0, -a - Math.PI / 2, 0); });
      inst(new THREE.BoxGeometry(.056, .05, .03), MAT.wallStone, seg, (d, [x, z, a]) => { const ox = Math.cos(a) * .028, oz = Math.sin(a) * .028; d.position.set(x + ox, yAt(x, z) + .295, z + oz); d.rotation.set(0, -a - Math.PI / 2, 0); });
      inst(new THREE.BoxGeometry(step * 1.05, .012, .05), MAT.found, seg, (d, [x, z, a]) => { const ox = -Math.cos(a) * .02, oz = -Math.sin(a) * .02; d.position.set(x + ox, yAt(x, z) + .272, z + oz); d.rotation.set(0, -a - Math.PI / 2, 0); });
    } else {
      inst(new THREE.CylinderGeometry(.017, .021, .3, 6), MAT.vlogs, seg, (d, [x, z], k) => { d.position.set(x, yAt(x, z) + .13, z); d.rotation.set(Math.sin(k * 5.7) * .05, 0, Math.sin(k * 7.3) * .06); d.scale.set(1, .86 + Math.abs(Math.sin(k * 3.1)) * .26, 1); });
      inst(new THREE.ConeGeometry(.021, .05, 6), MAT.vlogs, seg, (d, [x, z], k) => { d.position.set(x, yAt(x, z) + .13 + .15 * (.86 + Math.abs(Math.sin(k * 3.1)) * .26) + .022, z); d.rotation.set(0, 0, Math.sin(k * 7.3) * .06); });
      inst(new THREE.BoxGeometry(step * 1.2, .016, .012), MAT.beamDark, seg.filter((_, k) => k % 2 === 0), (d, [x, z, a]) => { const ox = -Math.cos(a) * .024, oz = -Math.sin(a) * .024; d.position.set(x + ox, yAt(x, z) + .17, z + oz); d.rotation.set(0, -a - Math.PI / 2, 0); d.scale.set(2, 1, 1); });
    }
    seg.forEach(([x, z]) => o.clear(o.cx + x, o.cz + z, .08));
    const tw = [];
    for (let k = 0; k < 6; k++) for (const s2 of [-1, 1]) tw.push([k * ROAD_A + s2 * (.16 / wR), true]);
    if (o.L >= 4) for (let k = 0; k < 6; k++) tw.push([k * ROAD_A + ROAD_A / 2, false]);
    const okAt = a => { const x = Math.cos(a) * wR, z = Math.sin(a) * wR; return o.ok(o.cx + x, o.cz + z) && o.h(o.cx + x, o.cz + z) >= .03; };
    for (const [a, gate] of tw) { if (!okAt(a)) continue; const x = Math.cos(a) * wR, z = Math.sin(a) * wR, y = yAt(x, z);
      if (stone) {
        cyl(g, .085, .095, .5, 12, MAT.wallStone, x, y + .2, z);
        for (let q = 0; q < 8; q++) { const b = q / 8 * Math.PI * 2; const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .045, .026), MAT.wallStone); m.position.set(x + Math.cos(b) * .08, y + .47, z + Math.sin(b) * .08); m.rotation.y = -b; m.castShadow = true; g.add(m); }
        if (!gate || o.L >= 4) cone(g, .11, .17, 12, MAT.shingle, x, y + .55, z);
        const sl = new THREE.Mesh(new THREE.BoxGeometry(.012, .04, .01), MAT.dark); sl.position.set(x + Math.cos(a) * .094, y + .3, z + Math.sin(a) * .094); sl.rotation.y = -a + Math.PI / 2; g.add(sl);
      } else if (gate && o.L >= 3) {
        const tg = new THREE.Group(); tg.position.set(x, y, z); tg.rotation.y = -a; g.add(tg);
        for (const [px, pz] of [[-.04, -.04], [.04, -.04], [-.04, .04], [.04, .04]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .4, 5), MAT.vlogs); m.position.set(px, .2, pz); m.castShadow = true; tg.add(m); }
        const pl = new THREE.Mesh(new THREE.BoxGeometry(.11, .014, .11), MAT.logs); pl.position.y = .3; tg.add(pl);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(.095, .1, 4), MAT.thatchThick); rf.position.y = .46; rf.rotation.y = Math.PI / 4; rf.castShadow = true; tg.add(rf);
        for (const s3 of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(.1, .03, .008), MAT.vlogs); rl.position.set(0, .33, s3 * .05); tg.add(rl); }
      } else cyl(g, .024, .028, .42, 6, MAT.vlogs, x, y + .2, z);
    }
    for (let k = 0; k < 6; k++) { const a = k * ROAD_A, a1 = a - .16 / wR, a2 = a + .16 / wR; if (!okAt(a1) || !okAt(a2)) continue;
      const x = Math.cos(a) * wR, z = Math.sin(a) * wR, y = Math.max(yAt(Math.cos(a1) * wR, Math.sin(a1) * wR), yAt(Math.cos(a2) * wR, Math.sin(a2) * wR));
      const m = new THREE.Mesh(new THREE.BoxGeometry(.34, stone ? .07 : .03, stone ? .09 : .03), stone ? MAT.wallStone : MAT.logs); m.position.set(x, y + (stone ? .38 : .36), z); m.rotation.y = -a - Math.PI / 2; m.castShadow = true; g.add(m); }
  }
  g.userData.stats = { want, nh, guard, ...why };
  g.userData.foot = placed.filter(p => p.hx != null || p.r >= .05).map(p => p.hx != null ? { x: p.x + o.cx, z: p.z + o.cz, hx: p.hx, hz: p.hz, a: p.a } : { x: p.x + o.cx, z: p.z + o.cz, r: p.r * .85 });
  o.skin && o.skin(g);
  bake(g);
  g.userData.smoke = smoke;
  return g;
}
