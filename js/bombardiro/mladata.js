// =============================================================
// mladata.js – útok "mláďata": z tlamy vybíhají malí krokodýli
// =============================================================
// Průběh útoku (proměnná "faze"):
//   'presun' – boss přeletí HOREM na kraj arény dál od Sahura
//              (stejně jako u kulometu),
//   'sestup' – sletí nízko nad zem, čelem do arény,
//   'chrleni' – otevře tlamu (varování) a vyplivne mládě. Mládě se
//              chvíli plazí k Sahurovi, přikrčí se (varování) a pak
//              na něj prudce skočí – buď OBLOUKEM shora (zvedne hlavu
//              → uhnout), nebo ROVNĚ po zemi (přilehne → přeskočit).
//              Po skoku obloukem dopadne a vyrazí rovně dál.
//              Mláďata jdou po sobě s náhodnými mezerami.
//   Pak zavře tlamu a útok končí. Boss je celou dobu nízko –
//   dá se trefovat.
// =============================================================

import { BOMBARDIRO, KULOMET, MLADATA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { zivyCil } from '../kolize.js';

export class Mladata {
  constructor() {
    this.faze = 'presun';
    this.smer = 1;      // kterým směrem plive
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
    // Druhy skoků předem: náhodně, ale vždy aspoň jeden oblouk
    // a aspoň jeden rovný výpad – ať útok nikdy není jednotvárný.
    this.druhy = [];
    for (let i = 0; i < this.zbyva; i++) {
      this.druhy.push(boss.nahoda() < 0.5 ? 'oblouk' : 'vypad');
    }
    const a = Math.floor(boss.nahoda() * this.zbyva);
    const b = (a + 1 + Math.floor(boss.nahoda() * (this.zbyva - 1))) % this.zbyva;
    this.druhy[a] = 'oblouk';
    this.druhy[b] = 'vypad';
  }

  aktualizuj(dt, boss, svet, hrac) {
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
      this.smer = boss.smer;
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
        const druh = this.druhy[this.druhy.length - this.zbyva];
        svet.strelyBosse.push(new Mlade(usti.x, usti.y, boss.smer, hrac, boss.nahoda, druh));
        zahraj('plivnuti', usti.x);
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

  /** Kterým směrem útočí (viz Boss.jeZaZady). */
  get smerUtoku() {
    return this.faze === 'chrleni' ? this.smer : 0;
  }

  /** Sahur je za zády → útok končí. */
  prerus(boss) {
    boss.otevreniCelisti = 0;
  }

  zacniOtevirat() {
    this.otevira = true;
    this.cas = MLADATA.otevreni;
  }
}

/**
 * Mládě krokodýla. Fáze:
 *   'vyplivnuti' – malý oblouk z tlamy na zem,
 *   'plazeni'    – plazí se k Sahurovi (náhodně dlouho, nebo než
 *                  je dost blízko),
 *   'priprava'   – zastaví se: zvedne hlavu (skočí obloukem),
 *                  nebo přilehne k zemi (vyrazí rovně),
 *   'oblouk'     – skok obloukem tam, kde Sahur stál (a kam běží),
 *   'vypad'      – rychle rovně po zemi, dokud nezmizí za okrajem.
 */
export class Mlade {
  /**
   * @param {number} x – střed (u tlamy)
   * @param {number} y – střed (u tlamy)
   * @param {number} smer – 1 doprava, -1 doleva (kam vyletí z tlamy)
   * @param {import('../hrac.js').Hrac} hrac – na koho číhá
   * @param {function():number} nahoda
   * @param {'oblouk'|'vypad'} druhSkoku – jak skočí (ukáže se v přípravě)
   */
  constructor(x, y, smer, hrac, nahoda, druhSkoku) {
    this.sirka = MLADATA.sirka;
    this.vyska = MLADATA.vyska;
    this.x = x - this.sirka / 2;
    this.y = y - this.vyska / 2;
    this.smer = smer;
    this.hrac = hrac;
    this.nahoda = nahoda;
    this.faze = 'vyplivnuti';
    this.vx = smer * 250;
    this.vy = -200;      // malý oblouk z tlamy
    this.cas = 0;        // časovač fáze
    this.animace = 0;    // pro cupitání nožek
    this.druhSkoku = druhSkoku;
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    return { x: this.x + 4, y: this.y + 4, sirka: this.sirka - 8, vyska: this.vyska - 4 };
  }

  /** Při výpadu Sahura ohrožuje, jen dokud ho nepřeběhlo. */
  ohrozuje(hrac) {
    if (this.faze !== 'vypad') return true;
    if (this.smer > 0) return this.x <= hrac.x + hrac.sirka;
    return this.x + this.sirka >= hrac.x;
  }

  /** Vodorovná vzdálenost středu Sahura od středu mláděte (se znaménkem). */
  get kSahurovi() {
    return (this.hrac.x + this.hrac.sirka / 2) - (this.x + this.sirka / 2);
  }

  /** Padá (vy, gravitace); vrátí true, když dopadlo na zem. */
  padej(dt, gravitace = MLADATA.gravitace) {
    this.vy += gravitace * dt;
    this.y += this.vy * dt;
    if (this.y + this.vyska >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - this.vyska;
      this.vy = 0;
      return true;
    }
    return false;
  }

  aktualizuj(dt, svet) {
    this.hrac = zivyCil(svet, this.hrac);
    this.animace += dt;
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'vyplivnuti') {
      this.x += this.vx * dt;
      if (this.padej(dt)) {
        this.faze = 'plazeni';
        const [od, do_] = MLADATA.plazeni;
        this.cas = od + this.nahoda() * (do_ - od);
      }
    } else if (this.faze === 'plazeni') {
      // Plazí se k Sahurovi; je-li blízko, nebo vypršel čas → příprava.
      const k = this.kSahurovi;
      this.smer = k >= 0 ? 1 : -1;
      this.x += this.smer * MLADATA.rychlostPlazeni * dt;
      if (this.cas === 0 || Math.abs(k) < MLADATA.dosahSkoku) {
        this.faze = 'priprava';
        this.cas = MLADATA.priprava;
        zahraj(this.druhSkoku === 'oblouk' ? 'mladeOblouk' : 'mladeVypad', this.x);
      }
    } else if (this.faze === 'priprava') {
      this.smer = this.kSahurovi >= 0 ? 1 : -1;
      if (this.cas === 0) this.skoc();
    } else if (this.faze === 'oblouk') {
      this.x += this.vx * dt;
      if (this.padej(dt, this.gravitaceOblouku)) {
        // Po dopadu vyrazí rovně dál stejným směrem.
        this.faze = 'vypad';
      }
    } else {
      // vypad
      this.x += this.smer * MLADATA.rychlostVypadu * dt;
    }

    if (this.x + this.sirka < -20 || this.x > SIRKA_PLATNA + 20) {
      this.zivy = false;
    }
  }

  /** Skok na Sahura: obloukem (na místo, kam míří), nebo rovný výpad. */
  skoc() {
    if (this.druhSkoku === 'vypad') {
      this.faze = 'vypad';
      return;
    }
    this.faze = 'oblouk';
    const hrac = this.hrac;
    // Míří kousek před Sahura, kam běží (jako střemhlav).
    const cil = hrac.x + hrac.sirka / 2 + hrac.vx * MLADATA.predstih;
    const dx = cil - (this.x + this.sirka / 2);
    const T = MLADATA.dobaOblouku;
    this.vx = dx / T;
    this.smer = dx >= 0 ? 1 : -1;
    // Vyskočí do výšky H a za dobu T dopadne zpátky na zem.
    // Z vrhu svisle vzhůru: H = g·T²/8 → g = 8H/T², rychlost v = g·T/2.
    this.gravitaceOblouku = 8 * MLADATA.vyskaOblouku / (T * T);
    this.vy = -this.gravitaceOblouku * T / 2;
  }

  /** Malý krokodýl: ocásek, nožky, tělo s ostny, hlava se zuby. */
  vykresli(ctx) {
    ctx.save();
    ctx.translate(this.x + this.sirka / 2, this.y + this.vyska / 2);
    ctx.scale(this.smer, 1); // kreslíme otočené doprava
    // Příprava: oblouk = zvedne hlavu (natočí se nahoru),
    // výpad = přilehne k zemi (zplacatí se).
    if (this.faze === 'priprava') {
      const chveni = Math.sin(this.animace * 60) * 1.5;
      if (this.druhSkoku === 'oblouk') {
        ctx.rotate(-0.45);
      } else {
        ctx.translate(0, this.vyska * 0.25);
        ctx.scale(1.15, 0.6);
      }
      ctx.translate(chveni, 0);
    } else if (this.faze === 'oblouk') {
      ctx.rotate(Math.atan2(this.vy, Math.abs(this.vx)) * 0.6);
    }
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pul = this.sirka / 2;
    const kuze = BARVY.mlade;
    const obrazec = (body, barva) => {
      ctx.beginPath();
      for (const [x, y] of body) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = barva;
      ctx.fill();
      ctx.stroke();
    };
    // Nožky – cupitají (při plazení pomalu, při výpadu rychle).
    const rychlostNozek = this.faze === 'vypad' ? 45 : 18;
    const krok = this.faze === 'priprava' ? 0 : Math.sin(this.animace * rychlostNozek) * 4;
    for (const [x, posun] of [[-pul * 0.5, krok], [pul * 0.15, -krok]]) {
      obrazec([[x - 4, 3], [x + 4, 3], [x + 8 + posun, 13], [x - 2 + posun, 13]], BARVY.mladeTmave);
    }
    // Ocásek se vlní.
    const vlni = Math.sin(this.animace * 16) * 4;
    ctx.beginPath();
    ctx.moveTo(-pul + 10, -5);
    ctx.quadraticCurveTo(-pul - 6, -3, -pul - 16, vlni - 2);
    ctx.quadraticCurveTo(-pul - 4, 8, -pul + 10, 8);
    ctx.closePath();
    ctx.fillStyle = kuze;
    ctx.fill();
    ctx.stroke();
    // Ostny a tělo se světlým břichem.
    for (const x of [-16, -8, 0]) obrazec([[x - 4, -6], [x - 2, -14], [x + 4, -6]], BARVY.mladeTmave);
    ctx.beginPath();
    ctx.ellipse(-4, 1, pul - 7, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = kuze;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = BARVY.mladeBricho;
    ctx.fillRect(-pul, 5, this.sirka, 8);
    ctx.restore();
    ctx.stroke();
    // Hlava: dolní čelist se otevírá (při přípravě dokořán), pak horní.
    const tlama = this.faze === 'priprava' ? 0.7 : 0.1 + Math.abs(Math.sin(this.animace * 14)) * 0.4;
    ctx.save();
    ctx.translate(pul - 16, 0);
    ctx.save();
    ctx.rotate(tlama);
    obrazec([[-2, 0], [21, 0], [21, 5], [0, 7]], BARVY.mladeBricho);
    ctx.restore();
    ctx.lineWidth = 1.2;
    for (const x of [8, 13, 18]) obrazec([[x, 0], [x + 2, 5], [x + 4, 0]], BARVY.zuby);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-5, 1);
    ctx.quadraticCurveTo(-6, -13, 4, -13);
    ctx.quadraticCurveTo(10, -12, 12, -7);
    ctx.quadraticCurveTo(24, -9, 24, 1);
    ctx.closePath();
    ctx.fillStyle = kuze;
    ctx.fill();
    ctx.stroke();
    // Oko (při přípravě červené – varování).
    ctx.lineWidth = 2;
    ctx.fillStyle = this.faze === 'priprava' ? BARVY.znacka : BARVY.zuby;
    ctx.beginPath();
    ctx.arc(4, -9, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BARVY.hracObrys;
    ctx.fillRect(4.5, -11.5, 1.8, 5);
    ctx.restore();
    ctx.restore();
  }
}
