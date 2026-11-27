/* Klio · Chronicle: a visual account of an age (timeline, species stature, periods, rivers of civilisations, material of the age) */
import { STAGES } from './content.js';
import { esc } from './util.js';
import { levelOf, mastery } from './quiz.js';

const D = window.KLIO;
const SP = Object.fromEntries(D.species.map(s => [s.id, s]));
const ORDER = ['pro', 'ram', 'avs', 'hab', 'ere', 'hei', 'nea', 'sap'];
/* ages without a species get a span on the timeline (years ago) */
const STAGE_T = { kamen: [12000, 6000], kovine: [6000, 2800], pisava: [5600, 5400], civ: [5500, 2000], zgod: [5500, 60], konec: [80, 40] };
const NOW = new Date().getFullYear();
const MARK = [[9000, 'Neolithic'], [5500, 'Writing'], [NOW - 476, '476'], [NOW - 1492, '1492'], [NOW - 1914, '1914']];

const L0 = Math.log10(3e7), L1 = Math.log10(40);
const X = (y, W, p) => p + (L0 - Math.log10(Math.max(40, y))) / (L0 - L1) * (W - p * 2);
const yr = y => y >= 1e6 ? `${y / 1e6} million` : y >= 1000 ? `${Math.round(y / 1000)} thousand` : `${y}`;

function stageSpecies(k) { const s = STAGES[k]; return s && s.sp && (s.id === s.sp || ['predniki', 'avs', 'hab', 'ere', 'hei', 'nea', 'sap'].includes(s.id)) ? s.sp : null; }
function stageRange(k) {
  const s = STAGES[k]; if (!s) return null;
  if (STAGE_T[s.id]) return STAGE_T[s.id];
  if (s.id === 'predniki') return [25e6, 8e6];
  const sp = SP[s.sp]; return sp ? [sp.t[0], Math.max(60, sp.t[1])] : null;
}

/* logarithmic timeline: who lived when and where your clan is now */
export function timelineSVG(k, max) {
  const W = 360, p = 14, rowH = 15, top = 26, rows = ORDER.length, H = top + rows * rowH + 34;
  const cur = stageRange(k), curSp = stageSpecies(k);
  const ticks = [[1e7, '10 M'], [1e6, '1 M'], [1e5, '100 k'], [1e4, '10 k'], [1e3, '1000'], [100, '100 yrs']];
  let s = `<svg class="tl" viewBox="0 0 ${W} ${H}" role="img" aria-label="Timeline">`;
  s += `<defs><linearGradient id="tlg" x1="0" x2="1"><stop offset="0" stop-color="#d4a542"/><stop offset="1" stop-color="#f6dc96"/></linearGradient></defs>`;
  ticks.forEach(([y, l]) => { const x = X(y, W, p); s += `<line x1="${x}" x2="${x}" y1="${top - 8}" y2="${H - 22}" class="tl__tick"/><text x="${x}" y="${H - 8}" class="tl__tx" text-anchor="middle">${l}</text>`; });
  MARK.forEach(([y, l], i) => { const x = X(y, W, p); s += `<line x1="${x}" x2="${x}" y1="${top - 4}" y2="${H - 22}" class="tl__mk"/><text x="${x + 2}" y="${top - 10 - (i % 2) * 8}" class="tl__mt">${l}</text>`; });
  if (cur) { const a = X(cur[0], W, p), b = Math.max(a + 4, X(cur[1], W, p)); s += `<rect x="${a}" y="${top - 6}" width="${b - a}" height="${H - top - 16}" rx="3" class="tl__now"/>`; }
  ORDER.filter(id => SP[id] && SP[id].t).forEach((id, i) => {
    const sp = SP[id];
    const a = X(sp.t[0], W, p), b = Math.max(a + 5, X(Math.max(60, sp.t[1]), W, p)), y = top + i * rowH;
    const st = ORDER.indexOf(id), seen = STAGES.findIndex(x => x.sp === id) <= max;
    const on = id === curSp || (id === 'ram' && STAGES[k] && STAGES[k].id === 'predniki');
    s += `<rect x="${a}" y="${y}" width="${b - a}" height="9" rx="4.5" class="tl__bar${on ? ' is-on' : ''}${seen ? '' : ' is-lock'}"/>`;
    const lx = b + 4 < W - 70 ? b + 4 : a - 4, anc = b + 4 < W - 70 ? 'start' : 'end';
    s += `<text x="${lx}" y="${y + 8}" text-anchor="${anc}" class="tl__lb${on ? ' is-on' : ''}">${esc(sp.name)}</text>`;
    void st;
  });
  s += `<text x="${p}" y="${H - 8}" class="tl__tx" text-anchor="start">${''}</text></svg>`;
  return s;
}

