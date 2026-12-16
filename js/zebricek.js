// =============================================================
// zebricek.js – jméno hráče a online žebříček
// =============================================================
// Žebříček je v databázi Supabase, společný pro všechny hráče. Hra do
// ní nezapisuje přímo, jen volá funkce, které všechno zkontrolují
// (viz databaze/zebricek.sql).
//
// Během běhu hra serveru průběžně hlásí, co se děje: souboj začal,
// stojí (pauza, prohra), pokračuje, boss poražen. Server si to měří
// svými hodinami a na konci pozná, jestli je čas opravdový.
//
// Bez internetu se hraje normálně, jen se běh nezapíše.
// =============================================================

import { preloz } from './jazyk.js';

const ADRESA = 'https://hsgkmyayvuuimofnzucv.supabase.co/rest/v1/rpc/';
// Veřejný klíč: smí ho vidět každý, dovoluje jen volat naše funkce.
const KLIC = 'sb_publishable_Btc1aaycJjJjWa9K6TPBDA_mlGAwV99';
const POKUSU = 3;        // kolikrát zkusit poslat zprávu, když vypadne síť
const CEKANI = 8000;     // ms – jak dlouho čekat na odpověď

const KLIC_JMENA = 'tungtung-jmeno';
export const MAX_DELKA_JMENA = 16;

/**
 * Zavolá funkci v databázi a vrátí její výsledek.
 * @param {string} funkce – název, např. 'zacni_beh'
 * @param {object} [parametry]
 */
async function zavolej(funkce, parametry = {}) {
  for (let pokus = 1; ; pokus++) {
    try {
      const odpoved = await fetch(ADRESA + funkce, {
        method: 'POST',
        headers: { apikey: KLIC, 'Content-Type': 'application/json' },
        body: JSON.stringify(parametry),
        signal: AbortSignal.timeout(CEKANI),
      });
      if (!odpoved.ok) throw new Error(`Žebříček odpověděl ${odpoved.status}`);
      return await odpoved.json();
    } catch (chyba) {
      if (pokus === POKUSU) throw chyba;
      await new Promise((hotovo) => setTimeout(hotovo, 500 * pokus)); // chvilku počkat
    }
  }
}

/**
 * Načte 100 nejlepších hráčů jednoho žebříčku, od nejrychlejšího.
 * Žebříčků je šest: režim × obtížnost.
 * @param {'sam'|'dva'} rezim – jeden hráč / dva hráči
 * @param {string} obtiznost – 'lehka', 'normalni', 'krvava'
 * @returns {Promise<{jmeno: string, cas: number}[]>} u dvojice je
 *   jmeno "Kuba & Petr"
 */
export function nactiZebricek(rezim, obtiznost) {
  return zavolej('nacti_zebricek', { p_rezim: rezim, p_obtiznost: obtiznost });
}

/**
 * Jeden běh hlášený serveru. Zprávy se posílají popořadě (každá čeká
 * na předchozí), hra na ně ale nečeká a nezasekne se.
 */
export class OnlineBeh {
  /**
   * @param {'sam'|'dva'} rezim – jeden hráč / dva hráči
   * @param {string} obtiznost – 'lehka', 'normalni', 'krvava'
   */
  constructor(rezim, obtiznost) {
    this.krok = 0; // pořadové číslo zprávy
    // "fronta" je slib (Promise), na který se věší další zprávy.
    // Její výsledek je token, nebo null, když se něco pokazilo.
    this.fronta = zavolej('zacni_beh', { p_rezim: rezim, p_obtiznost: obtiznost }).catch(() => null);
  }

  /**
   * @param {'start'|'stop'|'pokracuj'|'porazen'} typ
   * @param {number} boss – kolikátý boss (0 = první)
   */
  ohlas(typ, boss) {
    this.krok += 1;
    const krok = this.krok;
    this.fronta = this.fronta.then(async (token) => {
      if (token === null) return null;
      try {
        const plati = await zavolej('udalost_behu', { p_token: token, p_krok: krok, p_typ: typ, p_boss: boss });
        return plati ? token : null;
      } catch {
        return null;
      }
    });
  }

  /**
   * Konec běhu: pošle jméno a čas.
   * @param {string} [kamarad] – jméno kamaráda (jen ve hře pro dva)
   * @returns {Promise<number|null>} místo v žebříčku, nebo null (nezapsalo se)
   */
  async dokonci(jmeno, cas, kamarad = null) {
    const token = await this.fronta;
    if (token === null) return null;
    try {
      return await zavolej('dokonci_beh', { p_token: token, p_jmeno: jmeno, p_cas: cas, p_jmeno2: kamarad });
    } catch {
      return null;
    }
  }
}

/** Co napsat na desku podle odpovědi serveru (místo, nebo null). */
export function textMista(misto) {
  if (misto === 1) return preloz('Nový rekord!');
  if (misto !== null) return preloz('{misto}. místo v žebříčku', { misto });
  return preloz('Do žebříčku se nezapsalo');
}

/** Uložené jméno hráče (nebo prázdný text). Pamatuje si ho prohlížeč. */
export function nactiJmeno() {
  try {
    return localStorage.getItem(KLIC_JMENA) ?? '';
  } catch {
    return ''; // úložiště nejde použít (např. anonymní okno)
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
