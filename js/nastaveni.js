// =============================================================
// nastaveni.js – okno Nastavení a uložené volby hráče
// =============================================================
// Okno má záložky (Zvuk, Ovládání, Obraz, Preference). Hlasitost
// obsluhuje zvuky.js, klávesy ovladani.js – tady jsou jen záložky
// a volby typu "jedno z několika prken" (limit FPS, ukazatele,
// postava). Volby se ukládají do prohlížeče (localStorage).
//
// Další volba = řádek v index.html (data-nastaveni, data-volba)
// a výchozí hodnota v VYCHOZI níž.
// =============================================================

import { preloz } from './jazyk.js';

const KLIC = 'tungtung-nastaveni';

/** Výchozí volby (hodnoty jsou řetězce, jako v data-volba). */
const VYCHOZI = {
  limitFps: '0',      // '0' = bez limitu, jinak nejvýš tolik snímků za sekundu
  ukazatele: 'ne',    // ukazovat ve hře FPS (a ve hře pro dva odezvu)?
  postava: 'sahur',   // za koho se hraje: 'sahur' nebo 'cappuccino'
  obtiznost: 'normalni', // volí se v menu (prkno pod deskou), ne v tomhle okně
  jazyk: 'cs',        // jazyk textů (jazyk.js), vybírá se v rozbalovacím seznamu
};

/** Aktuální volby. Čte je hra (např. nastaveni.postava). */
export const nastaveni = { ...VYCHOZI };

const okno = document.getElementById('okno-nastaveni');
const zalozky = [...okno.querySelectorAll('.zalozky [data-sekce]')];
const sekce = [...okno.querySelectorAll('.sekce')];
const posuvnik = document.getElementById('posuvnik-hlasitosti');
const hodnotaHlasitosti = document.getElementById('hodnota-hlasitosti');
const poznamkaPreference = document.getElementById('poznamka-preference');
const posluchaci = [];

/** Načte uložené volby a oživí okno. Volá se jednou při startu. */
export function pripravNastaveni() {
  try {
    const ulozene = JSON.parse(localStorage.getItem(KLIC) ?? '{}');
    for (const klic of Object.keys(VYCHOZI)) {
      if (typeof ulozene[klic] === 'string') nastaveni[klic] = ulozene[klic];
    }
  } catch {
    // úložiště nejde použít nebo je poškozené – platí výchozí volby
  }

  for (const zalozka of zalozky) {
    zalozka.addEventListener('click', () => ukazSekci(zalozka.dataset.sekce));
  }

  for (const radek of okno.querySelectorAll('[data-nastaveni]')) {
    const klic = radek.dataset.nastaveni;
    for (const volba of radek.querySelectorAll('[data-volba]')) {
      volba.addEventListener('click', () => {
        nastaveni[klic] = volba.dataset.volba;
        uloz();
        prekresli();
        for (const posluchac of posluchaci) posluchac(klic);
      });
    }
  }

  posuvnik.addEventListener('input', ukazHlasitost);
  okno.querySelector('.zavrit').addEventListener('click', () => okno.close());
  prekresli();
  ukazSekci('zvuk');
}

/**
 * Otevře okno.
 * @param {string} [kterou] – záložka, která se ukáže (jinak ta poslední)
 * @param {boolean} [behemHry] – otevřeno z pauzy? (pak u preferencí
 *   připomene, že platí až od dalšího souboje)
 */
export function otevriNastaveni(kterou, behemHry = false) {
  if (kterou !== undefined) ukazSekci(kterou);
  poznamkaPreference.hidden = !behemHry;
  ukazHlasitost();
  okno.showModal();
}

/** Je okno otevřené? (Klávesy hry pak nemají nic dělat.) */
export function nastaveniOtevrene() {
  return okno.open;
}

/** Změní volbu odjinud než z okna (např. obtížnost z menu) a uloží ji. */
export function zmenNastaveni(klic, hodnota) {
  nastaveni[klic] = hodnota;
  uloz();
  prekresli();
  for (const posluchac of posluchaci) posluchac(klic);
}

/** Zavolá funkci po každé změně volby (dostane její název). */
export function poZmeneNastaveni(posluchac) {
  posluchaci.push(posluchac);
}

function ukazSekci(kterou) {
  for (const zalozka of zalozky) {
    const vybrana = zalozka.dataset.sekce === kterou;
    zalozka.classList.toggle('vybrana', vybrana);
    zalozka.setAttribute('aria-selected', String(vybrana));
  }
  for (const cast of sekce) cast.hidden = cast.dataset.sekce !== kterou;
}

/** Vybraná prkna svítí. */
function prekresli() {
  for (const radek of okno.querySelectorAll('[data-nastaveni]')) {
    for (const volba of radek.querySelectorAll('[data-volba]')) {
      const vybrana = volba.dataset.volba === nastaveni[radek.dataset.nastaveni];
      volba.classList.toggle('vybrana', vybrana);
      volba.setAttribute('aria-pressed', String(vybrana));
    }
  }
}

/** Číslo vedle posuvníku (volá se i po změně jazyka). */
export function ukazHlasitost() {
  hodnotaHlasitosti.textContent = preloz('{hlasitost} %', { hlasitost: posuvnik.value });
}

function uloz() {
  try {
    localStorage.setItem(KLIC, JSON.stringify(nastaveni));
  } catch {
    // úložiště nejde použít – volby platí do zavření stránky
  }
}
