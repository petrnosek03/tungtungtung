// =============================================================
// sisky.js – útok "šišky": obr praští do stromu a z korun padají šišky
// =============================================================
// Průběh:
//   'uder'    – zvedne ruku a praští do stromu (otřes obrazu),
//   'padani'  – padá několik vln šišek. Kam šiška dopadne, ukazuje
//               předem stín na zemi (roste, jak se blíží). Každá vlna
//               padá jinam (náhodný posun) – nedá se naučit nazpaměť,
//               je potřeba číst stíny. Mezera mezi šiškami vždy zbude.
// =============================================================

import { SISKY, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { vykresliListek } from './kresba.js';

/**
 * Náhodná místa dopadu jedné vlny (šišky i kapky z otřepání).
 * Místa jsou zhruba po "rozestup" px; celá řada je posunutá o "posun"
 * a každé místo se ještě náhodně hne o ± "rozptyl" px. Mezi sousedy tak
 * zbude nejméně rozestup − 2·rozptyl – rozptyl je v configu nastavený
 * tak, aby se do mezery vždy vešel Sahur.
 * @returns {{posun:number, mista:number[]}}
 */
export function mistaDopadu(nahoda, rozestup, minulyPosun, rozptyl, okraj) {
  // Nový posun: o 30–70 % rozestupu jinde než minule – vlna nikdy
  // nedopadne tam, kde ta minulá, ale ani přesně doprostřed mezer.
  const posun = (minulyPosun + rozestup * (0.3 + 0.4 * nahoda())) % rozestup;
  const mista = [];
  for (let x = okraj + posun; x < SIRKA_PLATNA - okraj; x += rozestup) {
    const misto = x + (nahoda() * 2 - 1) * rozptyl;
    mista.push(Math.min(Math.max(misto, okraj), SIRKA_PLATNA - okraj));
  }
  return { posun, mista };
}

export class Sisky {
  constructor() {
    this.faze = 'uder';
    this.cas = 0;
    this.vypustenoVln = 0;
    this.posun = 0;
    this.strana = 1; // kterou rukou (ke které zdi) praští
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.cas = SISKY.uder;
    this.posun = boss.nahoda() * SISKY.rozestup;
    // Praští do stromu u bližší zdi.
    this.strana = boss.stredX < SIRKA_PLATNA / 2 ? -1 : 1;
    boss.smer = this.strana;
  }

  aktualizuj(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'uder') {
      // Ruka jde nahoru (prvních 70 %) a pak prudce dolů – úder.
      const postup = 1 - this.cas / SISKY.uder;
      const zvednuti = postup < 0.7 ? postup / 0.7 : 1 - (postup - 0.7) / 0.3 * 0.6;
      boss.ruka = { strana: this.strana, zvednuti };
      if (this.cas === 0) {
        svet.otres = 0.25;
        this.faze = 'padani';
      }
      return false;
    }

    // faze === 'padani'
    if (this.cas === 0 && this.vypustenoVln < SISKY.pocetVln[boss.vztek]) {
      this.vypustVlnu(boss, svet);
      this.vypustenoVln += 1;
      this.cas = SISKY.mezivlna;
      boss.ruka = null;
    }
    if (this.vypustenoVln === SISKY.pocetVln[boss.vztek]) {
      // Hotovo, až dopadne poslední šiška.
      return !svet.strelyBosse.some((strela) => strela instanceof Siska && strela.skodi);
    }
    return false;
  }

  /** Jedna vlna šišek – pokaždé jinde (viz mistaDopadu). */
  vypustVlnu(boss, svet) {
    const vlna = mistaDopadu(boss.nahoda, SISKY.rozestup, this.posun, SISKY.rozptyl, 15);
    this.posun = vlna.posun;
    for (const x of vlna.mista) {
      svet.strelyBosse.push(new Siska(x));
    }
  }
}

/**
 * Šiška: padá z korun stromů (zrychleně) a za SISKY.predstih
 * sekund dopadne. Celou dobu je na zemi vidět její stín.
 */
export class Siska {
  constructor(x) {
    this.x = x;
    this.y = SISKY.vyskaKorun;
    this.cas = 0;
    // Zrychlení, aby z vyskaKorun dopadla na zem přesně za "predstih":
    // dráha = a·t²/2  →  a = 2·dráha / t²
    const draha = UROVEN_PODLAHY - SISKY.polomer - SISKY.vyskaKorun;
    this.zrychleni = (2 * draha) / (SISKY.predstih * SISKY.predstih);
    this.vy = 0;
    this.zivy = true;
    this.skodi = true;
    this.dohasinani = 0; // po dopadu chvíli leží a mizí
  }

  get hitbox() {
    const r = SISKY.polomer;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  aktualizuj(dt) {
    if (!this.skodi) {
      this.dohasinani = odectiCas(this.dohasinani, dt);
      this.zivy = this.dohasinani > 0;
      return;
    }
    this.cas += dt;
    this.vy += this.zrychleni * dt;
    this.y += this.vy * dt;
    if (this.y + SISKY.polomer >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - SISKY.polomer;
      this.skodi = false; // ležící šiška už neškodí
      this.dohasinani = 0.3;
    }
  }

  vykresli(ctx) {
    const r = SISKY.polomer;
    ctx.save();
    if (this.skodi) {
      // Stín na zemi: roste a sytí, jak šiška padá.
      const postup = Math.min(this.cas / SISKY.predstih, 1);
      ctx.fillStyle = BARVY.stin;
      ctx.globalAlpha = 0.4 + postup * 0.6;
      ctx.beginPath();
      ctx.ellipse(this.x, UROVEN_PODLAHY, r * (0.6 + postup * 0.8), 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = this.dohasinani / 0.3;
    }
    // Šiška: řady šupin odspodu nahoru (každá řada překrývá tu pod ní).
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.cas * 9 + this.x) * 0.22); // ve vzduchu se kolébá
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.78, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.siskaTmava;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.fillStyle = BARVY.siska;
    for (const [y, pul, pocet] of [[0.78, 0.45, 2], [0.4, 0.8, 3], [-0.02, 0.88, 4], [-0.44, 0.75, 3]]) {
      const sirka = (2 * pul * r) / pocet;
      for (let i = 0; i < pocet; i++) {
        const x = -pul * r + i * sirka;
        ctx.beginPath();
        ctx.moveTo(x, (y - 0.35) * r);
        ctx.quadraticCurveTo(x, y * r, x + sirka / 2, (y + 0.25) * r);
        ctx.quadraticCurveTo(x + sirka, y * r, x + sirka, (y - 0.35) * r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    // Stopka s lístkem.
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(2, -r * 1.35);
    ctx.stroke();
    ctx.lineWidth = 2;
    vykresliListek(ctx, 11, -r * 1.3, -0.4, BARVY.mech);
    ctx.restore();
  }
}
