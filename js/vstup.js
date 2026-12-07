// =============================================================
// vstup.js – čtení klávesnice a myši
// =============================================================
// Prohlížeč nám dává UDÁLOSTI: "klávesa W byla stisknuta",
// "klávesa W byla puštěna". Hra se ale potřebuje v každém kroku
// zeptat na STAV: "je teď W držená?".
//
// Tahle třída události poslouchá a převádí je na stav, na který
// se zbytek hry jednoduše ptá:
//   vstup.drzi('KeyA')  → true, dokud hráč klávesu drží (chůze)
//   vstup.stiskl('KeyW') → true jen v PRVNÍM kroku po stisku (skok)
//
// Proč ten rozdíl? Kdyby skok reagoval na "drží", Sahur by po
// dopadu hned znovu vyskočil, dokud hráč W nepustí. U skoku a útoku
// chceme jednu akci na jeden stisk.
// =============================================================

import { OVLADANI } from './config.js';

// Množina kódů, které hra používá. Jen u nich zablokujeme výchozí
// chování prohlížeče (např. posouvání stránky). Ostatní klávesy
// (F5, Ctrl+R, F12…) necháme normálně fungovat.
const POUZIVANE_KODY = new Set(Object.values(OVLADANI));

// Tlačítka myši mají v prohlížeči čísla: 0 = levé, 1 = prostřední,
// 2 = pravé. Převedeme je na čitelné názvy, které používáme v config.js.
const TLACITKA_MYSI = { 0: 'MysLeva', 2: 'MysPrava' };

export class Vstup {
  /**
   * @param {HTMLCanvasElement} platno – herní plátno; kliknutí myší
   *   počítáme jen na něm, ne kdekoli na stránce.
   */
  constructor(platno) {
    // Set (množina) = seznam bez duplicit s rychlým dotazem "obsahuje?".
    this.drzene = new Set(); // co je právě drženo
    this.nove = new Set();   // co bylo stisknuto od posledního kroku

    // --- Klávesnice ---
    // Posloucháme na celém okně, aby hra reagovala, i když kurzor
    // není přímo nad plátnem.
    window.addEventListener('keydown', (udalost) => {
      if (!POUZIVANE_KODY.has(udalost.code)) {
        // Ostatní klávesy hra nepoužívá, ale "stiskni libovolnou
        // klávesu" (úvod bosse) je má brát taky. Kromě pomocných
        // kláves (Shift, Ctrl…) a F1–F12 (F5, F12 mají jít normálně).
        const pomocna = /^(Shift|Control|Alt|Meta|Tab|CapsLock|F\d+)/.test(udalost.code);
        const vPolicku = udalost.target instanceof Element && udalost.target.closest('input, dialog');
        if (!pomocna && !vPolicku && !udalost.repeat) {
          this.nove.add('JinaKlavesa');
        }
        return;
      }
      // Psaní do políčka (jméno) a ovládání vyskakovacích oken hra
      // nechá být – jinak by třeba "w" nešlo napsat a Esc by okno nezavřel.
      // closest() hledá zadaný prvek od cíle události směrem nahoru.
      if (udalost.target instanceof Element && udalost.target.closest('input, dialog')) return;
      udalost.preventDefault();
      // Když klávesu držíš, systém posílá "keydown" opakovaně
      // (autorepeat). Ty opakované mají repeat === true a jako
      // nový stisk je nepočítáme.
      if (!udalost.repeat) {
        this.nove.add(udalost.code);
      }
      this.drzene.add(udalost.code);
    });

    window.addEventListener('keyup', (udalost) => {
      this.drzene.delete(udalost.code);
    });

    // --- Myš ---
    platno.addEventListener('mousedown', (udalost) => {
      const nazev = TLACITKA_MYSI[udalost.button];
      if (!nazev) return;
      udalost.preventDefault();
      this.nove.add(nazev);
      this.drzene.add(nazev);
    });

    // Puštění tlačítka posloucháme na celém okně – hráč může
    // tlačítko stisknout na plátně a pustit mimo něj.
    window.addEventListener('mouseup', (udalost) => {
      const nazev = TLACITKA_MYSI[udalost.button];
      if (nazev) this.drzene.delete(nazev);
    });

    // Pravé tlačítko normálně otevírá kontextové menu prohlížeče.
    // Na plátně ho vypneme, protože pravé tlačítko = raketa.
    platno.addEventListener('contextmenu', (udalost) => {
      udalost.preventDefault();
    });

    // --- Ztráta fokusu ---
    // Když hráč drží D a přepne okno (Alt+Tab), "keyup" už nikdy
    // nepřijde a Sahur by běžel doprava navždy. Proto při opuštění
    // okna všechno "pustíme".
    window.addEventListener('blur', () => {
      this.drzene.clear();
      this.nove.clear();
    });
  }

  /** Je klávesa/tlačítko právě drženo? */
  drzi(kod) {
    return this.drzene.has(kod);
  }

  /** Bylo klávesa/tlačítko stisknuto od posledního herního kroku? */
  stiskl(kod) {
    return this.nove.has(kod);
  }

  /** Stiskl hráč v tomto kroku cokoli (klávesu hry nebo myš)? */
  stisklCokoli() {
    return this.nove.size > 0;
  }

  /**
   * Volá se na konci každého herního kroku. Smaže "nové stisky",
   * aby se jeden stisk nepočítal ve dvou krocích za sebou.
   * Když v některém snímku neproběhne žádný krok, stisk se nesmaže
   * a počká na další krok – takže se nikdy neztratí.
   */
  konecKroku() {
    this.nove.clear();
  }
}