/* a figure from species parameters: height, lean, leg and arm length, width, walking on all fours */
function figure(g, x, base, k, on, lock) {
  const h = g.h * k, lean = (g.lean || 0) * Math.PI / 180, leg = h * (g.leg || .47), w = (g.w || 4.2) * k * 1.3;
  const cls = `fig${on ? ' is-on' : ''}${lock ? ' is-lock' : ''}`;
  if (g.quad) {
    const bl = h * .62, y = base - h * .42;
    return `<g class="${cls}"><path d="M${x - bl / 2} ${y} L${x + bl / 2} ${y - h * .04}" stroke-width="${w * 1.5}"/><path d="M${x - bl / 2 + 2} ${y} L${x - bl / 2 - 2} ${base} M${x - bl / 2 + 6} ${y} L${x - bl / 2 + 9} ${base} M${x + bl / 2 - 2} ${y} L${x + bl / 2 + 3} ${base} M${x + bl / 2 - 7} ${y} L${x + bl / 2 - 9} ${base}" stroke-width="${w * .8}"/><circle cx="${x + bl / 2 + h * .1}" cy="${y - h * .1}" r="${h * .1}"/></g>`;
  }
  const hip = [x, base - leg], tl = h - leg - h * .17;
  const sh = [hip[0] + Math.sin(lean) * tl, hip[1] - Math.cos(lean) * tl];
  const hr = h * .085, head = [sh[0] + Math.sin(lean) * hr * 1.6, sh[1] - Math.cos(lean) * hr * 1.6 - hr * .2];
  const arm = h * (g.arm || .4), hand = [sh[0] + Math.sin(lean * .4) * arm * .5 + 1.5, sh[1] + arm * .9];
  return `<g class="${cls}"><path d="M${hip[0] - w * .25} ${hip[1]} L${hip[0] - w * .55} ${base} M${hip[0] + w * .25} ${hip[1]} L${hip[0] + w * .7} ${base}" stroke-width="${w * .9}"/><path d="M${hip[0]} ${hip[1]} L${sh[0]} ${sh[1]}" stroke-width="${w * 1.6}"/><path d="M${sh[0]} ${sh[1] + 1} Q${(sh[0] + hand[0]) / 2 + 3} ${(sh[1] + hand[1]) / 2} ${hand[0]} ${hand[1]}" stroke-width="${w * .7}"/><circle cx="${head[0]}" cy="${head[1]}" r="${hr}"/></g>`;
}
/* march of the species: stature and posture from Proconsul to modern humans */
export function lineupSVG(k, max) {
  const W = 360, H = 160, base = 116, kk = 1.05, n = ORDER.length, step = (W - 30) / n;
  const curSp = stageSpecies(k);
  let s = `<svg class="lu" viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparison of stature"><line x1="6" x2="${W - 6}" y1="${base}" y2="${base}" class="lu__g"/>`;
  ORDER.forEach((id, i) => {
    const sp = SP[id]; if (!sp) return;
    const x = 22 + i * step + step / 2 - 6, seen = STAGES.findIndex(x2 => x2.sp === id) <= max;
    const on = id === curSp || (id === 'ram' && STAGES[k] && STAGES[k].id === 'predniki') || (id === 'pro' && STAGES[k] && STAGES[k].id === 'predniki');
    s += figure(sp.g, x, base, kk, on, !seen);
    s += `<text x="${x}" y="${base + 14 + (i % 2) * 13}" text-anchor="middle" class="lu__t${on ? ' is-on' : ''}">${esc(sp.name.replace('Homo ', 'H. ').replace(' sapiens', ''))}</text>`;
  });
  return s + '</svg>';
}

