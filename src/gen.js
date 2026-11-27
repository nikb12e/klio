/* Klio · extra practice material built only from the notes data (species, periods, rivers of civilisations).
   Adds cards and questions: identify a species by a trait, order species in time, order periods, match a civilisation with its river. */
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

/* 1. identify a species by a trait from the notes */
for (const s of SP) {
  const fs = (s.facts || []).filter(f => !/^(time|named)/i.test(f[0]));
  if (fs.length < 2) continue;
  const id = 'g-kdo-' + s.id;
  card(id, `How do you recognise ${s.name}?`, `${s.name}: ${fs.map(f => `${low(f[0])}: ${f[1]}`).join('; ')}.`, 'clovek');
  let made = 0;
  for (const f of fs) {
    if (made >= 3) break;
    const same = SP.filter(o => o.id !== s.id && (o.facts || []).some(g => g[0] === f[0] && g[1] === f[1]));
    if (same.length) continue;
    const wrong = mix(SP.filter(o => o.id !== s.id).map(o => o.name)).slice(0, 3);
    if (wrong.length < 3) continue;
    Q({ k: 'mc', c: id, q: `Which species fits this description? ${f[0]}: ${f[1]}.`, right: s.name, wrong, ex: `${s.name}: ${low(f[0])}: ${f[1]}.` });
    made++;
  }
  /* a statement that is true of a different species */
  for (const f of fs) {
    const o = SP.find(x => x.id !== s.id && (x.facts || []).some(g => g[0] === f[0] && g[1] !== f[1]));
    if (!o) continue;
    const of = o.facts.find(g => g[0] === f[0]);
    Q({ k: 'tf', c: id, q: `${s.name}: ${low(of[0])}: ${of[1]}.`, truth: false, ex: `That is true of ${o.name}. ${s.name}: ${low(f[0])}: ${f[1]}.` });
    break;
  }
  toStage(SP_STAGE[s.id], id);
}

/* 2. species on the timeline */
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

/* 3. periods of prehistory and history in order */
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

/* 4. civilisations and their rivers */
const civs = (D.civs || []).filter(c => c.name && c.river);
if (civs.length >= 3) {
  const id = 'g-reke';
  card(id, 'Along which rivers did the first civilisations arise?', civs.map(c => `${c.name} ${c.river}`).join('; ') + '.', 'civ');
  Q({ k: 'mat', c: id, q: 'Match each civilisation with the river it arose along.', pairs: civs.map(c => [c.name, c.river]) });
  for (const c of civs) Q({ k: 'mc', c: id, q: `Where did the civilisation of ${c.name} arise?`, right: c.river, wrong: civs.filter(x => x !== c).map(x => x.river).slice(0, 3) });
  toStage('civ', id);
}

export const GEN_COUNT = n;
