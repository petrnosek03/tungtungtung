// =============================================================
// deska.js – dřevěná deska během hry (pauza, prohra, výhra)
// =============================================================
// Deska je obyčejné HTML přes plátno (viz index.html a styl.css).
// Tady ji jen ukazujeme, schováváme a plníme texty. Co se po kliknutí
// stane, rozhoduje main.js.
// =============================================================

import { preloz } from './jazyk.js';

const deska = document.getElementById('deska-hry');
const nadpis = document.getElementById('deska-nadpis');
const text = document.getElementById('deska-text');
const napoveda = document.getElementById('deska-napoveda');
const pokracovat = document.getElementById('deska-pokracovat');
const znovu = document.getElementById('deska-znovu');
const nastaveni = document.getElementById('deska-nastaveni');
const menu = document.getElementById('deska-menu');
const ano = document.getElementById('deska-ano');
const ne = document.getElementById('deska-ne');
let posledni = null; // co na desce visí (vrátí se po "Ne")

/**
 * Řekne desce, co mají tlačítka dělat. Volá se jednou při startu.
 * @param {{pokracovat: function, znovu: function, menu: function, ne: function, nastaveni: function}} akce
 */
export function pripravDesku(akce) {
  pokracovat.addEventListener('click', akce.pokracovat);
  znovu.addEventListener('click', akce.znovu);
  nastaveni.addEventListener('click', akce.nastaveni);
  menu.addEventListener('click', akce.menu);
  ano.addEventListener('click', akce.menu);
  ne.addEventListener('click', akce.ne);
  // Pravé tlačítko hráč v boji používá – ať mu na desce nevyskočí
  // nabídka prohlížeče.
  deska.addEventListener('contextmenu', (udalost) => udalost.preventDefault());
}

/**
 * Ukáže desku.
 * @param {object} obsah
 * @param {string} obsah.nadpis
 * @param {string} obsah.text – řádek pod nadpisem
 * @param {string} obsah.znovu – nápis na tlačítku restartu
 * @param {number} [obsah.zivoty] – kolik životů na něm nakreslit
 * @param {string} [obsah.ikona] – obrázek života (výchozí míček, viz postavy.js)
 * @param {boolean} [obsah.pauza] – ukázat i tlačítka Pokračovat a Nastavení?
 * @param {string} [obsah.napoveda] – jaké klávesy fungují (pod deskou)
 */
export function ukazDesku(obsah) {
  posledni = obsah;
  ukazTlacitkaOtazky(false);
  nadpis.textContent = obsah.nadpis;
  text.textContent = obsah.text;
  napoveda.textContent = obsah.napoveda ?? '';
  pokracovat.hidden = !obsah.pauza;
  nastaveni.hidden = !obsah.pauza;
  znovu.textContent = obsah.znovu;
  const zivoty = obsah.zivoty ?? 0;
  for (let i = 0; i < zivoty; i++) {
    const micek = document.createElement('img');
    micek.src = obsah.ikona ?? 'favicon.svg'; // ikona stránky je baseballový míček
    // Popisek pro čtečky obrazovky stačí u prvního míčku.
    micek.alt = i === 0 ? preloz(' (životy: {pocet})', { pocet: zivoty }) : '';
    znovu.append(micek);
  }
  deska.hidden = false;
}

/** Otázka "Opravdu do menu?" místo normálních tlačítek. */
export function zeptejSeNaMenu() {
  nadpis.textContent = preloz('Zpět do menu?');
  text.textContent = preloz('Rozehraný běh skončí');
  napoveda.textContent = preloz('Enter = ano      Esc = ne');
  pokracovat.hidden = true;
  nastaveni.hidden = true;
  ukazTlacitkaOtazky(true);
}

/** "Ne" – na desku se vrátí, co tam bylo. */
export function zrusOtazku() {
  ukazDesku(posledni);
}

/** Právě se deska ptá? */
export function ptaSe() {
  return !ano.hidden;
}

/** Přepne mezi Ano/Ne a normálními tlačítky. */
function ukazTlacitkaOtazky(otazka) {
  ano.hidden = !otazka;
  ne.hidden = !otazka;
  znovu.hidden = otazka;
  menu.hidden = otazka;
}

/** Přepíše řádek pod nadpisem (když dorazí odpověď ze žebříčku). */
export function prepisTextDesky(novy) {
  text.textContent = novy;
}

/** Schová desku a vrátí klávesy hře. */
export function schovejDesku() {
  deska.hidden = true;
  document.activeElement?.blur();
}
