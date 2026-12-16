// =============================================================
// ovladani.js – přenastavení kláves v okně Ovládání
// =============================================================
// Hra se všude ptá na akci (OVLADANI.skok), ne na konkrétní klávesu.
// Stačí tedy přepsat hodnotu v objektu OVLADANI a celá hra poslouchá
// novou klávesu.
//
// Jedna klávesa = jedna akce. Když si hráč vybere klávesu, kterou už
// má jiná akce, ta stará o ni přijde (null) a okno ji ukáže červeně.
// Dokud nějaká klávesa chybí, nejde spustit hra (viz main.js).
//
// Nastavení si pamatuje prohlížeč (localStorage), stejně jako jméno.
// =============================================================

import { OVLADANI } from './config.js';
import { TLACITKA_MYSI } from './vstup.js';
import { preloz } from './jazyk.js';

const KLIC_OVLADANI = 'tungtung-ovladani';

// Akce, které jdou přenastavit, a jak se jmenují. Pauza (Esc) je pevná.
const AKCE = {
  vlevo: 'chůze vlevo',
  vpravo: 'chůze vpravo',
  skok: 'skok',
  skrceni: 'skrčení',
  kotoul: 'kotoul',
  zarizeni: 'použití zařízení',
};

// Výchozí klávesy z config.js – kopie, než do nich začneme zapisovat.
const VYCHOZI = { ...OVLADANI };

// Co smí hráč použít. Chybí tu schválně Ctrl, Alt a Windows (Ctrl+W
// zavře kartu a hra tomu nezabrání), Tab, Caps Lock a F1–F12.
const POVOLENE = new RegExp(`^(${[
  'Key[A-Z]', 'Digit[0-9]', 'Arrow(Left|Right|Up|Down)', 'Space', 'Enter', 'Backspace', 'Shift(Left|Right)',
  'Comma', 'Period', 'Slash', 'Semicolon', 'Quote', 'BracketLeft', 'BracketRight',
  'Backslash', 'IntlBackslash', 'Minus', 'Equal', 'Backquote',
  'Numpad([0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)',
  'Mys(Leva|Prava|Stredni)',
].join('|')})$`);

// Názvy kláves, které se nedají přečíst z toho, co klávesa píše.
const NAZVY = {
  MysLeva: 'levé tlačítko myši', MysPrava: 'pravé tlačítko myši', MysStredni: 'kolečko myši',
  ArrowLeft: 'šipka vlevo', ArrowRight: 'šipka vpravo', ArrowUp: 'šipka nahoru', ArrowDown: 'šipka dolů',
  Space: 'mezerník', Enter: 'Enter', Backspace: 'Backspace',
  ShiftLeft: 'levý Shift', ShiftRight: 'pravý Shift',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *',
  NumpadDivide: 'Num /', NumpadDecimal: 'Num ,', NumpadEnter: 'Num Enter',
};
const NAZVY_ZNAKU = { ',': 'čárka', '.': 'tečka', '-': 'pomlčka' };
// Tyhle samy nic nepíšou, čekají na písmeno (česká klávesnice).
const MRTVE_KLAVESY = { Equal: '´', Backslash: '¨' };

// Napsaná písmena a znaky podle kódu, např. { KeyY: 'Z' }. Kód je místo
// na klávesnici a na české tam je jiné písmeno než na anglické.
let napsane = {};

const okno = document.getElementById('okno-nastaveni');
const poznamka = document.getElementById('poznamka-ovladani');
const tlacitka = [...okno.querySelectorAll('[data-akce]')];
const BEZNA_POZNAMKA = poznamka.textContent;

let menena = null;        // akce, která právě čeká na novou klávesu, nebo null
let ignorujKlik = false;  // klik, kterým hráč vybral levé tlačítko myši

/** Jak klávesu ukázat hráči. */
function nazevKlavesy(kod) {
  const nazev = NAZVY[kod] ?? napsane[kod];
  if (nazev !== undefined) return preloz(nazev);
  return kod.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
}

/** Názvy akcí, které nemají žádnou klávesu. */
function chybejici() {
  return Object.keys(AKCE).filter((akce) => OVLADANI[akce] === null).map((akce) => preloz(AKCE[akce]));
}

/** Přepíše tlačítka a větu pod nimi podle současného stavu (a jazyka). */
export function prekresliOvladani(veta = null) {
  for (const tlacitko of tlacitka) {
    const akce = tlacitko.dataset.akce;
    const kod = OVLADANI[akce];
    const ceka = akce === menena;
    let text = preloz('chybí');
    if (ceka) text = preloz('stiskni klávesu…');
    else if (kod !== null) text = nazevKlavesy(kod);
    tlacitko.textContent = text;
    tlacitko.setAttribute('aria-label', `${preloz(AKCE[akce])}: ${text}`);
    tlacitko.classList.toggle('ceka', ceka);
    tlacitko.classList.toggle('chybi', kod === null && !ceka);
  }
  const chybi = chybejici();
  if (veta !== null) poznamka.textContent = preloz(veta);
  else if (menena !== null) poznamka.textContent = preloz('Stiskni klávesu nebo tlačítko myši');
  else if (chybi.length > 0) poznamka.textContent = preloz('Chybí: {akce}', { akce: chybi.join(', ') });
  else poznamka.textContent = preloz(BEZNA_POZNAMKA);
}

