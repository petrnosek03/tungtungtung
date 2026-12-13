// =============================================================
// boss.js – společný základ všech bossů
// =============================================================
// Každý boss (Bombardiro, Patapim…) je "potomek" třídy Boss:
//   class Patapim extends Boss { … }
// Tím ZDĚDÍ všechno, co je tady – výběr útoků, vztek, zásahy –
// a sám si dopíše jen to, čím je jiný (útoky, kresba, pohyb).
// Kód, který by byl u všech bossů stejný, tak píšeme jen jednou.
//
// JAK BOSS VYBÍRÁ ÚTOKY
//   - Má "zásobu" útoků, které zrovna umí (dostupneUtoky).
//   - Střídá je v KOLECH, jako když rozdáváš zamíchané karty: v jednom
//     kole přijde každý útok jednou, v náhodném pořadí. Pak se zamíchá
//     znovu. Nové kolo začne i zuřivostí – v každé fázi se tak ukážou
//     všechny. Na přelomu kol se nevybere žádný ze dvou posledních –
//     tři útoky po sobě jsou vždy různé.
//   - Má dvě fáze: normální a ZUŘIVOU (pod polovinou životů) –
//     kratší pauzy, ostřejší a nové útoky.
//   - Drží-li Sahur nepoužité zařízení (raketu, mýdlo), boss může
//     dávat přednost útoku, při kterém jde zařízení použít – ale
//     i ten čeká, dokud byl mezi dvěma posledními
//     (utokKvuliZarizeni – každý boss si ho napíše po svém).
//
// KAŽDÝ ÚTOK je samostatný objekt se dvěma metodami:
//   zacni(boss, svet, hrac)            – připraví se
//   aktualizuj(dt, boss, svet, hrac)   – jeden krok; vrátí true = hotovo
// Potomek musí mít "tovarnu": název útoku → funkce, která ho vytvoří.
// =============================================================

import { OD_KRAJE, SIRKA_PLATNA } from './config.js';
import { odectiCas } from './casovac.js';
import { zahraj } from './zvuky.js';

/** O kolik px za středem bosse musí Sahur být, aby byl "za zády". */
const ZA_ZADY = 40;

/** Může střela ještě někoho z hráčů zranit? */
export function ohrozujeNekoho(strela, hraci) {
  if (!strela.skodi) return false;
  return !strela.ohrozuje || hraci.some((hrac) => strela.ohrozuje(hrac));
}

export class Boss {
  /**
   * @param {object} nastaveni – čísla bosse z config.js (sirka, vyska,
   *   zivoty, pauzaNaZacatku, pauzaMeziUtoky…)
   * @param {function():number} nahoda – zdroj náhody (0 až 1). Normálně
   *   Math.random; testy si sem dají vlastní, aby byl boss předvídatelný.
   */
  constructor(nastaveni, nahoda = Math.random) {
    this.nastaveni = nastaveni;
    this.sirka = nastaveni.sirka;
    this.vyska = nastaveni.vyska;
    this.x = 0;
    this.y = 0;
    this.smer = -1; // kam se dívá: -1 doleva, 1 doprava

    this.maxZivoty = nastaveni.zivoty;
    this.zivoty = nastaveni.zivoty;

    // Na koho míří právě začatý útok (jen mířené útoky, jinak null)
    // a kolik s od začátku útoku uběhlo – ve hře pro dva nad ním
    // problikne šipka. Na hru to nemá vliv, jen se to kreslí.
    this.mireneUtoky = new Set(nastaveni.mireneUtoky ?? []);
    this.cilUtoku = null;
    this.casCile = 0;

    this.utok = null;            // právě probíhající útok (objekt), nebo null
    this.nazevUtoku = null;      // jeho název, např. 'nalet'
    this.posledniUtoky = [];     // názvy dvou posledních útoků (aby se neopakovaly)
    this.uzVKole = new Set();    // které útoky už v tomto kole byly
    this.vztekKola = 0;          // ve které fázi kolo začalo
    this.casPauzy = nastaveni.pauzaNaZacatku;

    this.casZasahu = 0;        // krátké probliknutí po zásahu
    this.cas = 0;              // celkový čas – pro animace
    this.nahoda = nahoda;
    // Při jakých podílech životů spadne do arény zařízení (viz predmety.js).
    // Prázdný seznam = boss žádné zařízení nemá.
    this.prahyZarizeni = [];
    // Dotek teď nezraňuje (potomci ho vrátí na false, až se se Sahurem rozejdou).
    this.bezDoteku = false;
  }

