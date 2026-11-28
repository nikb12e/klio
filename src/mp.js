/* Klio · clan colours and an offline simulated world (open source edition).
   The hosted game has shared worlds on a server; this edition has no server. Open the page with ?mock=8 to play on the
   large continent next to simulated clans that run entirely in your browser. */
export const WMAX = 12;
/* twelve clan colours, the same as in the terrain shader (pal in world.js); your own clan is always gold */
export const PAL = ['#33dbd1', '#b375ff', '#ff75c7', '#bdff4d', '#66f280', '#f2f2fa', '#ff8024', '#ff594d', '#616bff', '#d1336b', '#59a6ff', '#faf266'];
export const GOLD = '#f0b64a';
const SLOTS = [10, 7, 4, 0, 1, 2, 3, 5, 6, 8, 9, 11];
const slotOf = c => SLOTS[((c | 0) % 12 + 12) % 12];
export const slotVal = c => 40 + slotOf(c) * 16;

export async function joinWorld() { throw new Error('This edition has no world server.'); }

/* the same interface as the hosted multiplayer client, without a network connection */
export class MP {
  constructor(code, o = {}) { this.code = code; this.world = !!o.world; this.handlers = {}; this.room = null; this.me = null; this.open = false; }
  on(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); }
  emit(t, d) { (this.handlers[t] || []).forEach(f => f(d)); }
  async connect() { throw new Error('This edition has no multiplayer server.'); }
  send() {}
  async claim() { return []; }
  async build() { return false; }
  save() {}
  duel() {}
  owner(i) { return this.room && this.room.claims[i]; }
  player(uid) { return this.room && this.room.players[uid]; }
  colorVal(uid) { if (uid === this.me) return 255; const p = this.player(uid); return slotVal(p ? p.color : 0); }
  colorHex(uid) { if (uid === this.me) return GOLD; const p = this.player(uid); return PAL[slotOf(p ? p.color : 0)]; }
}

/* a large world with simulated clans in different ages, generated locally */
export class MockMP extends MP {
  constructor(map, n = 8) { super('WORLD', { world: true }); this.map = map; this.n = Math.max(2, Math.min(WMAX, n)); this.mock = true; }
  async connect() {
    const { multiStarts } = await import('./map.js');
    const starts = multiStarts(this.map, WMAX), T = this.map.tiles;
    const names = ['Ada', 'Leo', 'Eve', 'Jan', 'Mia', 'Tim', 'Zoe', 'Ned', 'Lara', 'Sam', 'Pia'];
    const players = {}, claims = {}, blds = {};
    this.me = 'me';
    players.me = { name: 'You', color: 0, start: starts[0], home: starts[0], stage: 0, score: 0, online: true };
    for (let k = 1; k < this.n; k++) {
      const uid = 'u' + k, st = starts[k], stage = (k * 5) % 12;
      players[uid] = { name: names[k - 1], color: k, start: st, home: st, stage, score: stage * 100 + k * 7, known: stage * 4, acc: .55 + (k % 4) * .1, land: 0, civ: stage >= 10 ? ['egi', 'mez', 'ind', 'kit'][k % 4] : null, online: k % 3 !== 0 };
      const ring = [st, ...T[st].nb, ...(stage > 4 ? T[st].nb.flatMap(j => T[j].nb) : [])].filter(i => T[i].b !== 'morje' && T[i].b !== 'reka' && claims[i] == null);
      ring.forEach(i => { claims[i] = uid; }); players[uid].land = ring.length;
      blds[st] = { b: 'tabor', uid, civ: null };
    }
    claims[starts[0]] = 'me';
    this.room = { code: this.code, seed: this.map.seed, world: true, max: WMAX, players, claims, blds, winner: null };
    this.open = true;
    return { t: 'room', me: 'me', room: this.room, S: null };
  }
  async claim(list) { const ok = list.filter(i => this.room.claims[i] == null || this.room.claims[i] === 'me'); ok.forEach(i => { this.room.claims[i] = 'me'; }); return ok; }
  async build(i, b, civ) { if (this.room.claims[i] !== 'me') return false; this.room.blds[i] = { b, uid: 'me', civ }; return true; }
  save(S, stage, score) { const p = this.room.players.me; p.stage = stage; p.score = score; p.home = S.home; }
}
export function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[(Math.random() * A.length) | 0]; return s; }
