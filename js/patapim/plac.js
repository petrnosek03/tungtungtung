// =============================================================
// plac.js – útok "brek": obr se rozbrečí a slzy létají po aréně
// =============================================================
// Průběh:
//   'natahovani' – oči zavřené, popotahuje a nad hlavou má "!!" (varování),
//   'slzy'   – z očí mu stříkají slzy do stran a v několika vlnách
//              dopadají šikmými oblouky (ne jako šišky, které padají
//              z nebe). Slzy jedné vlny dopadnou naráz; blízké
//              letí strmě, vzdálené daleko do strany. Každá vlna míří jinam →
//              mezi vlnami je potřeba číst značky a posunout se.
//              Místo dopadu každé slzy je na zemi vidět po celý let.
// Brečící obličej kreslí kresba.js podle boss.brek.
// =============================================================

import { PLAC, HRAC, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { mistaDopadu } from './sisky.js';

export class Plac {
  constructor() {
    this.faze = 'natahovani';
    this.cas = 0;
    this.vypustenoVln = 0;
    this.posun = 0; // posun řady dopadů minulé vlny (viz mistaDopadu)
    this.slzyVlny = []; // slzy poslední vlny (další vlna čeká na jejich dopad)
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.cas = PLAC.natahovani;
    this.posun = boss.nahoda() * PLAC.rozestup[boss.vztek];
    boss.bublina = '!!';
    boss.brek = 1;
    zahraj('natahovani', boss.stredX);
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'natahovani') {
      boss.otocSeK(hrac);
      boss.chveni = 2;
      if (this.cas === 0) {
        this.faze = 'slzy';
        boss.brek = 2;
      }
      return false;
    }

    // faze === 'slzy'
    if (this.vypustenoVln < PLAC.pocetVln[boss.vztek]) {
      if (this.slzyVlny.some((slza) => slza.skodi)) {
        // Minulá vlna ještě letí – pauza se počítá až od jejího dopadu.
        this.cas = PLAC.mezivlna;
      } else if (this.cas === 0) {
        this.vypustVlnu(boss, svet);
        this.vypustenoVln += 1;
      }
    }
    // Konec: všechny vlny venku a poslední slzy dopadly.
    if (this.vypustenoVln === PLAC.pocetVln[boss.vztek]) {
      boss.chveni = 0;
      boss.bublina = null;
      const dopadly = !svet.strelyBosse.some((strela) => strela instanceof Slza && strela.skodi);
      if (dopadly) boss.brek = 0;
      return dopadly;
    }
    return false;
  }

  /** Vystříkne jednu vlnu slz – pokaždé jinam (viz mistaDopadu). */
  vypustVlnu(boss, svet) {
    const vlna = mistaDopadu(boss.nahoda, PLAC.rozestup[boss.vztek], this.posun, PLAC.rozptyl, 10);
    this.posun = vlna.posun;
    zahraj('breceni', boss.stredX);
    // Odkud slzy letí: od hlavy na té straně, kam dopadnou.
    const odY = boss.y + PLAC.vyskaVystriku;
    this.slzyVlny = [];
    // Kolem obra nic nepadá (tam stejně kvůli chodidlům nikdo nestojí).
    const [leve, prave] = boss.chodidla;
    for (const x of vlna.mista) {
      if (x > leve.x - 20 && x < prave.x + prave.sirka + 20) continue;
      const odX = x < boss.stredX ? boss.x + 40 : boss.x + boss.sirka - 40;
      // Pravidelná mřížka platí pro STŘEDY ZNAČEK (ne pro místa dopadu):
      // značky vzdálených slz jsou protáhlejší, takže kdyby se rovnala
      // místa dopadu, mezery mezi značkami by byly hodně nestejné.
      // Zkusmo spočítáme slzu, zjistíme, o kolik je střed její značky
      // vedle, a místo dopadu o tolik posuneme.
      const zkouska = new Slza(odX, odY, x);
      const posun = x - (zkouska.znackaOd + zkouska.znackaDo) / 2;
      const slza = new Slza(odX, odY, x + posun);
      this.slzyVlny.push(slza);
      svet.strelyBosse.push(slza);
    }
  }
}

/**
 * Slza: letí od obra ŠIKMÝM OBLOUKEM přímo na místo cilX
 * (šikmý vrh s gravitací). Doba letu je dána v configu (teď pro
 * všechny slzy stejná – dopadnou naráz). Sahura ohrožuje až
 * na konci letu, u místa dopadu – nahoře přelétá nad ním.
 */
