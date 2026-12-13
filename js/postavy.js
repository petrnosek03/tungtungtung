// =============================================================
// postavy.js – za koho se dá hrát (Sahur, Cappuccino Assassino)
// =============================================================
// Obě postavy mají stejný hitbox, útoky i poškození; liší se jen
// vzhledem a ikonou životů. Volba je v Nastavení → Preference.
// =============================================================

import { Hrac } from './hrac.js';
import { Cappuccino, vykresliZrnkoZivota } from './coop/cappuccino.js';
import { vykresliMicekZivota } from './rozhrani.js';

/** Název postavy → třída. */
export const POSTAVY = { sahur: Hrac, cappuccino: Cappuccino };

/** Ta druhá postava (v coopu, když chtějí oba stejnou). */
export function druhaPostava(nazev) {
  return nazev === 'cappuccino' ? 'sahur' : 'cappuccino';
}

/** Čím se kreslí životy postavy: Sahur míčky, Cappuccino kávová zrna. */
export function ikonaZivota(hrac) {
  return hrac instanceof Cappuccino ? vykresliZrnkoZivota : vykresliMicekZivota;
}
