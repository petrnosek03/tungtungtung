// =============================================================
// coop/souboj.js – souboj dvou hráčů s jedním bossem
// =============================================================
// Tenhle soubor neví nic o internetu. Dostane "semínko" náhody a pak
// každý krok vstupy obou hráčů. Dva počítače, které mu dají totéž,
// spočítají přesně stejný souboj – proto si nemusí posílat nic jiného.
// Ze stejného důvodu tu nesmí být Math.random ani skutečný čas
// (v kreslení to nevadí, to hru neovlivní).
//
// Stavy: 'uvod' → 'hra' → 'porazka' (scénka) → 'vyhra', nebo 'prohra'.
//        Z úvodu a hry jde kdykoli do 'pauza' a zpátky.
// =============================================================

import { HRAC, OVLADANI, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { Hrac } from '../hrac.js';
import { Cappuccino } from './cappuccino.js';
import {
  vytvorArenu, uklidArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta,
} from '../svet.js';
import { vykresliProstredi } from '../prostredi.js';
import { vykresliZivotyBosse, vykresliCas, vykresliMicekZivota } from '../rozhrani.js';
import { zahraj, ztichni } from '../zvuky.js';

const NASOBEK_ZIVOTU = 2; // boss má dvakrát tolik životů (střílejí dva)
const START_X = [60, 130];

/** Co hráč v jednom kroku dělá: každá akce je jeden bit jednoho čísla. */
export const BIT = {
  vlevo: 1, vpravo: 2, skrceni: 4,         // drží
  skok: 8, kotoul: 16, zarizeni: 32,       // právě stiskl
  menu: 64, cokoli: 128,
  pokracovat: 256, znovu: 512,             // tlačítka na desce
  pryc: 1024,                              // má hru minimalizovanou
};

/**
 * Vstup jednoho hráče rozbalený z čísla. Umí totéž co Vstup (vstup.js),
 * takže Hrac nepozná, že klávesy přišly po internetu.
 */
class VstupHrace {
  constructor(bity) {
    this.bity = bity;
  }

  ma(akce) {
    return (this.bity & BIT[akce]) !== 0;
  }

  /** Hrac se ptá na klávesu; podle OVLADANI zjistíme, která je to akce. */
  drzi(klavesa) {
    return ['vlevo', 'vpravo', 'skrceni'].some((akce) => OVLADANI[akce] === klavesa && this.ma(akce));
  }

  stiskl(klavesa) {
    return ['skok', 'kotoul', 'zarizeni'].some((akce) => OVLADANI[akce] === klavesa && this.ma(akce));
  }
}

/** Náhoda ze semínka (algoritmus mulberry32): stejné semínko = stejná řada čísel. */
function nahodaZeSeminka(seminko) {
  let s = seminko | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Souboj {
  /**
   * @param {number} seminko – na obou počítačích stejné
   * @param {[string, string]} jmena
   * @param {number} ja – který z hráčů sedí u tohohle počítače (jen pro kresbu)
   */
  constructor(seminko, jmena, ja) {
    this.nahoda = nahodaZeSeminka(seminko);
    this.jmena = jmena;
    this.ja = ja;
    this.videlUvod = false;
    this.pryc = [false, false]; // kdo má hru minimalizovanou
    this.zacni();
  }

  /** Nový pokus od začátku. */
  zacni() {
    ztichni();
    this.svet = vytvorArenu(this.nahoda, 0);
    this.svet.boss.maxZivoty *= NASOBEK_ZIVOTU;
    this.svet.boss.zivoty *= NASOBEK_ZIVOTU;
    // Zakladatel hry je Sahur, kdo se připojil, je Cappuccino Assassino.
    this.hraci = [Hrac, Cappuccino].map((Postava, i) => new Postava(START_X[i], UROVEN_PODLAHY - HRAC.vyska));
    this.pripraven = [false, false];
    this.scenka = this.svet.boss.vytvorUvod(this.videlUvod);
    this.videlUvod = true;
    this.stav = 'uvod';
    this.stavPredPauzou = 'uvod';
  }

  get zivi() {
    return this.hraci.filter((hrac) => !hrac.mrtvy);
  }

  /**
   * Jeden krok hry.
   * @param {number} dt
   * @param {[number, number]} bity – vstupy obou hráčů
   */
  krok(dt, bity) {
    const vstupy = bity.map((cislo) => new VstupHrace(cislo));
    const nekdo = (akce) => vstupy.some((vstup) => vstup.ma(akce));
    this.pryc = vstupy.map((vstup) => vstup.ma('pryc'));

    if (this.stav === 'pauza') {
      if (nekdo('znovu')) this.zacni();
      else if (nekdo('pokracovat') && !nekdo('pryc')) this.stav = this.stavPredPauzou;
      return;
    }
    if (this.stav === 'prohra' || this.stav === 'vyhra') {
      if (nekdo('znovu')) this.zacni();
      return;
    }
    if ((nekdo('menu') || nekdo('pryc')) && this.stav !== 'porazka') {
      this.stavPredPauzou = this.stav;
      this.stav = 'pauza';
      ztichni();
      return;
    }

    for (const hrac of this.hraci) hrac.cas += dt; // hodiny pro animace
    if (this.stav === 'uvod') this.krokUvodu(dt, vstupy);
    else if (this.stav === 'hra') this.krokHry(dt, vstupy);
    else if (this.scenka.aktualizuj(dt)) {
      this.scenka = null;
      this.stav = 'vyhra';
    }
    if (this.stav !== 'hra') this.usad(dt);
  }

  /** Úvod: souboj začne, až když klávesu stisknou oba. */
  krokUvodu(dt, vstupy) {
    this.scenka.aktualizuj(dt);
    if (!this.scenka.cekaNaKlavesu) {
      if (vstupy.some((vstup) => vstup.ma('cokoli')) && this.scenka.faze !== 'jmenovka') {
        this.scenka.preskoc();
        ztichni();
      }
      return;
    }
    vstupy.forEach((vstup, i) => {
      if (vstup.ma('cokoli')) this.pripraven[i] = true;
    });
    if (this.pripraven.every(Boolean)) {
      this.scenka = null;
      this.stav = 'hra';
      zahraj('tungTungTung');
    }
  }

  krokHry(dt, vstupy) {
    const { svet } = this;
    this.hraci.forEach((hrac, i) => {
      if (!hrac.mrtvy) hrac.aktualizuj(dt, vstupy[i], svet);
    });
    aktualizujSvet(dt, svet, this.zivi);
    for (const hrac of this.hraci) {
      if (!hrac.mrtvy) continue;
      padni(hrac, dt);
      // Zařízení padlého dostane ten druhý.
      if (hrac.zarizeni !== null && this.zivi.length > 0) {
        this.zivi[0].zarizeni = hrac.zarizeni;
        hrac.zarizeni = null;
      }
    }
    // Výhra má přednost před prohrou, stejně jako ve hře pro jednoho.
    if (svet.boss.porazen) {
      uklidArenu(svet);
      this.scenka = svet.boss.vytvorPorazku(this.zivi[0] ?? this.hraci[0]);
      this.stav = 'porazka';
      for (const hrac of this.hraci) {
        hrac.zarizeni = null;
        hrac.casNezranitelnosti = 0;
      }
    } else if (this.zivi.length === 0) {
      this.stav = 'prohra';
    }
  }

  /** Mimo souboj hráči jen dopadnou na zem a stojí. */
  usad(dt) {
    for (const hrac of this.hraci) {
      if (hrac.casKotoulu > 0) {
        hrac.casKotoulu = 0;
        hrac.ukonciKotoul();
      }
      hrac.casSwihu = 0;
      hrac.nastavSkrceni(false);
      padni(hrac, dt);
    }
  }

  /**
   * Otisk stavu: jedno číslo spočítané z poloh a životů. Když se
   * otisky dvou počítačů liší, hry se rozešly (viz souhra.js).
   */
  otisk() {
    const { svet } = this;
    const cisla = [svet.cas, svet.boss.x, svet.boss.y, svet.boss.zivoty, svet.strelyBosse.length, svet.micky.length];
    for (const hrac of this.hraci) cisla.push(hrac.x, hrac.y, hrac.zivoty);
    let otisk = this.stav.length;
    for (const cislo of cisla) otisk = (Math.imul(otisk, 31) + Math.round(cislo * 1000)) | 0;
    return otisk;
  }

  // ------------------------------------------------------------
  // Kresba
  // ------------------------------------------------------------

  /** @param {CanvasRenderingContext2D} ctx */
  vykresli(ctx) {
    const { svet, scenka } = this;
    ctx.fillStyle = BARVY.pozadi;
    ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

    // Kamera a otřes – stejně jako v main.js.
    ctx.save();
    const kamera = scenka?.kamera;
    if (kamera !== undefined) {
      ctx.translate(kamera.x, kamera.y);
      ctx.scale(kamera.zoom, kamera.zoom);
      ctx.translate(-kamera.x, -kamera.y);
    }
    const otres = Math.max(svet.otres, kamera?.otres ?? 0);
    if (otres > 0 && this.stav !== 'pauza' && this.stav !== 'prohra') {
      const sila = Math.min(otres, 0.3) * 40;
      ctx.translate((Math.random() - 0.5) * sila, (Math.random() - 0.5) * sila);
    }
    vykresliProstredi(ctx, svet);
    vykresliPozadiSveta(ctx, svet);
    // Vlastní postava až nakonec, ať ji kamarád nezakryje.
    for (const i of [1 - this.ja, this.ja]) this.vykresliHrace(ctx, i);
    vykresliPoprediSveta(ctx, svet);
    scenka?.vykresli(ctx);
    ctx.restore();

    vykresliZivotyBosse(ctx, svet.boss);
    vykresliCas(ctx, svet.cas);
    this.hraci.forEach((hrac, i) => {
      const y = 62 + i * 46;
      napis(ctx, this.jmena[i], 24, y + 6, 18, BARVA_JMENA[i], 'left');
      for (let j = 0; j < HRAC.zivoty; j++) vykresliMicekZivota(ctx, 190 + j * 34, y, 13, j < hrac.zivoty);
    });
    if (this.stav === 'uvod' && scenka.cekaNaKlavesu && this.pripraven.some(Boolean)) {
      const chybi = this.pripraven.indexOf(false);
      const text = chybi === this.ja ? 'Kamarád je připravený, čeká se na tebe' : `Čeká se na hráče ${this.jmena[chybi]}`;
      napis(ctx, text, SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 + 100, 24, BARVY.pozadi);
    }
  }

  /** Postava se jménem. Padlý je průhledný jako duch. */
  vykresliHrace(ctx, i) {
    const hrac = this.hraci[i];
    ctx.save();
    if (hrac.mrtvy) ctx.globalAlpha = 0.35;
    hrac.vykresli(ctx);
    ctx.restore();
    if (i === this.ja) return; // jméno jen nad kamarádem, nad vlastní postavou rozptyluje
    const nadHlavou = hrac.zarizeni === null ? 34 : 70; // nad raketkou
    napis(ctx, this.jmena[i], hrac.x + hrac.sirka / 2, hrac.y - nadHlavou, 16, BARVA_JMENA[i]);
  }
}

const BARVA_JMENA = ['#ffd9a0', '#a5dcff'];

/** Text s tmavým obrysem – čitelný v každé aréně. */
export function napis(ctx, text, x, y, velikost, barva, zarovnani = 'center') {
  ctx.save();
  ctx.font = `bold ${velikost}px Georgia, serif`;
  ctx.textAlign = zarovnani;
  ctx.lineJoin = 'round';
  ctx.lineWidth = velikost / 4;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = barva;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Hráč spadne na zem a zastaví se. */
function padni(hrac, dt) {
  hrac.vx = 0;
  hrac.y = Math.min(hrac.y + 900 * dt, UROVEN_PODLAHY - hrac.vyska);
}
