/* Klio · Generated questions built from the structured data in the notes (species, periods, rivers). */
import { STAGES } from './content.js';

const D = window.KLIO;
const SP = D.species || [];
const SP_STAGE = { pro: 'predniki', ram: 'predniki', avs: 'avs', hab: 'hab', ere: 'ere', hei: 'hei', nea: 'nea', sap: 'sap' };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
let n = 0;
const Q = o => D.questions.push({ ...o, id: 'gq' + (n++), gen: true });
const toStage = (sid, cid) => { const s = STAGES.find(x => x.id === sid); if (s && !s.cards.includes(cid)) s.cards.push(cid); };
const card = (id, q, a, t) => { if (!D.cards.some(c => c.id === id)) D.cards.push({ id, t, q, a, gen: true }); };
const low = s => s.charAt(0).toLowerCase() + s.slice(1);

for (const s of SP) {
  const fs = (s.facts || []).filter(f => !/^(time|named)/i.test(f[0]));
  if (fs.length < 2) continue;
  const id = 'g-kdo-' + s.id;
  card(id, `How do you recognise ${s.name}?`, `${s.name}: ${fs.map(f => `${low(f[0])} ${f[1]}`).join('; ')}.`, 'clovek');
  let made = 0;
  for (const f of fs) {
    if (made >= 3) break;
    const same = SP.filter(o => o.id !== s.id && (o.facts || []).some(g => g[0] === f[0] && g[1] === f[1]));
    if (same.length) continue;
    const wrong = mix(SP.filter(o => o.id !== s.id).map(o => o.name)).slice(0, 3);
    if (wrong.length < 3) continue;
    Q({ k: 'mc', c: id, q: `Which species fits this description? ${low(f[0])}: ${f[1]}.`, right: s.name, wrong, ex: `${s.name}: ${low(f[0])} ${f[1]}.` });
    made++;
  }
  for (const f of fs) {
    const o = SP.find(x => x.id !== s.id && (x.facts || []).some(g => g[0] === f[0] && g[1] !== f[1]));
    if (!o) continue;
    const of = o.facts.find(g => g[0] === f[0]);
    Q({ k: 'tf', c: id, q: `${s.name}: ${low(of[0])}: ${of[1]}.`, truth: false, ex: `That is true of ${o.name}. ${s.name}: ${low(f[0])}: ${f[1]}.` });
    break;
  }
  toStage(SP_STAGE[s.id], id);
}

const timed = SP.filter(s => Array.isArray(s.t)).sort((a, b) => b.t[0] - a.t[0]);
if (timed.length >= 4) {
  const id = 'g-cas-vrste';
  card(id, 'Order the human species in time, oldest first', timed.map(s => `${s.name} (${s.tl})`).join(', ') + '.', 'clovek');
  for (let v = 0; v < 3; v++) {
    const pick = mix(timed).slice(0, 4).sort((a, b) => b.t[0] - a.t[0]);
    Q({ k: 'ord', c: id, q: 'Order the species from oldest to youngest (by when they first appeared).', items: pick.map(s => s.name), ex: pick.map(s => `${s.name}: ${s.tl}`).join('; ') + '.' });
  }
  for (let v = 0; v < 3; v++) {
    const [a, b] = mix(timed).slice(0, 2);
    const older = a.t[0] > b.t[0] ? a : b, other = older === a ? b : a;
    Q({ k: 'mc', c: id, q: `Which species appeared first: ${a.name} or ${b.name}?`, right: older.name, wrong: [other.name], ex: `${older.name}: ${older.tl}. ${other.name}: ${other.tl}.` });
  }
  toStage('sap', id);
}

const col = (D.column || []).filter(c => c.id).slice().reverse();
const pre = col.filter(c => c.era === 'p'), his = col.filter(c => c.era === 'z');
if (pre.length >= 3) {
  const id = 'g-obd-praz';
  card(id, 'The periods of prehistory in order', pre.map(c => `${c.name}${c.span ? ` (${c.span})` : ''}`).join(', ') + '.', 'uvod');
  Q({ k: 'ord', c: id, q: 'Order the periods of prehistory, oldest first.', items: pre.map(c => c.name) });
  const met = pre.filter(c => c.grp === 'Metal Age');
  if (met.length >= 3) Q({ k: 'ord', c: id, q: 'Order the metal ages, oldest first.', items: met.map(c => c.name) });
  toStage('kovine', id);
}
if (his.length >= 3) {
  const id = 'g-obd-zgod';
  card(id, 'The periods of history and their boundaries', his.map(c => `${c.name}: ${c.span}`).join('; ') + '.', 'uvod');
  Q({ k: 'ord', c: id, q: 'Order the periods of history, oldest first.', items: his.map(c => c.name) });
  Q({ k: 'mat', c: id, q: 'Match each period with its dates.', pairs: his.map(c => [c.name, c.span]) });
  toStage('zgod', id);
}

const civs = (D.civs || []).filter(c => c.name && c.river);
if (civs.length >= 3) {
  const id = 'g-reke';
  card(id, 'Along which rivers did the first civilisations arise?', civs.map(c => `${c.name} ${c.river}`).join('; ') + '.', 'civ');
  Q({ k: 'mat', c: id, q: 'Match each civilisation with the river it arose along.', pairs: civs.map(c => [c.name, c.river]) });
  for (const c of civs) Q({ k: 'mc', c: id, q: `Where did the civilisation of ${c.name} arise?`, right: c.river, wrong: civs.filter(x => x !== c).map(x => x.river).slice(0, 3) });
  toStage('civ', id);
}

