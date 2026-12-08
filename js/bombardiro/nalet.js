// =============================================================
// nalet.js – útok "nálet": přelet horem obrazovky se shazováním bomb
// =============================================================
// Průběh útoku má dvě části (proměnná "faze"):
//   'odlet'  – boss vyletí nahoru z obrazovky,
//   'prelet' – vletí z boku (náhodně zleva, nebo zprava) a letí
//              horem přes celou obrazovku; nad předem spočítanými
//              místy pouští bomby. Jakmile zmizí za druhým okrajem:
//                - zbývá-li další přelet (NALET.pocetPreletu), chvilku
//                  počká mimo obrazovku (NALET.otoceni), otočí se
//                  a letí zpátky; bomby teď padají o půl rozestupu
//                  vedle, tedy přesně do mezer z minulého přeletu,
//                - jinak útok končí – boss zůstane mimo obrazovku a další
//                  útok začne odtamtud (nevrací se zbytečně na místo).
//
// Kam bomby padnou, se spočítá vždy na začátku přeletu (rozestup +
// posun). Díky tomu můžeme kousek PŘED letadlem ukazovat na zemi
// značky, kam bomby spadnou – hráč má čas uhnout.
// =============================================================

import { NALET, BOMBA, SIRKA_PLATNA } from '../config.js';
import { Bomba, Znacka } from './bomba.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

export class Nalet {
  constructor() {
    this.faze = 'odlet';
    this.smerPreletu = -1; // -1 = letí zprava doleva, 1 = zleva doprava
    this.mistaBomb = [];   // x-ové souřadnice, kde se pustí bomby (v pořadí přeletu)
    this.dalsiBomba = 0;   // index další bomby v mistaBomb
    this.znacky = [];      // už ukázané značky (stejné pořadí jako mistaBomb)
    this.zbyvaPreletu = 0; // kolik přeletů ještě přijde po tom současném
    this.rozestup = 0;     // px mezi bombami
    this.posun = 0;        // x první bomby zleva (0 až rozestup)
    this.casOtoceni = 0;   // > 0 = boss čeká mimo obrazovku na další přelet
  }

  /**
   * Připraví útok: vylosuje směr, počet přeletů a místa pro bomby.
   * @param {import('./bombardiro.js').Bombardiro} boss
   */
  zacni(boss) {
    this.smerPreletu = boss.nahoda() < 0.5 ? -1 : 1;
    // Počet přeletů podle fáze; ten první začíná teď, proto - 1.
    this.zbyvaPreletu = NALET.pocetPreletu[boss.vztek] - 1;

    // V zuřivosti padají bomby hustěji.
    this.rozestup = NALET.rozestupBomb - boss.vztek * NALET.zuzeniRozestupu;
    // Náhodný posun první bomby (0 až rozestup), aby bomby nepadaly
    // pokaždé na stejná místa – jinak by se dalo stát pořád v jedné mezeře.
    this.posun = boss.nahoda() * this.rozestup;
    this.naplanujBomby();
    zahraj('sirena');
  }

  /**
   * Spočítá místa bomb pro jeden přelet (podle rozestupu, posunu
   * a směru) a vynuluje bomby i značky z minulého přeletu.
   */
  naplanujBomby() {
    this.mistaBomb = [];
    // Začínáme o jednu bombu před levým krajem a končíme až za pravým:
    // i výbuch bomby za krajem může dosáhnout do rohu.
    const dosah = BOMBA.sirkaVybuchu / 2;
    for (let x = this.posun - this.rozestup; x < SIRKA_PLATNA + dosah; x += this.rozestup) {
      if (x <= -dosah) continue; // do arény by nedosáhla
      // Bombu daleko za krajem přisuneme, ať je její značka v rohu vidět.
      this.mistaBomb.push(Math.min(Math.max(x, -NALET.zaKrajem), SIRKA_PLATNA + NALET.zaKrajem));
    }
    // Když letí zprava doleva, potkává místa od největšího x.
    if (this.smerPreletu === -1) {
      this.mistaBomb.reverse();
    }
    this.dalsiBomba = 0;
    this.znacky = [];
  }

