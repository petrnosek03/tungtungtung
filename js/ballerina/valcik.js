// =============================================================
// valcik.js – útok "valčík": parket se rozsvěcuje v rytmu raz-dva-tři
// =============================================================
// Průběh:
//   'uvod'  – ukloní se (varování),
//   'tanec' – parket je rozdělený na prkna (8 přes sál). V každé
//             "době" se rozsvítí dvě ze tří prken; na konci doby
//             rozsvícená prkna vzplanou. Tmavé (bezpečné) prkno se
//             s každou dobou posune o jedno – tam, tam, zpět, zpět
//             (jako taneční krok). Kdo s ním "tančí", projde.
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
    // Bezpečné prkno na začátku: to, na kterém Sahur stojí – a posouvá
    // se směrem od bližší zdi (ať má kam jít).
    const prkno = Math.floor((hrac.x + hrac.sirka / 2) / VALCIK.sirkaPrkna);
    const smer = prkno < SIRKA_PLATNA / VALCIK.sirkaPrkna / 2 ? 1 : -1;
    this.parket = new ParketValciku(prkno, smer, VALCIK.pocetDob[boss.vztek]);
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
   * @param {number} bezpecne – index prvního bezpečného prkna
   * @param {number} smer – kam se bezpečné prkno posouvá (±1)
   * @param {number} pocetDob
   */
  constructor(bezpecne, smer, pocetDob) {
    this.pocetPrken = Math.ceil(SIRKA_PLATNA / VALCIK.sirkaPrkna);
    this.bezpecne = bezpecne;
    this.smer = smer;
    this.pocetDob = pocetDob;
    this.doba = -1;      // -1 = ještě nezačal (jen úvod)
    this.cas = 0;
    this.zivy = true;
    this.skodi = false;
    this.jeZnacka = true; // při zakopnutí baletky zmizí
  }

  /** Začátek první doby. */
  zacni() {
    this.doba = 0;
    this.cas = VALCIK.doba;
  }

  /** 0 → 1 během právě běžící doby. */
  get postupDoby() {
    return this.doba < 0 ? 0 : 1 - this.cas / VALCIK.doba;
  }

  /** Hoří právě rozsvícená prkna? (konec doby) */
  get hori() {
    return this.doba >= 0 && this.cas <= VALCIK.vzplanuti;
  }

  /** Je prkno i v této době bezpečné? (každé třetí od bezpečného) */
  jeBezpecne(i) {
    // Bezpečné prkno se každou dobu posune o jedno: tam, tam, zpět,
    // zpět (0, 1, 2, 1, 0, 1…). S ním i každé třetí další (aby na
    // široké aréně nezbylo jen jedno místo).
    const krok = [0, 1, 2, 1][this.doba % 4];
    const posun = this.bezpecne + this.smer * krok;
    return (((i - posun) % 3) + 3) % 3 === 0;
  }

  get hitbox() {
    return { x: 0, y: 0, sirka: 0, vyska: 0 };
  }

  ohrozuje() {
    return this.doba >= 0;
  }

  /** Zasáhne Sahura, který se dotýká hořícího prkna (plameny 110 px vysoko). */
  zasahuje(hrac) {
    if (!this.hori) return false;
    for (let i = 0; i < this.pocetPrken; i++) {
      if (this.jeBezpecne(i)) continue;
      const plamen = { x: i * VALCIK.sirkaPrkna + 6, y: UROVEN_PODLAHY - 110, sirka: VALCIK.sirkaPrkna - 12, vyska: 110 };
      if (prekryvaji(plamen, hrac)) return true;
    }
    return false;
  }

  aktualizuj(dt) {
    if (this.doba < 0) return;
    this.cas = odectiCas(this.cas, dt);
    this.skodi = this.hori;
    if (this.cas === 0) {
      this.doba += 1;
      this.cas = VALCIK.doba;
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
        // Plameny: tři jazyky nad prknem, kmitají.
        const t = 1 - this.cas / VALCIK.vzplanuti;
        ctx.fillStyle = BARVY.valcikPlamen;
        ctx.strokeStyle = BARVY.hracObrys;
        ctx.lineWidth = 2;
        for (let j = 0; j < 3; j++) {
          const cx = x + sirka * (0.22 + j * 0.28);
          const vyska = 110 * (0.7 + 0.3 * Math.sin(t * 20 + j * 2));
          ctx.beginPath();
          ctx.moveTo(cx - 20, UROVEN_PODLAHY);
          ctx.quadraticCurveTo(cx - 18, UROVEN_PODLAHY - vyska * 0.6, cx, UROVEN_PODLAHY - vyska);
          ctx.quadraticCurveTo(cx + 18, UROVEN_PODLAHY - vyska * 0.6, cx + 20, UROVEN_PODLAHY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Rozsvícené prkno: zlatá záře nad ním, sílí ke konci doby.
        const gradient = ctx.createLinearGradient(0, UROVEN_PODLAHY - 110, 0, UROVEN_PODLAHY);
        gradient.addColorStop(0, 'rgba(255, 214, 120, 0)');
        gradient.addColorStop(1, `rgba(255, 190, 80, ${0.4 + 0.45 * postup})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 6, UROVEN_PODLAHY - 110, sirka - 12, 110);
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
