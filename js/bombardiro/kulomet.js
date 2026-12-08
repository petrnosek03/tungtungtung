// =============================================================
// kulomet.js – útok "kulomet": dávky nízko nad zemí
// =============================================================
// Průběh útoku (proměnná "faze"):
//   'presun' – boss přeletí HOREM na kraj arény dál od Sahura
//              (horem proto, aby do Sahura cestou nenarazil);
//              je-li mimo obrazovku (po náletu), objeví se rovnou
//              nad tím krajem a jen spadne dolů,
//   'sestup' – sletí dolů nízko nad zem; teď ho míčky trefí,
//   'davky'  – střílí dávky; každá je náhodně jednoho ze tří druhů
//              (nikdy stejného jako ta předchozí):
//                vysoká (z tlamy, dlouhá)        → Sahur se musí skrčit,
//                nízká (z věžičky pod břichem)   → Sahur musí skočit,
//                stěna (svislá řada kulek)       → jen kotoul skrz ni.
//              Před každou dávkou chvíli svítí hlaveň, ze které
//              se bude střílet – to je varování pro hráče.
//   'prehozeni' – jen v zuřivosti: po několika dávkách boss
//              vyletí nahoru, přeletí nad druhý kraj arény, chvíli
//              tam visí (varování) a pak sletí ('sestup') a střílí
//              zbytek dávek odtamtud – z opačné strany.
//   Po poslední dávce útok končí a boss zůstane dole – během pauzy
//   mezi útoky je to chvilka, kdy ho jde ještě trefit.
// =============================================================

