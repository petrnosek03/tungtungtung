// =============================================================
// patapim.js – boss Brr Brr Patapim (lesní obr) (útoky jsou v souborech vedle)
// =============================================================
// Obrovský, trochu nemotorný, ale silný lesní obr s velkými chodidly.
// Společné věci (výběr útoků, vztek, zásahy) dědí ze třídy Boss.
// Tady je jen to, čím je jiný:
//   - zraňují jen jeho CHODIDLA (hitboxyDotyku) – tělo je vysoko
//     a mezi nohama se dá proběhnout,
//   - útoky (tovarna) jsou v zuřivosti těžší,
//   - zařízení je mýdlo: dokud leží na zemi, je každý druhý útok
//     přeběh; šlápne-li na něj, uklouzne (uklouznuti.js),
//   - kresba (kresba.js, pohyb.js): útoky ji ovládají přes
//     "animační" vlastnosti (drep, mezera, naklon, ruka, zvednutiNohy…).
//
// Souřadnice: x, y je levý horní roh obdélníku sirka × vyska, jako
// u všech objektů. Kreslí se ale od STŘEDU MEZI CHODIDLY u země
// (stredX, spodek) – kolem tohoto bodu se obr i otáčí, když padá.
// =============================================================

import { PATAPIM, MYDLO, POVODEN, UKLOUZNUTI, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { Boss } from '../boss.js';
import { prekryvaji } from '../kolize.js';
import { odectiCas } from '../casovac.js';
import { MydloPredmet } from './mydlo.js';
import { UvodPatapima, PorazkaPatapima } from './scenky.js';
import { Seskok } from './seskok.js';
import { Prebeh } from './prebeh.js';
import { Plac } from './plac.js';
import { Sisky } from './sisky.js';
import { Koreny } from './koreny.js';
import { Kamen } from './kamen.js';
import { Povoden } from './povoden.js';
import { Uklouznuti } from './uklouznuti.js';
import { Pohyb } from './pohyb.js';
import { vykresliObra } from './kresba.js';

// "Továrna" na útoky: název → funkce, která vytvoří nový objekt útoku.
const TOVARNA_UTOKU = {
  seskok: () => new Seskok(),
  prebeh: () => new Prebeh(),
  plac: () => new Plac(),
  sisky: () => new Sisky(),
  koreny: () => new Koreny(),
  kamen: () => new Kamen(),
  povoden: () => new Povoden(),
};

/** s – jak dlouho se vodní bublina vlní po nárazu míčku. */
const ODRAZ_BUBLINY = 0.25;

export class Patapim extends Boss {
  /** @param {function():number} nahoda – zdroj náhody (viz Boss) */
  constructor(nahoda = Math.random) {
    super(PATAPIM, nahoda);
    this.jmeno = 'BRR BRR PATAPIM';
    this.plneJmeno = 'Brr Brr Patapim'; // na konečné obrazovce
    this.prostredi = 'les';
    this.pohyb = new Pohyb(); // houpání nosu, ruce… (jen kresba)
    // Povodeň (voda + klády) přijde nejvýš jednou za fázi: jednou nad
    // polovinou životů a jednou pod ní – a nikdy ne krátce po sobě.
    this.povodenNad = false;
    this.povodenPod = false;
    this.utokuOdPovodne = Infinity; // ještě žádná nebyla
    // Při povodni ho chrání vodní bublina (viz zasah) – tohle je jen kresba:
    this.bublinaVody = 0;   // 0 = není, 1 = celá
    this.casOdrazu = 0;     // s – bublina se po míčku zavlní
    this.prahyZarizeni = MYDLO.prahy;
    this.tovarna = TOVARNA_UTOKU;
    this.x = PATAPIM.startX;
    this.y = UROVEN_PODLAHY - PATAPIM.vyska;
    // Smí právě uklouznout na mýdle? Nastavují útoky (přeběh, dopad
    // seskoku) – každý krok znovu, viz aktualizuj.
    this.muzeUklouznout = false;
    this.postoj();
  }

  /**
   * Vrátí všechny "animační" vlastnosti do klidového postoje.
   * Útoky je během svého průběhu mění; kresba podle nich obra kreslí.
   */
  postoj() {
    this.drep = 0;          // 0 = stojí rovně, 1 = hluboký podřep
    this.mezera = PATAPIM.mezeraChodidel; // px mezi chodidly
    this.naklon = 0;        // otočení kolem bodu mezi chodidly (rad); ±π/2 = leží
    this.lezi = false;      // leží na zádech (po uklouznutí, po porážce)
    this.ruka = null;       // zvednutá ruka: {strana: -1|1, zvednuti: 0–1}
    this.zvednutiNohy = null; // zvednutá noha: {strana: -1|1, vyska: px, posun: px}
    this.propadnuti = 0;    // px – jak hluboko se po porážce propadl do země
    this.zaseknuti = 0;     // px – jak hluboko trčí chodidla v zemi
    this.chveni = 0;        // px – třesení (úvod, vzlykání)
    this.brek = 0;          // 0 = nebrečí, 1 = natahuje, 2 = stříkají mu slzy
    this.kolebani = 0;      // -1 až 1 – kolébání při běhu
    this.omameny = false;   // hvězdičky kolem hlavy (po nárazu)
    this.bublina = null;    // znaky v bublině nad hlavou ("!!", "?!")
  }

  /** Každý útok začíná z klidového postoje (nic nezůstane z minulého). */
  zacniUtok(nazev, svet, hrac) {
    this.postoj();
    this.utokuOdPovodne++;
    if (nazev === 'povoden') {
      this.utokuOdPovodne = 0;
      if (this.zurivy) this.povodenPod = true;
      else this.povodenNad = true;
    }
    super.zacniUtok(nazev, svet, hrac);
  }

  /** Které útoky umí (povodeň jen někdy – viz konstruktor). */
  dostupneUtoky() {
    const uzBylaPovoden = this.zurivy ? this.povodenPod : this.povodenNad;
    if (uzBylaPovoden || this.utokuOdPovodne < POVODEN.odstup) {
      return PATAPIM.utoky[this.vztek].filter((nazev) => nazev !== 'povoden');
    }
    return PATAPIM.utoky[this.vztek];
  }

  /** Střed mezi chodidly (vodorovně). */
  get stredX() {
    return this.x + this.sirka / 2;
  }

  /** Spodní hrana (chodidla). */
  get spodek() {
    return this.y + this.vyska;
  }

  /** Postaví obra středem mezi chodidly na danou x (a na zem). */
  postavNa(stredX) {
    this.x = stredX - this.sirka / 2;
    this.y = UROVEN_PODLAHY - this.vyska;
  }

  /**
   * Jeden krok běhu ke zdi (před kameny a kořeny).
   * @param {number} cilX – kde má stát jeho střed
   * @returns {boolean} true = už je tam
   */
  dobehniKeZdi(cilX, dt) {
    const zbyva = cilX - this.stredX;
    const krok = Math.min(Math.abs(zbyva), PATAPIM.rychlostPosunu * dt);
    this.postavNa(this.stredX + Math.sign(zbyva) * krok);
    const jeTam = krok === Math.abs(zbyva);
    this.kolebani = jeTam ? 0 : Math.sin(this.cas * 25);
    return jeTam;
  }

  /** Jak široko sahají chodidla (od levého kraje levého po pravý kraj pravého). */
  get rozpetiChodidel() {
    return 2 * PATAPIM.sirkaChodidla + this.mezera;
  }

  /**
   * Obdélníky obou chodidel [levé, pravé] – přesně tam, kde jsou
   * nakreslená (zvednutá noha je výš, zaseknutá trčí v zemi).
   */
  get chodidla() {
    const sirka = PATAPIM.sirkaChodidla;
    const vyska = PATAPIM.vyskaChodidla - this.zaseknuti;
    const y = this.spodek - vyska;
    const chodidla = [
      { x: this.stredX - this.mezera / 2 - sirka, y, sirka, vyska, strana: -1 },
      { x: this.stredX + this.mezera / 2, y, sirka, vyska, strana: 1 },
    ];
    if (this.zvednutiNohy !== null) {
      const noha = chodidla[this.zvednutiNohy.strana === -1 ? 0 : 1];
      noha.y -= this.zvednutiNohy.vyska;
      noha.x += this.zvednutiNohy.posun;
    }
    return chodidla;
  }

  /**
   * Zraňují jen chodidla – a jen když obr stojí rovně. Padá-li nebo
   * leží (naklon), jsou chodidla ve vzduchu a nezraňují.
   * Při povodni taky ne – Sahur musí doběhnout ke kmeni, i když
   * obr stojí blízko (jinak by do něj cestou vběhl). Ani když před
   * kameny nebo kořeny běží ke zdi (bezDoteku) – dokud se se Sahurem nerozejdou.
   */
  get hitboxyDotyku() {
    if (this.lezi || this.naklon !== 0 || this.bezDoteku || this.nazevUtoku === 'povoden') return [];
    return this.chodidla;
  }

  /** Při povodni je nezranitelný: míček se rozbije o vodní bublinu. */
  zasah(poskozeni) {
    if (this.nazevUtoku === 'povoden') {
      this.casOdrazu = ODRAZ_BUBLINY;
      return false;
    }
    return super.zasah(poskozeni);
  }

  /**
   * Čím jde obra trefit míčkem: ve stoje celý obdélník, vleže
   * nízký široký obdélník (tělo leží na zemi).
   */
  get hitboxMicku() {
    if (!this.lezi) {
      return { x: this.x, y: this.y, sirka: this.sirka, vyska: this.vyska };
    }
    // Leží: tělo jde od chodidel (stredX) na stranu, kam padl.
    const delka = this.vyska;
    const x = this.naklon > 0 ? this.stredX : this.stredX - delka;
    return { x, y: UROVEN_PODLAHY - 260, sirka: delka, vyska: 260 };
  }

  /**
   * Leží-li na zemi mýdlo, je každý třetí útok přeběh – při něm
   * obr na mýdlo určitě šlápne (dupe přes celou arénu).
   */
  utokKvuliZarizeni(hrac, svet) {
    return svet.mydlo !== null ? 'prebeh' : null;
  }

  /** Vytvoří mýdlo, které spadne do arény (volá predmety.js). */
  vytvorPredmet(x) {
    return new MydloPredmet(x);
  }

  vytvorUvod(kratky) {
    return new UvodPatapima(this, kratky);
  }

  vytvorPorazku(hrac) {
    this.bublinaVody = 0; // kdyby zrovna mizela
    return new PorazkaPatapima(this, hrac);
  }

  /**
   * Jeden krok: útoky (zděděné z Boss) + kontrola mýdla.
   */
  aktualizuj(dt, svet, hrac) {
    // Útok si "muzeUklouznout" nastaví sám v každém kroku, kdy na
    // mýdlo šlápnout jde (běh, dopad). Jinak je false.
    this.muzeUklouznout = false;
    super.aktualizuj(dt, svet, hrac);
    // Vodní bublina: rychle naroste a po povodni zase zmizí.
    this.casOdrazu = odectiCas(this.casOdrazu, dt);
    const zmena = this.nazevUtoku === 'povoden' ? dt : -dt;
    this.bublinaVody = Math.min(Math.max(this.bublinaVody + zmena * 5, 0), 1);
    // Běží-li ke zdi (před kameny a kořeny), nebo je povodeň (kmen Sahura klidně
    // donese až k němu), nezraní, dokud se nerozejdou.
    if (this.nazevUtoku === 'povoden' || this.utok?.faze === 'posun') this.bezDoteku = true;
    else if (!this.chodidla.some((chodidlo) => svet.hraci.some((nekdo) => prekryvaji(chodidlo, nekdo)))) this.bezDoteku = false;

    const mydlo = svet.mydlo;
    if (mydlo !== null && mydlo.naZemi && this.muzeUklouznout
      && this.chodidla.some((chodidlo) => prekryvaji(chodidlo, mydlo))) {
      svet.mydlo = null;
      this.uklouzni(svet);
    }
  }

  /**
   * Šlápl na mýdlo: přeruší útok, ubere si desetinu životů a padne.
   * Jede-li zrovna (přeběh), ještě kus ujede po mýdle.
   */
  uklouzni(svet) {
    // Značky přerušeného útoku (stín seskoku…) by visely – smažeme je.
    svet.strelyBosse = svet.strelyBosse.filter((strela) => !strela.jeZnacka);
    const rychlost = this.nazevUtoku === 'prebeh' ? this.utok.rychlost : 0;
    const smer = this.nazevUtoku === 'prebeh' ? this.utok.smer : this.smer;
    this.zasah(this.maxZivoty * UKLOUZNUTI.podilPoskozeni);
    this.postoj();
    this.mezera = PATAPIM.mezeraChodidel;
    this.nazevUtoku = 'uklouznuti';
    this.utok = new Uklouznuti(smer, rychlost);
    this.utok.zacni(this, svet);
  }

  /**
   * Hlídá, aby chodidla nevyjela z arény (při dané mezeře).
   * @param {number} stredX – kam by chtěl
   * @param {number} [odZdi] – kolik px nechat u zdi
   */
  omezStred(stredX, odZdi = 0) {
    const pul = this.rozpetiChodidel / 2 + odZdi;
    return Math.min(Math.max(stredX, pul), SIRKA_PLATNA - pul);
  }

  // ------------------------------------------------------------
  // Kresba
  // ------------------------------------------------------------

  /** Obr (kresba.js), vodní bublina a text nad hlavou. */
  vykresli(ctx) {
    this.pohyb.posun(this);
    vykresliObra(ctx, this);
    if (this.bublinaVody > 0) this.vykresliBublinuVody(ctx);

    // Bublina s textem nad hlavou – kreslí se bez otočení (čitelná).
    if (this.bublina !== null) {
      ctx.save();
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = BARVY.text;
      // Nad tělem: ve stoje nad hlavou, vleže nad ležícím tělem.
      const telo = this.hitboxMicku;
      const x = telo.x + telo.sirka / 2 + Math.sin(this.cas * 50) * 3;
      ctx.fillText(this.bublina, x, telo.y - (this.lezi ? 30 : 50) + (this.lezi ? 0 : this.drep * 50));
      ctx.restore();
    }
  }

  /** Vodní bublina kolem obra = "teď mi nic neuděláš". */
  vykresliBublinuVody(ctx) {
    const odraz = this.casOdrazu / ODRAZ_BUBLINY; // 1 → 0 po nárazu míčku
    const vlna = Math.sin(this.cas * 5) * 4 + Math.sin(this.cas * 45) * 9 * odraz;
    const velikost = 0.8 + 0.2 * this.bublinaVody;
    ctx.save();
    ctx.globalAlpha = this.bublinaVody;
    ctx.translate(this.stredX, this.spodek - 228);
    ctx.scale(velikost, velikost);
    ctx.beginPath();
    ctx.ellipse(0, 0, 205 + vlna, 252 - vlna, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(120, 195, 235, ${0.28 + 0.3 * odraz})`;
    ctx.fill();
    ctx.lineWidth = 6 + 4 * odraz;
    ctx.strokeStyle = BARVY.vodaOkraj;
    ctx.stroke();
    // Odlesky: oblouk vlevo nahoře a tečka pod ním.
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 178, 224, 0, Math.PI * 1.14, Math.PI * 1.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 178, 224, 0, Math.PI * 1.07, Math.PI * 1.08);
    ctx.stroke();
    ctx.restore();
  }
}
