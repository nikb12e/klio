/* Klio · local profile (open source edition).
   There are no accounts and no cloud sync: all progress is stored only in this browser (localStorage, keys starting with "klio:"). */
export const user = null;
export async function requireLogin() {}
export async function pullSave() {}
export function schedulePush() {}
export async function pushNow() {}
export async function accessToken() { return null; }
export function leagueName() { return 'You'; }
export function pushLeague() {}
export async function fetchLeague() { return []; }
/* "Reset" in the menu: erases all Klio data in this browser and starts a new game */
export async function logout() {
  try { Object.keys(localStorage).filter(k => k.startsWith('klio:')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.reload();
}