  /** Je boss poražený? */
  get porazen() {
    return this.zivoty <= 0;
  }

  /**
   * Zuří? (druhá fáze: pod polovinou životů). Obtížnost to může změnit:
   * Lehká nikdy, Krvavý měsíc pořád (viz obtiznost.js).
   */
  get zurivy() {
    if (this.zurivost === 'nikdy') return false;
    if (this.zurivost === 'vzdy') return true;
    return this.zivoty < this.maxZivoty / 2;
  }

  /** Fáze jako číslo: 0 = normální, 1 = zuřivá (index do dvojic v config.js). */
  get vztek() {
    return this.zurivy ? 1 : 0;
  }

  /** Kolik životů zbývá jako podíl (1 = plné, 0 = poražen). */
  get podilZivotu() {
    return this.zivoty / this.maxZivoty;
  }

  /**
   * Čím jde bosse trefit míčkem. Výchozí: celý jeho obdélník.
   * Potomek může přepsat (např. ležící boss je nízký a široký).
   */
  get hitboxMicku() {
    return { x: this.x, y: this.y, sirka: this.sirka, vyska: this.vyska };
  }

  /**
   * Seznam obdélníků, jejichž dotek Sahura zraní.
   * Výchozí: celý boss. Potomek může přepsat (Patapim zraňuje jen chodidly).
   */
  get hitboxyDotyku() {
    return [this.hitboxMicku];
  }

  /** Které útoky boss zrovna umí – každý boss si napíše svoje. */
  dostupneUtoky() {
    return [];
  }

  /**
   * Má-li Sahur zařízení, může boss "nabídnout" útok, při kterém
   * se dá použít. Výchozí: nic (null). Přepisují potomci.
   * @returns {string|null} název útoku, nebo null
   */
  utokKvuliZarizeni(hrac, svet) {
    return null;
  }

  /**
   * Vybere název dalšího útoku.
   * @param {import('./hrac.js').Hrac} hrac
   * @param {object} svet
   */
  vyberUtok(hrac, svet) {
    // 1) Útok kvůli zařízení (raketa, mýdlo, mléko) – pokud nebyl
    //    mezi dvěma posledními. Jinak počká a přijde, hned jak to půjde.
    const sZarizenim = svet.hraci.find((nekdo) => nekdo.zarizeni !== null) ?? hrac;
    const kvuliZarizeni = this.utokKvuliZarizeni(sZarizenim, svet);
    if (kvuliZarizeni !== null && !this.posledniUtoky.includes(kvuliZarizeni)) {
      return kvuliZarizeni;
    }
    // 2) Náhodně z těch, které v tomto kole ještě nebyly. Když už byly
    //    všechny (nebo se právě rozzuřil), začne nové kolo.
    const dostupne = this.dostupneUtoky();
    if (this.vztekKola !== this.vztek || dostupne.every((nazev) => this.uzVKole.has(nazev))) {
      this.vztekKola = this.vztek;
      this.uzVKole.clear();
    }
    // Ani jeden ze dvou posledních (kvůli přelomu kol). Něco vždy zbude:
    // útoků je aspoň 5 a valčík, který je na začátku zuřivosti na výběr
    // jediný, předtím být nemohl.
    const moznosti = dostupne.filter(
      (nazev) => !this.uzVKole.has(nazev) && !this.posledniUtoky.includes(nazev),
    );
    // Náhodný index: nahoda() je 0 až 0,999…, krát počet možností,
    // zaokrouhleno dolů → 0 až (počet - 1).
    const index = Math.floor(this.nahoda() * moznosti.length);
    return moznosti[index];
  }

