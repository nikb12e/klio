/* Klio · AI practice tasks with your own key (open source edition).
   Klio can write extra practice tasks from the notes on each card with a language model you choose. Bring your own key
   from OpenRouter, Anthropic or OpenAI. The key is stored only in this browser (localStorage "klio:ai") and is sent only
   to the provider you picked, directly from your browser. Nothing goes through any other server. */
import { addQuestions, cardBy } from './quiz.js';
import { esc } from './util.js';

export const AI_SETTINGS = true;
const CFG = 'klio:ai', CACHE = 'klio:aiq1:en', USE = 'klio:aiuse', DAILY = 40;
export const PROVIDERS = {
  openrouter: { name: 'OpenRouter', model: 'anthropic/claude-haiku-5.5', url: 'https://openrouter.ai/api/v1/chat/completions', keys: 'https://openrouter.ai/keys' },
  anthropic: { name: 'Anthropic', model: 'claude-haiku-5-5', url: 'https://api.anthropic.com/v1/messages', keys: 'https://console.anthropic.com/settings/keys' },
  openai: { name: 'OpenAI', model: 'gpt-4.1-mini', url: 'https://api.openai.com/v1/chat/completions', keys: 'https://platform.openai.com/api-keys' },
};

const SYSTEM = `You are an experienced history teacher at a secondary school. From a student's notes you build varied and precise exercises in clear, natural English.
Rules:
1. Use ONLY facts that are in the card's note. Do not invent anything and do not add information that is not in the note.
2. Every task checks understanding, not copying. Vary the angle: cause, consequence, comparison, definition, example, chronological order.
3. Wrong answers in multiple choice tasks are plausible and from the same topic, but clearly wrong according to the note.
4. Task types: "mc" (a question, one correct and three wrong answers), "tf" (a statement that is true or false; about half should be false), "inp" (a question with a short answer of one to three words, with a list of acceptable spellings), "ord" (order 3 to 5 short items in the correct chronological or logical order; only if the note contains a sequence).
4a. For every card at least one "inp" task, because recalling from memory strengthens knowledge more than recognising. At least one task should ask "why" or "how" (cause, consequence, significance), not only "what".
5. Every task has "ex": one short sentence explaining why the answer is correct.
6. Do not repeat tasks listed under "Already exists".
7. Return ONLY valid JSON with no extra text: {"items":[...]}.
Formats:
{"c":"ID","k":"mc","q":"...","right":"...","wrong":["...","...","..."],"ex":"..."}
{"c":"ID","k":"tf","q":"...","truth":true,"ex":"..."}
{"c":"ID","k":"inp","q":"...","accept":["...","..."],"ex":"..."}
{"c":"ID","k":"ord","q":"...","items":["first","second","third"],"ex":"..."}`;

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
export const config = () => { const c = read(CFG, {}); return c && c.key && PROVIDERS[c.provider] ? c : null; };

let cache = read(CACHE, {}) || {};
addQuestions(Object.values(cache).flat());
let busy = null, lastError = '';
export const aiCount = () => Object.values(cache).reduce((a, x) => a + x.length, 0);
export const aiStatus = () => { const c = config(); return c ? `${PROVIDERS[c.provider].name} · ${aiCount()} tasks` : 'off · add your key'; };

const s = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
/* keep only complete tasks of known types for the requested cards */
function clean(items, ids) {
  const out = [];
  for (const q of Array.isArray(items) ? items : []) {
    if (!q || !ids.has(q.c)) continue;
    const base = { c: q.c, k: q.k, q: s(q.q, 300), ex: s(q.ex, 300) };
    if (!base.q) continue;
    if (q.k === 'mc' && s(q.right, 160) && Array.isArray(q.wrong) && q.wrong.filter(w => s(w, 160)).length >= 3) out.push({ ...base, right: s(q.right, 160), wrong: q.wrong.map(w => s(w, 160)).filter(Boolean).slice(0, 3) });
    else if (q.k === 'tf' && typeof q.truth === 'boolean') out.push({ ...base, truth: q.truth });
    else if (q.k === 'ord' && Array.isArray(q.items) && q.items.filter(x => s(x, 80)).length >= 3) out.push({ ...base, items: q.items.map(x => s(x, 80)).filter(Boolean).slice(0, 5) });
    else if (q.k === 'inp' && Array.isArray(q.accept) && q.accept.filter(a => s(a, 60)).length) out.push({ ...base, accept: q.accept.map(a => s(a, 60)).filter(Boolean).slice(0, 6) });
  }
  return out;
}

/* one request to the chosen provider, returns the model's text */
async function complete(c, user) {
  const P = PROVIDERS[c.provider], model = c.model || P.model;
  if (c.provider === 'anthropic') {
    const r = await fetch(P.url, { method: 'POST', headers: { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 3500, temperature: .85, system: SYSTEM, messages: [{ role: 'user', content: user }] }) });
    if (!r.ok) throw new Error(`${P.name} ${r.status}`);
    const j = await r.json(); return (j.content || []).map(x => x.text || '').join('');
  }
  const headers = { Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' };
  if (c.provider === 'openrouter') headers['X-Title'] = 'Klio';
  const r = await fetch(P.url, { method: 'POST', headers, body: JSON.stringify({ model, temperature: .85, max_tokens: 3500, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] }) });
  if (!r.ok) throw new Error(`${P.name} ${r.status}`);
  const j = await r.json(); return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}
