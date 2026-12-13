// =============================================================
// valcik.js – útok "valčík": parket se rozsvěcuje v rytmu raz-dva-tři
// =============================================================
// Průběh:
//   'uvod'  – ukloní se (varování),
//   'tanec' – parket je rozdělený na prkna (8 přes sál). V každé
//             "době" se rozsvítí všechna kromě jednoho; na konci doby
//             rozsvícená prkna vzplanou. Jediné tmavé (bezpečné) prkno
//             je náhodně jedno nebo dvě prkna od Sahura – ale nikdy
//             u baletky (pak ho vede o dvě prkna zpátky od ní). Hned
//             na začátku je nejvýš jedno prkno daleko, ale aspoň
//             jednou za valčík vyjde o dvě.
//   Baletka mezitím tančí piruety vzadu – dotek s ní nezraňuje.
// =============================================================

import { VALCIK, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { prekryvaji, zivyCil } from '../kolize.js';

export class Valcik {
  constructor() {
    this.faze = 'uvod';
    this.cas = 0;
    this.parket = null;
    this.odX = 0;
    this.naX = 0;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = VALCIK.uvod;
    zahraj('valcikUvod', boss.stredX);
    // Při pokloně popojede doprostřed prkna, na kterém stojí.
    this.odX = boss.stredX;
    this.naX = (Math.floor(boss.stredX / VALCIK.sirkaPrkna) + 0.5) * VALCIK.sirkaPrkna;
    boss.otocSeK(hrac);
    boss.ruce = 'poklona';
    this.parket = new ParketValciku(hrac, boss, VALCIK.pocetDob[boss.vztek], VALCIK.doba[boss.vztek]);
    svet.strelyBosse.push(this.parket);
  }

  aktualizuj(dt, boss) {
    this.cas = odectiCas(this.cas, dt);
    if (this.faze === 'uvod') {
      boss.postavNa(this.odX + (this.naX - this.odX) * (1 - this.cas / VALCIK.uvod));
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
   * @param {import('./ballerina.js').Ballerina} boss – kde stojí baletka
   * @param {number} pocetDob
   * @param {number} delkaDoby – s, jedna doba (ve zuřivosti kratší)
   */
  constructor(hrac, boss, pocetDob, delkaDoby) {
    this.hrac = hrac;
    this.delkaDoby = delkaDoby;
    this.pocetPrken = Math.ceil(SIRKA_PLATNA / VALCIK.sirkaPrkna);
    this.bezpecne = 0;   // index jediného bezpečného prkna
    this.byloODve = false; // bylo už některé o dvě prkna dál?
    this.boss = boss;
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
   * Začne další doba: bezpečné je jediné prkno, náhodně jedno nebo dvě
   * od Sahura, vlevo nebo vpravo. Vyšlo-li k baletce (nebo za ni),
   * jde se od ní zpátky, nejlépe o dvě – ať je příště zase z čeho losovat.
   */
  novaDoba(doba) {
    this.doba = doba;
    this.cas = this.delkaDoby;
    if (doba < this.pocetDob) zahraj(doba % 3 === 0 ? 'valcikRaz' : 'valcikDvaTri');
    const prkno = Math.floor((this.hrac.x + this.hrac.sirka / 2) / VALCIK.sirkaPrkna);
    const krok = (this.boss.nahoda() < 0.5 ? 1 : 2) * (this.boss.nahoda() < 0.5 ? 1 : -1);
    const smer = Math.sign(krok);
    // Pořadí, v jakém kroky zkoušíme; platí první, který jde.
    let kroky = [krok, -krok, -smer, smer, smer * 2, -smer * 2];
    if (doba === 0) kroky = [smer, -smer, 0]; // první doba: nejvýš jedno prkno
    else if (this.jeUBaletky(prkno, prkno + krok)) kroky = [-smer * 2, -smer, smer, smer * 2];
    // V druhé půlce valčíku, pokud ještě žádné nebylo o dvě → teď (jde-li to).
    if (!this.byloODve && doba >= this.pocetDob / 2) kroky = [smer * 2, -smer * 2, smer, -smer];
    const jde = (k) => prkno + k >= 0 && prkno + k < this.pocetPrken && !this.jeUBaletky(prkno, prkno + k);
    const vybrany = kroky.find(jde);
    if (Math.abs(vybrany) === 2) this.byloODve = true;
    this.bezpecne = prkno + vybrany;
  }

  /**
   * Stojí na prkně "kam" baletka, nebo by Sahur musel z prkna "odkud"
   * přes ni? Přes ni smí jen tehdy, když je na své straně v úzkých
   * (méně než tři prkna ke zdi) – jinak by neměl kam chodit.
   */
  jeUBaletky(odkud, kam) {
    const jeji = Math.floor(this.boss.stredX / VALCIK.sirkaPrkna);
    if (kam === jeji) return true;
    const presNi = (odkud - jeji) * (kam - jeji) < 0;
    const prkenNaJehoStrane = odkud < jeji ? jeji : this.pocetPrken - 1 - jeji;
    return presNi && prkenNaJehoStrane >= 3;
  }

  /** 0 → 1 během právě běžící doby. */
  get postupDoby() {
    return this.doba < 0 ? 0 : 1 - this.cas / this.delkaDoby;
  }

  /** Hoří právě rozsvícená prkna? (konec doby) */
  get hori() {
    return this.doba >= 0 && this.cas <= VALCIK.vzplanuti;
  }

  /** Je prkno i v této době bezpečné? */
  jeBezpecne(i) {
    return i === this.bezpecne;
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

  aktualizuj(dt, svet) {
    // Padne-li v coopu ten, podle koho se prkna losují, řídí se živým.
    this.hrac = zivyCil(svet, this.hrac);
    if (this.doba < 0) return;
    this.cas = odectiCas(this.cas, dt);
    if (this.hori && !this.skodi) zahraj('plameny');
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
