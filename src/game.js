/* Klio · Game: state, turns, economy, buildings, towns, rivals, armies, daily practice, menus and panels. */
import * as THREE from 'three';
import { STAGES, BUILD, BIOME_Z, FINDS, SRC_KINDS, CIVS, VERSIONS, CITY, CITY_LV } from './content.js';
import { buildDistrict, groundR } from './city.js';
import { house, kindFor } from './houses.js';
import { TIERS, TIER_ORDER, autoTier, gpuName } from './main.js';
import { BIOMES, multiStarts } from './map.js';
import { buildModel, buildPerson, animatePerson, MAT, bake } from './models.js';
if (typeof location !== 'undefined' && location.hostname === 'localhost') window.__P = { buildPerson, animatePerson };
import { aiFill, AI_SETTINGS, aiStatus, aiSettings } from './ai.js';
import { bump, renderQuestion, runSession, grade, store, mastery, cardBy, st, profile, buildQueue, dueIds, weakIds, newIds, nextDue, weakTopics, levelOf, avgR, ICON_K, fmt, hasQ } from './quiz.js';
import { rank, liveStreak, human, DAILY_GOAL, dayKey, strength } from './srs.js';
import { esc, rng, sl, clamp, hexDist, worldToHex } from './util.js';
import { chronicleHTML } from './chronicle.js';
import { user, logout, pushLeague, fetchLeague } from './auth.js';
import { PAL, GOLD } from './mp.js';
import { LANG, EN, OSS, BASE, setLang, savedLang, keepLang, tx } from './lang.js';
const hexOfVal = v => v >= 250 ? GOLD : PAL[Math.max(0, Math.min(11, Math.round((v - 40) / 16)))];
const ago = t => { if (!t) return 'unknown'; const m = (Date.now() - t) / 6e4, v = m < 60 ? Math.max(1, Math.round(m)) + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' days'; return EN ? v + ' ago' : 'pred ' + v; };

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
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z"/>',
  map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
  city: '<path d="M3 20.5h18"/><path d="M5 20.5V10.5l4-3 4 3v10"/><path d="M13 20.5V6.5l3-2 3 2v14"/><path d="M8 13.5h2M8 17h2M15.5 10h1M15.5 13.5h1M15.5 17h1"/>',
  home: '<path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>',
  bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  wheat: '<path d="M12 21V8"/><path d="M12 12c-2.6 0-4-1.6-4-4 2.6 0 4 1.6 4 4zM12 12c2.6 0 4-1.6 4-4-2.6 0-4 1.6-4 4zM12 16.5c-2.6 0-4-1.6-4-4 2.6 0 4 1.6 4 4zM12 16.5c2.6 0 4-1.6 4-4-2.6 0-4 1.6-4 4zM12 8c-1.2-1-1.2-3 0-5 1.2 2 1.2 4 0 5z"/>',
  crown: '<path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z"/><path d="M5 21h14"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/>',
};
const ic = (n, c = '') => n === 'k' ? ICON_K : `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const RES_NAME = { z: 'supplies', k: 'knowledge' };
const DAY_Q = 8;
const pct = v => Math.round(v * 100) + ' %';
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
    if (this.mp) { const h = this.T[this.S.home], c = engine.controls, dx = h.x - c.target.x, dz = h.z - c.target.z; if (Math.hypot(dx, dz) > 1) { c.target.x += dx; c.target.z += dz; engine.camera.position.x += dx; engine.camera.position.z += dz; c.update(); } }
    if (!this.mp && window.__worldErr) setTimeout(() => this.toast('The shared world is not reachable right now, so you are playing on your own island. Your knowledge progress stays.'), 1600);
    if (this.mp && this.mp.world && this.S.moved && !this.S.seen.world) setTimeout(() => this.worldWelcome(), 900);
  }

  fresh() {
    let startI = this.mp ? (this.mp.room.players[this.mp.me].start ?? null) : this.map.start;
    if (this.mp && (startI == null || (this.mp.owner(startI) && this.mp.owner(startI) !== this.mp.me))) startI = this.freeStart();
    const s = { v: 3, seed: this.map.seed, day: 1, stage: 0, z: 8, k: 2, pop: 3, harvest: 1,
      own: [], rev: [], bld: {}, finds: {}, dug: [], civ: null, won: false, seen: {}, cool: [], done: {}, gold: 0 };
    const st0 = this.T[startI];
    for (const t of this.T) { const d = hexDist(t, st0); if (d <= 2) s.rev.push(t.i); if (d <= 1 && BIOMES[t.b].land && (!this.mp || !this.mp.owner(t.i) || this.mp.owner(t.i) === this.mp.me)) s.own.push(t.i); }
    s.home = st0.i;
    s.bld[st0.i] = 'tabor';
    const r = rng(this.map.seed + 21);
    const big = !!this.map.big, cand = this.T.filter(t => BIOMES[t.b].land && hexDist(t, st0) >= 3 && (!big || hexDist(t, st0) <= 13));
    for (let k = 0; k < (big ? 22 : 10) && cand.length; k++) { const i = (r() * cand.length) | 0; const t = cand.splice(i, 1)[0]; s.finds[t.i] = k % FINDS.length; }
    if (big) s.sites = this.makeSites(st0, s.finds);
    return s;
  }
  freeStart() {
    const T = this.T, cl = this.mp.room.claims, taken = Object.keys(cl).map(i => T[+i]).filter(Boolean);
    let best = this.map.start, bd = -1;
    for (const t of T) {
      if (!BIOMES[t.b].land || t.b === 'gora' || t.b === 'hrib' || t.nb.length < 6 || cl[t.i] != null || t.nb.some(j => cl[j] != null)) continue;
      let d = 99; for (const o of taken) { const x = hexDist(o, t); if (x < d) d = x; }
      if (d > bd) { bd = d; best = t.i; }
    }
    return best;
  }
  makeSites(h, finds = {}) {
    const r = rng(this.map.seed + 91 + h.i), out = [];
    for (let k = 0; k < STAGES.length - 1; k++) {
      const want = 4 + k * .75;
      const cand = this.T.filter(t => BIOMES[t.b].land && t.b !== 'gora' && finds[t.i] == null && Math.abs(hexDist(t, h) - want) <= 1.2 && !out.some(o => hexDist(this.T[o.i], t) < 3));
      if (cand.length) out.push({ i: cand[(r() * cand.length) | 0].i, st: k });
    }
    return out;
  }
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
      this.S = s || this.fresh();
      if (!s && this.mp.world) this.migrateSolo();
      this.fixHome();
      if (!s) { this.mp.claim(this.S.own.filter(i => this.mp.owner(i) !== this.mp.me)).then(ok => { this.S.own = this.S.own.filter(i => i === this.S.home || ok.includes(i) || this.mp.owner(i) === this.mp.me); this.save(); this.updateTargets(); }); this.mp.build(this.S.home, 'tabor', null); }
      this.syncLang();
      return;
    }
    const s = this.upgrade(store.get(SAVE, null));
    this.S = s && s.seed === this.map.seed ? s : this.fresh();
    this.S.rev = [...new Set(this.S.rev)]; this.S.own = [...new Set(this.S.own)]; this.S.cool = this.S.cool || []; this.S.done = this.S.done || {}; this.S.gold = this.S.gold || 0;
    this.fixHome();
    this.syncLang();
  }
  syncLang() {
    const S = this.S, mine = savedLang(); let q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    if (!OSS && this.mp && !mine && !q && (S.lang === 'sl' || S.lang === 'en') && S.lang !== LANG) { setLang(S.lang); return; }
    keepLang(LANG);
    if (S.lang !== LANG) { S.lang = LANG; if (this.mp) setTimeout(() => this.save(), 3000); }
  }
  switchLang() {
    const l = EN ? 'sl' : 'en'; this.S.lang = l; this.save(); if (this.mp && this.mp.flush) this.mp.flush();
    setTimeout(() => setLang(l), this.mp ? 400 : 0);
  }
  migrateSolo() {
    const o = this.upgrade(store.get(SAVE, null)); if (!o || (!o.stage && (o.day || 1) <= 1)) return;
    const S = this.S;
    for (const k of ['day', 'stage', 'k', 'pop', 'harvest', 'civ', 'seen', 'cool', 'done', 'gold', 'army', 'research', 'q', 'talk', 'sprint']) if (o[k] != null) S[k] = o[k];
    let back = 0; for (const [i, b] of Object.entries(o.bld || {})) { if (b === 'tabor' || !BUILD[b]) continue; back += ((BUILD[b].cost || {}).z || 0) * ((o.lvl && o.lvl[i]) || 1); }
    back += (o.towns || []).length * 8;
    const z = Math.round((o.z || 0) + back * .6 + Math.min(30, (o.own || []).length));
    S.z = z; S.moved = { day: S.day, back: Math.round(back * .6), land: (o.own || []).length };
    S.seen = { ...(S.seen || {}) }; delete S.seen.world;
  }
  worldWelcome() {
    const mp = this.mp, others = Object.entries(mp.room.players).filter(([u]) => u !== mp.me);
    this.S.seen.world = 1; this.save();
    return this.modal((box, close) => {
      box.innerHTML = `<div class="era"><span class="kick">Shared world · ${esc(mp.code)}</span><h2>Your clan has moved.</h2>
        <p>Klio now has a large world with several rivers where all the clans of real players live. Your age, knowledge, people and army are still yours. Buildings from the old island came back as ${this.S.moved ? this.S.moved.back : 0} supplies, so you can build right away.</p>
        ${others.length ? `<div class="wl">${others.map(([u, p]) => `<span class="wl__p" style="--c:${mp.colorHex(u)}"><i></i>${esc(p.name)}<em>${esc((STAGES[p.stage] || STAGES[0]).name)}</em></span>`).join('')}</div>` : '<p class="vad__note">You are the first clan in this world. Other players join when they open the game.</p>'}
        <button class="gbtn gbtn--gold">Explore the world</button></div>`;
      box.querySelector('button').onclick = () => close(1);
    }, 'era');
  }
  fixHome() {
    const S = this.S; S.done = S.done || {}; S.gold = S.gold || 0; S.cool = S.cool || []; S.lvl = S.lvl || {}; S.towns = S.towns || []; S.army = S.army || 0; S.clv = S.clv || {};
    for (const x of S.towns) if (!S.clv[x.i] && (S.lvl[x.i] || 1) > 1) S.clv[x.i] = S.lvl[x.i];
    if (S.home == null || !this.T[S.home]) {
      const tb = Object.keys(S.bld || {}).find(k => S.bld[k] === 'tabor');
      S.home = tb != null ? +tb : (S.own && S.own.length ? S.own[0] : this.map.start);
      if (!S.bld[S.home]) S.bld[S.home] = 'tabor';
    }
    if (this.map.big && !S.sites) S.sites = this.makeSites(this.T[S.home], S.finds || {});
    if (!this.mp && !S.rivals) { this.spawnRivals(); this.nameRivals(); }
    (S.rivals || []).forEach(r => { r.hex = hexOfVal(r.col); });
    if (S.rivals && S.rivals.length) this.nameRivals();
  }
  save() {
    this.S.t = Date.now(); const me = this.meStats(), score = this.scoreOf(me);
    if (!this.mp || this.mp.world) pushLeague({ score, stage: me.stage, known: me.known });
    if (this.mp) { this.mp.save(this.S, this.S.stage, score, { known: me.known, acc: this.acc14() }); return; }
    store.set(SAVE, this.S);
  }
  acc14() { const P = profile(); let n = 0, c = 0; for (let d = 0; d < 14; d++) { const x = new Date(); x.setDate(x.getDate() - d); const e = P.days[dayKey(x)]; if (e) { n += e.n; c += e.c; } } return n >= 10 ? Math.round(c / n * 100) / 100 : null; }
  get stage() { return STAGES[this.S.stage]; }
  lvl(i) { return (this.S.lvl && this.S.lvl[i]) || 1; }
  mult(i) { return [1, 1, 1.5, 2][this.lvl(i)]; }
  dayOk() { return (this.S.dl && this.S.dl.ok) || 0; }
  sharp() { return this.dayOk() >= 5; }
  forgot(b) { const q = BUILD[b] && BUILD[b].req; return !!(q && hasQ(q) && ['young', 'mature'].includes(levelOf(q)) && dueIds([q]).length); }
  forgotList() { const out = new Map(); for (const [i, b] of Object.entries(this.S.bld)) if (this.forgot(b)) out.set(+i, BUILD[b].req); return out; }
  eff(i) { const b = this.S.bld[i]; return this.mult(i) * (b && this.forgot(b) ? .5 : 1); }
  harvestNow() { const ok = this.dayOk(), n = (this.S.dl && this.S.dl.n) || 0, fg = this.forgotList().size;
    const learn = Math.min(.6, ok / 20 * .6), pen = Math.min(.25, fg * .05), h = Math.max(.35, .6 + learn - pen);
    return { h, learn, pen, ok, n, fg, gold: n >= 15 && ok / n >= .9 }; }
  cityLv(i) { return (this.S.clv && this.S.clv[i]) || 1; }
  cityIds() { return [this.S.home, ...this.S.towns.map(x => x.i)]; }
  capName() { return this.S.cname || this.cityInfo().name; }
  cityName(i) { if (i === this.S.home) return this.capName(); const t = this.S.towns.find(x => x.i === i); return t ? t.name : ''; }
  cityBonus() { let cap = 0, z = 0; const b = CITY_LV[0];
    for (const i of this.cityIds()) { const L = CITY_LV[this.cityLv(i) - 1]; cap += L.cap - (i === this.S.home ? b.cap : 0); z += L.z - (i === this.S.home ? b.z : 0); }
    return { cap, z }; }
  tileAt(x, z) { const [q, r] = worldToHex(x, z), i = this.map.idx.get(q + ',' + r); return i == null ? null : this.T[i]; }
  freeParcel(i) { const t = this.T[i], R = CITY_LV[this.cityLv(i) - 1].r, own = new Set(this.S.own);
    return this.T.filter(u => u.i !== i && hexDist(u, t) <= R && own.has(u.i) && BIOMES[u.b].land && !this.S.bld[u.i]).sort((a, b) => hexDist(a, t) - hexDist(b, t))[0] || null; }
  expandCost(i) { const L = this.cityLv(i); return { z: 6 * L + 4, k: 2 * L + 1 }; }
  foundCost() { const n = this.S.towns.length; return { z: 8 + 3 * n, k: 3 + n }; }
  capacity() { return Object.entries(this.S.bld).reduce((a, [i, b]) => a + (b === 'naselje' ? 0 : Math.round((BUILD[b].cap || 0) * this.eff(i))), 0) + (this.S.stage >= 7 ? 2 : 0) + this.cityBonus().cap; }
  production() {
    let z = 0;
    for (const i of this.S.own) {
      const t = this.T[i], b = this.S.bld[i];
      if (!b || b === 'tabor') z += (BIOME_Z[t.b] || 1) * .5;
      if (b && b !== 'naselje') z += (BUILD[b].z || 0) * this.eff(i);
      if (b === 'polje' && t.b === 'ravnica') z += 1;
      if (b === 'polje' && t.nb.some(j => this.S.bld[j] === 'kanal')) z += 2;
    }
    return (z + this.cityBonus().z + this.S.pop * .4) * (this.S.gold > 0 ? 1.25 : 1);
  }
  kMult() {
    const b = Object.entries(this.S.bld).reduce((a, [i, x]) => a + (BUILD[x].kx || 0) * this.eff(i), 0) / 100;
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

  spawnRivals() {
    const S = this.S, h = this.T[S.home ?? this.map.start];
    const starts = multiStarts(this.map, 6).filter(i => hexDist(this.T[i], h) >= 5 && !S.own.includes(i)).slice(0, 3);
    const names = { obala: 'Coastal people', ravnica: 'Lowland people', travnik: 'Meadow people', gozd: 'Forest people', hrib: 'Hill people', gora: 'Mountain people', puscava: 'Steppe people' };
    const used = {};
    S.rivals = starts.map((i, k) => { const t = this.T[i], ang = Math.atan2(t.z - h.z, t.x - h.x), dir = ['Eastern', 'Southern', 'Western', 'Northern'][((Math.round(ang / (Math.PI / 2)) % 4) + 4) % 4]; let nm = `${dir} ${(names[t.b] || 'people').split(' ')[0].toLowerCase()} people`; if (used[nm]) nm += ' ' + (used[nm] + 1); used[nm] = (used[nm] || 0) + 1;
      const own = [i, ...t.nb.filter(j => BIOMES[this.T[j].b].land && !S.own.includes(j))];
      return { id: 'r' + k, name: nm, col: [200, 150, 100][k], hex: ['#e0645a', '#5aa0e0', '#b07ad8'][k], home: i, own, pop: 3, stage: Math.max(0, S.stage - 1), know: S.stage * 6, acc: [.58, .66, .74][k], army: 1, found: false, alive: true, peace: 0, duel: 0 }; });
  }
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
    if (old && old.userData.tier === tier && old.userData.home === r.home) return;
    if (old) this.E.scene.remove(old);
    const t = this.T[r.home], g = new THREE.Group(), W = this.world, yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    g.position.set(t.x, t.h, t.z); g.userData.tier = tier; g.userData.home = r.home;
    const core = buildModel(r.stage < 2 ? 'gnezdo' : r.stage < 3 ? 'delavnica' : ['ognjisce', 'ognjisce', 'hisa', 'arhiv'][tier], r.home * 11, {}); core.scale.setScalar(.85); g.add(core);
    const hut = r.stage < 4 ? 'gnezdo' : ['koca', 'koca', 'hisa', 'hisa'][tier], n = r.stage < 4 ? 1 : 3 + tier;
    for (let h = 0; h < n; h++) { const a = h / n * Math.PI * 2 + .3, x = Math.cos(a) * .58, z = Math.sin(a) * .58; const m = buildModel(hut, r.home * 5 + h, {}); m.scale.setScalar(.48); m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m); }
    if (r.stage >= 7) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .8, 6), MAT.woodDark); pole.position.set(-.3, .4, .25); g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(.24, .15).translate(.12, 0, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(r.hex), side: THREE.DoubleSide, roughness: .8 })); flag.position.set(-.3, .72, .25); g.add(flag); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.world.clearFlora(r.home, false, .9);
    (this.emitters.get(key) || []).forEach(e => this.world.particles.remove(e));
    this.emitters.set(key, (core.userData.emit || []).slice(0, 2).map(e => this.world.particles.add(e.p.clone().multiplyScalar(.85).add(g.position), e.kind, e.rate * .7)));
    bake(g);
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
  rivalStats(r) { return { name: r.name + (r.dir ? ` · z ${r.dir}` : ''), hex: r.hex, stage: r.stage, known: Math.floor(r.know), land: r.own.length, pop: r.pop, army: Math.floor(r.army), found: r.found, alive: r.alive }; }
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
  async battle(i, r) {
    const S = this.S, n = 3 + Math.min(2, Math.floor(r.stage / 4));
    const res = await this.learn(buildQueue(this.unlocked(), n, { newMax: 1 }), { kicker: `Battle · ${r.name}`, title: 'Every correct answer wins a clash', relearn: false, summary: false });
    if (res.aborted) return;
    const atk = res.firstOk * 2 + S.army * .6 + this.kMult().all, def = r.army * .6 + r.stage * .5 + n * r.acc * 1.2 + (i === r.home ? 2 : 0), win = atk >= def;
    if (win) {
      r.own = r.own.filter(x => x !== i); S.own.push(i); this.world.setOwn(i, 1); r.army = Math.max(0, r.army - 1); S.army = Math.max(0, S.army - (res.firstOk >= n - 1 ? 0 : 1));
      if (i === r.home || !r.own.length) { r.alive = false; r.own.forEach(x => { S.own.push(x); this.world.setOwn(x, 1); }); r.own = []; const m = this.models.get('rv' + r.id); if (m) { this.E.scene.remove(m); this.models.delete('rv' + r.id); }
        S.towns.push({ i, name: r.name.replace('people', 'naselje'), day: S.day }); S.bld[i] = 'naselje'; setTimeout(() => this.syncBoats(), 0); this.placeModel(i, 'naselje', false); }
      const t = this.T[i]; this.E.burst(new THREE.Vector3(t.x, t.h + .2, t.z), 'gold'); this.E.sfx('era');
    } else { S.army = Math.max(0, S.army - 2); r.peace = 0; this.E.sfx('no'); }
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Battle · ${esc(r.name)}</span><h2>${win ? (r.alive ? 'Victory.' : 'The people are yours.') : 'Defeat.'}</h2>
      <dl class="facts"><div><dt>Your strength</dt><dd>${fmt(atk)} (correct answers ${res.firstOk}/${n} ×2, army ${S.army}, knowledge)</dd></div><div><dt>Defence</dt><dd>${fmt(def)}</dd></div></dl>
      <p>${win ? (r.alive ? 'The tile is yours now.' : `The ${esc(r.name)} joined your clan. Their territory and settlement are yours.`) : 'You lost two warriors. More knowledge means a stronger army: practise and try again.'}</p>
      <button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
  }
  async defend(r) {
    const S = this.S;
    const bonus = Math.min(4, this.dayOk() * .25);
    const how = await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Attack</span><h2>${esc(r.name)} attacks!</h2><p>Their army is at your border. Send the army (${S.army} ${sl(S.army, 'warrior', 'warriors', 'warriors', 'warriors')}, today’s learning adds +${fmt(bonus)}) or defend with knowledge: every correct answer repels one attack.</p>
      <div class="row"><button class="gbtn" data-d="0">Send the army</button><button class="gbtn gbtn--gold" data-d="1">Defend with knowledge</button></div></div>`; box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => close(+b.dataset.d)); }, 'era');
    const res = how ? await this.learn(buildQueue(this.unlocked(), 3, { newMax: 0 }), { kicker: `Defence · ${r.name}`, title: 'Repel the attack with knowledge', relearn: false, summary: false }) : { firstOk: 0 };
    const atk = r.army * .6 + r.stage * .4 + 3 * r.acc * 1.2, def = (res.firstOk || 0) * 2 + S.army * .6 + 1 + bonus;
    if (def >= atk) { r.army = Math.max(0, r.army - 1.5); r.peace = 6; this.toast(`The attack is repelled. The ${r.name} will stay quiet for 6 days.`); this.E.sfx('era'); }
    else { const lose = S.own.filter(i => i !== S.home && !S.bld[i] && this.T[i].nb.some(j => r.own.includes(j)));
      if (lose.length) { const i = lose[0]; S.own = S.own.filter(x => x !== i); r.own.push(i); this.world.setOwn(i, r.col); }
      r.peace = 4; this.toast(`The ${r.name} took ${lose.length ? 'a border tile' : 'part of your supplies'}. Practise and strengthen your army.`); if (!lose.length) S.z = Math.max(0, S.z - 5); this.E.sfx('no'); }
    this.updateTargets(); this.save(); this.renderHUD();
  }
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
  async duelPlayer(uid) {
    const S = this.S, mp = this.mp, p = mp && mp.player(uid); if (!p) return;
    S.duels = S.duels || {}; if (S.duels[uid] === dayKey()) { this.toast('You already competed with this clan today.'); return; }
    const res = await this.learn(buildQueue(this.unlocked(), 5, { newMax: 1 }), { kicker: `Knowledge contest · ${p.name}`, title: '5 questions: who knows more?', relearn: false, summary: false });
    if (res.aborted) return;
    S.duels[uid] = dayKey();
    const acc = p.acc != null ? p.acc : clamp(.45 + (p.stage || 0) * .03, .4, .85);
    const them = clamp(Math.round(5 * acc + (Math.random() * 2 - 1)), 0, 5), win = res.firstOk > them;
    if (win) S.k = Math.round((S.k + 3) * 10) / 10;
    mp.duel(uid, win, res.firstOk, them); this.save(); this.renderHUD();
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Knowledge contest</span><h2>${win ? 'You won.' : res.firstOk === them ? 'A draw.' : 'They were better this time.'}</h2>
      <dl class="facts"><div><dt>Your clan</dt><dd>${res.firstOk} of 5</dd></div><div><dt>${esc(p.name)}</dt><dd>${them} of 5 (by accuracy over the last days${p.acc != null ? ', ' + pct(p.acc) : ''})</dd></div></dl>
      <p>${win ? '+3 knowledge. The player will see the result when they are in the game.' : 'Your mistakes are waiting in Practice. You can compete again tomorrow.'}</p><button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
  }
  async expedition(site) {
    const S = this.S, t = this.T[site.i], ids = STAGES[site.st].cards.filter(hasQ);
    if (!ids.length) { site.done = true; return; }
    this.pay({ z: 2 }); site.day = dayKey();
    const res = await this.learn(buildQueue(ids, 3, { newMax: 1, fresh: ids }), { kicker: `Expedition · ${STAGES[site.st].name}`, title: 'The archaeologists ask', relearn: false, summary: false });
    if (res.aborted) return;
    const ok = res.firstOk >= 2;
    if (ok) {
      site.done = true; S.k = Math.round((S.k + 3) * 10) / 10; S.z += 6;
      for (const u of this.T) if (hexDist(u, t) <= 2 && !S.rev.includes(u.i)) { S.rev.push(u.i); this.world.reveal(u.i); this.placeFind(u.i); }
      const m = this.models.get('s' + site.i); if (m) { this.E.scene.remove(m); this.models.delete('s' + site.i); } this.placeSite(site.i);
      this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold'); this.E.sfx('era'); this._miniKey = null;
    } else this.E.sfx('no');
    this.save(); this.renderHUD();
    await this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">Expedition · ${esc(STAGES[site.st].name)}</span><h2>${ok ? 'The site has been explored.' : 'The expedition came back empty handed.'}</h2>
      <dl class="facts"><div><dt>Correct on first try</dt><dd>${res.firstOk} of 3</dd></div><div><dt>Reward</dt><dd>${ok ? '+3 knowledge, +6 supplies, a look around' : 'you can try again tomorrow'}</dd></div></dl>
      <p>${ok ? `Sites explored: ${S.sites.filter(x => x.done).length} of ${S.sites.length}.` : 'You need at least 2 correct answers to succeed. You can find this age’s material in the Knowledge tree.'}</p><button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era');
  }
  sitesList() {
    const S = this.S, h = this.T[S.home], rev = new Set(S.rev);
    this.modal((box, close) => {
      const rows = (S.sites || []).map((x, k) => { const t = this.T[x.i], d = hexDist(t, h), lock = x.st > S.stage;
        const stt = x.done ? 'explored' : lock ? `opens in the age: ${STAGES[x.st].name}` : !rev.has(x.i) ? 'in the fog · send scouts' : x.day === dayKey() ? 'again tomorrow' : 'ready';
        return `<button class="mode${x.done ? ' is-cur' : lock ? ' is-off' : ''}" data-x="${k}"><span class="mode__i">${ic(x.done ? 'check' : 'museum')}</span><span class="mode__t"><b>${esc(STAGES[x.st].name)}</b><small>${stt} · distance ${d}</small></span></button>`; }).join('');
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Expeditions · ${(S.sites || []).filter(x => x.done).length} of ${(S.sites || []).length}</span><h2>Dig sites of the world</h2></div><button class="ibtn" data-x="z" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">The large world has dig sites, one for each age. Later ages are further from the capital. An expedition is 3 questions about that age’s material, and at least 2 correct bring knowledge, supplies and a look around. Tap a site and the camera takes you there.</p>
        <div class="modes">${rows || '<p class="vad__note">This world has no dig sites.</p>'}</div></div>`;
      box.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'z') { close(0); return; } const x = S.sites[+b.dataset.x]; close(0); setTimeout(() => this.select(x.i), 300); };
    }, 'menu');
  }
  async scout(i, cost) {
    const S = this.S, t = this.T[i], h = this.homeTile();
    this.pay(cost);
    const far = this.sharp(), rad = far ? 3 : 2;
    const men = [0, 1].map(k => { const p = buildPerson({ h: 1.08, lean: 0, leg: .5, arm: .38, w: 4.4, stage: S.stage, civ: S.stage >= 10 ? S.civ : null, tunic: S.stage >= 6, fur: S.stage <= 2, brow: S.stage >= 3 && S.stage <= 5, prop: S.stage >= 4 ? 'spear' : null }, rng(k + S.day)); p.position.set(h.x + k * .1, h.h, h.z); this.E.scene.add(p); return p; });
    const dur = Math.min(4.5, 1.4 + Math.hypot(t.x - h.x, t.z - h.z) * .12);
    await new Promise(done => this.E.tween(dur, q => { men.forEach((p, k) => { const x = h.x + (t.x - h.x) * q + k * .12, z = h.z + (t.z - h.z) * q; p.position.set(x, this.heightAt(x, z), z); p.rotation.y = Math.atan2(t.x - h.x, t.z - h.z); animatePerson(p, performance.now() / 650 + k, true); }); if (q >= 1) done(); }));
    men.forEach(p => this.E.scene.remove(p));
    for (const u of this.T) if (hexDist(u, t) <= rad && !S.rev.includes(u.i)) { S.rev.push(u.i); this.world.reveal(u.i); this.placeFind(u.i); }
    this.E.sfx('reveal'); this.checkDiscover(); this.toast(far ? 'The scouts returned and saw far and wide.' : 'The scouts are back. After 5 correct answers in a day they see further.');
  }
  async board() {
    const me = this.meStats(), mp = this.mp;
    const others = mp ? Object.entries(mp.room.players).filter(([u]) => u !== mp.me).map(([u, p]) => ({ name: p.name, hex: mp.colorHex(u), stage: p.stage || 0, known: p.known || 0, land: p.land || 0, army: '?', sc: p.score || 0 })) : (this.S.rivals || []).map(r => this.rivalStats(r));
    const rows = [me, ...others].map(o => ({ ...o, score: o.sc != null ? o.sc : o.found === false ? null : this.scoreOf(o) }));
    rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const world = user ? await fetchLeague() : null;
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">${mp && mp.world ? `World ${esc(mp.code)}` : 'Contest of peoples'}</span><h2>Leaderboard</h2></div><button class="ibtn" data-l="x" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">Points: age ×100, mastered concepts ×12, territory ×3, people ×2, army ×4, settlements ×15. Knowledge decides everything: battles, growth and ages.</p>
        <div class="lb">${rows.map((o, k) => `<div class="lb__r${o.me ? ' is-me' : ''}${o.alive === false ? ' is-dead' : ''}"><em>${o.score == null ? '?' : k + 1}</em><i style="background:${o.me ? '#f6dc96' : o.hex}"></i><b>${o.found === false ? 'Undiscovered people' : esc(o.name)}${o.alive === false ? ' · joined' : ''}</b>
          <span title="Age">${o.found === false ? '?' : esc(STAGES[Math.min(o.stage, STAGES.length - 1)].name)}</span><span title="Mastered concepts">${ic('book')}${o.found === false ? '?' : o.known}</span><span title="Territory">${ic('flag')}${o.found === false ? '?' : o.land}</span><span title="Army">${ic('sword')}${o.found === false ? '?' : o.army}</span><strong>${o.score == null ? '?' : o.score}</strong></div>`).join('')}</div>
        ${world ? `<span class="kick">World leaderboard of Klio players</span><div class="lb">${world.map((w, k) => `<div class="lb__r${user && w.user_id === user.id ? ' is-me' : ''}"><em>${k + 1}</em><i style="background:#9fd0ff"></i><b>${esc(w.name)}</b><span>${esc(STAGES[Math.min(w.stage, STAGES.length - 1)].name)}</span><span>${ic('book')}${w.known}</span><strong>${w.score}</strong></div>`).join('') || '<p class="vad__note">No other players yet.</p>'}</div>` : ''}</div>`;
      box.querySelector('[data-l="x"]').onclick = () => close(0);
    }, 'menu');
  }
  oneQ() { return buildQueue(this.unlocked(), 1, { fresh: this.stageCards(), newMax: 1 }); }
  async event() {
    const S = this.S, ok = EVENTS.filter(x => (x.st || 0) <= S.stage), e = ok[(Math.random() * ok.length) | 0];
    const rew = o => Object.entries(o).map(([k, v]) => `<span class="cost cost--${k}">${ic(k)}+${fmt(v)}</span>`).join('');
    const pick = await this.modal((box, close) => {
      box.innerHTML = `<div class="era ev"><span class="kick">Event · day ${S.day}</span><h2>${esc(e.t)}</h2><p>${esc(e.x(this.stage.name))}</p>
        <div class="ev__ch">${[e.a, e.b].map((c, k) => `<button class="mode" data-e="${k}"><span class="mode__i">${ic(c[1].k ? 'k' : 'z')}</span><span class="mode__t"><b>${esc(c[0])}</b><small>${this.sharp() ? 'you practised today: full reward' : 'half, full after 5 correct answers today'}</small></span><span class="ev__r">${rew(c[1])}</span></button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-e]').forEach(b => b.onclick = () => close(+b.dataset.e));
    }, 'era');
    const ch = pick ? e.b : e.a, full = this.sharp();
    const k = full ? 1 : .5, g = {}; for (const [kk, v] of Object.entries(ch[1])) g[kk] = Math.round(v * k * 10) / 10;
    this.gain(g, null, full ? e.t.toLowerCase() : 'half reward');
    this.save();
  }
  unlocked() { const ids = []; for (let s = 0; s <= Math.min(this.S.stage, STAGES.length - 1); s++) ids.push(...STAGES[s].cards); return ids.filter(hasQ); }
  stageCards() { return this.stage.cards.filter(hasQ); }
  stageMastery() { return mastery(this.stage.cards); }
  councilCost() { return 3 + this.S.stage * 2; }
  councilNeed() { return .6; }

  applyState(instant) {
    const W = this.world;
    for (const i of this.S.rev) W.reveal(i, instant);
    for (const i of this.S.own) W.setOwn(i, 1);
    for (const [i, b] of Object.entries(this.S.bld)) this.placeModel(+i, b, instant);
    for (const i of this.S.rev) this.placeFind(i);
    if (this.mp) this.applyOthers();
    this.applyRivals();
    this.buildCity(instant);
    this.buildDistricts(instant);
    if (!this._aiPre) { this._aiPre = true; setTimeout(() => aiFill([...this.stageCards(), ...this.unlocked().slice(-12)], this.stage.name), 5000); }
    this.syncPeople();
    this.syncBoats();
    this.updateTargets();
  }
  syncGround() {
    const k = this.S.stage, kind = k >= 9 ? 3 : k >= 7 ? 2 : k >= 4 ? 1 : 0, list = [];
    for (const i of this.cityIds()) { const t = this.T[i], L = this.viewLv(i); if (L < 1) continue; list.push({ x: t.x, z: t.z, r: i === this.S.home || L > 1 ? groundR(L) : .9, k: kind }); }
    if (this.mp) for (const [uid, p] of Object.entries(this.mp.room.players)) { if (uid === this.mp.me) continue; const ps = p.stage || 0, pk = ps >= 9 ? 3 : ps >= 7 ? 2 : ps >= 4 ? 1 : 0;
      const cs = Array.isArray(p.cities) && p.cities.length ? p.cities : [[p.home ?? p.start, 1]];
      for (const [i] of cs) { const t = this.T[i], L = t ? this.viewLv(i) : 0; if (t && L >= 1 && (L > 1 || ps >= 4)) list.push({ x: t.x, z: t.z, r: groundR(L), k: pk }); } }
    this.world.setCities(list); this.world.cityZones = list.filter(c => c.r > 1.5).map(c => ({ x: c.x, z: c.z, r: c.r + .25 }));
  }
  flattenAt(list) {
    const done = this._flat || (this._flat = new Map()), hit = [];
    for (const [key, x, z, R] of list) { if ((done.get(key) || 0) >= R - 1e-3) continue; done.set(key, R);
      if (this.world.flattenDisk(x, z, R)) { hit.push([x, z, R * 1.32]); this.world.clearDisk(x, z, R * 1.24, true); } }
    if (!hit.length) return false;
    const near = (x, z) => hit.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + .7);
    for (const i of [...this.models.keys()]) { const u = this.T[i]; if (u && i !== this.S.home && near(u.x, u.z)) this.rebuildAt(i); }
    const hm = this.T[this.S.home]; if (hm && near(hm.x, hm.z)) { this.cityKey = null; this.buildCity(true); }
    return true;
  }
  buildDistricts(instant) {
    this.flattenAt(this.cityIds().map(i => { const t = this.T[i]; return ['m' + i, t.x, t.z, groundR(Math.max(1, this.viewLv(i))) * 1.02]; }));
    this.districts = this.districts || new Map();
    const S = this.S, own = new Set(S.own), all = this.cityIds(), ids = all.filter(i => this.viewLv(i) >= 1), dens = clamp((this.E.tier.city || 6) / 6, .8, 1);
    const bt = Object.keys(S.bld).map(Number).filter(j => !all.includes(j)).map(j => this.T[j]);
    const mine = [];
    for (const i of all) if (i !== S.home) { const m = this.models.get(i); if (m && m.userData.vl != null && m.userData.vl !== this.viewLv(i)) this.rebuildAt(i); }
    for (const i of ids) {
      const L = this.viewLv(i), t = this.T[i], R = groundR(L);
      const area = this.T.filter(u => Math.hypot(u.x - t.x, u.z - t.z) < R + 1 && own.has(u.i)).length;
      const key = [L, S.stage, S.civ || '', this.E.tierKey, area, bt.length].join(':');
      mine.push(i);
      const old = this.districts.get(i); if (old && old.key === key) continue;
      if (old) this.dropDistrict(old);
      if (L < 2) { this.districts.delete(i); continue; }
      const ok = (x, z) => { const u = this.tileAt(x, z); if (!u || !own.has(u.i) || !BIOMES[u.b].land) return false;
        let best = 1e9, bi = -1; for (const j of ids) { const c = this.T[j], d = Math.hypot(c.x - x, c.z - z); if (d < best) { best = d; bi = j; } }
        return bi === i; };
      const BR = { polje: .8, kanal: .62, rudnik: .55, spomenik: .62, stolp: .55 }, obst = Object.keys(S.bld).map(Number).filter(j => !all.includes(j)).map(j => ({ x: this.T[j].x, z: this.T[j].z, r: BR[S.bld[j]] || .48 }));
      this.world.clearDisk(t.x, t.z, R * 1.02, true); this.world.clearDisk(t.x, t.z, R * .62, false);
      const g = buildDistrict({ cx: t.x, cz: t.z, L, stage: S.stage, civ: S.civ, seed: i * 131 + L * 17, ok, obst, plaza: this.plazaR(i), h: (x, z) => this.heightAt(x, z), dens, clear: (x, z, r) => this.world.clearAt(x, z, r, false) });
      this.E.scene.add(g); this.districts.set(i, { g, key, em: (g.userData.smoke || []).map(p => this.world.particles.add(p, 'smoke', .5)) });
      if (!instant) { g.scale.set(1, .01, 1); this.E.tween(1, q => g.scale.set(1, .01 + .99 * (1 - Math.pow(1 - q, 3)), 1)); }
    }
    for (const [i, d] of this.districts) if (!mine.includes(i) && !d.other) { this.dropDistrict(d); this.districts.delete(i); }
    this.syncGround();
  }
  dropDistrict(d) { this.E.scene.remove(d.g); (d.em || []).forEach(e => this.world.particles.remove(e)); }
  syncBoats() {
    if (this.world.animals) this.world.animals.setFlocks(this.S.stage >= 7 ? [this.S.home, ...(this.S.towns || []).map(x => x.i)] : []);
    const n = this.S.stage >= 7 ? (this.map.big ? 2 : 1) : 0; if (this._boats === n) return; this._boats = n; this.world.setBoats(n);
  }
  visualType(type) {
    const s = this.S.stage;
    if (type === 'naselje') return 'naselje:' + (s >= 9 ? 3 : s >= 7 ? 2 : s >= 5 ? 1 : 0);
    const chain = { zavetje: [[7, 'hisa'], [4, 'koca'], [0, 'gnezdo']], koca: [[7, 'hisa']], delavnica: [[8, 'kovacnica']], ognjisce: [[6, 'krog']], krog: [[9, 'arhiv']] }[type];
    if (chain) for (const [st, v] of chain) if (s >= st) return v;
    return type;
  }
  foundMin() { return this.map.big ? 7 : 4; }
  allCities() {
    const S = this.S, out = this.cityIds().map(i => ({ i, L: this.cityLv(i), r: CITY_LV[this.cityLv(i) - 1].r, name: this.cityName(i) }));
    if (this.mp) for (const [u, p] of Object.entries(this.mp.room.players)) { if (u === this.mp.me) continue;
      const cs = Array.isArray(p.cities) && p.cities.length ? p.cities : [[p.home ?? p.start, 1]];
      for (const [i, L] of cs) if (i != null && this.T[i]) { const Lc = Math.max(1, Math.min(5, L || 1)); out.push({ i, L: Lc, r: CITY_LV[Lc - 1].r, name: `town of the clan ${p.name}`, ps: p.stage || 0 }); } }
    for (const r of S.rivals || []) if (r.alive && r.found && this.T[r.home]) out.push({ i: r.home, L: 1, r: 1, name: r.name, rival: true });
    return out;
  }
  nearestCity(i) { const t = this.T[i]; let best = 99; for (const c of this.allCities()) if (c.i !== i) best = Math.min(best, hexDist(this.T[c.i], t)); return best; }
  growBlock(i, R) { const t = this.T[i]; for (const c of this.allCities()) { if (c.i === i) continue; const d = hexDist(this.T[c.i], t), need = R + c.r + 1; if (d < need) return { ...c, d, need }; } return null; }
  viewLv(i) { const v = this.viewLevels().get(i); return v == null ? this.cityLv(i) : v; }
  viewLevels() {
    const S = this.S, ids = this.cityIds(), all = this.allCities(), key = JSON.stringify(all.map(c => [c.i, c.L]));
    if (this._vlK === key) return this._vl;
    const out = new Map(), fixed = [], own = new Set(ids);
    const gr = (c, L) => L < 1 ? 0 : (c.i === S.home || L > 1 || (!own.has(c.i) && (c.ps || 0) >= 4)) ? groundR(L) : .9;
    const fits = (t, R) => fixed.every(f => Math.hypot(f.x - t.x, f.z - t.z) >= R + f.R + .25);
    const mine = all.filter(c => own.has(c.i)).sort((a, b) => (b.i === S.home) - (a.i === S.home) || b.L - a.L);
    for (const c of [...mine, ...all.filter(c => !own.has(c.i) && !c.rival)]) { const t = this.T[c.i]; let L = c.L;
      while (L > 0 && !fits(t, gr(c, L))) L--;
      if (c.i === S.home) L = Math.max(1, L);
      out.set(c.i, L); if (L > 0) fixed.push({ x: t.x, z: t.z, R: gr(c, L) }); }
    this._vlK = key; this._vl = out; return out;
  }
  canFound(i) {
    const S = this.S;
    if (S.stage < 2 || i === S.home || S.towns.some(x => x.i === i)) return false;
    return this.nearestCity(i) >= this.foundMin();
  }
  townName(t) {
    const L = { obala: ['Harbour', 'Ford', 'Riverside', 'Bay'], ravnica: ['Field', 'Oakwood', 'Plains', 'Little Fields'], travnik: ['Meadowbank', 'Green', 'Haymeadow', 'Meadows'], gozd: ['Oakgrove', 'Beechwood', 'Grove', 'Linden', 'Glade'],
      hrib: ['Hillside', 'Knoll', 'Summit', 'Ridge'], gora: ['Highpasture', 'Rocks', 'Stonebridge', 'Crags'], puscava: ['Shingle', 'Dryfield', 'Sands'] }[t.b] || ['Hamlet', 'New Home'];
    const used = new Set(this.S.towns.map(x => x.name)), free = L.filter(x => !used.has(x));
    if (free.length) return free[(t.i * 7) % free.length];
    let n = 2; while (used.has(L[0] + ' ' + n)) n++; return L[0] + ' ' + n;
  }
  rebuildAt(i) {
    const m = this.models.get(i); if (m) { this.E.scene.remove(m); this.models.delete(i); }
    (this.emitters.get(i) || []).forEach(e => this.world.particles.remove(e)); this.emitters.delete(i);
    this.placeModel(i, this.S.bld[i], false);
  }
  townModel(i) {
    const k = this.S.stage, t = this.T[i], W = this.world, g = new THREE.Group(), vl = this.viewLv(i); g.userData.vl = vl;
    if (vl < 1) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .011, .5, 6), MAT.beamDark); pole.position.y = .25; pole.castShadow = true; g.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(.16, .1, 4, 1), new THREE.MeshStandardMaterial({ color: this.mp ? new THREE.Color(this.mp.colorHex(this.mp.me)) : 0xb8432e, side: THREE.DoubleSide, roughness: .8 })); fl.position.set(.08, .44, 0); fl.castShadow = true; g.add(fl);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .04, 8), MAT.found); base.position.y = .02; base.castShadow = base.receiveShadow = true; g.add(base); return g; }
    const yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    const hut = k >= 7 ? 'hisa' : k >= 4 ? 'koca' : 'gnezdo';
    const core = buildModel(k >= 9 ? 'arhiv' : k >= 6 ? 'krog' : k >= 3 ? 'ognjisce' : 'delavnica', i * 17 + 3, {}); core.scale.setScalar(.8); g.add(core);
    const n = vl >= 2 ? 0 : Math.min(6, 2 + Math.min(3, Math.floor(k / 3)) + Math.min(2, vl - 1)), foot = [{ x: t.x, z: t.z, r: .26 }]; g.userData.foot = foot;
    for (let h = 0; h < n; h++) { const a = (Math.round(h * 6 / n) + .5) * Math.PI / 3, d = (k >= 8 ? .78 : .52) + (h % 2) * .05, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const hr = rng(i * 7 + h), m = k >= 8 ? this.civSkin(house(kindFor(k, this.S.civ, hr), hr, k, this.S.civ)) : buildModel(hut, i * 7 + h, {}); m.scale.setScalar(k >= 8 ? 1.35 : .5); m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m);
      m.updateMatrixWorld(true); const bs = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); foot.push({ x: t.x + x, z: t.z + z, hx: bs.x / 2, hz: bs.z / 2, a: m.rotation.y }); }
    if (k >= 7 && vl < 2) { const segs = 36, R = .74, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .018, .2, 5), MAT.wood, segs), o = new THREE.Object3D(); let c = 0;
      for (let q = 3; q < segs; q++) { const a = q / segs * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; o.position.set(x, yAt(x, z) + .08, z); o.rotation.set(0, 0, Math.sin(q * 5.1) * .08); o.updateMatrix(); im.setMatrixAt(c++, o.matrix); }
      im.count = c; im.castShadow = true; g.add(im); }
    g.userData.emit = core.userData.emit; g.userData.flicker = core.userData.flicker; g.userData.tick = core.userData.tick;
    return g;
  }
  renderTownBanners() {
    const box = $('.towns', this.ui); if (!box) return;
    box.innerHTML = this.S.towns.map((x, k) => { const L = CITY_LV[this.cityLv(x.i) - 1]; return `<button class="cityb cityb--town" data-a="town" data-k="${k}"><i class="cityb__pop">${this.cityLv(x.i)}</i><span><b>${esc(x.name)}</b><em>${esc(L.name)} · ${ic('z')}+${fmt(L.z)} · ${ic('ljudje')}+${L.cap}</em></span></button>`; }).join('');
  }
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
  placeModel(i, type, instant, civOver, other) {
    if (this.models.has(i)) return;
    if (type === 'tabor' && i === this.S.home && !civOver) return;
    const t = this.T[i];
    let ctx = {};
    if (type === 'kanal') { const rv = t.nb.map(j => this.T[j]).find(n => n.b === 'reka'); if (rv) ctx.dir = Math.atan2(rv.x - t.x, rv.z - t.z); }
    if (type === 'spomenik') ctx.civ = civOver || this.S.civ || 'egi';
    const vis = civOver ? type : this.visualType(type);
    const g = this.civSkin(type === 'naselje' ? this.townModel(i) : buildModel(vis, i * 31 + 7, ctx)); g.userData.vis = civOver ? type : this.visKey(type);
    if (type !== 'naselje' && this.lvl(i) > 1) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.006, .008, .42, 5), MAT.woodDark); pole.position.set(.32, .21, .26); g.add(pole);
      for (let l = 1; l < this.lvl(i); l++) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.03, 0), MAT.gold); gem.position.set(.32, .44 + l * .06 - .06, .26); g.add(gem); } }
    { const R = type === 'polje' ? .8 : type === 'naselje' ? .62 : .48; let lo = 9, hi = -9;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; for (const f of [.5, 1]) { const h = Math.max(0, this.heightAt(t.x + Math.cos(a) * R * f, t.z + Math.sin(a) * R * f)); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      const y = Math.min(Math.max(0, t.h), lo + (hi - lo) * .35); g.position.set(t.x, y, t.z);
      if (hi - lo > .03 && type !== 'naselje') { const top = type === 'polje' || type === 'kanal' ? -.003 : .008, dep = y - lo + .3;
        const ter = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.16, dep, 20), type === 'polje' || type === 'kanal' ? MAT.soil : MAT.found);
        ter.position.y = top - dep / 2; ter.castShadow = false; ter.receiveShadow = true; g.add(ter); } }
    g.rotation.y = type === 'kanal' ? 0 : (i * 1.7) % (Math.PI * 2);
    bake(g, !other);
    this.E.scene.add(g); this.models.set(i, g);
    this.world.clearFlora(i, type === 'tabor' || type === 'svetisce');
    const ems = [];
    (g.userData.emit || []).forEach(e => { const p = e.p.clone().applyEuler(g.rotation).add(g.position); ems.push(this.world.particles.add(p, e.kind, e.rate)); });
    this.emitters.set(i, ems);
    if (!instant) { const S0 = g.scale.x; g.scale.setScalar(.01); this.E.tween(.9, k => g.scale.setScalar(S0 * (.01 + .99 * (1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * .12)))); this.E.burst(new THREE.Vector3(t.x, t.h + .2, t.z)); }
    if (type === 'stolp') this.E.addBeacon(g);
  }
  placeSite(i) {
    const site = (this.S.sites || []).find(x => x.i === i); if (!site || this.models.has('s' + i)) return;
    const t = this.T[i], g = new THREE.Group(); g.position.set(t.x - .2, t.h, t.z + .18);
    const stone = new THREE.MeshStandardMaterial({ color: site.done ? 0x7d776c : 0x9a9284, roughness: .95 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, h = .16 + (k % 2) * .06; const m = new THREE.Mesh(new THREE.BoxGeometry(.05, h, .035), stone); m.position.set(Math.cos(a) * .17, h / 2, Math.sin(a) * .17); m.rotation.y = -a; m.castShadow = true; g.add(m); }
    if (!site.done) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.06, 0), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x4aa8ff, emissiveIntensity: 2.6, roughness: .25, metalness: .4 })); gem.position.y = .3; g.add(gem); g.userData.gem = gem; this.E.spinners.push(gem); }
    this.E.scene.add(g); this.models.set('s' + i, g);
  }
  placeFind(i) {
    this.placeSite(i);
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
    const S = this.S, sp = D.species.find(s => s.id === this.stage.sp) || D.species[D.species.length - 1];
    const gg = sp.g || { h: 80, lean: 6, leg: .47, arm: .42 };
    const look = { h: clamp(gg.h / 78, .6, 1.15), lean: gg.lean || 0, leg: gg.leg || .47, arm: gg.arm || .42, w: gg.w || 4.4, quad: !!gg.quad,
      fur: S.stage <= 2, brow: S.stage >= 3 && S.stage <= 5, tunic: S.stage >= 6, stage: S.stage, civ: S.stage >= 10 ? S.civ || null : null };
    const props = S.stage >= 7 ? ['basket', 'hoe', 'axe', 'bundle', null, null, S.stage >= 8 ? 'spear' : 'basket'] : S.stage >= 4 ? ['spear', 'spear', 'basket', null, gg.prop || 'fire'] : S.stage >= 2 ? ['stone', gg.prop || 'stone', null] : [null];
    const key = JSON.stringify(look) + this.cityIds().length;
    if (this.lookKey !== key) { this.people.forEach(p => this.E.scene.remove(p.g)); this.people = []; this.lookKey = key; }
    const want = Math.min(this.E.mobile ? 20 : 32, S.pop + 4), cities = this.cityIds().filter(i => this.viewLv(i) >= 1);
    while (this.people.length < want) {
      const k = this.people.length, rr = rng(k * 7919 + S.day * 13 + S.stage * 31 + 1);
      const g = buildPerson({ ...look, prop: props[(rr() * props.length) | 0] }, rr);
      const city = cities[k % cities.length], c = this.cityNav(city), speed = .19 + rr() * .07;
      let pt = null; for (let q = 0; q < 12 && !pt; q++) { const d = this.navDest(c, rr); if (this.walkable(d[0], d[1])) pt = d; }
      pt = pt || this.navPt(c, rr() * 6, c.plaza);
      g.position.set(pt[0], this.heightAt(pt[0], pt[1]), pt[1]); g.rotation.y = rr() * 6.28; g.userData.f = speed * 26;
      this.E.scene.add(g); this.people.push({ g, city, path: null, wait: rr() * 4, speed, ph: rr() * 20, mode: ['idle', 'talk', 'work', 'idle'][k % 4] });
    }
    while (this.people.length > want) this.E.scene.remove(this.people.pop().g);
  }
  cityInfo() { let c = CITY[0]; for (const x of CITY) if (this.S.stage >= x.st) c = x; return c; }
  buildCity(instant) {
    try { this._buildCity(instant); } catch (e) { console.warn('mesto', e); }
  }
  _buildCity(instant) {
    const k = this.S.stage, cl = this.viewLv(this.S.home), key = k + ':' + (this.S.civ || '') + ':' + this.E.tierKey + ':' + (cl > 1);
    if (this.cityKey === key) return; const first = this.cityKey == null; this.cityKey = key;
    const t = this.T[this.S.home], info = this.cityInfo(), W = this.world;
    if (this.city) { this.E.scene.remove(this.city); (this.cityEm || []).forEach(e => W.particles.remove(e)); }
    const g = new THREE.Group(); g.position.set(t.x, t.h, t.z); g.userData.type = 'city';
    const yAt = (x, z) => Math.max(0, W.heightAt(t.x + x, t.z + z)) - t.h;
    const core = buildModel(info.core, this.S.home * 31 + 7, { civ: this.S.civ || 'egi' });
    core.scale.setScalar(info.core === 'spomenik' ? .8 : info.core === 'gnezdo' ? 1.15 : .95); g.add(core);
    const ems = [];
    (core.userData.emit || []).forEach(e => { const p = e.p.clone().multiplyScalar(core.scale.x / 1.3).add(g.position); ems.push(W.particles.add(p, e.kind, e.rate)); });
    const n = !info.hut || cl >= 2 ? 0 : info.n != null ? info.n + (k >= 1 ? 1 : 0) : Math.min(this.E.tier.city || 6, 1 + Math.round(k * .75));
    const foot = [{ x: t.x, z: t.z, r: k >= 8 ? .42 : .3 }]; g.userData.foot = foot;
    for (let h = 0; h < n; h++) {
      const a = (Math.round(h * 6 / n) + .5) * Math.PI / 3, d = (k >= 8 ? .98 : .64) + (h % 2) * .04, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const hr = rng(this.S.home * 13 + h * 7), m = this.civSkin(k >= 8 ? house(kindFor(k, this.S.civ, hr), hr, k, this.S.civ) : buildModel(info.hut, this.S.home * 13 + h * 7, {})); m.scale.setScalar(k >= 8 ? 1.42 + (h % 3) * .06 : .56 + (h % 3) * .04);
      m.position.set(x, yAt(x, z), z); m.rotation.y = -a + Math.PI / 2; g.add(m);
      m.updateMatrixWorld(true); const bs = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); foot.push({ x: t.x + x, z: t.z + z, hx: bs.x / 2, hz: bs.z / 2, a: m.rotation.y });
    }
    if (info.wall && cl < 2) {
      const R = k >= 8 ? 1.36 : .86, stone = info.wall >= 2, segs = Math.round(Math.PI * 2 * R / (stone ? .135 : .09)), gate = Math.round(segs / 16);
      const geo = stone ? new THREE.BoxGeometry(.15, .16, .055) : new THREE.CylinderGeometry(.016, .02, .24, 5);
      const im = new THREE.InstancedMesh(geo, stone ? MAT.stone : MAT.wood, segs); const o = new THREE.Object3D(); let c = 0;
      for (let q = 0; q < segs; q++) { if (q < gate) continue; const a = q / segs * Math.PI * 2 + 1.2, x = Math.cos(a) * R, z = Math.sin(a) * R;
        o.position.set(x, yAt(x, z) + (stone ? .07 : .1), z); o.rotation.set(0, -a - Math.PI / 2, stone ? 0 : (Math.sin(q * 7.3) * .08)); o.scale.set(1, stone ? 1 : .85 + Math.abs(Math.sin(q * 3.1)) * .3, 1); o.updateMatrix(); im.setMatrixAt(c++, o.matrix); }
      im.count = c; im.castShadow = true; im.receiveShadow = true; g.add(im);
      if (stone) for (let q = 0; q < 4; q++) { const a = q / 4 * Math.PI * 2 + 1.2 + .4, x = Math.cos(a) * R, z = Math.sin(a) * R;
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(.065, .075, .34, 10), MAT.stone); tw.position.set(x, yAt(x, z) + .17, z); tw.castShadow = true; g.add(tw);
        const rf = new THREE.Mesh(new THREE.ConeGeometry(.085, .14, 10), MAT.thatchDark); rf.position.set(x, yAt(x, z) + .41, z); rf.castShadow = true; g.add(rf); }
    }
    if (k >= 7) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .9, 6), MAT.woodDark); pole.position.set(.32, .45, -.3); pole.castShadow = true; g.add(pole);
      const fg = new THREE.PlaneGeometry(.26, .16, 8, 2); fg.translate(.13, 0, 0);
      const flag = new THREE.Mesh(fg, this.mp ? new THREE.MeshStandardMaterial({ color: new THREE.Color(this.mp.colorHex(this.mp.me)), side: THREE.DoubleSide, roughness: .8 }) : MAT.cloth);
      flag.position.set(.32, .82, -.3); flag.castShadow = true; flag.userData.dyn = true; g.add(flag);
      const base = fg.attributes.position.array.slice();
      g.userData.flagTick = time => { const p = fg.attributes.position; for (let v = 0; v < p.count; v++) { const x = base[v * 3]; p.setZ(v, Math.sin(time * 5 - x * 22) * .03 * x / .26); } p.needsUpdate = true; };
    }
    g.userData.flicker = core.userData.flicker;
    g.userData.tick = time => { if (core.userData.tick) core.userData.tick(time); if (g.userData.flagTick) g.userData.flagTick(time); };
    this.syncGround();
    if (k >= 7) W.clearFlora(this.S.home, true, 1.9);
    W.clearFlora(this.S.home, false, 1.12);
    bake(g, true);
    this.E.scene.add(g); this.city = g; this.cityEm = ems; this.models.set('city', g);
    if (!instant && !first) { g.scale.setScalar(.01); this.E.tween(1.2, q => g.scale.setScalar(.01 + .99 * (1 - Math.pow(1 - q, 3)))); this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold'); }
  }
  updateBanner() {
    const el = this.banner; if (!el || !this.city) return;
    const t = this.T[this.S.home], v = this._bv || (this._bv = new THREE.Vector3());
    const now = performance.now(); if (!this._tsT || now - this._tsT > 900) { this._tsT = now; let b = 0; for (const q of ['.hud-top', '.goal']) { const e = $(q, this.ui); if (e) b = Math.max(b, e.getBoundingClientRect().bottom); } this._ts = b; }
    const inView = () => { const py = (-v.y * .5 + .5) * this.E.h; return v.z < 1 && Math.abs(v.x) < 1.1 && py - 46 > (this._ts || 0) && py < this.E.h - 96; };
    this.S.towns.forEach((x, k) => { const el2 = this._tb && this._tb[k]; if (!el2) return; const tt = this.T[x.i]; v.set(tt.x, tt.h + 1, tt.z).project(this.E.camera); el2.style.opacity = inView() ? '1' : '0'; el2.style.transform = `translate(${(v.x * .5 + .5) * this.E.w}px, ${(-v.y * .5 + .5) * this.E.h}px) translate(-50%, -100%)`; });
    if (this._ct && this.mp) { const cam = this.E.camera.position; for (const c of this._ct) { const p = this.mp.player(c.uid), tt = p && this.T[p.home ?? p.start]; if (!tt) continue;
      v.set(tt.x, Math.max(tt.h, 0) + 1.05, tt.z); const dd = v.distanceTo(cam); v.project(this.E.camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      if (on) { if (c.edge) { c.edge = false; c.el.classList.remove('is-edge'); } c.el.style.opacity = String(clamp(1.35 - dd / 70, .55, 1));
        c.el.style.transform = `translate(${(v.x * .5 + .5) * this.E.w}px, ${(-v.y * .5 + .5) * this.E.h}px) translate(-50%, -100%) scale(${clamp(1.25 - dd / 60, .72, 1)})`; }
      else {
        let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; }
        const mob = this.E.w < 700, mx = mob ? .8 : .9, myT = mob ? .66 : .78, myB = mob ? .52 : .7, k = Math.max(Math.abs(x) / mx, y > 0 ? y / myT : -y / myB, 1e-4); x /= k; y /= k;
        if (!c.edge) { c.edge = true; c.el.classList.add('is-edge'); }
        c.el.style.opacity = '.92'; c.el.style.setProperty('--ang', Math.atan2(-y * this.E.h, x * this.E.w) + 'rad');
        c.el.style.transform = `translate(${(x * .5 + .5) * this.E.w}px, ${(-y * .5 + .5) * this.E.h}px) translate(-50%, -50%)`;
      }
      c.el.style.pointerEvents = 'auto'; } }
    v.set(t.x, t.h + 1.25, t.z).project(this.E.camera);
    const vis = inView();
    el.style.opacity = vis ? '1' : '0'; el.style.pointerEvents = vis ? '' : 'none';
    el.style.transform = `translate(${(v.x * .5 + .5) * this.E.w}px, ${(-v.y * .5 + .5) * this.E.h}px) translate(-50%, -100%)`;
  }
  renderBanner() {
    if (!this.banner) return;
    const info = this.cityInfo(), km = this.kMult();
    this.banner.innerHTML = `<i class="cityb__pop">${this.S.pop}</i><span><b>${esc(this.capName())}</b><em>${this.cityLv(this.S.home) > 1 ? esc(CITY_LV[this.cityLv(this.S.home) - 1].name) + ' · ' : ''}${ICON_K}×${fmt(km.all)} · ${ic('z')}+${fmt(Math.floor(this.production() * (this.S.harvest || 1)))}</em></span>${this.S.gold > 0 ? '<i class="cityb__gold">Golden age</i>' : ''}`;
  }
  paintMap(bx, N, labels) {
    const T = this.T, mp = this.mp, { a, s } = this._mb, P = v => (v - a) / s * N, r = N / s * 1.02;
    bx.clearRect(0, 0, N, N);
    const rev = new Set(this.S.rev), own = new Set(this.S.own);
    for (const t of T) {
      const x = P(t.x), y = P(t.z);
      bx.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; bx[k ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } bx.closePath();
      const o = mp && mp.owner(t.i), other = o && o !== mp.me;
      if (!rev.has(t.i)) { bx.fillStyle = labels ? 'rgba(200,205,210,.13)' : 'rgba(200,205,210,.18)'; bx.fill(); if (other) { bx.fillStyle = mp.colorHex(o) + '55'; bx.fill(); } continue; }
      bx.fillStyle = '#' + BIOMES[t.b].col.toString(16).padStart(6, '0'); bx.fill();
      if (own.has(t.i) || other) { bx.fillStyle = own.has(t.i) ? 'rgba(246,220,150,.38)' : mp.colorHex(o) + '77'; bx.fill(); }
    }
    const dot = (t, col, rad, ring) => { bx.fillStyle = col; bx.beginPath(); bx.arc(P(t.x), P(t.z), rad, 0, 7); bx.fill(); bx.strokeStyle = ring; bx.lineWidth = labels ? 2 : 1.2; bx.stroke(); };
    const label = (t, txt, col, dy = -1) => { bx.font = `600 ${Math.round(N / 52)}px Inter, system-ui, sans-serif`; bx.textAlign = 'center'; bx.lineWidth = 4; bx.strokeStyle = 'rgba(6,12,18,.85)'; const y = P(t.z) + dy * N / 34; bx.strokeText(txt, P(t.x), y); bx.fillStyle = col; bx.fillText(txt, P(t.x), y); };
    (this.S.sites || []).forEach(x => { if (x.done || !rev.has(x.i)) return; const t = T[x.i]; dot(t, '#9fd8ff', Math.max(1.6, r * .7), 'rgba(10,18,26,.8)'); if (labels) label(t, STAGES[x.st].name, '#bfe6ff', .9); });
    if (mp) for (const [u, p] of Object.entries(mp.room.players)) { if (u === mp.me) continue; const t = T[p.home ?? p.start]; if (!t) continue; dot(t, mp.colorHex(u), Math.max(2.5, r * (labels ? 1.4 : 1.1)), 'rgba(10,18,26,.9)'); if (labels) label(t, p.name, mp.colorHex(u)); }
    const h = T[this.S.home]; dot(h, '#fff3cf', Math.max(3, r * (labels ? 1.5 : 1.1)), '#8f6a1c'); if (labels) { label(h, this.capName() + ' (you)', '#ffe7a8'); this.S.towns.forEach(x => { const tt = T[x.i]; if (tt) { dot(tt, '#ffe7a8', Math.max(2, r * (labels ? 1.1 : .8)), '#8f6a1c'); label(tt, x.name, '#f2dfb0'); } }); }
  }
  worldMap() {
    const N = 1024;
    return this.modal((box, close) => {
      const mp = this.mp, ps = mp ? Object.entries(mp.room.players).filter(([u]) => u !== mp.me) : [];
      box.innerHTML = `<div class="vad wmap"><div class="menu__h"><div><span class="kick">${mp && mp.world ? 'Shared world · ' + esc(mp.code) : 'Your world'}</span><h2>Map</h2></div><button class="ibtn" data-z="x" aria-label="Close">${ic('x')}</button></div>
        <canvas width="${N}" height="${N}"></canvas>
        <p class="vad__note">Tap anywhere and the camera takes you there. Grey areas are unexplored, blue dots are dig sites for expeditions.</p>
        ${ps.length ? `<div class="wl">${ps.map(([u, p]) => `<button class="wl__p" data-z="${esc(u)}" style="--c:${mp.colorHex(u)}"><i></i>${esc(p.name)}<em>${esc((STAGES[p.stage] || STAGES[0]).name)}</em></button>`).join('')}</div>` : ''}</div>`;
      const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
      this.paintMap(ctx, N, true);
      const c = this.E.controls.target, { a, s } = this._mb, P = v => (v - a) / s * N, r = N / s * 1.02, vw = this.map.big ? 9 : 6.4, vh = this.map.big ? 6.2 : 4.4;
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.strokeRect(P(c.x) - r * vw / 2, P(c.z) - r * vh / 2, r * vw, r * vh);
      cv.onclick = e => { const b = cv.getBoundingClientRect(), x = a + (e.clientX - b.left) / b.width * s, z = a + (e.clientY - b.top) / b.height * s; let best = null, bd = 1e9; for (const t of this.T) { const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; best = t; } } close(0); if (best) setTimeout(() => this.E.focus(best), 250); };
      box.onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; const z = b.dataset.z; if (z === 'x') { close(0); return; } const p = mp && mp.player(z); close(0); if (p) setTimeout(() => this.select(p.home ?? p.start), 300); };
    }, 'wmap');
  }
  drawMini() {
    const cv = this.mini; if (!cv) return;
    const ctx = cv.getContext('2d'), N = cv.width, T = this.T, mp = this.mp;
    if (!this._mb) { let a = 1e9, b = -1e9; T.forEach(t => { a = Math.min(a, t.x, t.z); b = Math.max(b, t.x, t.z); }); this._mb = { a: a - 1, s: (b - a + 2) }; }
    const { a, s } = this._mb, P = v => (v - a) / s * N, r = N / s * 1.02;
    let hk = 0; if (mp) for (const p of Object.values(mp.room.players)) hk += (p.home ?? p.start ?? 0) * 7 + 1;
    const key = this.S.rev.length + '|' + this.S.own.length + '|' + (mp ? Object.keys(mp.room.claims).length : 0) + '|' + this.S.home + '|' + hk + '|' + (this.S.sites || []).filter(x => x.done).length;
    if (this._miniKey !== key || !this._miniBase) {
      this._miniKey = key;
      const base = this._miniBase || (this._miniBase = document.createElement('canvas')); base.width = base.height = N;
      this.paintMap(base.getContext('2d'), N, false);
    }
    ctx.clearRect(0, 0, N, N); ctx.drawImage(this._miniBase, 0, 0);
    const c = this.E.controls.target, vw = this.map.big ? 9 : 6.4, vh = this.map.big ? 6.2 : 4.4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(P(c.x) - r * vw / 2, P(c.z) - r * vh / 2, r * vw, r * vh);
  }
  homeTile() { const i = Object.keys(this.S.bld).find(k => this.S.bld[k] === 'tabor'); return this.T[i != null ? +i : (this.S.home ?? this.map.start)]; }
  plazaR(i) { const k = this.S.stage; return i === this.S.home ? (k >= 10 ? .98 : k >= 8 ? .84 : .72) : (k >= 8 ? .7 : .62); }
  walkable(x, z) { const u = this.tileAt(x, z); return !!u && BIOMES[u.b].land && this.heightAt(x, z) > .03; }
  cityNav(i) { const t = this.T[i], L = Math.max(1, this.viewLv(i)), gR = groundR(L); return { i, x: t.x, z: t.z, L, gR, roads: L >= 2, plaza: this.plazaR(i) }; }
  navPt(c, k, r) { const a = k * Math.PI / 3; return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; }
  navDest(c, rnd = Math.random) {
    const q = rnd();
    if (!c.roads) return this.navPt(c, rnd() * 6, c.plaza + rnd() * .3);
    if (q < .55) { const k = (rnd() * 6) | 0, r = c.plaza + .15 + rnd() * Math.max(.1, c.gR * .9 - c.plaza - .15); return [...this.navPt(c, k, r), k, r, 0]; }
    if (q < .82 || this.S.stage < 7) return [...this.navPt(c, rnd() * 6, c.plaza), null, c.plaza, 0];
    const k = (rnd() * 6) | 0, r = c.gR + .45 + rnd() * .55; return [...this.navPt(c, k, r), k, r, 1];
  }
  planPath(p) {
    const c = this.cityNav(p.city), pos = p.g.position, dx = pos.x - c.x, dz = pos.z - c.z, r0 = Math.hypot(dx, dz), k0 = Math.atan2(dz, dx) / (Math.PI / 3);
    const d = this.navDest(c), pts = [], arc = (ka, kb, r) => { let dk = kb - ka; dk = ((dk % 6) + 9) % 6 - 3; const n = Math.max(1, Math.ceil(Math.abs(dk) * 4)); for (let s = 1; s <= n; s++) pts.push(this.navPt(c, ka + dk * s / n, r)); };
    const kT = d[2] != null ? d[2] : Math.atan2(d[1] - c.z, d[0] - c.x) / (Math.PI / 3), rT = d[3] ?? Math.hypot(d[0] - c.x, d[1] - c.z);
    if (c.roads) {
      const kr = Math.round(k0), onRoad = Math.abs(Math.sin((k0 - kr) * Math.PI / 3) * r0) < .06, sameRoad = d[2] != null && d[2] === kr;
      if (!onRoad && r0 > c.plaza + .1) pts.push(this.navPt(c, kr, r0));
      if (sameRoad) pts.push([d[0], d[1]]);
      else { pts.push(this.navPt(c, onRoad || r0 > c.plaza + .1 ? kr : k0, Math.max(c.plaza, Math.min(r0, c.plaza)))); arc(onRoad || r0 > c.plaza + .1 ? kr : k0, d[2] != null ? d[2] : kT, c.plaza); pts.push([d[0], d[1]]); }
    } else {
      const rr = c.plaza + .06; pts.push(this.navPt(c, k0, Math.max(r0, rr))); arc(k0, kT, rr); pts.push([d[0], d[1]]);
    }
    let prev = [pos.x, pos.z];
    for (const pt of pts) { for (let s = 1; s <= 4; s++) { const x = prev[0] + (pt[0] - prev[0]) * s / 4, z = prev[1] + (pt[1] - prev[1]) * s / 4; if (!this.walkable(x, z)) return false; } prev = pt; }
    if (this.inFoot(d[0], d[1], .05)) return false;
    p.path = pts; p.field = !!d[4]; return true;
  }
  collectFoot() {
    const F = [], add = (list, ox = 0, oz = 0) => { for (const o of list || []) F.push({ ...o, x: o.x + ox, z: o.z + oz, R: o.r != null ? o.r : Math.hypot(o.hx, o.hz) }); };
    for (const d of this.districts.values()) add(d.g.userData.foot);
    if (this.city) add(this.city.userData.foot);
    const RB = { polje: 0, kanal: 0, naselje: 0, tabor: 0 };
    for (const [i, m] of this.models) { if (!m) continue; if (m.userData.foot) { add(m.userData.foot); continue; }
      const b = this.S.bld[i]; if (!b || RB[b] === 0 || i === this.S.home) continue; const u = this.T[i]; F.push({ x: u.x, z: u.z, r: .34, R: .34 }); }
    this._foot = F;
  }
  inFoot(x, z, pad = .03) {
    for (const o of this._foot || []) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > (o.R + pad) ** 2) continue;
      if (o.r != null) return true; const c = Math.cos(o.a), s = Math.sin(o.a); if (Math.abs(dx * c - dz * s) < o.hx + pad && Math.abs(dx * s + dz * c) < o.hz + pad) return true; }
    return false;
  }
  pushOut(pos, pad = .03) {
    let hit = false;
    for (const o of this._foot || []) { const dx = pos.x - o.x, dz = pos.z - o.z; if (dx * dx + dz * dz > (o.R + pad) ** 2) continue;
      if (o.r != null) { const d = Math.hypot(dx, dz), m = o.r + pad; if (d < m) { const k = d > 1e-5 ? m / d : 0; pos.x = o.x + (d > 1e-5 ? dx * k : m); pos.z = o.z + dz * k; hit = true; } continue; }
      const c = Math.cos(o.a), s = Math.sin(o.a), u = dx * c - dz * s, v = dx * s + dz * c, ex = o.hx + pad, ez = o.hz + pad;
      if (Math.abs(u) < ex && Math.abs(v) < ez) { let nu = u, nv = v; if (ex - Math.abs(u) < ez - Math.abs(v)) nu = (u < 0 ? -1 : 1) * ex; else nv = (v < 0 ? -1 : 1) * ez;
        pos.x = o.x + nu * c + nv * s; pos.z = o.z - nu * s + nv * c; hit = true; } }
    return hit;
  }
  updatePeople(dt, t) {
    this.updateBanner(); this._mt = (this._mt || 0) + dt; if (this._mt > .4) { this._mt = 0; this.drawMini(); }
    this._ft = (this._ft ?? 9) + dt; if (this._ft > 2) { this._ft = 0; this.collectFoot(); }
    const cs = this.cityIds(), st = this.S.stage, cam = this.E.camera.position;
    const tg = this.E.controls ? this.E.controls.target : cam, pS = clamp(.92 + Math.hypot(cam.x - tg.x, cam.y - tg.y, cam.z - tg.z) * .045, 1, 1.38);
    for (const p of this.people) {
      const pos = p.g.position; if (p.g.scale.x !== pS) p.g.scale.setScalar(pS);
      if (!cs.includes(p.city)) p.city = cs[0];
      const far = (pos.x - cam.x) ** 2 + (pos.z - cam.z) ** 2 > 900;
      if (!p.path) {
        p.wait -= dt;
        if (p.wait <= 0) { let ok = false; for (let q = 0; q < 4 && !ok; q++) ok = this.planPath(p); if (!ok) p.wait = 1 + Math.random() * 2; }
        if (!far) animatePerson(p.g, t + p.ph, false, p.mode);
        continue;
      }
      const tg = p.path[0], dx = tg[0] - pos.x, dz = tg[1] - pos.z, d = Math.hypot(dx, dz);
      if (d < .03) { p.path.shift();
        if (!p.path.length) { p.path = null; p.wait = 2.5 + Math.random() * 6;
          p.mode = p.field ? 'work' : ['idle', 'idle', 'talk', 'talk', st >= 2 ? 'hammer' : 'work'][(Math.random() * 5) | 0];
          if (p.mode !== 'idle') p.g.rotation.y += (Math.random() < .5 ? 1 : -1) * Math.PI / 2; }
        continue; }
      const step = Math.min(d, p.speed * dt);
      pos.x += dx / d * step; pos.z += dz / d * step;
      if (this.pushOut(pos)) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 1.2) { p.stuck = 0; p.path = null; p.wait = .4; } } else p.stuck = 0;
      pos.y += (this.heightAt(pos.x, pos.z) - pos.y) * Math.min(1, dt * 12);
      let da = Math.atan2(dx, dz) - p.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); p.g.rotation.y += da * Math.min(1, dt * 8);
      if (!far) animatePerson(p.g, t + p.ph, true);
    }
  }
  heightAt(x, z) { return Math.max(0, this.world.heightAt(x, z)); }

  otherOwns(i) { return !!(this.mp && this.mp.owner(i) && this.mp.owner(i) !== this.mp.me); }
  applyOthers() {
    const mp = this.mp, R = mp.room;
    for (const [i, uid] of Object.entries(R.claims)) { if (uid !== mp.me) this.world.setOwn(+i, mp.colorVal(uid)); }
    for (const [i, d] of Object.entries(R.blds)) if (d.uid !== mp.me && d.b !== 'tabor') this.placeModel(+i, d.b, true, d.civ, true);
    this.otherCities();
    this.updateTargets();
  }
  otherCities() {
    const mp = this.mp; if (!mp) return;
    for (const [uid, p] of Object.entries(mp.room.players)) {
      if (uid === mp.me) continue;
      const home = p.home ?? p.start; if (home == null || !this.T[home]) continue;
      this.placeRival({ id: 'p' + uid, home, stage: p.stage || 0, hex: mp.colorHex(uid) }, false);
      [home, ...this.T[home].nb].forEach(j => this.world.peek(j));
    }
    this.otherDistricts(); this.syncGround();
    this.renderCivTags();
  }
  otherDistricts() {
    const mp = this.mp; if (!mp) return; this.districts = this.districts || new Map();
    const want = new Set(), R = mp.room, dens = this.E.mobile ? .4 : .65;
    for (const [uid, p] of Object.entries(R.players)) {
      if (uid === mp.me || !Array.isArray(p.cities)) continue;
      const ids = p.cities.map(c => c[0]).filter(i => this.T[i] && this.viewLv(i) >= 1);
      const bt = Object.entries(R.blds).filter(([j, d]) => d.uid === uid && !ids.includes(+j)).map(([j]) => this.T[+j]).filter(Boolean);
      this.flattenAt(p.cities.map(c => c[0]).filter(i => this.T[i] && this.viewLv(i) >= 1).map(i => ['o' + i, this.T[i].x, this.T[i].z, groundR(Math.max(1, this.viewLv(i))) * 1.02]));
      for (const [i] of p.cities) {
        const t = this.T[i], L = t ? this.viewLv(i) : 0; if (!t || L < 2) continue;
        const k = 'o' + uid + ':' + i, key = [L, p.stage || 0, p.civ || '', this.E.tierKey, bt.length].join(':'); want.add(k);
        const old = this.districts.get(k); if (old && old.key === key) continue; if (old) this.dropDistrict(old);
        const ok = (x, z) => { const u = this.tileAt(x, z); if (!u || R.claims[u.i] !== uid || !BIOMES[u.b].land) return false;
          let best = 1e9, bi = -1; for (const j of ids) { const c = this.T[j], d = Math.hypot(c.x - x, c.z - z); if (d < best) { best = d; bi = j; } }
          return bi === i; };
        const obst = bt.map(b => ({ x: b.x, z: b.z, r: .5 }));
        const gr = groundR(L); this.world.clearDisk(t.x, t.z, gr * 1.02, true);
        const g = buildDistrict({ cx: t.x, cz: t.z, L, stage: p.stage || 0, civ: p.civ, seed: i * 131 + L * 17, ok, obst, plaza: 1.05, h: (x, z) => this.heightAt(x, z), dens, smokeMax: 2, clear: (x, z, r) => this.world.clearAt(x, z, r, false) });
        this.E.scene.add(g); this.districts.set(k, { g, key, other: true, em: (g.userData.smoke || []).map(p => this.world.particles.add(p, 'smoke', .4)) });
      }
    }
    for (const [k, d] of this.districts) if (d.other && !want.has(k)) { this.dropDistrict(d); this.districts.delete(k); }
  }
  renderCivTags() {
    const box = $('.civtags', this.ui); if (!box || !this.mp) return;
    const mp = this.mp, list = Object.entries(mp.room.players).filter(([u, p]) => u !== mp.me && (p.home ?? p.start) != null);
    box.innerHTML = list.map(([uid, p]) => `<button class="ctag${p.online ? ' is-on' : ''}" data-a="civ" data-u="${esc(uid)}" style="--c:${mp.colorHex(uid)}"><i></i><span><b>${esc(p.name)}</b><em>${esc((STAGES[p.stage] || STAGES[0]).name)}${p.civ && CIVS[p.civ] ? ' · ' + esc(CIVS[p.civ].name) : ''}</em></span></button>`).join('');
    this._ct = [...box.querySelectorAll('.ctag')].map(el => ({ el, uid: el.dataset.u }));
  }
  bindMP() {
    const mp = this.mp; if (!mp) return;
    mp.on('claims', m => { m.list.forEach(i => this.world.setOwn(i, mp.colorVal(m.uid))); this._miniKey = null; this.updateTargets(); if (this.sel != null) this.renderPanel(); });
    mp.on('build', m => { if (m.b === 'tabor') return; this.placeModel(m.i, m.b, !this.S.rev.includes(m.i), m.civ, true); const p = mp.room.players[m.uid]; if (p && this.S.rev.includes(m.i)) this.toast(`${p.name} built: ${BUILD[m.b].name}.`); });
    mp.on('players', () => { this.renderBoard(); this.otherCities(); });
    mp.on('resync', () => { this.applyOthers(); this.renderBoard(); });
    mp.on('duel', m => { if (m.to !== mp.me) return; this.toast(m.win ? `${m.name} beat you in a knowledge contest (${m.a} : ${m.b}). Pay them back tomorrow.` : `${m.name} challenged you to a knowledge contest and lost (${m.a} : ${m.b}).`); });
    mp.on('winner', w => { if (w.uid === mp.me) this.victory(); else this.modal((box, close) => { box.innerHTML = `<div class="era"><span class="kick">${mp.world ? 'Shared world' : 'Shared island'} · ${esc(mp.code)}</span><h2>${esc(w.name)} has won.</h2><p>The clan of player ${esc(w.name)} was the first to build the Tower of Time. You can keep playing and reinforce the material.</p><button class="gbtn gbtn--gold">Continue</button></div>`; box.querySelector('button').onclick = () => close(1); }, 'era'); });
    mp.on('offline', () => this.toast(mp.world ? 'The connection to the shared world was lost. Reconnecting …' : 'Connection to the shared island was lost. Reconnecting …'));
    this.renderBoard();
  }
  renderBoard() {
    const mp = this.mp, el = this.ui.querySelector('.board'); if (!mp || !el) return;
    const ps = Object.entries(mp.room.players).sort((a, b) => (b[1].score || 0) - (a[1].score || 0));
    const on = ps.filter(([, p]) => p.online).length, max = mp.room.max || (mp.world ? 12 : 4);
    el.innerHTML = `<button class="board__h" data-a="world"><span class="kick">${ps.length}/${max} clans · ${on} online</span><b>${esc(mp.code)}</b></button>` + ps.slice(0, 6).map(([uid, p]) => `<button class="board__p${p.online ? '' : ' is-off'}" data-a="civ" data-u="${esc(uid)}"><i style="background:${mp.colorHex(uid)}"></i><span>${esc(p.name)}${uid === mp.me ? ' (you)' : ''}</span><em>${esc((STAGES[p.stage] || STAGES[0]).name)}</em></button>`).join('') + (ps.length > 6 ? `<button class="board__more" data-a="world">more ${ps.length - 6} ${sl(ps.length - 6, 'clan', 'clans', 'clans', 'clans')}</button>` : '');
  }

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
    if (!own && near2 && (!rev || t.nb.some(j => !S.rev.includes(j)))) out.push({ id: 'explore', label: 'Explore', icon: 'eye', cost: { z: 1 }, desc: 'Scouts reveal the tile and its surroundings.', eff: this.sharp() ? 'You practised today: scouts reach two rings far' : 'One ring · two after 5 correct answers today' });
    const rv = this.rivalAt(i);
    if (rv && rev) {
      const adj = S.own.some(j => hexDist(this.T[j], t) <= 1);
      out.push({ id: 'duel', label: 'Knowledge contest', icon: 'trophy', cost: {}, r: rv, desc: '5 questions against their knowledge', eff: rv.duel === S.day ? 'Already done today' : 'Victory: +3 knowledge and 5 days of peace', why: rv.duel === S.day ? 'You already competed with this people today.' : '' });
      out.push({ id: 'attack', label: i === rv.home ? `Attack the capital (${rv.name})` : 'Attack the tile', icon: 'sword', cost: { z: 2 }, r: rv, desc: 'A battle of knowledge', eff: `Your army ${S.army} · theirs ${Math.floor(rv.army)} · every correct answer counts double`, why: !adj ? 'You can only attack a tile on your border.' : S.army < 1 ? 'First train warriors in the capital.' : '' });
      return out;
    }
    if (!rev && !S.own.some(j => hexDist(this.T[j], t) <= 1)) { const d = Math.min(...S.own.map(j => hexDist(this.T[j], t)));
      out.push({ id: 'scout', label: 'Send scouts', icon: 'scout', cost: { z: Math.min(6, 1 + Math.ceil(d / 3)) }, desc: 'An expedition into the unknown, with no distance limit', eff: `Distance ${d} · ${this.sharp() ? 'you practised today: view 3' : 'view 2, 3 after 5 correct answers today'}` }); }
    const site = (S.sites || []).find(x => x.i === i && !x.done);
    if (site && rev) { const lock = site.st > S.stage, today = site.day === dayKey();
      out.push({ id: 'site', label: `Expedition to the dig site: ${STAGES[site.st].name}`, icon: 'museum', cost: lock || today ? {} : { z: 2 }, site, desc: '3 questions about this age’s material', eff: 'At least 2 correct: +3 knowledge, +6 supplies and a look around', why: lock ? `The dig site opens in the age: ${STAGES[site.st].name}.` : today ? 'You already tried here today. Come back tomorrow.' : '' }); }
    if (this.otherOwns(i)) { const uid = this.mp.owner(i), p = this.mp.player(uid), done = (S.duels || {})[uid] === dayKey();
      if (p) out.push({ id: 'pduel', label: `Knowledge contest with the clan ${p.name}`, icon: 'trophy', cost: {}, uid, desc: '5 questions: who knows more?', eff: done ? 'Already done today' : 'Win: +3 knowledge · the other player sees the result too', why: done ? 'You already competed with this clan today.' : '' });
      return out; }
    if (!own && rev && land && nearOwn) { const c = 2 + Math.floor(S.own.length / 8); out.push({ id: 'settle', label: 'Claim territory', icon: 'flag', cost: { z: c }, desc: `The tile becomes part of the clan’s territory: +${fmt((BIOME_Z[t.b] || 1) * .5)} supplies per day.`, eff: `+${fmt((BIOME_Z[t.b] || 1) * .5)} supplies per day${this.sharp() ? ' · you practised today: half the price back' : ''}` }); }
    const bt = S.bld[i];
    if (own && bt && bt !== 'tabor' && bt !== 'naselje' && this.lvl(i) < 3) { const L = this.lvl(i), base = BUILD[bt].cost || {}, f = L === 1 ? 1.5 : 2.5;
      out.push({ id: 'upgrade', label: `Upgrade to level ${L + 1}`, icon: 'spark', cost: { z: Math.ceil((base.z || 3) * f) + 2, k: Math.ceil((base.k || 2) * f) }, desc: `Building effect ×${L === 1 ? '1,5' : '2'}.`, eff: `Level ${L + 1}: effect ×${L === 1 ? '1,5' : '2'}`, why: this.forgot(bt) ? 'First review this building’s concept in Practice.' : '' }); }
    if (own && bt && bt !== 'tabor' && bt !== 'naselje' && i !== S.home && !this.mp) { const back = Math.floor((BUILD[bt].cost.z || 0) * this.mult(i) / 2);
      out.push({ id: 'demolish', label: 'Replace building', icon: 'redo', cost: {}, back, desc: 'Tears the building down, returns half the supplies, then you choose a new one.', eff: `Returns ${back} supplies · then choose a new building` }); }
    if ((own || rev) && land && !bt && S.stage >= 2 && i !== S.home && !this.canFound(i)) { const d = this.nearestCity(i); out.push({ id: 'found', label: 'Found a town', icon: 'city', cost: this.foundCost(), why: `Too close to another town: ${d} ${sl(d, 'tile', 'tiles', 'tiles', 'tiles')}, at least ${this.foundMin()}.`, desc: 'Towns must be far enough apart.' }); }
    if ((own || rev) && land && !bt && this.canFound(i)) out.push({ id: 'found', label: 'Found a town', icon: 'city', cost: this.foundCost(), desc: own ? 'New town: +3 space, +2 supplies per day and territory around it. You can grow it later.' : 'New town outside your territory: the tile and the ring around it become yours, +3 space, +2 supplies per day. You can grow it later.', eff: `${this.townName(t)} · +3 housing · +2 supplies per day · surrounding territory` });
    const isCity = own && (i === S.home || S.towns.some(x => x.i === i));
    if (isCity && this.cityLv(i) < CITY_LV.length) { const L = this.cityLv(i), nx = CITY_LV[L], cur = CITY_LV[L - 1], lock = S.stage < nx.st, blk = nx.r > cur.r ? this.growBlock(i, nx.r) : null;
      out.push({ id: 'expand', label: `Grow into ${nx.name.toLowerCase()}`, icon: 'city', cost: this.expandCost(i), why: lock ? `Opens in the age: ${STAGES[nx.st].name}.` : blk ? `No room to grow: ${blk.name} is ${blk.d} ${sl(blk.d, 'tile', 'tiles', 'tiles', 'tiles')} away, radius ${nx.r} needs ${blk.need}.` : '',
        desc: `The town grows into ${nx.name.toLowerCase()}: radius ${nx.r}, +${nx.cap - cur.cap} space, +${fmt(nx.z - cur.z)} supplies per day.`,
        eff: `${nx.name} · radius ${nx.r} · +${nx.cap - cur.cap} space · +${fmt(nx.z - cur.z)} supplies · new houses${nx.r > cur.r ? ' and territory' : ''}` }); }
    if (isCity) { const fp = this.freeParcel(i); if (fp) out.push({ id: 'cgo', label: 'Build in town', icon: 'hammer', cost: {}, j: fp.i, desc: 'Picks a free plot in the town where you place a new building.', eff: `Free plot: ${BIOMES[fp.b].name.toLowerCase()} · pick a building` }); }
    if (own && i === S.home) out.push({ id: 'recruit', label: S.stage >= 7 ? 'Train soldiers' : S.stage >= 4 ? 'Train spear hunters' : 'Gather the strongest of the clan', icon: 'sword', cost: { z: 5, k: 2 }, desc: 'If you practised today (5 correct), +2 warriors, otherwise +1', eff: `Warriors: ${S.army} · ${this.sharp() ? 'you practised today: +2' : '+1, +2 after 5 correct answers today'}` });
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
    const parts = []; if (b.cap) parts.push(`+${b.cap} space`);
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
        const far = this.sharp(), ring = [i, ...t.nb, ...(far ? t.nb.flatMap(j => this.T[j].nb) : [])];
        ring.forEach(j => { if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); this.placeFind(j); } });
        this.E.sfx('reveal');
        if (far) this.toast('Your clan practised today, so the scouts went further.');
        this.checkDiscover();
        if (ring.some(j => S.finds[j] != null && !S.dug.includes(j))) this.toast('The scouts saw a golden glint: a find to excavate.');
      } else if (a.id === 'settle') {
        if (this.mp) { const ok = await this.mp.claim([i]); if (!ok.includes(i)) { this.toast('Another clan has just claimed this territory.'); this.applyOthers(); return; } }
        this.pay(a.cost);
        if (this.sharp()) this.gain({ z: Math.ceil(a.cost.z / 2) }, t, 'half the price back because you practised today');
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
      } else if (a.id === 'pduel') { this.busy = false; await this.duelPlayer(a.uid);
      } else if (a.id === 'site') { this.busy = false; await this.expedition(a.site);
      } else if (a.id === 'recruit') {
        this.pay(a.cost);
        S.army += this.sharp() ? 2 : 1; this.toast(`Army: ${S.army} ${sl(S.army, 'warrior', 'warriors', 'warriors', 'warriors')}.`); this.E.sfx('build');
      } else if (a.id === 'upgrade') {
        const b = BUILD[S.bld[i]];
        if (this.forgot(S.bld[i])) { this.toast('This building’s concept is due for review. Review it first, then upgrade.'); return; }
        this.pay(a.cost); S.lvl[i] = this.lvl(i) + 1;
        this.rebuildAt(i); this.E.sfx('build'); this.toast(`${b.name} is now level ${S.lvl[i]}.`);
      } else if (a.id === 'found') {
        if (!S.own.includes(i)) { const got = this.mp ? await this.mp.claim([i]) : [i];
          if (!got.includes(i)) { this.toast('Another clan took this tile in the meantime.'); return; }
          S.own.push(i); this.world.setOwn(i, 1); }
        this.pay(a.cost);
        const name = this.townName(t); S.towns.push({ i, name, day: S.day }); S.clv[i] = 1; S.bld[i] = 'naselje'; setTimeout(() => this.syncBoats(), 0);
        if (this.mp) this.mp.build(i, 'naselje', null);
        this.placeModel(i, 'naselje', false);
        const ring = t.nb.filter(j => BIOMES[this.T[j].b].land && !S.own.includes(j) && !this.otherOwns(j));
        const ok = this.mp ? await this.mp.claim(ring) : ring;
        ok.forEach(j => { S.own.push(j); this.world.setOwn(j, 1); if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); } });
        this.renderTownBanners(); this.syncGround(); this.syncPeople(); this.toast(`You founded the town ${name}. +3 space, +2 supplies per day, ${ok.length} new territory tiles. You can grow it later.`);
      } else if (a.id === 'expand') {
        await this.expandCity(i, a.cost);
      } else if (a.id === 'cgo') {
        this.busy = false; this.select(a.j); this.toast('A free plot in the town. Pick a building.'); return;
      } else if (a.id === 'talk') {
        S.talk = S.day;
        const ids = buildQueue(this.stageCards().length ? this.stageCards() : this.unlocked(), 4, { fresh: this.stageCards(), newMax: 2 });
        await this.learn(ids, { kicker: S.stage >= 3 ? 'Talk by the fire' : 'Talk with the elders', title: this.stage.name });
      } else if (a.id === 'dig') {
        await this.dig(i);
      } else if (a.id === 'build') {
        const b = BUILD[a.b];
        if (this.mp && !(await this.mp.build(i, a.b, S.civ))) { this.toast('Construction failed. The tile is no longer yours.'); return; }
        this.pay(a.cost);
        S.bld[i] = a.b; this.placeModel(i, a.b, false); this.E.sfx('build');
        if (b.win) { S.won = true; this.save(); this.renderHUD(); setTimeout(() => this.victory(), 1200); }
      }
    } finally { this.busy = false; }
    this.buildDistricts(true); this.updateTargets(); this.save(); this.renderHUD(); if (this.sel != null) this.renderPanel();
  }
  async expandCity(i, cost) {
    const S = this.S, t = this.T[i], L = this.cityLv(i), nx = CITY_LV[L], name = this.cityName(i);
    this.pay(cost); S.clv[i] = L + 1;
    const ring = this.T.filter(u => hexDist(u, t) <= nx.r && BIOMES[u.b].land && !S.own.includes(u.i) && !this.otherOwns(u.i)).map(u => u.i);
    const ok = ring.length ? (this.mp ? await this.mp.claim(ring) : ring) : [];
    ok.forEach(j => { S.own.push(j); this.world.setOwn(j, 1); if (!S.rev.includes(j)) { S.rev.push(j); this.world.reveal(j); this.placeFind(j); } });
    if (i !== S.home) { const m = this.models.get(i); if (m) { this.E.scene.remove(m); this.models.delete(i); (this.emitters.get(i) || []).forEach(e => this.world.particles.remove(e)); this.emitters.delete(i); } this.placeModel(i, 'naselje', true); }
    else { this.cityKey = null; this.buildCity(true); }
    this.buildDistricts(false); this.renderTownBanners(); this.syncPeople(); this.E.sfx('build');
    this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold');
    this.toast(`${name} is now ${nx.name.toLowerCase()}. +${nx.cap - CITY_LV[L - 1].cap} space, +${fmt(nx.z - CITY_LV[L - 1].z)} supplies per day${ok.length ? `, ${ok.length} new tiles` : ''}.`);
  }
  citiesList() {
    const S = this.S;
    this.modal((box, close) => {
      const rows = this.cityIds().map(i => { const L = this.cityLv(i), c = CITY_LV[L - 1], nx = CITY_LV[L], area = this.T.filter(u => hexDist(u, this.T[i]) <= c.r && S.own.includes(u.i)).length;
        return `<button class="mode${i === S.home ? ' is-cur' : ''}" data-x="${i}"><span class="mode__i">${ic(i === S.home ? 'home' : 'city')}</span><span class="mode__t"><b>${esc(this.cityName(i))}</b><small>${esc(c.name)} · ${area} ${sl(area, 'tile', 'tiles', 'tiles', 'tiles')} · +${c.cap} space · +${fmt(c.z)} supplies${nx ? ` · next: ${esc(nx.name)}${S.stage < nx.st ? ' in the age: ' + esc(STAGES[nx.st].name) : ''}` : ' · highest level'}</small></span></button>`; }).join('');
      const can = Object.keys(S.bld).length && S.stage >= 2;
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Towns · ${this.cityIds().length}</span><h2>Towns of your clan</h2></div><button class="ibtn" data-x="z" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">You can found a town on any explored land tile not owned by another clan, even far from your territory, but far enough from other towns (on the large world at least 7 tiles, also from towns of other clans), from the Homo habilis age on. A town only grows if its territory does not touch a neighbouring town. You grow every town: hamlet, village, market town, town and city. A bigger town brings more space and supplies, claims the tiles around it and gets houses, streets, a square and walls. Tap a town and the camera takes you there.</p>
        <div class="modes">${rows}</div>${can ? '' : ''}</div>`;
      box.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'z') { close(0); return; } close(0); setTimeout(() => this.select(+b.dataset.x), 300); };
    }, 'menu');
  }
  gain(res, t, why) {
    for (const k in res) this.S[k] = Math.round(((this.S[k] || 0) + res[k]) * 10) / 10;
    const pos = t ? new THREE.Vector3(t.x, t.h + .6, t.z) : (() => { const h = this.homeTile(); return new THREE.Vector3(h.x, h.h + .9, h.z); })();
    this.E.floatText(pos, Object.entries(res).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${fmt(v)} ${RES_NAME[k]}`).join('  ') + (why ? `  · ${why}` : ''), Object.values(res).some(v => v < 0) ? 'neg' : '');
    this.renderHUD();
  }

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
    if (!r.aborted && ids.length) aiFill(ids, this.stage.name);
    const dl = this.S.dl || (this.S.dl = { ok: 0, n: 0 }); dl.ok += (r.firstOk || 0) + Math.round((r.fixed || 0) * .5); dl.n += r.first || 0;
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
        <div class="sum__chips"><span class="chip">${ic('flame')}${liveStreak(P)} ${sl(liveStreak(P), 'day', 'days', 'days', 'days')} in a row</span><span class="chip">${ic('check')}today ${today.n}/${DAILY_GOAL}</span>${isFinite(nd) ? `<span class="chip">${ic('redo')}next review in ${human(nd - Date.now())}</span>` : ''}</div>
        ${r.ups.length ? `<div class="sum__ups"><span class="kick">Newly mastered</span>${r.ups.map(id => `<span class="chip chip--ok">${esc(cardBy[id] ? cardBy[id].q : id)}</span>`).join('')}</div>` : ''}
        ${misses.length ? `<div class="sum__miss"><span class="kick">From your mistakes · read once more</span>${misses.map(c => `<div class="miss"><b>${esc(c.q)}</b><p>${esc(c.a)}</p></div>`).join('')}<small>Klio will bring these concepts back sooner than the rest until you master them.</small></div>` : ''}
        <div class="row">${cfg.again ? '<button class="gbtn" data-s="again">One more round</button>' : ''}<button class="gbtn gbtn--gold" data-s="ok">${esc(cfg.cta || 'Continue')}</button></div></div>`;
      box.querySelector('[data-s="ok"]').onclick = () => done(false);
      const ag = box.querySelector('[data-s="again"]'); if (ag) ag.onclick = () => done(true);
      if (lvlUp) this.E.sfx('era');
    });
  }

  async newDay() {
    if (this.busy) return; this.busy = true;
    try {
      const S = this.S, prod = this.production(), H = this.harvestNow();
      if (S.gold > 0) S.gold--;
      S.harvest = H.h;
      if (H.gold) { S.gold = 3; setTimeout(() => this.toast('Golden age! 3 days of +25 % supplies and knowledge because yesterday you knew almost everything.'), 1400); }
      const gz = Math.floor(prod * H.h);
      S.z += gz;
      const cap = this.capacity(); let grew = false;
      if (S.pop < cap) { S.pop++; grew = true; }
      S.day++; S.dl = { ok: 0, n: 0 };
      this.E.advanceSun();
      this.gain({ z: gz }, null, grew ? '+1 person' : `harvest ${pct(H.h)}`);
      this.toast(`Day ${S.day}. Harvest ${pct(H.h)}: base 60 %${H.learn ? `, learning +${pct(H.learn)}` : ', no learning'}${H.pen ? `, forgotten buildings −${pct(H.pen)}` : ''}.${H.ok < 20 ? ' More correct answers in Practice mean a bigger harvest.' : ''}`);
      this.syncPeople(); this.save(); this.renderHUD(); this.E.sfx('turn');
      if (this.sel != null) this.renderPanel();
      const threat = this.rivalsTurn();
      if (threat) { this.busy = false; await this.defend(threat); }
      else if (Math.random() < .4) { this.busy = false; await this.event(); }
      if (this.canCouncil() && !S.seen['c' + S.stage]) { S.seen['c' + S.stage] = 1; this.toast('The elders are ready. Call the council.'); this.pulse('.council'); }
    } finally { setTimeout(() => { this.busy = false; }, 400); }
  }
  refreshForgot(only) {
    const ids = [...new Set(only ? [only] : [...this.forgotList().values()])].filter(hasQ);
    if (!ids.length) { this.toast('All buildings work at full power.'); return; }
    this.learn(buildQueue(ids, Math.min(10, Math.max(ids.length, 3)), { newMax: 0, fresh: ids }), { kicker: 'Review', title: 'Restore full power to buildings', cta: 'Back to the island' })
      .then(() => { const left = this.forgotList().size; this.toast(left ? `Still ${left} ${sl(left, 'building works', 'buildings work', 'buildings work', 'buildings work')} at half power.` : 'All buildings work at full power again.'); this.renderHUD(); if (this.sel != null) this.renderPanel(); });
  }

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
  sprint() {
    const pool = this.unlocked();
    const ids = buildQueue(pool, Math.min(60, pool.length), { newMax: 4 }).concat(buildQueue(pool, Math.min(60, pool.length), { newMax: 0 }));
    this.learn(ids, { kicker: 'Quick challenge', title: '60 seconds', sprint: 60, kinds: ['mc', 'tf', 'odd', 'gap'], relearn: false, cta: 'Back to the island', again: () => this.sprint(),
      extra: r => { const P = profile(), rec = r.firstOk > (P.sprint || 0); if (rec) { P.sprint = r.firstOk; store.set('prof', P); } return `<div class="sum__harv"><span class="kick">${rec ? 'New record' : 'Your record'}</span><b>${P.sprint || 0}</b><small>${r.firstOk} correct in 60 seconds</small></div>`; } });
  }
  daily() {
    const pool = this.unlocked(); if (!pool.length) { this.toast('The challenge unlocks when you discover your first material.'); return; }
    const P = profile(), today = dayKey(), done = P.dc && P.dc.day === today;
    const ids = buildQueue(pool, Math.min(12, pool.length), { newMax: 2 });
    this.learn(ids, { kicker: 'Daily challenge', title: done ? 'For practice · the reward has already been claimed' : '3 lives · a win gives up to 6 knowledge', lives: 3, relearn: false, cta: 'Back to the world',
      extra: r => { const P2 = profile(); const prev = P2.dc || {}; const got = !done ? (r.out ? Math.min(3, Math.floor(r.firstOk / 3)) : 4 + (r.firstOk >= 10 ? 2 : 0)) : 0;
        if (!done) { P2.dc = { day: today, best: Math.max(prev.best || 0, r.firstOk), n: (prev.n || 0) + 1, got }; store.set('prof', P2); if (got) { this.S.k = Math.round((this.S.k + got) * 10) / 10; this.save(); } }
        return `<div class="sum__harv"><span class="kick">${r.out ? 'Out of lives' : 'Challenge complete'}</span><b>${r.firstOk} / ${ids.length}</b><small>${done ? 'You already got today’s reward. A new challenge awaits tomorrow.' : got ? `+${got} knowledge for the daily challenge. Best result: ${Math.max(prev.best || 0, r.firstOk)}.` : 'No reward this time. Try again tomorrow.'}</small></div>`; } });
  }
  memory() {
    const ok = new Set(this.unlocked()), seen = new Set(), pairs = [];
    for (const q of D.questions) { if (q.k !== 'mat' || !ok.has(q.c)) continue; for (const [a, b] of q.pairs) { const k = (a + '|' + b).toLowerCase(); if (seen.has(k) || seen.has('a' + a.toLowerCase()) || seen.has('b' + b.toLowerCase()) || a.length > 34 || b.length > 34) continue; seen.add(k); seen.add('a' + a.toLowerCase()); seen.add('b' + b.toLowerCase()); pairs.push({ a, b, c: q.c }); } }
    if (pairs.length < 4) { this.toast('Memory unlocks when you discover more material (at least four pairs of concepts).'); return; }
    const pick = pairs.sort(() => Math.random() - .5).slice(0, 6), cards = pick.flatMap((p, k) => [{ k, t: p.a, s: 0 }, { k, t: p.b, s: 1 }]).sort(() => Math.random() - .5);
    const miss = new Set(); let open = [], found = 0, moves = 0, lock = false;
    return this.modal((box, close) => {
      const draw = () => {
        box.innerHTML = `<div class="vad mem"><div class="menu__h"><div><span class="kick">Memory · ${found} of ${pick.length} pairs · ${moves} ${sl(moves, 'move', 'moves', 'moves', 'moves')}</span><h2>Find the pairs</h2></div><button class="ibtn" data-m="x" aria-label="Close">${ic('x')}</button></div>
          <div class="mem__g">${cards.map((c, i) => `<button class="mem__c${c.done ? ' is-done' : ''}${open.includes(i) || c.done ? ' is-up' : ''}" data-i="${i}" ${c.done ? 'disabled' : ''}><span class="mem__f">${ic('scroll')}</span><span class="mem__b">${esc(c.t)}</span></button>`).join('')}</div>
          <p class="vad__note">Turn over two cards. If they belong together (a concept and its pair from the notes), they stay open.</p></div>`;
      };
      draw();
      box.onclick = e => {
        if (e.target.closest('[data-m="x"]')) { close(0); return; }
        const b = e.target.closest('.mem__c'); if (!b || lock) return; const i = +b.dataset.i; if (open.includes(i) || cards[i].done) return;
        open.push(i); this.E.sfx('tap'); draw();
        if (open.length < 2) return;
        moves++; const [x, y] = open.map(j => cards[j]);
        if (x.k === y.k && x.s !== y.s) {
          x.done = y.done = true; found++; open = []; this.E.sfx('ok');
          grade(pick[x.k].c, miss.has(x.k) ? .5 : 1, { kind: 'mat' }); draw();
          if (found === pick.length) {
            const g = Math.max(1, 5 - Math.floor(Math.max(0, moves - pick.length) / 3));
            this.S.k = Math.round((this.S.k + g) * 10) / 10; this.save(); this.renderHUD(); this.E.sfx('era');
            setTimeout(() => { box.querySelector('.mem__g').insertAdjacentHTML('afterend', `<div class="sum__harv"><span class="kick">All pairs found</span><b>${moves} ${sl(moves, 'move', 'moves', 'moves', 'moves')}</b><small>+${g} knowledge. Fewer moves mean more knowledge.</small></div><div class="row"><button class="gbtn" data-m="again">Once more</button><button class="gbtn gbtn--gold" data-m="x">Back to the world</button></div>`);
              box.querySelector('[data-m="again"]').onclick = () => { close(0); setTimeout(() => this.memory(), 300); }; }, 300);
          }
        } else { miss.add(x.k); miss.add(y.k); lock = true; this.E.sfx('no'); setTimeout(() => { open = []; lock = false; draw(); }, 900); }
      };
    }, 'menu');
  }
  timeDrill() {
    const ids = this.unlocked().filter(id => /-cas$|^g-cas|^g-obd|^u-(praz|sta|sre|nov|mod|del|kov|zel)/.test(id));
    if (!ids.length) { this.toast('Timeline questions unlock as you progress.'); return; }
    this.learn(buildQueue(ids, Math.min(10, ids.length), { newMax: 3 }), { kicker: 'Practice', title: 'Timeline', kinds: ['line', 'ord', 'mc', 'inp', 'gap'], again: () => this.timeDrill() });
  }
  museum() {
    const S = this.S, found = S.dug.map(i => FINDS[S.finds[i]]).filter(Boolean);
    const all = FINDS.map(f => ({ f, got: found.includes(f) }));
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Clan museum · ${found.length} of ${FINDS.length} finds</span><h2>Museum of finds</h2></div><button class="ibtn" data-u="x" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">You excavate finds on the island (look for the golden glint). Each one is a historical source: material, written, oral or audiovisual.</p>
        <div class="mus">${all.map(({ f, got }) => { const src = D.sources.find(s => s.id === f.kind); const keep = src ? (src.keep && src.keep.length ? src.keep.join(', ') : (src.add || '')) : '';
          return `<div class="mus__i${got ? '' : ' is-lock'}"><span class="mus__k">${got ? esc(SRC_KINDS[f.kind]) : '?'}</span><b>${got ? esc(f.name[0].toUpperCase() + f.name.slice(1)) : 'Not excavated yet'}</b>${got && keep ? `<small>Kept at: ${esc(keep)}</small>` : ''}</div>`; }).join('')}</div>
        <div class="row"><button class="gbtn gbtn--gold" data-u="vadi">Practise historical sources</button></div></div>`;
      box.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; close(0);
        if (b.dataset.u === 'vadi') { const ids = ['v-vrs', 'v-pis', 'v-ust', 'v-zan', 'v-avd', 'v-kus'].filter(hasQ); setTimeout(() => this.learn(buildQueue(ids, ids.length, { newMax: 6 }), { kicker: 'Museum', title: 'Historical sources', again: () => this.museum() }), 300); } };
    }, 'menu');
  }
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
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Practice</span><h2>Learn and your clan grows.</h2></div><button class="ibtn" data-v="x" aria-label="Close">${ic('x')}</button></div>
        <div class="vad__me">
          <div class="ring ring--lg" style="--v:${clamp(today.n / DAILY_GOAL, 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${today.n}<small>/${DAILY_GOAL}</small></b></div>
          <div class="vad__rk"><span class="kick">Level ${rk.lvl}</span><b>${esc(rk.name)}</b><div class="xpbar"><i style="width:${Math.round(rk.p * 100)}%"></i></div><small>${P.xp} XP${rk.next ? ` · ${rk.need} to ${esc(rk.next)}` : ''}</small></div>
          <div class="vad__st"><span>${ic('flame')}<b>${liveStreak(P)}</b> ${sl(liveStreak(P), 'day', 'days', 'days', 'days')} in a row</span><span>${ic('check')}<b>${n14 ? pct(c14 / n14) : '–'}</b> accuracy over 14 days</span><span>${ICON_K}<b>×${fmt(km.all)}</b> knowledge (buildings +${Math.round(km.b * 100)} %, streak +${Math.round(km.s * 100)} %)</span></div>
        </div>
        ${this.questsHTML()}
        <div class="modes">
          ${mode('due', 'redo', 'Review', due.length ? `${due.length} ${sl(due.length, 'concept', 'concepts', 'concept is', 'concepts are')} due for review now` : `all reviewed${isFinite(nd) ? `, next one in ${human(nd - Date.now())}` : ''}`, due.length || null, !due.length)}
          ${mode('weak', 'target', 'Fix mistakes', weak.length ? 'concepts you got wrong, weakest first' : 'no mistakes yet', weak.length || null, !weak.length)}
          ${mode('new', 'spark', 'New material', fresh.length ? `${fresh.length} new ${sl(fresh.length, 'new concept', 'new concepts', 'concept', 'concepts')} from ${esc(this.stage.name)}` : 'all material of this age has been discovered', fresh.length || null, !fresh.length)}
          ${mode('mix', 'layers', 'Mixed round', '10 questions from every unlocked age, older ones too', null, !pool.length)}
          ${mode('time', 'clock', 'Timeline', 'when things happened and in what order', null, false)}
          ${mode('daily', 'heart', 'Daily challenge', P.dc && P.dc.day === dayKey() ? `done · ${P.dc.best || 0} correct is your record` : '12 questions of all types, 3 lives, up to 6 knowledge', null, !pool.length)}
          ${mode('memory', 'grid', 'Memory', 'find pairs of concepts from the notes', null, !pool.length)}
          ${this.S.sites ? mode('sites', 'map', 'Expeditions', `${this.S.sites.filter(x => x.done).length} of ${this.S.sites.length} dig sites explored`, null, false) : ''}
          ${mode('sprint', 'spark', 'Quick challenge', `60 seconds, as many correct as possible · record ${P.sprint || 0}`, null, !pool.length)}
          ${mode('museum', 'museum', 'Museum of finds', `${this.S.dug.length} of ${FINDS.length} finds · historical sources`, null, false)}
        </div>
        ${wt.length ? `<div class="vad__wt"><span class="kick">Weak topics</span><div>${wt.map(w => `<button class="chip chip--warn" data-w="${w.s}">${esc(STAGES[w.s].name)}<em>${pct(w.e)} mistakes</em></button>`).join('')}</div></div>` : ''}
        <p class="vad__note">Klio schedules reviews with the FSRS 5 algorithm: every concept comes back just before you would forget it. Wrong answers come back in the same round with a different question until you get them right.</p></div>`;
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
        else if (v === 'daily') setTimeout(() => this.daily(), 300);
        else if (v === 'memory') setTimeout(() => this.memory(), 300);
        else if (v === 'sites') setTimeout(() => this.sitesList(), 300);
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
        fb.innerHTML = `<b>${ok ? 'Correct' : 'Not correct'}</b><p>${esc(f.name[0].toUpperCase() + f.name.slice(1))} is ${SRC_KINDS[f.kind].toLowerCase()}.${src && src.tag ? ` Oral sources are the ${src.tag}.` : ''}</p>${keep ? `<p class="qz__note">${esc(keep)}</p>` : ''}`;
        $('.qz__foot', box).innerHTML = '<button class="gbtn gbtn--gold">Continue</button>';
        $('.qz__foot button', box).onclick = () => done({ res: ok ? 1 : 0 });
        this.E.sfx(ok ? 'ok' : 'no');
      });
    }), 'quiz');
    S.dug.push(i);
    const g = this.models.get('f' + i); if (g) { this.E.scene.remove(g); this.models.delete('f' + i); }
    const loot = r.res ? { k: 2, z: 2 } : { k: .5 };
    this.gain(loot, t, r.res ? 'najdba' : ''); this.E.burst(new THREE.Vector3(t.x, t.h + .3, t.z), 'gold');
    if (f.kind === 'pisni' || f.kind === 'ustni' || f.kind === 'mat') grade('v-vrs', r.res ? 1 : 0);
  }

  pdNeed() { return this.S.stage < 3 ? 2 : 3; }
  pd() { return this.S.pd || (this.S.pd = { n: 0, last: '', streak: 0, total: 0 }); }
  pdToday() { return this.pd().last === dayKey(); }
  pdStreak() { const P = this.pd(), y = dayKey(new Date(Date.now() - 864e5)), y2 = dayKey(new Date(Date.now() - 2 * 864e5)); return P.last === dayKey() || P.last === y || (P.last === y2 && P.shield > 0) ? P.streak : 0; }
  async vaje() {
    const S = this.S, P = this.pd();
    if (S.stage >= STAGES.length - 1) { this.vadnica(); return; }
    if (this.pdToday()) { this.toast('Today’s practice is done. A new round awaits tomorrow, until then you can practise freely in Practice.'); this.vadnica(); return; }
    const fresh = this.stageCards(), all = this.unlocked().filter(hasQ);
    const ids = buildQueue(fresh.length ? [...new Set([...fresh, ...all])] : all, 12, { fresh, newMax: 4 });
    const r = await this.learn(ids, { kicker: `Daily practice · day ${P.n + 1} of ${this.pdNeed()}`, title: this.stage.name });
    if (r.aborted) { this.toast('Practice was interrupted. A day counts when you answer all the questions.'); return; }
    const n = r.first || ids.length, ok = r.firstOk || 0;
    if (ok < Math.ceil(n * .5)) { this.toast(`Correct ${ok} of ${n}. A practice day counts with at least half correct. Try again, your mistakes are now queued for review.`); return; }
    const y = dayKey(new Date(Date.now() - 864e5)), y2 = dayKey(new Date(Date.now() - 2 * 864e5)); let saved = false;
    if (P.last === y) P.streak++;
    else if (P.last === y2 && (P.shield || 0) > 0) { P.shield--; P.streak++; saved = true; }
    else P.streak = 1;
    if (P.streak % 7 === 0) P.shield = Math.min(2, (P.shield || 0) + 1);
    P.last = dayKey(); P.n++; P.total++;
    if (saved) setTimeout(() => this.toast('The streak shield covered yesterday’s missed day, your streak stays.'), 2600);
    const bonus = 2 + Math.min(5, P.streak - 1); S.k = Math.round((S.k + bonus) * 10) / 10;
    this.save(); this.renderHUD();
    if (P.n >= this.pdNeed()) { this.toast(`Practice day ${P.n} of ${this.pdNeed()} complete. Your clan is entering a new age!`); await this.enterEra(); }
    else { this.E.sfx('era'); this.toast(`Practice day ${P.n} of ${this.pdNeed()} complete. +${bonus} knowledge${P.streak > 1 ? `, streak ${P.streak} days` : ''}. Still ${this.pdNeed() - P.n} ${sl(this.pdNeed() - P.n, 'day', 'days', 'days', 'days')} until the new age.`); }
    aiFill(this.stageCards(), this.stage.name);
  }
  async enterEra() {
    const S = this.S; if (S.stage >= STAGES.length - 1) return;
    S.stage++; S.cool = []; this.pd().n = 0;
    this.save(); this.buildCity(false); const ch = this.refreshBuildings(); this.buildDistricts(false); this.syncPeople(); this.syncBoats(); this.renderHUD();
    this.E.sfx('era');
    await this.eraModal(S.stage, true);
    const lines = Object.entries(ch).filter(([k, v]) => v.to !== k && BUILD[v.to]).map(([k, v]) => `${v.n}× ${BUILD[k].name} → ${BUILD[v.to].name}`);
    if (lines.length) this.toast(`Your buildings evolved into the style of the new age: ${lines.join(', ')}.`);
    if (STAGES[S.stage].id === 'civ' && !S.civ) await this.chooseCiv();
    aiFill(this.stageCards(), this.stage.name);
  }
  canCouncil() { const S = this.S; return S.stage < STAGES.length - 1 && !S.cool.length && S.k >= this.councilCost() && this.stageMastery() >= this.councilNeed(); }
  async council() {
    const S = this.S, stg = this.stage, cost = this.councilCost();
    if (S.stage >= STAGES.length - 1 || this.busy) return;
    if (S.cool.length) { this.toast(`The elders are waiting for you to fix ${S.cool.length} ${sl(S.cool.length, 'mistake', 'mistakes', 'mistakes', 'mistakes')} from the last council.`); this.fixCool(); return; }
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
        this.save(); this.buildCity(false); const ch = this.refreshBuildings(); this.buildDistricts(false); this.syncPeople(); this.syncBoats(); this.renderHUD();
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
      if (r.firstOk || r.fixed) { this.S.civ = pick; this.save(); this.buildCity(false); this.refreshBuildings(); this.buildDistricts(false); this.syncPeople(); this.toast(`Your clan has become ${c.name}. Build irrigation canals and ${c.mon.toLowerCase()}.`); }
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
  buildUI() {
    this.ui.innerHTML = `
      <header class="hud-top">
        <button class="era-chip glass" data-a="era"><span class="era-chip__k"></span><b class="era-chip__n"></b></button>
        <div class="res glass"></div>
        <button class="me glass" data-a="learn" aria-label="Practice"></button>
        <button class="ibtn glass" data-a="menu" aria-label="Menu" title="Menu (M)">${ic('menu')}</button>
      </header>
      <aside class="goal glass is-min"></aside>
      ${this.mp ? '<aside class="board glass"></aside><div class="civtags"></div>' : ''}
      <section class="panel glass" aria-live="polite"></section>
      <button class="cityb" data-a="city"></button>
      <div class="notes"></div>
      <div class="towns"></div>
      <div class="mini glass"><canvas width="240" height="240"></canvas></div>
      <button class="minihome glass" data-a="home" aria-label="Camera to the capital" title="Home (H)">${ic('home')}</button>
      <button class="minimapbtn glass" data-a="wmap" aria-label="World map" title="Map (Z)">${ic('map')}</button>
      <div class="hud-bot">
        <button class="rb learnbtn" data-a="learn" title="Practice (V)">${ic('book')}<em hidden></em><span>Practice</span></button>
        <button class="rb" data-a="tree" title="Knowledge tree (D)">${ic('tree')}<span>Tree</span></button>
        <button class="rb" data-a="era" title="Chronicle (K)">${ic('scroll')}<span>Chronicle</span></button>
        <button class="rb" data-a="board" title="Leaderboard (L)">${ic('trophy')}<span>${tx('Leaderboard', 'Ranks')}</span></button>
        <button class="rb council" data-a="council" title="Council of elders (S)">${ic('council')}<em></em><span>${tx('World', 'Council')}</span></button>
        <button class="endturn" data-a="end" title="New day (N)">${ic('sunrise')}<b>New day</b><small>harvest 60 %</small></button>
      </div>
      <div class="toast"></div>`;
    this.panel = $('.panel', this.ui); this.banner = $('.cityb', this.ui); this.mini = $('.mini canvas', this.ui);
    this.mini.addEventListener('click', e => { const b = this.mini.getBoundingClientRect(), { a, s } = this._mb || { a: 0, s: 1 }; const x = a + (e.clientX - b.left) / b.width * s, z = a + (e.clientY - b.top) / b.height * s; let best = null, bd = 1e9; for (const t of this.T) { const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < bd) { bd = d; best = t; } } if (best) this.E.focus(best); });
    this.ui.addEventListener('submit', e => { const f = e.target.closest('.cl__name'); if (!f) return; e.preventDefault(); this.renameCity(+f.dataset.city, f.elements.n.value); f.elements.n.blur(); });
    this.ui.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'end') this.newDay();
      else if (a === 'council') this.council();
      else if (a === 'vaje') this.vaje();
      else if (a === 'forgot') this.refreshForgot(b.dataset.q || null);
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
      else if (a === 'civ' && this.mp) { const p = this.mp.player(b.dataset.u); if (p) this.select(p.home ?? p.start); }
      else if (a === 'world') this.worldInfo();
      else if (a === 'home') { this.E.focus(this.T[this.S.home]); this.E.sfx('tap'); }
      else if (a === 'wmap') { if (!this._mb) this.drawMini(); this.worldMap(); }
    });
    if (!this.S.seen.intro3) { this.S.seen.intro3 = 1; this.save(); setTimeout(() => this.intro(), 600); }
    setTimeout(() => this.bindMP(), 0);
    clearInterval(this._hudT); this._hudT = setInterval(() => this.renderHUD(), 60e3);
  }
  intro() {
    return this.modal((box, close) => {
      box.innerHTML = `<div class="era"><span class="kick">Klio 3 · A clan through time</span><h2>Knowledge is your clan’s strength.</h2>
        <p>You lead a clan from human ancestors to the first civilisation and the periods of history. All the material comes from your notes, and the game repeats it the same way English Lab does.</p>
        <ol class="how">
        <li><b>New day</b> starts right away, without questions. The harvest of supplies is 60 %, and every correct answer during the day raises it, up to 120 % at 20 correct.</li>
        <li><b>Knowledge</b> is your clan’s fuel: buildings, upgrades, towns, the army and the council of elders cost knowledge, and you only earn it by learning (Practice, challenges, research). On the island questions never interrupt you.</li>
        <li><b>Forgetting</b>: when a building’s concept becomes due for review, the building works at half power until you review it. The day’s learning (5 correct) gives scouts, the army and events full power.</li>
        <li><b>Mistakes come back</b> in the same round with a different question until you fix them. A fixed mistake brings knowledge.</li>
        <li><b>Practice</b>: reviews, mistakes, new material and weak topics. Your streak of days and buildings such as the Hearth and the Tablet house increase knowledge.</li>
        <li><b>Daily practice</b>: each day you complete one round of 12 tasks from the age’s material and reviews. Every completed day (at least half correct) counts, and after two (later three) practice days your clan enters a new age. A streak of consecutive days brings more knowledge, and every 7 days of streak you earn a shield (up to 2) that covers one missed day. Tasks are different every time because AI keeps building them from your notes.</li>
        <li><b>Knowledge tree</b>: every concept from the notes is a node. Its colour shows how well you know it.</li>
        <li><b>Towns</b>: from the Homo habilis age you found towns on any explored tile far enough from other towns, and grow each one from hamlet to city. Growing costs knowledge and supplies and brings space, supplies, territory, houses, streets and walls.</li>
        ${this.mp && this.mp.world ? '<li><b>Shared world</b>: on a large continent with several rivers live the clans of real players, up to 12. Labels show their capitals. You can compete in knowledge with each clan once a day.</li>' : ''}</ol>
        <button class="gbtn gbtn--gold">Start</button></div>`;
      box.querySelector('button').onclick = () => close(1);
    }, 'era').then(() => this.S.stage === 0 && this.S.day === 1 ? this.eraModal(0, true) : null);
  }
  menu() {
    this.modal((box, close) => {
      const P = profile(), rk = rank(P.xp), sk = liveStreak(P), x = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const path = STAGES.slice(0, -1).map((s, k) => { const m = Math.round(mastery(s.cards) * 100), lock = k > this.S.stage;
        return `<button class="mp__st${k < this.S.stage ? ' is-done' : k === this.S.stage ? ' is-now' : ''}" data-m="st" data-k="${k}" ${lock ? 'disabled' : ''}><i class="ring" style="--v:${m / 100}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${k + 1}</b></i><span>${lock ? '?' : esc(s.name)}</span><em>${lock ? '' : m + ' %'}</em></button>`; }).join('');
      const tile = (k, icon, label, sub, gold) => `<button class="mt${gold ? ' mt--gold' : ''}" data-m="${k}">${ic(icon)}<b>${label}</b><small>${sub || ''}</small></button>`;
      box.innerHTML = `<div class="mn">
        <div class="mn__top"><div><span class="kick">Klio ${VERSIONS[0].v} · day ${this.S.day}</span><h2>${esc(this.capName())}</h2><small>${esc(this.stage.era)} · ${esc(this.stage.name)}</small></div><button class="ss__x" data-m="x" aria-label="Close">${x}</button></div>
        <div class="mn__me"><div class="mn__rk"><span class="kick">Level ${rk.lvl}</span><b>${esc(rk.name)}</b><div class="xpbar"><i style="width:${Math.round(rk.p * 100)}%"></i></div><small>${P.xp} XP${rk.next ? ` · ${rk.need} to ${esc(rk.next)}` : ''}</small></div>
          <div class="mn__st"><span>${ic('flame')}<b>${sk}</b><small>days in a row</small></span><span>${ICON_K}<b>${fmt(this.S.k)}</b><small>knowledge</small></span><span>${ic('check')}<b>${P.total}</b><small>answers</small></span><span>${ic('clock')}<b>${P.sprint || 0}</b><small>sprint record</small></span></div></div>
        <div class="mn__path"><span class="kick">Your clan’s path through time · tap to open the age’s chronicle</span><div class="mp">${path}</div></div>
        <div class="mn__grid">
          ${tile('learn', 'book', 'Practice', 'reviews, mistakes', 1)}
          ${tile('tree', 'tree', 'Knowledge tree', 'every concept')}
          ${tile('kron', 'scroll', 'Chronicle', 'timeline')}
          ${tile('cities', 'city', 'Towns', `${this.cityIds().length} · ${esc(CITY_LV[Math.max(...this.cityIds().map(i => this.cityLv(i))) - 1].name.toLowerCase())}`)}
          ${tile('daily', 'heart', 'Daily challenge', '3 lives')}
          ${tile('memory', 'grid', 'Memory', 'pairs of concepts')}
          ${this.S.sites ? tile('sites', 'map', 'Expeditions', `${this.S.sites.filter(x => x.done).length} of ${this.S.sites.length}`) : ''}
          ${tile('sprint', 'clock', 'Quick challenge', '60 seconds')}
          ${tile('board', 'trophy', 'Leaderboard', 'rival peoples')}
          ${tile('muzej', 'museum', 'Museum of finds', `${this.S.dug.length} of ${FINDS.length}`)}
          ${OSS ? '' : this.mp && this.mp.world ? tile('world', 'globe', 'Shared world', `${esc(this.mp.code)} · ${Object.keys(this.mp.room.players).length} clans`) : this.mp ? `<a class="mt" href="${BASE}">${ic('globe')}<b>To the shared world</b><small>leave the island ${esc(this.mp.code)}</small></a>` : `<a class="mt" href="${BASE}">${ic('globe')}<b>Shared world</b><small>try again</small></a>`}
          ${OSS ? '' : tile('mp', 'flag', 'Private island', 'up to 4 friends')}
          ${OSS ? '' : `<a class="mt" href="/arhiv/">${ic('eye')}<b>Archive</b><small>collection, test</small></a>`}
          ${AI_SETTINGS ? tile('ai', 'spark', 'AI tasks', aiStatus()) : ''}
          ${tile('gfx', 'spark', 'Graphics', `${TIERS[this.E.tierKey].name}${store.get('gfx', null) ? '' : ', automatic'}`)}
          ${tile('snd', 'snd', 'Sound', this.E.muted ? 'off' : 'on')}
          ${OSS ? '' : tile('lang', 'globe', 'Language', 'English · tap for Slovenian')}
          ${tile('ver', 'layers', 'Versions', 'what’s new')}
          ${tile('help', 'quest', 'How to play', 'rules')}
          ${OSS ? tile('out', 'out', 'Reset', 'erases progress') : tile('out', 'out', 'Sign out', esc((user && user.email) || 'erases all progress'))}
        </div>
        ${this.mp ? '' : '<button class="mn__new" data-m="new">New game</button>'}</div>`;
      box.onclick = e => {
        const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; const m = b.dataset.m;
        const go = fn => { close(0); setTimeout(fn, 300); };
        if (m === 'x') close(0);
        else if (m === 'learn') go(() => this.vadnica());
        else if (m === 'tree') go(() => this.tree());
        else if (m === 'kron') go(() => this.eraModal());
        else if (m === 'st') go(() => this.eraModal(+b.dataset.k));
        else if (m === 'sprint') go(() => this.sprint());
        else if (m === 'daily') go(() => this.daily());
        else if (m === 'memory') go(() => this.memory());
        else if (m === 'sites') go(() => this.sitesList());
        else if (m === 'cities') go(() => this.citiesList());
        else if (m === 'world') go(() => this.worldInfo());
        else if (m === 'muzej') go(() => this.museum());
        else if (m === 'board') go(() => this.board());
        else if (m === 'ver') go(() => this.versions());
        else if (m === 'help') go(() => this.intro());
        else if (m === 'lang') this.switchLang();
        else if (m === 'gfx') go(() => this.gfxMenu());
        else if (m === 'mp') go(() => this.lobby());
        else if (m === 'snd') { this.E.muted = !this.E.muted; store.set('mute', this.E.muted); b.querySelector('small').textContent = this.E.muted ? 'off' : 'on'; }
        else if (m === 'out') { if (!OSS || b.dataset.sure) logout(); else { b.dataset.sure = 1; b.querySelector('small').textContent = 'tap again to erase'; setTimeout(() => { delete b.dataset.sure; b.querySelector('small').textContent = 'erases progress'; }, 4000); } }
        else if (m === 'ai') go(() => aiSettings(this));
        else if (m === 'new') { if (b.dataset.sure) this.newGame(); else { b.dataset.sure = 1; b.textContent = 'Tap again: erases the island, your knowledge stays'; } }
      };
    }, 'mn');
  }
  gfxMenu() {
    const cur = this.E.tierKey, manual = store.get('gfx', null), auto = autoTier(), gpu = gpuName();
    this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Settings</span><h2>Graphics</h2></div><button class="ibtn" data-g="x" aria-label="Close">${ic('x')}</button></div>
        <div class="modes">${TIER_ORDER.map(k => `<button class="mode${k === cur ? ' is-cur' : ''}" data-g="${k}"><span class="mode__i">${ic('spark')}</span><span class="mode__t"><b>${TIERS[k].name}${k === auto ? ' · recommended' : ''}</b><small>${esc(TIERS[k].desc)}</small></span>${k === cur ? '<em>✓</em>' : ''}</button>`).join('')}
        <button class="mode${!manual ? ' is-cur' : ''}" data-g="auto"><span class="mode__i">${ic('target')}</span><span class="mode__t"><b>Automatic</b><small>Klio picks a level for your device and lowers it if the game runs too slowly.</small></span>${!manual ? '<em>✓</em>' : ''}</button></div>
        <span class="kick" style="display:block;margin:14px 0 8px">Device</span>
        <div class="modes"><button class="mode${store.get('fps30', false) ? ' is-cur' : ''}" data-g="fps30"><span class="mode__i">${ic('bolt')}</span><span class="mode__t"><b>Battery saver</b><small>At most 30 frames per second. The phone stays cooler. Even without this, Klio slows the image down on phones when you are not touching anything.</small></span>${store.get('fps30', false) ? '<em>✓</em>' : ''}</button>
        ${'vibrate' in navigator ? `<button class="mode${store.get('haptic', true) ? ' is-cur' : ''}" data-g="haptic"><span class="mode__i">${ic('spark')}</span><span class="mode__t"><b>Vibration</b><small>A short vibration on correct and wrong answers.</small></span>${store.get('haptic', true) ? '<em>✓</em>' : ''}</button>` : ''}</div>
        <p class="vad__note">Graphics processor: ${esc(gpu || 'unknown')}. On change the game reloads and your progress stays.</p></div>`;
      box.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g; if (g === 'x') { close(0); return; }
        if (g === 'fps30' || g === 'haptic') { const v = !store.get(g, g === 'haptic'); store.set(g, v); if (g === 'fps30') this.E.cap30 = v; close(0); setTimeout(() => this.gfxMenu(), 250); return; }
        this.save(); this.E.setTier(g === 'auto' ? null : g); };
    }, 'menu');
  }
  lobby() {
    return this.modal((box, close) => {
      box.innerHTML = `<div class="era"><span class="kick">Private island</span><h2>Play with friends.</h2>
        <p>Up to four players on a small island with a code. Each leads their own clan and answers their own questions. Whoever builds the Tower of Time first wins. Your clan in the shared world stays where it is.</p>
        <button class="gbtn gbtn--gold" data-l="new">Create a new island</button>
        <div class="auth__or"><span>or join with a code</span></div>
        <form class="join"><input class="auth__in auth__code" maxlength="6" placeholder="CODE" autocapitalize="characters"><button class="gbtn">Join</button></form>
        <button class="gbtn" data-l="x">Cancel</button></div>`;
      box.querySelector('[data-l="new"]').onclick = () => { location.href = BASE + '?room=new'; };
      box.querySelector('[data-l="x"]').onclick = () => close(0);
      box.querySelector('.join').onsubmit = e => { e.preventDefault(); const c = box.querySelector('input').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length >= 5) location.href = BASE + '?room=' + c; };
    }, 'menu');
  }
  worldInfo() {
    const mp = this.mp; if (!mp) { this.lobby(); return; }
    const ps = Object.entries(mp.room.players).sort((a, b) => (b[1].score || 0) - (a[1].score || 0)), max = mp.room.max || (mp.world ? 12 : 4);
    return this.modal((box, close) => {
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">${mp.world ? 'Shared world' : 'Private island'} · ${ps.length} of ${max} clans</span><h2>${esc(mp.code)}</h2></div><button class="ibtn" data-w="x" aria-label="Close">${ic('x')}</button></div>
        <p class="vad__note">${mp.world ? 'Each world holds up to 12 clans of real players. A new player always joins a world with other players. When a world is full a new one opens. Every clan answers its own questions; territory taken by another clan is theirs.' : 'A private island with a code for friends.'}</p>
        <div class="lb lb--w">${ps.map(([u, p], k) => `<button class="lb__r${u === mp.me ? ' is-me' : ''}" data-w="${esc(u)}"><em>${k + 1}</em><i style="background:${mp.colorHex(u)}"></i><b>${esc(p.name)}${u === mp.me ? ' (you)' : ''}${p.online ? ' <small class="dot-on">igra</small>' : ''}</b><span>${esc((STAGES[p.stage] || STAGES[0]).name)}</span><span title="Territory">${ic('flag')}${p.land || 0}</span><strong>${p.score || 0}</strong></button>`).join('')}</div>
        <div class="row"><button class="gbtn" data-w="mp">Private island with friends</button><button class="gbtn gbtn--gold" data-w="x">Back</button></div></div>`;
      box.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; const w = b.dataset.w; if (w === 'x') { close(0); return; } if (w === 'mp') { close(0); setTimeout(() => this.lobby(), 300); return; }
        const p = mp.player(w); close(0); if (p) setTimeout(() => this.select(w === mp.me ? this.S.home : (p.home ?? p.start)), 300); };
    }, 'menu');
  }
  versions() {
    return this.modal((box, close) => {
      box.innerHTML = `<div class="menu"><div class="menu__h"><h2>Version history</h2><button class="ibtn" aria-label="Close">${ic('x')}</button></div>
        ${VERSIONS.map((v, k) => `<section class="ver-card"><div class="ver-card__h"><b>${v.v}</b>${k === 0 ? '<span class="chip chip--gold">Current</span>' : ''}<em>${v.date}</em></div><h3>${esc(v.title)}</h3><ul>${v.items.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>`;
      box.querySelector('.ibtn').onclick = () => close(0);
    }, 'menu');
  }
  resPulse(v) {
    const old = this._rv; this._rv = v; if (!old) return;
    for (const k of Object.keys(v)) { const d = v[k] - old[k]; if (!d) continue;
      const el = $('.r--' + k, this.ui); if (!el) continue;
      el.classList.remove('is-up', 'is-down'); void el.offsetWidth; el.classList.add(d > 0 ? 'is-up' : 'is-down');
      const f = document.createElement('i'); f.className = 'r__fly' + (d < 0 ? ' is-neg' : ''); f.textContent = (d > 0 ? '+' : '−') + fmt(Math.abs(d)); el.appendChild(f); setTimeout(() => f.remove(), 1400); }
  }
  renderHUD() {
    const S = this.S, stg = this.stage, prod = this.production(), HV = this.harvestNow(), FG = this.forgotList();
    const et = $('.endturn small', this.ui); if (et) et.textContent = `harvest ${pct(HV.h)}`;
    const era = S.stage <= 6 ? 'kamen' : S.stage <= 8 ? 'kovine' : S.stage <= 10 ? 'starivek' : 'zgod';
    if (document.body.dataset.era !== era) document.body.dataset.era = era;
    if (this.E.eraLook !== S.stage && this.E.setEraLook) this.E.setEraLook(S.stage);
    $('.era-chip__k', this.ui).textContent = (stg.era !== stg.name ? stg.era + ' · ' : '') + tx(`${S.stage + 1}. od ${STAGES.length} dob`, `age ${S.stage + 1} of ${STAGES.length}`); $('.era-chip__n', this.ui).textContent = stg.name;
    $('.res', this.ui).innerHTML =
      `<span class="r r--k" title="Knowledge: only from correct answers">${ICON_K}<b>${fmt(S.k)}</b></span>` +
      `<span class="r r--z" title="Supplies: tomorrow’s harvest ${pct(HV.h)}">${ic('z')}<b>${Math.floor(S.z)}</b><small>+${fmt(Math.floor(prod * HV.h))}</small></span>` +
      `<span class="r r--ljudje" title="People">${ic('ljudje')}<b>${S.pop}</b><small>/${this.capacity()}</small></span>` +
      `<span class="r r--army" title="Army">${ic('sword')}<b>${S.army}</b></span>`;
    this.resPulse({ k: S.k, z: Math.floor(S.z), ljudje: S.pop, army: S.army });
    const P = profile(), today = P.days[dayKey()] || { n: 0 }, sk = liveStreak(P), pool = this.unlocked(), due = dueIds(pool).length;
    $('.me', this.ui).innerHTML = `<span class="me__ring ring" style="--v:${clamp(today.n / DAILY_GOAL, 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg>${ic('flame')}</span><b>${sk}</b>`;
    $('.me', this.ui).classList.toggle('is-hot', sk > 0 && P.lastDay === dayKey());
    const lb = $('.learnbtn em', this.ui); lb.hidden = !due; lb.textContent = due;
    $('.learnbtn', this.ui).classList.toggle('is-ready', due > 0);
    const cost = this.councilCost(), cb = $('.council', this.ui);
    const last = S.stage >= STAGES.length - 1;
    cb.hidden = last; cb.classList.toggle('is-ready', this.canCouncil());
    $('em', cb).textContent = S.cool.length ? `${S.cool.length}!` : `${Math.round(Math.min(1, this.stageMastery()) * 100)}%`;
    const avail = Object.entries(BUILD).filter(([k, b]) => !b.hidden && b.st === S.stage && !(b.one && Object.values(S.bld).includes(k)));
    const builtNow = Object.entries(BUILD).filter(([k, b]) => !b.hidden && b.st === S.stage && Object.values(S.bld).includes(k)).length;
    const m = this.stageMastery(), ids = this.stageCards();
    const known = ids.filter(id => ['young', 'mature'].includes(levelOf(id))).length;
    const goals = [];
    if (S.stage === STAGES.length - 1) goals.push(['Build the Tower of Time on flat ground.', Object.values(S.bld).includes('stolp')]);
    else {
      goals.push([this.pdToday() ? `Today’s practice is done (${this.pd().n} of ${this.pdNeed()} days)` : `Do today’s practice: day ${this.pd().n + 1} of ${this.pdNeed()}`, this.pdToday(), 'vaje']);
      goals.push([`Age material: ${known} of ${ids.length} concepts mastered`, m >= this.councilNeed(), 'learn']);
      if (avail.length || builtNow) goals.push([`Build: ${(avail.length ? avail : Object.entries(BUILD).filter(([, b]) => !b.hidden && b.st === S.stage)).map(([, b]) => b.name).join(', ')}`, builtNow >= 1]);
      if (S.stage === 10) goals.push(['Choose a civilisation and build an irrigation canal by the river.', !!S.civ && Object.values(S.bld).includes('kanal')]);
      if (FG.size) goals.push([`Review concepts ${FG.size} ${sl(FG.size, 'buildings', 'buildings', 'buildings', 'buildings')}, working at half power`, false, 'forgot']);
      goals.push([`New age in ${this.pdNeed() - this.pd().n} ${sl(this.pdNeed() - this.pd().n, 'day', 'days', 'days', 'days')} of practice`, false]);
    }
    this.renderBanner(); this.drawMini(); this.renderTownBanners(); this._tb = [...this.ui.querySelectorAll('.cityb--town')];
    const nk = this.researchTarget(), notes = [];
    if (FG.size) notes.push(['forgot', 'hammer', FG.size, `${FG.size} ${sl(FG.size, 'building works', 'buildings work', 'buildings work', 'buildings work')} at half power: review concepts`, tx('Popravi', 'Repair')]);
    if (due) notes.push(['learn', 'redo', due, `${due} ${sl(due, 'concept', 'concepts', 'concept is', 'concepts are')} due for review`, tx('Review', 'Review')]);
    if (HV.ok < 20) notes.push(['learn', 'wheat', '', `Harvest ${pct(HV.h)}: ${20 - HV.ok} correct answers to the maximum harvest`, pct(HV.h)]);
    if (nk) notes.push(['research', 'book', '', `Research: ${BUILD[nk].name}`, tx('Explore', 'Research')]);
    if (S.cool.length) notes.push(['cool', 'target', S.cool.length, 'Fix the council mistakes', tx('Napake', 'Mistakes')]);
    if (S.gold > 0) notes.push(['city', 'crown', S.gold, `Golden age: ${S.gold} ${sl(S.gold, 'day', 'days', 'days', 'days')} left`, tx('Zlata doba', 'Golden age')]);
    $('.notes', this.ui).innerHTML = notes.map(n => `<button class="note note--${n[0]}" data-a="${n[0]}" title="${esc(n[3])}">${ic(n[1])}${n[2] !== '' ? `<em>${n[2]}</em>` : ''}<span>${esc(n[3])}</span><small>${esc(n[4])}</small></button>`).join('');
    const pdT = this.pdToday(), pdL = this.pdNeed() - this.pd().n, lastSt = S.stage >= STAGES.length - 1;
    $('.goal', this.ui).innerHTML = `<div class="goal__h"><button class="medal ring" data-a="vaje" title="Daily practice" style="--v:${clamp(this.pd().n / this.pdNeed(), 0, 1)}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring__v" cx="22" cy="22" r="19"/></svg><b>${this.pd().n}/${this.pdNeed()}</b></button><span class="goal__tt"><span class="kick">${lastSt ? esc(stg.name) : `Day ${Math.min(this.pd().n + (pdT ? 0 : 1), this.pdNeed())} of ${this.pdNeed()}`}</span><b>${pdT ? 'Practice done' : 'Daily practice'}</b><em>${this.pdStreak() > 1 ? `${ic('flame')}streak ${this.pdStreak()} days · ` : ''}${pdT ? `new age in ${pdL} ${sl(pdL, 'day', 'days', 'days', 'days')}` : '12 tasks · 6 min'}${this.pd().shield ? ` · ${ic('shield')}${this.pd().shield}` : ''}</em></span>${lastSt ? '' : pdT ? `<span class="goal__ok">${ic('check')}<b>New tomorrow</b></span>` : `<button class="goal__cta" data-a="vaje">${ic('play')}<b>Start</b></button>`}<button class="goal__tg" data-a="goal" aria-label="Goals">${ic('chev')}</button></div>
      <div class="goal__bar"><i style="width:${Math.round(Math.min(1, this.pd().n / this.pdNeed()) * 100)}%"></i></div>
      ${this.researchHTML()}
      <ul>${goals.map(g => `<li class="${g[1] ? 'done' : ''}">${g[2] && !g[1] ? `<button class="goal__go" data-a="${g[2]}">${esc(g[0])}${ic('next')}</button>` : esc(g[0])}</li>`).join('')}</ul>`;
  }
  townPanel(i) {
    const S = this.S, t = this.T[i], L = this.cityLv(i), c = CITY_LV[L - 1], nx = CITY_LV[L], own = new Set(S.own), vl = this.viewLv(i);
    const tiles = this.T.filter(u => hexDist(u, t) <= c.r && own.has(u.i)), blds = tiles.filter(u => S.bld[u.i] && u.i !== i).map(u => S.bld[u.i]).filter(b => b !== 'tabor' && b !== 'naselje');
    const steps = CITY_LV.map((x, k) => `<i class="cl__s${k < L ? ' is-on' : ''}" title="${esc(x.name)}"></i>`).join('');
    return `<div class="cl"><div class="cl__lv"><span>${steps}</span><b>${esc(c.name)}</b><em>${nx ? `next ${esc(nx.name.toLowerCase())}${S.stage < nx.st ? ' in the age: ' + esc(STAGES[nx.st].name) : ''}` : 'highest level'}</em></div>
      <div class="cp__kv"><div><dt>Radius</dt><dd>${c.r} ${sl(c.r, 'tile', 'tiles', 'tiles', 'tiles')}</dd></div><div><dt>Town territory</dt><dd>${tiles.length}</dd></div><div><dt>Space</dt><dd>+${i === S.home ? c.cap - CITY_LV[0].cap : c.cap}</dd></div><div><dt>Supplies per day</dt><dd>+${fmt(i === S.home ? c.z - CITY_LV[0].z : c.z)}</dd></div></div>
      ${vl < L ? `<p class="note note--forgot">${vl < 1 ? 'The town stands inside a neighbouring town (founded before the distance limit), so it is drawn as its quarter with a banner.' : `The town stands too close to a neighbouring town (founded before the distance limit), so it is drawn as ${esc(CITY_LV[vl - 1].name.toLowerCase())}.`} Level, territory and bonuses stay, but it cannot grow.</p>` : ''}
      ${blds.length ? `<div class="cp__b">${blds.map(b => `<span class="chip">${ic('hammer')}${esc(BUILD[b].name)}</span>`).join('')}</div>` : ''}
      <form class="cl__name" data-city="${i}"><input name="n" maxlength="24" value="${esc(this.cityName(i))}" aria-label="Town name" autocomplete="off"><button class="gbtn gbtn--sm" type="submit">Rename</button></form></div>`;
  }
  renameCity(i, v) {
    const n = String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); if (!n) return;
    if (i === this.S.home) this.S.cname = n; else { const t = this.S.towns.find(x => x.i === i); if (t) t.name = n; }
    this.save(); this.renderTownBanners(); this._tb = [...this.ui.querySelectorAll('.cityb--town')]; this.renderBanner(); this.renderPanel(); this.toast(`The town is now called ${n}.`);
  }
  cityPanel() {
    const S = this.S, km = this.kMult(), built = {}; Object.values(S.bld).forEach(b => { if (b !== 'tabor' && b !== 'naselje') built[b] = (built[b] || 0) + 1; });
    const next = CITY.find(c => c.st > S.stage);
    return `${this.townPanel(S.home)}<div class="cp"><div class="cp__kv"><div><dt>People</dt><dd>${S.pop} / ${this.capacity()}</dd></div><div><dt>Supplies per day</dt><dd>+${fmt(Math.floor(this.production() * (S.harvest || 1)))}</dd></div><div><dt>Knowledge</dt><dd>×${fmt(km.all)}</dd></div><div><dt>Last harvest</dt><dd>${pct(S.harvest || 1)}</dd></div></div>
      ${S.gold > 0 ? `<p class="cp__gold">Golden age: ${S.gold} ${sl(S.gold, 'day', 'days', 'days', 'days')} left, +25% supplies and knowledge.</p>` : '<p class="panel__d">A day with at least 15 answers and 90 % correct starts a golden age: 3 days of +25 % supplies and knowledge.</p>'}
      ${Object.keys(built).length ? `<div class="cp__b">${Object.entries(built).map(([k, n]) => `<span class="chip">${ic('hammer')}${esc(BUILD[k].name)}${n > 1 ? ` ×${n}` : ''}</span>`).join('')}</div>` : ''}
      ${next ? `<p class="panel__d">The capital gets a new look in the age: ${esc(STAGES[next.st].name)}: <b>${esc(next.name)}</b>.</p>` : ''}</div>`;
  }
  researchHTML() {
    const k = this.researchTarget();
    if (!k) { const none = !Object.values(BUILD).some(b => !b.hidden && b.st === this.S.stage); return `<div class="rs is-done"><span class="rs__i">${ic('check')}</span><span class="rs__t"><span class="kick">Research</span><b>${none ? 'This age has no buildings yet' : 'Every building of this age is researched'}</b><em>Master this age and call the council of elders.</em></span></div>`; }
    const b = BUILD[k], c = cardBy[b.req], lv = levelOf(b.req), LV = { new: 'new', learn: 'learning', young: 'reinforcing', mature: 'known' };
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
    const ou = this.otherOwns(i) ? this.mp.owner(i) : null, op = ou && this.mp.player(ou), oHome = op && (op.home ?? op.start) === i;
    const site = (S.sites || []).find(x => x.i === i);
    this.panel.innerHTML = `<div class="panel__h"><div><span class="kick">${op ? (oHome ? 'Clan capital' : 'Clan territory') : i === S.home ? 'Clan capital' : town ? `Town · ${CITY_LV[this.cityLv(i) - 1].name}` : site && rev ? (site.done ? 'Explored dig site' : 'Dig site') : b && b !== 'tabor' ? `${status} · level ${this.lvl(i)}` : status}</span><h3>${op ? `<i class="panel__dot" style="background:${this.mp.colorHex(ou)}"></i>${esc(op.name)}` : i === S.home ? esc(this.capName()) : town ? esc(town.name) : rev ? (b ? esc(BUILD[b].name) : esc(bio.name)) : 'Fog'}</h3></div><button class="ibtn" data-a="close" aria-label="Close">${ic('x')}</button></div>
      ${op ? `<div class="cp"><div class="cp__kv"><div><dt>Age</dt><dd>${esc((STAGES[op.stage] || STAGES[0]).name)}</dd></div><div><dt>Points</dt><dd>${op.score || 0}</dd></div><div><dt>Territory</dt><dd>${op.land || 0} ${sl(op.land || 0, 'tile', 'tiles', 'tiles', 'tiles')}</dd></div><div><dt>Status</dt><dd>${op.online ? 'playing now' : 'last seen ' + ago(op.seen)}</dd></div></div>${op.civ && CIVS[op.civ] ? `<p class="panel__d">Civilisation: ${esc(CIVS[op.civ].name)}.</p>` : ''}</div>` : ''}
      ${i === S.home ? this.cityPanel() : town ? this.townPanel(i) : ''}
      ${rev && b && i !== S.home && this.visualType(b) !== b && BUILD[this.visualType(b)] ? `<p class="panel__evo">${ic('spark')}In the style of this age: ${esc(BUILD[this.visualType(b)].name)}</p>` : ''}
      ${own && b && this.forgot(b) ? `<div class="fg">${ic('redo')}<span><b>Forgotten: the building works at half power</b><small>The concept “${esc(cardBy[BUILD[b].req] ? cardBy[BUILD[b].req].q : '')}” is due for review.</small></span><button class="gbtn gbtn--sm gbtn--gold" data-a="forgot" data-q="${esc(BUILD[b].req)}">Review</button></div>` : ''}
      ${rev && b && i !== S.home && !town ? `<p class="panel__d">${esc(BUILD[b].desc)}${this.effText(BUILD[b]) ? ` <em>${esc(this.effText(BUILD[b]))}</em>` : ''}</p>` : ''}
      ${rev && !b && zb ? `<div class="panel__y"><span class="kick">Yield</span><span class="cost cost--z">${ic('z')}${fmt(zb * .5)} per day</span></div>` : ''}
      <div class="acts">${acts.length ? acts.map((a, k) => `<button class="act${a.why || !this.canPay(a.cost) ? ' is-off' : ''}" data-a="act" data-k="${k}">
        <span class="act__i">${ic(a.icon)}</span><span class="act__t"><b>${esc(a.label)}</b><small>${esc(a.why || a.eff || a.desc)}</small></span><span class="act__c">${this.costHTML(a.cost)}</span></button>`).join('') : `<p class="panel__d">${rev ? (own ? 'There is nothing more to build here in this age.' : 'This tile is too far from your territory.') : 'Explore the tiles along the edge of your territory.'}</p>`}</div>`;
  }
  toast(msg) { const t = $('.toast', this.ui); t.textContent = msg; t.classList.add('is-on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('is-on'), 3600); }
  pulse(sel) { const el = $(sel, this.ui); if (!el) return; el.classList.remove('is-pulse'); void el.offsetWidth; el.classList.add('is-pulse'); }
}
