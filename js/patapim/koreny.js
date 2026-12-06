// =============================================================
// koreny.js – útok "kořeny": ze země pod Sahurem vyrážejí kořeny
// =============================================================
// Průběh:
//   'dupnuti' – zvedne nohu a dupne (otřes),
//   'koreny'  – postupně pod Sahurem praskne zem; po chvilce z praskliny
//               vyrazí vysoký kořen. Přeskočit nejde (je vyšší než
//               skok) – je potřeba uhnout, nebo kotoul skrz.
//               Stálý rytmus (KORENY.rozestup): kořen míří vždy tam,
//               kde Sahur zrovna stojí → stačí se hýbat.
//               Od vzteku 2 vyrážejí dva naráz: pod Sahurem a vždy
//               stejně daleko před ním (kam se kouká) – tam, kam by
//               doběhl. Je tedy potřeba se zastavit nebo otočit.
// =============================================================

import { KORENY, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Koreny {
  constructor() {
    this.faze = 'dupnuti';
    this.cas = 0;
    this.zbyva = 0;
    this.strana = 1; // kterou nohou dupne
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss, svet, hrac) {
    this.cas = KORENY.dupnuti;
    this.zbyva = KORENY.pocet[boss.vztek];
    boss.otocSeK(hrac);
    this.strana = boss.smer;
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'dupnuti') {
      // Noha nahoru a prudce dolů (sinus: 0 → 1 → 0).
      const postup = 1 - this.cas / KORENY.dupnuti;
      boss.zvednutiNohy = { strana: this.strana, vyska: Math.sin(postup * Math.PI) * 70, posun: 0 };
      if (this.cas === 0) {
        boss.zvednutiNohy = null;
        svet.otres = 0.2;
        this.faze = 'koreny';
      }
      return false;
    }

    // faze === 'koreny'
    if (this.cas === 0 && this.zbyva > 0) {
      const stred = hrac.x + hrac.sirka / 2;
      svet.strelyBosse.push(new Koren(stred));
      if (boss.vztek >= KORENY.druhyOdVzteku) {
        // Druhý kořen vždy stejně daleko před Sahurem (kam se kouká).
        // U zdi by se tam nevešel – pak vyrazí na druhou stranu.
        let druhy = stred + hrac.smer * KORENY.vzdalenostDruheho;
        if (druhy < KORENY.sirka / 2 || druhy > SIRKA_PLATNA - KORENY.sirka / 2) {
          druhy = stred - hrac.smer * KORENY.vzdalenostDruheho;
        }
        svet.strelyBosse.push(new Koren(druhy));
      }
      this.zbyva -= 1;
      this.cas = KORENY.rozestup;
    }
    // Hotovo, až zajede poslední kořen.
    return this.zbyva === 0 && !svet.strelyBosse.some((strela) => strela instanceof Koren);
  }
}

/**
 * Jeden kořen: prasklina (varování) → vyrazí → trčí → zajede.
 * Zraňuje, jen když je venku ze země.
 */
export class Koren {
  /** @param {number} x – střed */
  constructor(x) {
    const pul = KORENY.sirka / 2;
    this.x = Math.min(Math.max(x, pul), SIRKA_PLATNA - pul);
    this.faze = 'prasklina';
    this.cas = KORENY.varovani;
    this.vyska = 0; // jak vysoko je právě venku
    this.zivy = true;
    this.skodi = false;
  }

  get hitbox() {
    return { x: this.x - KORENY.sirka / 2, y: UROVEN_PODLAHY - this.vyska, sirka: KORENY.sirka, vyska: this.vyska };
  }

  /** Kořen ohrožuje i ve fázi praskliny (pauza bosse na něj počká). */
  ohrozuje() {
    return true;
  }

  aktualizuj(dt) {
    this.cas = odectiCas(this.cas, dt);
    if (this.faze === 'prasklina') {
      if (this.cas === 0) {
        this.faze = 'vysunuti';
        this.cas = KORENY.vysunuti;
      }
    } else if (this.faze === 'vysunuti') {
      this.vyska = KORENY.vyska * (1 - this.cas / KORENY.vysunuti);
      if (this.cas === 0) {
        this.faze = 'nahore';
        this.cas = KORENY.nahore;
      }
    } else if (this.faze === 'nahore') {
      if (this.cas === 0) {
        this.faze = 'zasunuti';
        this.cas = KORENY.zasunuti;
      }
    } else {
      this.vyska = KORENY.vyska * (this.cas / KORENY.zasunuti);
      if (this.cas === 0) {
        this.zivy = false;
      }
    }
    // Zraňuje, jen když trčí aspoň kousek ze země – a ne, když už
    // zajíždí zpátky (Sahur se může hned vrátit, kudy přišel).
    this.skodi = this.vyska > 10 && this.faze !== 'zasunuti';
  }

  vykresli(ctx) {
    const pul = KORENY.sirka / 2;
    ctx.save();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    // Prasklina v zemi: klikatá čára, která se s časem prodlužuje.
    if (this.faze === 'prasklina') {
      const postup = 1 - this.cas / KORENY.varovani;
      ctx.strokeStyle = BARVY.znacka;
      ctx.lineWidth = 4;
      ctx.beginPath();
      const delka = pul * 1.6 * (0.4 + postup * 0.6);
      ctx.moveTo(this.x - delka, UROVEN_PODLAHY + 2);
      ctx.lineTo(this.x - delka / 3, UROVEN_PODLAHY + 8);
      ctx.lineTo(this.x, UROVEN_PODLAHY + 1);
      ctx.lineTo(this.x + delka / 3, UROVEN_PODLAHY + 9);
      ctx.lineTo(this.x + delka, UROVEN_PODLAHY + 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // Kořen: hrbolatý sloup do špičky.
    const vrch = UROVEN_PODLAHY - this.vyska;
    ctx.fillStyle = BARVY.koren;
    ctx.beginPath();
    ctx.moveTo(this.x - pul, UROVEN_PODLAHY);
    ctx.lineTo(this.x - pul * 0.7, vrch + this.vyska * 0.5);
    ctx.lineTo(this.x - pul * 0.9, vrch + this.vyska * 0.3);
    ctx.lineTo(this.x, vrch);
    ctx.lineTo(this.x + pul * 0.8, vrch + this.vyska * 0.35);
    ctx.lineTo(this.x + pul * 0.6, vrch + this.vyska * 0.6);
    ctx.lineTo(this.x + pul, UROVEN_PODLAHY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
