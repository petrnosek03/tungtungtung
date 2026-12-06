// =============================================================
// zakopnuti.js – baletku trefila gramofonová deska
// =============================================================
// Není to útok, ale používá stejné rozhraní (aktualizuj vrací true,
// když skončí), takže ho boss "provádí" stejně jako útoky.
//   'vratky'   – hudba skřípne: zakolísá na špičce (nad šálkem "?!"),
//   'sedi'     – usedne na zem, točí se jí hlava (hvězdičky) a bere
//                víc poškození; dotek nezraňuje,
//   'vstavani' – zvedne se přes plié a tančí dál.
// =============================================================

import { DESKA } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Zakopnuti {
  constructor() {
    this.faze = 'vratky';
    this.cas = DESKA.pad;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss) {
    boss.bublina = '?!';
    // Trefená ve vzduchu (jeté) spadne rovnou na zem.
    boss.postavNa(boss.omezStred(boss.stredX));
    boss.ruce = 'roztazene';
  }

  aktualizuj(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'vratky') {
      // Kolísání tam a zpět, čím dál víc.
      const t = 1 - this.cas / DESKA.pad;
      boss.naklon = Math.sin(t * Math.PI * 4) * 0.25 * t;
      if (this.cas === 0) {
        boss.naklon = 0;
        boss.sedi = true;
        boss.omamena = true;
        boss.bublina = null;
        boss.nasobicPoskozeni = DESKA.poskozeniVLeze;
        svet.otres = 0.2;
        this.faze = 'sedi';
        this.cas = DESKA.lezi;
      }
      return false;
    }

    if (this.faze === 'sedi') {
      if (this.cas === 0) {
        boss.sedi = false;
        boss.omamena = false;
        boss.nasobicPoskozeni = 1;
        boss.drep = 1;
        this.faze = 'vstavani';
        this.cas = DESKA.vstavani;
      }
      return false;
    }

    // faze === 'vstavani': z plié se narovná na špičku.
    boss.drep = this.cas / DESKA.vstavani;
    return this.cas === 0;
  }
}
