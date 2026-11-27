/* Klio · learning engine: FSRS 5 spaced repetition, weak topics, mistakes, XP, day streak.
   Per card record (localStorage klio:p): S stability in days, D difficulty 1..10, reps, lapses, last, due,
   seen, ok, hist (last 12 first attempts), errs, lq (last question kind) and the derived b, d, n (legacy box fields). */

/* ---------- FSRS 5 ---------- */
const W = [.40255, 1.18385, 3.173, 15.69105, 7.1949, .5345, 1.4604, .0046, 1.54575, .1192, 1.01925, 1.9395, .11, .29605, 2.2698, .2315, 2.9898, .51655, .6621];
const DECAY = -.5, FACTOR = 19 / 81, DAY = 864e5, RETENTION = .9;
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const retr = (t, S) => (1 + FACTOR * t / S) ** DECAY;
const ivl = (S, r) => S / FACTOR * (r ** (1 / DECAY) - 1);
const S0 = g => Math.max(W[g - 1], .1);
const D0 = g => cl(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);
const nextD = (d, g) => { const n = d - W[6] * (g - 3) * ((10 - d) / 9); return cl(W[7] * D0(4) + (1 - W[7]) * n, 1, 10); };
const recallS = (d, s, r, g) => s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
const forgetS = (d, s, r) => Math.min(s, W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp(W[14] * (1 - r)));
const shortS = (s, g) => s * Math.exp(W[17] * (g - 3 + W[18]));
function interval(S, g) { let t = ivl(S, RETENTION); if (g === 1) t = Math.min(t, 1); return t >= 1 ? Math.round(t) : Math.max(t, 10 / 1440); }

export const blank = () => ({ S: 0, D: 0, reps: 0, lapses: 0, last: 0, due: 0, seen: 0, ok: 0, hist: [], errs: 0, b: 0, d: 0, n: 0 });

/* converts the old Leitner box record {b,d,n} to FSRS */
const OLD_S = [.3, .4, 1, 2, 4, 7];
export function migrate(c) {
  if (!c) return blank();
  if (c.S != null && c.reps != null) return c;
  const x = blank();
  if (!c.n) return x;
  x.S = OLD_S[c.b || 0]; x.D = c.b >= 4 ? 4 : c.b >= 2 ? 5.5 : 7; x.reps = c.n; x.seen = c.n;
  x.ok = Math.round(c.n * Math.min(1, .4 + (c.b || 0) * .12)); x.lapses = c.b <= 1 && c.n > 1 ? 1 : 0;
  x.due = c.d || Date.now(); x.last = Math.max(0, x.due - x.S * DAY);
  x.hist = c.b >= 3 ? [1, 1] : c.b >= 1 ? [1] : [0];
  return derive(x);
}

/* derived legacy fields, kept for compatibility and merging */
function derive(c) {
  c.b = !c.reps ? 0 : cl(Math.round(Math.log2(c.S + 1) * 1.7), 1, 5);
  c.d = c.due; c.n = c.seen;
  return c;
}

export const R = (c, now = Date.now()) => !c || !c.reps ? 0 : retr(Math.max(0, (now - c.last) / DAY), c.S);
export const run = c => { if (!c || !c.reps) return 0; let k = 0; const h = c.hist || []; for (let i = h.length - 1; i >= 0 && h[i] === 1; i--) k++; return k; };
/* new, learn, young, mature: mature also requires at least one day of stability */
export function level(c) { if (!c || !c.reps) return 'new'; const k = run(c); return k >= 2 && c.S >= 1 ? 'mature' : k >= 1 ? 'young' : 'learn'; }
export function weakness(c, now = Date.now()) {
  if (!c || !c.reps) return 0;
  const acc = c.seen ? c.ok / c.seen : 1;
  return c.lapses * 2 + (c.errs || 0) * .6 + (1 - acc) * 4 + (1 - R(c, now)) * 5 + (c.D || 5) / 5;
}
export const isWeak = c => !!c && c.reps > 0 && (c.lapses > 0 || (c.errs || 0) > 0 || c.D > 6);
export const isDue = (c, now = Date.now()) => !!c && c.reps > 0 && c.due <= now;
/* mastery 0..1 for display and for the council of elders requirement */
export function strength(c, now = Date.now()) {
  const lv = level(c);
  if (lv === 'new') return 0;
  const r = R(c, now);
  if (lv === 'learn') return .12 * r;
  if (lv === 'young') return (.35 + .15 * Math.min(1, c.S / 3)) * (.6 + .4 * r);
  return (.75 + .25 * Math.min(1, c.S / 21)) * (.7 + .3 * r);
}

