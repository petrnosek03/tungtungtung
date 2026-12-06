// =============================================================
// talirky.js – útok "talířky": v piruetě hází talířky jako bumerang
// =============================================================
// Průběh:
//   'odstup'  – je-li Sahur blízko, odklouže od něj,
//   'napriah' – roztáhne ruce, v ruce se zaleskne talířek (varování),
//   'hazeni'  – točí se v piruetě a jeden po druhém hází talířky
//               ke vzdálenější zdi. Talířek letí TAM NÍZKO u země
//               (přeskočit), u zdi se otočí a letí ZPÁTKY VÝŠ – ve
//               výšce hlavy (skrčit se, nebo přeskočit). Pak ho chytí.
// =============================================================

import { TALIRKY, SIRKA_PLATNA, UROVEN_PODLAHY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { vykresliTalirek } from './kresba.js';

export class Talirky {
  constructor() {
    this.faze = 'odstup';
    this.cas = 0;
    this.cilX = 0;
    this.zbyva = 0;
    this.smerHodu = 1;
    // První talířek se otočí kousek před zdí, další až u ní – u zdi
    // se tak nedá celý útok přečkat.
    this.prvni = true;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = TALIRKY.napriah;
    this.zbyva = TALIRKY.pocet[boss.vztek];
    this.cilX = boss.mistoOdstupu(hrac, 360);
    boss.ruce = 'roztazene';
    boss.drziTalirek = true;
  }

  aktualizuj(dt, boss, svet) {
    if (this.faze === 'odstup') {
      if (boss.klouzej(this.cilX, dt)) {
        boss.toceni = 0;
        // Hází ke vzdálenější zdi – tam, kde je víc místa (a obvykle Sahur).
        this.smerHodu = boss.stredX < SIRKA_PLATNA / 2 ? 1 : -1;
        boss.smer = this.smerHodu;
        this.faze = 'napriah';
      }
      return false;
    }
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'napriah') {
      if (this.cas === 0) this.faze = 'hazeni';
      return false;
    }

    // faze === 'hazeni': točí se, dokud letí talířky.
    const leti = svet.strelyBosse.some((strela) => strela instanceof Talirek);
    if (this.zbyva > 0 || leti) {
      boss.toceni += dt * 12;
      boss.noha = { typ: 'passe', mira: 1 };
    } else {
      // Dotočí se čelem k nám a skončí.
      const zbytek = (2 * Math.PI - (boss.toceni % (2 * Math.PI))) % (2 * Math.PI);
      const krok = Math.min(zbytek, dt * 12);
      boss.toceni += krok;
      if (zbytek - krok < 0.01) {
        boss.toceni = 0;
        return true;
      }
      return false;
    }
    if (this.cas === 0 && this.zbyva > 0) {
      svet.strelyBosse.push(new Talirek(boss.stredX + this.smerHodu * 40, this.smerHodu, this.prvni ? TALIRKY.odZdi : TALIRKY.polomer));
      this.prvni = false;
      this.zbyva -= 1;
      this.cas = TALIRKY.mezi[boss.vztek];
      boss.drziTalirek = this.zbyva > 0;
    }
    return false;
  }
}

/**
 * Talířek-bumerang. Poloha přímo podle času (ne po krocích):
 *   x = x0 + směr · D · sin(π · t / T)   – tam a zpět, u zdi nejpomalejší,
 *   výška přejde z nízké (tam) na vysokou (zpět) kolem otočky.
 */
export class Talirek {
  /**
   * @param {number} x0 – odkud letí (a kam se vrátí)
   * @param {number} smer – 1 doprava, -1 doleva
   * @param {number} odZdi – px od zdi, kde se otočí
   */
  constructor(x0, smer, odZdi) {
    this.x0 = x0;
    this.smer = smer;
    const zed = smer === 1 ? SIRKA_PLATNA - odZdi : odZdi;
    this.vzdalenost = Math.abs(zed - x0);
    this.t = 0;
    this.x = x0;
    this.y = UROVEN_PODLAHY - TALIRKY.vyskaTam;
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    const r = TALIRKY.polomer;
    return { x: this.x - r, y: this.y - r * 0.6, sirka: 2 * r, vyska: r * 1.2 };
  }

  aktualizuj(dt) {
    this.t += dt;
    const p = Math.min(this.t / TALIRKY.doba, 1); // 0 → 1
    this.x = this.x0 + this.smer * this.vzdalenost * Math.sin(Math.PI * p);
    // Výška: do 40 % letu nízko, od 60 % vysoko, mezi tím plynule.
    const prechod = Math.min(Math.max((p - 0.4) / 0.2, 0), 1);
    const hladce = prechod * prechod * (3 - 2 * prechod);
    const vyska = TALIRKY.vyskaTam + (TALIRKY.vyskaZpet - TALIRKY.vyskaTam) * hladce;
    this.y = UROVEN_PODLAHY - vyska;
    if (p === 1) this.zivy = false; // chytila ho
  }

  vykresli(ctx) {
    // Talířek se točí (kmitá) a za sebou nechává tenkou šmouhu.
    ctx.save();
    ctx.globalAlpha = 0.3;
    const zpet = this.t / TALIRKY.doba > 0.5;
    vykresliTalirek(ctx, this.x - (zpet ? -1 : 1) * this.smer * 18, this.y, Math.sin(this.t * 40) * 0.25);
    ctx.restore();
    vykresliTalirek(ctx, this.x, this.y, Math.sin(this.t * 40) * 0.25);
  }
}
