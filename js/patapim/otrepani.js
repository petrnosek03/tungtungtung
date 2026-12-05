// =============================================================
// otrepani.js – útok "otřepání" ("brrr"): obr se otřepe jako
// mokrý pes a do oblouků rozstříkne kapky vody
// =============================================================
// Průběh:
//   'chveni' – třese se a nad hlavou má "BRRR!" (varování),
//   'sprej'  – vystříkne několik vln kapek. Kapky jedné vlny dopadnou
//              naráz a pravidelně rozmístěné; každá další vlna padá
//              do mezer té minulé → mezi vlnami je potřeba se posunout.
//              Místo dopadu každé kapky je na zemi vidět předem.
// =============================================================

import { OTREPANI, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Otrepani {
  constructor() {
    this.faze = 'chveni';
    this.cas = 0;
    this.vypustenoVln = 0;
    this.posun = 0; // náhodný posun mřížky dopadů (ať není pokaždé stejná)
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.cas = OTREPANI.chveni;
    this.posun = boss.nahoda() * OTREPANI.rozestup[boss.vztek];
    boss.bublina = 'BRRR!';
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'chveni') {
      boss.otocSeK(hrac);
      boss.chveni = 5;
      if (this.cas === 0) {
        this.faze = 'sprej';
      }
      return false;
    }

    // faze === 'sprej'
    if (this.cas === 0 && this.vypustenoVln < OTREPANI.pocetVln[boss.vztek]) {
      this.vypustVlnu(boss, svet);
      this.vypustenoVln += 1;
      this.cas = OTREPANI.mezivlna;
    }
    // Konec: všechny vlny venku a poslední kapky dopadly.
    if (this.vypustenoVln === OTREPANI.pocetVln[boss.vztek]) {
      boss.chveni = 0;
      boss.bublina = null;
      return !svet.strelyBosse.some((strela) => strela instanceof Kapka && strela.skodi);
    }
    return false;
  }

  /**
   * Vystříkne jednu vlnu: kapky dopadnou na místa s pravidelným
   * rozestupem; liché vlny o půl rozestupu vedle.
   */
  vypustVlnu(boss, svet) {
    const rozestup = OTREPANI.rozestup[boss.vztek];
    const prvni = (this.posun + (this.vypustenoVln % 2) * rozestup / 2) % rozestup;
    // Odkud kapky letí: z hlavy obra.
    const odX = boss.stredX;
    const odY = boss.y + 90;
    // Kolem obra nic nepadá (tam stejně kvůli chodidlům nikdo nestojí).
    const [leve, prave] = boss.chodidla;
    for (let x = prvni + 10; x < SIRKA_PLATNA - 10; x += rozestup) {
      if (x > leve.x - 20 && x < prave.x + prave.sirka + 20) continue;
      svet.strelyBosse.push(new Kapka(odX, odY, x));
    }
  }
}

/**
 * Kapka vody: nejdřív vystříkne z obra nahoru do vějíře ('vzlet'),
 * pak z výšky padá ROVNĚ dolů ('pad') na místo cilX. Díky svislému
 * pádu ohrožuje jen úzký sloupec nad svým místem dopadu, které je
 * na zemi vidět předem – hráč přesně ví, kam se postavit.
 */
export class Kapka {
  constructor(x, y, cilX) {
    this.x = x;
    this.y = y;
    this.odX = x;
    this.odY = y;
    this.cilX = cilX;
    this.faze = 'vzlet';
    this.cas = 0;
    this.vy = 0;
    this.zivy = true;
    this.skodi = true;
    this.splouchnuti = 0; // > 0 = už dopadla, chvíli je vidět louže
  }

  get hitbox() {
    const r = OTREPANI.polomer;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  aktualizuj(dt) {
    if (!this.skodi) {
      this.splouchnuti = odectiCas(this.splouchnuti, dt);
      this.zivy = this.splouchnuti > 0;
      return;
    }
    this.cas += dt;
    if (this.faze === 'vzlet') {
      // Vodorovně rovnoměrně k cílovému x, svisle nahoru se zpomalením
      // ("ease-out": 1 - (1-t)²) – vypadá to jako oblouk.
      const t = Math.min(this.cas / OTREPANI.vzlet, 1);
      this.x = this.odX + (this.cilX - this.odX) * t;
      this.y = this.odY + (OTREPANI.vyskaVrcholu - this.odY) * (1 - (1 - t) * (1 - t));
      if (t === 1) {
        this.faze = 'pad';
      }
      return;
    }
    // Pád rovně dolů (gravitace).
    this.vy += OTREPANI.gravitace * dt;
    this.y += this.vy * dt;
    if (this.y + OTREPANI.polomer >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - OTREPANI.polomer;
      this.skodi = false;
      this.splouchnuti = 0.2;
    }
  }

  vykresli(ctx) {
    ctx.save();
    ctx.fillStyle = BARVY.kapka;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2;
    if (!this.skodi) {
      // Louže po dopadu (mizí).
      ctx.globalAlpha = this.splouchnuti / 0.2;
      ctx.beginPath();
      ctx.ellipse(this.x, UROVEN_PODLAHY, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    // Místo dopadu na zemi (předem vidět, kam kapka spadne).
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(this.cilX, UROVEN_PODLAHY, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Kapka – kruh se špičkou proti směru letu (při pádu nahoru).
    ctx.translate(this.x, this.y);
    ctx.rotate(this.faze === 'vzlet' ? -Math.PI / 2 : Math.PI / 2);
    const r = OTREPANI.polomer;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-r * 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
