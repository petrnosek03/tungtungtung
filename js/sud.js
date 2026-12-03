// =============================================================
// sud.js – DOČASNÝ kutálející se sud
// =============================================================
// Slouží jen k vyzkoušení životů: kutálí se zprava doleva po
// podlaze a zraní Sahura, když se ho dotkne. Dá se přeskočit,
// prokutálet (kotoul = nezranitelnost) nebo přečkat na plošině.
// Ve fázi 2 ho nahradí útoky bosse.
// =============================================================

import { SUD, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';

export class Sud {
  constructor() {
    this.sirka = SUD.velikost;
    this.vyska = SUD.velikost;
    this.x = SIRKA_PLATNA;                  // začíná těsně za pravým okrajem
    this.y = UROVEN_PODLAHY - this.vyska;   // leží na podlaze
    this.uhel = 0;                          // natočení – jen pro efekt kutálení
    this.zivy = true;
  }

  aktualizuj(dt) {
    const posun = SUD.rychlost * dt;
    this.x -= posun;
    // Kutálení: úhel = ujetá dráha / poloměr (stejně jako u míčku).
    this.uhel -= posun / (this.sirka / 2);
    // Za levým okrajem zmizí.
    if (this.x + this.sirka < 0) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const polomer = this.sirka / 2;
    ctx.save();
    ctx.translate(this.x + polomer, this.y + polomer);
    ctx.rotate(this.uhel);

    ctx.beginPath();
    ctx.arc(0, 0, polomer, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.sud;
    ctx.fill();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Kříž přes sud – díky němu je vidět, že se točí.
    ctx.beginPath();
    ctx.moveTo(-polomer, 0);
    ctx.lineTo(polomer, 0);
    ctx.moveTo(0, -polomer);
    ctx.lineTo(0, polomer);
    ctx.stroke();

    ctx.restore();
  }
}
