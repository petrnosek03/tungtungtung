// =============================================================
// mladata.js – útok "mláďata": z tlamy vybíhají malí krokodýli
// =============================================================
// Průběh útoku (proměnná "faze"):
//   'presun' – boss přeletí HOREM na kraj arény dál od Sahura
//              (stejně jako u kulometu),
//   'sestup' – sletí nízko nad zem, čelem do arény,
//   'chrleni' – otevře tlamu (varování) a vyplivne mládě; to dopadne
//              na zem a běží přes arénu k druhé zdi → PŘESKOČIT.
//              Mláďata jdou po sobě s náhodnými mezerami, ať se
//              rytmus nedá odpočítat.
//   Pak zavře tlamu a útok končí. Boss je celou dobu nízko –
//   dá se trefovat.
// =============================================================

import { BOMBARDIRO, KULOMET, MLADATA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';

export class Mladata {
  constructor() {
    this.faze = 'presun';
    this.cilX = 0;
    this.zbyva = 0;     // kolik mláďat ještě vyplivne
    this.cas = 0;
    this.otevira = false; // právě otevírá tlamu (varování)?
  }

  /** @param {import('./bombardiro.js').Bombardiro} boss */
  zacni(boss, svet, hrac) {
    const stredHrace = hrac.x + hrac.sirka / 2;
    this.cilX = stredHrace < SIRKA_PLATNA / 2
      ? SIRKA_PLATNA - boss.sirka - KULOMET.okraj
      : KULOMET.okraj;
    this.zbyva = MLADATA.pocet[boss.vztek];
  }

  aktualizuj(dt, boss, svet) {
    if (this.faze === 'presun') {
      const mimo = boss.x + boss.sirka < 0 || boss.x > SIRKA_PLATNA || boss.y + boss.vyska < 0;
      if (mimo) {
        boss.x = this.cilX;
        boss.y = -boss.vyska - 40;
        this.faze = 'sestup';
      } else if (boss.letNa(this.cilX, BOMBARDIRO.klidY, KULOMET.rychlostPresunu, dt)) {
        this.faze = 'sestup';
      }
      return false;
    }

    if (this.faze === 'sestup') {
      boss.smer = boss.x < SIRKA_PLATNA / 2 ? 1 : -1; // čelem do arény
      if (boss.letNa(this.cilX, MLADATA.vyskaBosse, KULOMET.rychlostPresunu, dt)) {
        this.faze = 'chrleni';
        this.zacniOtevirat();
      }
      return false;
    }

    // faze === 'chrleni'
    this.cas = odectiCas(this.cas, dt);
    if (this.otevira) {
      // Tlama se postupně otevírá – to je varování.
      boss.otevreniCelisti = 1 - this.cas / MLADATA.otevreni;
      if (this.cas === 0) {
        // Plivnutí: mládě vyletí z tlamy.
        const usti = boss.usti('vysoko');
        const [od, do_] = MLADATA.rychlost[boss.vztek];
        const rychlost = od + boss.nahoda() * (do_ - od);
        svet.strelyBosse.push(new Mlade(usti.x, usti.y, boss.smer, rychlost));
        this.zbyva -= 1;
        this.otevira = false;
        const [min, max] = MLADATA.mezera;
        this.cas = min + boss.nahoda() * (max - min);
      }
      return false;
    }
    // Mezi plivnutími tlama zase zaklapne.
    boss.otevreniCelisti = Math.max(0, boss.otevreniCelisti - dt * 6);
    if (this.cas === 0) {
      if (this.zbyva > 0) {
        this.zacniOtevirat();
      } else {
        boss.otevreniCelisti = 0;
        return true;
      }
    }
    return false;
  }

  zacniOtevirat() {
    this.otevira = true;
    this.cas = MLADATA.otevreni;
  }
}

/**
 * Mládě krokodýla: vyletí z tlamy, dopadne na zem a běží
 * rovně k druhé zdi. U zdi zmizí. Dá se jen přeskočit.
 */
export class Mlade {
  /**
   * @param {number} x – střed (u tlamy)
   * @param {number} y – střed (u tlamy)
   * @param {number} smer – 1 doprava, -1 doleva
   * @param {number} rychlost – px/s po zemi
   */
  constructor(x, y, smer, rychlost) {
    this.sirka = MLADATA.sirka;
    this.vyska = MLADATA.vyska;
    this.x = x - this.sirka / 2;
    this.y = y - this.vyska / 2;
    this.smer = smer;
    this.rychlost = rychlost;
    this.vy = -200;      // malý oblouk z tlamy
    this.naZemi = false;
    this.cas = 0;        // pro cupitání nožek
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    return { x: this.x + 4, y: this.y + 4, sirka: this.sirka - 8, vyska: this.vyska - 4 };
  }

  /** Ohrožuje, dokud Sahura nepřeběhlo (zpátky se nevrací). */
  ohrozuje(hrac) {
    if (this.smer > 0) return this.x <= hrac.x + hrac.sirka;
    return this.x + this.sirka >= hrac.x;
  }

  aktualizuj(dt) {
    this.cas += dt;
    // Vodorovně letí/běží pořád stejně rychle.
    this.x += this.smer * this.rychlost * dt;
    if (!this.naZemi) {
      this.vy += MLADATA.gravitace * dt;
      this.y += this.vy * dt;
      if (this.y + this.vyska >= UROVEN_PODLAHY) {
        this.y = UROVEN_PODLAHY - this.vyska;
        this.naZemi = true;
      }
    }
    if (this.x + this.sirka < -20 || this.x > SIRKA_PLATNA + 20) {
      this.zivy = false;
    }
  }

  /** Malý krokodýl: tělo, ocásek, hlava s otevřenou tlamičkou, nožky. */
  vykresli(ctx) {
    ctx.save();
    ctx.translate(this.x + this.sirka / 2, this.y + this.vyska / 2);
    ctx.scale(this.smer, 1); // kreslíme otočené doprava
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.fillStyle = BARVY.bombardiro;
    const pul = this.sirka / 2;
    // Nožky – cupitají (střídavě nahoru a dolů).
    const krok = Math.sin(this.cas * 40) * 3;
    ctx.fillStyle = BARVY.bombardiroTmave;
    for (const [x, posun] of [[-pul * 0.4, krok], [pul * 0.3, -krok]]) {
      ctx.fillRect(x - 4, 4 + posun, 8, 10);
    }
    // Ocásek.
    ctx.fillStyle = BARVY.bombardiro;
    ctx.beginPath();
    ctx.moveTo(-pul + 6, -2);
    ctx.lineTo(-pul - 14, 4);
    ctx.lineTo(-pul + 6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tělo.
    ctx.beginPath();
    ctx.roundRect(-pul + 4, -this.vyska / 2 + 4, this.sirka - 14, this.vyska - 10, 8);
    ctx.fill();
    ctx.stroke();
    // Hlava s tlamičkou, která cvaká.
    const tlama = Math.abs(Math.sin(this.cas * 14)) * 0.5;
    ctx.save();
    ctx.translate(pul - 12, -2);
    ctx.beginPath();
    ctx.roundRect(0, -6, 18, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(tlama);
    ctx.beginPath();
    ctx.roundRect(0, 1, 16, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Oko.
    ctx.fillStyle = BARVY.zuby;
    ctx.beginPath();
    ctx.arc(pul - 10, -10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