/* one review: g 1 again, 2 hard, 3 good, 4 easy. first: first attempt in the session (goes into the history) */
export function review(c0, g, now = Date.now(), first = true) {
  const c = { ...migrate(c0), hist: [...(c0 && c0.hist || [])] };
  if (!c.reps) { c.S = S0(g); c.D = D0(g); }
  else {
    const el = (now - c.last) / DAY;
    if (el < .5) { c.S = Math.max(.05, shortS(c.S, g)); c.D = nextD(c.D, g); }
    else { const r = retr(el, c.S), d = c.D; c.D = nextD(d, g); c.S = g === 1 ? forgetS(d, c.S, r) : recallS(d, c.S, r, g); }
  }
  c.S = cl(c.S, .05, 36500);
  c.reps++; c.seen++;
  if (g >= 3) c.ok++;
  if (g === 1) { c.lapses += first ? 1 : 0; c.errs = (c.errs || 0) + 1; }
  if (g === 2) c.errs = (c.errs || 0) + .5;
  if (first) { c.hist.push(g >= 3 ? 1 : 0); if (c.hist.length > 12) c.hist.shift(); }
  c.last = now; c.due = now + interval(c.S, g) * DAY;
  /* mistakes heal slowly: every correct answer lowers the counter */
  if (g >= 3 && c.errs) c.errs = Math.max(0, c.errs - .5);
  return derive(c);
}

/* time until the next review as text */
export function human(ms) {
  const d = ms / DAY;
  if (d <= 0) return 'now';
  if (d < 1 / 24) return Math.max(1, Math.round(d * 1440)) + ' min';
  if (d < 1) return Math.round(d * 24) + ' h';
  if (d < 45) { const n = Math.round(d); return n + (n === 1 ? ' day' : ' days'); }
  if (d < 365) return Math.round(d / 30) + ' mo';
  return (d / 365).toFixed(1) + ' yrs';
}

/* ---------- weak topics: exponential moving average of mistakes with a 10 day half-life ---------- */
const EA = .3, HALF = 10;
export const topicE = (w, now = Date.now()) => !w ? 0 : w.e * .5 ** ((now - w.t) / DAY / HALF);
export function topicUpdate(W0, key, wrong, now = Date.now()) {
  const w = W0[key] || { e: .25, n: 0, t: now }, e = topicE(w, now);
  W0[key] = { e: e + EA * ((wrong ? 1 : 0) - e), n: w.n + 1, t: now };
  return W0;
}

/* ---------- profile: XP, rank, day streak, daily goal ---------- */
export const RANKS = [
  [0, 'Apprentice'], [120, 'Listener'], [320, 'Storyteller'], [650, 'Scribe'], [1100, 'Chronicler'],
  [1700, 'Archivist'], [2500, 'Historian'], [3600, 'Sage'], [5000, 'Keeper of Time'],
];
export function rank(xp) {
  let k = 0; while (k + 1 < RANKS.length && xp >= RANKS[k + 1][0]) k++;
  const a = RANKS[k][0], b = RANKS[k + 1] ? RANKS[k + 1][0] : a + 1500;
  return { lvl: k + 1, name: RANKS[k][1], next: RANKS[k + 1] ? RANKS[k + 1][1] : null, p: (xp - a) / (b - a), need: b - xp };
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const DAILY_GOAL = 40;
export function blankProfile() { return { xp: 0, total: 0, correct: 0, streak: 0, best: 0, lastDay: '', days: {}, combo: 0, fixed: 0 }; }
export function touchDay(P, now = new Date()) {
  const k = dayKey(now);
  if (P.lastDay !== k) {
    const y = new Date(now); y.setDate(y.getDate() - 1);
    P.streak = P.lastDay === dayKey(y) ? (P.streak || 0) + 1 : 1;
    P.lastDay = k;
  }
  const d = P.days[k] || (P.days[k] = { n: 0, c: 0, x: 0 });
  /* keep only the last 60 days */
  const keys = Object.keys(P.days).sort(); while (keys.length > 60) delete P.days[keys.shift()];
  return d;
}
export const liveStreak = P => { const y = new Date(); y.setDate(y.getDate() - 1); return P.lastDay === dayKey() || P.lastDay === dayKey(y) ? P.streak || 0 : 0; };
