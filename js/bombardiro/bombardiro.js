// =============================================================
// bombardiro.js – boss Bombardiro Crocodilo
// =============================================================
// Boss je krokodýl-bombardér. Mezi útoky se nikam nevrací: krátce
// se vznáší tam, kde poslední útok skončil, a další útok začne odtud.
//
// Společné věci (výběr útoků, vztek, zásahy) dědí ze třídy Boss
// (boss.js). Tady je jen to, čím je Bombardiro jiný:
//   - jeho útoky (tovarna),
//   - pravidlo RPG: dokud Sahur nevystřelí raketu, je každý druhý
//     útok nálet (jen při přeletu se dá letadlo raketou trefit),
//   - létání (letNa, houpání), sestřelení a kresba.
//
// KAŽDÝ ÚTOK je samostatný objekt (např. Nalet v nalet.js) se dvěma
// metodami:
//   zacni(boss, svet, hrac)            – připraví se
//   aktualizuj(dt, boss, svet, hrac)   – jeden krok; vrátí true = hotovo
// Díky tomu je boss sám jednoduchý a útoky se dají přidávat jako
// nové soubory, aniž bychom tenhle soubor přepisovali.
// =============================================================

import { BOMBARDIRO, RPG, BARVY } from '../config.js';
import { Boss } from '../boss.js';
import { RpgPredmet } from '../rpg.js';
import { prekryvaji } from '../kolize.js';
import { UvodBosse, PorazkaBosse } from '../scenky.js';
import { Nalet } from './nalet.js';
import { Kulomet } from './kulomet.js';
import { Stremhlav } from './stremhlav.js';
import { Sestreleni } from './sestreleni.js';
import { Mladata } from './mladata.js';
import { Rotace } from './rotace.js';

// "Továrna" na útoky: název → funkce, která vytvoří nový objekt útoku.
// Nový útok = nový řádek tady + nový soubor.
const TOVARNA_UTOKU = {
  nalet: () => new Nalet(),
  kulomet: () => new Kulomet(),
  stremhlav: () => new Stremhlav(),
  mladata: () => new Mladata(),
  rotace: () => new Rotace(),
};

// Kde jsou ústí hlavní v KRESBĚ bosse (souřadnice kresby otočené
// doprava, střed bosse = 0, 0; viz vykresli). Tlama střílí vysoko,
// věžička pod břichem nízko.
const USTI_V_KRESBE = {
  vysoko: { x: 110, y: 13 },
  nizko: { x: 72, y: 43 },
};

export class Bombardiro extends Boss {
  /**
   * @param {function():number} nahoda – zdroj náhody (0 až 1). Normálně
   *   Math.random; při testování si sem můžeme dát vlastní funkci,
   *   aby boss útočil předvídatelně.
   */
  constructor(nahoda = Math.random) {
    // super(...) zavolá konstruktor třídy Boss (společné vlastnosti).
    super(BOMBARDIRO, nahoda);
    this.jmeno = 'BOMBARDIRO CROCODILO';
    this.plneJmeno = 'Bombardiro Crocodilo'; // na konečné obrazovce
    this.prostredi = 'letiste';
    // Zařízení: při jakém podílu životů spadne do arény RPG (viz predmety.js).
    this.prahyZarizeni = RPG.prahy;
    this.tovarna = TOVARNA_UTOKU;
    this.x = BOMBARDIRO.klidX;
    this.y = BOMBARDIRO.klidY;

    this.houpe = true;     // houpe se ve vzduchu? (při střelbě ne)
    this.naklon = 0;       // náklon v radiánech (při střemhlavém pádu nosem dolů)
    this.dotekZranuje = true;  // false = sestřelený, dotyk Sahura nezraní
    this.varovani = null;  // svítící hlaveň před dávkou: 'vysoko', 'nizko', 'stena' nebo null
    this.otevreniCelisti = 0; // 0 = zavřená tlama, 1 = dokořán (cvakání ve scénce)
  }

  /**
   * Které útoky boss zrovna umí. Všechny od začátku –
   * vztek mění, JAK je dělá (víc dávek, rázové vlny, dva pády…).
   */
  dostupneUtoky() {
    return ['nalet', 'kulomet', 'stremhlav', 'mladata', 'rotace'];
  }

  /** Jeden krok: útoky (zděděné z Boss); dotek zase zraňuje, až se rozejdou. */
  aktualizuj(dt, svet, hrac) {
    super.aktualizuj(dt, svet, hrac);
    if (!prekryvaji(this.hitboxMicku, hrac)) this.bezDoteku = false;
  }

  /** Sestřelený boss Sahura dotekem nezraní (ani když mu Sahur proklouzl za záda). */
  get hitboxyDotyku() {
    return this.dotekZranuje && !this.bezDoteku ? [this.hitboxMicku] : [];
  }

