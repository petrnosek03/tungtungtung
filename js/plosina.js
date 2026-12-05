// =============================================================
// plosina.js – plošina, na které Sahur může stát
// =============================================================
// Plošiny jsou "jednosměrné" (jako v Cupheadu):
//   - zespodu jimi Sahur proskočí,
//   - shora na ně dopadne a může na nich stát,
//   - se S + W z nich seskočí dolů.
// Díky tomu nemusíme řešit náraz hlavou do stropu ani do boku
// plošiny – stačí hlídat jen dopad shora (viz hrac.js).
//
// Plošina se může i hýbat (kmen na vodě – viz patapim/povoden.js);
// kdo na ní stojí, posune se s ní (viz svet.js).
// =============================================================

import { PLOSINA, BARVY } from './config.js';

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
    // O kolik se plošina v tomto kroku posunula (pohyblivé plošiny,
    // např. kmeny na vodě). Kdo na ní stojí, posune se s ní (viz svet.js).
    this.posunX = 0;
    this.posunY = 0;
    this.zivy = true;
  }

  /** Posune plošinu (a zapamatuje si o kolik – pro hráče, který na ní stojí). */
  posun(dx, dy) {
    this.x += dx;
    this.y += dy;
    this.posunX += dx;
    this.posunY += dy;
  }

  /** Obyčejná plošina se sama nehýbe. Pohyblivé (kmen) si to přepíšou. */
  aktualizuj(dt) {}

  /** Nakreslí plošinu jako dřevěné prkno. */
  vykresli(ctx) {
    ctx.fillStyle = BARVY.plosina;
    ctx.fillRect(this.x, this.y, this.sirka, this.vyska);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.sirka, this.vyska);
  }
}
