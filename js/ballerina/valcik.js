// =============================================================
// valcik.js – útok "valčík": parket se rozsvěcuje v rytmu raz-dva-tři
// =============================================================
// Průběh:
//   'uvod'  – ukloní se (varování),
//   'tanec' – parket je rozdělený na prkna (8 přes sál). V každé
//             "době" se rozsvítí dvě ze tří prken; na konci doby
//             rozsvícená prkna vzplanou. Tmavé (bezpečné) prkno je
//             každou dobu hned VEDLE toho, na kterém Sahur stojí –
//             střídavě tam, tam, zpět, zpět (jako taneční krok).
//   Baletka mezitím tančí piruety vzadu – dotek s ní nezraňuje.
// =============================================================

import { VALCIK, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';

export class Valcik {
  constructor() {
    this.faze = 'uvod';
    this.cas = 0;
    this.parket = null;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = VALCIK.uvod;
    boss.otocSeK(hrac);
    boss.ruce = 'poklona';
    // Posouvá se nejdřív směrem od bližší zdi (ať má Sahur kam jít).
    const prkno = Math.floor((hrac.x + hrac.sirka / 2) / VALCIK.sirkaPrkna);
    const smer = prkno < SIRKA_PLATNA / VALCIK.sirkaPrkna / 2 ? 1 : -1;
    this.parket = new ParketValciku(hrac, smer, VALCIK.pocetDob[boss.vztek], VALCIK.doba[boss.vztek]);
    svet.strelyBosse.push(this.parket);
  }

  aktualizuj(dt, boss) {
    this.cas = odectiCas(this.cas, dt);
    if (this.faze === 'uvod') {
      boss.naklon = boss.smer * 0.3 * Math.sin(Math.PI * (1 - this.cas / VALCIK.uvod));
      if (this.cas === 0) {
        this.faze = 'tanec';
        boss.naklon = 0;
        boss.ruce = 'nahoru';
        boss.noha = { typ: 'passe', mira: 1 };
        this.parket.zacni();
      }
      return false;
    }
    // Tanec: piruety do rytmu (rychlá otočka na začátku každé doby).
    boss.toceni = this.parket.postupDoby * Math.PI * 2;
    if (!this.parket.zivy) {
      boss.toceni = 0;
      return true;
    }
    return false;
  }
}

/**
 * Celý parket najednou (jeden objekt): ví, která doba právě běží,
 * která prkna svítí a která právě hoří.
 */
export class ParketValciku {
  /**
   * @param {import('../hrac.js').Hrac} hrac – bezpečné prkno se řídí podle něj
   * @param {number} smer – kam se bezpečné prkno posouvá (±1)
   * @param {number} pocetDob
   * @param {number} delkaDoby – s, jedna doba (ve zuřivosti kratší)
   */
  constructor(hrac, smer, pocetDob, delkaDoby) {
    this.hrac = hrac;
    this.delkaDoby = delkaDoby;
    this.pocetPrken = Math.ceil(SIRKA_PLATNA / VALCIK.sirkaPrkna);
    this.bezpecne = 0;   // index bezpečného prkna (a každé třetí od něj)
    this.smer = smer;
    this.pocetDob = pocetDob;
    this.doba = -1;      // -1 = ještě nezačal (jen úvod)
    this.cas = 0;
    this.zivy = true;
    this.skodi = false;
  }

  /** Začátek první doby. */
  zacni() {
    this.novaDoba(0);
  }

  /**
   * Začne další doba: bezpečné je prkno hned vedle Sahura (v první
   * době to, na kterém stojí). Kroky: tam, tam, zpět, zpět; u zdi,
   * kde už další prkno není, krok na druhou stranu.
   */
  novaDoba(doba) {
    this.doba = doba;
    this.cas = this.delkaDoby;
    const prkno = Math.floor((this.hrac.x + this.hrac.sirka / 2) / VALCIK.sirkaPrkna);
    let krok = doba === 0 ? 0 : this.smer * [1, 1, -1, -1][(doba - 1) % 4];
    if (prkno + krok < 0 || prkno + krok >= this.pocetPrken) krok = -krok;
    this.bezpecne = prkno + krok;
  }

  /** 0 → 1 během právě běžící doby. */
  get postupDoby() {
    return this.doba < 0 ? 0 : 1 - this.cas / this.delkaDoby;
  }

  /** Hoří právě rozsvícená prkna? (konec doby) */
  get hori() {
    return this.doba >= 0 && this.cas <= VALCIK.vzplanuti;
  }

  /** Je prkno i v této době bezpečné? (každé třetí od bezpečného) */
  jeBezpecne(i) {
    return Math.abs(i - this.bezpecne) % 3 === 0;
  }

  get hitbox() {
    return { x: 0, y: 0, sirka: 0, vyska: 0 };
  }

  ohrozuje() {
    return this.doba >= 0;
  }

  /** Zasáhne Sahura nad hořícím prknem – i ve skoku (plameny jsou vyšší než skok). */
  zasahuje(hrac) {
    if (!this.hori) return false;
    for (let i = 0; i < this.pocetPrken; i++) {
      if (this.jeBezpecne(i)) continue;
      const plamen = { x: i * VALCIK.sirkaPrkna + 6, y: UROVEN_PODLAHY - VALCIK.vyskaPlamene, sirka: VALCIK.sirkaPrkna - 12, vyska: VALCIK.vyskaPlamene };
      if (prekryvaji(plamen, hrac)) return true;
    }
    return false;
  }

  aktualizuj(dt) {
    if (this.doba < 0) return;
    this.cas = odectiCas(this.cas, dt);
    this.skodi = this.hori;
    if (this.cas === 0) {
      this.novaDoba(this.doba + 1);
      if (this.doba >= this.pocetDob) {
        this.zivy = false;
        this.skodi = false;
      }
    }
  }

  vykresli(ctx) {
    ctx.save();
    const sirka = VALCIK.sirkaPrkna;
    // Před začátkem jen jemně naznačená prkna (úvod).
    if (this.doba < 0) {
      ctx.strokeStyle = BARVY.zlato;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      for (let i = 1; i < this.pocetPrken; i++) {
        ctx.beginPath();
        ctx.moveTo(i * sirka, UROVEN_PODLAHY);
        ctx.lineTo(i * sirka, UROVEN_PODLAHY + 40);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const postup = this.postupDoby;
    for (let i = 0; i < this.pocetPrken; i++) {
      const x = i * sirka;
      if (this.jeBezpecne(i)) {
        // Bezpečné prkno: tmavé se zlatou notou (tady stát).
        ctx.fillStyle = 'rgba(43, 26, 14, 0.35)';
        ctx.fillRect(x + 4, UROVEN_PODLAHY, sirka - 8, 22);
        ctx.font = 'bold 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = BARVY.zlato;
        ctx.fillText('♪', x + sirka / 2, UROVEN_PODLAHY + 52);
        continue;
      }
      if (this.hori) {
        // Plameny: pět jazyků ohně (červený, oranžový, žlutý střed),
        // rychle vyšlehnou, kmitají a špičky se kroutí do stran.
        const t = 1 - this.cas / VALCIK.vzplanuti;
        const vyrust = Math.min(1, t / 0.25);
        ctx.save();
        ctx.shadowColor = 'rgba(255, 140, 40, 0.9)';
        ctx.shadowBlur = 18;
        for (let j = 0; j < 5; j++) {
          const cx = x + sirka * (0.12 + j * 0.19);
          const kmit = Math.sin(this.cas * 40 + j * 1.7 + i);
          const vyska = VALCIK.vyskaPlamene * vyrust * (j % 2 === 0 ? 0.92 : 0.72) * (0.9 + 0.1 * kmit);
          const sirkaJazyka = j % 2 === 0 ? 24 : 18;
          for (const [mira, barva] of PLAMEN_VRSTVY) {
            jazykOhne(ctx, cx, UROVEN_PODLAHY, sirkaJazyka * mira, vyska * mira, kmit * 8, barva);
          }
        }
        ctx.restore();
      } else {
        // Rozsvícené prkno: zlatá záře nad ním, sílí ke konci doby.
        const gradient = ctx.createLinearGradient(0, UROVEN_PODLAHY - VALCIK.vyskaPlamene, 0, UROVEN_PODLAHY);
        gradient.addColorStop(0, 'rgba(255, 214, 120, 0)');
        gradient.addColorStop(1, `rgba(255, 190, 80, ${0.4 + 0.45 * postup})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 6, UROVEN_PODLAHY - VALCIK.vyskaPlamene, sirka - 12, VALCIK.vyskaPlamene);
        ctx.fillStyle = BARVY.valcikSvit;
        ctx.fillRect(x + 4, UROVEN_PODLAHY, sirka - 8, 22);
        ctx.strokeStyle = BARVY.valcikPlamen;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, UROVEN_PODLAHY, sirka - 8, 22);
      }
    }
    // Počítání doby v rohu prkna: 1–2–3 (valčík).
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = BARVY.text;
    ctx.globalAlpha = 0.8;
    ctx.fillText(String((this.doba % 3) + 1), SIRKA_PLATNA / 2, UROVEN_PODLAHY + 70);
    ctx.restore();
  }
}

/** Vrstvy jazyka ohně: [poměr velikosti, barva] – zvenku dovnitř. */
const PLAMEN_VRSTVY = [
  [1, '#e5482b'],
  [0.72, '#ff9b2f'],
  [0.42, '#ffe680'],
];

/**
 * Jeden jazyk ohně: široký u země, zúžený do špičky, která se
 * vychyluje do strany (vypadá to, že plamen tančí).
 * @param {number} cx – střed u země
 * @param {number} zem – y podlahy
 * @param {number} pul – polovina šířky u země
 * @param {number} vyska
 * @param {number} vychyleni – px, kam se špička nakloní
 */
function jazykOhne(ctx, cx, zem, pul, vyska, vychyleni, barva) {
  const spickaX = cx + vychyleni;
  const spickaY = zem - vyska;
  ctx.fillStyle = barva;
  ctx.beginPath();
  ctx.moveTo(cx - pul, zem);
  ctx.bezierCurveTo(cx - pul * 1.3, zem - vyska * 0.45, spickaX - pul * 0.6, zem - vyska * 0.6, spickaX, spickaY);
  ctx.bezierCurveTo(spickaX + pul * 0.4, zem - vyska * 0.55, cx + pul * 1.3, zem - vyska * 0.4, cx + pul, zem);
  ctx.closePath();
  ctx.fill();
}