export class Slza {
  constructor(x, y, cilX) {
    this.x = x;
    this.y = y;
    this.cilX = cilX;
    const g = PLAC.gravitace;
    const vzdalenost = Math.abs(cilX - x);
    // Doba letu T: základ + kousek za každý px vzdálenosti.
    const T = PLAC.letZaklad + vzdalenost * PLAC.letNaPx;
    this.dobaLetu = T;
    // Šikmý vrh: za čas T urazí vodorovně (cilX − x) a svisle dopadne
    // na zem:  dy = vy·T + g·T²/2   →   vy = (dy − g·T²/2) / T
    const dy = UROVEN_PODLAHY - PLAC.polomer - y;
    this.vx = (cilX - x) / T;
    this.vy = (dy - (g * T * T) / 2) / T;
    // Polohu počítáme přímo ze vzorce podle času letu (ne po krocích
    // "rychlost += gravitace") – jen tak slza dopadne PŘESNĚ tam,
    // kam ukazuje značka, a v čase T.
    this.odX = x;
    this.odY = y;
    this.vy0 = this.vy;
    this.cas = 0;
    // Slza letí šikmo, takže ve výšce Sahura je ještě kousek PŘED
    // místem dopadu. Spočítáme, kde klesne do výšky jeho hlavy
    // (z rovnice y(t) = vyskaHlavy) – značka na zemi pak pokryje celý
    // pás od tohoto místa až po dopad. Co je mimo značku, je bezpečné.
    const vyskaHlavy = UROVEN_PODLAHY - HRAC.vyska - PLAC.polomer;
    const tHlavy = (-this.vy + Math.sqrt(this.vy * this.vy + 2 * g * (vyskaHlavy - y))) / g;
    const xHlavy = x + this.vx * tHlavy;
    const r = PLAC.polomer;
    this.znackaOd = Math.min(xHlavy, cilX) - r;
    this.znackaDo = Math.max(xHlavy, cilX) + r;
    this.zivy = true;
    this.skodi = true;
    this.splouchnuti = 0; // > 0 = už dopadla, chvíli je vidět cáknutí
  }

  get hitbox() {
    const r = PLAC.polomer;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  aktualizuj(dt) {
    if (!this.skodi) {
      this.splouchnuti = odectiCas(this.splouchnuti, dt);
      this.zivy = this.splouchnuti > 0;
      return;
    }
    // Šikmý vrh: x = x0 + vx·t,  y = y0 + vy0·t + g·t²/2
    this.cas += dt;
    const g = PLAC.gravitace;
    this.x = this.odX + this.vx * this.cas;
    this.y = this.odY + this.vy0 * this.cas + (g * this.cas * this.cas) / 2;
    this.vy = this.vy0 + g * this.cas; // jen pro natočení kresby
    if (this.y + PLAC.polomer >= UROVEN_PODLAHY) {
      this.x = this.cilX;
      this.y = UROVEN_PODLAHY - PLAC.polomer;
      this.skodi = false;
      this.splouchnuti = 0.15;
    }
  }

  vykresli(ctx) {
    ctx.save();
    ctx.fillStyle = BARVY.kapka;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2;
    if (!this.skodi) {
      // Cáknutí po dopadu: pár kapiček odletí nahoru do stran.
      // Schválně ŽÁDNÁ skvrna na zemi – ta by se pletla se značkami
      // dalších slz (na zemi jsou jen značky toho, co teprve dopadne).
      const t = 1 - this.splouchnuti / 0.15; // 0 → 1
      ctx.globalAlpha = 1 - t;
      for (const smer of [-1, -0.4, 0.4, 1]) {
        ctx.beginPath();
        ctx.arc(this.x + smer * 18 * t, UROVEN_PODLAHY - 6 - 22 * t * (1.2 - Math.abs(smer) * 0.5), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    // Značka na zemi: pokrývá celý pás, kudy slza u země proletí –
    // protáhlá směrem, odkud slza přilétá. Vždy stejně výrazná
    // (žádné blednutí). Ve vzduchu je vždy jen jedna vlna, takže
    // všechny značky na zemi patří k ní.
    ctx.beginPath();
    ctx.ellipse((this.znackaOd + this.znackaDo) / 2, UROVEN_PODLAHY,
      (this.znackaDo - this.znackaOd) / 2, 6.3, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.65;
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Slza – kruh se špičkou dozadu, natočená po směru letu.
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    const r = PLAC.polomer;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(-r * 0.9, r * 0.7, -r * 2.1, 0);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.7, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    // Odlesk.
    ctx.lineCap = 'round';
    ctx.strokeStyle = BARVY.vodaOkraj;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, -Math.PI * 0.6, 0);
    ctx.stroke();
    ctx.restore();
  }
}
