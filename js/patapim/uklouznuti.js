// =============================================================
// uklouznuti.js – Patapim šlápl na mýdlo
// =============================================================
// Není to útok, ale používá stejné rozhraní (aktualizuj vrací true,
// když skončí), takže ho boss "provádí" stejně jako útoky.
//   'skluz'    – jel-li (přeběh), ještě kus ujede po mýdle,
//   'pad'      – padá na záda (otáčí se kolem bodu mezi chodidly),
//   'lezi'     – leží (snadný cíl); chodidla nezraňují,
//   'vstavani' – zvedne se a útočí dál.
// =============================================================

import { UKLOUZNUTI, PATAPIM, SIRKA_PLATNA } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

export class Uklouznuti {
  /**
   * @param {number} smer – kam jel (-1 doleva, 1 doprava)
   * @param {number} rychlost – jak rychle jel (0 = stál, např. po dopadu)
   */
  constructor(smer, rychlost) {
    this.smer = smer;
    this.rychlost = rychlost;
    this.faze = rychlost > 0 ? 'skluz' : 'pad';
    this.cas = rychlost > 0 ? UKLOUZNUTI.skluz : UKLOUZNUTI.pad;
    this.strana = -smer; // kam padne (na záda = proti směru jízdy)
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    boss.bublina = '?!';
    zahraj('uklouznuti', boss.stredX);
    // Padá na záda – ale když by tam neměl místo (u zdi), padne
    // na druhou stranu, ať ho jde trefovat.
    if (this.faze === 'pad') this.zvolStranu(boss);
  }

  zvolStranu(boss) {
    const delka = PATAPIM.vyska;
    const vejde = (strana) => {
      const konec = boss.stredX + strana * delka;
      return konec >= 0 && konec <= SIRKA_PLATNA;
    };
    if (!vejde(this.strana)) this.strana = -this.strana;
  }

  aktualizuj(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'skluz') {
      // Ujíždí dál a zpomaluje; chodidla nesmí vyjet ze zdi.
      boss.x += this.smer * this.rychlost * (this.cas / UKLOUZNUTI.skluz) * dt;
      boss.postavNa(boss.omezStred(boss.stredX));
      boss.naklon = -this.smer * 0.25 * (1 - this.cas / UKLOUZNUTI.skluz); // zaklání se
      if (this.cas === 0) {
        this.faze = 'pad';
        this.cas = UKLOUZNUTI.pad;
        this.zacatekNaklonu = boss.naklon;
        this.zvolStranu(boss);
      }
      return false;
    }

    if (this.faze === 'pad') {
      // Zrychlené padání (t²) až do ležení (±90°).
      const t = 1 - this.cas / UKLOUZNUTI.pad;
      const cil = this.strana * Math.PI / 2;
      const od = this.zacatekNaklonu ?? 0;
      boss.naklon = od + (cil - od) * t * t;
      if (this.cas === 0) {
        boss.naklon = cil;
        boss.lezi = true;
        svet.otres = 0.3;
        zahraj('dopadObra', boss.stredX);
        this.faze = 'lezi';
        this.cas = UKLOUZNUTI.lezi;
      }
      return false;
    }

    if (this.faze === 'lezi') {
      if (this.cas === 0) {
        this.faze = 'vstavani';
        this.cas = UKLOUZNUTI.vstavani;
        boss.bublina = null;
      }
      return false;
    }

    // faze === 'vstavani': zvedá se zpátky (dokud je skoro vleže,
    // počítá se ještě jako ležící – chodidla jsou ve vzduchu).
    const podil = this.cas / UKLOUZNUTI.vstavani; // 1 → 0
    boss.naklon = this.strana * Math.PI / 2 * podil;
    boss.lezi = podil > 0.5;
    if (this.cas === 0) {
      boss.postoj();
      return true;
    }
    return false;
  }
}
