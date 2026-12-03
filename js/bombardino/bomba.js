// =============================================================
// bomba.js – bomba z náletu a její výbuch
// =============================================================
// Bomba padá rovně dolů (gravitace) a vybuchne na prvním povrchu
// pod sebou – na plošině, nebo na podlaze. Plošina tedy slouží
// jako kryt: kdo stojí pod ní, je před bombou v bezpečí.
//
// Celou dobu pádu je na povrchu vidět STÍN, který roste, jak se
// bomba blíží. To je "telegraf" – varování, kam bomba dopadne.
//
// Bomba i Vybuch mají stejné rozhraní jako ostatní střely bosse:
//   hitbox, zivy, aktualizuj(dt, svet), vykresli(ctx)
// =============================================================

import { BOMBA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

/**
 * Najde nejvyšší povrch pod bodem (x, y): plošinu, nad kterou bod je,
 * nebo podlahu, pokud pod ním žádná plošina není.
 * @returns {number} y-ová souřadnice povrchu
 */
function najdiPovrch(x, y, plosiny) {
  let povrch = UROVEN_PODLAHY;
  for (const plosina of plosiny) {
    const nadPlosinou = x >= plosina.x && x <= plosina.x + plosina.sirka;
    // Plošina musí být pod bombou a výš než dosud nalezený povrch.
    if (nadPlosinou && plosina.y > y && plosina.y < povrch) {
      povrch = plosina.y;
    }
  }
  return povrch;
}

export class Bomba {
  /**
   * @param {number} x – střed bomby vodorovně
   * @param {number} y – střed bomby svisle (místo vypuštění)
   * @param {{plosiny: object[], strelyBosse: object[]}} svet
   */
  constructor(x, y, svet) {
    this.x = x;
    this.y = y;
    this.vy = BOMBA.pocatecniRychlost;
    this.polomer = BOMBA.polomer;
    this.vyskaStartu = y;
    this.povrch = najdiPovrch(x, y, svet.plosiny);
    this.zivy = true;
  }

  get hitbox() {
    return {
      x: this.x - this.polomer,
      y: this.y - this.polomer,
      sirka: this.polomer * 2,
      vyska: this.polomer * 2,
    };
  }

  aktualizuj(dt, svet) {
    // Bomba má vlastní (silnější) gravitaci než Sahur – padá rychleji.
    this.vy = Math.min(this.vy + BOMBA.gravitace * dt, BOMBA.maxRychlost);
    this.y += this.vy * dt;

    // Dopad: spodek bomby se dotkl povrchu → bomba zmizí, vznikne výbuch.
    if (this.y + this.polomer >= this.povrch) {
      this.zivy = false;
      svet.strelyBosse.push(new Vybuch(this.x, this.povrch));
    }
  }

  vykresli(ctx) {
    // Stín: elipsa na povrchu. "postup" = 0 při vypuštění, 1 při dopadu.
    const postup = (this.y - this.vyskaStartu) / (this.povrch - this.vyskaStartu);
    ctx.beginPath();
    // Stín na konci zhruba odpovídá šířce výbuchu – hráč vidí, kam až to dosáhne.
    const sirkaStinu = BOMBA.sirkaVybuchu / 2;
    ctx.ellipse(this.x, this.povrch, 10 + postup * (sirkaStinu - 10), 4 + postup * 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.stin;
    ctx.fill();

    // Bomba: tmavý kruh se stabilizátorem nahoře.
    ctx.fillStyle = BARVY.bomba;
    ctx.fillRect(this.x - this.polomer * 0.6, this.y - this.polomer - 12, this.polomer * 1.2, 12);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.polomer, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class Vybuch {
  /**
   * @param {number} x – střed výbuchu
   * @param {number} povrch – y povrchu, na kterém bomba dopadla
   */
  constructor(x, povrch) {
    this.x = x;
    this.povrch = povrch;
    this.cas = BOMBA.trvaniVybuchu;
    this.zivy = true;
  }

  get hitbox() {
    return {
      x: this.x - BOMBA.sirkaVybuchu / 2,
      y: this.povrch - BOMBA.vyskaVybuchu,
      sirka: BOMBA.sirkaVybuchu,
      vyska: BOMBA.vyskaVybuchu,
    };
  }

  aktualizuj(dt) {
    this.cas = odectiCas(this.cas, dt);
    if (this.cas === 0) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    // Výbuch se během svého trvání zvětšuje a bledne.
    const postup = 1 - this.cas / BOMBA.trvaniVybuchu; // 0 → 1
    const stredY = this.povrch - BOMBA.vyskaVybuchu / 2;
    ctx.globalAlpha = 1 - postup * 0.6;
    ctx.beginPath();
    ctx.ellipse(this.x, stredY, BOMBA.sirkaVybuchu / 2, BOMBA.vyskaVybuchu / 2 * (0.7 + postup * 0.3), 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.vybuch;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(this.x, stredY + 10, BOMBA.sirkaVybuchu / 4, BOMBA.vyskaVybuchu / 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.vybuchStred;
    ctx.fill();
    ctx.globalAlpha = 1; // vrátit plnou neprůhlednost pro další kreslení
  }
}
