// =============================================================
// svet.js – herní svět (aréna): plošiny, míčky, terč, sudy
// =============================================================
// Svět drží všechno, co je v aréně, kromě hráče, a umí to
// posunout o jeden krok (aktualizujSvet) i nakreslit
// (vykresliPozadiSveta = za hráčem, vykresliPoprediSveta = před ním).
//
// Plošiny jsou "jednosměrné" (jako v Cupheadu):
//   - zespodu jimi Sahur proskočí,
//   - shora na ně dopadne a může na nich stát,
//   - se S + W z nich seskočí dolů.
// Díky tomu nemusíme řešit náraz hlavou do stropu ani do boku
// plošiny – stačí hlídat jen dopad shora (viz hrac.js).
// =============================================================

import { PLOSINA, SUD, BARVY, UROVEN_PODLAHY } from './config.js';
import { Terc } from './terc.js';
import { Sud } from './sud.js';
import { prekryvaji } from './kolize.js';
import { odectiCas } from './casovac.js';

export class Plosina {
  /**
   * @param {number} x – levý okraj
   * @param {number} y – HORNÍ hrana (na ni se dopadá)
   * @param {number} sirka – šířka v pixelech
   */
  constructor(x, y, sirka) {
    this.x = x;
    this.y = y;
    this.sirka = sirka;
    this.vyska = PLOSINA.tloustka; // jen pro vykreslení, kolize řeší horní hranu
  }

  /** Nakreslí plošinu jako dřevěné prkno. */
  vykresli(ctx) {
    ctx.fillStyle = BARVY.plosina;
    ctx.fillRect(this.x, this.y, this.sirka, this.vyska);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.sirka, this.vyska);
  }
}

/**
 * Vytvoří zkušební arénu. Svět drží všechno, co v aréně je:
 *   - plosiny: tři plošiny – dvě po stranách níž, jedna uprostřed výš.
 *     Výšky jsou zvolené tak, aby šlo skočit z podlahy na boční
 *     plošinu a z ní na prostřední (Sahur vyskočí asi 180 px).
 *   - micky: míčky, které právě letí (na začátku žádné).
 *   - terc: dočasný cvičný terč u pravého okraje, na podlaze.
 *   - sudy: dočasné kutálející se sudy + odpočet do dalšího sudu.
 */
export function vytvorArenu() {
  return {
    plosiny: [
      new Plosina(170, 470, 230),  // levá   (150 px nad podlahou)
      new Plosina(525, 360, 230),  // střední (260 px nad podlahou)
      new Plosina(880, 470, 230),  // pravá
    ],
    micky: [],
    terc: new Terc(1160, UROVEN_PODLAHY - 120, 60, 120),
    sudy: [],
    casDoSudu: SUD.interval, // první sud až po chvíli, ať se hráč rozkouká
  };
}

/**
 * Posune všechno v aréně o jeden krok a vyřeší srážky.
 * @param {number} dt
 * @param {ReturnType<typeof vytvorArenu>} svet
 * @param {import('./hrac.js').Hrac} hrac
 */
export function aktualizujSvet(dt, svet, hrac) {
  svet.terc.aktualizuj(dt);

  // --- Míčky: posunout a zkontrolovat zásah terče ---
  for (const mic of svet.micky) {
    mic.aktualizuj(dt);
    if (mic.zivy && prekryvaji(mic.hitbox, svet.terc)) {
      svet.terc.zasazen();
      mic.zivy = false; // míček se o terč "rozbije"
    }
  }

  // --- Sudy: občas pustit nový, posunout, zkontrolovat srážku s hráčem ---
  svet.casDoSudu = odectiCas(svet.casDoSudu, dt);
  if (svet.casDoSudu === 0) {
    svet.sudy.push(new Sud());
    svet.casDoSudu = SUD.interval;
  }
  for (const sud of svet.sudy) {
    sud.aktualizuj(dt);
    if (prekryvaji(sud, hrac)) {
      // Když je hráč nezranitelný, zasah() nic neudělá – sud jím
      // prostě projede. O to se stará hrac.zasah(), ne my tady.
      hrac.zasah();
    }
  }

  // filter() vytvoří nový seznam jen z objektů, které jsou pořád živé.
  // Tím se zbavíme těch, co vyletěly z obrazovky nebo něco trefily.
  svet.micky = svet.micky.filter((mic) => mic.zivy);
  svet.sudy = svet.sudy.filter((sud) => sud.zivy);
}

/**
 * Nakreslí arénu (bez hráče – toho kreslí main.js, aby mohl
 * určit, co je před ním a co za ním).
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPozadiSveta(ctx, svet) {
  for (const plosina of svet.plosiny) {
    plosina.vykresli(ctx);
  }
  for (const sud of svet.sudy) {
    sud.vykresli(ctx);
  }
  svet.terc.vykresli(ctx);
}

/**
 * Nakreslí věci, které mají být PŘED hráčem (míčky).
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPoprediSveta(ctx, svet) {
  for (const mic of svet.micky) {
    mic.vykresli(ctx);
  }
}
