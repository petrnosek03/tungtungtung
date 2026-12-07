// =============================================================
// mydlo.js – mýdlo: zařízení proti Patapimovi
// =============================================================
//   1) Pod 55 % životů obra spadne do arény mýdlo (viz predmety.js).
//   2) Sahur ho sebere (hrac.zarizeni = 'mydlo') a pravým tlačítkem
//      ho položí na zem pod sebe (PolozeneMydlo v svet.mydlo).
//   3) Dokud mýdlo leží, je každý třetí útok obra přeběh. Šlápne-li
//      na mýdlo (při přeběhu nebo dopadu seskoku), uklouzne a spadne
//      na záda (viz patapim.js a uklouznuti.js).
// =============================================================

import { MYDLO, GRAVITACE, UROVEN_PODLAHY, BARVY } from '../config.js';
import { PadajiciPredmet } from '../predmety.js';

/** Mýdlo ležící v aréně – dá se sebrat. */
export class MydloPredmet extends PadajiciPredmet {
  /** @param {number} x – levý okraj */
  constructor(x) {
    super(x, MYDLO.sirka, MYDLO.vyska, 'mydlo');
  }

  vykresliPredmet(ctx) {
    vykresliMydlo(ctx, this.x + this.sirka / 2, this.y + this.vyska / 2, 1);
  }
}

/** Mýdlo položené Sahurem – leží na zemi a čeká, až na něj obr šlápne. */
export class PolozeneMydlo {
  /**
   * @param {number} stredX – kam ho Sahur upustil
   * @param {number} y – odkud padá (nohy Sahura)
   */
  constructor(stredX, y) {
    this.x = stredX - MYDLO.sirka / 2;
    this.y = y - MYDLO.vyska;
    this.sirka = MYDLO.sirka;
    this.vyska = MYDLO.vyska;
    this.vy = 0;
    this.naZemi = false;
    this.cas = 0; // pro lesk a bublinky
  }

  aktualizuj(dt) {
    this.cas += dt;
    if (this.naZemi) return;
    // Upuštěné ve skoku spadne na zem.
    this.vy += GRAVITACE * dt;
    this.y += this.vy * dt;
    if (this.y + this.vyska >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - this.vyska;
      this.naZemi = true;
    }
  }

  vykresli(ctx) {
    vykresliMydlo(ctx, this.x + this.sirka / 2, this.y + this.vyska / 2, 1);
    // Bublinky stoupají nad mýdlem (dokola, podle času).
    ctx.save();
    ctx.strokeStyle = BARVY.bublina;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const faze = (this.cas * 0.8 + i / 3) % 1; // 0 → 1 a znovu
      ctx.globalAlpha = 1 - faze;
      ctx.beginPath();
      ctx.arc(this.x + 10 + i * 12, this.y - faze * 40, 4 + i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Nakreslí kostku mýdla (růžová, se světlým odleskem).
 * @param {number} x – střed
 * @param {number} y – střed
 * @param {number} meritko – 1 = plná velikost
 */
export function vykresliMydlo(ctx, x, y, meritko) {
  const sirka = MYDLO.sirka * meritko;
  const vyska = MYDLO.vyska * meritko;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x - sirka / 2, y - vyska / 2, sirka, vyska, 7 * meritko);
  ctx.fillStyle = BARVY.mydlo;
  ctx.fill();
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Odlesk.
  ctx.fillStyle = BARVY.bublina;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.ellipse(x - sirka * 0.15, y - vyska * 0.15, sirka * 0.22, vyska * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
