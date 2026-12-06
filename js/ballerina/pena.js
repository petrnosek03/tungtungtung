// =============================================================
// pena.js – útok "pěna": bubliny mléčné pěny ze šálku
// =============================================================
// Průběh:
//   'poklona'  – hluboce se ukloní (šálek se nakloní k Sahurovi),
//   'bubliny'  – ze šálku jedna po druhé vyletí bubliny pěny,
//   'dotanec'  – chvilku se dotáčí, pak útok končí.
// Bubliny plují za Sahurem a jedna po druhé na něj vyrazí: zachvějí
// se a zrůžoví (zamíří), pak prudce vyletí tam, kde Sahur byl.
// Uskočit, nebo kotoulem skrz bublinu (praskne neškodně).
// Míček bublinu rozprskne (ale bosse pak netrefí). Když jedna bublina
// Sahura zasáhne, prasknou všechny. Po chvíli samy prasknou.
// =============================================================

import { PENA, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';

export class Pena {
  constructor() {
    this.faze = 'poklona';
    this.cas = 0;
    this.zbyva = 0;
    this.vypusteno = 0;
    // Společný stav bublin jednoho útoku: zasáhne-li jedna, prasknou všechny.
    this.skupina = { praskla: false };
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = PENA.poklona;
    this.zbyva = PENA.pocet[boss.vztek];
    boss.otocSeK(hrac);
    boss.ruce = 'poklona';
    boss.noha = { typ: 'arabeska', mira: 0 };
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'poklona') {
      const t = 1 - this.cas / PENA.poklona;
      boss.naklon = boss.smer * 0.45 * t;
      boss.noha.mira = t;
      if (this.cas === 0) this.faze = 'bubliny';
      return false;
    }

    if (this.faze === 'bubliny') {
      if (this.cas === 0 && this.zbyva > 0) {
        // Bublina vyletí z kávy v nakloněném šálku – nahoru a k Sahurovi.
        const x = boss.stredX + boss.smer * 120;
        const y = boss.spodek - 270;
        const rozptyl = (boss.nahoda() - 0.5) * 1.2;
        const vypad = PENA.prvniVypad + this.vypusteno * PENA.odstupVypadu;
        svet.strelyBosse.push(new Bublina(x, y, boss.smer, rozptyl, hrac, vypad, this.skupina));
        this.zbyva -= 1;
        this.vypusteno += 1;
        this.cas = PENA.mezi;
      }
      if (this.zbyva === 0 && this.cas === 0) {
        this.faze = 'dotanec';
        this.cas = 0.5;
      }
      return false;
    }

    // faze === 'dotanec': narovná se.
    boss.naklon = boss.smer * 0.45 * (this.cas / 0.5);
    if (boss.noha !== null) boss.noha.mira = this.cas / 0.5;
    return this.cas === 0;
  }
}

/**
 * Bublina mléčné pěny: pluje za Sahurem, občas na něj vyrazí,
 * po čase sama praskne. Stav pohybu:
 *   'plove'  – líně se stáčí za Sahurem,
 *   'miri'   – zastaví se, chvěje se a růžoví (varování),
 *   'vypad'  – letí rovně a rychle na místo, kde Sahur byl.
 */
