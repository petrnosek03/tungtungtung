// =============================================================
// kamen.js – útok "kámen": obr kopne do balvanu
// =============================================================
// Průběh: několikrát po sobě
//   'naprah' – otočí se k Sahurovi a zvedne nohu dozadu,
//   'kop'    – kopne; balvan se rozjede k Sahurovi,
//   'cekani' – chvilka do dalšího kopu.
// Dva druhy balvanů (náhodně):
//   'kutali' – kutálí se po zemi → PŘESKOČIT. Od zdi se jednou odrazí
//              a kutálí se zpátky (o kus pomaleji) → přeskočit znovu.
//              U obrových chodidel se pak roztříští.
//   'skace'  – skáče v obloucích různé délky; kde dopadne příště,
//              ukazuje stín → stát MIMO místo dopadu (pod obloukem
//              se dá i podběhnout).
// =============================================================

import { KAMEN, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';

export class Kamen {
  constructor() {
    this.faze = 'naprah';
    this.cas = 0;
    this.zbyva = 0;
    this.strana = 1;
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss, svet, hrac) {
    this.zbyva = KAMEN.pocet[boss.vztek];
    this.zacniNaprah(boss, hrac);
  }

  zacniNaprah(boss, hrac) {
    this.faze = 'naprah';
    this.cas = KAMEN.naprah;
    boss.otocSeK(hrac);
    this.strana = boss.smer; // kope nohou, která je blíž Sahurovi
  }

  aktualizuj(dt, boss, svet, hrac) {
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
        const druh = boss.nahoda() < 0.5 ? 'kutali' : 'skace';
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
    this.odrazeny = false; // kutálející: už se odrazil od zdi a jede zpátky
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

  /**
   * Ohrožuje Sahura ještě? Kutálející ano, dokud existuje (vrací se),
   * skákající jen dokud Sahura nepřejel.
   */
  ohrozuje(hrac) {
    if (this.druh === 'kutali') return this.zivy;
    const r = KAMEN.polomer;
    if (this.smer < 0) return this.x + r >= hrac.x;
    return this.x - r <= hrac.x + hrac.sirka;
  }

  aktualizuj(dt, svet) {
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
    if (this.druh === 'kutali') {
      // Náraz do zdi → jednou se odrazí zpátky.
      const uZdi = this.smer > 0 ? this.x + r >= SIRKA_PLATNA : this.x - r <= 0;
      if (uZdi && !this.odrazeny) {
        this.odrazeny = true;
        this.smer = -this.smer;
        this.vx = -this.vx * KAMEN.odrazOdZdi;
        this.x = this.smer > 0 ? r : SIRKA_PLATNA - r;
        svet.otres = 0.1;
      }
      // Vracející se balvan se roztříští o obrova chodidla.
      if (this.odrazeny && svet.boss.chodidla.some((ch) => prekryvaji(this.hitbox, ch))) {
        this.zivy = false;
      }
    }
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
    ctx.translate(this.x, this.y);
    ctx.rotate(this.uhel);
    ctx.fillStyle = BARVY.kamen;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    // Hrbolatý kámen: mnohoúhelník s trochu různými poloměry.
    ctx.beginPath();
    const body = [1, 0.9, 1, 0.85, 0.95, 1, 0.88, 0.97];
    body.forEach((k, i) => {
      const uhel = (i / body.length) * Math.PI * 2;
      ctx.lineTo(Math.cos(uhel) * r * k, Math.sin(uhel) * r * k);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Prasklina na kameni (je na ní vidět, že se točí).
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.2);
    ctx.lineTo(0, r * 0.1);
    ctx.lineTo(r * 0.3, -r * 0.3);
    ctx.stroke();
    ctx.restore();
  }
}
