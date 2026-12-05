// =============================================================
// zebricek.js – jméno hráče a žebříček dokončených běhů
// =============================================================
// Zatím se všechno ukládá jen v tomto prohlížeči (localStorage).
// localStorage je malé úložiště, které stránce zůstane i po zavření
// okna. Ukládá jen TEXT, proto data převádíme na text a zpět
// pomocí JSON.stringify / JSON.parse.
//
// Později (až bude hra "live") se žebříček přesune na server,
// aby byl společný pro všechny hráče – zbytek hry se nezmění,
// jen tyhle funkce budou mluvit se serverem.
// =============================================================

const KLIC_ZEBRICKU = 'tungtung-zebricek';
const KLIC_JMENA = 'tungtung-jmeno';
const MAX_ZAZNAMU = 10;    // kolik nejlepších běhů si pamatujeme
export const MAX_DELKA_JMENA = 16;

/**
 * Načte žebříček: seznam {jmeno, cas, datum} seřazený od nejrychlejšího.
 * @returns {{jmeno: string, cas: number, datum: string}[]}
 */
export function nactiZebricek() {
  try {
    const data = JSON.parse(localStorage.getItem(KLIC_ZEBRICKU));
    return Array.isArray(data) ? data : [];
  } catch {
    // Poškozená data (nebo zakázané úložiště) → prázdný žebříček.
    return [];
  }
}

/**
 * Zapíše dokončený běh do žebříčku.
 * @param {string} jmeno
 * @param {number} cas – v sekundách
 * @returns {{poradi: number, rekord: boolean}} pořadí (1 = první,
 *   0 = nevešel se do žebříčku) a jestli je to nový nejlepší čas
 */
export function zapisBeh(jmeno, cas) {
  const zebricek = nactiZebricek();
  const rekord = zebricek.length === 0 || cas < zebricek[0].cas;
  const zaznam = { jmeno, cas, datum: new Date().toISOString() };
  zebricek.push(zaznam);
  // sort s porovnávací funkcí: záporný výsledek = a patří před b.
  zebricek.sort((a, b) => a.cas - b.cas);
  const nejlepsi = zebricek.slice(0, MAX_ZAZNAMU);
  try {
    localStorage.setItem(KLIC_ZEBRICKU, JSON.stringify(nejlepsi));
  } catch {
    // Úložiště nejde použít (např. anonymní okno) – hra jede dál.
  }
  return { poradi: nejlepsi.indexOf(zaznam) + 1, rekord };
}

/** Uložené jméno hráče (nebo prázdný text). */
export function nactiJmeno() {
  try {
    return localStorage.getItem(KLIC_JMENA) ?? '';
  } catch {
    return '';
  }
}

/**
 * Uloží jméno hráče. Ořízne mezery na krajích a délku.
 * @returns {string} jméno, které se opravdu uložilo
 */
export function ulozJmeno(jmeno) {
  const ciste = jmeno.trim().slice(0, MAX_DELKA_JMENA);
  try {
    localStorage.setItem(KLIC_JMENA, ciste);
  } catch {
    // viz výše
  }
  return ciste;
}