export class Bublina {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} smer – kam vyletí (±1)
   * @param {number} rozptyl – odchylka směru výletu (rad)
   * @param {import('../hrac.js').Hrac} hrac – za kým pluje
   * @param {number} doVypadu – s do prvního výpadu
   * @param {{praskla: boolean}} skupina – sdílená s ostatními bublinami útoku
   */
  constructor(x, y, smer, rozptyl, hrac, doVypadu, skupina) {
    this.x = x;
    this.y = y;
    const uhel = -Math.PI / 4 + rozptyl;
    this.vx = smer * Math.cos(uhel) * PENA.vyletRychlost;
    this.vy = Math.sin(uhel) * PENA.vyletRychlost;
    this.hrac = hrac;
    this.zivot = PENA.zivot;
    this.praskani = 0; // > 0 = právě praská (animace)
    this.trefila = false; // dotkla se Sahura → v dalším kroku praskne
    this.zivy = true;
    this.skodi = true;
    this.t = 0;
    this.pohyb = 'plove';
    this.casPohybu = doVypadu;
    this.skupina = skupina;
  }

  get hitbox() {
    const r = PENA.polomer * 0.8; // hitbox o kousek menší než kresba
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  /** Další útok začne, až bubliny prasknou. */
  ohrozuje() {
    return this.skodi;
  }

  /**
   * Dotkne-li se Sahura, zraní ho a praskne (i když je v kotoulu).
   * Je-li to opravdový zásah (Sahur není v kotoulu), prasknou všechny.
   * Praskne až v dalším kroku – svet.js po této funkci ještě kontroluje
   * "skodi", a ten musí v tomhle kroku zůstat true.
   */
  zasahuje(hrac) {
    if (!this.skodi || !prekryvaji(this.hitbox, hrac)) return false;
    this.trefila = true;
    if (!hrac.nezranitelny) this.skupina.praskla = true;
    return true;
  }

  /** Praskne (dotek, míček, konec života). */
  praskni() {
    this.skodi = false;
    this.praskani = 0.2;
  }

  aktualizuj(dt) {
    this.t += dt;
    if ((this.trefila || this.skupina.praskla) && this.skodi) this.praskni();
    if (!this.skodi) {
      this.praskani = odectiCas(this.praskani, dt);
      this.zivy = this.praskani > 0;
      return;
    }
    this.zivot = odectiCas(this.zivot, dt);
    if (this.zivot === 0) {
      this.praskni();
      return;
    }
    this.casPohybu = odectiCas(this.casPohybu, dt);
    const cilX = this.hrac.x + this.hrac.sirka / 2;
    const cilY = this.hrac.y + this.hrac.vyska / 2;
    const dx = cilX - this.x;
    const dy = cilY - this.y;
    const d = Math.hypot(dx, dy) || 1;

    if (this.pohyb === 'miri') {
      // Stojí a chvěje se; pak vyrazí přímo na Sahura (směr se zamkne).
      if (this.casPohybu === 0) {
        this.pohyb = 'vypad';
        this.casPohybu = PENA.delkaVypadu;
        this.vx = (dx / d) * PENA.rychlostVypadu;
        this.vy = (dy / d) * PENA.rychlostVypadu;
      }
      return;
    }
    if (this.pohyb === 'vypad') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.casPohybu === 0) {
        this.pohyb = 'plove';
        this.casPohybu = PENA.mezivypady;
        this.vx *= 0.2;
        this.vy *= 0.2;
      }
      return;
    }
    // 'plove' – po čase zamíří (jen má-li před sebou ještě kus života).
    if (this.casPohybu === 0 && this.zivot > PENA.zamireni + PENA.delkaVypadu) {
      this.pohyb = 'miri';
      this.casPohybu = PENA.zamireni;
      return;
    }
    // Řízení k Sahurovi: rychlost se plynule stáčí k cílové rychlosti
    // (k jeho hrudi, PENA.rychlost) – bublina tak pluje líně obloukem.
    const chceX = (dx / d) * PENA.rychlost;
    const chceY = (dy / d) * PENA.rychlost + Math.sin(this.t * 3) * 40;
    const k = Math.min(1, dt * 1.8);
    this.vx += (chceX - this.vx) * k;
    this.vy += (chceY - this.vy) * k;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  vykresli(ctx) {
    const r = PENA.polomer;
    ctx.save();
    if (!this.skodi) {
      // Prasknutí: kroužek se rozšíří a zmizí, pár kapiček pěny.
      const t = 1 - this.praskani / 0.2;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = BARVY.pena;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r * (1 + t), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // Ke konci života bliká (brzy praskne).
    if (this.zivot < 0.8 && Math.floor(this.zivot * 10) % 2 === 1) ctx.globalAlpha = 0.5;
    const kmit = 1 + Math.sin(this.t * 6) * 0.05;
    // Míří: chvěje se a zrůžoví – teď vyrazí!
    const miri = this.pohyb === 'miri';
    const tres = miri ? Math.sin(this.t * 90) * 3 : 0;
    ctx.beginPath();
    ctx.ellipse(this.x + tres, this.y, r * kmit, r / kmit, 0, 0, Math.PI * 2);
    ctx.fillStyle = miri ? BARVY.ruzova : BARVY.pena;
    ctx.fill();
    ctx.strokeStyle = miri ? BARVY.ruzovaTmava : BARVY.kavaSvetla;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Odlesk a skořicová tečka.
    ctx.fillStyle = BARVY.bublina;
    ctx.beginPath();
    ctx.ellipse(this.x - r * 0.35, this.y - r * 0.4, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BARVY.kavaSvetla;
    ctx.beginPath();
    ctx.arc(this.x + r * 0.3, this.y + r * 0.25, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
