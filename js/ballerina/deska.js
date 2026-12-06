// =============================================================
// deska.js – gramofonová deska: zařízení proti Ballerině
// =============================================================
//   1) Pod 55 % životů baletky spadne do sálu deska (viz predmety.js).
//   2) Sahur ji sebere (hrac.zarizeni = 'deska') a pravým tlačítkem
//      ji hodí rovně dopředu ve výšce hlavy (LeticiDeska).
//   3) Trefí-li baletku, hudba skřípne: ubere jí pětinu životů,
//      ona zakopne a chvíli sedí na zemi (viz zakopnuti.js).
//      Mine-li (třeba když baletka zrovna skáče), deska se vrátí.
// =============================================================

import { DESKA, SIRKA_PLATNA, BARVY } from '../config.js';
import { PadajiciPredmet } from '../predmety.js';

/** Deska ležící v sále – dá se sebrat. */
export class DeskaPredmet extends PadajiciPredmet {
  /** @param {number} x – levý okraj */
  constructor(x) {
    super(x, DESKA.sirka, DESKA.vyska, 'deska');
  }

  vykresliPredmet(ctx) {
    vykresliDesku(ctx, this.x + this.sirka / 2, this.y + this.vyska / 2, 1, 0.35);
  }
}

/** Hozená deska – letí rovně a točí se. */
export class LeticiDeska {
  /**
   * @param {number} x – střed
   * @param {number} y – střed
   * @param {number} smer – 1 doprava, -1 doleva
   */
  constructor(x, y, smer) {
    this.x = x;
    this.y = y;
    this.vx = smer * DESKA.rychlost;
    this.polomer = DESKA.polomer;
    this.sestreli = true;               // svet.js: zásah = boss.sestrel()
    this.podilPoskozeni = DESKA.podilPoskozeni;
    this.zarizeni = 'deska';            // co Sahur dostane zpět, když mine
    this.trefila = false;
    this.zivy = true;
    this.uhel = 0;
  }

  get hitbox() {
    return { x: this.x - this.polomer, y: this.y - this.polomer, sirka: this.polomer * 2, vyska: this.polomer * 2 };
  }

  aktualizuj(dt) {
    this.x += this.vx * dt;
    this.uhel += dt * 20;
    if (this.x < -60 || this.x > SIRKA_PLATNA + 60) this.zivy = false;
  }

  vykresli(ctx) {
    // Letí "naplocho" a kmitá – elipsa, která mění šířku.
    vykresliDesku(ctx, this.x, this.y, 1, 0.45 + 0.15 * Math.sin(this.uhel));
  }
}

/**
 * Nakreslí gramofonovou desku: černý kotouč, drážky, červený štítek.
 * @param {number} zplosteni – 1 = kruh, menší = elipsa (pohled ze strany)
 */
export function vykresliDesku(ctx, x, y, velikost, zplosteni) {
  const r = 24 * velikost;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, zplosteni);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.deska;
  ctx.fill();
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#4a4040';
  ctx.lineWidth = 1.5;
  for (const k of [0.8, 0.65]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.deskaStitek;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.pozadi;
  ctx.fill();
  ctx.restore();
}
