/* Klio game · rules, state, interface. Version 3: learning is the engine of the game. */
import * as THREE from 'three';
import { STAGES, BUILD, BIOME_Z, FINDS, SRC_KINDS, CIVS, VERSIONS, CITY } from './content.js';
import { TIERS, TIER_ORDER, autoTier, gpuName } from './main.js';
import { BIOMES, multiStarts } from './map.js';
import { buildModel, buildPerson, animatePerson, MAT } from './models.js';
import { bump, renderQuestion, runSession, grade, store, mastery, cardBy, st, profile, buildQueue, dueIds, weakIds, newIds, nextDue, weakTopics, levelOf, avgR, ICON_K, fmt, hasQ } from './quiz.js';
import { rank, liveStreak, human, DAILY_GOAL, dayKey, strength } from './srs.js';
import { esc, rng, sl, clamp, hexDist } from './util.js';
import { chronicleHTML } from './chronicle.js';

const D = window.KLIO;
const SAVE = 'igra';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const ICON = {
  z: '<path d="M4 8.5L12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5l8 4.5 8-4.5M12 13v7"/>',
  ljudje: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  council: '<path d="M12 3l9 5H3z"/><path d="M5 8v9M9 8v9M15 8v9M19 8v9M3 20h18"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  dig: '<path d="M5 19l9-9"/><path d="M9.5 4.5c4-.6 8 1.4 10 5"/><path d="M12.5 8.5l3 3"/>',
  hammer: '<path d="M14 6l4 4"/><path d="M3 21l9-9"/><path d="M11 5l3-3 8 8-3 3z"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z"/><path d="M12 5.5V19"/>',
  sunrise: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0"/><path d="M12 4v4M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M9.5 6.5L12 4l2.5 2.5"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.4 3.7-8.3.3 1.8 1.2 3 2.5 3.6-.3-2.8.9-5.6 3.3-7.1-.3 3 1.3 5 2.6 6.8 1.1 1.5 1.9 3.1 1.9 5 0 3.6-3.1 6.2-7.5 6.2z"/>',
  redo: '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  tree: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="12" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2v8.6M12 11H5v4.8M12 11h7v4.8"/>',
  scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1H9"/><path d="M9 7v11a2 2 0 0 1-4 0v-2h3"/><path d="M9 18h9a2 2 0 0 0 2-2V7"/><path d="M12 10h5M12 13h5"/>',
  chev: '<path d="M8 10l4 4 4-4"/>',
  museum: '<path d="M3 9l9-5 9 5"/><path d="M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18M4 17h16"/>',
  snd: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  quest: '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M9 8h6M9 11h4"/>',
  out: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
  sword: '<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M8 13l3 3M5 18l-2 2M6.5 15.5l2 2"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
  scout: '<circle cx="12" cy="12" r="8"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
};
const ic = (n, c = '') => n === 'k' ? ICON_K : `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const RES_NAME = { z: 'supplies', k: 'knowledge' };
const DAY_Q = 8;
const pct = v => Math.round(v * 100) + '%';
/* daily events: every choice triggers a question, a correct answer brings the full reward */
const EVENTS = [
  { t: 'Hunt by the water', x: n => `Hunters of the ${n} clan spotted a herd by the river. What should they do?`, a: ['Send the hunters', { z: 4 }], b: ['Gather fruit safely', { z: 2, k: .5 }] },
  { t: 'Storm', x: n => `A storm is gathering over the island. The ${n} clan must act.`, a: ['Find shelter', { z: 1, k: 1 }], b: ['Reinforce the shelters', { z: 3 }] },
  { t: 'Strangers by the river', x: n => `Strangers from the far bank have come to the ${n} clan.`, a: ['Exchange knowledge', { k: 2 }], b: ['Trade supplies', { z: 4 }] },
  { st: 6, t: 'An elder tells a story', x: () => 'In the evening by the fire, the oldest woman of the clan tells stories about the ancestors.', a: ['Listen to the end', { k: 2.5 }], b: ['Teach the children', { k: 1, z: 1 }] },
  { t: 'A find in the cave', x: () => 'Children found strange objects in a cave.', a: ['Explore the cave', { k: 2, z: 1 }], b: ['Bring them to the fire', { k: 1.5 }] },
  { st: 5, t: 'Illness', x: () => 'Some members of the clan have fallen ill. Caring for the sick is a sign of compassion.', a: ['Care for the sick', { k: 2 }], b: ['Look for healing plants', { z: 3 }] },
  { st: 7, t: 'A good harvest', x: () => 'Nature has been generous. There are more supplies than usual.', a: ['Store the supplies', { z: 5 }], b: ['Celebrate by the fire', { k: 2 }] },
  { st: 2, t: 'A new tool', x: () => 'A young member of the clan has made a better tool.', a: ['Teach everyone', { k: 2 }], b: ['Make more of them', { z: 4 }] },
];

export class Game {
  constructor(engine, mp, mpData) {
    this.E = engine; this.world = engine.world; this.map = engine.map; this.mp = mp; this.mpData = mpData;
    this.T = this.map.tiles;
    this.models = new Map(); this.people = []; this.emitters = new Map();
    this.ui = $('#ui');
    this.load();
    this.buildUI();
    this.applyState(true);
    this.renderHUD();
  }

  /* ---------- state ---------- */
  fresh() {
    const startI = this.mp ? (this.mp.room.players[this.mp.me].start ?? this.map.start) : this.map.start;
    const s = { v: 3, seed: this.map.seed, day: 1, stage: 0, z: 8, k: 2, pop: 3, harvest: 1,
      own: [], rev: [], bld: {}, finds: {}, dug: [], civ: null, won: false, seen: {}, cool: [], done: {}, gold: 0 };
    const st0 = this.T[startI];
    for (const t of this.T) { const d = hexDist(t, st0); if (d <= 2) s.rev.push(t.i); if (d <= 1 && BIOMES[t.b].land && (!this.mp || !this.mp.owner(t.i) || this.mp.owner(t.i) === this.mp.me)) s.own.push(t.i); }
    s.home = st0.i;
    s.bld[st0.i] = 'tabor';
    const r = rng(this.map.seed + 21);
    const cand = this.T.filter(t => BIOMES[t.b].land && hexDist(t, st0) >= 3);
    for (let k = 0; k < 10 && cand.length; k++) { const i = (r() * cand.length) | 0; const t = cand.splice(i, 1)[0]; s.finds[t.i] = k % FINDS.length; }
    return s;
  }
  /* a version 2 save gets the new economy, territory and buildings stay */
  upgrade(s) {
    if (!s || s.v === 3) return s;
    if (s.v !== 2) return null;
    const r = s.res || {};
    Object.assign(s, { v: 3, done: {}, gold: 0, day: s.turn || 1, z: Math.min(40, (r.hrana || 0) + (r.les || 0) + (r.kamen || 0) + (r.kovina || 0) * 2), k: r.znanje || 0, harvest: 1, cool: [] });
    delete s.res; delete s.ap; delete s.turn;
    return s;
  }
  load() {
    if (this.mp) {
      const s = this.upgrade(this.mpData && this.mpData.S);
      this.S = s || this.fresh(); this.fixHome();
      if (!s) { this.mp.claim(this.S.own.filter(i => this.mp.owner(i) !== this.mp.me)).then(ok => { this.S.own = this.S.own.filter(i => i === this.S.home || ok.includes(i) || this.mp.owner(i) === this.mp.me); this.save(); this.updateTargets(); }); this.mp.build(this.S.home, 'tabor', null); }
      return;
    }
    const s = this.upgrade(store.get(SAVE, null));
    this.S = s && s.seed === this.map.seed ? s : this.fresh();
    this.S.rev = [...new Set(this.S.rev)]; this.S.own = [...new Set(this.S.own)]; this.S.cool = this.S.cool || []; this.S.done = this.S.done || {}; this.S.gold = this.S.gold || 0;
    this.fixHome();
  }
  /* older saves have no capital recorded: find the camp or the first tile of territory */
  fixHome() {
    const S = this.S; S.done = S.done || {}; S.gold = S.gold || 0; S.cool = S.cool || []; S.lvl = S.lvl || {}; S.towns = S.towns || []; S.army = S.army || 0;
    if (S.home == null || !this.T[S.home]) {
      const tb = Object.keys(S.bld || {}).find(k => S.bld[k] === 'tabor');
      S.home = tb != null ? +tb : (S.own && S.own.length ? S.own[0] : this.map.start);
      if (!S.bld[S.home]) S.bld[S.home] = 'tabor';
    }
    if (!this.mp && !S.rivals) { this.spawnRivals(); this.nameRivals(); }
    if (S.rivals && new Set(S.rivals.map(r => r.name)).size < S.rivals.length) this.nameRivals();
  }
  save() { this.S.t = Date.now(); if (this.mp) { this.mp.save(this.S, this.S.stage, this.S.stage * 100 + Math.floor(this.S.k)); return; } store.set(SAVE, this.S); }
  get stage() { return STAGES[this.S.stage]; }
  lvl(i) { return (this.S.lvl && this.S.lvl[i]) || 1; }
  mult(i) { return [1, 1, 1.5, 2][this.lvl(i)]; }
  capacity() { return Object.entries(this.S.bld).reduce((a, [i, b]) => a + Math.round((BUILD[b].cap || 0) * this.mult(i)), 0) + (this.S.stage >= 7 ? 2 : 0); }
  /* supplies per day before the harvest */
  production() {
    let z = 0;
    for (const i of this.S.own) {
      const t = this.T[i], b = this.S.bld[i];
      if (!b || b === 'tabor') z += (BIOME_Z[t.b] || 1) * .5;
      if (b) z += (BUILD[b].z || 0) * this.mult(i);
      if (b === 'polje' && t.b === 'ravnica') z += 1;
      if (b === 'polje' && t.nb.some(j => this.S.bld[j] === 'kanal')) z += 2;
    }
    return (z + this.S.pop * .4) * (this.S.gold > 0 ? 1.25 : 1);
  }
  /* knowledge multiplier: buildings and the day streak */
  kMult() {
    const b = Object.entries(this.S.bld).reduce((a, [i, x]) => a + (BUILD[x].kx || 0) * this.mult(i), 0) / 100;
    const s = Math.min(.5, liveStreak(profile()) * .05), g = this.S.gold > 0 ? .25 : 0;
    return { all: 1 + b + s + g, b, s, g };
  }
  researched(b) { const r = BUILD[b] && BUILD[b].req; return !r || !hasQ(r) || ['young', 'mature'].includes(levelOf(r)); }
  researchTarget() {
    const S = this.S, ok = k => BUILD[k] && !BUILD[k].hidden && BUILD[k].st <= S.stage && !this.researched(k);
    if (S.research && ok(S.research)) return S.research;
    const list = Object.entries(BUILD).filter(([k]) => ok(k)).sort((a, b) => b[1].st - a[1].st);
    return list.length ? list[0][0] : null;
  }
  async doResearch(k) {
    const b = BUILD[k]; if (!b) return;
    this.S.research = k;
    const sib = STAGES[b.st].cards.filter(x => x !== b.req && hasQ(x));
    await this.learn([b.req, ...buildQueue(sib, 2, { newMax: 1 })].filter(hasQ), { kicker: `Research · ${b.name}`, title: cardBy[b.req] ? cardBy[b.req].q : b.name, cta: 'Back to the island' });
  }
  checkResearch() {
    for (const [k, b] of Object.entries(BUILD)) {
      if (b.hidden || !b.req || b.st > this.S.stage || this.S.done[k] || !this.researched(k)) continue;
      this.S.done[k] = 1; this.S.k = Math.round((this.S.k + 1) * 10) / 10;
      this.toast(`Eureka! Researched: ${b.name}. You can build it now. +1 knowledge`); this.E.sfx('era');
    }
  }

  /* ---------- rivals: other peoples on the island, found by scouts, defeated with knowledge ---------- */
  spawnRivals() {
    const S = this.S, h = this.T[S.home ?? this.map.start];
    const starts = multiStarts(this.map, 6).filter(i => hexDist(this.T[i], h) >= 5 && !S.own.includes(i)).slice(0, 3);
    const names = { obala: 'Coastal people', ravnica: 'Lowland people', travnik: 'Meadow people', gozd: 'Forest people', hrib: 'Hill people', gora: 'Mountain people', puscava: 'Steppe people' };
    const used = {};
    S.rivals = starts.map((i, k) => { const t = this.T[i], ang = Math.atan2(t.z - h.z, t.x - h.x), dir = ['Eastern', 'Southern', 'Western', 'Northern'][((Math.round(ang / (Math.PI / 2)) % 4) + 4) % 4]; let nm = `${dir} ${(names[t.b] || 'people').split(' ')[0].toLowerCase()} people`; if (used[nm]) nm += ' ' + (used[nm] + 1); used[nm] = (used[nm] || 0) + 1;
      const own = [i, ...t.nb.filter(j => BIOMES[this.T[j].b].land && !S.own.includes(j))];
      return { id: 'r' + k, name: nm, col: [200, 150, 100][k], hex: ['#e0645a', '#5aa0e0', '#b07ad8'][k], home: i, own, pop: 3, stage: Math.max(0, S.stage - 1), know: S.stage * 6, acc: [.58, .66, .74][k], army: 1, found: false, alive: true, peace: 0, duel: 0 }; });
  }
  /* peoples are named after a guardian animal and their direction from the capital */
  nameRivals() {
    const h = this.T[this.S.home], tot = ['Deer', 'Falcon', 'Bison', 'Wolf', 'Bear'];
    this.S.rivals.forEach((r, k) => { const t = this.T[r.home], ang = Math.atan2(t.z - h.z, t.x - h.x), dir = ['east', 'south', 'west', 'north'][((Math.round(ang / (Math.PI / 2)) % 4) + 4) % 4]; r.name = `People of the ${tot[k % tot.length]}`; r.dir = dir; });
  }
  rivalAt(i) { return (this.S.rivals || []).find(r => r.alive && r.own.includes(i)); }
  applyRivals() {
    for (const r of this.S.rivals || []) { if (!r.alive) continue; r.own.forEach(i => this.world.setOwn(i, r.col)); if (r.found) this.placeRival(r); }
  }
  placeRival(r, anim) {
    const key = 'rv' + r.id, tier = r.stage >= 9 ? 3 : r.stage >= 7 ? 2 : r.stage >= 4 ? 1 : r.stage >= 3 ? 0 : r.stage >= 2 ? -1 : -2, old = this.models.get(key);
    if (old && old.userData.tier === tier) return;
    if (old) this.E.scene.remove(old);
    const t = this.T[r.home], g = new THREE.Group(), W = this.world, yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    g.position.set(t.x, t.h, t.z); g.userData.tier = tier;
    const core = buildModel(r.stage < 2 ? 'gnezdo' : r.stage < 3 ? 'delavnica' : ['ognjisce', 'ognjisce', 'hisa', 'arhiv'][tier], r.home * 11, {}); core.scale.setScalar(.85); g.add(core);
    const hut = r.stage < 4 ? 'gnezdo' : ['koca', 'koca', 'hisa', 'hisa'][tier], n = r.stage < 4 ? 1 : 3 + tier;
    for (let h = 0; h < n; h++) { const a = h / n * Math.PI * 2 + .3, x = Math.cos(a) * .58, z = Math.sin(a) * .58; const m = buildModel(hut, r.home * 5 + h, {}); m.scale.setScalar(.48); m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m); }
    if (r.stage >= 7) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .8, 6), MAT.woodDark); pole.position.set(-.3, .4, .25); g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(.24, .15).translate(.12, 0, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(r.hex), side: THREE.DoubleSide, roughness: .8 })); flag.position.set(-.3, .72, .25); g.add(flag); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.world.clearFlora(r.home, false, .9);
    this.E.scene.add(g); this.models.set(key, g);
    if (anim) { g.scale.setScalar(.01); this.E.tween(1, q => g.scale.setScalar(.01 + .99 * (1 - Math.pow(1 - q, 3)))); }
  }
  checkDiscover() {
    const rev = new Set(this.S.rev);
    for (const r of this.S.rivals || []) {
      if (!r.alive || r.found || !r.own.some(i => rev.has(i))) continue;
      r.found = true; this.placeRival(r, true); this.S.k = Math.round((this.S.k + 2) * 10) / 10;
      this.E.sfx('era'); this.toast(`You discovered the ${r.name}! They have ${r.pop} people and live in the age of ${STAGES[Math.min(r.stage, STAGES.length - 1)].name}. +2 knowledge`);
    }
  }
  scoreOf(o) { return Math.round(o.stage * 100 + o.known * 12 + o.land * 3 + o.pop * 2 + o.army * 4 + (o.towns || 0) * 15); }
  meStats() { const S = this.S, known = D.cards.filter(c => levelOf(c.id) === 'mature').length; return { name: 'Your clan', me: true, stage: S.stage, known, land: S.own.length, pop: S.pop, army: S.army, towns: S.towns.length }; }
  rivalStats(r) { return { name: r.name + (r.dir ? ` · from the ${r.dir}` : ''), hex: r.hex, stage: r.stage, known: Math.floor(r.know), land: r.own.length, pop: r.pop, army: Math.floor(r.army), found: r.found, alive: r.alive }; }
  /* every day rivals learn and grow: faster the more they know */
  rivalsTurn() {
    const S = this.S, taken = new Set([...S.own, ...(S.rivals || []).flatMap(r => r.own)]);
    let threat = null;
    for (const r of S.rivals || []) {
      if (!r.alive) continue;
      r.know += r.acc * (2 + r.stage * .25) * (.8 + Math.random() * .4);
      if (r.stage < STAGES.length - 2 && r.know >= (r.stage + 1) * 9) { r.stage++; if (r.found) { this.toast(`The ${r.name} advanced to the age of ${STAGES[r.stage].name}.`); this.placeRival(r, true); } }
      r.pop = Math.min(r.pop + (Math.random() < .5 + r.acc * .3 ? 1 : 0), 3 + r.own.length * 2);
      if (Math.random() < .3 + r.stage * .03 + r.know * .004) {
        const cand = r.own.flatMap(i => this.T[i].nb).filter(j => BIOMES[this.T[j].b].land && !taken.has(j));
        if (cand.length) { const j = cand[(Math.random() * cand.length) | 0]; r.own.push(j); taken.add(j); this.world.setOwn(j, r.col); }
      }
      r.army = Math.min(r.army + (r.stage >= 3 ? .5 : .25), 3 + r.stage * 2);
      if (r.peace > 0) r.peace--;
      const border = r.own.some(i => this.T[i].nb.some(j => S.own.includes(j)));
      if (r.found && border && r.peace <= 0 && !threat && Math.random() < .14 && r.army > S.army * .8 + 1) threat = r;
    }
    this.checkDiscover();
    return threat;
  }
  /* battle: every correct answer wins a clash */
  async battle(i, r) {
    const S = this.S, n = 3 + Math.min(2, Math.floor(r.stage / 4));
    const res = await this.learn(buildQueue(this.unlocked(), n, { newMax: 1 }), { kicker: `Battle · ${r.name}`, title: 'Every correct answer wins a clash', relearn: false, summary: false });
    if (res.aborted) return;
    const atk = res.firstOk * 2 + S.army * .6 + this.kMult().all, def = r.army * .6 + r.stage * .5 + n * r.acc * 1.2 + (i === r.home ? 2 : 0), win = atk >= def;
    if (win) {
      r.own = r.own.filter(x => x !== i); S.own.push(i); this.world.setOwn(i, 1); r.army = Math.max(0, r.army - 1); S.army = Math.max(0, S.army - (res.firstOk >= n - 1 ? 0 : 1));
      if (i === r.home || !r.own.length) { r.alive = false; r.own.forEach(x => { S.own.push(x); this.world.setOwn(x, 1); }); r.own = []; const m = this.models.get('rv' + r.id); if (m) { this.E.scene.remove(m); this.models.delete('rv' + r.id); }
        S.towns.push({ i, name: r.name.replace('People of the ', '') + ' Town', day: S.day }); S.bld[i] = 'naselje'; this.placeModel(i, 'naselje', false); }
      const t = this.T[i]; this.E.burst(new THREE.Vector3(t.x, t.h + .2, t.z), 'gold'); this.E.sfx('era');
    } else { S.army = Math.max(0, S.army - 2); r.peace = 0; this.E.sfx('no'); }
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Battle · ${esc(r.name)}</span><h2>${win ? (r.alive ? 'Victory.' : 'The people are yours.') : 'Defeat.'}</h2>
      <dl class="facts"><div><dt>Your strength</dt><dd>${fmt(atk)} (correct answers ${res.firstOk}/${n} ×2, army ${S.army}, knowledge)</dd></div><div><dt>Defence</dt><dd>${fmt(def)}</dd></div></dl>
      <p>${win ? (r.alive ? 'The tile is yours now.' : `The ${esc(r.name)} joined your clan. Their territory and settlement are yours.`) : 'You lost two warriors. More knowledge means a stronger army: practise and try again.'}</p>
      <button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
  }
  /* defence when a rival attacks */
  async defend(r) {
    const S = this.S;
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Attack</span><h2>The ${esc(r.name)} attack!</h2><p>Their army is at your border. Defend with knowledge: every correct answer repels one assault.</p><button class="gbtn gbtn--gold">Defend</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
    const res = await this.learn(buildQueue(this.unlocked(), 3, { newMax: 0 }), { kicker: `Defence · ${r.name}`, title: 'Repel the attack with knowledge', relearn: false, summary: false });
    const atk = r.army * .6 + r.stage * .4 + 3 * r.acc * 1.2, def = (res.firstOk || 0) * 2 + S.army * .6 + 1;
    if (def >= atk) { r.army = Math.max(0, r.army - 1.5); r.peace = 6; this.toast(`The attack is repelled. The ${r.name} will stay quiet for 6 days.`); this.E.sfx('era'); }
    else { const lose = S.own.filter(i => i !== S.home && !S.bld[i] && this.T[i].nb.some(j => r.own.includes(j)));
      if (lose.length) { const i = lose[0]; S.own = S.own.filter(x => x !== i); r.own.push(i); this.world.setOwn(i, r.col); }
      r.peace = 4; this.toast(`The ${r.name} took ${lose.length ? 'a border tile' : 'part of your supplies'}. Practise and strengthen your army.`); if (!lose.length) S.z = Math.max(0, S.z - 5); this.E.sfx('no'); }
    this.updateTargets(); this.save(); this.renderHUD();
  }
  /* knowledge contest: 5 questions against the rival's knowledge */
  async duel(r) {
    const S = this.S; if (r.duel === S.day) { this.toast('You already competed with this people today.'); return; }
    r.duel = S.day;
    const res = await this.learn(buildQueue(this.unlocked(), 5, { newMax: 1 }), { kicker: `Knowledge contest · ${r.name}`, title: '5 questions: who knows more?', relearn: false, summary: false });
    if (res.aborted) return;
    const them = Math.max(0, Math.min(5, Math.round(5 * r.acc + (Math.random() * 2 - 1))));
    const win = res.firstOk > them;
    if (win) { S.k = Math.round((S.k + 3) * 10) / 10; r.peace = Math.max(r.peace, 5); }
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Knowledge contest</span><h2>${win ? 'You won.' : res.firstOk === them ? 'A draw.' : 'They were better this time.'}</h2>
      <dl class="facts"><div><dt>Your clan</dt><dd>${res.firstOk} of 5</dd></div><div><dt>${esc(r.name)}</dt><dd>${them} of 5</dd></div></dl>
      <p>${win ? '+3 knowledge. The people respect you and will not attack for 5 days.' : 'Your mistakes are waiting in Practice. You can compete again tomorrow.'}</p><button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
  }
  /* scouts: an expedition into distant fog, a correct answer widens the view */
  async scout(i, cost) {
    const S = this.S, t = this.T[i], h = this.homeTile();
    this.pay(cost);
    const res = await this.learn(this.oneQ(), { kicker: 'Scouts', title: 'Before they leave', maxRedo: 1, summary: false });
    const rad = res.firstOk ? 3 : 2;
    const men = [0, 1].map(k => { const p = buildPerson({ h: 1, lean: 0, leg: .5, arm: .38, tunic: S.stage >= 6, fur: S.stage <= 2, prop: S.stage >= 4 ? 'spear' : null }, rng(k + S.day)); p.position.set(h.x + k * .1, h.h, h.z); this.E.scene.add(p); return p; });
    const dur = Math.min(4.5, 1.4 + Math.hypot(t.x - h.x, t.z - h.z) * .12);
    await new Promise(done => this.E.tween(dur, q => { men.forEach((p, k) => { const x = h.x + (t.x - h.x) * q + k * .12, z = h.z + (t.z - h.z) * q; p.position.set(x, this.heightAt(x, z), z); p.rotation.y = Math.atan2(t.x - h.x, t.z - h.z); animatePerson(p, q * 30 + k, true); }); if (q >= 1) done(); }));
    men.forEach(p => this.E.scene.remove(p));
    for (const u of this.T) if (hexDist(u, t) <= rad && !S.rev.includes(u.i)) { S.rev.push(u.i); this.world.reveal(u.i); this.placeFind(u.i); }
    this.E.sfx('reveal'); this.checkDiscover(); this.toast(res.firstOk ? 'The scouts returned and saw far and wide.' : 'The scouts returned. A correct answer would have sent them further.');
  }
  /* leaderboard: your clan and the rival peoples */
  async board() {
    const me = this.meStats(), rows = [me, ...(this.S.rivals || []).map(r => this.rivalStats(r))].map(o => ({ ...o, score: o.found === false ? null : this.scoreOf(o) }));
    rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Contest of peoples</span><h2>Leaderboard</h2></div><button class="ibtn" data-l="x" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">Points: age ×100, mastered concepts ×12, territory ×3, people ×2, army ×4, settlements ×15. Knowledge decides everything: battles, growth and ages.</p>
        <div class="lb">${rows.map((o, k) => `<div class="lb__r${o.me ? ' is-me' : ''}${o.alive === false ? ' is-dead' : ''}"><em>${o.score == null ? '?' : k + 1}</em><i style="background:${o.me ? '#f6dc96' : o.hex}"></i><b>${o.found === false ? 'Undiscovered people' : esc(o.name)}${o.alive === false ? ' · joined' : ''}</b>
          <span title="Age">${o.found === false ? '?' : esc(STAGES[Math.min(o.stage, STAGES.length - 1)].name)}</span><span title="Mastered concepts">${ic('book')}${o.found === false ? '?' : o.known}</span><span title="Territory">${ic('flag')}${o.found === false ? '?' : o.land}</span><span title="Army">${ic('sword')}${o.found === false ? '?' : o.army}</span><strong>${o.score == null ? '?' : o.score}</strong></div>`).join('')}</div></div>`;
      box.querySelector('[data-l="x"]').onclick = () => close(0);
    }, 'menu');
  }
  oneQ() { return buildQueue(this.unlocked(), 1, { fresh: this.stageCards(), newMax: 1 }); }
  async event() {
    const S = this.S, ok = EVENTS.filter(x => (x.st || 0) <= S.stage), e = ok[(Math.random() * ok.length) | 0];
    const rew = o => Object.entries(o).map(([k, v]) => `<span class="cost cost--${k}">${ic(k)}+${fmt(v)}</span>`).join('');
    const pick = await this.modal((box, close) => {
      box.innerHTML = `<div class="era ev"><span class="kick">Event · day ${S.day}</span><h2>${esc(e.t)}</h2><p>${esc(e.x(this.stage.name))}</p>
        <div class="ev__ch">${[e.a, e.b].map((c, k) => `<button class="mode" data-e="${k}"><span class="mode__i">${ic(c[1].k ? 'k' : 'z')}</span><span class="mode__t"><b>${esc(c[0])}</b><small>correct answer: full reward, mistake: half</small></span><span class="ev__r">${rew(c[1])}</span></button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-e]').forEach(b => b.onclick = () => close(+b.dataset.e));
    }, 'era');
    const ch = pick ? e.b : e.a;
    const r = await this.learn(this.oneQ(), { kicker: e.t, title: ch[0], summary: false });
    const k = r.firstOk ? 1 : .5, g = {}; for (const [kk, v] of Object.entries(ch[1])) g[kk] = Math.round(v * k * 10) / 10;
    this.gain(g, null, r.firstOk ? e.t.toLowerCase() : 'half reward');
    this.save();
  }
  /* cards of the unlocked ages */
  unlocked() { const ids = []; for (let s = 0; s <= Math.min(this.S.stage, STAGES.length - 1); s++) ids.push(...STAGES[s].cards); return ids.filter(hasQ); }
  stageCards() { return this.stage.cards.filter(hasQ); }
  stageMastery() { return mastery(this.stage.cards); }
  councilCost() { return 3 + this.S.stage * 2; }
  councilNeed() { return .6; }

  /* ---------- sync with the 3D world ---------- */
  applyState(instant) {
    const W = this.world;
    for (const i of this.S.rev) W.reveal(i, instant);
    for (const i of this.S.own) W.setOwn(i, 1);
    for (const [i, b] of Object.entries(this.S.bld)) this.placeModel(+i, b, instant);
    for (const i of this.S.rev) this.placeFind(i);
    if (this.mp) this.applyOthers();
    this.applyRivals();
    this.buildCity(instant);
    this.syncPeople();
    this.updateTargets();
  }
  /* buildings follow the clan's age: shelters become huts and then clay houses, the workshop a foundry, the storytellers' circle a house of tablets */
  visualType(type) {
    const s = this.S.stage;
    if (type === 'naselje') return 'naselje:' + (s >= 9 ? 3 : s >= 7 ? 2 : s >= 5 ? 1 : 0);
    const chain = { zavetje: [[7, 'hisa'], [4, 'koca'], [0, 'gnezdo']], koca: [[7, 'hisa']], delavnica: [[8, 'kovacnica']], ognjisce: [[6, 'krog']], krog: [[9, 'arhiv']] }[type];
    if (chain) for (const [st, v] of chain) if (s >= st) return v;
    return type;
  }
  canFound(i) {
    const S = this.S, t = this.T[i];
    if (S.stage < 2 || i === S.home) return false;
    return [S.home, ...S.towns.map(x => x.i)].every(j => hexDist(this.T[j], t) >= 3);
  }
  townName(t) {
    const base = { obala: 'Coastal', ravnica: 'Lowland', travnik: 'Meadow', gozd: 'Forest', hrib: 'Hill', gora: 'Mountain', puscava: 'Steppe' }[t.b] || 'New';
    const n = this.S.towns.filter(x => x.name.startsWith(base)).length; return `${base} Settlement${n ? ' ' + (n + 1) : ''}`;
  }
  rebuildAt(i) {
    const m = this.models.get(i); if (m) { this.E.scene.remove(m); this.models.delete(i); }
    (this.emitters.get(i) || []).forEach(e => this.world.particles.remove(e)); this.emitters.delete(i);
    this.placeModel(i, this.S.bld[i], false);
  }
  /* settlement: a central building, houses around it and a palisade from the Neolithic; the style follows the age */
  townModel(i) {
    const k = this.S.stage, t = this.T[i], W = this.world, g = new THREE.Group();
    const yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    const hut = k >= 7 ? 'hisa' : k >= 4 ? 'koca' : 'gnezdo';
    const core = buildModel(k >= 9 ? 'arhiv' : k >= 6 ? 'krog' : k >= 3 ? 'ognjisce' : 'delavnica', i * 17 + 3, {}); core.scale.setScalar(.8); g.add(core);
    const n = 2 + Math.min(3, Math.floor(k / 3)) + (this.lvl(i) - 1) * 2;
    for (let h = 0; h < n; h++) { const a = h / n * Math.PI * 2 + .7, d = .5 + (h % 2) * .1, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const m = buildModel(hut, i * 7 + h, {}); m.scale.setScalar(.5); m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m); }
    if (k >= 7) { const segs = 36, R = .74, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .018, .2, 5), MAT.wood, segs), o = new THREE.Object3D(); let c = 0;
      for (let q = 3; q < segs; q++) { const a = q / segs * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; o.position.set(x, yAt(x, z) + .08, z); o.rotation.set(0, 0, Math.sin(q * 5.1) * .08); o.updateMatrix(); im.setMatrixAt(c++, o.matrix); }
      im.count = c; im.castShadow = true; g.add(im); }
    g.userData.emit = core.userData.emit; g.userData.flicker = core.userData.flicker; g.userData.tick = core.userData.tick;
    return g;
  }
  renderTownBanners() {
    const box = $('.towns', this.ui); if (!box) return;
    box.innerHTML = this.S.towns.map((x, k) => `<button class="cityb cityb--town" data-a="town" data-k="${k}"><i class="cityb__pop">${this.lvl(x.i)}</i><span><b>${esc(x.name)}</b><em>${ic('z')}+${fmt(2 * this.mult(x.i))} · ${ic('ljudje')}+${Math.round(3 * this.mult(x.i))}</em></span></button>`).join('');
  }
  /* from the first civilisation on, buildings use the material of the chosen civilisation */
  visKey(type) { return this.visualType(type) + (this.S.stage >= 10 && this.S.civ ? '@' + this.S.civ : ''); }
  civSkin(g) {
    const c = this.S.stage >= 10 && this.S.civ; if (!c) return g;
    const P = { egi: { wall: MAT.sandstone, roof: MAT.stoneLight }, mez: { wall: MAT.mud, roof: MAT.clay }, ind: { wall: MAT.brick, roof: MAT.mud }, kit: { wall: MAT.wood, roof: MAT.woodDark } }[c];
    if (!P) return g;
    const walls = new Set([MAT.clay, MAT.plaster, MAT.mud, MAT.soil]), roofs = new Set([MAT.thatch, MAT.thatchDark, MAT.leaves, MAT.hide, MAT.hideDark]);
    g.traverse(o => { if (!o.isMesh) return; if (walls.has(o.material)) o.material = P.wall; else if (roofs.has(o.material)) o.material = P.roof; });
    return g;
  }
  refreshBuildings() {
    const changed = {};
    for (const [k, type] of Object.entries(this.S.bld)) {
      const i = +k, m = this.models.get(i); if (!m || type === 'tabor') continue;
      const v = this.visKey(type); if (m.userData.vis === v) continue;
      this.E.scene.remove(m); this.models.delete(i);
      (this.emitters.get(i) || []).forEach(e => this.world.particles.remove(e)); this.emitters.delete(i);
      this.placeModel(i, type, false);
      changed[type] = changed[type] || { to: this.visualType(type), n: 0 }; changed[type].n++;
    }
    return changed;
  }
  placeModel(i, type, instant, civOver) {
    if (this.models.has(i)) return;
    if (type === 'tabor' && i === this.S.home && !civOver) return;
    const t = this.T[i];
    let ctx = {};
    if (type === 'kanal') { const rv = t.nb.map(j => this.T[j]).find(n => n.b === 'reka'); if (rv) ctx.dir = Math.atan2(rv.x - t.x, rv.z - t.z); }
    if (type === 'spomenik') ctx.civ = civOver || this.S.civ || 'egi';
    const vis = civOver ? type : this.visualType(type);
    const g = this.civSkin(type === 'naselje' ? this.townModel(i) : buildModel(vis, i * 31 + 7, ctx)); g.userData.vis = civOver ? type : this.visKey(type);
    if (type !== 'naselje' && this.lvl(i) > 1) { g.scale.multiplyScalar(1 + (this.lvl(i) - 1) * .14);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.006, .008, .42, 5), MAT.woodDark); pole.position.set(.32, .21, .26); g.add(pole);
      for (let l = 1; l < this.lvl(i); l++) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.03, 0), MAT.gold); gem.position.set(.32, .44 + l * .06 - .06, .26); g.add(gem); } }
    g.position.set(t.x, t.h, t.z);
    g.rotation.y = type === 'kanal' ? 0 : (i * 1.7) % (Math.PI * 2);
    g.traverse(o => { if (o.isMesh && o.material && o.material.map == null) { o.castShadow = o.castShadow; } });
    this.E.scene.add(g); this.models.set(i, g);
    this.world.clearFlora(i, type === 'tabor' || type === 'svetisce');
    const ems = [];
    (g.userData.emit || []).forEach(e => { const p = e.p.clone().applyEuler(g.rotation).add(g.position); ems.push(this.world.particles.add(p, e.kind, e.rate)); });
    this.emitters.set(i, ems);
    if (!instant) { const S0 = g.scale.x; g.scale.setScalar(.01); this.E.tween(.9, k => g.scale.setScalar(S0 * (.01 + .99 * (1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * .12)))); this.E.burst(new THREE.Vector3(t.x, t.h + .2, t.z)); }
    if (type === 'stolp') this.E.addBeacon(g);
  }
  placeFind(i) {
    if (this.S.finds[i] == null || this.S.dug.includes(i) || this.models.has('f' + i)) return;
    const t = this.T[i]; const g = new THREE.Group(); g.position.set(t.x + .25, t.h, t.z - .15);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb440, emissiveIntensity: 2.4, roughness: .3, metalness: .6 });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), mat); gem.position.y = .3; gem.castShadow = true; g.add(gem);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .35, 1), new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 1 }));
    mound.receiveShadow = true; g.add(mound);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .78; const s = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 4), new THREE.MeshStandardMaterial({ color: 0x7a5a38 })); s.position.set(Math.cos(a) * .2, .07, Math.sin(a) * .2); s.castShadow = true; g.add(s); }
    g.userData.gem = gem; this.E.scene.add(g); this.models.set('f' + i, g);
    this.E.spinners.push(gem);
  }
  syncPeople() {
    const sp = D.species.find(s => s.id === this.stage.sp) || D.species[D.species.length - 1];
    const gg = sp.g || { h: 80, lean: 6, leg: .47, arm: .42 };
    const look = { h: clamp(gg.h / 78, .6, 1.15), lean: gg.lean || 0, leg: gg.leg || .47, arm: gg.arm || .42,
      fur: this.S.stage <= 2, brow: this.S.stage >= 3 && this.S.stage <= 5, tunic: this.S.stage >= 6,
      prop: gg.prop || (this.S.stage >= 7 ? 'basket' : this.S.stage >= 4 ? 'spear' : null) };
    if (this.S.stage === 0) { look.lean = 60; look.h = .75; }
    const key = JSON.stringify(look);
    if (this.lookKey !== key) { this.people.forEach(p => this.E.scene.remove(p.g)); this.people = []; this.lookKey = key; }
    const want = Math.min(16, this.S.pop);
    const r = rng(this.people.length + this.S.day * 13);
    while (this.people.length < want) {
      const g = buildPerson({ ...look, prop: r() > .5 ? look.prop : null }, r);
      const home = this.homeTile();
      const a = r() * 6.28, d = .55 + r() * .3; g.position.set(home.x + Math.cos(a) * d, home.h, home.z + Math.sin(a) * d);
      this.E.scene.add(g); this.people.push({ g, tgt: null, wait: r() * 3, speed: .28 + r() * .12 });
    }
    while (this.people.length > want) this.E.scene.remove(this.people.pop().g);
  }
  /* ---------- the clan's city: grows with every age (core building, houses, walls, banner) ---------- */
  cityInfo() { let c = CITY[0]; for (const x of CITY) if (this.S.stage >= x.st) c = x; return c; }
  buildCity(instant) {
    try { this._buildCity(instant); } catch (e) { console.warn('city', e); }
  }
  _buildCity(instant) {
    const k = this.S.stage, key = k + ':' + (this.S.civ || '') + ':' + this.E.tierKey;
    if (this.cityKey === key) return; const first = this.cityKey == null; this.cityKey = key;
    const t = this.T[this.S.home], info = this.cityInfo(), W = this.world;
    if (this.city) { this.E.scene.remove(this.city); (this.cityEm || []).forEach(e => W.particles.remove(e)); }
    const g = new THREE.Group(); g.position.set(t.x, t.h, t.z); g.userData.type = 'city';
    const yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    const core = buildModel(info.core, this.S.home * 31 + 7, { civ: this.S.civ || 'egi' });
    core.scale.setScalar(info.core === 'spomenik' ? .8 : info.core === 'gnezdo' ? 1.15 : .95); g.add(core);
    const ems = [];
    (core.userData.emit || []).forEach(e => { const p = e.p.clone().multiplyScalar(core.scale.x / 1.3).add(g.position); ems.push(W.particles.add(p, e.kind, e.rate)); });
    /* houses around the core: more with every age */
    const n = !info.hut ? 0 : info.n != null ? info.n + (k >= 1 ? 1 : 0) : Math.min(this.E.tier.city || 6, 1 + Math.round(k * .75));
    for (let h = 0; h < n; h++) {
      const a = h / n * Math.PI * 2 + .45, d = .64 + (h % 2) * .05, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const m = this.civSkin(buildModel(info.hut, this.S.home * 13 + h * 7, {})); m.scale.setScalar(.56 + (h % 3) * .04);
      m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m);
    }
    /* walls: a palisade from the Neolithic, stone walls with towers from the Metal Age */
    if (info.wall) {
      const R = .86, stone = info.wall >= 2, segs = stone ? 46 : 60, gate = 3;
      const geo = stone ? new THREE.BoxGeometry(.15, .16, .055) : new THREE.CylinderGeometry(.016, .02, .24, 5);
      const im = new THREE.InstancedMesh(geo, stone ? MAT.stone : MAT.wood, segs); const o = new THREE.Object3D(); let c = 0;
      for (let q = 0; q < segs; q++) { if (q < gate) continue; const a = q / segs * Math.PI * 2 + 1.2, x = Math.cos(a) * R, z = Math.sin(a) * R;
        o.position.set(x, yAt(x, z) + (stone ? .07 : .1), z); o.rotation.set(0, -a - Math.PI / 2, stone ? 0 : (Math.sin(q * 7.3) * .08)); o.scale.set(1, stone ? 1 : .85 + Math.abs(Math.sin(q * 3.1)) * .3, 1); o.updateMatrix(); im.setMatrixAt(c++, o.matrix); }
      im.count = c; im.castShadow = true; im.receiveShadow = true; g.add(im);
      if (stone) for (let q = 0; q < 4; q++) { const a = q / 4 * Math.PI * 2 + 1.2 + .4, x = Math.cos(a) * R, z = Math.sin(a) * R;
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(.065, .075, .34, 10), MAT.stone); tw.position.set(x, yAt(x, z) + .17, z); tw.castShadow = true; g.add(tw);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(.085, .14, 10), MAT.thatchDark); rf.position.set(x, yAt(x, z) + .41, z); rf.castShadow = true; g.add(rf); }
    }
    /* the clan's banner from the Neolithic */
    if (k >= 7) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .9, 6), MAT.woodDark); pole.position.set(.32, .45, -.3); pole.castShadow = true; g.add(pole);
      const fg = new THREE.PlaneGeometry(.26, .16, 8, 2); fg.translate(.13, 0, 0);
      const flag = new THREE.Mesh(fg, this.mp ? new THREE.MeshStandardMaterial({ color: new THREE.Color(this.mp.colorHex(this.mp.me)), side: THREE.DoubleSide, roughness: .8 }) : MAT.cloth);
      flag.position.set(.32, .82, -.3); flag.castShadow = true; g.add(flag);
      const base = fg.attributes.position.array.slice();
      g.userData.flagTick = time => { const p = fg.attributes.position; for (let v = 0; v < p.count; v++) { const x = base[v * 3]; p.setZ(v, Math.sin(time * 5 - x * 22) * .03 * x / .26); } p.needsUpdate = true; };
    }
    g.userData.flicker = core.userData.flicker;
    g.userData.tick = time => { if (core.userData.tick) core.userData.tick(time); if (g.userData.flagTick) g.userData.flagTick(time); };
    /* trodden ground under the settlement: a soft blend into the landscape, paved later */
    W.setCity(t.x, t.z, 1.02, k >= 9 ? 3 : k >= 7 ? 2 : k >= 4 ? 1 : 0);
    if (k >= 7) W.clearFlora(this.S.home, true, 1.9);
    W.clearFlora(this.S.home, false, 1.12);
    this.E.scene.add(g); this.city = g; this.cityEm = ems; this.models.set('city', g);
    if (!instant && !first) { g.scale.setScalar(.01); this.E.tween(1.2, q => g.scale.setScalar(.01 + .99 * (1 - Math.pow(1 - q, 3)))); this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold'); }
  }
  /* city banner above the capital, as in strategy games */
  updateBanner() {
    const el = this.banner; if (!el || !this.city) return;
    const t = this.T[this.S.home], v = this._bv || (this._bv = new THREE.Vector3());
    this.S.towns.forEach((x, k) => { const el2 = this._tb && this._tb[k]; if (!el2) return; const tt = this.T[x.i]; v.set(tt.x, tt.h + 1, tt.z).project(this.E.camera); el2.style.opacity = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? '1' : '0'; el2.style.transform = `translate(${(v.x * .5 + .5) * this.E.w}px, ${(-v.y * .5 + .5) * this.E.h}px) translate(-50%, -100%)`; });
    v.set(t.x, t.h + 1.25, t.z).project(this.E.camera);
    const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    el.style.opacity = vis ? '1' : '0';
    el.style.transform = `translate(${(v.x * .5 + .5) * this.E.w}px, ${(-v.y * .5 + .5) * this.E.h}px) translate(-50%, -100%)`;
  }
  renderBanner() {
    if (!this.banner) return;
    const info = this.cityInfo(), km = this.kMult();
    this.banner.innerHTML = `<i class="cityb__pop">${this.S.pop}</i><span><b>${esc(info.name)}</b><em>${ICON_K}×${fmt(km.all)} · ${ic('z')}+${fmt(Math.floor(this.production() * (this.S.harvest || 1)))}</em></span>${this.S.gold > 0 ? '<i class="cityb__gold">Golden age</i>' : ''}`;
  }
  /* island minimap, bottom left */
  drawMini() {
    const cv = this.mini; if (!cv) return;
    const ctx = cv.getContext('2d'), N = cv.width, T = this.T;
    if (!this._mb) { let a = 1e9, b = -1e9; T.forEach(t => { a = Math.min(a, t.x, t.z); b = Math.max(b, t.x, t.z); }); this._mb = { a: a - 1, s: (b - a + 2) }; }
    const { a, s } = this._mb, P = v => (v - a) / s * N, r = N / s * 1.02;
    ctx.clearRect(0, 0, N, N);
    const rev = new Set(this.S.rev), own = new Set(this.S.own);
    for (const t of T) {
      const x = P(t.x), y = P(t.z);
      ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath();
      if (!rev.has(t.i)) { ctx.fillStyle = 'rgba(200,205,210,.18)'; ctx.fill(); continue; }
      ctx.fillStyle = '#' + BIOMES[t.b].col.toString(16).padStart(6, '0'); ctx.fill();
      const o = this.mp && this.mp.owner(t.i);
      if (own.has(t.i) || o) { ctx.fillStyle = own.has(t.i) ? 'rgba(246,220,150,.38)' : this.mp.colorHex(o) + '66'; ctx.fill(); }
    }
    const h = T[this.S.home]; ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(P(h.x), P(h.z), r * 1.1, 0, 7); ctx.fill(); ctx.strokeStyle = '#8f6a1c'; ctx.lineWidth = 2; ctx.stroke();
    const c = this.E.controls.target; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(P(c.x) - r * 3.2, P(c.z) - r * 2.2, r * 6.4, r * 4.4);
  }
  homeTile() { const i = Object.keys(this.S.bld).find(k => this.S.bld[k] === 'tabor'); return this.T[i != null ? +i : (this.S.home ?? this.map.start)]; }
  updatePeople(dt, t) {
    this.updateBanner(); this._mt = (this._mt || 0) + dt; if (this._mt > .4) { this._mt = 0; this.drawMini(); }
    const owned = this.S.own;
    for (const p of this.people) {
      if (!p.tgt) {
        p.wait -= dt;
        if (p.wait <= 0) { const i = owned[(Math.random() * owned.length) | 0]; const tt = this.T[i]; const a = Math.random() * 6.28, d = .35 + Math.random() * .4; p.tgt = new THREE.Vector3(tt.x + Math.cos(a) * d, tt.h, tt.z + Math.sin(a) * d); }
        animatePerson(p.g, t, false);
      } else {
        const pos = p.g.position, dx = p.tgt.x - pos.x, dz = p.tgt.z - pos.z, d = Math.hypot(dx, dz);
        if (d < .05) { p.tgt = null; p.wait = 1.5 + Math.random() * 5; continue; }
        const step = Math.min(d, p.speed * dt);
        pos.x += dx / d * step; pos.z += dz / d * step;
        pos.y += (this.heightAt(pos.x, pos.z) - pos.y) * Math.min(1, dt * 10);
        p.g.rotation.y = Math.atan2(dx, dz);
        animatePerson(p.g, t + p.speed * 10, true);
      }
    }
  }
  heightAt(x, z) { return Math.max(0, this.world.heightAt(x, z)); }

  /* ---------- optional multiplayer hooks (no backend included in this repository) ---------- */
  otherOwns(i) { return !!(this.mp && this.mp.owner(i) && this.mp.owner(i) !== this.mp.me); }
  applyOthers() {
    const mp = this.mp, R = mp.room;
    for (const [i, uid] of Object.entries(R.claims)) { if (uid !== mp.me) this.world.setOwn(+i, mp.colorVal(uid)); }
    for (const [i, d] of Object.entries(R.blds)) if (d.uid !== mp.me) this.placeModel(+i, d.b, true, d.civ);
    this.updateTargets();
  }
  bindMP() {
    const mp = this.mp; if (!mp) return;
    mp.on('claims', m => { m.list.forEach(i => this.world.setOwn(i, mp.colorVal(m.uid))); this.updateTargets(); if (this.sel != null) this.renderPanel(); });
    mp.on('build', m => { this.placeModel(m.i, m.b, !this.S.rev.includes(m.i), m.civ); const p = mp.room.players[m.uid]; if (p && this.S.rev.includes(m.i)) this.toast(`${p.name} built: ${BUILD[m.b].name}.`); });
    mp.on('players', () => this.renderBoard());
    mp.on('winner', w => { if (w.uid === mp.me) this.victory(); else this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Shared island · ${esc(mp.code)}</span><h2>${esc(w.name)} won.</h2><p>The clan of ${esc(w.name)} was the first to raise the Tower of Time. You can keep playing and reinforcing what you know.</p><button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era'); });
    mp.on('offline', () => this.toast('Connection to the shared island was lost. Reconnecting …'));
    this.renderBoard();
  }
  renderBoard() {
    const mp = this.mp, el = this.ui.querySelector('.board'); if (!mp || !el) return;
    const ps = Object.entries(mp.room.players).sort((a, b) => (b[1].score || 0) - (a[1].score || 0));
    el.innerHTML = `<div class="board__h"><span class="kick">Shared island</span><b>${esc(mp.code)}</b></div>` + ps.map(([uid, p]) => `<div class="board__p${p.online ? '' : ' is-off'}"><i style="background:${mp.colorHex(uid)}"></i><span>${esc(p.name)}${uid === mp.me ? ' (you)' : ''}</span><em>${esc((STAGES[p.stage] || STAGES[0]).name)}</em></div>`).join('');
  }


  /* ---------- tile selection and actions ---------- */
  frontier() {
    const own = new Set(this.S.own), res = new Set();
    for (const i of this.S.own) for (const j of this.T[i].nb) if (!own.has(j) && BIOMES[this.T[j].b].land && !this.otherOwns(j) && !this.rivalAt(j)) res.add(j);
    return [...res];
  }
  updateTargets() { this.world.setTargets(this.frontier()); }
  select(i) {
    this.sel = i; this.world.setSel(i);
    if (i == null) { this.panel.classList.remove('is-on'); return; }
    this.renderPanel(); this.panel.classList.add('is-on');
    this.E.focus(this.T[i]);
    this.E.sfx('tap');
  }


  actionsFor(i) {
    const t = this.T[i], S = this.S, out = [];
    const own = S.own.includes(i), rev = S.rev.includes(i), land = BIOMES[t.b].land;
    const nearOwn = S.own.some(j => hexDist(this.T[j], t) <= 1);
    const near2 = S.own.some(j => hexDist(this.T[j], t) <= 2);
    if (!own && near2 && (!rev || t.nb.some(j => !S.rev.includes(j)))) out.push({ id: 'explore', label: 'Explore', icon: 'eye', cost: { z: 1 }, desc: 'Scouts reveal the tile and its surroundings.' });
    const rv = this.rivalAt(i);
    if (rv && rev) {
      const adj = S.own.some(j => hexDist(this.T[j], t) <= 1);
      out.push({ id: 'duel', label: 'Knowledge contest', icon: 'trophy', cost: {}, r: rv, desc: '5 questions against their knowledge', eff: rv.duel === S.day ? 'Already done today' : 'Victory: +3 knowledge and 5 days of peace', why: rv.duel === S.day ? 'You already competed with this people today.' : '' });
      out.push({ id: 'attack', label: i === rv.home ? `Attack the capital (${rv.name})` : 'Attack the tile', icon: 'sword', cost: { z: 2 }, r: rv, desc: 'A battle of knowledge', eff: `Your army ${S.army} · theirs ${Math.floor(rv.army)} · every correct answer counts double`, why: !adj ? 'You can only attack a tile on your border.' : S.army < 1 ? 'First train warriors in the capital.' : '' });
      return out;
    }
    if (!rev && !S.own.some(j => hexDist(this.T[j], t) <= 1)) { const d = Math.min(...S.own.map(j => hexDist(this.T[j], t)));
      out.push({ id: 'scout', label: 'Send scouts', icon: 'scout', cost: { z: Math.min(6, 1 + Math.ceil(d / 3)) }, desc: 'An expedition into the unknown, with no distance limit', eff: `Distance ${d} · correct answer: view radius 3 instead of 2` }); }
    if (this.otherOwns(i)) { const p = this.mp.room.players[this.mp.owner(i)]; out.push({ id: 'none', label: `Territory of ${p ? p.name : 'another clan'}`, icon: 'flag', cost: {}, desc: 'You cannot claim this territory.', why: 'Another player’s territory.' }); return out; }
    if (!own && rev && land && nearOwn) { const c = 2 + Math.floor(S.own.length / 8); out.push({ id: 'settle', label: 'Claim territory', icon: 'flag', cost: { z: c }, desc: `The tile becomes part of the clan’s territory: +${fmt((BIOME_Z[t.b] || 1) * .5)} supplies per day.` }); }
    const bt = S.bld[i];
    if (own && bt && bt !== 'tabor' && this.lvl(i) < 3) { const L = this.lvl(i), base = BUILD[bt].cost || {}, f = L === 1 ? 1.5 : 2.5;
      out.push({ id: 'upgrade', label: `Upgrade to level ${L + 1}`, icon: 'spark', cost: { z: Math.ceil((base.z || 3) * f) + 2, k: Math.ceil((base.k || 2) * f) }, desc: `Building effect ×${L === 1 ? '1.5' : '2'}. Answer correctly first.`, eff: `Level ${L + 1}: effect ×${L === 1 ? '1.5' : '2'} · correct answer required` }); }
    if (own && bt && bt !== 'tabor' && bt !== 'naselje' && i !== S.home && !this.mp) { const back = Math.floor((BUILD[bt].cost.z || 0) * this.mult(i) / 2);
      out.push({ id: 'demolish', label: 'Replace building', icon: 'redo', cost: {}, back, desc: 'Tears the building down, returns half the supplies, then you choose a new one.', eff: `Returns ${back} supplies · then choose a new building` }); }
    if (own && land && !bt && this.canFound(i)) out.push({ id: 'found', label: 'Found a settlement', icon: 'flag', cost: { z: 8, k: 3 }, desc: 'New settlement: +3 housing, +2 supplies per day and the territory around it.', eff: `${this.townName(t)} · +3 housing · +2 supplies per day · surrounding territory` });
    if (own && i === S.home) out.push({ id: 'recruit', label: S.stage >= 7 ? 'Train soldiers' : S.stage >= 4 ? 'Train spear hunters' : 'Gather the strongest of the clan', icon: 'sword', cost: { z: 5, k: 1 }, desc: 'Correct answer: +2 warriors, otherwise +1', eff: `Warriors: ${S.army} · correct answer +2, mistake +1` });
    if (own && S.bld[i] === 'tabor') out.push({ id: 'talk', label: S.stage >= 3 ? 'Talk by the fire' : 'Talk with the elders', icon: 'book', cost: {}, desc: S.talk === S.day ? 'You already talked today. Come back tomorrow.' : 'The elders tell you what this age is about and ask you 4 questions.', why: S.talk === S.day ? 'You already talked today.' : '' });
    if (rev && S.finds[i] != null && !S.dug.includes(i) && (own || nearOwn)) out.push({ id: 'dig', label: 'Excavate the find', icon: 'dig', cost: {}, desc: 'Decide what kind of historical source the find is.' });
    if (own && land && !S.bld[i]) {
      for (const [k, b] of Object.entries(BUILD)) {
        if (b.hidden || b.st > S.stage) continue;
        if (b.one && Object.values(S.bld).includes(k)) continue;
        let why = '';
        if (b.flat && !['travnik', 'ravnica', 'obala', 'puscava'].includes(t.b)) why = 'Needs flat ground.';
        if (b.hill && !['hrib', 'gora'].includes(t.b)) why = 'Must be built in hills or mountains.';
        if (b.river && !t.nb.some(j => this.T[j].b === 'reka')) why = 'Must border a river.';
        if (k === 'spomenik' && !S.civ) why = 'Choose a civilisation first.';
        if (k === 'stolp' && S.stage < 12) why = 'Pass the last council of elders first.';
        const res = !why && !this.researched(k);
        out.push({ id: 'build', b: k, label: res ? `Research: ${b.name}` : b.name, icon: res ? 'book' : 'hammer', cost: res ? {} : b.cost, desc: b.desc, why, res, eff: res ? `Answer about: ${cardBy[b.req].q}` : this.effText(b) });
      }
    }
    return out;
  }
  effText(b) {
    const parts = []; if (b.cap) parts.push(`+${b.cap} housing`);
    if (b.z) parts.push(`+${b.z} supplies per day`);
    if (b.kx) parts.push(`+${b.kx}% knowledge for correct answers`);
    return parts.join(' · ');
  }
  canPay(cost) { return Object.entries(cost).every(([k, v]) => (this.S[k] || 0) >= v); }
  pay(cost) { for (const [k, v] of Object.entries(cost)) this.S[k] -= v; }
  costHTML(cost) { const e = Object.entries(cost); if (!e.length) return '<span class="cost">free</span>'; return e.map(([k, v]) => `<span class="cost cost--${k} ${this.S[k] >= v ? '' : 'is-short'}">${ic(k)}${v}</span>`).join(''); }

  async doAction(a) {
    const i = this.sel, t = this.T[i], S = this.S;
    if (this.busy || !a) return;
    if (a.why) { this.toast(a.why); return; }
    if (a.res) { await this.doResearch(a.b); this.renderHUD(); if (this.sel != null) this.renderPanel(); return; }
    if (!this.canPay(a.cost)) { this.toast(a.cost.k > S.k ? 'Not enough knowledge. Open Practice and earn it by learning.' : 'Not enough supplies. Start a new day or claim more territory.'); if (a.cost.k > S.k) this.pulse('.learnbtn'); else this.pulse('.endturn'); return; }
    this.busy = true;
    try {
      if (a.id === 'explore') {
        this.pay(a.cost);
        const r = await this.learn(this.oneQ(), { kicker: 'The scouts ask', title: 'Exploring', summary: false });
        const ring = [i, ...t.nb, ...(r.firstOk ? t.nb.flatMap(j => this.T[j].nb) : [])];
        ring.forEach(j => { if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); this.placeFind(j); } });
        this.E.sfx('reveal');
        if (r.firstOk) this.toast('Correct answer: the scouts went further.');
        this.checkDiscover();
        if (ring.some(j => S.finds[j] != null && !S.dug.includes(j))) this.toast('The scouts saw a golden glint: a find to excavate.');
      } else if (a.id === 'settle') {
        if (this.mp) { const ok = await this.mp.claim([i]); if (!ok.includes(i)) { this.toast('Another clan has just claimed this territory.'); this.applyOthers(); return; } }
        this.pay(a.cost);
        const r = await this.learn(this.oneQ(), { kicker: 'Claiming territory', title: 'The elders check', summary: false });
        if (r.firstOk) this.gain({ z: Math.ceil(a.cost.z / 2) }, t, 'half the cost back');
        S.own.push(i); this.world.setOwn(i, 1);
        t.nb.forEach(j => { if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); this.placeFind(j); } });
        this.E.burst(new THREE.Vector3(t.x, t.h + .1, t.z), 'gold'); this.E.sfx('settle');
      } else if (a.id === 'demolish') {
        const m = this.models.get(i); if (m) { this.E.scene.remove(m); this.models.delete(i); }
        (this.emitters.get(i) || []).forEach(e => this.world.particles.remove(e)); this.emitters.delete(i);
        const name = BUILD[S.bld[i]].name; delete S.bld[i]; delete S.lvl[i]; S.z += a.back;
        this.E.burst(new THREE.Vector3(t.x, t.h + .2, t.z)); this.E.sfx('tap'); this.toast(`${name} was torn down, +${a.back} supplies. Choose a new building.`);
      } else if (a.id === 'scout') { await this.scout(i, a.cost);
      } else if (a.id === 'attack') { this.pay(a.cost); this.busy = false; await this.battle(i, a.r);
      } else if (a.id === 'duel') { this.busy = false; await this.duel(a.r);
      } else if (a.id === 'recruit') {
        this.pay(a.cost); const r = await this.learn(this.oneQ(), { kicker: 'Training warriors', title: 'The warriors learn', maxRedo: 1, summary: false });
        S.army += r.firstOk ? 2 : 1; this.toast(`Army: ${S.army} ${sl(S.army, 'warrior', 'warriors')}.`); this.E.sfx('build');
      } else if (a.id === 'upgrade') {
        const b = BUILD[S.bld[i]], ids = [b.req, ...this.oneQ()].filter(x => x && hasQ(x)).slice(0, 1);
        const r = await this.learn(ids.length ? ids : this.oneQ(), { kicker: `Upgrade · ${b.name}`, title: 'The builders ask', maxRedo: 2, summary: false });
        if (r.aborted) return;
        if (!r.firstOk && !r.fixed) { this.toast('The upgrade failed because the answer was wrong. You keep your supplies, try again.'); return; }
        this.pay(a.cost); S.lvl[i] = this.lvl(i) + 1;
        this.rebuildAt(i); this.E.sfx('build'); this.toast(`${b.name} is now level ${S.lvl[i]}.`);
      } else if (a.id === 'found') {
        const r = await this.learn(this.oneQ(), { kicker: 'New settlement', title: 'The elders check', maxRedo: 2, summary: false });
        if (r.aborted) return;
        this.pay(a.cost);
        const name = this.townName(t); S.towns.push({ i, name, day: S.day }); S.bld[i] = 'naselje';
        if (this.mp) this.mp.build(i, 'naselje', null);
        this.placeModel(i, 'naselje', false);
        const ring = t.nb.filter(j => BIOMES[this.T[j].b].land && !S.own.includes(j) && !this.otherOwns(j));
        const ok = this.mp ? await this.mp.claim(ring) : ring;
        ok.forEach(j => { S.own.push(j); this.world.setOwn(j, 1); if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); } });
        this.renderTownBanners(); this.toast(`You founded ${name}. +3 housing, +2 supplies per day, ${ok.length} new ${sl(ok.length, 'tile', 'tiles')} of territory.`);
      } else if (a.id === 'talk') {
        S.talk = S.day;
        const ids = buildQueue(this.stageCards().length ? this.stageCards() : this.unlocked(), 4, { fresh: this.stageCards(), newMax: 2 });
        await this.learn(ids, { kicker: S.stage >= 3 ? 'Talk by the fire' : 'Talk with the elders', title: this.stage.name });
      } else if (a.id === 'dig') {
        await this.dig(i);
      } else if (a.id === 'build') {
        const b = BUILD[a.b];
        if (this.mp && !(await this.mp.build(i, a.b, S.civ))) { this.toast('Construction failed. The tile is no longer yours.'); return; }
        /* the builders ask about the current age; after a mistake you get another question about the same concept */
        const ids = buildQueue(this.stageCards().length ? this.stageCards() : this.unlocked(), 1, { newMax: 1 });
        this.pay(a.cost);
        S.bld[i] = a.b; this.placeModel(i, a.b, false); this.E.sfx('build');
        if (ids.length) {
          const r = await this.learn(ids, { kicker: `Building · ${b.name}`, title: 'The builders ask', maxRedo: 1, summary: false });
          if (r.firstOk) this.gain({ k: 1 }, t, 'masterful building');
        }
        if (b.win) { S.won = true; this.save(); this.renderHUD(); setTimeout(() => this.victory(), 1200); }
      }
    } finally { this.busy = false; }
    this.updateTargets(); this.save(); this.renderHUD(); if (this.sel != null) this.renderPanel();
  }
  gain(res, t, why) {
    for (const k in res) this.S[k] = Math.round(((this.S[k] || 0) + res[k]) * 10) / 10;
    const pos = t ? new THREE.Vector3(t.x, t.h + .6, t.z) : (() => { const h = this.homeTile(); return new THREE.Vector3(h.x, h.h + .9, h.z); })();
    this.E.floatText(pos, Object.entries(res).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${fmt(v)} ${RES_NAME[k]}`).join('  ') + (why ? `  · ${why}` : ''), Object.values(res).some(v => v < 0) ? 'neg' : '');
    this.renderHUD();
  }

  /* ---------- learning: every session runs through the same engine (FSRS, relearning round, streak, XP) ---------- */
  modal(fn, kind = '') {
    return new Promise(res => {
      const wrap = document.createElement('div'); wrap.className = 'modal is-' + kind;
      wrap.innerHTML = '<div class="modal__card glass"></div>'; this.ui.appendChild(wrap);
      requestAnimationFrame(() => wrap.classList.add('is-on'));
      const box = wrap.firstChild;
      let closed = false;
      const close = v => { if (closed) return; closed = true; wrap.classList.remove('is-on'); setTimeout(() => wrap.remove(), 280); res(v); };
      Promise.resolve(fn(box, close)).then(v => { if (v !== undefined) close(v); });
    });
  }
  async learn(ids, cfg = {}) {
    const mult = cfg.mult ?? this.kMult().all;
    const prof0 = { ...profile() }, rk0 = rank(prof0.xp);
    let again = false;
    const r = await this.modal(async (box, close) => {
      const res = await runSession(box, { ...cfg, ids, mult, sfx: (v, combo) => this.E.sfx(v === 1 ? (combo >= 3 ? 'era' : 'ok') : v ? 'half' : 'no') });
      if (cfg.summary === false || res.aborted) return res;
      again = await this.summary(box, res, cfg, rk0);
      return res;
    }, 'quiz');
    if (r.earned) { this.S.k = Math.round((this.S.k + r.earned) * 10) / 10; }
    if (this.S.cool.length && cfg.relearn !== false) this.S.cool = this.S.cool.filter(id => !ids.includes(id) || r.missed.includes(id));
    this.checkResearch(); this.claimQuests();
    this.save(); this.renderHUD();
    if (again && cfg.again && !r.aborted) setTimeout(() => cfg.again(), 320);
    return r;
  }
  summary(box, r, cfg, rk0) {
    return new Promise(done => {
      const P = profile(), rk = rank(P.xp), acc = r.first ? r.firstOk / r.first : 0;
      const today = P.days[dayKey()] || { n: 0 };
      const nd = nextDue(this.unlocked());
      const lvlUp = rk.lvl > rk0.lvl;
      const ring = (v, lbl) => `<div class="ring" style="--v:${clamp(v, 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${lbl}</b></div>`;
      const misses = [...new Set(r.missed)].map(id => cardBy[id]).filter(Boolean);
      box.innerHTML = `<div class="sum">
        <span class="kick">${esc(cfg.kicker || 'Learning')} · summary</span>
        <h2>${acc >= .9 ? 'Excellent.' : acc >= .7 ? 'Good work.' : acc >= .5 ? 'On the right track.' : 'Mistakes are part of learning.'}</h2>
        <div class="sum__hero">${ring(acc, pct(acc))}<div class="sum__kv">
          <div><dt>Right first time</dt><dd>${r.firstOk} of ${r.first}</dd></div>
          <div><dt>Mistakes fixed</dt><dd>${r.fixed}</dd></div>
          <div><dt>Longest streak</dt><dd>${r.best}</dd></div>
          <div><dt>You earned</dt><dd class="gold">+${fmt(r.earned)} ${ICON_K} · +${r.xp} XP</dd></div></div></div>
        ${cfg.extra ? cfg.extra(r) : ''}
        <div class="sum__rank${lvlUp ? ' is-up' : ''}"><div><span class="kick">${lvlUp ? 'New rank' : `Rank ${rk.lvl}`}</span><b>${esc(rk.name)}</b></div><div class="xpbar"><i style="width:${Math.round(rk.p * 100)}%"></i></div><small>${rk.next ? `${rk.need} XP to ${esc(rk.next)}` : 'highest rank'}</small></div>
        <div class="sum__chips"><span class="chip">${ic('flame')}${liveStreak(P)} ${sl(liveStreak(P), 'day', 'days')} in a row</span><span class="chip">${ic('check')}today ${today.n}/${DAILY_GOAL}</span>${isFinite(nd) ? `<span class="chip">${ic('redo')}next review in ${human(nd - Date.now())}</span>` : ''}</div>
        ${r.ups.length ? `<div class="sum__ups"><span class="kick">Newly mastered</span>${r.ups.map(id => `<span class="chip chip--ok">${esc(cardBy[id] ? cardBy[id].q : id)}</span>`).join('')}</div>` : ''}
        ${misses.length ? `<div class="sum__miss"><span class="kick">From your mistakes · read once more</span>${misses.map(c => `<div class="miss"><b>${esc(c.q)}</b><p>${esc(c.a)}</p></div>`).join('')}<small>Klio will bring these concepts back sooner than the rest until you master them.</small></div>` : ''}
        <div class="row">${cfg.again ? '<button class="gbtn" data-s="again">One more round</button>' : ''}<button class="gbtn gbtn--gold" data-s="ok">${esc(cfg.cta || 'Continue')}</button></div></div>`;
      box.querySelector('[data-s="ok"]').onclick = () => done(false);
      const ag = box.querySelector('[data-s="again"]'); if (ag) ag.onclick = () => done(true);
      if (lvlUp) this.E.sfx('era');
    });
  }

  /* ---------- new day: the morning round of questions sets the harvest ---------- */
  async newDay() {
    if (this.busy) return; this.busy = true;
    try {
      const S = this.S, pool = this.unlocked();
      const nDue = dueIds(pool).length;
      const n = clamp(DAY_Q + Math.floor(Math.max(0, nDue - DAY_Q) / 4), DAY_Q, 8);
      const ids = buildQueue(pool, n, { fresh: this.stageCards(), newMax: 2 });
      const prod = this.production();
      const r = await this.learn(ids, {
        kicker: `Day ${S.day} · morning round`, title: S.stage >= 3 ? 'The elders ask by the fire' : 'The elders ask', cta: 'Start the day',
        extra: r => { const h = .5 + .75 * (r.first ? r.firstOk / r.first : 0) + Math.min(.15, r.fixed * .05); return `<div class="sum__harv"><span class="kick">Today’s harvest</span><b>${pct(h)}</b><small>How well you know the material decides how many supplies the clan gathers. ${fmt(prod)} × ${pct(h)} = ${fmt(Math.floor(prod * h))} supplies</small></div>`; },
      });
      if (r.aborted) { this.save(); this.renderHUD(); this.toast('The morning round was interrupted. A new day starts once you answer every question. The knowledge you earned stays.'); return; }
      const acc = r.first ? r.firstOk / r.first : 0;
      if (S.gold > 0) S.gold--;
      const h = .5 + .75 * acc + Math.min(.15, r.fixed * .05);
      S.harvest = h;
      if (acc >= .9 && r.first >= 4) { S.gold = 3; setTimeout(() => this.toast('Golden age! 3 days of +25% supplies and knowledge, because you know almost everything.'), 900); }
      const gz = Math.floor(prod * h);
      S.z += gz;
      const cap = this.capacity(); let grew = false;
      if (S.pop < cap) { S.pop++; grew = true; }
      S.day++;
      this.E.advanceSun();
      this.gain({ z: gz }, null, grew ? '+1 person' : `harvest ${pct(h)}`);
      this.syncPeople(); this.save(); this.renderHUD(); this.E.sfx('turn');
      const threat = this.rivalsTurn();
      if (threat) { this.busy = false; await this.defend(threat); }
      else if (Math.random() < .6) { this.busy = false; await this.event(); }
      if (this.canCouncil() && !S.seen['c' + S.stage]) { S.seen['c' + S.stage] = 1; this.toast('The elders are ready. Call the council.'); this.pulse('.council'); }
    } finally { setTimeout(() => { this.busy = false; }, 400); }
  }

  /* knowledge tree: every concept from the notes is a node, its colour shows how well you know it */
  tree() {
    if (this.busy) return;
    const max = this.S.stage, all = this.unlocked(), due = dueIds(all);
    const short = t => t.length > 54 ? t.slice(0, 52).replace(/\s+\S*$/, '') + ' …' : t;
    this.modal((box, close) => {
      const cols = STAGES.slice(0, -1).map((s, k) => {
        const m = mastery(s.cards), lock = k > max;
        const nodes = s.cards.map(id => { const c = cardBy[id]; if (!c) return ''; const lv = levelOf(id), dd = !lock && dueIds([id]).length;
          const ub = Object.values(BUILD).find(b => b.req === id);
          return `<button class="tn is-${lv}${dd ? ' is-due' : ''}" data-n="${id}" ${lock ? 'disabled' : ''} style="--v:${lv === 'new' ? 0 : Math.max(.08, strength(st(id)))}"><i class="tn__r"></i><span>${esc(lock ? '?' : short(c.q))}${ub && !lock ? `<small class="tn__b">${ic('hammer')}${esc(ub.name)}</small>` : ''}</span></button>`; }).join('');
        return `<div class="tc${k === max ? ' is-now' : ''}${lock ? ' is-lock' : ''}"><button class="tc__h" data-c="${k}" ${lock ? 'disabled' : ''}><span>${k + 1}</span><b>${esc(lock ? 'Unknown age' : s.name)}</b><em>${lock ? '' : pct(m)}</em><i><b style="width:${Math.round(m * 100)}%"></b></i></button>${nodes}</div>`;
      }).join('');
      box.innerHTML = `<div class="tree"><div class="menu__h"><div><span class="kick">Knowledge tree · ${all.length} concepts unlocked</span><h2>Mastery</h2></div><button class="ibtn" data-t="x" aria-label="Close">${ic('x')}</button></div>
        <div class="tree__top"><div class="tree__leg"><span><i style="background:#8a8f96"></i>new</span><span><i style="background:#e47a66"></i>learning</span><span><i style="background:#f6dc96"></i>reinforcing</span><span><i style="background:#7fc98a"></i>mastered</span></div>
        ${due.length ? `<button class="gbtn gbtn--gold" data-t="due">Review due (${due.length})</button>` : '<span class="kick">All reviewed</span>'}</div>
        <p class="vad__note">Tap a concept to reinforce it right away. Tap an age to practise all of its material. To move to a new age, the current age must be at least ${pct(this.councilNeed())} mastered.</p>
        <div class="tree__sc"><div class="tree__row">${cols}</div></div></div>`;
      const now = box.querySelector('.tc.is-now'); if (now) setTimeout(() => now.scrollIntoView({ inline: 'center', block: 'nearest' }), 50);
      box.onclick = e => {
        const b = e.target.closest('[data-t],[data-n],[data-c]'); if (!b || b.disabled) return;
        if (b.dataset.t === 'x') { close(0); return; }
        if (b.dataset.t === 'due') { close(0); setTimeout(() => this.learn(buildQueue(due, Math.min(12, due.length), { newMax: 0 }), { kicker: 'Knowledge tree', title: 'Due reviews', again: () => this.tree() }), 300); return; }
        if (b.dataset.n) { const id = b.dataset.n, sk = STAGES.findIndex(s => s.cards.includes(id)); const sib = STAGES[sk].cards.filter(x => x !== id && hasQ(x)); const ids = [id, ...buildQueue(sib, 2, { newMax: 1 })].filter(hasQ);
          close(0); setTimeout(() => this.learn(ids, { kicker: 'Knowledge tree', title: cardBy[id].q, again: () => this.tree() }), 300); return; }
        if (b.dataset.c) { const k = +b.dataset.c, ids = STAGES[k].cards.filter(hasQ); close(0); setTimeout(() => this.learn(buildQueue(ids, Math.min(10, ids.length), { newMax: 10, fresh: ids }), { kicker: 'Knowledge tree', title: STAGES[k].name, again: () => this.tree() }), 300); }
      };
    }, 'tree');
  }
  /* ---------- daily quests: each one is worth 3 knowledge ---------- */
  quests() {
    const d = profile().days[dayKey()] || {};
    return [
      { id: 'n', icon: 'check', label: 'Answer 30 questions', v: d.n || 0, goal: 30 },
      { id: 'f', icon: 'redo', label: 'Fix 3 mistakes in the relearning round', v: d.f || 0, goal: 3 },
      { id: 'u', icon: 'spark', label: 'Bring 2 concepts up to mastered', v: d.u || 0, goal: 2 },
    ];
  }
  claimQuests() {
    const S = this.S, k = dayKey(); if (!S.q || S.q.day !== k) S.q = { day: k, got: [] };
    for (const q of this.quests()) if (q.v >= q.goal && !S.q.got.includes(q.id)) { S.q.got.push(q.id); S.k = Math.round((S.k + 3) * 10) / 10; setTimeout(() => this.toast(`Daily quest complete: ${q.label}. +3 knowledge`), 600); this.E.sfx('era'); }
  }
  questsHTML() {
    const got = this.S.q && this.S.q.day === dayKey() ? this.S.q.got : [];
    return `<div class="qs"><span class="kick">Daily quests · +3 knowledge each</span>${this.quests().map(q => `<div class="qs__i${got.includes(q.id) ? ' is-done' : ''}">${ic(q.icon)}<span><b>${esc(q.label)}</b><i><em style="width:${Math.round(Math.min(1, q.v / q.goal) * 100)}%"></em></i></span><small>${Math.min(q.v, q.goal)}/${q.goal}</small></div>`).join('')}</div>`;
  }
  /* quick challenge: 60 seconds, multiple choice and true/false only */
  sprint() {
    const pool = this.unlocked();
    const ids = buildQueue(pool, Math.min(60, pool.length), { newMax: 4 }).concat(buildQueue(pool, Math.min(60, pool.length), { newMax: 0 }));
    this.learn(ids, { kicker: 'Quick challenge', title: '60 seconds', sprint: 60, kinds: ['mc', 'tf'], relearn: false, cta: 'Back to the island', again: () => this.sprint(),
      extra: r => { const P = profile(), rec = r.firstOk > (P.sprint || 0); if (rec) { P.sprint = r.firstOk; store.set('prof', P); } return `<div class="sum__harv"><span class="kick">${rec ? 'New record' : 'Your record'}</span><b>${P.sprint || 0}</b><small>${r.firstOk} correct in 60 seconds</small></div>`; } });
  }
  /* timeline drill: only questions about when things happened and in what order */
  timeDrill() {
    const ids = this.unlocked().filter(id => /-cas$|^g-cas|^g-obd|^u-(praz|sta|sre|nov|mod|del|kov|zel)/.test(id));
    if (!ids.length) { this.toast('Timeline questions unlock as you progress.'); return; }
    this.learn(buildQueue(ids, Math.min(10, ids.length), { newMax: 3 }), { kicker: 'Practice', title: 'Timeline', again: () => this.timeDrill() });
  }
  /* museum of finds: excavated finds and where such sources are kept */
  museum() {
    const S = this.S, found = S.dug.map(i => FINDS[S.finds[i]]).filter(Boolean);
    const all = FINDS.map(f => ({ f, got: found.includes(f) }));
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Clan museum · ${found.length} of ${FINDS.length} finds</span><h2>Museum of finds</h2></div><button class="ibtn" data-u="x" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">You excavate finds on the island (look for the golden glint). Each one is a historical source: material, written, oral or audiovisual.</p>
        <div class="mus">${all.map(({ f, got }) => { const src = D.sources.find(s => s.id === f.kind); const keep = src ? (src.keep && src.keep.length ? src.keep.join(', ') : (src.add || '')) : '';
          return `<div class="mus__i${got ? '' : ' is-lock'}"><span class="mus__k">${got ? esc(SRC_KINDS[f.kind]) : '?'}</span><b>${got ? esc(f.name[0].toUpperCase() + f.name.slice(1)) : 'Not excavated yet'}</b>${got && keep ? `<small>Kept in: ${esc(keep)}</small>` : ''}</div>`; }).join('')}</div>
        <div class="row"><button class="gbtn gbtn--gold" data-u="vadi">Practise historical sources</button></div></div>`;
      box.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; close(0);
        if (b.dataset.u === 'vadi') { const ids = ['v-vrs', 'v-pis', 'v-ust', 'v-zan', 'v-avd', 'v-kus'].filter(hasQ); setTimeout(() => this.learn(buildQueue(ids, ids.length, { newMax: 6 }), { kicker: 'Museum', title: 'Historical sources', again: () => this.museum() }), 300); } };
    }, 'menu');
  }
  /* ---------- practice: reviews, mistakes, weak topics, new material ---------- */
  vadnica() {
    if (this.busy) return;
    const pool = this.unlocked(), due = dueIds(pool), weak = weakIds(pool), fresh = newIds(this.stageCards().length ? this.stageCards() : pool);
    const P = profile(), rk = rank(P.xp), today = P.days[dayKey()] || { n: 0, c: 0 };
    const wt = weakTopics(this.S.stage, 3), km = this.kMult();
    let n14 = 0, c14 = 0; for (let d = 0; d < 14; d++) { const x = new Date(); x.setDate(x.getDate() - d); const e = P.days[dayKey(x)]; if (e) { n14 += e.n; c14 += e.c; } }
    const nd = nextDue(pool);
    const start = (ids, cfg) => { if (!ids.length) { this.toast('There is nothing to practise here right now.'); return; } setTimeout(() => this.learn(ids, { ...cfg, again: () => this.vadnica() }), 300); };
    this.modal((box, close) => {
      const mode = (k, icon, title, sub, n, off) => `<button class="mode${off ? ' is-off' : ''}" data-v="${k}"><span class="mode__i">${ic(icon)}</span><span class="mode__t"><b>${title}</b><small>${sub}</small></span>${n != null ? `<em>${n}</em>` : ''}</button>`;
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Practice</span><h2>You learn, the clan grows.</h2></div><button class="ibtn" data-v="x" aria-label="Close">${ic('x')}</button></div>
        <div class="vad__me">
          <div class="ring ring--lg" style="--v:${clamp(today.n / DAILY_GOAL, 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${today.n}<small>/${DAILY_GOAL}</small></b></div>
          <div class="vad__rk"><span class="kick">Rank ${rk.lvl}</span><b>${esc(rk.name)}</b><div class="xpbar"><i style="width:${Math.round(rk.p * 100)}%"></i></div><small>${P.xp} XP${rk.next ? ` · ${rk.need} to ${esc(rk.next)}` : ''}</small></div>
          <div class="vad__st"><span>${ic('flame')}<b>${liveStreak(P)}</b> ${sl(liveStreak(P), 'day', 'days')} in a row</span><span>${ic('check')}<b>${n14 ? pct(c14 / n14) : '–'}</b> accuracy, 14 days</span><span>${ICON_K}<b>×${fmt(km.all)}</b> knowledge (buildings +${Math.round(km.b * 100)}%, streak +${Math.round(km.s * 100)}%)</span></div>
        </div>
        ${this.questsHTML()}
        <div class="modes">
          ${mode('due', 'redo', 'Review', due.length ? `${due.length} ${sl(due.length, 'concept is', 'concepts are')} due for review now` : `all reviewed${isFinite(nd) ? `, next one in ${human(nd - Date.now())}` : ''}`, due.length || null, !due.length)}
          ${mode('weak', 'target', 'Fix mistakes', weak.length ? 'concepts you got wrong, weakest first' : 'no mistakes yet', weak.length || null, !weak.length)}
          ${mode('new', 'spark', 'New material', fresh.length ? `${fresh.length} new ${sl(fresh.length, 'concept', 'concepts')} from ${esc(this.stage.name)}` : 'all material of this age has been discovered', fresh.length || null, !fresh.length)}
          ${mode('mix', 'layers', 'Mixed round', '10 questions from every unlocked age, older ones too', null, !pool.length)}
          ${mode('time', 'clock', 'Timeline', 'when things happened and in what order', null, false)}
          ${mode('sprint', 'spark', 'Quick challenge', `60 seconds, as many correct as possible · record ${P.sprint || 0}`, null, !pool.length)}
          ${mode('museum', 'museum', 'Museum of finds', `${this.S.dug.length} of ${FINDS.length} finds · historical sources`, null, false)}
        </div>
        ${wt.length ? `<div class="vad__wt"><span class="kick">Weak topics</span><div>${wt.map(w => `<button class="chip chip--warn" data-w="${w.s}">${esc(STAGES[w.s].name)}<em>${pct(w.e)} mistakes</em></button>`).join('')}</div></div>` : ''}
        <p class="vad__note">Klio schedules reviews with the FSRS 5 algorithm: every concept comes back just before you would forget it. Wrong answers return in the same round, with a different question, until you fix them.</p></div>`;
      box.onclick = e => {
        const w = e.target.closest('[data-w]');
        if (w) { const s = +w.dataset.w; close(0); start(buildQueue(STAGES[s].cards.filter(hasQ), 8, { newMax: 1, fresh: [] }), { kicker: 'Weak topic', title: STAGES[s].name }); return; }
        const b = e.target.closest('[data-v]'); if (!b || b.classList.contains('is-off')) return;
        const v = b.dataset.v; close(0);
        if (v === 'due') start(buildQueue(due, Math.min(10, due.length), { newMax: 0 }), { kicker: 'Practice', title: 'Review' });
        else if (v === 'weak') start(weak.slice(0, 8), { kicker: 'Practice', title: 'Fix mistakes' });
        else if (v === 'new') start(fresh.slice(0, 6), { kicker: 'Practice', title: 'New material' });
        else if (v === 'time') setTimeout(() => this.timeDrill(), 300);
        else if (v === 'sprint') setTimeout(() => this.sprint(), 300);
        else if (v === 'museum') setTimeout(() => this.museum(), 300);
        else if (v === 'mix') start(buildQueue(pool, 10, { fresh: this.stageCards(), newMax: 2 }), { kicker: 'Practice', title: 'Mixed round' });
      };
    }, 'menu');
  }

  async dig(i) {
    const S = this.S, f = FINDS[S.finds[i]], t = this.T[i];
    const kinds = Object.keys(SRC_KINDS);
    const r = await this.modal((box, close) => new Promise(done => {
      box.innerHTML = `<div class="qz"><div class="qz__kicker">Excavation</div><h3 class="qz__q">You found: ${esc(f.name)}. What kind of historical source is it?</h3>
        <div class="qz__opts">${kinds.map(k => `<button class="qz__opt" data-k="${k}"><span>${SRC_KINDS[k]}</span></button>`).join('')}</div><div class="qz__fb" hidden></div><div class="qz__foot"></div></div>`;
      $$('.qz__opt', box).forEach(b => b.onclick = () => {
        const ok = b.dataset.k === f.kind; $$('.qz__opt', box).forEach(x => { x.disabled = true; if (x.dataset.k === f.kind) x.classList.add('is-ok'); else if (x === b) x.classList.add('is-no'); });
        const src = D.sources.find(s => s.id === f.kind);
        const keep = src ? (src.keep && src.keep.length ? `Kept in: ${src.keep.join(', ')}.` : (src.add || '')) : '';
        const fb = $('.qz__fb', box); fb.hidden = false; fb.className = 'qz__fb is-' + (ok ? 'ok' : 'no');
        fb.innerHTML = `<b>${ok ? 'Correct' : 'Not correct'}</b><p>${esc(f.name[0].toUpperCase() + f.name.slice(1))} is ${/^[aeiou]/i.test(SRC_KINDS[f.kind]) ? 'an' : 'a'} ${SRC_KINDS[f.kind].toLowerCase()}.${src && src.tag ? ` Oral sources are the ${src.tag}.` : ''}</p>${keep ? `<p class="qz__note">${esc(keep)}</p>` : ''}`;
        $('.qz__foot', box).innerHTML = '<button class="gbtn gbtn--gold">Continue</button>';
        $('.qz__foot button', box).onclick = () => done({ res: ok ? 1 : 0 });
        this.E.sfx(ok ? 'ok' : 'no');
      });
    }), 'quiz');
    S.dug.push(i);
    const g = this.models.get('f' + i); if (g) { this.E.scene.remove(g); this.models.delete('f' + i); }
    const loot = r.res ? { k: 2, z: 2 } : { k: .5 };
    this.gain(loot, t, r.res ? 'find' : ''); this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold');
    if (f.kind === 'pisni' || f.kind === 'ustni' || f.kind === 'mat') grade('v-vrs', r.res ? 1 : 0);
  }



  /* ---------- council of elders: the step into a new age ---------- */
  canCouncil() { const S = this.S; return S.stage < STAGES.length - 1 && !S.cool.length && S.k >= this.councilCost() && this.stageMastery() >= this.councilNeed(); }
  async council() {
    const S = this.S, stg = this.stage, cost = this.councilCost();
    if (S.stage >= STAGES.length - 1 || this.busy) return;
    if (S.cool.length) { this.toast(`The elders are waiting for you to fix ${S.cool.length} ${sl(S.cool.length, 'mistake', 'mistakes')} from the last council.`); this.fixCool(); return; }
    const m = this.stageMastery();
    if (m < this.councilNeed()) { this.toast(`This age is ${pct(m)} mastered. The elders require at least ${pct(this.councilNeed())}. Practise New material and Review.`); this.pulse('.learnbtn'); return; }
    if (S.k < cost) { this.toast(`The council costs ${cost} knowledge.`); this.pulse('.learnbtn'); return; }
    this.busy = true;
    try {
      const ids = this.stageCards();
      const older = S.stage > 0 ? buildQueue(STAGES.slice(0, S.stage).flatMap(s => s.cards).filter(hasQ), 1, { newMax: 0, keepOrder: true }) : [];
      const pick = buildQueue(ids, Math.min(5, Math.max(3, ids.length)), { newMax: 5, keepOrder: true });
      const chosen = [...pick, ...older];
      const n = chosen.length, need = Math.ceil(n * .8);
      const r = await this.learn(chosen, { kicker: `Council of elders · ${stg.name}`, title: `You need ${need} of ${n}`, relearn: false, okText: 'The elders nod', summary: false });
      if (r.aborted) { this.toast('The council of elders was interrupted. You can call it again.'); return; }
      const pass = r.firstOk + r.res.filter(v => v === .5).length * .5 >= need;
      if (pass) {
        S.k -= cost; S.stage++; S.cool = [];
        this.save(); this.buildCity(false); const ch = this.refreshBuildings(); this.syncPeople(); this.renderHUD();
        this.E.sfx('era');
        await this.eraModal(S.stage, true);
        const lines = Object.entries(ch).filter(([k, v]) => v.to !== k && BUILD[v.to]).map(([k, v]) => `${v.n}× ${BUILD[k].name} → ${BUILD[v.to].name}`);
        if (lines.length) this.toast(`Your buildings evolved into the style of the new age: ${lines.join(', ')}.`);
        if (STAGES[S.stage].id === 'civ' && !S.civ) await this.chooseCiv();
      } else {
        S.cool = [...new Set(r.missed)];
        this.save(); this.renderHUD();
        const miss = S.cool.map(id => cardBy[id]).filter(Boolean);
        const go = await this.modal((box, close) => {
          box.innerHTML = `<div class="era"><span class="kick">Council of elders</span><h2>Not yet.</h2><p>You scored ${fmt(r.firstOk)} of ${n}, you need ${need}. You keep your knowledge. The elders ask you to fix your mistakes first, then call them again.</p>
            ${miss.length ? `<div class="sum__miss">${miss.map(c => `<div class="miss"><b>${esc(c.q)}</b><p>${esc(c.a)}</p></div>`).join('')}</div>` : ''}
            <div class="row"><button class="gbtn" data-c="0">Later</button><button class="gbtn gbtn--gold" data-c="1">Fix mistakes now</button></div></div>`;
          box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => close(+b.dataset.c));
        });
        if (go) { this.busy = false; await this.fixCool(); }
      }
    } finally { this.busy = false; }
  }
  async fixCool() {
    if (!this.S.cool.length || this.busy) return;
    this.busy = true;
    try { await this.learn(this.S.cool.slice(), { kicker: 'The elders’ request', title: 'Fix the council mistakes', cta: 'Back to the island' }); }
    finally { this.busy = false; }
    if (!this.S.cool.length) this.toast('Mistakes fixed. You can call the council again.');
  }
  async chooseCiv() {
    while (!this.S.civ) {
      const pick = await this.modal((box, close) => {
        box.innerHTML = `<div class="era"><span class="kick">First civilisation</span><h2>Which river will be yours?</h2><p>The first civilisations arose along great rivers. Choose a civilisation and answer a question about it.</p>
          <div class="civs">${Object.entries(CIVS).map(([k, c]) => `<button class="civ" data-k="${k}"><b>${c.name}</b><span>${c.mon}</span></button>`).join('')}</div></div>`;
        $$('.civ', box).forEach(b => b.onclick = () => close(b.dataset.k));
      });
      const c = CIVS[pick];
      const r = await this.learn([c.card], { kicker: c.name, title: 'The elders check', maxRedo: 1, summary: false });
      if (r.firstOk || r.fixed) { this.S.civ = pick; this.save(); this.buildCity(false); this.refreshBuildings(); this.toast(`Your clan has become ${c.name}. Build irrigation canals and ${c.mon.toLowerCase()}.`); }
    }
  }
  victory() {
    this.E.sfx('era');
    const all = D.cards.map(c => c.id), m = Math.round(mastery(all) * 100), P = profile();
    this.modal((box, close) => {
      box.innerHTML = `<div class="era"><span class="kick">Victory · day ${this.S.day}</span><h2>The Tower of Time stands.</h2>
        <p>Your clan has travelled from Proconsul to a river civilisation and through every period of history: Antiquity, the Middle Ages, the Modern Age and the Contemporary Age.</p>
        <dl class="facts"><div><dt>Material mastered</dt><dd>${m}%</dd></div><div><dt>Answers</dt><dd>${P.total}</dd></div><div><dt>Rank</dt><dd>${esc(rank(P.xp).name)}</dd></div></dl>
        <div class="row"><button class="gbtn" data-a2="stay">Stay on the island</button><button class="gbtn gbtn--gold" data-a2="new">New game</button></div></div>`;
      box.querySelector('[data-a2="stay"]').onclick = () => close(0);
      box.querySelector('[data-a2="new"]').onclick = () => close(1);
    }, 'era').then(v => { if (v) this.newGame(); });
  }
  newGame() { try { localStorage.removeItem('klio:' + SAVE); localStorage.removeItem('klio:seed'); } catch (e) {} store.set('igra', null); setTimeout(() => location.reload(), 400); }

  /* chronicle: a visual account of an age, opens on a new age and when you tap the age name */
  eraModal(k = this.S.stage, first = false) {
    return this.modal((box, close) => {
      const draw = kk => {
        const unl = Object.entries(BUILD).filter(([, b]) => b.st === kk && !b.hidden).map(([, b]) => b.name);
        const extra = `${unl.length ? `<div class="unl"><span class="kick">Buildings of this age</span><div>${unl.map(u => `<span class="chip">${ic('hammer')}${esc(u)}</span>`).join('')}</div></div>` : ''}
          <div class="row kr__btns">${STAGES[kk].cards.length ? '<button class="gbtn" data-k="practice">Practise this age</button>' : ''}<button class="gbtn gbtn--gold" data-k="ok">${first ? 'Begin the age' : 'Back to the island'}</button></div>`;
        box.innerHTML = chronicleHTML(kk, this.S.stage, { extra });
        box.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { draw(+b.dataset.st); box.scrollTop = 0; });
        box.querySelector('[data-k="ok"]').onclick = () => close(0);
        const pr = box.querySelector('[data-k="practice"]'); if (pr) pr.onclick = () => close({ practice: kk });
        const tb = box.querySelector('.kt.is-on'); if (tb) tb.scrollIntoView({ inline: 'center', block: 'nearest' });
      };
      draw(k);
    }, 'kron').then(v => {
      if (!v || v.practice == null) return;
      const ids = STAGES[v.practice].cards.filter(hasQ);
      if (ids.length) setTimeout(() => this.learn(buildQueue(ids, Math.min(10, ids.length), { newMax: 10, fresh: ids }), { kicker: 'Chronicle', title: STAGES[v.practice].name, again: () => this.eraModal(v.practice) }), 300);
    });
  }
  /* ---------- interface ---------- */
  buildUI() {
    this.ui.innerHTML = `
      <header class="hud-top">
        <button class="era-chip glass" data-a="era"><span class="era-chip__k"></span><b class="era-chip__n"></b></button>
        <div class="res glass"></div>
        <button class="me glass" data-a="learn" aria-label="Practice"></button>
        <button class="ibtn glass" data-a="menu" aria-label="Menu">${ic('menu')}</button>
      </header>
      <aside class="goal glass is-min"></aside>
      ${this.mp ? '<aside class="board glass"></aside>' : ''}
      <section class="panel glass" aria-live="polite"></section>
      <button class="cityb" data-a="city"></button>
      <div class="notes"></div>
      <div class="towns"></div>
      <div class="mini glass"><canvas width="240" height="240"></canvas></div>
      <div class="hud-bot">
        <button class="rb learnbtn" data-a="learn" title="Practice">${ic('book')}<em hidden></em><span>Practice</span></button>
        <button class="rb" data-a="tree" title="Knowledge tree">${ic('tree')}<span>Tree</span></button>
        <button class="rb" data-a="era" title="Chronicle">${ic('scroll')}<span>Chronicle</span></button>
        <button class="rb" data-a="board" title="Leaderboard">${ic('trophy')}<span>Ranks</span></button>
        <button class="rb council" data-a="council" title="Council of elders">${ic('council')}<em></em><span>Council</span></button>
        <button class="endturn" data-a="end" title="New day">${ic('sunrise')}<b>New day</b><small>${DAY_Q} questions</small></button>
      </div>
      <div class="toast"></div>`;
    this.panel = $('.panel', this.ui); this.banner = $('.cityb', this.ui); this.mini = $('.mini canvas', this.ui);
    this.mini.addEventListener('click', e => { const b = this.mini.getBoundingClientRect(), { a, s } = this._mb || { a: 0, s: 1 }; const x = a + (e.clientX - b.left) / b.width * s, z = a + (e.clientY - b.top) / b.height * s; let best = null, bd = 1e9; for (const t of this.T) { const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; best = t; } } if (best) this.E.focus(best); });
    this.ui.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'end') this.newDay();
      else if (a === 'council') this.council();
      else if (a === 'learn') this.vadnica();
      else if (a === 'cool') this.fixCool();
      else if (a === 'menu') this.menu();
      else if (a === 'era') this.eraModal();
      else if (a === 'close') this.select(null);
      else if (a === 'act') { const acts = this.actionsFor(this.sel); this.doAction(acts[+b.dataset.k]); }
      else if (a === 'goal') this.ui.querySelector('.goal').classList.toggle('is-min');
      else if (a === 'tree') this.tree();
      else if (a === 'board') this.board();
      else if (a === 'city') this.select(this.S.home);
      else if (a === 'town') { const x = this.S.towns[+b.dataset.k]; if (x) this.select(x.i); }
      else if (a === 'research') { const k = this.researchTarget(); if (k) this.doResearch(k); else this.tree(); }
    });
    if (!this.S.seen.intro3) { this.S.seen.intro3 = 1; this.save(); setTimeout(() => this.intro(), 600); }
    setTimeout(() => this.bindMP(), 0);
    clearInterval(this._hudT); this._hudT = setInterval(() => this.renderHUD(), 60e3);
  }
  intro() {
    return this.modal((box, close) => {
      box.innerHTML = `<div class="era"><span class="kick">Klio · A Clan Through Time</span><h2>Knowledge is your clan’s power.</h2>
        <p>You lead a clan from the ancestors of humans to the first civilisation and the periods of history. Every question comes from a set of history notes, and the game schedules reviews with spaced repetition (FSRS 5).</p>
        <ol class="how">
        <li><b>New day</b> starts the morning round of questions. The more you know, the bigger the harvest of supplies.</li>
        <li>You spend <b>supplies</b> on exploring, claiming territory and building. You earn <b>knowledge</b> only with correct answers.</li>
        <li><b>Mistakes come back</b> in the same round with a different question until you fix them. A fixed mistake earns knowledge.</li>
        <li><b>Practice</b>: reviews, mistakes, new material and weak topics. Your day streak and buildings such as the Hearth and the House of Tablets increase the knowledge you earn.</li>
        <li><b>Knowledge tree</b>: every concept is a node. When an age is at least 60% mastered, the <b>council of elders</b> tests you. If you pass, the clan advances to a new age.</li></ol>
        <button class="gbtn gbtn--gold">Begin</button></div>`;
      box.querySelector('button').onclick = () => close(1);
    }, 'era').then(() => this.S.stage === 0 && this.S.day === 1 ? this.eraModal(0, true) : null);
  }
  menu() {
    this.modal((box, close) => {
      const P = profile(), rk = rank(P.xp), sk = liveStreak(P), x = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const path = STAGES.slice(0, -1).map((s, k) => { const m = Math.round(mastery(s.cards) * 100), lock = k > this.S.stage;
        return `<button class="mp__st${k < this.S.stage ? ' is-done' : k === this.S.stage ? ' is-now' : ''}" data-m="st" data-k="${k}" ${lock ? 'disabled' : ''}><i class="ring" style="--v:${m / 100}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${k + 1}</b></i><span>${lock ? '?' : esc(s.name)}</span><em>${lock ? '' : m + '%'}</em></button>`; }).join('');
      const tile = (k, icon, label, sub, gold) => `<button class="mt${gold ? ' mt--gold' : ''}" data-m="${k}">${ic(icon)}<b>${label}</b><small>${sub || ''}</small></button>`;
      box.innerHTML = `<div class="mn">
        <div class="mn__top"><div><span class="kick">Klio ${VERSIONS[0].v} · day ${this.S.day}</span><h2>${esc(this.cityInfo().name)}</h2><small>${esc(this.stage.era)} · ${esc(this.stage.name)}</small></div><button class="ss__x" data-m="x" aria-label="Close">${x}</button></div>
        <div class="mn__me"><div class="mn__rk"><span class="kick">Rank ${rk.lvl}</span><b>${esc(rk.name)}</b><div class="xpbar"><i style="width:${Math.round(rk.p * 100)}%"></i></div><small>${P.xp} XP${rk.next ? ` · ${rk.need} to ${esc(rk.next)}` : ''}</small></div>
          <div class="mn__st"><span>${ic('flame')}<b>${sk}</b><small>day streak</small></span><span>${ICON_K}<b>${fmt(this.S.k)}</b><small>knowledge</small></span><span>${ic('check')}<b>${P.total}</b><small>answers</small></span><span>${ic('clock')}<b>${P.sprint || 0}</b><small>sprint record</small></span></div></div>
        <div class="mn__path"><span class="kick">The clan’s path through time · tap an age to open its chronicle</span><div class="mp">${path}</div></div>
        <div class="mn__grid">
          ${tile('learn', 'book', 'Practice', 'reviews', 1)}
          ${tile('tree', 'tree', 'Knowledge tree', 'every concept')}
          ${tile('kron', 'scroll', 'Chronicle', 'timeline')}
          ${tile('sprint', 'clock', 'Quick challenge', '60 seconds')}
          ${tile('board', 'trophy', 'Leaderboard', 'rival peoples')}
          ${tile('muzej', 'museum', 'Museum of finds', `${this.S.dug.length} of ${FINDS.length}`)}
          ${tile('gfx', 'spark', 'Graphics', `${TIERS[this.E.tierKey].name}${store.get('gfx', null) ? '' : ', automatic'}`)}
          ${tile('snd', 'snd', 'Sound', this.E.muted ? 'off' : 'on')}
          ${tile('ver', 'layers', 'Versions', 'what’s new')}
          ${tile('help', 'quest', 'How to play', 'rules')}
          ${tile('reset', 'out', 'Reset', 'erases all progress')}
        </div>
        <button class="mn__new" data-m="new">New game</button></div>`;
      box.onclick = e => {
        const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; const m = b.dataset.m;
        const go = fn => { close(0); setTimeout(fn, 300); };
        if (m === 'x') close(0);
        else if (m === 'learn') go(() => this.vadnica());
        else if (m === 'tree') go(() => this.tree());
        else if (m === 'kron') go(() => this.eraModal());
        else if (m === 'st') go(() => this.eraModal(+b.dataset.k));
        else if (m === 'sprint') go(() => this.sprint());
        else if (m === 'muzej') go(() => this.museum());
        else if (m === 'board') go(() => this.board());
        else if (m === 'ver') go(() => this.versions());
        else if (m === 'help') go(() => this.intro());
        else if (m === 'gfx') go(() => this.gfxMenu());
        else if (m === 'snd') { this.E.muted = !this.E.muted; store.set('mute', this.E.muted); b.querySelector('small').textContent = this.E.muted ? 'off' : 'on'; }
        else if (m === 'reset') { if (b.dataset.sure) { Object.keys(localStorage).filter(k => k.startsWith('klio:')).forEach(k => localStorage.removeItem(k)); location.reload(); } else { b.dataset.sure = 1; b.querySelector('small').textContent = 'Tap again to confirm'; } }
        else if (m === 'new') { if (b.dataset.sure) this.newGame(); else { b.dataset.sure = 1; b.textContent = 'Tap again: erases the island, your knowledge stays'; } }
      };
    }, 'mn');
  }
  gfxMenu() {
    const cur = this.E.tierKey, manual = store.get('gfx', null), auto = autoTier(), gpu = gpuName();
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Settings</span><h2>Graphics</h2></div><button class="ibtn" data-g="x" aria-label="Close">${ic('x')}</button></div>
        <div class="modes">${TIER_ORDER.map(k => `<button class="mode${k === cur ? ' is-cur' : ''}" data-g="${k}"><span class="mode__i">${ic('spark')}</span><span class="mode__t"><b>${TIERS[k].name}${k === auto ? ' · recommended' : ''}</b><small>${esc(TIERS[k].desc)}</small></span>${k === cur ? '<em>✓</em>' : ''}</button>`).join('')}
        <button class="mode${!manual ? ' is-cur' : ''}" data-g="auto"><span class="mode__i">${ic('target')}</span><span class="mode__t"><b>Automatic</b><small>Klio picks a tier for your device and lowers it if the game runs too slowly.</small></span>${!manual ? '<em>✓</em>' : ''}</button></div>
        <p class="vad__note">Graphics processor: ${esc(gpu || 'unknown')}. Changing the tier reloads the game, your progress stays.</p></div>`;
      box.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g; if (g === 'x') { close(0); return; } this.save(); this.E.setTier(g === 'auto' ? null : g); };
    }, 'menu');
  }
  versions() {
    return this.modal((box, close) => {
      box.innerHTML = `<div class="menu"><div class="menu__h"><h2>Version history</h2><button class="ibtn" aria-label="Close">${ic('x')}</button></div>
        ${VERSIONS.map((v, k) => `<section class="ver-card"><div class="ver-card__h"><b>${v.v}</b>${k === 0 ? '<span class="chip chip--gold">Current</span>' : ''}<em>${v.date}</em></div><h3>${esc(v.title)}</h3><ul>${v.items.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>`;
      box.querySelector('.ibtn').onclick = () => close(0);
    }, 'menu');
  }
  renderHUD() {
    const S = this.S, stg = this.stage, prod = this.production();
    const era = S.stage <= 6 ? 'kamen' : S.stage <= 8 ? 'kovine' : S.stage <= 10 ? 'starivek' : 'zgod';
    if (document.body.dataset.era !== era) document.body.dataset.era = era;
    if (this.E.eraLook !== S.stage && this.E.setEraLook) this.E.setEraLook(S.stage);
    $('.era-chip__k', this.ui).textContent = stg.era; $('.era-chip__n', this.ui).textContent = stg.name;
    $('.res', this.ui).innerHTML =
      `<span class="r r--k" title="Knowledge: earned only with correct answers">${ICON_K}<b>${fmt(S.k)}</b></span>` +
      `<span class="r r--z" title="Supplies">${ic('z')}<b>${Math.floor(S.z)}</b><small>+${fmt(Math.floor(prod * (S.harvest || 1)))}</small></span>` +
      `<span class="r r--ljudje" title="People">${ic('ljudje')}<b>${S.pop}</b><small>/${this.capacity()}</small></span>` +
      `<span class="r r--army" title="Army">${ic('sword')}<b>${S.army}</b></span>`;
    const P = profile(), today = P.days[dayKey()] || { n: 0 }, sk = liveStreak(P), pool = this.unlocked(), due = dueIds(pool).length;
    $('.me', this.ui).innerHTML = `<span class="me__ring ring" style="--v:${clamp(today.n / DAILY_GOAL, 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg>${ic('flame')}</span><b>${sk}</b>`;
    $('.me', this.ui).classList.toggle('is-hot', sk > 0 && P.lastDay === dayKey());
    const lb = $('.learnbtn em', this.ui); lb.hidden = !due; lb.textContent = due;
    $('.learnbtn', this.ui).classList.toggle('is-ready', due > 0);
    const cost = this.councilCost(), cb = $('.council', this.ui);
    const last = S.stage >= STAGES.length - 1;
    cb.hidden = last; cb.classList.toggle('is-ready', this.canCouncil());
    $('em', cb).textContent = S.cool.length ? `${S.cool.length}!` : `${Math.round(Math.min(1, this.stageMastery()) * 100)}%`;
    /* goals of the age */
    const avail = Object.entries(BUILD).filter(([k, b]) => !b.hidden && b.st === S.stage && !(b.one && Object.values(S.bld).includes(k)));
    const builtNow = Object.entries(BUILD).filter(([k, b]) => !b.hidden && b.st === S.stage && Object.values(S.bld).includes(k)).length;
    const m = this.stageMastery(), ids = this.stageCards();
    const known = ids.filter(id => ['young', 'mature'].includes(levelOf(id))).length;
    const goals = [];
    if (S.stage === STAGES.length - 1) goals.push(['Build the Tower of Time on flat ground.', Object.values(S.bld).includes('stolp')]);
    else {
      goals.push([`Master this age: ${pct(m)} of ${pct(this.councilNeed())} (${known}/${ids.length} concepts)`, m >= this.councilNeed(), 'learn']);
      if (avail.length || builtNow) goals.push([`Build: ${(avail.length ? avail : Object.entries(BUILD).filter(([, b]) => !b.hidden && b.st === S.stage)).map(([, b]) => b.name).join(', ')}`, builtNow >= 1]);
      if (S.stage === 10) goals.push(['Choose a civilisation and build an irrigation canal by the river.', !!S.civ && Object.values(S.bld).includes('kanal')]);
      if (S.cool.length) goals.push([`Fix ${S.cool.length} ${sl(S.cool.length, 'mistake', 'mistakes')} from the council of elders`, false, 'cool']);
      goals.push([`Gather ${cost} knowledge (${fmt(Math.min(S.k, cost))}/${cost})`, S.k >= cost, 'learn']);
      goals.push(['Pass the council of elders', false]);
    }
    this.renderBanner(); this.drawMini(); this.renderTownBanners(); this._tb = [...this.ui.querySelectorAll('.cityb--town')];
    /* notifications on the right, as in strategy games: each one leads to learning */
    const nk = this.researchTarget(), notes = [];
    if (due) notes.push(['learn', 'redo', due, `${due} ${sl(due, 'concept', 'concepts')} due for review`]);
    if (nk) notes.push(['research', 'book', '', `Research: ${BUILD[nk].name}`]);
    if (S.cool.length) notes.push(['cool', 'target', S.cool.length, 'Fix the council mistakes']);
    if (this.canCouncil()) notes.push(['council', 'council', '', 'The council of elders is ready']);
    if (S.gold > 0) notes.push(['city', 'spark', S.gold, `Golden age: ${S.gold} ${sl(S.gold, 'day', 'days')} left`]);
    $('.notes', this.ui).innerHTML = notes.map(n => `<button class="note note--${n[0]}" data-a="${n[0]}" title="${esc(n[3])}">${ic(n[1])}${n[2] !== '' ? `<em>${n[2]}</em>` : ''}<span>${esc(n[3])}</span></button>`).join('');
    $('.goal', this.ui).innerHTML = `<div class="goal__h"><button class="medal ring" data-a="tree" title="Knowledge tree" style="--v:${clamp(m / this.councilNeed(), 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${Math.round(m * 100)}%</b></button><span class="goal__tt"><span class="kick">Mastery · day ${S.day}</span><b>${esc(stg.name)}</b><em>${esc(stg.year)}</em></span><button class="goal__tg" data-a="goal" aria-label="Goals">${ic('chev')}</button></div>
      <div class="goal__bar"><i style="width:${Math.round(Math.min(1, m / this.councilNeed()) * 100)}%"></i></div>
      ${this.researchHTML()}
      <ul>${goals.map(g => `<li class="${g[1] ? 'done' : ''}">${g[2] && !g[1] ? `<button class="goal__go" data-a="${g[2]}">${esc(g[0])}${ic('next')}</button>` : esc(g[0])}</li>`).join('')}</ul>`;
  }
  cityPanel() {
    const S = this.S, km = this.kMult(), built = {}; Object.values(S.bld).forEach(b => { if (b !== 'tabor') built[b] = (built[b] || 0) + 1; });
    const next = CITY.find(c => c.st > S.stage);
    return `<div class="cp"><div class="cp__kv"><div><dt>People</dt><dd>${S.pop} / ${this.capacity()}</dd></div><div><dt>Supplies per day</dt><dd>+${fmt(Math.floor(this.production() * (S.harvest || 1)))}</dd></div><div><dt>Knowledge</dt><dd>×${fmt(km.all)}</dd></div><div><dt>Last harvest</dt><dd>${pct(S.harvest || 1)}</dd></div></div>
      ${S.gold > 0 ? `<p class="cp__gold">Golden age: ${S.gold} ${sl(S.gold, 'day', 'days')} left, +25% supplies and knowledge.</p>` : '<p class="panel__d">A morning round with at least 90% correct answers starts a golden age.</p>'}
      ${Object.keys(built).length ? `<div class="cp__b">${Object.entries(built).map(([k, n]) => `<span class="chip">${ic('hammer')}${esc(BUILD[k].name)}${n > 1 ? ` ×${n}` : ''}</span>`).join('')}</div>` : ''}
      ${next ? `<p class="panel__d">Next city stage: <b>${esc(next.name)}</b> in the age of ${esc(STAGES[next.st].name)}.</p>` : ''}</div>`;
  }
  researchHTML() {
    const k = this.researchTarget();
    if (!k) { const none = !Object.values(BUILD).some(b => !b.hidden && b.st === this.S.stage); return `<div class="rs is-done"><span class="rs__i">${ic('check')}</span><span class="rs__t"><span class="kick">Research</span><b>${none ? 'This age has no buildings yet' : 'Every building of this age is researched'}</b><em>Master this age and call the council of elders.</em></span></div>`; }
    const b = BUILD[k], c = cardBy[b.req], lv = levelOf(b.req), LV = { new: 'new', learn: 'learning', young: 'reinforcing', mature: 'mastered' };
    return `<button class="rs" data-a="research"><span class="rs__i">${ic('book')}</span><span class="rs__t"><span class="kick">Research · ${esc(b.name)}</span><b>${esc(c ? c.q : '')}</b><em>A correct answer unlocks the building</em></span><i class="rs__lv is-${lv}">${LV[lv]}</i></button>`;
  }
  renderPanel() {
    const i = this.sel, t = this.T[i], S = this.S, bio = BIOMES[t.b];
    const own = S.own.includes(i), rev = S.rev.includes(i);
    const b = S.bld[i];
    const acts = this.actionsFor(i);
    const zb = BIOME_Z[t.b];
    const status = !rev ? 'Unexplored' : own ? 'Clan territory' : 'Wilderness';
    const town = S.towns.find(x => x.i === i);
    this.panel.innerHTML = `<div class="panel__h"><div><span class="kick">${i === S.home ? 'Clan capital' : town ? `Settlement · level ${this.lvl(i)}` : b && b !== 'tabor' ? `${status} · level ${this.lvl(i)}` : status}</span><h3>${i === S.home ? esc(this.cityInfo().name) : town ? esc(town.name) : rev ? (b ? esc(BUILD[b].name) : esc(bio.name)) : 'Fog'}</h3></div><button class="ibtn" data-a="close" aria-label="Close">${ic('x')}</button></div>
      ${i === S.home ? this.cityPanel() : ''}
      ${rev && b && i !== S.home && this.visualType(b) !== b && BUILD[this.visualType(b)] ? `<p class="panel__evo">${ic('spark')}In the style of this age: ${esc(BUILD[this.visualType(b)].name)}</p>` : ''}
      ${rev && b && i !== S.home ? `<p class="panel__d">${esc(BUILD[b].desc)}${this.effText(BUILD[b]) ? ` <em>${esc(this.effText(BUILD[b]))}</em>` : ''}</p>` : ''}
      ${rev && !b && zb ? `<div class="panel__y"><span class="kick">Yield</span><span class="cost cost--z">${ic('z')}${fmt(zb * .5)} per day</span></div>` : ''}
      <div class="acts">${acts.length ? acts.map((a, k) => `<button class="act${a.why || !this.canPay(a.cost) ? ' is-off' : ''}" data-a="act" data-k="${k}">
        <span class="act__i">${ic(a.icon)}</span><span class="act__t"><b>${esc(a.label)}</b><small>${esc(a.why || a.eff || a.desc)}</small></span><span class="act__c">${this.costHTML(a.cost)}</span></button>`).join('') : `<p class="panel__d">${rev ? (own ? 'There is nothing more to build here in this age.' : 'This tile is too far from your territory.') : 'Explore the tiles along the edge of your territory.'}</p>`}</div>`;
  }
  toast(msg) { const t = $('.toast', this.ui); t.textContent = msg; t.classList.add('is-on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('is-on'), 3600); }
  pulse(sel) { const el = $(sel, this.ui); if (!el) return; el.classList.remove('is-pulse'); void el.offsetWidth; el.classList.add('is-pulse'); }
}