  /**
   * Jeden krok útoku.
   * @returns {boolean} true = útok skončil
   */
  aktualizuj(dt, boss, svet) {
    // Výška, ve které je boss celý nad horním okrajem obrazovky.
    const nadObrazovkou = -boss.vyska - 40;

    if (this.faze === 'odlet') {
      // Vyletí rovně nahoru.
      const venku = boss.letNa(boss.x, nadObrazovkou, NALET.rychlostOdletu, dt);
      if (venku) {
        // Mimo obrazovku ho "přeneseme" na startovní stranu přeletu.
        // – tak daleko, aby i značka v rohu svítila celý "predstihZnacky".
        const odKraje = NALET.zaKrajem + NALET.rychlost * NALET.predstihZnacky;
        boss.x = (this.smerPreletu === -1 ? SIRKA_PLATNA + odKraje : -odKraje) - boss.sirka / 2;
        boss.y = NALET.vyska;
        boss.smer = this.smerPreletu;
        this.faze = 'prelet';
      }
      return false;
    }

    if (this.faze === 'prelet') {
      // Čekání mimo obrazovku před dalším přeletem.
      if (this.casOtoceni > 0) {
        this.casOtoceni = odectiCas(this.casOtoceni, dt);
        return false;
      }
      boss.x += this.smerPreletu * NALET.rychlost * dt;

      // Bomby: pustíme všechny, nad jejichž místem boss právě je
      // nebo které už přeletěl (střed bosse "překročil" místo).
      const stred = boss.x + boss.sirka / 2;

      // Značky: ukážeme každou, ke které letadlo doletí do
      // "predstihZnacky" sekund (dráha = rychlost × čas).
      const dosahZnacek = NALET.rychlost * NALET.predstihZnacky;
      while (this.znacky.length < this.mistaBomb.length) {
        const misto = this.mistaBomb[this.znacky.length];
        // Kolik px ještě zbývá, než bude letadlo nad místem.
        const zbyva = (misto - stred) * this.smerPreletu;
        if (zbyva > dosahZnacek) break;
        const znacka = new Znacka(misto, svet, NALET.predstihZnacky);
        this.znacky.push(znacka);
        svet.strelyBosse.push(znacka);
        zahraj('hvizd', misto);
      }

      while (this.dalsiBomba < this.mistaBomb.length) {
        const misto = this.mistaBomb[this.dalsiBomba];
        const prekrocil = this.smerPreletu === -1 ? stred <= misto : stred >= misto;
        if (!prekrocil) break;
        svet.strelyBosse.push(new Bomba(misto, boss.y + boss.vyska, svet));
        // Bomba padá – značku zhasneme, dál varuje stín pod bombou.
        this.znacky[this.dalsiBomba].zivy = false;
        this.dalsiBomba += 1;
      }

      // Konec přeletu: boss celý zmizel za druhým okrajem.
      const zmizel = this.smerPreletu === -1 ? boss.x + boss.sirka < -20 : boss.x > SIRKA_PLATNA + 20;
      if (!zmizel) return false;
      if (this.zbyvaPreletu === 0) return true; // true = útok skončil

      // Další přelet: otočí se a letí zpátky. Bomby posuneme o půl
      // rozestupu – padnou doprostřed mezer z minulého přeletu.
      // (% = zbytek po dělení: posun tak zůstane mezi 0 a rozestupem.)
      this.zbyvaPreletu -= 1;
      this.smerPreletu = -this.smerPreletu;
      boss.smer = this.smerPreletu;
      this.posun = (this.posun + this.rozestup / 2) % this.rozestup;
      this.naplanujBomby();
      this.casOtoceni = NALET.otoceni;
      return false;
    }
    return false;
  }
}
