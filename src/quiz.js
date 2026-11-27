/* Klio game · all six question types, learning sessions and FSRS 5 spaced repetition */
import './gen.js';
import { esc, shuffle, norm, lev } from './util.js';
import { STAGES } from './content.js';
import * as F from './srs.js';

const D = window.KLIO;
export const cardBy = Object.fromEntries(D.cards.map(c => [c.id, c]));
const qByCard = {}; D.questions.forEach(q => (qByCard[q.c] = qByCard[q.c] || []).push(q));
export const STAGE_OF = {};
STAGES.forEach((s, k) => s.cards.forEach(id => { if (STAGE_OF[id] == null) STAGE_OF[id] = k; }));

/* storage: localStorage keys prefixed with klio: */
const SYNC = new Set(['p', 'igra', 'q', 'mute', 'w', 'prof']);
const store = {
  get(k, d) { try { const v = localStorage.getItem('klio:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('klio:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } if (window.__klioSync && SYNC.has(k)) window.__klioSync(); },
};
export { store };

let P = store.get('p', {});
let WK = store.get('w', {});
let PROF = Object.assign(F.blankProfile(), store.get('prof', {}));
export const reload = () => { P = store.get('p', {}); WK = store.get('w', {}); PROF = Object.assign(F.blankProfile(), store.get('prof', {})); };
export const st = id => F.migrate(P[id]);
export const profile = () => PROF;
export const topicWeak = () => WK;
const HARD = new Set(['inp', 'ord', 'mat', 'srt']);

/* grades one card; returns data for the reward */
export function grade(id, res, o = {}) {
  P = store.get('p', P);
  const c = st(id), lvl0 = F.level(c), due0 = F.isDue(c);
  let g = res === 1 ? 3 : res ? 2 : 1;
  if (g === 3 && o.first !== false && o.ms && o.ms < 6000 && F.run(c) >= 2 && !HARD.has(o.kind)) g = 4;
  const n = F.review(c, g, Date.now(), o.first !== false);
  P[id] = n; store.set('p', P);
  if (o.first !== false) { const sk = STAGE_OF[id]; F.topicUpdate(WK, 's' + (sk ?? 'x'), res < 1); store.set('w', WK); }
  return { g, card: n, was: lvl0, due0, now: F.level(n) };
}
/* profile: XP, streak, daily goal */
export function award(xp, correct, n = 1) {
  const d = F.touchDay(PROF);
  PROF.xp += xp; PROF.total += n; PROF.correct += correct; d.n += n; d.c += correct; d.x += xp;
  store.set('prof', PROF);
}
export function bump(key, n = 1) { const d = F.touchDay(PROF); d[key] = (d[key] || 0) + n; store.set('prof', PROF); }
export function noteCombo(c) { if (c > (PROF.best || 0)) { PROF.best = c; store.set('prof', PROF); } }

export const isDue = id => F.isDue(st(id));
export const mastery = ids => ids.length ? ids.reduce((a, id) => a + F.strength(st(id)), 0) / ids.length : 0;
export const levelOf = id => F.level(st(id));
export const dueIds = ids => ids.filter(isDue);
export const weakIds = ids => ids.filter(id => F.isWeak(st(id))).sort((a, b) => F.weakness(st(b)) - F.weakness(st(a)));
export const newIds = ids => ids.filter(id => !st(id).reps);
export function nextDue(ids) { let m = Infinity; for (const id of ids) { const c = st(id); if (c.reps && c.due < m) m = c.due; } return m; }
export function weakTopics(maxStage, k = 3) {
  const out = [];
  for (let s = 0; s <= maxStage && s < STAGES.length; s++) { if (!STAGES[s].cards.length) continue; const e = F.topicE(WK['s' + s]); if (e > .18) out.push({ s, e }); }
  return out.sort((a, b) => b.e - a.e).slice(0, k);
}
export const avgR = ids => { const xs = ids.map(st).filter(c => c.reps); return xs.length ? xs.reduce((a, c) => a + F.R(c), 0) / xs.length : 0; };

/* picks the cards for a round: due first, then new ones from the current age, mistakes, then the most forgotten */
export function buildQueue(pool, n, o = {}) {
  const now = Date.now(), fresh = o.fresh || [], used = new Set(), out = [];
  const take = (arr, k) => { for (const id of arr) { if (out.length >= n || k <= 0) break; if (used.has(id) || !qByCard[id]) continue; used.add(id); out.push(id); k--; } };
  const due = pool.filter(id => F.isDue(st(id), now)).sort((a, b) => F.R(st(a), now) - F.R(st(b), now));
  const weak = pool.filter(id => F.isWeak(st(id))).sort((a, b) => F.weakness(st(b), now) - F.weakness(st(a), now));
  const nw = (fresh.length ? fresh : pool).filter(id => !st(id).reps);
  const rest = pool.filter(id => st(id).reps).sort((a, b) => F.R(st(a), now) - F.R(st(b), now));
  const newSlots = o.newMax ?? Math.max(1, Math.round(n * .4));
  take(due, Math.max(n - Math.min(newSlots, nw.length), Math.ceil(n * .6)));
  take(nw, newSlots);
  take(weak, n);
  take(due, n);
  take(rest, n);
  take(nw, n);
  take(shuffle(pool.slice()), n);
  return o.keepOrder ? out : interleave(out);
}
/* shuffles, keeping consecutive cards from different ages where possible */
function interleave(ids) {
  const a = shuffle(ids.slice());
  for (let i = 1; i < a.length; i++) if (STAGE_OF[a[i]] === STAGE_OF[a[i - 1]]) { const j = a.findIndex((x, k) => k > i && STAGE_OF[x] !== STAGE_OF[a[i - 1]]); if (j > 0) [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* picks a question for a card: a different kind than last time, mature cards get harder kinds */
const lastKind = {};
export function questionFor(id, o = {}) {
  const qs = (qByCard[id] || []).filter(x => !o.kinds || o.kinds.includes(x.k)); if (!qs.length) return null;
  const c = st(id), lv = F.level(c), prev = lastKind[id];
  const scored = qs.map(q => {
    let w = Math.random() * 2;
    if (q.id === prev) w -= 6;
    if (o.redo && q.id === o.avoid) w -= 8;
    if (lv === 'new' && (q.k === 'mc' || q.k === 'tf')) w += 2;
    if ((lv === 'young' || lv === 'mature') && HARD.has(q.k)) w += 2.5;
    if (lv === 'mature' && q.k === 'tf') w -= 1;
    return { q, w };
  }).sort((a, b) => b.w - a.w);
  const q = scored[0].q; lastKind[id] = q.id; return q;
}
export function pickQuestion(cardIds, avoid = []) {
  const pool = cardIds.filter(id => qByCard[id] && !avoid.includes(id));
  const ids = buildQueue(pool.length ? pool : cardIds.filter(id => qByCard[id]), 1, { newMax: 1 });
  return ids.length ? questionFor(ids[0]) : null;
}
export const hasQ = id => !!qByCard[id];

/* ---------- learning session: a round of questions with a relearning round for mistakes ----------
   cfg: { ids, title, kicker, mult, relearn, maxRedo, sfx(res), onDone } returns a summary */
export function runSession(box, cfg) {
  return new Promise(resolve => {
    const queue = cfg.ids.map(id => ({ id, redo: 0 }));
    const total0 = queue.length;
    const S = { n: 0, first: 0, firstOk: 0, fixed: 0, earned: 0, xp: 0, combo: 0, best: 0, missed: [], ups: [], res: [] };
    const mult = cfg.mult || 1;
    box.innerHTML = `<div class="ss">
      <div class="ss__top"><div class="ss__t"><span class="kick">${esc(cfg.kicker || 'Learning')}</span><b>${esc(cfg.title || 'Round of questions')}</b></div>
        <div class="ss__stats"><span class="ss__combo" hidden></span><span class="ss__gain">${ICON_K}<b>0</b></span><button class="ss__x" aria-label="Quit practice" title="Quit practice"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>
      <div class="ss__bar"><i></i></div>
      <div class="qz"></div></div>`;
    const bar = box.querySelector('.ss__bar i'), gainEl = box.querySelector('.ss__gain b'), comboEl = box.querySelector('.ss__combo'), qzEl = box.querySelector('.qz');
    const upd = () => {
      const done = S.n, all = done + queue.length;
      bar.style.width = `${Math.round(done / Math.max(1, all) * 100)}%`;
      gainEl.textContent = fmt(S.earned);
      comboEl.hidden = S.combo < 2; comboEl.textContent = `streak ${S.combo}`;
      comboEl.classList.remove('is-pop'); void comboEl.offsetWidth; if (S.combo >= 2) comboEl.classList.add('is-pop');
    };
    upd();
    let ended = false, iv = 0;
    box.querySelector('.ss__x').onclick = () => { if (ended) return; ended = true; clearInterval(iv); S.aborted = !cfg.sprint; S.total0 = total0; resolve(S); };
    if (cfg.sprint) {
      let left = cfg.sprint; const tEl = document.createElement('span'); tEl.className = 'ss__time'; tEl.textContent = left + ' s'; box.querySelector('.ss__stats').prepend(tEl);
      iv = setInterval(() => { left--; tEl.textContent = Math.max(0, left) + ' s'; tEl.classList.toggle('is-low', left <= 10); if (left <= 0) { clearInterval(iv); S.timeUp = true; finish(); } }, 1000);
    }
    const step = async () => {
      if (ended) return;
      if (!queue.length) { finish(); return; }
      const it = queue.shift();
      const q = questionFor(it.id, { redo: it.redo > 0, avoid: it.qid, kinds: cfg.kinds });
      if (!q) { if (cfg.sprint && !queue.length) { finish(); return; } step(); return; }
      it.qid = q.id;
      const c0 = st(it.id), lv0 = F.level(c0);
      const tag = it.redo ? 'Relearning' : lv0 === 'new' ? 'New' : F.isDue(c0) ? 'Review' : F.isWeak(c0) ? 'Weak spot' : '';
      const kicker = cfg.sprint ? `Question ${S.n + 1}` : `${S.n + 1} of ${S.n + 1 + queue.length}`;
      const r = await renderQuestion(qzEl, q, {
        kicker, tag, okText: cfg.okText, auto: !!cfg.sprint,
        onResult: r => {
          const first = !it.redo;
          const gr = grade(it.id, r.res, { first, ms: r.ms, kind: q.k });
          let gain = 0, xp = 0, lines = [];
          if (r.res === 1) {
            S.combo++; S.best = Math.max(S.best, S.combo); noteCombo(S.combo);
            if (first) { S.firstOk++; gain = 1 + (HARD.has(q.k) ? 1 : 0) + (gr.due0 ? 1 : 0) + (S.combo > 0 && S.combo % 3 === 0 ? 1 : 0); xp = 10 + Math.min(10, S.combo); }
            else { S.fixed++; bump('f'); gain = 1; xp = 6; lines.push('Mistake fixed. This is exactly what pays off most.'); }
            if (gr.was !== 'mature' && gr.now === 'mature') { S.ups.push(it.id); bump('u'); lines.push('This concept is now mastered.'); }
          } else {
            S.combo = 0; xp = r.res ? 5 : 2;
            if (r.res && first) gain = .5;
            if (first) S.missed.push(it.id);
            if (cfg.relearn !== false && it.redo < (cfg.maxRedo ?? 3)) {
              queue.splice(Math.min(2, queue.length), 0, { id: it.id, redo: it.redo + 1, qid: q.id });
              lines.push(queue.length > 1 ? 'This concept comes back in two questions, with a different question.' : 'This concept comes back right away, with a different question.');
            } else lines.push(`Next review in ${F.human(gr.card.due - Date.now())}.`);
          }
          if (first) S.first++;
          gain *= mult; S.earned += gain; S.xp += xp; S.n++; S.res.push(r.res);
          award(xp, r.res === 1 ? 1 : 0);
          if (cfg.sfx) cfg.sfx(r.res, S.combo);
          upd();
          const g = gain ? `<span>+${fmt(gain)} ${ICON_K}</span>` : '';
          return `<div class="qz__gain">${g}<span>+${xp} XP</span>${S.combo >= 2 ? `<span>streak ${S.combo}</span>` : ''}</div>${lines.map(l => `<p class="qz__line">${esc(l)}</p>`).join('')}`;
        },
      });
      void r; if (!ended) step();
    };
    const finish = () => { if (ended) return; ended = true; clearInterval(iv); S.total0 = total0; resolve(S); };
    step();
  });
}
export const ICON_K = '<svg class="ic ic--k" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.6 6.1 6.4.6-4.9 4.3 1.5 6.4L12 16.6l-5.6 3.3 1.5-6.4L3 9.2l6.4-.6z"/></svg>';
export const fmt = v => (Math.round(v * 10) / 10).toString();

export const answerText = q => {
  if (q.k === 'mc') return q.right;
  if (q.k === 'tf') return q.truth ? 'True.' : 'False.';
  if (q.k === 'inp') return q.show || q.accept[0];
  if (q.k === 'ord') return q.items.map((x, i) => `${i + 1}. ${x}`).join(', ');
  if (q.k === 'mat') return q.pairs.map(p => `${p[0]}: ${p[1]}`).join('; ');
  if (q.k === 'srt') return Object.entries(q.bins).map(([b, xs]) => `${b}: ${xs.join(', ')}`).join('. ');
  return '';
};

/* renders a question into a container; returns a promise with the result */
export function renderQuestion(el, q, opts = {}) {
  return new Promise(done => {
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    const card = cardBy[q.c];
    el.innerHTML = `
      <div class="qz__kicker">${esc(opts.kicker || 'Question')}${opts.tag ? `<span class="qz__tag">${esc(opts.tag)}</span>` : ''}</div>
      <h3 class="qz__q">${esc(q.q)}</h3>
      <div class="qz__body"></div>
      <div class="qz__fb" hidden></div>
      <div class="qz__foot"><button class="gbtn gbtn--gold" id="qz-go" disabled>${opts.exam ? 'Confirm' : 'Check'}</button></div>`;
    const body = $('.qz__body'), go = $('#qz-go');
    let ready = () => false, submit = () => ({ res: 0 }), lock = () => {};
    const refresh = () => { go.disabled = !ready(); };
    const t0 = performance.now();
    const finish = r => {
      r.ms = performance.now() - t0;
      lock(!opts.exam);
      const extra = opts.onResult ? opts.onResult(r) || '' : '';
      if (opts.exam) { done(r); return; }
      const fb = $('.qz__fb'); fb.hidden = false;
      const cls = r.res === 1 ? 'ok' : r.res ? 'half' : 'no';
      const head = r.res === 1 ? (opts.okText || 'Correct') : r.res ? 'Partly correct' : 'Not correct';
      fb.className = 'qz__fb is-' + cls;
      fb.innerHTML = `<b>${head}</b>${r.res !== 1 ? `<p><span>Correct answer:</span> ${esc(answerText(q))}</p>` : ''}${q.ex ? `<p>${esc(q.ex)}</p>` : ''}${card && r.res !== 1 ? `<p class="qz__note"><span>From the notes:</span> ${esc(card.a)}</p>` : ''}${extra}`;
      go.textContent = 'Continue'; go.disabled = false;
      go.onclick = () => done(r);
      if (opts.auto) setTimeout(() => done(r), r.res === 1 ? 500 : 1500);
      go.focus({ preventScroll: true });
    };
    go.onclick = () => { if (!ready()) return; const r = submit(); finish(r); };

    if (q.k === 'mc' || q.k === 'tf') {
      const opts2 = q.k === 'mc' ? shuffle([q.right, ...q.wrong]) : ['True', 'False'];
      const good = q.k === 'mc' ? q.right : (q.truth ? 'True' : 'False');
      body.innerHTML = `<div class="qz__opts${q.k === 'tf' ? ' is-tf' : ''}">${opts2.map((o, i) => `<button class="qz__opt" data-o="${esc(o)}">${q.k === 'mc' ? `<i>${'ABCD'[i]}</i>` : ''}<span>${esc(o)}</span></button>`).join('')}</div>`;
      let pick = null;
      $$('.qz__opt').forEach(b => b.onclick = () => { if (go.textContent === 'Continue') return; pick = b.dataset.o; $$('.qz__opt').forEach(x => x.classList.toggle('is-sel', x === b)); refresh(); if (!opts.exam) { const r = submit(); finish(r); } });
      ready = () => pick != null;
      submit = () => { const res = pick === good ? 1 : 0; lock = show => { $$('.qz__opt').forEach(x => { x.disabled = true; if (show) { if (x.dataset.o === good) x.classList.add('is-ok'); else if (x.dataset.o === pick) x.classList.add('is-no'); } }); }; return { res, given: pick }; };
    } else if (q.k === 'inp') {
      body.innerHTML = `<input class="qz__in" id="qz-in" type="text" inputmode="${q.num ? 'numeric' : 'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${q.num ? 'Type the year' : 'Type your answer'}">`;
      const f = $('#qz-in'); f.oninput = refresh; setTimeout(() => f.focus({ preventScroll: true }), 250);
      f.onkeydown = e => { if (e.key === 'Enter' && ready() && go.textContent !== 'Continue') go.click(); };
      ready = () => f.value.trim().length > 0;
      submit = () => {
        const v = f.value.trim(); let res = 0;
        if (q.num) res = v.replace(/\D/g, '') === q.accept[0] ? 1 : 0;
        else { const n = norm(v), acc = q.accept.map(norm); if (acc.includes(n)) res = 1; else if (acc.some(a => a.length >= 5 && lev(a, n) <= 1)) res = .5; }
        lock = show => { f.readOnly = true; if (show) f.classList.add(res === 1 ? 'is-ok' : res ? 'is-half' : 'is-no'); };
        return { res, given: v };
      };
    } else if (q.k === 'ord') {
      const pool = shuffle(q.items.map((x, i) => i)); let placed = [];
      body.innerHTML = `<div class="qz__slots"></div><div class="qz__pool"></div><p class="qz__hint">Tap the items in order. Tap a placed item to put it back.</p>`;
      const draw = () => {
        $('.qz__slots').innerHTML = q.items.map((_, i) => `<div class="qz__slot"><em>${i + 1}</em>${placed[i] != null ? `<button class="qz__tok" data-i="${placed[i]}">${esc(q.items[placed[i]])}</button>` : ''}</div>`).join('');
        $('.qz__pool').innerHTML = pool.filter(i => !placed.includes(i)).map(i => `<button class="qz__tok" data-i="${i}">${esc(q.items[i])}</button>`).join('');
        refresh();
      };
      body.onclick = e => { const b = e.target.closest('.qz__tok'); if (!b || b.disabled) return; const i = +b.dataset.i; placed = placed.includes(i) ? placed.filter(x => x !== i) : [...placed, i]; draw(); };
      draw();
      ready = () => placed.length === q.items.length;
      submit = () => { const right = placed.filter((v, i) => v === i).length, n = q.items.length; const res = right === n ? 1 : right >= n - 2 ? .5 : 0;
        lock = show => { $$('.qz__slot').forEach((s, i) => { const b = s.querySelector('.qz__tok'); b.disabled = true; if (show) b.classList.add(placed[i] === i ? 'is-ok' : 'is-no'); }); };
        return { res, given: placed.map(i => q.items[i]).join(', ') }; };
    } else if (q.k === 'mat') {
      const L = q.pairs.map(p => p[0]), R = shuffle(q.pairs.map((p, i) => i)); const pair = {}; let sel = null;
      body.innerHTML = `<div class="qz__match"><div class="qz__col" id="mL"></div><div class="qz__col" id="mR"></div></div><p class="qz__hint">Tap a term on the left, then its match on the right.</p>`;
      const draw = () => {
        $('#mL').innerHTML = L.map((x, i) => `<button class="qz__mi${sel === i ? ' is-sel' : ''}" data-l="${i}" data-n="${pair[i] != null ? i + 1 : ''}">${esc(x)}</button>`).join('');
        $('#mR').innerHTML = R.map(r => { const l = Object.keys(pair).find(k => pair[k] === r); return `<button class="qz__mi" data-r="${r}" data-n="${l != null ? +l + 1 : ''}">${esc(q.pairs[r][1])}</button>`; }).join('');
        refresh();
      };
      body.onclick = e => { const b = e.target.closest('.qz__mi'); if (!b || b.disabled) return;
        if (b.dataset.l != null) { const i = +b.dataset.l; if (pair[i] != null) { delete pair[i]; sel = i; } else sel = sel === i ? null : i; }
        else { const r = +b.dataset.r; const owner = Object.keys(pair).find(k => pair[k] === r); if (sel != null) { if (owner != null) delete pair[owner]; pair[sel] = r; sel = null; } else if (owner != null) delete pair[owner]; }
        draw(); };
      draw();
      ready = () => Object.keys(pair).length === L.length;
      submit = () => { const right = L.filter((_, i) => pair[i] === i).length, res = right === L.length ? 1 : right >= L.length / 2 ? .5 : 0;
        lock = show => { $$('.qz__mi').forEach(b => { b.disabled = true; if (!show) return; const ok = b.dataset.l != null ? pair[+b.dataset.l] === +b.dataset.l : (() => { const l = Object.keys(pair).find(k => pair[k] === +b.dataset.r); return l != null && +l === +b.dataset.r; })(); b.classList.add(ok ? 'is-ok' : 'is-no'); }); };
        return { res, given: L.map((x, i) => `${x}: ${q.pairs[pair[i]][1]}`).join('; ') }; };
    } else if (q.k === 'srt') {
      const bins = Object.keys(q.bins), items = shuffle(bins.flatMap(b => q.bins[b].map(x => ({ x, b })))); const at = {}; let sel = null;
      body.innerHTML = `<div class="qz__pool" id="sp"></div><div class="qz__bins" id="sb"></div><p class="qz__hint">Tap a tile, then a group.</p>`;
      const draw = () => {
        $('#sp').innerHTML = items.map((it, i) => at[i] == null ? `<button class="qz__tok${sel === i ? ' is-sel' : ''}" data-i="${i}">${esc(it.x)}</button>` : '').join('');
        $('#sb').innerHTML = bins.map(b => `<div class="qz__bin${sel != null ? ' is-armed' : ''}" data-b="${esc(b)}"><b>${esc(b)}</b><div>${items.map((it, i) => at[i] === b ? `<button class="qz__tok" data-i="${i}">${esc(it.x)}</button>` : '').join('')}</div></div>`).join('');
        refresh();
      };
      body.onclick = e => { const tok = e.target.closest('.qz__tok'), bin = e.target.closest('.qz__bin'); if (tok && tok.disabled) return;
        if (tok) { const i = +tok.dataset.i; if (at[i] != null) { delete at[i]; sel = null; } else sel = sel === i ? null : i; }
        else if (bin && sel != null) { at[sel] = bin.dataset.b; sel = null; }
        draw(); };
      draw();
      ready = () => items.every((_, i) => at[i] != null);
      submit = () => { const right = items.filter((it, i) => at[i] === it.b).length, res = right === items.length ? 1 : right / items.length >= .6 ? .5 : 0;
        lock = show => { $$('#sb .qz__tok').forEach(b => { b.disabled = true; if (show) b.classList.add(at[+b.dataset.i] === items[+b.dataset.i].b ? 'is-ok' : 'is-no'); }); };
        return { res, given: '' }; };
    }
  });
}