function uloz() {
  const klavesy = {};
  for (const akce of Object.keys(AKCE)) klavesy[akce] = OVLADANI[akce];
  try {
    localStorage.setItem(KLIC_OVLADANI, JSON.stringify({ klavesy, napsane }));
  } catch {
    // úložiště nejde použít (např. anonymní okno) – platí do zavření stránky
  }
}

/** Načte uložené klávesy. Když je v nich cokoli špatně, zůstanou výchozí. */
function nacti() {
  try {
    const ulozene = JSON.parse(localStorage.getItem(KLIC_OVLADANI));
    if (ulozene === null) return;
    const kody = Object.keys(AKCE).map((akce) => ulozene.klavesy[akce]);
    const obsazene = kody.filter((kod) => kod !== null);
    if (!obsazene.every((kod) => POVOLENE.test(kod))) return;
    if (new Set(obsazene).size !== obsazene.length) return; // dvě akce na jedné klávese
    Object.keys(AKCE).forEach((akce, i) => { OVLADANI[akce] = kody[i]; });
    napsane = ulozene.napsane ?? {};
  } catch {
    // nejde přečíst – výchozí klávesy
  }
}

/** Dá klávesu akci, která na ni čeká. Komu patřila předtím, o ni přijde. */
function nastav(kod) {
  for (const akce of Object.keys(AKCE)) {
    if (OVLADANI[akce] === kod) OVLADANI[akce] = null;
  }
  OVLADANI[menena] = kod;
  menena = null;
  uloz();
  prekresliOvladani();
}

function zrus() {
  menena = null;
  prekresliOvladani();
}

/** Klávesa stisknutá ve chvíli, kdy okno čeká na novou. */
function vyberKlavesu(udalost) {
  if (menena === null) return;
  // Ať klávesu nedostane hra ani tlačítko v okně.
  udalost.stopImmediatePropagation();
  const { code: kod, key: znak } = udalost;
  const zkratka = udalost.ctrlKey || udalost.altKey || udalost.metaKey;
  // F5, Ctrl+R a podobné necháme prohlížeči.
  if (!zkratka && !/^F\d+$/.test(kod)) udalost.preventDefault();
  if (udalost.repeat) return;
  if (kod === 'Escape') {
    zrus();
  } else if (zkratka || !POVOLENE.test(kod)) {
    prekresliOvladani('Tahle klávesa nejde');
  } else {
    // Číslice necháme podle kódu: česká klávesa 2 píše "ě".
    if (znak.length === 1 && !/^(Digit|Numpad)/.test(kod)) {
      napsane[kod] = NAZVY_ZNAKU[znak] ?? znak.toUpperCase();
    } else if (kod in MRTVE_KLAVESY) {
      napsane[kod] = MRTVE_KLAVESY[kod];
    }
    nastav(kod);
    // Puštění mezerníku by jinak v některých prohlížečích tlačítko zmáčklo.
    window.addEventListener('keyup', (pusteni) => pusteni.preventDefault(), { capture: true, once: true });
  }
}

/** Totéž pro tlačítko myši. */
function vyberTlacitkoMysi(udalost) {
  ignorujKlik = false;
  if (menena === null) return;
  // Klik na jiné tlačítko (křížek, jiná akce) výběr jen zruší.
  const naTlacitku = udalost.target instanceof Element ? udalost.target.closest('button') : null;
  if (naTlacitku !== null && naTlacitku.dataset.akce !== menena) {
    zrus();
    return;
  }
  udalost.preventDefault();
  const kod = TLACITKA_MYSI[udalost.button];
  if (kod === undefined) {
    prekresliOvladani('Tohle tlačítko nejde');
    return;
  }
  ignorujKlik = udalost.button === 0 && naTlacitku !== null;
  nastav(kod);
}

/** Načte uložené klávesy a oživí okno. Volá se jednou při startu. */
export function pripravOvladani() {
  nacti();
  prekresliOvladani();
  for (const tlacitko of tlacitka) {
    tlacitko.addEventListener('click', () => {
      if (ignorujKlik) {
        ignorujKlik = false;
        return;
      }
      menena = tlacitko.dataset.akce;
      prekresliOvladani();
    });
  }
  document.getElementById('vychozi-ovladani').addEventListener('click', () => {
    for (const akce of Object.keys(AKCE)) OVLADANI[akce] = VYCHOZI[akce];
    napsane = {};
    uloz();
    zrus();
  });
  // capture: true = dostaneme událost dřív než všichni ostatní.
  window.addEventListener('keydown', vyberKlavesu, { capture: true });
  window.addEventListener('mousedown', vyberTlacitkoMysi, { capture: true });
  // Pravé tlačítko jde vybrat taky, nabídka prohlížeče by překážela.
  okno.addEventListener('contextmenu', (udalost) => udalost.preventDefault());
  okno.addEventListener('close', zrus);
}

/** Má každá akce svou klávesu? Bez toho hra nezačne. */
export function ovladaniKompletni() {
  return chybejici().length === 0;
}
