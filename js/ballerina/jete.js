// =============================================================
// jete.js – útok "grand jeté": velký skok obloukem přes sál
// =============================================================
// Průběh:
//   'plie'  – podřep a roztažené ruce (varování); na podlaze se
//             ukáže stín, kam dopadne – tam, kde právě stojí Sahur
//             (je-li moc blízko, skočí aspoň kus za něj; stojí-li
//             u zdi, dopadne těsně před něj – jinak nemá kam uhnout),
//   'let'   – ladný skok obloukem v roznožce (arabeska),
//   'dopad' – dopadne na špičku a po parketu se rozběhnou dvě
//             vlny do obou stran (přeskočit); v zuřivosti hned za
//             nimi druhé dvě. Pak se narovná.
// V zuřivosti skočí 2× za sebou; každý další skok míří tam,
// kde Sahur stojí teď (kam uhnul).
// =============================================================

import { JETE, HRAC, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

export class Jete {
  constructor() {
    this.faze = 'plie';
    this.cas = 0;
    this.startX = 0;
    this.cilX = 0;
    this.znacka = null;
    this.zbyva = 0; // kolik skoků ještě po tomhle
    this.druhaVlna = false; // má ještě vyslat druhou vlnu?
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.zbyva = JETE.pocet[boss.vztek] - 1;
    this.naplanujSkok(boss, svet, hrac);
  }

  /** Plié před skokem: vybere cíl a ukáže stín dopadu. */
  naplanujSkok(boss, svet, hrac) {
    this.faze = 'plie';
    this.cas = JETE.plie;
    this.startX = boss.stredX;
    const sahur = hrac.x + hrac.sirka / 2;
    const smer = Math.sign(sahur - boss.stredX) || boss.smer;
    const zaSahurem = smer === 1 ? SIRKA_PLATNA - sahur : sahur; // px ke zdi
    const uKraje = zaSahurem < JETE.okraj;
    // Skočí na Sahura (u kraje těsně před něj) – ale aspoň minSkok daleko.
    let cil = uKraje ? sahur - smer * JETE.predSahura : sahur;
    if ((cil - boss.stredX) * smer < JETE.minSkok) {
      // Moc blízko: přeskočí ho; je-li za ním zeď, skočí na druhou stranu.
      const preskoci = !uKraje && zaSahurem + Math.abs(sahur - boss.stredX) - JETE.minSkok >= JETE.odZdi;
      cil = boss.stredX + (preskoci ? smer : -smer) * JETE.minSkok;
    }
    this.cilX = Math.min(Math.max(cil, JETE.odZdi), SIRKA_PLATNA - JETE.odZdi);
    boss.smer = Math.sign(this.cilX - boss.stredX) || boss.smer;
    boss.ruce = 'roztazene';
    this.znacka = new StinDopadu(this.cilX);
    svet.strelyBosse.push(this.znacka);
    zahraj('jete', this.cilX);
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'plie') {
      boss.drep = 1 - this.cas / JETE.plie;
      if (this.cas === 0) {
        this.faze = 'let';
        this.cas = JETE.doba;
        boss.drep = 0;
        boss.ruce = 'nahoru';
        boss.noha = { typ: 'arabeska', mira: 1 };
      }
      return false;
    }

    if (this.faze === 'let') {
      const t = 1 - this.cas / JETE.doba; // 0 → 1
      // Vodorovně plynule (zrychlí a zpomalí), svisle parabola 4·t·(1−t).
      const hladce = t * t * (3 - 2 * t);
      boss.postavNa(this.startX + (this.cilX - this.startX) * hladce);
      boss.y -= 4 * JETE.vyska * t * (1 - t);
      boss.naklon = boss.smer * 0.25 * Math.sin(Math.PI * t);
      this.znacka.postup = t;
      if (this.cas === 0) {
        boss.postavNa(this.cilX);
        boss.naklon = 0;
        boss.noha = null;
        boss.ruce = 'roztazene';
        this.znacka.zivy = false;
        svet.otres = 0.15;
        zahraj('dopadSpicky', this.cilX);
        this.vysliVlny(svet);
        this.druhaVlna = boss.zurivy;
        this.faze = 'dopad';
        this.cas = JETE.dopad;
      }
      return false;
    }

    // faze === 'dopad': krátké plié po dopadu a narovnání.
    boss.drep = this.cas / JETE.dopad;
    if (this.druhaVlna && this.cas <= JETE.dopad - JETE.druhaVlna) {
      this.druhaVlna = false;
      this.vysliVlny(svet);
    }
    if (this.cas > 0) return false;
    if (this.zbyva > 0) {
      this.zbyva -= 1;
      this.naplanujSkok(boss, svet, hrac);
      return false;
    }
    return true;
  }

  /** Jedna vlna doleva a jedna doprava z místa dopadu. */
  vysliVlny(svet) {
    svet.strelyBosse.push(new VlnaParketu(this.cilX, -1), new VlnaParketu(this.cilX, 1));
    zahraj('vlnaParketu', this.cilX);
  }
}

