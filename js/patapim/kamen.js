// =============================================================
// kamen.js – útok "kámen": obr kopne do balvanu
// =============================================================
// Průběh: není-li u zdi, nejdřív k ní doběhne ('posun' – nezraňuje).
// Pak několikrát po sobě
//   'naprah' – otočí se k Sahurovi a zvedne nohu dozadu,
//   'kop'    – kopne; balvan se rozjede k Sahurovi,
//   'cekani' – chvilka do dalšího kopu.
// Dva druhy balvanů (náhodně, ale v každé sérii aspoň jeden od každého):
//   'kutali' – kutálí se po zemi → PŘESKOČIT,
//   'skace'  – skáče v obloucích různé délky; kde dopadne příště,
//              ukazuje stín → stát MIMO místo dopadu (pod obloukem
//              se dá i podběhnout).
// Proběhne-li Sahur obrovi za záda, obr přestane kopat.
// =============================================================

import { KAMEN, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Kamen {
  constructor() {
    this.faze = 'naprah';
    this.cas = 0;
    this.zbyva = 0;
    this.strana = 1;
    this.cilX = 0; // kam ke zdi doběhne
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss, svet, hrac) {
    this.zbyva = KAMEN.pocet[boss.vztek];
    // Druhy předem: náhodně, ale vždy aspoň jeden kutálející
    // a aspoň jeden skákající – ať série není jednotvárná.
    this.druhy = [];
    for (let i = 0; i < this.zbyva; i++) {
      this.druhy.push(boss.nahoda() < 0.5 ? 'kutali' : 'skace');
    }
    const a = Math.floor(boss.nahoda() * this.zbyva);
    const b = (a + 1 + Math.floor(boss.nahoda() * (this.zbyva - 1))) % this.zbyva;
    this.druhy[a] = 'kutali';
    this.druhy[b] = 'skace';
    this.cilX = boss.mistoUKraje(hrac, KAMEN.odstup);
    if (this.cilX === boss.stredX) this.zacniNaprah(boss, hrac);
    else this.faze = 'posun';
  }

  zacniNaprah(boss, hrac) {
    this.faze = 'naprah';
    this.cas = KAMEN.naprah;
    boss.otocSeK(hrac);
    this.strana = boss.smer; // kope nohou, která je blíž Sahurovi
  }

  aktualizuj(dt, boss, svet, hrac) {
    if (this.faze === 'posun') {
      const zbyva = this.cilX - boss.stredX;
      const krok = Math.min(Math.abs(zbyva), KAMEN.rychlostPosunu * dt);
      boss.postavNa(boss.stredX + Math.sign(zbyva) * krok);
      boss.kolebani = Math.sin(boss.cas * 25);
      if (krok === Math.abs(zbyva)) {
        boss.kolebani = 0;
        this.zacniNaprah(boss, hrac);
      }
      return false;
    }
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'naprah') {
      const postup = 1 - this.cas / KAMEN.naprah;
      // Noha nahoru a dozadu (pryč od Sahura).
      boss.zvednutiNohy = { strana: this.strana, vyska: postup * 50, posun: -this.strana * postup * 40 };
      if (this.cas === 0) {
        // Kop: balvan se objeví před špičkou chodidla.
        const chodidlo = boss.chodidla[this.strana === -1 ? 0 : 1];
        const x = this.strana === 1
          ? chodidlo.x + chodidlo.sirka + KAMEN.polomer
          : chodidlo.x - KAMEN.polomer;
        const druh = this.druhy[this.druhy.length - this.zbyva];
        svet.strelyBosse.push(new Balvan(x, this.strana, KAMEN.rychlost[boss.vztek], druh, boss.nahoda));
        this.zbyva -= 1;
        this.faze = 'kop';
        this.cas = 0.15;
      }
      return false;
    }

    if (this.faze === 'kop') {
      // Noha švihne dopředu a zase dolů.
      boss.zvednutiNohy = { strana: this.strana, vyska: 30 * (this.cas / 0.15), posun: this.strana * 30 * (this.cas / 0.15) };
      if (this.cas === 0) {
        boss.zvednutiNohy = null;
        this.faze = 'cekani';
        const [od, doCasu] = KAMEN.mezi;
        this.cas = od + boss.nahoda() * (doCasu - od);
      }
      return false;
    }

    // faze === 'cekani'
    if (this.cas === 0 && this.zbyva > 0) {
      this.zacniNaprah(boss, hrac);
      return false;
    }
    // Hotovo, až žádný balvan už Sahura neohrožuje.
    return this.zbyva === 0
      && !svet.strelyBosse.some((strela) => strela instanceof Balvan && strela.ohrozuje(hrac));
  }

  /** Kterým směrem útočí (viz Boss.jeZaZady). */
  get smerUtoku() {
    return this.faze === 'posun' ? 0 : this.strana;
  }

  /** Sahur je za zády → útok končí. */
  prerus(boss) {
    boss.zvednutiNohy = null;
  }
}

