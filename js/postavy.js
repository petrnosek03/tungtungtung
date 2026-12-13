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

/** Jméno postavy na desce ("… padl!"). */
export function jmenoPostavy(hrac) {
  return hrac instanceof Cappuccino ? 'Cappuccino' : 'Sahur';
}

let obrazekZrnka = null; // kávové zrno jako obrázek (nakreslí se jednou)

/**
 * Obrázek života pro tlačítko na desce (HTML <img>): Sahur má ikonu
 * stránky (míček), Cappuccinovi se zrno jednou nakreslí na malé
 * plátno a z něj se udělá obrázek.
 */
export function obrazekZivota(hrac) {
  if (!(hrac instanceof Cappuccino)) return 'favicon.svg';
  if (obrazekZrnka === null) {
    const platno = document.createElement('canvas');
    platno.width = 64;
    platno.height = 64;
    vykresliZrnkoZivota(platno.getContext('2d'), 32, 32, 24, true);
    obrazekZrnka = platno.toDataURL();
  }
  return obrazekZrnka;
}
