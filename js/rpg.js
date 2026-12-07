// =============================================================
// rpg.js – raketomet RPG: předmět na zemi a raketa
// =============================================================
// Jak to funguje:
//   1) Když Bombardiro klesne pod 55 % životů (RPG.prahy), spadne
//      z nebe RPG (o spadnutí a sebrání se stará predmety.js).
//   2) Sebrané RPG = Sahur má jednu raketu (hrac.zarizeni = 'raketa')
//      a boss co nejdřív poletí nálet (nebyl-li mezi 2 posledními útoky).
//   3) Pravým tlačítkem ji Sahur odpálí šikmo nahoru (viz hrac.js).
//      Když mine, vrátí se mu (viz svet.js) – spotřebuje se jen trefou.
//      Zásah ubere desetinu životů a bosse sestřelí (viz svet.js).
// =============================================================

import { RPG, RAKETA, SIRKA_PLATNA, BARVY } from './config.js';
import { PadajiciPredmet } from './predmety.js';

/** RPG ležící v aréně – dá se sebrat. Padání a blikání dědí z PadajiciPredmet. */
export class RpgPredmet extends PadajiciPredmet {
  /** @param {number} x – levý okraj */
  constructor(x) {
    super(x, RPG.sirka, RPG.vyska, 'raketa');
  }

  /** Nakreslí samotný raketomet (šipku "seber mě" kreslí předek). */
  vykresliPredmet(ctx) {
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    // Trubka raketometu.
    ctx.fillStyle = BARVY.rpg;
    ctx.fillRect(this.x, this.y + 4, this.sirka - 16, this.vyska - 8);
    ctx.strokeRect(this.x, this.y + 4, this.sirka - 16, this.vyska - 8);
    // Hlavice rakety vpředu (kosočtverec).
    ctx.beginPath();
    ctx.moveTo(this.x + this.sirka - 16, this.y);
    ctx.lineTo(this.x + this.sirka, this.y + this.vyska / 2);
    ctx.lineTo(this.x + this.sirka - 16, this.y + this.vyska);
    ctx.closePath();
    ctx.fillStyle = BARVY.raketa;
    ctx.fill();
    ctx.stroke();
  }
}

/** Raketa vystřelená ze RPG – letí rovně šikmo nahoru. */
export class Raketa {
  /**
   * @param {number} x – střed
   * @param {number} y – střed
   * @param {number} smer – 1 doprava, -1 doleva
   */
  constructor(x, y, smer) {
    this.x = x;
    this.y = y;
    // Rozklad rychlosti do os pomocí úhlu (stupně → radiány: × π / 180).
    const uhel = (RAKETA.uhel * Math.PI) / 180;
    this.vx = smer * Math.cos(uhel) * RAKETA.rychlost;
    this.vy = -Math.sin(uhel) * RAKETA.rychlost; // záporná = nahoru
    this.polomer = RAKETA.polomer;
    this.sestreli = true; // podle toho svet.js pozná raketu od míčku
    this.trefila = false; // svet.js nastaví true při zásahu bosse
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

  aktualizuj(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < -60 || this.x < -60 || this.x > SIRKA_PLATNA + 60) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    // Natočíme raketu ve směru letu (Math.atan2 = úhel vektoru rychlosti).
    ctx.rotate(Math.atan2(this.vy, this.vx));
    // Zvětšení kresby (RAKETA.velikost) – ať je raketa dobře vidět.
    ctx.scale(RAKETA.velikost, RAKETA.velikost);
    // Plamen vzadu (bliká – délka se mění náhodně).
    ctx.fillStyle = BARVY.plamen;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-30 - Math.random() * 12, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    // Tělo a špička.
    ctx.fillStyle = BARVY.raketa;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2 / RAKETA.velikost; // obrys se zvětšením nemá ztloustnout
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(8, -6);
    ctx.lineTo(18, 0);
    ctx.lineTo(8, 6);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
