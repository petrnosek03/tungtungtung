// =============================================================
// sestreleni.js – boss sestřelený raketou
// =============================================================
// Není to útok, ale používá stejné rozhraní (aktualizuj vrací true,
// když skončí), takže ho boss "provádí" stejně jako útoky.
//   'pad'   – zřítí se na zem (točí se),
//   'lezi'  – chvíli leží a bere víc poškození,
//   'vzlet' – vzlétne zpátky nahoru a útočí dál.
// Po celou dobu boss nezraňuje dotykem – je vyřazený z boje.
// =============================================================

import { SESTRELENI, SIRKA_PLATNA, UROVEN_PODLAHY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Sestreleni {
  constructor() {
    this.faze = 'pad';
    this.cas = 0;
  }

  aktualizuj(dt, boss) {
    boss.dotekZranuje = false;
    boss.houpe = false;

    if (this.faze === 'pad') {
      // Padá na zem; když byl částečně mimo obrazovku, posune se dovnitř.
      const cilX = Math.min(Math.max(boss.x, 0), SIRKA_PLATNA - boss.sirka);
      boss.naklon += 10 * dt; // točí se, jak padá
      if (boss.letNa(cilX, UROVEN_PODLAHY - boss.vyska, SESTRELENI.rychlostPadu, dt)) {
        this.faze = 'lezi';
        this.cas = SESTRELENI.casNaZemi;
        boss.naklon = 0.15; // leží trochu nakřivo
        boss.nasobicPoskozeni = SESTRELENI.poskozeniNaZemi;
      }
      return false;
    }

    if (this.faze === 'lezi') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'vzlet';
        boss.naklon = 0;
        boss.nasobicPoskozeni = 1;
      }
      return false;
    }

    // faze === 'vzlet'
    if (boss.letNa(boss.x, SESTRELENI.vyskaPoVzletu, SESTRELENI.rychlostVzletu, dt)) {
      boss.dotekZranuje = true;
      boss.houpe = true;
      return true;
    }
    return false;
  }
}
