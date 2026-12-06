// =============================================================
// stuha.js – útok "stuha": švihy gymnastickou stuhou přes podlahu
// =============================================================
// Průběh:
//   'napriah' – zvedne ruku se stuhou (varování),
//   'svihy'   – několikrát po sobě: na podlaze se ukáže třpytivý pás
//               (tam, kde Sahur právě stojí), po chvilce přes něj
//               stuha prudce švihne. Pás je široký a vysoký – vyjít
//               z něj včas nejde a přeskočit taky ne. Je potřeba
//               trefit KOTOUL (nezranitelnost) přesně do švihu.
// Každý pás je samostatný objekt (PasStuhy) v svet.strelyBosse.
// =============================================================

import { STUHA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Stuha {
  constructor() {
    this.faze = 'napriah';
    this.cas = 0;
    this.zbyva = 0;
    this.posledniPas = null;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = STUHA.napriah;
    this.zbyva = STUHA.pocet[boss.vztek];
    boss.otocSeK(hrac);
    boss.ruce = 'stuha';
    boss.uhelRuky = -Math.PI / 2; // ruka nahoru
    boss.noha = { typ: 'passe', mira: 0 };
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'napriah') {
      boss.noha.mira = 1 - this.cas / STUHA.napriah;
      if (this.cas === 0) this.faze = 'svihy';
      return false;
    }

    // faze === 'svihy'
    if (this.cas === 0 && this.zbyva > 0) {
      const x = hrac.x + hrac.sirka / 2;
      this.posledniPas = new PasStuhy(x, boss);
      svet.strelyBosse.push(this.posledniPas);
      this.zbyva -= 1;
      this.cas = STUHA.varovani + STUHA.svih + STUHA.mezi[boss.vztek];
    }
    // Ruka míří k pásu: při varování napřažená, při švihu švihne dolů.
    if (this.posledniPas !== null && this.posledniPas.zivy) {
      const dlan = boss.dlanSeStuhou;
      const k = this.posledniPas.x - dlan.x;
      const nahoru = this.posledniPas.faze === 'varovani' ? -0.9 : 0.5;
      boss.uhelRuky = Math.atan2(nahoru, Math.sign(k) || 1);
      boss.smer = Math.sign(k) || boss.smer;
    }
    // Hotovo, až dozní poslední pás.
    return this.zbyva === 0 && !svet.strelyBosse.some((strela) => strela instanceof PasStuhy);
  }
}

/**
 * Pás podlahy, přes který stuha švihne:
 *   'varovani' – třpytivá přerušovaná čára a jiskry (neškodí),
 *   'svih'     – stuha prolétne pásem ve vlnách (zraňuje),
 *   'dozvuk'   – stuha zmizí (neškodí).
 */
export class PasStuhy {
  /**
   * @param {number} x – střed pásu
   * @param {import('./ballerina.js').Ballerina} boss – odkud stuha vychází
   */
  constructor(x, boss) {
    this.x = x;
    this.boss = boss;
    this.faze = 'varovani';
    this.cas = STUHA.varovani;
    this.zivy = true;
    this.skodi = false;
    this.jeZnacka = true; // při zakopnutí baletky zmizí (viz ballerina.js)
    this.t = 0;           // čas od vzniku – pro animaci
  }

  get hitbox() {
    return {
      x: this.x - STUHA.sirkaPasu / 2,
      y: UROVEN_PODLAHY - STUHA.vyskaPasu,
      sirka: STUHA.sirkaPasu,
      vyska: STUHA.vyskaPasu,
    };
  }

  /** Ohrožuje po celou dobu (pauza bosse počká, až dozní). */
  ohrozuje() {
    return this.faze !== 'dozvuk';
  }

