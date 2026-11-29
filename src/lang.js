/* Klio · edition flags: this is the English open source edition (no accounts, no servers, no keys). */
export const LANG = 'en';
export const EN = true;
export const OSS = true;
export const BASE = '/';
/* text that differs by context in the hosted bilingual build; here always the English variant */
export const tx = (sl, en) => en;
export const dec = s => String(s);
export function setLang() {}
export const savedLang = () => 'en';
export function keepLang() {}
