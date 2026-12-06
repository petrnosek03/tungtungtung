// =============================================================
// talirky.js – útok "talířky": v piruetě hází talířky jako bumerang
// =============================================================
// Průběh:
//   'odstup'  – je-li Sahur blízko, odklouže od něj,
//   'napriah' – roztáhne ruce, v ruce se zaleskne talířek (varování),
//   'hazeni'  – točí se v piruetě a jeden po druhém hází tři talířky
//               ke vzdálenější zdi: náhodně dva NAHOŘE (skrčit se)
//               a jeden DOLE (přeskočit), nebo naopak.
//               U zdi počkají na poslední, prohodí si výšky (kdo letěl
//               nahoře, vrátí se dole) a ve stejném pořadí letí zpátky.
// Kdo se schovává u zdi, toho zasáhnou čekající talířky.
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
    this.nahore = []; // pro každý talířek: letí ke zdi nahoře?
    this.mezi = 0; // s mezi hody (pevné, i kdyby se vztek během útoku změnil)
    this.smerHodu = 1;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = TALIRKY.napriah;
    // Jeden talířek je jinak než ostatní dva – náhodně který a jak.
    const vetsinaNahore = boss.nahoda() < 0.5;
    const jiny = Math.floor(boss.nahoda() * TALIRKY.pocet);
    for (let i = 0; i < TALIRKY.pocet; i++) {
      this.nahore.push(i === jiny ? !vetsinaNahore : vetsinaNahore);
    }
    this.mezi = TALIRKY.mezi[boss.vztek];
    this.zbyva = TALIRKY.pocet;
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
      svet.strelyBosse.push(new Talirek(
        boss.stredX + this.smerHodu * 40, this.smerHodu,
        TALIRKY.pocet - this.zbyva, this.nahore, this.mezi,
      ));
      this.zbyva -= 1;
      this.cas = this.mezi;
      boss.drziTalirek = this.zbyva > 0;
    }
    return false;
  }
}

/**
 * Kolik s po prvním talířku se od zdi vrací talířek "poradi".
 * @param {boolean[]} nahore – kdo letěl KE ZDI nahoře (zpátky naopak)
 */
function zpozdeniNavratu(nahore, poradi) {
  let cas = 0;
  for (let i = 1; i <= poradi; i++) {
    const minulyDole = nahore[i - 1];
    const tentoDole = nahore[i];
    if (minulyDole) cas += TALIRKY.zpetPoSkoku;
    else cas += tentoDole ? TALIRKY.zpetVstat : TALIRKY.zpetSkrceny;
  }
  return cas;
}

/**
 * Talířek. Poloha se počítá přímo z času od hodu:
 *   let ke zdi → čekání na ostatní → prohození výšek → let zpátky.
 */
export class Talirek {
  /**
   * @param {number} x0 – odkud letí (a kam se vrátí)
   * @param {number} smer – 1 doprava, -1 doleva
   * @param {number} poradi – kolikátý je (0 = první)
   * @param {boolean[]} nahore – pro všechny talířky: letí ke zdi nahoře?
   * @param {number} mezi – s mezi hody
   */
  constructor(x0, smer, poradi, nahore, mezi) {
    this.x0 = x0;
    this.smer = smer;
    const zed = smer === 1 ? SIRKA_PLATNA - TALIRKY.polomer : TALIRKY.polomer;
    this.vzdalenost = Math.abs(zed - x0);
    this.vyskaTam = nahore[poradi] ? TALIRKY.vyskaNahore : TALIRKY.vyskaDole;
    this.vyskaZpet = nahore[poradi] ? TALIRKY.vyskaDole : TALIRKY.vyskaNahore;
    // U zdi leží na talířku, který už v téže výšce čeká (o kus výš).
    this.naHromadce = nahore.slice(0, poradi).filter((n) => n === nahore[poradi]).length * 10;
    // Kdy si prohodí výšky: až ke zdi doletí i poslední talířek.
    this.casProhozeni = (nahore.length - 1 - poradi) * mezi + TALIRKY.let;
    this.casNavratu = this.casProhozeni + TALIRKY.prohozeni + zpozdeniNavratu(nahore, poradi);
    this.t = 0;
    this.x = x0;
    this.y = UROVEN_PODLAHY - this.vyskaTam;
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    const r = TALIRKY.polomer;
    return { x: this.x - r, y: this.y - r * 0.6, sirka: 2 * r, vyska: r * 1.2 };
  }

  /** Letí právě? 1 = ke zdi, -1 = zpátky, 0 = čeká u zdi. */
  get pohyb() {
    if (this.t < TALIRKY.let) return 1;
    return this.t > this.casNavratu ? -1 : 0;
  }

  aktualizuj(dt) {
    this.t += dt;
    const tam = Math.min(this.t / TALIRKY.let, 1);
    const zpet = Math.min(Math.max((this.t - this.casNavratu) / TALIRKY.let, 0), 1);
    this.x = this.x0 + this.smer * this.vzdalenost * (tam - zpet);
    const prohozeno = Math.min(Math.max((this.t - this.casProhozeni) / TALIRKY.prohozeni, 0), 1);
    const hladce = prohozeno * prohozeno * (3 - 2 * prohozeno);
    const pred = this.vyskaTam + (tam === 1 ? this.naHromadce : 0);
    this.y = UROVEN_PODLAHY - (pred + (this.vyskaZpet - pred) * hladce);
    if (zpet === 1) this.zivy = false; // chytila ho
  }

  vykresli(ctx) {
    // Talířek se točí (kmitá) a v letu za sebou nechává tenkou šmouhu.
    const kmit = Math.sin(this.t * 40) * 0.25;
    if (this.pohyb !== 0) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      vykresliTalirek(ctx, this.x - this.pohyb * this.smer * 18, this.y, kmit);
      ctx.restore();
    }
    vykresliTalirek(ctx, this.x, this.y, kmit);
  }
}
