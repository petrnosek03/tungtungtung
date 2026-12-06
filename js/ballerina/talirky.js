// =============================================================
// talirky.js – útok "talířky": v piruetě hází talířky jako bumerang
// =============================================================
// Průběh:
//   'odstup'  – je-li Sahur blízko, odklouže od něj,
//   'napriah' – roztáhne ruce, v ruce se zaleskne talířek (varování),
//   'hazeni'  – točí se v piruetě a jeden po druhém hází talířky
//               ke vzdálenější zdi. Letí NÍZKO u země – každý přeskočit.
//               U zdi se naskládají na sebe a počkají na poslední.
//               Pak se zvednou (varování) a vrátí se těsně za sebou
//               VE VÝŠCE HLAVY (skrčit se). Jen POSLEDNÍ zůstane u země
//               a letí nízko – vstát a přeskočit ho.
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
    this.pocet = 0;
    this.mezi = 0; // s mezi hody (pevné, i kdyby se vztek během útoku změnil)
    this.smerHodu = 1;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = TALIRKY.napriah;
    this.pocet = TALIRKY.pocet[boss.vztek];
    this.mezi = TALIRKY.mezi[boss.vztek];
    this.zbyva = this.pocet;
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
        this.pocet - this.zbyva, this.pocet, this.mezi,
      ));
      this.zbyva -= 1;
      this.cas = this.mezi;
      boss.drziTalirek = this.zbyva > 0;
    }
    return false;
  }
}

/**
 * Talířek. Poloha se počítá přímo z času od hodu:
 *   let ke zdi → čekání na ostatní → zvednutí → let zpátky.
 */
export class Talirek {
  /**
   * @param {number} x0 – odkud letí (a kam se vrátí)
   * @param {number} smer – 1 doprava, -1 doleva
   * @param {number} poradi – kolikátý je (0 = první)
   * @param {number} pocet – kolik jich baletka hodí celkem
   * @param {number} mezi – s mezi hody
   */
  constructor(x0, smer, poradi, pocet, mezi) {
    this.x0 = x0;
    this.smer = smer;
    this.poradi = poradi;
    const zed = smer === 1 ? SIRKA_PLATNA - TALIRKY.polomer : TALIRKY.polomer;
    this.vzdalenost = Math.abs(zed - x0);
    // Kdy se začne zvedat: až ke zdi doletí i poslední talířek.
    this.casZvednuti = (pocet - 1 - poradi) * mezi + TALIRKY.let;
    // Poslední se nezvedá – vrátí se nízko, s větší mezerou.
    this.posledni = poradi === pocet - 1;
    const zaPrvnim = this.posledni
      ? (poradi - 1) * TALIRKY.meziZpet + TALIRKY.predPoslednim
      : poradi * TALIRKY.meziZpet;
    this.casNavratu = this.casZvednuti + TALIRKY.zvednuti + zaPrvnim;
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
    // U zdi leží na sobě (každý o kus výš, poslední dole), pak se
    // všechny kromě posledního zvednou do výšky hlavy.
    const nahore = Math.min(Math.max((this.t - this.casZvednuti) / TALIRKY.zvednuti, 0), 1);
    const hladce = nahore * nahore * (3 - 2 * nahore);
    const nizko = TALIRKY.vyskaTam + (tam === 1 && !this.posledni ? (this.poradi + 1) * 10 : 0);
    const cilovaVyska = this.posledni ? TALIRKY.vyskaTam : TALIRKY.vyskaZpet;
    this.y = UROVEN_PODLAHY - (nizko + (cilovaVyska - nizko) * hladce);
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
