// =============================================================
// terc.js – DOČASNÝ cvičný terč
// =============================================================
// Slouží jen k vyzkoušení střelby: počítá zásahy a při zásahu
// krátce blikne. Ve fázi 2 ho nahradí první boss.
// =============================================================

import { BARVY } from './config.js';

// Jak dlouho (s) terč po zásahu svítí.
const DOBA_BLIKNUTI = 0.08;

export class Terc {
  constructor(x, y, sirka, vyska) {
    this.x = x;
    this.y = y;
    this.sirka = sirka;
    this.vyska = vyska;
    this.zasahy = 0;          // kolikrát byl zasažen
    this.casBliknuti = 0;     // odpočet bliknutí po zásahu
  }

  /** Zavolá se, když terč trefí míček. */
  zasazen() {
    this.zasahy += 1;
    this.casBliknuti = DOBA_BLIKNUTI;
  }

  aktualizuj(dt) {
    this.casBliknuti = Math.max(0, this.casBliknuti - dt);
  }

  vykresli(ctx) {
    // Při bliknutí je terč světlý, jinak tmavě červený.
    ctx.fillStyle = this.casBliknuti > 0 ? BARVY.mic : BARVY.terc;
    ctx.fillRect(this.x, this.y, this.sirka, this.vyska);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.sirka, this.vyska);

    // Počet zásahů nad terčem.
    ctx.fillStyle = BARVY.text;
    ctx.font = '20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`zásahy: ${this.zasahy}`, this.x + this.sirka / 2, this.y - 12);
    ctx.textAlign = 'left'; // vrátíme výchozí zarovnání
  }
}
