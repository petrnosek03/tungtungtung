// =============================================================
// bombardino.js – boss Bombardino Crocodilo
// =============================================================
// Boss je krokodýl-bombardér. Mezi útoky se nikam nevrací: krátce
// se vznáší tam, kde poslední útok skončil, a další útok začne odtud.
//
// JAK SI VYBÍRÁ ÚTOKY
//   - Má "zásobu" útoků, které zrovna umí (dostupneUtoky).
//   - Z ní NÁHODNĚ vybere další útok, ale nikdy ne stejný dvakrát
//     po sobě (pokud má na výběr).
//   - Podle zbývajících životů roste "vztek" (0, 1, 2): kratší pauzy,
//     hustší bomby, později víc druhů útoků. Žádné viditelné fáze.
//   - Útok jde i "vynutit" (vynutUtok): použije se hned, jak boss
//     dokončí ten, který právě dělá. To využije RPG – po jeho sebrání
//     musí přijít nálet. Dokud Sahur raketu nevystřelí, je pak
//     nálet každý druhý útok.
//
// KAŽDÝ ÚTOK je samostatný objekt (např. Nalet v nalet.js) se dvěma
// metodami:
//   zacni(boss, svet, hrac)            – připraví se
//   aktualizuj(dt, boss, svet, hrac)   – jeden krok; vrátí true = hotovo
// Díky tomu je boss sám jednoduchý a útoky se dají přidávat jako
// nové soubory, aniž bychom tenhle soubor přepisovali.
// =============================================================

