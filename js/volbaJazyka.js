// =============================================================
// volbaJazyka.js – rozbalovací seznam jazyků (Nastavení → Preference)
// =============================================================
// Klik na prkno rozbalí pod ním seznam. Klik na jazyk ho vybere,
// uloží (nastaveni.js) a seznam zavře. Zavře ho i klik jinam nebo Esc.
// =============================================================

import { JAZYKY, platnyJazyk } from './jazyk.js';
import { nastaveni, zmenNastaveni } from './nastaveni.js';

const okno = document.getElementById('okno-nastaveni');
const obal = document.getElementById('jazyk');
const tlacitko = document.getElementById('jazyk-tlacitko');
const seznam = document.getElementById('jazyk-seznam');
const nazev = document.getElementById('jazyk-nazev');
const volby = seznam.querySelectorAll('[data-jazyk]');

function rozbal(ano) {
  seznam.hidden = !ano;
  tlacitko.setAttribute('aria-expanded', String(ano));
  if (ano) seznam.querySelector('[aria-selected="true"]')?.focus();
}

/** Prkno a seznam podle uloženého jazyka. */
function ukaz() {
  const vybrany = platnyJazyk(nastaveni.jazyk);
  nazev.textContent = JAZYKY[vybrany].nazev;
  for (const volba of volby) {
    volba.setAttribute('aria-selected', String(volba.dataset.jazyk === vybrany));
  }
}

export function pripravVolbuJazyka() {
  for (const volba of volby) {
    volba.addEventListener('click', () => {
      zmenNastaveni('jazyk', volba.dataset.jazyk);
      ukaz();
      rozbal(false);
      tlacitko.focus();
    });
  }
  tlacitko.addEventListener('click', () => rozbal(seznam.hidden));
  okno.addEventListener('pointerdown', (udalost) => {
    if (!seznam.hidden && !obal.contains(udalost.target)) rozbal(false);
  });
  // Esc nejdřív zavře jen seznam, až další Esc celé okno.
  obal.addEventListener('keydown', (udalost) => {
    if (udalost.code !== 'Escape' || seznam.hidden) return;
    udalost.preventDefault();
    udalost.stopPropagation();
    rozbal(false);
    tlacitko.focus();
  });
  okno.addEventListener('close', () => rozbal(false));
  ukaz();
}
