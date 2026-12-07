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

import { BOMBARDIRO, RPG, UROVEN_PODLAHY, BARVY } from '../config.js';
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
import { Pohyb } from './pohyb.js';
import { vykresliBombardira } from './kresba.js';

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
    this.pohled = { x: 1, y: 0.5 }; // kam kouká oko (x dopředu, y dolů; -1 až 1)
    this.prevaleni = 0;        // ve vývrtce po porážce: otočení kolem své osy (rad)
    this.rozpad = null;        // po výbuchu: dvě půlky letadla (rozpad.js)
    this.pohyb = new Pohyb();  // plynulé animace, kouř, nábojnice… (jen pro oko)
  }

  /**
   * Které útoky boss zrovna umí. Všechny od začátku –
   * zuřivost mění, JAK je dělá (víc dávek, rázové vlny…).
   */
  dostupneUtoky() {
    return ['nalet', 'kulomet', 'stremhlav', 'mladata', 'rotace'];
  }

  /** Jeden krok: útoky (zděděné z Boss); dotek zase zraňuje, až se rozejdou. */
  aktualizuj(dt, svet, hrac) {
    super.aktualizuj(dt, svet, hrac);
    if (!prekryvaji(this.hitboxMicku, hrac)) this.bezDoteku = false;
    // Oko sleduje Sahura.
    const dx = (hrac.x + hrac.sirka / 2 - this.x - this.sirka / 2) * this.smer;
    const dy = hrac.y - this.y;
    const d = Math.hypot(dx, dy) || 1;
    this.pohled = { x: dx / d, y: dy / d };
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
    this.utok = new Sestreleni();
    this.nazevUtoku = 'sestreleni';
  }

  /**
   * Nakreslí bosse: stín, kouř a čáry za ním, letadlo, svítící hlavně
   * a nakonec nábojnice a prach před ním. Samotné letadlo je v kresba.js,
   * jeho plynulé pohyby v pohyb.js.
   * @param {CanvasRenderingContext2D} ctx
   */
  vykresli(ctx) {
    const pohyb = this.pohyb;
    pohyb.posun(this);
    if (this.rozpad !== null) {
      this.rozpad.vykresli(ctx, this);
      return;
    }
    const meritko = this.meritko;
    const stredX = this.x + this.sirka / 2;
    const stredY = this.y + this.vyska / 2 + this.houpani;

    // Stín na zemi: čím výš letí, tím je menší a slabší.
    const vyska = Math.max(UROVEN_PODLAHY - this.y - this.vyska, 0);
    ctx.save();
    ctx.globalAlpha = Math.max(0.28 - vyska / 2400, 0.06);
    ctx.fillStyle = BARVY.hracObrys;
    ctx.beginPath();
    ctx.ellipse(stredX, UROVEN_PODLAHY + 6, Math.max(160 - vyska * 0.15, 70), 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    pohyb.vykresliVzadu(ctx);

    ctx.save();
    ctx.translate(stredX - this.smer * pohyb.zpetnyRaz * 8, stredY);
    // Náklon: kladný úhel = nosem dolů. Při pohledu doleva je nos
    // vlevo, proto úhel násobíme směrem.
    ctx.rotate(pohyb.naklon * this.smer);
    // Zvětšení + zrcadlení (smer = -1 → otočí se doleva). Převalení:
    // svislé měřítko podle cos úhlu, letadlo se tak překlopí břichem nahoru.
    const prevraceni = Math.cos(pohyb.prevalovani);
    const sy = (prevraceni < 0 ? -1 : 1) * Math.max(Math.abs(prevraceni), this.porazen ? 0.5 : 0.2);
    ctx.scale(this.smer * meritko, meritko * sy);
    vykresliBombardira(ctx, {
      cas: this.cas,
      linka: 3 / meritko, // obrys stejně silný jako u ostatních věcí
      celist: pohyb.celist,
      vrtule: pohyb.vrtule,
      pohled: this.pohled,
      vyraz: pohyb.vyraz,
      zasazen: this.casZasahu > 0,
      bomba: pohyb.bomba,
    });
    this.vykresliHlavne(ctx);
    ctx.restore();

    pohyb.vykresliVpredu(ctx, this);
  }

  /**
   * Varování před dávkou: hlaveň, ze které se bude střílet, svítí
   * a pulzuje. U stěny svítí OBĚ – hráč pozná, že přijde kotoul.
   * Při výstřelu z ní šlehne plamen.
   */
  vykresliHlavne(ctx) {
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3 / this.meritko;
    ctx.lineJoin = 'round';
    const usti = (druh) => (druh === 'stena' ? [USTI_V_KRESBE.vysoko, USTI_V_KRESBE.nizko] : [USTI_V_KRESBE[druh]]);
    if (this.varovani !== null) {
      for (const bod of usti(this.varovani)) {
        const r = 9 + Math.abs(Math.sin(this.cas * 30)) * 5;
        ctx.fillStyle = BARVY.zablesk;
        hvezda(ctx, bod.x, bod.y, r * 1.35, r * 0.8, this.cas * 4);
      }
    } else if (this.pohyb.zpetnyRaz > 0.35 && this.utok instanceof Kulomet) {
      for (const bod of usti(this.utok.druhDavky)) {
        ctx.fillStyle = BARVY.plamen;
        hvezda(ctx, bod.x + 8, bod.y, 15 * this.pohyb.zpetnyRaz, 7 * this.pohyb.zpetnyRaz, this.cas * 50);
      }
    }
  }
}

/** Hvězda s osmi cípy (záblesk u hlavně). */
function hvezda(ctx, x, y, vnejsi, vnitrni, uhel) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? vnejsi : vnitrni;
    const u = uhel + (i * Math.PI) / 8;
    ctx.lineTo(x + Math.cos(u) * r, y + Math.sin(u) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