import { BOMBARDINO, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { Nalet } from './nalet.js';
import { Kulomet } from './kulomet.js';
import { Stremhlav } from './stremhlav.js';
import { Sestreleni } from './sestreleni.js';

// "Továrna" na útoky: název → funkce, která vytvoří nový objekt útoku.
// Nový útok = nový řádek tady + nový soubor.
const TOVARNA_UTOKU = {
  nalet: () => new Nalet(),
  kulomet: () => new Kulomet(),
  stremhlav: () => new Stremhlav(),
};

// Kde jsou ústí hlavní v KRESBĚ bosse (souřadnice kresby otočené
// doprava, střed bosse = 0, 0; viz vykresli). Tlama střílí vysoko,
// věžička pod břichem nízko.
const USTI_V_KRESBE = {
  vysoko: { x: 110, y: 13 },
  nizko: { x: 72, y: 43 },
};

export class Bombardino {
  /**
   * @param {function():number} nahoda – zdroj náhody (0 až 1). Normálně
   *   Math.random; při testování si sem můžeme dát vlastní funkci,
   *   aby boss útočil předvídatelně.
   */
  constructor(nahoda = Math.random) {
    this.sirka = BOMBARDINO.sirka;
    this.vyska = BOMBARDINO.vyska;
    this.x = BOMBARDINO.klidX;
    this.y = BOMBARDINO.klidY;
    this.smer = -1; // kam se dívá (a letí): -1 doleva, 1 doprava

    this.maxZivoty = BOMBARDINO.zivoty;
    this.zivoty = BOMBARDINO.zivoty;

    this.utok = null;            // právě probíhající útok (objekt), nebo null
    this.nazevUtoku = null;      // jeho název, např. 'nalet'
    this.posledniUtok = null;    // název minulého útoku (aby se neopakoval)
    this.vynucenyUtok = null;    // název útoku, který musí přijít jako další
    this.casPauzy = BOMBARDINO.pauzaNaZacatku;

    this.houpe = true;     // houpe se ve vzduchu? (při střelbě ne)
    this.naklon = 0;       // náklon v radiánech (při střemhlavém pádu nosem dolů)
    this.nasobicPoskozeni = 1; // > 1 = právě je zranitelnější (leží na zemi)
    this.dotekZranuje = true;  // false = sestřelený, dotyk Sahura nezraní
    this.varovani = null;  // svítící hlaveň před dávkou: 'vysoko', 'nizko', 'stena' nebo null

    this.otevreniCelisti = 0; // 0 = zavřená tlama, 1 = dokořán (cvakání ve scénce)
    this.casZasahu = 0; // krátké probliknutí po zásahu
    this.cas = 0;       // celkový čas – pro houpání ve vzduchu
    this.nahoda = nahoda;
  }

  /** Je boss poražený? */
  get porazen() {
    return this.zivoty <= 0;
  }

  /**
   * "Vztek" podle zbývajících životů:
   *   0 = víc než 2/3 životů, 1 = 1/3 až 2/3, 2 = méně než 1/3.
   */
  get vztek() {
    const podil = this.zivoty / this.maxZivoty;
    if (podil > 2 / 3) return 0;
    if (podil > 1 / 3) return 1;
    return 2;
  }

  /**
   * Které útoky boss zrovna umí. Zatím všechny od začátku –
   * vztek mění, JAK je dělá (víc dávek, rázové vlny, dva pády…).
   */
  dostupneUtoky() {
    return ['nalet', 'kulomet', 'stremhlav'];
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
   * Vybere název dalšího útoku.
   * @param {import('../hrac.js').Hrac} hrac
   */
  vyberUtok(hrac) {
    // Vynucený útok má přednost.
    if (this.vynucenyUtok !== null) {
      const nazev = this.vynucenyUtok;
      this.vynucenyUtok = null;
      return nazev;
    }
    // Má-li Sahur nevystřelenou raketu, je každý druhý útok nálet –
    // jen při přeletu se dá boss raketou trefit, tak ať má hráč šanci.
    if (hrac.maRaketu && this.posledniUtok !== 'nalet') {
      return 'nalet';
    }
    let moznosti = this.dostupneUtoky();
    // Neopakovat stejný útok dvakrát po sobě – pokud je z čeho vybírat.
    if (moznosti.length > 1) {
      moznosti = moznosti.filter((nazev) => nazev !== this.posledniUtok);
    }
    // Náhodný index: nahoda() je 0 až 0,999…, krát počet možností,
    // zaokrouhleno dolů → 0 až (počet - 1).
    const index = Math.floor(this.nahoda() * moznosti.length);
    return moznosti[index];
  }

  /**
   * Zařídí, že další útok bude tenhle – jakmile boss dokončí
   * ten současný (pokud nějaký dělá).
   * @param {string} nazev – např. 'nalet'
   */
  vynutUtok(nazev) {
    this.vynucenyUtok = nazev;
  }

  /**
   * Jeden herní krok bosse.
   * @param {number} dt
   * @param {object} svet
   * @param {import('../hrac.js').Hrac} hrac
   */
  aktualizuj(dt, svet, hrac) {
    this.cas += dt;
    this.casZasahu = odectiCas(this.casZasahu, dt);

    if (this.utok !== null) {
      // --- Probíhá útok ---
      const hotovo = this.utok.aktualizuj(dt, this, svet, hrac);
      if (hotovo) {
        this.posledniUtok = this.nazevUtoku;
        this.utok = null;
        this.nazevUtoku = null;
        this.casPauzy = BOMBARDINO.pauzaMeziUtoky[this.vztek];
      }
    } else {
      // --- Pauza mezi útoky: vznáší se na místě a kouká na hráče ---
      const stredBosse = this.x + this.sirka / 2;
      const stredHrace = hrac.x + hrac.sirka / 2;
      this.smer = stredHrace < stredBosse ? -1 : 1;

      // Pauza běží, až když ve vzduchu není nic, co hráče ještě může
      // zranit (padající bomby, kulky, které ho ještě nepřeletěly).
      // Kouř po výbuchu a kulky, které už jsou za hráčem, nevadí.
      // "ohrozuje" mají jen některé střely (kulky); ostatní ohrožují vždy.
      const nicNeleti = !svet.strelyBosse.some(
        (strela) => strela.skodi && (strela.ohrozuje ? strela.ohrozuje(hrac) : true),
      );
      if (nicNeleti) {
        this.casPauzy = odectiCas(this.casPauzy, dt);
      }
      if (this.casPauzy === 0) {
        this.nazevUtoku = this.vyberUtok(hrac);
        this.utok = TOVARNA_UTOKU[this.nazevUtoku]();
        this.utok.zacni(this, svet, hrac);
      }
    }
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
   * Zásah míčkem nebo raketou.
   * @param {number} poskozeni – kolik životů ubrat
   * @param {boolean} [nasobit] – použít násobič (leží-li boss na zemi)?
   *   Raketa ho nepoužívá – ubere vždy přesně čtvrtinu.
   */
  zasah(poskozeni, nasobit = true) {
    if (this.porazen) return;
    const nasobic = nasobit ? this.nasobicPoskozeni : 1;
    this.zivoty = Math.max(0, this.zivoty - poskozeni * nasobic);
    this.casZasahu = 0.06;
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
    const telo = zasazen ? BARVY.bombardinoZasah : BARVY.bombardino;
    const tmave = zasazen ? BARVY.bombardinoZasah : BARVY.bombardinoTmave;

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