import { BOMBARDIRO, KULOMET, SIRKA_PLATNA, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

// Zvuk varování podle druhu dávky.
const ZVUK_HLAVNE = { vysoko: 'hlavenVysoko', nizko: 'hlavenNizko', stena: 'hlavenStena' };

export class Kulomet {
  constructor() {
    this.faze = 'presun';
    this.smer = 1;          // kterým směrem střílí
    this.cilX = 0;          // kam (x) boss přeletí
    this.zbyvaDavek = 0;    // kolik dávek ještě vystřelí
    this.druhDavky = null;  // 'vysoko', 'nizko' nebo 'stena'
    this.stavDavky = null;  // 'varovani' → 'strelba' → 'pauza'
    this.cas = 0;           // časovač právě probíhající části dávky
    this.zbyvaKulek = 0;    // kolik kulek z dávky ještě vyletí
    this.vystrelenoDavek = 0; // kolik dávek už vystřelil (kvůli přehození)
    this.prehozeno = false;   // už přeletěl na druhý kraj?
  }

  /**
   * Připraví útok: vybere stranu arény dál od Sahura.
   * @param {import('./bombardiro.js').Bombardiro} boss
   * @param {object} svet
   * @param {import('../hrac.js').Hrac} hrac
   */
  zacni(boss, svet, hrac) {
    const stredHrace = hrac.x + hrac.sirka / 2;
    // Sahur vlevo → boss jde doprava, a naopak.
    this.cilX = stredHrace < SIRKA_PLATNA / 2
      ? SIRKA_PLATNA - boss.sirka - KULOMET.okraj
      : KULOMET.okraj;
    this.zbyvaDavek = KULOMET.pocetDavek[boss.vztek];
  }

  /**
   * Jeden krok útoku.
   * @returns {boolean} true = útok skončil
   */
  aktualizuj(dt, boss, svet, hrac) {
    if (this.faze === 'presun') {
      // Je boss celý mimo obrazovku? Pak ho přeneseme rovnou nad cíl.
      const mimo = boss.x + boss.sirka < 0 || boss.x > SIRKA_PLATNA || boss.y + boss.vyska < 0;
      if (mimo) {
        boss.x = this.cilX;
        boss.y = -boss.vyska - 40;
        this.faze = 'sestup';
        return false;
      }
      if (boss.letNa(this.cilX, BOMBARDIRO.klidY, KULOMET.rychlostPresunu, dt)) {
        this.faze = 'sestup';
      }
      return false;
    }

    if (this.faze === 'prehozeni') {
      // Nejdřív ROVNĚ nahoru – kdyby letěl rovnou šikmo, prolétl by
      // nízko přes arénu a narazil do Sahura. Pak nad druhý kraj
      // a chvíli tam visí.
      if (boss.y > BOMBARDIRO.klidY) {
        boss.letNa(boss.x, BOMBARDIRO.klidY, KULOMET.rychlostPresunu, dt);
      } else if (boss.letNa(this.cilX, BOMBARDIRO.klidY, KULOMET.rychlostPresunu, dt)) {
        // Visení se odpočítává, až když Sahura nic neohrožuje – jinak
        // by se musel krčit před kulkami a nestihl by utéct z místa,
        // kam boss sletí.
        const nicNeleti = !svet.strelyBosse.some(
          (strela) => strela.skodi && (strela.ohrozuje ? strela.ohrozuje(hrac) : true),
        );
        if (nicNeleti) {
          this.cas = odectiCas(this.cas, dt);
        }
        if (this.cas === 0) {
          this.faze = 'sestup';
        }
      }
      return false;
    }

    if (this.faze === 'sestup') {
      // Výška, ve které tlama míří přesně do výšky vysoké dávky.
      const cilY = KULOMET.yVysoka - boss.posunUsti('vysoko').y - boss.vyska / 2;
      boss.smer = boss.x < SIRKA_PLATNA / 2 ? 1 : -1; // čelem do arény
      this.smer = boss.smer;
      boss.houpe = false; // při střelbě se nehoupe – kulky letí přesně
      if (boss.letNa(this.cilX, cilY, KULOMET.rychlostPresunu, dt)) {
        this.faze = 'davky';
        this.zacniDavku(boss);
      }
      return false;
    }

    // faze === 'davky'
    this.aktualizujDavku(dt, boss, svet);
    if (this.faze === 'prehozeni') {
      boss.houpe = true; // při letu se zase houpe
    }
    if (this.faze === 'hotovo') {
      boss.houpe = true;
      return true;
    }
    return false;
  }

  /** Kterým směrem útočí (viz Boss.jeZaZady). */
  get smerUtoku() {
    return this.faze === 'davky' ? this.smer : 0;
  }

  /** Sahur je za zády → útok končí. */
  prerus(boss) {
    boss.varovani = null;
    boss.houpe = true;
  }

  /**
   * Začne novou dávku: vylosuje druh a rozsvítí hlaveň.
   * Nikdy ne stejný druh jako minule – losuje se jen ze zbylých.
   */
  zacniDavku(boss) {
    // Na začátku útoku je druhDavky null, takže jsou na výběr všechny tři.
    const moznosti = ['vysoko', 'nizko', 'stena'].filter((druh) => druh !== this.druhDavky);
    this.druhDavky = moznosti[Math.floor(boss.nahoda() * moznosti.length)];
    this.stavDavky = 'varovani';
    this.cas = KULOMET.varovani;
    // Boss podle toho rozsvítí tlamu, nebo věžičku (viz vykresli).
    boss.varovani = this.druhDavky;
    zahraj(ZVUK_HLAVNE[this.druhDavky], boss.x + boss.sirka / 2);
  }

  /** Jeden krok právě probíhající dávky. */
  aktualizujDavku(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);
    if (this.cas > 0) return; // ještě čekáme (varování, rozestup, pauza)

    if (this.stavDavky === 'varovani') {
      boss.varovani = null;
      this.stavDavky = 'strelba';
      // Kolik "výstřelů" dávka má. U stěny je jeden výstřel celá svislá řada.
      const pocty = {
        vysoko: KULOMET.pocetVysoka,
        nizko: KULOMET.pocetNizka,
        stena: KULOMET.sloupcuSteny[boss.vztek],
      };
      this.zbyvaKulek = pocty[this.druhDavky];
      // cas je 0 → první kulka vyletí hned v tomto kroku (níž).
    }

    if (this.stavDavky === 'strelba') {
      if (this.druhDavky === 'stena') {
        // Celá svislá řada najednou, z přední hrany bosse (u tlamy).
        const x = boss.usti('vysoko').x;
        for (let y = KULOMET.stenaOd; y <= KULOMET.stenaDo; y += KULOMET.rozestupSteny) {
          svet.strelyBosse.push(new Kulka(x, y, boss.smer));
        }
        zahraj('salva', x);
      } else {
        const usti = boss.usti(this.druhDavky);
        svet.strelyBosse.push(new Kulka(usti.x, usti.y, boss.smer));
        zahraj('vystrel', usti.x);
      }
      this.zbyvaKulek -= 1;
      if (this.zbyvaKulek > 0) {
        this.cas = KULOMET.rozestupKulek;
      } else {
        this.zbyvaDavek -= 1;
        this.stavDavky = 'pauza';
        // Po stěně a po nízké dávce se pauza prodlouží: po stěně, aby
        // se stihl "nabít" kotoul, po nízké, aby Sahur stihl dopadnout.
        let pauza = KULOMET.pauzaMeziDavkami[boss.vztek];
        if (this.druhDavky === 'stena') pauza = Math.max(pauza, KULOMET.pauzaPoStene);
        if (this.druhDavky === 'nizko') pauza = Math.max(pauza, KULOMET.pauzaPoNizke);
        this.cas = pauza;
      }
      return;
    }

    // stavDavky === 'pauza' a vypršela → přehození, další dávka, nebo konec.
    this.vystrelenoDavek += 1;
    const casPrehodit = boss.zurivy
      && !this.prehozeno
      && this.vystrelenoDavek === KULOMET.prehozeniPoDavkach
      && this.zbyvaDavek > 0;
    if (casPrehodit) {
      this.prehozeno = true;
      // Zbytek dávek vždy podle zuřivosti. Kdyby se rozzuřil až během
      // útoku, zbývala by mu z první fáze jen jedna (3-1 místo 3-3).
      this.zbyvaDavek = KULOMET.pocetDavek[boss.vztek] - this.vystrelenoDavek;
      this.faze = 'prehozeni';
      // Na opačný kraj, než je teď.
      this.cilX = this.cilX === KULOMET.okraj
        ? SIRKA_PLATNA - boss.sirka - KULOMET.okraj
        : KULOMET.okraj;
      this.cas = KULOMET.cekaniNahore;
      zahraj('prulet');
    } else if (this.zbyvaDavek > 0) {
      this.zacniDavku(boss);
    } else {
      this.faze = 'hotovo';
    }
  }
}