  /**
   * Má-li Sahur nevystřelenou raketu, je každý druhý útok nálet –
   * jen při přeletu se dá boss raketou trefit, tak ať má hráč šanci.
   */
  utokKvuliZarizeni(hrac) {
    if (hrac.zarizeni === 'raketa' && this.posledniUtok !== 'nalet') {
      return 'nalet';
    }
    return null;
  }

  /** Úvodní scénka (kratky = při dalším pokusu jen jmenovka). */
  vytvorUvod(kratky) {
    return new UvodBosse(this, kratky);
  }

  /** Scénka porážky (spirála, pád, "tung tung tung"). */
  vytvorPorazku(hrac) {
    return new PorazkaBosse(this, hrac);
  }

  /** Vytvoří RPG, které spadne do arény (volá predmety.js). */
  vytvorPredmet(x) {
    return new RpgPredmet(x);
  }

  /** Sahur sebral RPG → hned po současném útoku přijde nálet. */
  sebranoZarizeni() {
    this.vynutUtok('nalet');
  }

  /** Měřítko kresby: kresba je navržená pro bosse širokého 220 px. */
  get meritko() {
    return this.sirka / 220;
  }

  /** O kolik px je kresba právě posunutá houpáním (nahoru/dolů). */
  get houpani() {
    return this.houpe ? Math.sin(this.cas * 5) * 5 * this.meritko : 0;
  }

  /**
   * Hitbox jen TRUPU letadla (trup + hlava), tedy toho, co je opravdu
   * nakreslené. Velký obdélník bosse (sirka × vyska) je mnohem vyšší
   * než letadlo – pro raketu by trefa "do vzduchu" pod letadlem
   * vypadala jako chyba. Čísla jsou souřadnice z kresby (viz vykresli):
   * trup jde v ose x od -104 (ocas) do 110 (čelist), v ose y od -14 do 32.
   */
  get hitboxTela() {
    const m = this.meritko;
    const stredX = this.x + this.sirka / 2;
    const stredY = this.y + this.vyska / 2 + this.houpani;
    // Při pohledu doleva (smer = -1) je kresba zrcadlená: ocas je vpravo.
    const levy = this.smer === 1 ? -104 : -110;
    return {
      x: stredX + levy * m,
      y: stredY - 14 * m,
      sirka: 214 * m,
      vyska: 46 * m,
    };
  }

  /**
   * Posun ústí hlavně od středu bosse (ve skutečných pixelech,
   * už zvětšený a otočený podle směru pohledu).
   * @param {'vysoko'|'nizko'} druh
   */
  posunUsti(druh) {
    const bod = USTI_V_KRESBE[druh];
    return { x: this.smer * bod.x * this.meritko, y: bod.y * this.meritko };
  }

  /**
   * Kde přesně ve světě je ústí hlavně – odtud vylétají kulky.
   * @param {'vysoko'|'nizko'} druh
   */
  usti(druh) {
    const posun = this.posunUsti(druh);
    return {
      x: this.x + this.sirka / 2 + posun.x,
      y: this.y + this.vyska / 2 + posun.y,
    };
  }

  /**
   * Posune bosse o jeden krok směrem k cíli stálou rychlostí.
   * @returns {boolean} true = je v cíli
   */
  letNa(cilX, cilY, rychlost, dt) {
    const dx = cilX - this.x;
    const dy = cilY - this.y;
    // Pythagorova věta: vzdálenost k cíli.
    const vzdalenost = Math.hypot(dx, dy);
    const krok = rychlost * dt;
    if (vzdalenost <= krok) {
      this.x = cilX;
      this.y = cilY;
      return true;
    }
    // dx / vzdalenost = jak velký díl kroku jde do osy X (a totéž pro Y).
    this.x += (dx / vzdalenost) * krok;
    this.y += (dy / vzdalenost) * krok;
    return false;
  }

  /**
   * Sestřelení raketou: přeruší, co boss právě dělá, a spadne na zem.
   * @param {object} svet
   */
  sestrel(svet) {
    // Značky (dopadu bomb, střemhlavu) by po přerušeném útoku zůstaly
    // viset – smažeme je. Už vypuštěné bomby a kulky letí dál.
    svet.strelyBosse = svet.strelyBosse.filter((strela) => !strela.jeZnacka);
    this.varovani = null;
    this.otevreniCelisti = 0; // přerušené mláďata: zavřít tlamu
    this.nasobicPoskozeni = 1;
    this.utok = new Sestreleni();
    this.nazevUtoku = 'sestreleni';
  }

