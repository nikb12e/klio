/* Klio · Map generation: the island and the large continent, rivers and biomes. */
import { rng, makeNoise, DIRS, hexToWorld } from './util.js';

export const BIOMES = {
  morje:   { id: 0, name: 'Sea',            col: 0x2f6d7a, land: false },
  reka:    { id: 1, name: 'River',             col: 0x6d8b7a, land: false },
  obala:   { id: 2, name: 'Coast',            col: 0xd9c393, land: true, y: { hrana: 1 } },
  ravnica: { id: 3, name: 'Fertile plain', col: 0x7da443, land: true, y: { hrana: 2 } },
  travnik: { id: 4, name: 'Meadow',          col: 0x93ad52, land: true, y: { hrana: 1 } },
  gozd:    { id: 5, name: 'Forest',             col: 0x587f3a, land: true, y: { les: 2, hrana: 1 } },
  hrib:    { id: 6, name: 'Hills',         col: 0x8f8f5c, land: true, y: { kamen: 1, les: 1 } },
  gora:    { id: 7, name: 'Mountains',          col: 0x86807a, land: true, y: { kamen: 2 } },
  puscava: { id: 8, name: 'Dry steppe',       col: 0xcfae74, land: true, y: { kamen: 1 } },
};
export const BIOME_BY_ID = Object.values(BIOMES);
Object.keys(BIOMES).forEach(k => BIOMES[k].key = k);

export const BIG_R = 22;
export function generateMap(seed, R = 10, big = false) {
  const fn = big ? tryBigMap : tryMap;
  for (let attempt = 0; attempt < 40; attempt++) {
    const m = fn(seed + attempt * 7919, R);
    if (m) { m.big = big; return m; }
  }
  const m = fn(seed, R, true); m.big = big; return m;
}

function tryMap(seed, R, force) {
  const r = rng(seed), N = makeNoise(seed), M = makeNoise(seed ^ 0x5bd1e995);
  const tiles = [], idx = new Map();
  for (let q = -R; q <= R; q++) for (let s = Math.max(-R, -q - R); s <= Math.min(R, -q + R); s++) {
    const [x, z] = hexToWorld(q, s);
    const t = { i: tiles.length, q, r: s, x, z };
    idx.set(q + ',' + s, t.i); tiles.push(t);
  }
  const maxD = R * 1.62;
  for (const t of tiles) {
    const d = Math.hypot(t.x * .92, t.z * 1.04) / maxD;
    const n = N.fbm(t.x * .11 + 40, t.z * .11 + 40, 5);
    const ridge = 1 - Math.abs(N.fbm(t.x * .07 + 9, t.z * .07 - 3, 3) * 2 - 1);
    t.e = n * .85 + ridge * .25 + .18 - Math.pow(d, 1.7) * 1.25;
    t.m = M.fbm(t.x * .09, t.z * .09, 4);
  }
  const nb = t => DIRS.map(([dq, dr]) => idx.get((t.q + dq) + ',' + (t.r + dr))).filter(i => i != null).map(i => tiles[i]);
  tiles.forEach(t => t.nb = nb(t).map(n => n.i));
  const SEA = .2;
  const land = tiles.filter(t => t.e > SEA);
  const center = tiles[idx.get('0,0')];
  if (!force && (land.length < tiles.length * .42 || land.length > tiles.length * .66 || center.e <= SEA)) return null;

  const north = land.filter(t => t.z < -3).sort((a, b) => b.e - a.e);
  let river = null;
  for (const src of north.slice(0, 8)) {
    const path = [src], seen = new Set([src.i]); let cur = src, ok = false;
    for (let k = 0; k < 40; k++) {
      const opts = cur.nb.map(i => tiles[i]).filter(n => !seen.has(n.i));
      if (!opts.length) break;
      const sea = opts.find(n => n.e <= SEA && n.z > cur.z - .1);
      if (sea && path.length > 7) { path.push(sea); ok = true; break; }
      opts.sort((a, b) => (a.e - .05 * (a.z - cur.z) + r() * .09) - (b.e - .05 * (b.z - cur.z) + r() * .09));
      cur = opts[0]; seen.add(cur.i); path.push(cur);
    }
    if (ok && path.length >= 9) { river = path; break; }
  }
  if (!river && !force) return null;
  (river || []).forEach((t, k) => { t.river = true; t.rk = k; });

  const rd = new Array(tiles.length).fill(99);
  const qd = []; tiles.forEach(t => { if (t.river) { rd[t.i] = 0; qd.push(t.i); } });
  while (qd.length) { const i = qd.shift(); for (const j of tiles[i].nb) if (rd[j] > rd[i] + 1) { rd[j] = rd[i] + 1; qd.push(j); } }

  for (const t of tiles) {
    t.rd = rd[t.i];
    const coast = t.nb.some(j => tiles[j].e <= SEA && !tiles[j].river);
    let b;
    if (t.river && t.e > SEA) b = 'reka';
    else if (t.e <= SEA) b = 'morje';
    else if (t.e > .82) b = 'gora';
    else if (t.e > .64) b = 'hrib';
    else if (coast && t.e < .34) b = 'obala';
    else if (t.rd === 1) b = 'ravnica';
    else {
      const wet = t.m + (t.rd <= 2 ? .12 : 0) - (t.x > 2 && t.z > 0 ? .1 : 0);
      b = wet < .4 ? 'puscava' : wet > .55 ? 'gozd' : 'travnik';
    }
    t.b = b;
    t.h = b === 'morje' ? Math.max(-1.1, -.12 - (SEA - t.e) * 2.6)
      : b === 'reka' ? -.16
      : b === 'obala' ? .07
      : b === 'ravnica' ? .13
      : b === 'gora' ? 1.0 + (t.e - .82) * 3.2
      : b === 'hrib' ? .5 + (t.e - .64) * 1.6
      : .2 + (t.e - .34) * .4;
    if (b !== 'morje') t.h = Math.round(t.h / .05) * .05;
  }
  const cand = tiles.filter(t => BIOMES[t.b].land && t.b !== 'gora' && t.b !== 'hrib' && t.rd >= 1 && t.rd <= 2)
    .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const start = cand[0] || center;
  const rv = (river || []).map(t => t.i);
  return { seed, R, tiles, idx, start: start.i, river: rv, rivers: rv.length ? [rv] : [] };
}