  aktualizuj(dt) {
    this.t += dt;
    this.cas = odectiCas(this.cas, dt);
    if (this.cas > 0) return;
    if (this.faze === 'varovani') {
      this.faze = 'svih';
      this.cas = STUHA.svih;
      this.skodi = true;
    } else if (this.faze === 'svih') {
      this.faze = 'dozvuk';
      this.cas = STUHA.dozvuk;
      this.skodi = false;
    } else {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const pul = STUHA.sirkaPasu / 2;
    const levy = Math.max(this.x - pul, 0);
    const pravy = Math.min(this.x + pul, SIRKA_PLATNA);
    ctx.save();
    ctx.lineCap = 'round';
    if (this.faze === 'varovani') {
      const postup = 1 - this.cas / STUHA.varovani; // 0 → 1
      // Světlý pruh na podlaze – sílí, jak se blíží švih.
      ctx.fillStyle = `rgba(231, 115, 154, ${0.12 + 0.22 * postup})`;
      ctx.fillRect(levy, UROVEN_PODLAHY - STUHA.vyskaPasu, pravy - levy, STUHA.vyskaPasu);
      // Přerušovaná vlnka podél pásu ve výšce, kudy stuha poletí.
      ctx.strokeStyle = BARVY.stuha;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -this.t * 80;
      vlnka(ctx, levy, pravy, UROVEN_PODLAHY - STUHA.vyskaPasu / 2, 26, this.t * 4);
      ctx.setLineDash([]);
      // Okraje pásu.
      ctx.strokeStyle = `rgba(217, 122, 150, ${0.5 + 0.5 * postup})`;
      ctx.lineWidth = 2;
      for (const x of [levy, pravy]) {
        ctx.beginPath();
        ctx.moveTo(x, UROVEN_PODLAHY);
        ctx.lineTo(x, UROVEN_PODLAHY - STUHA.vyskaPasu);
        ctx.stroke();
      }
      // Jiskry ve středu – čím blíž švih, tím víc a jasněji.
      ctx.fillStyle = BARVY.zablesk;
      for (let i = 0; i < 6; i++) {
        const u = this.t * 5 + i;
        const x = this.x + Math.sin(u * 1.7) * pul * 0.8;
        const y = UROVEN_PODLAHY - STUHA.vyskaPasu / 2 + Math.cos(u * 2.3) * 60;
        ctx.globalAlpha = postup;
        jiskra(ctx, x, y, 4 + 4 * postup);
      }
      // Těsně před švihem pás bílým bliknutím řekne "TEĎ kotoul".
      if (this.cas < STUHA.bliknuti) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 6;
        ctx.strokeRect(levy + 3, UROVEN_PODLAHY - STUHA.vyskaPasu + 3, pravy - levy - 6, STUHA.vyskaPasu - 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(levy, UROVEN_PODLAHY - STUHA.vyskaPasu, pravy - levy, STUHA.vyskaPasu);
      }
      ctx.restore();
      return;
    }
    // Švih: tlustá stuha ve vlnách přes celý pás + tenká ke dlani.
    // Stuha zraní jen v krátkém okamžiku švihu, ale vidět je ještě
    // chvíli po něm (dozvuk) – švih tak vypadá plynule.
    const mizeni = this.faze === 'dozvuk' ? Math.min(1, this.cas / (STUHA.dozvuk * 0.5)) : 1;
    ctx.globalAlpha = mizeni;
    const dlan = this.boss.dlanSeStuhou;
    const vyskaStredu = UROVEN_PODLAHY - STUHA.vyskaPasu / 2;
    const zacatek = Math.abs(dlan.x - levy) < Math.abs(dlan.x - pravy) ? levy : pravy;
    ctx.strokeStyle = BARVY.stuha;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(dlan.x, dlan.y);
    ctx.quadraticCurveTo((dlan.x + zacatek) / 2, dlan.y - 60, zacatek, vyskaStredu);
    ctx.stroke();
    for (const [sirka, barva, faze] of [[22, BARVY.stuha, 0], [8, BARVY.stuhaSvetla, 0.6]]) {
      ctx.strokeStyle = barva;
      ctx.lineWidth = sirka;
      vlnka(ctx, levy, pravy, vyskaStredu, STUHA.vyskaPasu / 2 - 16, this.t * 30 + faze);
    }
    ctx.restore();
  }
}

/** Vlnitá čára od x1 do x2 kolem výšky y (amplituda a, posun fáze). */
function vlnka(ctx, x1, x2, y, a, faze) {
  ctx.beginPath();
  for (let x = x1; x <= x2; x += 8) {
    ctx.lineTo(x, y + Math.sin(x / 38 + faze) * a);
  }
  ctx.stroke();
}

/** Čtyřcípá jiskra. */
function jiskra(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2);
  ctx.lineTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r * 2, y);
  ctx.lineTo(x + r * 0.5, y + r * 0.5);
  ctx.lineTo(x, y + r * 2);
  ctx.lineTo(x - r * 0.5, y + r * 0.5);
  ctx.lineTo(x - r * 2, y);
  ctx.lineTo(x - r * 0.5, y - r * 0.5);
  ctx.closePath();
  ctx.fill();
}
