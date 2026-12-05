// =============================================================
// mic.js – baseballový míček, kterým Sahur střílí
// =============================================================
// Míček letí vodorovně stálou rychlostí. Jakmile opustí obrazovku
// nebo něco zasáhne, nastavíme mu "zivy = false" a main.js ho
// ze seznamu míčků vyhodí.
// =============================================================

import { MIC, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';

export class Mic {
  /**
   * @param {number} x – STŘED míčku vodorovně
   * @param {number} y – STŘED míčku svisle
   * @param {number} smer – 1 = letí doprava, -1 = doleva
   */
  constructor(x, y, smer) {
    this.x = x;
    this.y = y;
    this.vx = smer * MIC.rychlost;
    this.polomer = MIC.polomer;
    this.uhel = 0;     // natočení – jen pro efekt rotace při kreslení
    this.zivy = true;  // false = míček skončil a má zmizet
    this.vy = 0;       // svislá rychlost – nenulová jen po odrazu
    this.odrazeny = false; // odrazil se od pancíře → už nic nezasáhne
  }

  /**
   * Odraz od pancíře bosse: míček odletí kousek zpátky a nahoru
   * a spadne na zem (už nic nezasáhne, jen je vidět, že neprošel).
   */
  odraz() {
    this.odrazeny = true;
    this.vx = -this.vx * MIC.odrazX;
    this.vy = -MIC.odrazY;
  }

  /**
   * Hitbox pro kolize. Míček si pamatuje STŘED, ale funkce
   * prekryvaji() chce levý horní roh + rozměry, tak je dopočítáme.
   * "get" znamená, že se k tomu přistupuje jako k vlastnosti:
   * mic.hitbox (bez závorek).
   */
  get hitbox() {
    return {
      x: this.x - this.polomer,
      y: this.y - this.polomer,
      sirka: this.polomer * 2,
      vyska: this.polomer * 2,
    };
  }

  /** Posune míček o jeden herní krok. */
  aktualizuj(dt) {
    this.x += this.vx * dt;
    if (this.odrazeny) {
      // Po odrazu na míček působí gravitace; na zemi zmizí.
      this.vy += MIC.gravitaceOdrazu * dt;
      this.y += this.vy * dt;
      if (this.y > UROVEN_PODLAHY) {
        this.zivy = false;
      }
    }

    // Rotace: kolik radiánů se míček otočí, když se kutálí
    // o danou vzdálenost (dráha / poloměr). Jen pro hezčí pohyb.
    this.uhel += (this.vx * dt) / this.polomer;

    // Mimo obrazovku → konec.
    if (this.x < -this.polomer || this.x > SIRKA_PLATNA + this.polomer) {
      this.zivy = false;
    }
  }

  /** Nakreslí bílý míček s červenými švy. */
  vykresli(ctx) {
    // save/restore: uložíme nastavení štětce, pak ho posuneme
    // a otočíme, a nakonec vše vrátíme. Jinak by se otočení
    // "přeneslo" i na všechno, co se kreslí po míčku.
    ctx.save();
    ctx.translate(this.x, this.y); // počátek souřadnic = střed míčku
    ctx.rotate(this.uhel);

    // Bílý kruh s obrysem.
    ctx.beginPath();
    ctx.arc(0, 0, this.polomer, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.mic;
    ctx.fill();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dva červené švy (oblouky po stranách).
    ctx.strokeStyle = BARVY.svyMicku;
    ctx.beginPath();
    ctx.arc(-this.polomer, 0, this.polomer * 0.7, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.polomer, 0, this.polomer * 0.7, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();

    ctx.restore();
  }
}