  /**
   * Nakreslí bosse. Zatím jednoduché tvary, ať je poznat
   * letadlo s krokodýlí hlavou a kam se dívá.
   * Kreslíme ho "otočeného doprava" kolem jeho středu
   * a pro pohled doleva ho celé zrcadlíme (scale -1).
   * Čísla v kresbě jsou navržená pro bosse širokého 220 px;
   * "meritko" je zvětší na skutečnou velikost z config.js.
   * @param {CanvasRenderingContext2D} ctx
   */
  vykresli(ctx) {
    // Houpání ve vzduchu – jen vizuální (hitbox se nehýbe).
    const meritko = this.meritko;
    const houpani = this.houpani;
    const zasazen = this.casZasahu > 0;
    const telo = zasazen ? BARVY.bombardiroZasah : BARVY.bombardiro;
    const tmave = zasazen ? BARVY.bombardiroZasah : BARVY.bombardiroTmave;

    ctx.save();
    ctx.translate(this.x + this.sirka / 2, this.y + this.vyska / 2 + houpani);
    // Náklon: kladný úhel = nosem dolů. Při pohledu doleva je nos
    // vlevo, proto úhel násobíme směrem.
    ctx.rotate(this.naklon * this.smer);
    // Zvětšení + zrcadlení: smer = -1 → otočí se doleva.
    ctx.scale(this.smer * meritko, meritko);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3 / meritko; // obrys stejně silný jako u ostatních věcí

    // Ocasní ploutev (vzadu = vlevo).
    ctx.beginPath();
    ctx.moveTo(-104, 0);
    ctx.lineTo(-96, -46);
    ctx.lineTo(-66, 0);
    ctx.closePath();
    ctx.fillStyle = tmave;
    ctx.fill();
    ctx.stroke();

    // Trup.
    ctx.beginPath();
    ctx.roundRect(-104, -12, 170, 42, 20);
    ctx.fillStyle = telo;
    ctx.fill();
    ctx.stroke();

    // Křídlo s motorem a vrtulí.
    ctx.beginPath();
    ctx.roundRect(-44, 4, 92, 14, 6);
    ctx.fillStyle = tmave;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(30, 22, 10, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.bomba;
    ctx.fill();
    // Vrtule – rychle se točící elipsa (šířka se mění s časem).
    ctx.beginPath();
    ctx.ellipse(42, 22, 3, 16 * Math.abs(Math.sin(this.cas * 40)) + 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Kulometná věžička pod břichem (střílí nízké dávky).
    ctx.beginPath();
    ctx.roundRect(22, 28, 30, 14, 4);
    ctx.fillStyle = tmave;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BARVY.bomba;
    ctx.fillRect(44, USTI_V_KRESBE.nizko.y - 3, USTI_V_KRESBE.nizko.x - 44, 6);

    // Krokodýlí hlava vepředu: horní a dolní čelist.
    ctx.beginPath();
    ctx.roundRect(56, -10, 54, 22, 6);
    ctx.fillStyle = telo;
    ctx.fill();
    ctx.stroke();
    // Dolní čelist se otáčí kolem "pantu" vzadu (bod 56, 14) –
    // otevreniCelisti 1 = otevřená asi o 35°.
    ctx.save();
    ctx.translate(56, 14);
    ctx.rotate(this.otevreniCelisti * 0.6);
    ctx.beginPath();
    ctx.roundRect(0, 0, 48, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Zuby – bílé trojúhelníčky mezi čelistmi.
    ctx.fillStyle = BARVY.zuby;
    for (let zubX = 62; zubX <= 100; zubX += 8) {
      ctx.beginPath();
      ctx.moveTo(zubX, 12);
      ctx.lineTo(zubX + 4, 18);
      ctx.lineTo(zubX + 8, 12);
      ctx.closePath();
      ctx.fill();
    }

    // Oko na hlavě.
    ctx.beginPath();
    ctx.arc(68, -16, 8, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.zuby;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(71, -16, 3, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.hracObrys;
    ctx.fill();

    // Varování před dávkou: hlaveň, ze které se bude střílet, svítí
    // a pulzuje (velikost se mění podle času).
    // U stěny svítí OBĚ hlavně najednou – hráč pozná, že přijde kotoul.
    if (this.varovani !== null) {
      const body = this.varovani === 'stena'
        ? [USTI_V_KRESBE.vysoko, USTI_V_KRESBE.nizko]
        : [USTI_V_KRESBE[this.varovani]];
      for (const bod of body) {
        ctx.beginPath();
        ctx.arc(bod.x, bod.y, 9 + Math.abs(Math.sin(this.cas * 30)) * 5, 0, Math.PI * 2);
        ctx.fillStyle = BARVY.zablesk;
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
