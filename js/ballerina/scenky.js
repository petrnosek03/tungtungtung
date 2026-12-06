// =============================================================
// ballerina/scenky.js – úvod a porážka Balleriny Cappucciny
// =============================================================
// Stejné rozhraní jako scénky ostatních bossů (viz ../scenky.js):
//   aktualizuj(dt) → true, když scénka skončila,
//   vykresli(ctx)  → věci navíc (lístky růží, jmenovka, "TUNG!"),
//   kamera         → přiblížení obrazu (nebo undefined).
// =============================================================

import { SCENKY, SCENKY_BALLERINA, BALLERINA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { vykresliJmenovku, uderPalky, vykresliTung } from '../scenky.js';

const S = SCENKY_BALLERINA;

// -------------------------------------------------------------
// Úvod
// -------------------------------------------------------------
// Celý úvod (poprvé):
//   'prijezd'  – přitančí zprava v piruetách na své místo,
//   'poklona'  – ukloní se publiku; z balkonu padají lístky růží,
//   'jmenovka' – její jméno přes obrazovku; zůstane, dokud hráč
//                nestiskne libovolnou klávesu.
// Krátký úvod (další pokus): jen 'jmenovka'.
export class UvodBalleriny {
  /**
   * @param {import('./ballerina.js').Ballerina} boss
   * @param {boolean} kratky
   */
  constructor(boss, kratky) {
    this.boss = boss;
    this.cas = 0;
    this.listky = [];
    this.naJmenovce = 0;
    boss.smer = -1;
    if (kratky) {
      this.faze = 'jmenovka';
    } else {
      this.faze = 'prijezd';
      boss.postavNa(SIRKA_PLATNA + 120);
      boss.ruce = 'nahoru';
      boss.noha = { typ: 'passe', mira: 1 };
    }
  }

  aktualizuj(dt) {
    const boss = this.boss;
    boss.cas += dt;
    this.cas += dt;
    aktualizujListky(this.listky, dt);

    if (this.faze === 'prijezd') {
      const t = Math.min(this.cas / S.uvod.priklouznuti, 1);
      const hladce = 1 - (1 - t) * (1 - t);
      boss.postavNa(SIRKA_PLATNA + 120 + (BALLERINA.startX - SIRKA_PLATNA - 120) * hladce);
      boss.toceni = hladce * Math.PI * 6; // tři piruety
      if (t === 1) {
        boss.postoj();
        boss.ruce = 'poklona';
        this.faze = 'poklona';
        this.cas = 0;
        this.listky.push(...vytvorListky(16));
      }
      return false;
    }

    if (this.faze === 'poklona') {
      const t = Math.min(this.cas / S.uvod.poklona, 1);
      boss.naklon = boss.smer * 0.35 * Math.sin(Math.PI * t);
      boss.bublina = t > 0.3 ? '♪' : null;
      if (t === 1) {
        boss.postoj();
        this.faze = 'jmenovka';
      }
      return false;
    }

    // faze === 'jmenovka': čeká na klávesu (konec úvodu určí main.js).
    this.naJmenovce += dt;
    boss.drep = 0.1 + Math.sin(boss.cas * 3) * 0.1; // lehce se pohupuje
    return false;
  }

  /** Už je vidět výzva "stiskni klávesu"? */
  get cekaNaKlavesu() {
    return this.faze === 'jmenovka' && this.naJmenovce >= SCENKY.uvod.vyzvaPo;
  }

  /** Přeskočení: baletka rovnou na místě a hned jmenovka. */
  preskoc() {
    this.boss.postavNa(BALLERINA.startX);
    this.boss.postoj();
    this.faze = 'jmenovka';
  }

  get kamera() {
    return { zoom: 1, x: 0, y: 0, otres: 0 };
  }

  vykresli(ctx) {
    vykresliListky(ctx, this.listky);
    if (this.faze === 'jmenovka') {
      vykresliJmenovku(ctx, Math.min(this.naJmenovce / 0.15, 1), this.boss.jmeno,
        this.cekaNaKlavesu ? this.naJmenovce : null);
    }
  }
}

// -------------------------------------------------------------
// Porážka
// -------------------------------------------------------------
// Vždy stejný průběh (pevné délky):
//   'presun' – doklouže doprostřed sálu,
//   'toceni' – točí se v piruetě, pomaleji a pomaleji, a vrávorá,
//   'pad'    – usedne na zem (omámená),
//   'lezi'   – lístky růží padají; Sahur třikrát ťukne pálkou.
// (Jméno 'lezi' kvůli main.js – stejné jako u ostatních bossů.)
export class PorazkaBalleriny {
  /**
   * @param {import('./ballerina.js').Ballerina} boss
   * @param {import('../hrac.js').Hrac} hrac
   */
  constructor(boss, hrac) {
    this.boss = boss;
    this.hrac = hrac;
    this.faze = 'presun';
    this.cas = 0;
    this.listky = [];
    this.otres = 0;
    this.startX = boss.stredX;
    this.startY = boss.y;
    boss.postoj();
    boss.ruce = 'roztazene';
    // Usedne na stranu, kde Sahur NENÍ – ať je na oba dobře vidět.
    const sahurVlevo = hrac.x + hrac.sirka / 2 < SIRKA_PLATNA / 2;
    this.cilX = SIRKA_PLATNA / 2 + (sahurVlevo ? 1 : -1) * 120;

    // Sahur: konec kotoulu, blikání a zařízení – ať je ve scénce vidět.
    if (hrac.casKotoulu > 0) {
      hrac.casKotoulu = 0;
      hrac.ukonciKotoul();
    }
    hrac.casSwihu = 0;
    hrac.nastavSkrceni(false);
    hrac.casNezranitelnosti = 0;
    hrac.zarizeni = null;
  }

  aktualizuj(dt) {
    const boss = this.boss;
    const hrac = this.hrac;
    boss.cas += dt;
    boss.casZasahu = Math.max(boss.casZasahu - dt, 0);
    this.cas += dt;
    this.otres = Math.max(this.otres - dt, 0);
    aktualizujListky(this.listky, dt);
    // Sahur doskočí na zem (kdyby zrovna byl ve vzduchu).
    if (hrac.y + hrac.vyska < UROVEN_PODLAHY) {
      hrac.y = Math.min(hrac.y + 900 * dt, UROVEN_PODLAHY - hrac.vyska);
    }
    hrac.tuknuti = this.faze === 'lezi' ? uderPalky(this.cas) : 0;

    if (this.faze === 'presun') {
      const t = Math.min(this.cas / S.porazka.presun, 1);
      const e = 1 - (1 - t) * (1 - t);
      boss.postavNa(this.startX + (this.cilX - this.startX) * e);
      boss.y += (this.startY - (UROVEN_PODLAHY - boss.vyska)) * (1 - e);
      if (t === 1) {
        this.faze = 'toceni';
        this.cas = 0;
        boss.ruce = 'nahoru';
        boss.noha = { typ: 'passe', mira: 1 };
      }
      return false;
    }

    if (this.faze === 'toceni') {
      // Rychlost otáčení klesá z 14 rad/s k nule; vrávorá čím dál víc.
      const t = Math.min(this.cas / S.porazka.zpomaleni, 1);
      boss.toceni += 14 * (1 - t) * dt;
      boss.naklon = Math.sin(this.cas * 9) * 0.12 * t;
      if (t === 1) {
        this.faze = 'pad';
        this.cas = 0;
        boss.toceni = 0;
        boss.noha = null;
        boss.ruce = 'roztazene';
        boss.omamena = true;
      }
      return false;
    }

    if (this.faze === 'pad') {
      const t = Math.min(this.cas / S.porazka.pad, 1);
      boss.drep = t;
      boss.naklon = boss.smer * 0.2 * t;
      if (t === 1) {
        boss.naklon = 0;
        boss.drep = 0;
        boss.sedi = true;
        this.otres = S.porazka.otres;
        this.listky.push(...vytvorListky(24));
        this.faze = 'lezi';
        this.cas = 0;
      }
      return false;
    }

    // faze === 'lezi'
    return this.cas >= S.porazka.konec + SCENKY.porazka.dobeh;
  }

  /** Hlavní část dohraná → zbytek (doběh) jde odkliknout (viz main.js). */
  get dohrano() {
    return this.faze === 'lezi' && this.cas >= S.porazka.konec;
  }

  /** Přiblížení během piruety a pádu, po dopadu návrat (+ otřes). */
  get kamera() {
    const P = S.porazka;
    let podil;
    if (this.faze === 'presun') podil = Math.min(this.cas / P.presun, 1);
    else if (this.faze === 'lezi') podil = Math.max(1 - this.cas / P.oddaleni, 0);
    else podil = 1;
    return {
      zoom: 1 + (P.priblizeni - 1) * podil,
      x: this.cilX,
      y: UROVEN_PODLAHY - 160,
      otres: this.otres,
    };
  }

  vykresli(ctx) {
    vykresliListky(ctx, this.listky);
    if (this.faze === 'lezi') {
      vykresliTung(ctx, this.hrac, this.cas);
    }
  }
}

// -------------------------------------------------------------
// Lístky růží (potlesk publika)
// -------------------------------------------------------------

function vytvorListky(pocet) {
  const listky = [];
  for (let i = 0; i < pocet; i++) {
    listky.push({
      x: 100 + Math.random() * (SIRKA_PLATNA - 200),
      y: -20 - Math.random() * 120,
      faze: Math.random() * Math.PI * 2,
      zivot: 2.4,
    });
  }
  return listky;
}

function aktualizujListky(listky, dt) {
  for (const list of listky) {
    list.y += 150 * dt;
    list.faze += 3 * dt;
    list.x += Math.sin(list.faze) * 50 * dt;
    list.zivot -= dt;
  }
  for (let i = listky.length - 1; i >= 0; i--) {
    if (listky[i].zivot <= 0) listky.splice(i, 1);
  }
}

function vykresliListky(ctx, listky) {
  ctx.save();
  ctx.fillStyle = BARVY.zaves;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 1.5;
  for (const list of listky) {
    ctx.globalAlpha = Math.min(list.zivot, 1);
    ctx.beginPath();
    ctx.ellipse(list.x, list.y, 8, 5, Math.sin(list.faze), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