/* periods of prehistory and history as layers, newest on top */
function columnHTML(k) {
  const id = STAGES[k] && STAGES[k].id;
  const hot = { kamen: ['mlajsa', 'starejsa', 'mkd', 'skd'], kovine: ['bakrena', 'bronasta', 'zelezna'], pisava: ['pisava'], civ: ['stari'], zgod: ['stari', 'srednji', 'novi', 'moderna'], konec: ['moderna'] }[id] || [];
  return `<div class="col">${D.column.map(c => {
    const on = c.vein ? hot.includes('pisava') : hot.some(h => (c.id || '').includes(h));
    return c.vein ? `<div class="col__vein${on ? ' is-on' : ''}"><span>${esc(c.name)}</span><em>${esc(c.top || '')}</em></div>`
      : `<div class="col__l${on ? ' is-on' : ''}"><b>${esc(c.name)}</b><span>${esc(c.span || '')}</span>${on ? `<p>${esc(c.text || '')}${c.add ? ` ${esc(c.add)}` : ''}</p>` : ''}</div>`;
  }).join('')}</div>`;
}
function civsHTML() {
  return `<div class="civmaps">${D.civs.map(c => `<div class="civmap"><svg viewBox="0 0 110 150">${(c.r || []).map(d => `<path d="${d}" class="civmap__r"/>`).join('')}${(c.c || []).map(d => `<path d="${d}" class="civmap__c"/>`).join('')}</svg><b>${esc(c.name)}</b><span>${esc(c.river)}</span></div>`).join('')}</div>`;
}
const LV = { new: 'new', learn: 'learning', young: 'reinforcing', mature: 'mastered' };
function cardsHTML(stg) {
  const cs = stg.cards.map(id => D.cards.find(c => c.id === id)).filter(Boolean);
  return `<div class="kc">${cs.map(c => { const lv = levelOf(c.id); return `<div class="kc__i is-${lv}"><div><b>${esc(c.q)}</b><p>${esc(c.a)}</p></div><em>${LV[lv]}</em></div>`; }).join('')}</div>`;
}
function speciesFacts(stg) {
  const sp = SP[stg.sp]; if (!sp || !['predniki', 'avs', 'hab', 'ere', 'hei', 'nea', 'sap'].includes(stg.id)) return '';
  const list = stg.id === 'predniki' ? [SP.pro, SP.ram].filter(Boolean) : [sp];
  return list.map(s => `<div class="spf"><div class="spf__h"><b>${esc(s.name)}</b><em>${esc(s.tl || '')}</em></div><dl>${s.facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl></div>`).join('');
}

/* the full chronicle of age k; max is the highest unlocked age */
export function chronicleHTML(k, max, o = {}) {
  const stg = STAGES[k], m = Math.round(mastery(stg.cards) * 100);
  const tabs = STAGES.map((s, i) => `<button class="kt${i === k ? ' is-on' : ''}${i > max ? ' is-lock' : ''}" data-st="${i}" ${i > max ? 'disabled' : ''}><span>${i + 1}</span>${i <= max ? esc(s.name) : '?'}</button>`).join('');
  const early = k <= 6, late = k >= 7;
  return `<div class="kr">
    <div class="kr__tabs">${tabs}</div>
    <span class="kick">${esc(stg.era)} · ${esc(stg.year)}</span>
    <h2>${esc(stg.name)}</h2>
    <p class="kr__intro">${esc(stg.intro)}</p>
    <section><div class="kr__h"><span class="kick">Where in time</span><small>logarithmic: each step is 10 times closer to today</small></div>${timelineSVG(k, max)}</section>
    ${early ? `<section><div class="kr__h"><span class="kick">Stature and posture</span><small>from walking on all fours to walking upright</small></div>${lineupSVG(k, max)}${speciesFacts(stg)}</section>` : ''}
    ${late ? `<section><div class="kr__h"><span class="kick">Periods</span><small>newest on top, like layers in the ground</small></div>${columnHTML(k)}</section>` : ''}
    ${stg.id === 'civ' ? `<section><div class="kr__h"><span class="kick">Rivers of the first civilisations</span></div>${civsHTML()}</section>` : ''}
    ${stg.cards.length ? `<section><div class="kr__h"><span class="kick">What you need to know · ${m}% mastered</span></div>${cardsHTML(stg)}</section>` : ''}
    ${o.extra || ''}
  </div>`;
}