/** Balvan: kutálí se po zemi, nebo skáče v obloucích. */
export class Balvan {
  /**
   * @param {number} x – střed
   * @param {number} smer – -1 doleva, 1 doprava
   * @param {number} rychlost – px/s
   * @param {'kutali'|'skace'} druh
   * @param {function():number} nahoda – na délku oblouků
   */
  constructor(x, smer, rychlost, druh, nahoda = Math.random) {
    this.x = x;
    this.y = UROVEN_PODLAHY - KAMEN.polomer;
    this.smer = smer;
    this.vx = smer * rychlost;
    this.druh = druh;
    this.uhel = 0;
    this.zivy = true;
    this.skodi = true;
    this.rychlost = rychlost;
    this.nahoda = nahoda;
    this.vy = 0;
    this.dopadX = x; // kam příště dopadne (skákající)
    if (druh === 'skace') {
      this.dalsiOblouk();
    }
  }

  /**
   * Skákající: naplánuje další oblouk – náhodné délky (delkaSkoku
   * od–do), vždy stejně vysoký (vyskaSkoku).
   *   doba oblouku T = délka / rychlost,
   *   gravitace g = 8·výška / T²,  výskok vy = -4·výška / T
   *   (vzorce šikmého vrhu, kde vrchol je v polovině oblouku).
   */
  dalsiOblouk() {
    const [od, doDelky] = KAMEN.delkaSkoku;
    const delka = od + this.nahoda() * (doDelky - od);
    const T = delka / this.rychlost;
    this.gravitace = (8 * KAMEN.vyskaSkoku) / (T * T);
    this.vy = (-4 * KAMEN.vyskaSkoku) / T;
    this.dopadX = this.x + this.smer * delka;
  }

  /** Hitbox je o kus menší než kresba – kulatý kámen v hranatém hitboxu. */
  get hitbox() {
    const r = KAMEN.polomer * 0.8;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  /** Ohrožuje, dokud Sahura nepřejel (pak už se nevrací). */
  ohrozuje(hrac) {
    const r = KAMEN.polomer;
    if (this.smer < 0) return this.x + r >= hrac.x;
    return this.x - r <= hrac.x + hrac.sirka;
  }

  aktualizuj(dt) {
    this.x += this.vx * dt;
    this.uhel += (this.vx * dt) / KAMEN.polomer; // kutálení
    if (this.druh === 'skace') {
      this.vy += this.gravitace * dt;
      this.y += this.vy * dt;
      const naZemi = UROVEN_PODLAHY - KAMEN.polomer;
      if (this.y >= naZemi) {
        // Dopad → další oblouk (jinak dlouhý, stejně vysoký).
        this.y = naZemi;
        this.dalsiOblouk();
      }
    }
    const r = KAMEN.polomer;
    if (this.x < -r * 2 || this.x > SIRKA_PLATNA + r * 2) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const r = KAMEN.polomer;
    ctx.save();
    // Skákající: stín na místě příštího dopadu.
    if (this.druh === 'skace') {
      ctx.fillStyle = BARVY.znacka;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(this.dopadX, UROVEN_PODLAHY, r * 1.2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Prach za kutálejícím se kamenem.
    if (this.y >= UROVEN_PODLAHY - r - 4) {
      ctx.fillStyle = BARVY.prach;
      for (let i = 1; i <= 3; i++) {
        ctx.globalAlpha = 0.6 - i * 0.15;
        ctx.beginPath();
        ctx.arc(this.x - this.smer * (r * 0.6 + i * 19), UROVEN_PODLAHY - 8 - i * 4 - (Math.abs(this.x) % 9), 8 + i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.translate(this.x, this.y);
    ctx.rotate(this.uhel);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Hrbolatý kámen: mnohoúhelník s trochu různými poloměry.
    const body = [1, 0.9, 1, 0.85, 0.95, 1, 0.88, 0.97];
    const obrys = () => {
      ctx.beginPath();
      body.forEach((k, i) => {
        const uhel = (i / body.length) * Math.PI * 2;
        ctx.lineTo(Math.cos(uhel) * r * k, Math.sin(uhel) * r * k);
      });
      ctx.closePath();
    };
    obrys();
    ctx.fillStyle = BARVY.kamen;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Stín zůstává dole, i když se kámen točí (proto otočení zpátky).
    ctx.save();
    ctx.rotate(-this.uhel);
    ctx.fillStyle = BARVY.kamenTmavy;
    ctx.beginPath();
    ctx.rect(-r, -r, 2 * r, 2 * r);
    ctx.arc(-r * 0.2, -r * 0.3, r * 1.02, 0, Math.PI * 2, true);
    ctx.fill();
    ctx.restore();
    // Čepice z mechu – je na ní vidět, že se kámen točí.
    ctx.beginPath();
    ctx.moveTo(-r * 1.1, -r * 0.35);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(r * (-0.8 + i * 0.5), r * (i % 2 ? -0.05 : 0.1), r * (-0.55 + i * 0.5), -r * 0.4);
    ctx.lineTo(r, -r * 1.2);
    ctx.lineTo(-r, -r * 1.2);
    ctx.closePath();
    ctx.fillStyle = BARVY.mech;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 3.5;
    obrys();
    ctx.stroke();
    // Prasklina.
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.75);
    ctx.lineTo(-r * 0.1, r * 0.45);
    ctx.lineTo(-r * 0.2, r * 0.25);
    ctx.moveTo(-r * 0.1, r * 0.45);
    ctx.lineTo(r * 0.2, r * 0.4);
    ctx.stroke();
    ctx.restore();
  }
}
