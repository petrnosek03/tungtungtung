// =============================================================
// sisky.js – útok "šišky": obr praští do stromu a z korun padají šišky
// =============================================================
// Průběh:
//   'uder'    – zvedne ruku a praští do stromu (otřes obrazu),
//   'padani'  – padá několik vln šišek. Kam šiška dopadne, ukazuje
//               předem stín na zemi (roste, jak se blíží). Další vlna
//               padá do mezer té minulé.
// =============================================================

import { SISKY, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Sisky {
  constructor() {
    this.faze = 'uder';
    this.cas = 0;
    this.vypustenoVln = 0;
    this.posun = 0;
    this.strana = 1; // kterou rukou (ke které zdi) praští
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.cas = SISKY.uder;
    this.posun = boss.nahoda() * SISKY.rozestup;
    // Praští do stromu u bližší zdi.
    this.strana = boss.stredX < SIRKA_PLATNA / 2 ? -1 : 1;
    boss.smer = this.strana;
  }

  aktualizuj(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'uder') {
      // Ruka jde nahoru (prvních 70 %) a pak prudce dolů – úder.
      const postup = 1 - this.cas / SISKY.uder;
      const zvednuti = postup < 0.7 ? postup / 0.7 : 1 - (postup - 0.7) / 0.3 * 0.6;
      boss.ruka = { strana: this.strana, zvednuti };
      if (this.cas === 0) {
        svet.otres = 0.25;
        this.faze = 'padani';
      }
      return false;
    }

    // faze === 'padani'
    if (this.cas === 0 && this.vypustenoVln < SISKY.pocetVln[boss.vztek]) {
      this.vypustVlnu(svet);
      this.vypustenoVln += 1;
      this.cas = SISKY.mezivlna;
      boss.ruka = null;
    }
    if (this.vypustenoVln === SISKY.pocetVln[boss.vztek]) {
      // Hotovo, až dopadne poslední šiška.
      return !svet.strelyBosse.some((strela) => strela instanceof Siska && strela.skodi);
    }
    return false;
  }

  /** Jedna vlna šišek s pravidelným rozestupem (liché o půl vedle). */
  vypustVlnu(svet) {
    const rozestup = SISKY.rozestup;
    const prvni = (this.posun + (this.vypustenoVln % 2) * rozestup / 2) % rozestup;
    for (let x = prvni + 15; x < SIRKA_PLATNA - 15; x += rozestup) {
      svet.strelyBosse.push(new Siska(x));
    }
  }
}

/**
 * Šiška: padá z korun stromů (zrychleně) a za SISKY.predstih
 * sekund dopadne. Celou dobu je na zemi vidět její stín.
 */
export class Siska {
  constructor(x) {
    this.x = x;
    this.y = SISKY.vyskaKorun;
    this.cas = 0;
    // Zrychlení, aby z vyskaKorun dopadla na zem přesně za "predstih":
    // dráha = a·t²/2  →  a = 2·dráha / t²
    const draha = UROVEN_PODLAHY - SISKY.polomer - SISKY.vyskaKorun;
    this.zrychleni = (2 * draha) / (SISKY.predstih * SISKY.predstih);
    this.vy = 0;
    this.zivy = true;
    this.skodi = true;
    this.dohasinani = 0; // po dopadu chvíli leží a mizí
  }

  get hitbox() {
    const r = SISKY.polomer;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  aktualizuj(dt) {
    if (!this.skodi) {
      this.dohasinani = odectiCas(this.dohasinani, dt);
      this.zivy = this.dohasinani > 0;
      return;
    }
    this.cas += dt;
    this.vy += this.zrychleni * dt;
    this.y += this.vy * dt;
    if (this.y + SISKY.polomer >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - SISKY.polomer;
      this.skodi = false; // ležící šiška už neškodí
      this.dohasinani = 0.3;
    }
  }

  vykresli(ctx) {
    const r = SISKY.polomer;
    ctx.save();
    if (this.skodi) {
      // Stín na zemi: roste a sytí, jak šiška padá.
      const postup = Math.min(this.cas / SISKY.predstih, 1);
      ctx.fillStyle = BARVY.stin;
      ctx.globalAlpha = 0.4 + postup * 0.6;
      ctx.beginPath();
      ctx.ellipse(this.x, UROVEN_PODLAHY, r * (0.6 + postup * 0.8), 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = this.dohasinani / 0.3;
    }
    // Šiška: hnědý ovál se šupinami (čárky).
    ctx.translate(this.x, this.y);
    ctx.fillStyle = BARVY.siska;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.75, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let y = -r * 0.5; y <= r * 0.5; y += r * 0.5) {
      ctx.moveTo(-r * 0.6, y);
      ctx.lineTo(0, y + 6);
      ctx.lineTo(r * 0.6, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