  /**
   * Jeden herní krok bosse: buď provádí útok, nebo čeká v pauze.
   * @param {number} dt
   * @param {object} svet
   * @param {import('./hrac.js').Hrac} hrac
   */
  aktualizuj(dt, svet, hrac) {
    this.cas += dt;
    this.casCile += dt;
    this.casZasahu = odectiCas(this.casZasahu, dt);

    if (this.utok !== null) {
      // --- Probíhá útok ---
      let hotovo = this.utok.aktualizuj(dt, this, svet, hrac);
      if (!hotovo && this.jeZaZady(hrac)) {
        this.utok.prerus(this);
        // Sahur je ještě napůl v něm – dotek nezraní, dokud se nerozejdou.
        this.bezDoteku = true;
        hotovo = true;
      }
      if (hotovo) {
        this.utok = null;
        this.nazevUtoku = null;
        this.casPauzy = this.nastaveni.pauzaMeziUtoky[this.vztek];
      }
      return;
    }

    // --- Pauza mezi útoky: boss se dívá na Sahura ---
    this.otocSeK(hrac);

    // Pauza běží, až když ve vzduchu není nic, co hráče ještě může
    // zranit (padající bomby, kulky, kapky…). Kouř a věci, které už
    // jsou za hráčem, nevadí. "ohrozuje" mají jen některé střely;
    // ostatní ohrožují vždy, dokud škodí.
    const nicNeleti = !svet.strelyBosse.some((strela) => ohrozujeNekoho(strela, svet.hraci));
    if (nicNeleti) {
      this.casPauzy = odectiCas(this.casPauzy, dt);
    }
    if (this.casPauzy === 0) {
      this.zacniUtok(this.vyberUtok(hrac, svet), svet, hrac);
    }
  }

  /**
   * Spustí útok podle názvu (přes "tovarnu" potomka).
   * @param {string} nazev
   */
  zacniUtok(nazev, svet, hrac) {
    // Nový útok dáme na začátek seznamu a necháme v něm jen dva.
    this.posledniUtoky = [nazev, ...this.posledniUtoky].slice(0, 2);
    this.uzVKole.add(nazev);
    this.nazevUtoku = nazev;
    this.cilUtoku = this.mireneUtoky.has(nazev) ? hrac : null;
    this.casCile = 0;
    this.utok = this.tovarna[nazev]();
    this.utok.zacni(this, svet, hrac);
  }

  /**
   * Útočí boss jedním směrem a Sahur se mu dostal za záda? Takový útok
   * se hned přeruší (a boss se k Sahurovi otočí). Týká se jen útoků,
   * které mají "smerUtoku" (-1 nebo 1; 0 = zrovna nemíří) a "prerus".
   */
  jeZaZady(hrac) {
    if (!this.utok.smerUtoku) return false;
    const odBosse = hrac.x + hrac.sirka / 2 - (this.x + this.sirka / 2);
    return odBosse * this.utok.smerUtoku < -ZA_ZADY;
  }

  /**
   * Odkud útočit jedním směrem: u zdi, nejdál OD_KRAJE od ní. Stojí-li
   * tam boss už teď, zůstane; jinak jde k bližší zdi. Musí být ale aspoň
   * "odstup" px od Sahura – když není, jde k té druhé.
   * @returns {number} x středu bosse
   */
  mistoUKraje(hrac, odstup) {
    const stred = this.x + this.sirka / 2;
    const sahur = hrac.x + hrac.sirka / 2;
    const vlevo = Math.min(stred, OD_KRAJE + this.sirka / 2);
    const vpravo = Math.max(stred, SIRKA_PLATNA - OD_KRAJE - this.sirka / 2);
    const [blizsi, druha] = stred < SIRKA_PLATNA / 2 ? [vlevo, vpravo] : [vpravo, vlevo];
    return Math.abs(sahur - blizsi) >= odstup ? blizsi : druha;
  }

  /**
   * Kresba mezi bossem a Sahurem, např. opona. Výchozí: nic.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./hrac.js').Hrac} hrac
   */
  vykresliZaHracem(ctx, hrac) {}

  /** Otočí se čelem k Sahurovi. */
  otocSeK(hrac) {
    const stredBosse = this.x + this.sirka / 2;
    const stredHrace = hrac.x + hrac.sirka / 2;
    this.smer = stredHrace < stredBosse ? -1 : 1;
  }

  /**
   * Zásah míčkem (nebo raketou, mýdlem…).
   * @param {number} poskozeni – kolik životů ubrat
   * @returns {boolean} ubralo to?
   */
  zasah(poskozeni) {
    if (this.porazen) return false;
    const bylZurivy = this.zurivy;
    this.zivoty = Math.max(0, this.zivoty - poskozeni);
    this.casZasahu = 0.06;
    if (this.zurivy && !bylZurivy && !this.porazen) zahraj('zurivost');
    return true;
  }
}