const hexD = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
function tryBigMap(seed, R, force) {
  const r = rng(seed), N = makeNoise(seed), M = makeNoise(seed ^ 0x5bd1e995), W = makeNoise(seed ^ 0x2c1b3c6d);
  const tiles = [], idx = new Map();
  for (let q = -R; q <= R; q++) for (let s = Math.max(-R, -q - R); s <= Math.min(R, -q + R); s++) {
    const [x, z] = hexToWorld(q, s);
    const t = { i: tiles.length, q, r: s, x, z };
    idx.set(q + ',' + s, t.i); tiles.push(t);
  }
  const maxD = R * 1.62;
  for (const t of tiles) {
    const ang = Math.atan2(t.z, t.x), wob = (W.fbm(Math.cos(ang) * 1.6 + 7, Math.sin(ang) * 1.6 - 3, 3) - .5) * .5;
    const d = Math.hypot(t.x * .95, t.z * 1.02) / maxD * (1 - wob);
    const n = N.fbm(t.x * .085 + 40, t.z * .085 + 40, 5);
    const ridge = 1 - Math.abs(N.fbm(t.x * .05 + 9, t.z * .05 - 3, 4) * 2 - 1);
    t.e = n * .8 + ridge * .32 + .22 - Math.pow(d, 2.3) * 1.2;
    t.m = M.fbm(t.x * .06, t.z * .06, 4);
  }
  const nb = t => DIRS.map(([dq, dr]) => idx.get((t.q + dq) + ',' + (t.r + dr))).filter(i => i != null).map(i => tiles[i]);
  tiles.forEach(t => t.nb = nb(t).map(n => n.i));
  const SEA = .2;
  const comp = new Array(tiles.length).fill(-1), sizes = [];
  for (const t of tiles) {
    if (t.e <= SEA || comp[t.i] >= 0) continue;
    const id = sizes.length, st = [t.i]; comp[t.i] = id; let n = 0;
    while (st.length) { const i = st.pop(); n++; for (const j of tiles[i].nb) if (comp[j] < 0 && tiles[j].e > SEA) { comp[j] = id; st.push(j); } }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes, 0));
  for (const t of tiles) if (t.e > SEA && comp[t.i] !== main) t.e = SEA - .04;
  const land = tiles.filter(t => t.e > SEA);
  if (!force && (land.length < tiles.length * .5 || land.length > tiles.length * .7)) return null;

  const rivers = [], used = new Set();
  const src = land.filter(t => t.e > .62).sort((a, b) => b.e - a.e);
  for (const s0 of src) {
    if (rivers.length >= 4) break;
    if (used.has(s0.i) || rivers.some(rv => hexD(tiles[rv[0]], s0) < R * .42)) continue;
    const len = Math.hypot(s0.x, s0.z) || 1, dir = [s0.x / len, s0.z / len];
    const path = [s0], seen = new Set([s0.i]); let cur = s0, ok = false;
    for (let k = 0; k < 70; k++) {
      const opts = cur.nb.map(i => tiles[i]).filter(n => !seen.has(n.i) && !used.has(n.i));
      if (!opts.length) break;
      const sea = opts.find(n => n.e <= SEA);
      if (sea && path.length > 7) { path.push(sea); ok = true; break; }
      const sc = n => n.e - .07 * ((n.x - cur.x) * dir[0] + (n.z - cur.z) * dir[1]) + r() * .08;
      opts.sort((a, b) => sc(a) - sc(b));
      cur = opts[0]; seen.add(cur.i); path.push(cur);
    }
    if (!ok || path.length < 10) continue;
    rivers.push(path.map(t => t.i));
    for (const t of path) { used.add(t.i); t.nb.forEach(j => used.add(j)); for (const j of t.nb) tiles[j].nb.forEach(k => used.add(k)); }
  }
  if (!force && rivers.length < 3) return null;
  rivers.forEach((rv, id) => rv.forEach((i, k) => { tiles[i].river = true; tiles[i].rid = id; tiles[i].rk = k; }));

  const rd = new Array(tiles.length).fill(99), rof = new Array(tiles.length).fill(-1);
  const qd = []; tiles.forEach(t => { if (t.river) { rd[t.i] = 0; rof[t.i] = t.rid; qd.push(t.i); } });
  while (qd.length) { const i = qd.shift(); for (const j of tiles[i].nb) if (rd[j] > rd[i] + 1) { rd[j] = rd[i] + 1; rof[j] = rof[i]; qd.push(j); } }

  for (const t of tiles) {
    t.rd = rd[t.i]; t.rof = rof[t.i];
    const coast = t.nb.some(j => tiles[j].e <= SEA && !tiles[j].river);
    let b;
    if (t.river && t.e > SEA) b = 'reka';
    else if (t.e <= SEA) b = 'morje';
    else if (t.e > .9) b = 'gora';
    else if (t.e > .71) b = 'hrib';
    else if (coast && t.e < .34) b = 'obala';
    else if (t.rd === 1) b = 'ravnica';
    else {
      const wet = t.m + (t.rd <= 2 ? .12 : 0);
      b = wet < .4 ? 'puscava' : wet > .56 ? 'gozd' : 'travnik';
    }
    t.b = b;
    t.h = b === 'morje' ? Math.max(-1.1, -.12 - (SEA - t.e) * 2.6)
      : b === 'reka' ? -.16
      : b === 'obala' ? .07
      : b === 'ravnica' ? .13
      : b === 'gora' ? 1.0 + (t.e - .9) * 3.2
      : b === 'hrib' ? .5 + (t.e - .71) * 1.6
      : .2 + (t.e - .34) * .4;
    if (b !== 'morje') t.h = Math.round(t.h / .05) * .05;
  }
  const good = t => BIOMES[t.b].land && t.b !== 'gora' && t.b !== 'hrib' && t.rd >= 1 && t.rd <= 2 && t.nb.length === 6;
  const cand = tiles.filter(good).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  if (!cand.length && !force) return null;
  const start = cand[0] || tiles[idx.get('0,0')];
  const mine = start.rof >= 0 ? start.rof : 0;
  if (mine > 0) { const [a] = rivers.splice(mine, 1); rivers.unshift(a); }
  rivers.forEach((rv, id) => rv.forEach(i => { tiles[i].rid = id; }));
  const rd2 = new Array(tiles.length).fill(99), q2 = [];
  tiles.forEach(t => { t.rof = -1; if (t.river) { rd2[t.i] = 0; t.rof = t.rid; q2.push(t.i); } });
  while (q2.length) { const i = q2.shift(); for (const j of tiles[i].nb) if (rd2[j] > rd2[i] + 1) { rd2[j] = rd2[i] + 1; tiles[j].rof = tiles[i].rof; q2.push(j); } }
  return { seed, R, tiles, idx, start: start.i, river: rivers[0] || [], rivers };
}

export function multiStarts(map, n = 4) {
  const T = map.tiles, hd = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
  const roomy = t => { let n = 0; for (const j of t.nb) { if (BIOMES[T[j].b].land) n++; for (const k of T[j].nb) if (BIOMES[T[k].b].land) n++; } return n >= 30; };
  const cand = T.filter(t => BIOMES[t.b].land && t.b !== 'gora' && t.b !== 'hrib' && t.nb.length === 6 && t.nb.every(j => T[j].b !== 'gora') && roomy(t));
  const out = [T[map.start]];
  while (out.length < n && cand.length) {
    let best = null, bd = -1;
    for (const t of cand) { const d = Math.min(...out.map(o => hd(o, t))) + (t.rd <= 2 ? .8 : 0); if (d > bd) { bd = d; best = t; } }
    if (!best) break; out.push(best);
  }
  return out.map(t => t.i);
}
