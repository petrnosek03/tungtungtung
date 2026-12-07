// =============================================================
// otrepani.js – útok "otřepání" ("brrr"): obr se otřepe jako
// mokrý pes a do oblouků rozstříkne kapky vody
// =============================================================
// Průběh:
//   'chveni' – třese se a nad hlavou má "!!" (varování),
//   'sprej'  – vystříkne několik vln kapek Z TĚLA do stran, šikmými
//              oblouky (jako pes, který se otřepe – ne jako šišky, které
//              padají z nebe). Kapky jedné vlny dopadnou naráz; blízké
//              letí strmě, vzdálené daleko do strany. Každá vlna míří jinam →
//              mezi vlnami je potřeba číst značky a posunout se.
//              Místo dopadu každé kapky je na zemi vidět po celý let.
// =============================================================

import { OTREPANI, HRAC, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { mistaDopadu } from './sisky.js';

export class Otrepani {
  constructor() {
    this.faze = 'chveni';
    this.cas = 0;
    this.vypustenoVln = 0;
    this.posun = 0; // posun řady dopadů minulé vlny (viz mistaDopadu)
    this.kapkyVlny = []; // kapky poslední vlny (další vlna čeká na jejich dopad)
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.cas = OTREPANI.chveni;
    this.posun = boss.nahoda() * OTREPANI.rozestup[boss.vztek];
    boss.bublina = '!!';
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'chveni') {
      boss.otocSeK(hrac);
      boss.chveni = 5;
      if (this.cas === 0) {
        this.faze = 'sprej';
      }
      return false;
    }

    // faze === 'sprej'
    if (this.vypustenoVln < OTREPANI.pocetVln[boss.vztek]) {
      if (this.kapkyVlny.some((kapka) => kapka.skodi)) {
        // Minulá vlna ještě letí – pauza se počítá až od jejího dopadu.
        this.cas = OTREPANI.mezivlna;
      } else if (this.cas === 0) {
        this.vypustVlnu(boss, svet);
        this.vypustenoVln += 1;
      }
    }
    // Konec: všechny vlny venku a poslední kapky dopadly.
    if (this.vypustenoVln === OTREPANI.pocetVln[boss.vztek]) {
      boss.chveni = 0;
      boss.bublina = null;
      return !svet.strelyBosse.some((strela) => strela instanceof Kapka && strela.skodi);
    }
    return false;
  }

  /** Vystříkne jednu vlnu kapek – pokaždé jinam (viz mistaDopadu). */
  vypustVlnu(boss, svet) {
    const vlna = mistaDopadu(boss.nahoda, OTREPANI.rozestup[boss.vztek], this.posun, OTREPANI.rozptyl, 10);
    this.posun = vlna.posun;
    // Odkud kapky letí: z boku těla (z ramene na té straně, kam letí).
    const odY = boss.y + OTREPANI.vyskaVystriku;
    this.kapkyVlny = [];
    // Kolem obra nic nepadá (tam stejně kvůli chodidlům nikdo nestojí).
    const [leve, prave] = boss.chodidla;
    for (const x of vlna.mista) {
      if (x > leve.x - 20 && x < prave.x + prave.sirka + 20) continue;
      const odX = x < boss.stredX ? boss.x + 40 : boss.x + boss.sirka - 40;
      // Pravidelná mřížka platí pro STŘEDY ZNAČEK (ne pro místa dopadu):
      // značky vzdálených kapek jsou protáhlejší, takže kdyby se rovnala
      // místa dopadu, mezery mezi značkami by byly hodně nestejné.
      // Zkusmo spočítáme kapku, zjistíme, o kolik je střed její značky
      // vedle, a místo dopadu o tolik posuneme.
      const zkouska = new Kapka(odX, odY, x);
      const posun = x - (zkouska.znackaOd + zkouska.znackaDo) / 2;
      const kapka = new Kapka(odX, odY, x + posun);
      this.kapkyVlny.push(kapka);
      svet.strelyBosse.push(kapka);
    }
  }
}

/**
 * Kapka vody: letí z těla obra ŠIKMÝM OBLOUKEM přímo na místo cilX
 * (šikmý vrh s gravitací). Doba letu je dána v configu (teď pro
 * všechny kapky stejná – dopadnou naráz). Sahura ohrožuje až
 * na konci letu, u místa dopadu – nahoře přelétá nad ním.
 */
export class Kapka {
  constructor(x, y, cilX) {
    this.x = x;
    this.y = y;
    this.cilX = cilX;
    const g = OTREPANI.gravitace;
    const vzdalenost = Math.abs(cilX - x);
    // Doba letu T: základ + kousek za každý px vzdálenosti.
    const T = OTREPANI.letZaklad + vzdalenost * OTREPANI.letNaPx;
    this.dobaLetu = T;
    // Šikmý vrh: za čas T urazí vodorovně (cilX − x) a svisle dopadne
    // na zem:  dy = vy·T + g·T²/2   →   vy = (dy − g·T²/2) / T
    const dy = UROVEN_PODLAHY - OTREPANI.polomer - y;
    this.vx = (cilX - x) / T;
    this.vy = (dy - (g * T * T) / 2) / T;
    // Polohu počítáme přímo ze vzorce podle času letu (ne po krocích
    // "rychlost += gravitace") – jen tak kapka dopadne PŘESNĚ tam,
    // kam ukazuje značka, a v čase T.
    this.odX = x;
    this.odY = y;
    this.vy0 = this.vy;
    this.cas = 0;
    // Kapka letí šikmo, takže ve výšce Sahura je ještě kousek PŘED
    // místem dopadu. Spočítáme, kde klesne do výšky jeho hlavy
    // (z rovnice y(t) = vyskaHlavy) – značka na zemi pak pokryje celý
    // pás od tohoto místa až po dopad. Co je mimo značku, je bezpečné.
    const vyskaHlavy = UROVEN_PODLAHY - HRAC.vyska - OTREPANI.polomer;
    const tHlavy = (-this.vy + Math.sqrt(this.vy * this.vy + 2 * g * (vyskaHlavy - y))) / g;
    const xHlavy = x + this.vx * tHlavy;
    const r = OTREPANI.polomer;
    this.znackaOd = Math.min(xHlavy, cilX) - r;
    this.znackaDo = Math.max(xHlavy, cilX) + r;
    this.zivy = true;
    this.skodi = true;
    this.splouchnuti = 0; // > 0 = už dopadla, chvíli je vidět cáknutí
  }

  get hitbox() {
    const r = OTREPANI.polomer;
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
    const g = OTREPANI.gravitace;
    this.x = this.odX + this.vx * this.cas;
    this.y = this.odY + this.vy0 * this.cas + (g * this.cas * this.cas) / 2;
    this.vy = this.vy0 + g * this.cas; // jen pro natočení kresby
    if (this.y + OTREPANI.polomer >= UROVEN_PODLAHY) {
      this.x = this.cilX;
      this.y = UROVEN_PODLAHY - OTREPANI.polomer;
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
      // dalších kapek (na zemi jsou jen značky toho, co teprve dopadne).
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
    // Značka na zemi: pokrývá celý pás, kudy kapka u země proletí –
    // protáhlá směrem, odkud kapka přilétá. Vždy stejně výrazná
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
    // Kapka – kruh se špičkou dozadu, natočená po směru letu.
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    const r = OTREPANI.polomer;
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
