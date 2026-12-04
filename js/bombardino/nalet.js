// =============================================================
// nalet.js – útok "nálet": přelet horem obrazovky se shazováním bomb
// =============================================================
// Průběh útoku má tři části (proměnná "faze"):
//   'odlet'  – boss vyletí nahoru z obrazovky,
//   'prelet' – vletí z boku (náhodně zleva, nebo zprava) a letí
//              horem přes celou obrazovku; nad předem spočítanými
//              místy pouští bomby,
//   'navrat' – shora se vrátí na své místo vpravo nahoře.
//
// Kam bomby padnou, se spočítá hned na začátku (rozestup + náhodný
// posun). Díky tomu můžeme kousek PŘED letadlem ukazovat na zemi
// značky, kam bomby spadnou – hráč má čas uhnout.
// =============================================================

import { BOMBARDINO, NALET, SIRKA_PLATNA } from '../config.js';
import { Bomba, Znacka } from './bomba.js';

export class Nalet {
  constructor() {
    this.faze = 'odlet';
    this.smerPreletu = -1; // -1 = letí zprava doleva, 1 = zleva doprava
    this.mistaBomb = [];   // x-ové souřadnice, kde se pustí bomby (v pořadí přeletu)
    this.dalsiBomba = 0;   // index další bomby v mistaBomb
    this.znacky = [];      // už ukázané značky (stejné pořadí jako mistaBomb)
  }

  /**
   * Připraví útok: vylosuje směr a spočítá místa pro bomby.
   * @param {import('./bombardino.js').Bombardino} boss
   */
  zacni(boss) {
    this.smerPreletu = boss.nahoda() < 0.5 ? -1 : 1;

    // S rostoucím vztekem padají bomby hustěji.
    const rozestup = NALET.rozestupBomb - boss.vztek * NALET.zuzeniRozestupu;
    // Náhodný posun první bomby (0 až rozestup), aby bomby nepadaly
    // pokaždé na stejná místa – jinak by se dalo stát pořád v jedné mezeře.
    const posun = boss.nahoda() * rozestup;

    this.mistaBomb = [];
    for (let x = posun; x < SIRKA_PLATNA; x += rozestup) {
      this.mistaBomb.push(x);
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
      const venku = boss.letNa(boss.x, nadObrazovkou, NALET.rychlost, dt);
      if (venku) {
        // Mimo obrazovku ho "přeneseme" na startovní stranu přeletu.
        boss.x = this.smerPreletu === -1 ? SIRKA_PLATNA + 20 : -boss.sirka - 20;
        boss.y = NALET.vyska;
        boss.smer = this.smerPreletu;
        this.faze = 'prelet';
      }
      return false;
    }

    if (this.faze === 'prelet') {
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
      if (zmizel) {
        // Přeneseme ho nad jeho klidové místo a necháme slétnout dolů.
        boss.x = BOMBARDINO.klidX;
        boss.y = nadObrazovkou;
        this.faze = 'navrat';
      }
      return false;
    }

    // faze === 'navrat'
    return boss.letNa(BOMBARDINO.klidX, BOMBARDINO.klidY, NALET.rychlost, dt);
  }
}