/** Stín na parketu, kam baletka dopadne – roste, jak se blíží. */
class StinDopadu {
  constructor(x) {
    this.x = x;
    this.postup = 0;
    this.zivy = true;
    this.skodi = false;
  }

  get hitbox() {
    return { x: this.x, y: UROVEN_PODLAHY, sirka: 0, vyska: 0 };
  }

  aktualizuj() {}

  vykresli(ctx) {
    ctx.save();
    ctx.fillStyle = BARVY.stin;
    ctx.beginPath();
    ctx.ellipse(this.x, UROVEN_PODLAHY, 30 + 40 * this.postup, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Vlna, která po dopadu běží po parketu ke zdi (přeskočit). */
export class VlnaParketu {
  /**
   * @param {number} x – odkud vyráží
   * @param {number} smer – -1 doleva, 1 doprava
   */
  constructor(x, smer) {
    // Začne kousek od špičky, ať netrefí Sahura "pod baletkou".
    this.x = x + smer * 30;
    this.smer = smer;
    this.zbyva = JETE.dobaVlny;
    this.zivy = true;
    this.skodi = true;
    this.t = 0;
  }

  get hitbox() {
    return { x: this.x - 14, y: UROVEN_PODLAHY - JETE.vyskaVlny, sirka: 28, vyska: JETE.vyskaVlny };
  }

  /** Vlna, která už je za Sahurem (běží od něj), nebrání pauze bosse. */
  ohrozuje(hrac) {
    const sahur = hrac.x + hrac.sirka / 2;
    return Math.sign(sahur - this.x) === this.smer || Math.abs(sahur - this.x) < HRAC.sirka;
  }

  aktualizuj(dt) {
    this.t += dt;
    this.x += this.smer * JETE.rychlostVlny * dt;
    this.zbyva = odectiCas(this.zbyva, dt);
    if (this.zbyva === 0 || this.x < -30 || this.x > SIRKA_PLATNA + 30) this.zivy = false;
  }

  vykresli(ctx) {
    // Zářivá vlnka – světlý oblouk se zlatou září, za ním dvě
    // slábnoucí kopie. V potemnělém sále je dobře vidět.
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = BARVY.svicka;
    ctx.shadowBlur = 14;
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 1 - i * 0.35;
      ctx.strokeStyle = i === 0 ? '#fff6d8' : BARVY.zlato;
      ctx.lineWidth = 7 - i * 2;
      const x = this.x - this.smer * i * 16;
      ctx.beginPath();
      ctx.moveTo(x - this.smer * 18, UROVEN_PODLAHY);
      ctx.quadraticCurveTo(x - this.smer * 6, UROVEN_PODLAHY - JETE.vyskaVlny * 1.6, x + this.smer * 14, UROVEN_PODLAHY);
      ctx.stroke();
    }
    ctx.restore();
  }
}