/** Kulka z kulometu – letí vodorovně stálou rychlostí. */
export class Kulka {
  /**
   * @param {number} x – střed
   * @param {number} y – střed
   * @param {number} smer – 1 doprava, -1 doleva
   */
  constructor(x, y, smer) {
    this.x = x;
    this.y = y;
    this.vx = smer * KULOMET.rychlostKulky;
    this.polomer = KULOMET.polomerKulky;
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    return {
      x: this.x - this.polomer,
      y: this.y - this.polomer,
      sirka: this.polomer * 2,
      vyska: this.polomer * 2,
    };
  }

  /**
   * Může kulka ještě hráče zasáhnout? Ne, pokud už ho přeletěla –
   * letí rychleji než Sahur běží i se kutálí, takže ji nedožene.
   * @param {import('../hrac.js').Hrac} hrac
   */
  ohrozuje(hrac) {
    if (this.vx < 0) return this.x + this.polomer >= hrac.x;      // letí doleva
    return this.x - this.polomer <= hrac.x + hrac.sirka;          // letí doprava
  }

  aktualizuj(dt) {
    this.x += this.vx * dt;
    if (this.x < -50 || this.x > SIRKA_PLATNA + 50) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    vykresliKulku(ctx, this.x, this.y, this.polomer, this.vx < 0 ? Math.PI : 0);
  }
}

/**
 * Kulka: mosazný náboj s ohnivou stopou, natočený ve směru letu.
 * Používá ji i rotace (rotace.js).
 */
export function vykresliKulku(ctx, x, y, r, uhel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(uhel);
  // Stopa se dozadu zužuje.
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = BARVY.plamen;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.7);
  ctx.lineTo(-r * 5, 0);
  ctx.lineTo(0, r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(-r * 1.2, -r * 0.8);
  ctx.lineTo(r * 0.2, -r * 0.8);
  ctx.quadraticCurveTo(r * 1.5, -r * 0.6, r * 1.6, 0);
  ctx.quadraticCurveTo(r * 1.5, r * 0.6, r * 0.2, r * 0.8);
  ctx.lineTo(-r * 1.2, r * 0.8);
  ctx.closePath();
  ctx.fillStyle = BARVY.naboj;
  ctx.strokeStyle = BARVY.kulka;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