const reEsc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = w => new RegExp(`(^|[^\\p{L}\\d])(${reEsc(w)})(?=$|[^\\p{L}\\d])`, 'iu');
const cardOf = id => D.cards.find(c => c.id === id);
const base = D.questions.slice();

const topicOf = id => (cardOf(id) || {}).t;
const inpTerms = base.filter(q => q.k === 'inp').map(q => ({ t: q.num ? q.accept[0] : (q.show || q.accept[0]), num: !!q.num, c: q.c, tp: topicOf(q.c) }));
const gapSeen = new Set();
for (const q of base) {
  if (q.k !== 'mc' && q.k !== 'inp') continue;
  const c = cardOf(q.c); if (!c || !c.a) continue;
  const term = q.k === 'mc' ? q.right : (q.num ? q.accept[0] : (q.show || q.accept[0]));
  if (!term || term.length < 3 || term.split(/\s+/).length > 4 || gapSeen.has(q.c + '|' + term.toLowerCase())) continue;
  const m = c.a.match(wordRe(term)); if (!m || wordRe(term).test(c.q)) continue;
  if (c.a.toLowerCase().split(term.toLowerCase()).length > 2) continue;
  let wrong = q.k === 'mc' ? q.wrong.slice() : mix(inpTerms.filter(x => x.num === !!q.num && x.t !== term && x.c !== q.c && (q.num || x.tp === topicOf(q.c))).map(x => x.t));
  wrong = [...new Set(wrong)].filter(w => w.toLowerCase() !== term.toLowerCase() && !wordRe(w).test(c.a)).slice(0, 3);
  if (wrong.length < 2) continue;
  gapSeen.add(q.c + '|' + term.toLowerCase());
  const at = m.index + m[1].length, pre = c.a.slice(0, at), post = c.a.slice(at + m[2].length);
  if ((pre + post).replace(/[^\p{L}\d]/gu, '').length < 12) continue;
  Q({ k: 'gap', c: q.c, q: c.q, pre, post, right: q.k === 'mc' ? q.right : m[2], wrong, ex: c.a });
}

for (const q of base.filter(x => x.k === 'srt')) {
  const bins = Object.entries(q.bins);
  for (const [b, xs] of bins) {
    if (xs.length < 2) continue;
    const other = bins.filter(([o, ys]) => o !== b && ys.length);
    if (!other.length) continue;
    const [ob, ys] = other[(rnd() * other.length) | 0], odd = ys[(rnd() * ys.length) | 0];
    Q({ k: 'odd', c: q.c, q: `Spot the odd one out: what does not belong in the group ${b}?`, right: odd, wrong: xs.slice(0, 3), ex: `${odd[0].toUpperCase() + odd.slice(1)} belongs in the group ${ob}. ${b}: ${xs.join(', ')}.` });
  }
}
for (const q of base.filter(x => x.k === 'mat' && x.pairs.length >= 3)) {
  const ps = mix(q.pairs).slice(0, 4), w = (rnd() * ps.length) | 0, alt = ps.filter((_, i) => i !== w).map(p => p[1]).find(r => r !== ps[w][1]);
  if (!alt) continue;
  const fake = `${ps[w][0]}: ${alt}`;
  Q({ k: 'odd', c: q.c, q: 'Spot the odd one out: which pair is wrong?', right: fake, wrong: ps.filter((_, i) => i !== w).map(p => `${p[0]}: ${p[1]}`), ex: `The correct one is ${ps[w][0]}: ${ps[w][1]}.` });
}
for (const s of SP) {
  const fs = (s.facts || []).filter(f => !/^(time|named)/i.test(f[0]));
  if (fs.length < 3) continue;
  for (const f of fs) {
    const o = SP.find(x => x.id !== s.id && (x.facts || []).some(g => g[0] === f[0] && g[1] !== f[1])); if (!o) continue;
    const of = o.facts.find(g => g[0] === f[0]);
    if (fs.some(g => g[1] === of[1])) continue;
    Q({ k: 'odd', c: 'g-kdo-' + s.id, q: `Spot the odd one out: what does not apply to the species ${s.name}?`, right: `${of[0]}: ${of[1]}`, wrong: fs.filter(g => g !== f).slice(0, 3).map(g => `${g[0]}: ${g[1]}`), ex: `That is true of ${o.name}. ${s.name}: ${low(f[0])}: ${f[1]}.` });
    break;
  }
}

const LBL = {};
SP.forEach(s => { if (s.tl) LBL[s.name] = s.tl; });
(D.column || []).forEach(c => { if (c.name && c.span) LBL[c.name] = c.span; });
for (const q of D.questions.filter(x => x.k === 'ord' && x.items.length >= 4)) {
  const hide = [...new Set([1 + ((rnd() * (q.items.length - 2)) | 0), q.items.length - 1 - ((rnd() * 2) | 0)])].slice(0, 2);
  for (const h of hide) {
    const item = q.items[h], rest = q.items.filter((_, i) => i !== h);
    Q({ k: 'line', c: q.c, q: `Where on the timeline does this belong: ${item}?`, item, items: rest, at: h, marks: rest.map(x => LBL[x] || ''), ex: q.items.map((x, i) => `${i + 1}. ${x}${LBL[x] ? ` (${LBL[x]})` : ''}`).join(', ') + '.' });
  }
}

export const GEN_COUNT = n;
