// =============================================================
// rotace.js – útok "smrtící rotace": krokodýlí převalení ve vzduchu
// =============================================================
// Krokodýl loví tak, že se s kořistí převalí ("death roll").
// Bombardiro to dělá ve vzduchu:
//   'nastup'   – přeletí nahoru doprostřed arény,
//   'otaceni'  – udělá celou otočku kolem své osy a obě hlavně
//                svítí (varování),
//   'vystrel'  – na konci otočky vystřelí VĚNEC kulek do všech
//                stran. Mezi kulkami jsou mezery – na zemi do nich
//                stačí přejít. Další věnec je pootočený o půl
//                mezery: kulky padají přesně tam, kde byly mezery,
//                takže je potřeba se pokaždé přesunout.
//   Po posledním věnci útok končí.
// =============================================================

import { ROTACE, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Rotace {
  constructor() {
    this.faze = 'nastup';
    this.cas = 0;
    this.zbyva = 0;     // kolik věnců ještě vystřelí
    this.posun = 0;     // pootočení věnce (0 nebo půl mezery)
    this.preneseno = false; // už byl přenesen nad arénu?
  }

  /** @param {import('./bombardiro.js').Bombardiro} boss */
  zacni(boss) {
    this.zbyva = ROTACE.pocetVencu[boss.vztek];
    // Začne náhodně s posunem, nebo bez – ať první věnec není vždy stejný.
    this.posun = boss.nahoda() < 0.5 ? 0 : 0.5;
  }

  aktualizuj(dt, boss, svet) {
    if (this.faze === 'nastup') {
      const cilX = SIRKA_PLATNA / 2 - boss.sirka / 2;
      const mimo = boss.x + boss.sirka < 0 || boss.x > SIRKA_PLATNA || boss.y + boss.vyska < 0;
      // Je mimo obrazovku (po náletu)? Přeneseme ho JEDNOU nad střed –
      // kdyby se to dělo každý krok, nikdy by nesletěl dolů.
      if (mimo && !this.preneseno) {
        boss.x = cilX;
        boss.y = -boss.vyska - 40;
      }
      this.preneseno = true;
      if (boss.letNa(cilX, ROTACE.vyskaBosse, ROTACE.rychlostNastupu, dt)) {
        this.zacniOtacet(boss);
      }
      return false;
    }

    if (this.faze === 'otaceni') {
      this.cas = odectiCas(this.cas, dt);
      // Celá otočka (2π) za dobu ROTACE.otocka.
      boss.naklon = (1 - this.cas / ROTACE.otocka) * Math.PI * 2;
      if (this.cas === 0) {
        boss.naklon = 0;
        boss.varovani = null;
        this.vystrel(boss, svet);
        this.zbyva -= 1;
        this.posun = this.posun === 0 ? 0.5 : 0;
        this.faze = 'pauza';
        this.cas = ROTACE.pauza[boss.vztek];
      }
      return false;
    }

    // faze === 'pauza'
    this.cas = odectiCas(this.cas, dt);
    if (this.cas === 0) {
      if (this.zbyva > 0) {
        this.zacniOtacet(boss);
      } else {
        boss.houpe = true;
        return true;
      }
    }
    return false;
  }

  zacniOtacet(boss) {
    this.faze = 'otaceni';
    this.cas = ROTACE.otocka;
    boss.houpe = false;
    boss.varovani = 'stena'; // svítí obě hlavně
  }

  /** Věnec kulek ze středu bosse do všech stran. */
  vystrel(boss, svet) {
    const stredX = boss.x + boss.sirka / 2;
    const stredY = boss.y + boss.vyska / 2;
    const n = ROTACE.kulekVeVenci;
    for (let i = 0; i < n; i++) {
      const uhel = ((i + this.posun) / n) * Math.PI * 2;
      svet.strelyBosse.push(new SikmaKulka(stredX, stredY, uhel));
    }
  }
}

/** Kulka, která letí rovně libovolným směrem (úhel v radiánech). */
export class SikmaKulka {
  constructor(x, y, uhel) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(uhel) * ROTACE.rychlostKulky;
    this.vy = Math.sin(uhel) * ROTACE.rychlostKulky;
    this.polomer = ROTACE.polomerKulky;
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

  aktualizuj(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Kulka zmizí mimo obrazovku nebo v zemi.
    if (this.x < -50 || this.x > SIRKA_PLATNA + 50 || this.y < -50 || this.y > UROVEN_PODLAHY) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const delka = 24 / ROTACE.rychlostKulky;
    ctx.strokeStyle = BARVY.kulka;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = this.polomer;
    ctx.beginPath();
    ctx.moveTo(this.x - this.vx * delka, this.y - this.vy * delka);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = BARVY.kulka;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.polomer, 0, Math.PI * 2);
    ctx.fill();
  }
}
