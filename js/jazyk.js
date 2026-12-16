// =============================================================
// jazyk.js – v jakém jazyce jsou texty hry
// =============================================================
// Texty jsou v kódu i v index.html česky. Když má hráč zvolený jiný
// jazyk, funkce preloz() najde překlad ve slovníku (anglictina.js).
// Co ve slovníku chybí, zůstane česky – hra se kvůli tomu nerozbije.
//
// Další jazyk = nový slovník, řádek v JAZYKY a v index.html.
// =============================================================

import { ANGLICTINA } from './anglictina.js';

/** Jazyky: název v seznamu a slovník (čeština žádný nepotřebuje). */
export const JAZYKY = {
  cs: { nazev: 'Čeština', slovnik: {} },
  en: { nazev: 'English', slovnik: ANGLICTINA },
};

let slovnik = JAZYKY.cs.slovnik;

/** Platný kód jazyka (cokoli jiného = čeština). */
export function platnyJazyk(kod) {
  return Object.hasOwn(JAZYKY, kod) ? kod : 'cs';
}

/**
 * Přeloží text do zvoleného jazyka.
 * @param {string} text – česky; místa pro hodnoty jsou ve složených
 *   závorkách, např. 'Čas: {cas}'
 * @param {object} [hodnoty] – co do nich doplnit, např. { cas: '0:42' }
 */
export function preloz(text, hodnoty = {}) {
  const veta = Object.hasOwn(slovnik, text) ? slovnik[text] : text;
  // Nahrazuje se naráz: jméno hráče se závorkami se už znovu nepřekládá.
  return veta.replace(/\{(\w+)\}/g, (misto, nazev) => (
    Object.hasOwn(hodnoty, nazev) ? String(hodnoty[nazev]) : misto
  ));
}

// --- Texty napsané přímo v index.html ---

const ATRIBUTY = ['placeholder', 'aria-label', 'content'];
let textyStranky = null; // [{ cesky, prepis }] – posbírá se jednou

/** Najde na stránce všechny texty, které jsou ve slovníku. */
function posbirejTexty() {
  const nalezene = [];
  const jeVeSlovniku = (text) => Object.values(JAZYKY).some((jazyk) => Object.hasOwn(jazyk.slovnik, text));
  const pruchod = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (pruchod.nextNode()) {
    const uzel = pruchod.currentNode;
    const puvodni = uzel.data;
    const cesky = puvodni.trim();
    // Mezery kolem textu zůstanou (např. mezi slovem a <span>).
    if (jeVeSlovniku(cesky)) {
      nalezene.push({ cesky, prepis: (novy) => { uzel.data = puvodni.replace(cesky, () => novy); } });
    }
  }
  for (const atribut of ATRIBUTY) {
    for (const prvek of document.querySelectorAll(`[${atribut}]`)) {
      const cesky = prvek.getAttribute(atribut);
      if (jeVeSlovniku(cesky)) nalezene.push({ cesky, prepis: (novy) => prvek.setAttribute(atribut, novy) });
    }
  }
  return nalezene;
}

/**
 * Přepne jazyk a přepíše texty z index.html. Texty, které skládá
 * JavaScript, si překreslí jejich soubory samy (viz zmenJazyk v main.js).
 */
export function nastavJazyk(kod) {
  const platny = platnyJazyk(kod);
  textyStranky ??= posbirejTexty();
  slovnik = JAZYKY[platny].slovnik;
  document.documentElement.lang = platny; // pro čtečky obrazovky a prohlížeč
  for (const { cesky, prepis } of textyStranky) prepis(preloz(cesky));
}
