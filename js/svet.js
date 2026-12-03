// =============================================================
// svet.js – herní svět (aréna): podlaha a dřevěné plošiny
// =============================================================
// Plošiny jsou "jednosměrné" (jako v Cupheadu):
//   - zespodu jimi Sahur proskočí,
//   - shora na ně dopadne a může na nich stát,
//   - se S + W z nich seskočí dolů.
// Díky tomu nemusíme řešit náraz hlavou do stropu ani do boku
// plošiny – stačí hlídat jen dopad shora (viz hrac.js).
// =============================================================

import { PLOSINA, BARVY, UROVEN_PODLAHY } from './config.js';
import { Terc } from './terc.js';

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
  };
}
