// =============================================================
// coop/souboj.js – běh dvou hráčů přes všechny bosse
// =============================================================
// Tenhle soubor neví nic o internetu. Dostane "semínko" náhody a pak
// každý krok vstupy obou hráčů. Dva počítače, které mu dají totéž,
// spočítají přesně stejný souboj – proto si nemusí posílat nic jiného.
// Ze stejného důvodu tu nesmí být Math.random ani skutečný čas
// (v kreslení to nevadí, to hru neovlivní).
//
// Stavy jako ve hře pro jednoho (main.js):
//   'uvod' → 'hra' → 'porazka' (scénka) → 'prechod' → další boss…
//   … po posledním bossovi 'vyhra'; když padnou oba, 'prohra'.
//   Z úvodu a hry jde kdykoli do 'pauza' a zpátky.
//
// Pravidla běhu pro dva:
//   - padne-li jeden, druhý dohraje souboj sám; k dalšímu bossovi se
//     padlý vrátí se 2 životy,
//   - po poraženém bossovi dostane každý živý +1 život (jako Sahur sám),
//   - padnou-li oba, boss se opakuje a oba mají 2 životy (u prvního
//     bosse je to nový běh od 0:00 s plnými životy, jako ve hře pro jednoho).
// =============================================================

import { HRAC, OVLADANI, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { POSTAVY, ikonaZivota } from '../postavy.js';
import { preloz } from '../jazyk.js';
import { OBTIZNOSTI } from '../obtiznost.js';
import {
  BOSSOVE, vytvorArenu, uklidArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta,
} from '../svet.js';
import { vykresliProstredi } from '../prostredi.js';
import { vykresliZivotyBosse, vykresliCas, vykresliUzdraveni, vykresliSipkuCile } from '../rozhrani.js';

const SIPKA_CILE = { doba: 1, nadHlavou: 30 }; // s, px nad hlavou (hrot šipky)
import { zahraj, ztichni } from '../zvuky.js';

const NASOBEK_ZIVOTU = 2; // boss má dvakrát tolik životů (střílejí dva)
const START_X = [60, 130];
const DELKA_PRECHODU = 0.7;  // s – ztmavnutí mezi bossy (jako main.js)
const DELKA_UZDRAVENI = 1.0; // s – "+1" nad hlavou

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
   * @param {number} [prvniBoss] – pro zkoušení: začít u N-tého bosse (0 = první)
   * @param {number} [procentoZivotu] – pro zkoušení: bossové začnou oslabení
   * @param {string[]} [postavy] – za koho hraje zakladatel a kamarád
   * @param {string} [obtiznost] – 'lehka', 'normalni', 'krvava' (volí zakladatel)
   */
  constructor(seminko, jmena, ja, prvniBoss = 0, procentoZivotu = 100, postavy = ['sahur', 'cappuccino'], obtiznost = 'normalni') {
    this.postavy = postavy;
    this.obtiznost = obtiznost;
    this.procentoZivotu = procentoZivotu; // na zkoušení: bossové začnou oslabení
    this.nahoda = nahodaZeSeminka(seminko);
    this.jmena = jmena;
    this.ja = ja;
    this.prvniBoss = prvniBoss;
    this.videneUvody = new Set();
    this.pryc = [false, false]; // kdo má hru minimalizovanou
    this.novyBeh();
  }

  /** Nový běh od prvního bosse, čas od nuly. */
  novyBeh() {
    this.zacniBosse(this.prvniBoss, 0, [HRAC.zivoty, HRAC.zivoty]);
  }

  /**
   * Souboj s jedním bossem (začátek běhu, další boss, opakování).
   * @param {number} poradi – kolikátý boss
   * @param {number} cas – čas běhu, pokračuje
   * @param {[number, number]} zivoty – s kolika životy hráči začnou
   */
  zacniBosse(poradi, cas, zivoty) {
    ztichni();
    this.svet = vytvorArenu(this.nahoda, poradi, this.obtiznost);
    this.svet.cas = cas;
    this.svet.boss.maxZivoty *= NASOBEK_ZIVOTU;
    this.svet.boss.zivoty = this.svet.boss.maxZivoty * this.procentoZivotu / 100;
    // Každý hraje za postavu z Preferencí; chtějí-li oba stejnou, kamarád dostane tu druhou.
    this.hraci = this.postavy.map((nazev, i) => new POSTAVY[nazev](START_X[i], UROVEN_PODLAHY - HRAC.vyska));
    this.hraci.forEach((hrac, i) => {
      hrac.zivoty = zivoty[i];
    });
    this.pripraven = [false, false];
    this.scenka = this.svet.boss.vytvorUvod(this.videneUvody.has(poradi));
    this.videneUvody.add(poradi);
    this.stav = 'uvod';
    this.stavPredPauzou = 'uvod';
    this.uzdraveni = null;    // čas animace "+1", nebo null
    this.uzdraveniHraci = [];     // komu se život přidal
  }

  /** Tlačítko "Restart bosse": u prvního bosse nový běh, jinak znovu tentýž se 2 životy. */
  restart() {
    if (this.svet.poradi === 0) this.novyBeh();
    else this.zacniBosse(this.svet.poradi, this.svet.cas, [this.poRestartu, this.poRestartu]);
  }

  get dalsiBoss() {
    return this.svet.poradi + 1 < BOSSOVE.length;
  }

  /** S kolika životy se vrací padlý (a začíná restart) podle obtížnosti. */
  get poRestartu() {
    return OBTIZNOSTI[this.obtiznost].zivotyPoRestartu;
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
      if (nekdo('znovu')) this.restart();
      else if (nekdo('pokracovat') && !nekdo('pryc')) this.stav = this.stavPredPauzou;
      return;
    }
    if (this.stav === 'prohra') {
      if (nekdo('znovu')) this.restart();
      return;
    }
    if (this.stav === 'vyhra') {
      if (nekdo('znovu')) this.novyBeh();
      return;
    }
    if ((nekdo('menu') || nekdo('pryc')) && (this.stav === 'uvod' || this.stav === 'hra')) {
      this.stavPredPauzou = this.stav;
      this.stav = 'pauza';
      ztichni();
      return;
    }

    for (const hrac of this.hraci) hrac.cas += dt; // hodiny pro animace
    if (this.stav === 'uvod') this.krokUvodu(dt, vstupy);
    else if (this.stav === 'hra') this.krokHry(dt, vstupy);
    else if (this.stav === 'porazka') this.krokPorazky(dt, nekdo('cokoli'));
    else if (this.stav === 'prechod') this.krokPrechodu(dt);
    if (this.stav !== 'hra') this.usad(dt);
  }

  /** Scénka porážky bosse. Jako v main.js: dohraný konec jde odkliknout. */
  krokPorazky(dt, cokoli) {
    const { scenka } = this;
    const odkliknuto = scenka.dohrano && cokoli;
    // Boss leží → každý živý si vyléčí 1 život (když přijde další boss).
    if (this.uzdraveni === null && scenka.faze === 'lezi' && this.dalsiBoss) {
      this.uzdraveniHraci = this.zivi.filter((hrac) => hrac.zivoty < HRAC.zivoty);
      for (const hrac of this.uzdraveniHraci) hrac.zivoty += 1;
      this.uzdraveni = 0;
    }
    if (this.uzdraveni !== null) this.uzdraveni += dt;
    const tluce = this.scenka.hrac ?? this.hraci[0];
    const minule = tluce.tuknuti;
    const konec = scenka.aktualizuj(dt);
    if (tluce.tuknuti >= 0.9 && minule < 0.9) zahraj(tluce.zvukOslavy, tluce.x);
    if (!konec && !odkliknuto) return;
    if (this.dalsiBoss) {
      this.stav = 'prechod';
      this.casPrechodu = 0;
      this.prechodPrepnut = false;
    } else {
      this.scenka = null;
      this.stav = 'vyhra';
    }
  }

  /** Obraz ztmavne a rozsvítí se u dalšího bosse. Padlý se vrátí se 2 životy. */
  krokPrechodu(dt) {
    this.casPrechodu += dt;
    if (!this.prechodPrepnut && this.casPrechodu >= DELKA_PRECHODU / 2) {
      this.prechodPrepnut = true;
      const zivoty = this.hraci.map((hrac) => (hrac.mrtvy ? this.poRestartu : hrac.zivoty));
      const casPrechodu = this.casPrechodu;
      this.zacniBosse(this.svet.poradi + 1, this.svet.cas, zivoty);
      this.stav = 'prechod'; // úvod počká na konec přechodu
      this.casPrechodu = casPrechodu;
      this.prechodPrepnut = true;
    }
    if (this.casPrechodu >= DELKA_PRECHODU) this.stav = 'uvod';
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
      if (this.svet.boss.zurivost === 'vzdy') zahraj('zurivost'); // Krvavý měsíc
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
    const cisla = [svet.poradi, svet.cas, svet.boss.x, svet.boss.y, svet.boss.zivoty, svet.strelyBosse.length, svet.micky.length];
    for (const hrac of this.hraci) cisla.push(hrac.x, hrac.y, hrac.zivoty);
    let otisk = this.stav.length;
    for (const cislo of cisla) otisk = (Math.imul(otisk, 31) + Math.round(cislo * 1000)) | 0;
    return otisk;
  }

  // ------------------------------------------------------------
  // Kresba
  // ------------------------------------------------------------

  /** @param {CanvasRenderingContext2D} ctx */
  /**
   * Šipka nad hráčem, na kterého boss právě začal mířený útok:
   * třikrát problikne (asi 1 s), pak zmizí.
   */
  vykresliCil(ctx, boss) {
    const cil = boss.cilUtoku;
    if (cil === null || cil.mrtvy || boss.porazen || !['hra', 'pauza'].includes(this.stav)) return;
    if (boss.casCile >= SIPKA_CILE.doba) return;
    // Svítí v sudých šestinách doby: svítí, zhasne, svítí, zhasne, svítí, zhasne.
    if (Math.floor(boss.casCile / (SIPKA_CILE.doba / 6)) % 2 === 1) return;
    vykresliSipkuCile(ctx, cil.x + cil.sirka / 2, cil.y - SIPKA_CILE.nadHlavou);
  }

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
    svet.boss.vykresliZaHracem(ctx, this.hraci[this.ja]); // opona Balleriny jde za mnou
    // Vlastní postava až nakonec, ať ji kamarád nezakryje.
    for (const i of [1 - this.ja, this.ja]) this.vykresliHrace(ctx, i);
    vykresliPoprediSveta(ctx, svet);
    this.vykresliCil(ctx, svet.boss);
    scenka?.vykresli(ctx);
    ctx.restore();

    // "+1" nad hlavou po poraženém bossovi (přepočet přes kameru jako v main.js).
    if (this.uzdraveni !== null && this.uzdraveni < DELKA_UZDRAVENI && this.stav !== 'prechod') {
      for (const hrac of this.uzdraveniHraci) {
        let x = hrac.x + hrac.sirka / 2;
        let y = hrac.y;
        if (kamera !== undefined) {
          x = kamera.x + (x - kamera.x) * kamera.zoom;
          y = kamera.y + (y - kamera.y) * kamera.zoom;
        }
        vykresliUzdraveni(ctx, Math.min(Math.max(x, 40), SIRKA_PLATNA - 60), y, this.uzdraveni / DELKA_UZDRAVENI, ikonaZivota(hrac));
      }
    }

    vykresliZivotyBosse(ctx, svet.boss);
    vykresliCas(ctx, svet.cas, this.obtiznost);
    this.hraci.forEach((hrac, i) => {
      const y = 62 + i * 46;
      napis(ctx, this.jmena[i], 24, y + 6, 18, BARVA_JMENA[i], 'left');
      for (let j = 0; j < HRAC.zivoty; j++) ikonaZivota(hrac)(ctx, 190 + j * 34, y, 13, j < hrac.zivoty);
    });
    if (this.stav === 'uvod' && scenka.cekaNaKlavesu && this.pripraven.some(Boolean)) {
      const chybi = this.pripraven.indexOf(false);
      const text = preloz(chybi === this.ja ? 'Čeká se na tebe' : 'Čeká se na kamaráda');
      napis(ctx, text, SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 + 100, 24, BARVY.pozadi);
    }
    if (this.stav === 'prechod') {
      const t = this.casPrechodu / DELKA_PRECHODU;
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.abs(t * 2 - 1)})`;
      ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
    }
  }

  /** Postava (bez jména – Sahur a Cappuccino se nepletou). Padlý je průhledný jako duch. */
  vykresliHrace(ctx, i) {
    const hrac = this.hraci[i];
    ctx.save();
    if (hrac.mrtvy) ctx.globalAlpha = 0.35;
    hrac.vykresli(ctx);
    ctx.restore();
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
