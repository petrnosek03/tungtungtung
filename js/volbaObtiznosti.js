// =============================================================
// volbaObtiznosti.js – prkno s obtížností pod deskou menu
// =============================================================
// Klik na prkno rozbalí nad ním seznam tří obtížností (název a jeden
// řádek popisu). Klik na obtížnost ji vybere, uloží (nastaveni.js)
// a seznam zavře. Zavře ho i klik jinam nebo Esc.
// =============================================================

import { OBTIZNOSTI, platnaObtiznost } from './obtiznost.js';
import { nastaveni, zmenNastaveni } from './nastaveni.js';
import { preloz } from './jazyk.js';

const tlacitko = document.getElementById('obtiznost-tlacitko');
const seznam = document.getElementById('obtiznost-seznam');
const nazev = document.getElementById('obtiznost-nazev');
const volby = seznam.querySelectorAll('[data-obtiznost]');

/** Je seznam rozbalený? (Esc ho pak jen zavře, nevrací se v menu.) */
export function seznamOtevreny() {
  return !seznam.hidden;
}

export function zavriSeznam() {
  seznam.hidden = true;
  tlacitko.setAttribute('aria-expanded', 'false');
}

function otevriSeznam() {
  seznam.hidden = false;
  tlacitko.setAttribute('aria-expanded', 'true');
  seznam.querySelector('[aria-selected="true"]')?.focus();
}

/** Prkno a seznam podle uložené obtížnosti (a jazyka). */
export function prekresliObtiznost() {
  const vybrana = platnaObtiznost(nastaveni.obtiznost);
  nazev.textContent = preloz(OBTIZNOSTI[vybrana].nazev);
  tlacitko.classList.toggle('krvavy', vybrana === 'krvava');
  tlacitko.classList.toggle('lehky', vybrana === 'lehka');
  for (const volba of volby) {
    volba.querySelector('span').textContent = preloz(OBTIZNOSTI[volba.dataset.obtiznost].popis);
    volba.setAttribute('aria-selected', String(volba.dataset.obtiznost === vybrana));
  }
}

export function pripravVolbuObtiznosti() {
  for (const volba of volby) {
    volba.addEventListener('click', () => {
      zmenNastaveni('obtiznost', volba.dataset.obtiznost);
      prekresliObtiznost();
      zavriSeznam();
      tlacitko.focus();
    });
  }
  tlacitko.addEventListener('click', () => (seznamOtevreny() ? zavriSeznam() : otevriSeznam()));
  // Klik kamkoli mimo prkno a seznam ho zavře.
  document.addEventListener('pointerdown', (udalost) => {
    if (seznamOtevreny() && !udalost.target.closest('#obtiznost')) zavriSeznam();
  });
  prekresliObtiznost();
}

/** Prkno je vidět, jen když se dá obtížnost změnit (ne při připojování). */
export function ukazVolbuObtiznosti(viditelna) {
  document.getElementById('obtiznost').hidden = !viditelna;
  if (!viditelna) zavriSeznam();
}