const parse = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); return a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : {}; };

/* add tasks for the cards that have the fewest; at most 6 cards and one request at a time, up to 18 tasks per concept, at most 40 requests a day */
export function aiFill(ids, era) {
  const c = config(); if (!c || busy) return busy || Promise.resolve(0);
  const day = new Date().toISOString().slice(0, 10), use = read(USE, {});
  if (use.day === day && use.n >= DAILY) return Promise.resolve(0);
  const need = [...new Set(ids)].filter(id => cardBy[id] && cardBy[id].a && (cache[id] || []).length < 12).sort((a, b) => (cache[a] || []).length - (cache[b] || []).length).slice(0, 6);
  if (!need.length) return Promise.resolve(0);
  busy = (async () => {
    try {
      write(USE, { day, n: (use.day === day ? use.n : 0) + 1 });
      const user = `Period: ${era}\nFor every card build 3 tasks of different types (at least one "inp", at least one "mc" or "tf", "ord" only for sequences).\nCards:\n` +
        need.map(id => { const have = (cache[id] || []).map(x => x.q); return `[${id}] Question in the notes: ${cardBy[id].q}\nNote: ${cardBy[id].a}${have.length ? `\nAlready exists: ${have.join(' | ')}` : ''}`; }).join('\n\n');
      const items = clean(parse(await complete(c, user)).items, new Set(need));
      for (const q of items) (cache[q.c] = cache[q.c] || []).push(q);
      for (const k in cache) cache[k] = cache[k].slice(-18);
      write(CACHE, cache); lastError = '';
      return addQuestions(items);
    } catch (e) { lastError = String(e.message || e); return 0; } finally { busy = null; }
  })();
  return busy;
}

/* settings window: provider, key and model; "Test" sends one small request */
export function aiSettings(game) {
  game.modal((box, close) => {
    const c = read(CFG, {}) || {}, st = { provider: PROVIDERS[c.provider] ? c.provider : 'openrouter', key: c.key || '', model: c.model || '' };
    const draw = (msg = '') => {
      const cur = st.provider, P = PROVIDERS[cur];
      box.innerHTML = `<div class="vad"><div class="menu__h"><div><span class="kick">Settings</span><h2>AI tasks</h2></div><button class="ibtn" data-x aria-label="Close">✕</button></div>
        <p class="vad__note">Klio can write extra practice tasks from your notes with a language model. Use your own key from OpenRouter, Anthropic or OpenAI. The key stays in this browser and is sent only to the provider you choose. Requests cost a little on your provider account (Klio sends at most ${DAILY} small requests a day).</p>
        <form class="aiset" style="display:grid;gap:10px;margin-top:12px">
          <label class="kick" for="ai-p">Provider</label>
          <select id="ai-p" class="auth__in" name="p">${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${v.name}</option>`).join('')}</select>
          <label class="kick" for="ai-k">API key · <a href="${P.keys}" target="_blank" rel="noopener" style="text-decoration:underline">get one</a></label>
          <input id="ai-k" class="auth__in" name="k" type="password" autocomplete="off" spellcheck="false" placeholder="paste your key" value="${esc(st.key)}">
          <label class="kick" for="ai-m">Model</label>
          <input id="ai-m" class="auth__in" name="m" autocomplete="off" spellcheck="false" value="${esc(st.model || P.model)}">
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gbtn gbtn--gold" data-a="save">Save</button><button class="gbtn" data-a="test" type="button">Test</button><button class="gbtn" data-a="off" type="button">Remove key</button></div>
          <p class="vad__note" aria-live="polite">${esc(msg || (config() ? `On · ${aiCount()} AI tasks on this device` : 'Off'))}</p>
        </form></div>`;
      box.querySelector('[data-x]').onclick = () => close(0);
      const form = box.querySelector('form'), get = () => ({ provider: form.p.value, key: form.k.value.trim(), model: form.m.value.trim() || PROVIDERS[form.p.value].model });
      form.oninput = () => { st.key = form.k.value.trim(); st.model = form.m.value.trim(); };
      box.querySelector('select').onchange = () => { st.provider = form.p.value; st.model = ''; draw(); };
      form.onsubmit = e => { e.preventDefault(); const v = get(); if (!v.key) return draw('Paste a key first.'); write(CFG, v); draw('Saved. New tasks appear during practice.'); };
      box.querySelector('[data-a="off"]').onclick = () => { try { localStorage.removeItem(CFG); } catch (e) {} st.key = ''; draw('Key removed. AI tasks are off.'); };
      box.querySelector('[data-a="test"]').onclick = async () => {
        const v = get(); if (!v.key) return draw('Paste a key first.');
        draw('Testing …');
        try { const t = await complete(v, 'Reply with this JSON only: {"items":[]}'); parse(t); draw(`It works: ${PROVIDERS[v.provider].name} answered. Press Save to keep the key.`); }
        catch (e) { draw(`It did not work (${String(e.message || e)}). Check the key, the model name and your credit.`); }
      };
    };
    draw(lastError ? `Last request failed: ${lastError}` : '');
  });
}
