// =============================================================
// noty.js – útok "noty": melodie letí sálem
// =============================================================
// Průběh:
//   'odstup' – odklouže ke zdi, dál od Sahura (noty by jinak vylétly
//              přímo na něj); stojí-li tam už, zůstane,
//   'gesto'  – zvedne ruce nad hlavu (varování); přes sál se objeví
//              notová osnova (pět tenkých čar),
//   'melodie'– z jejích rukou vylétají noty a letí po osnově přes
//              celý sál. Rytmus se střídá (kratší a delší mezery).
//              NÍZKÁ nota (dole u země) → přeskočit,
//              VYSOKÁ nota (ve výšce hlavy) → skrčit se,
//              VELKÁ nota (celá nota přes obě výšky, v zuřivosti)
//              → nedá se přeskočit ani podlézt, jen kotoul.
//   Asi každé dvě sekundy přeskočí Sahurův míček piruetou.
//   V každé melodii je vždy aspoň jedna nízká i jedna vysoká nota.
// Dostane-li se Sahur baletce za záda, melodie hned skončí.
// =============================================================

import { NOTY, MIC, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

/** Podle zvuku jde poznat, co s notou: skočit, skrčit se, kotoul. */
const ZVUK_NOTY = { nizka: 'notaNizka', vysoka: 'notaVysoka', velka: 'notaVelka' };

export class Noty {
  constructor() {
    this.faze = 'odstup';
    this.cas = 0;
    this.cilX = 0;
    this.druhy = [];   // předem vybrané druhy not ('nizka'/'vysoka'/'velka')
    this.vypusteno = 0;
    this.smer = 1;
    this.osnova = null;
    this.casSkoku = 0;       // s do dopadu (0 = stojí)
    this.casDoSkoku = 0;     // s, než smí zase vyskočit
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = NOTY.gesto;
    this.cilX = boss.mistoUKraje(hrac, 420);
    boss.ruce = 'nahoru';
    // Druhy not předem: náhodně, ale aspoň jedna nízká a jedna vysoká.
    const pocet = NOTY.pocet[boss.vztek];
    for (let i = 0; i < pocet; i++) {
      this.druhy.push(boss.nahoda() < 0.5 ? 'nizka' : 'vysoka');
    }
    const a = Math.floor(boss.nahoda() * pocet);
    const b = (a + 1 + Math.floor(boss.nahoda() * (pocet - 1))) % pocet;
    this.druhy[a] = 'nizka';
    this.druhy[b] = 'vysoka';
    // Ve zuřivosti vždy i velké noty: melodii rozdělíme na stejné díly
    // a v každém je jedna (první nota dílu ne → nikdy dvě za sebou).
    if (boss.zurivy) {
      const dil = Math.floor(pocet / NOTY.pocetVelkych);
      for (let i = 0; i < NOTY.pocetVelkych; i++) {
        this.druhy[i * dil + 1 + Math.floor(boss.nahoda() * (dil - 1))] = 'velka';
      }
    }
    this.osnova = new Osnova();
    svet.strelyBosse.push(this.osnova);
  }

  aktualizuj(dt, boss, svet, hrac) {
    if (this.faze === 'odstup') {
      if (boss.klouzej(this.cilX, dt)) {
        boss.toceni = 0;
        boss.otocSeK(hrac);
        this.smer = boss.smer;
        this.faze = 'gesto';
        zahraj('notyGesto', boss.stredX);
      }
      return false;
    }
    this.cas = odectiCas(this.cas, dt);
    // Dirigující ruce: lehce se pohupuje (podřep do rytmu).
    boss.drep = 0.15 + Math.sin(boss.cas * 9) * 0.15;

    if (this.faze === 'gesto') {
      if (this.cas === 0) this.faze = 'melodie';
      return false;
    }

    this.skakej(dt, boss, svet);

    if (this.cas === 0 && this.vypusteno < this.druhy.length) {
      const druh = this.druhy[this.vypusteno];
      const x = boss.stredX + this.smer * 70;
      zahraj(ZVUK_NOTY[druh], x);
      if (druh === 'velka') {
        svet.strelyBosse.push(new VelkaNota(x, this.smer));
        this.cas = NOTY.poKotoulu;
      } else {
        const vyska = druh === 'nizka' ? NOTY.vyskaNizke : NOTY.vyskaVysoke;
        svet.strelyBosse.push(new Nota(x, vyska, this.smer));
        this.cas = druh === 'vysoka' ? NOTY.rytmus[this.vypusteno % 2] : NOTY.poSkoku;
      }
      this.vypusteno += 1;
    }
    // Hotovo, až dolétne poslední nota; pak zmizí i osnova.
    const hotovo = this.vypusteno === this.druhy.length && this.casSkoku === 0
      && !svet.strelyBosse.some((strela) => strela instanceof Nota);
    if (hotovo) this.osnova.zivy = false;
    return hotovo;
  }

  /** Přeskočí letící míček piruetou – nejvýš jednou za "rozestup". */
  skakej(dt, boss, svet) {
    const { rozestup, doba, vyska, predMickem, preskociDo } = NOTY.skok;
    this.casDoSkoku = odectiCas(this.casDoSkoku, dt);
    if (this.casDoSkoku === 0) {
      // Míček, který letí k ní, brzy doletí a není moc vysoko.
      const leti = svet.micky.some((mic) => {
        const kBaletce = (boss.stredX - mic.x) * Math.sign(mic.vx) - boss.sirka / 2;
        return kBaletce > 0 && kBaletce < MIC.rychlost * predMickem && mic.y > UROVEN_PODLAHY - preskociDo;
      });
      if (leti) {
        this.casDoSkoku = rozestup;
        this.casSkoku = doba;
      }
    }
    if (this.casSkoku === 0) return;
    this.casSkoku = odectiCas(this.casSkoku, dt);
    const t = 1 - this.casSkoku / doba; // 0 → 1
    boss.postavNa(boss.stredX);
    boss.y -= 4 * vyska * t * (1 - t); // parabola jako u grand jeté
    boss.toceni = t < 1 ? t * Math.PI * 2 : 0;
  }

  /** Kterým směrem útočí (viz Boss.jeZaZady). */
  get smerUtoku() {
    return this.faze === 'odstup' ? 0 : this.smer;
  }

  /** Sahur je za zády → útok končí. */
  prerus(boss) {
    this.osnova.zivy = false;
    boss.postavNa(boss.stredX); // kdyby byla zrovna ve skoku
    boss.postoj();
  }
}

/** Notová osnova přes sál – jen ozdoba (neškodí), drží ji útok. */
class Osnova {
  constructor() {
    this.zivy = true;
    this.skodi = false;
    this.pruhlednost = 0;
  }

  get hitbox() {
    return { x: 0, y: 0, sirka: 0, vyska: 0 };
  }

  aktualizuj(dt) {
    this.pruhlednost = Math.min(this.pruhlednost + dt * 3, 1);
  }

  vykresli(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.5 * this.pruhlednost;
    ctx.strokeStyle = BARVY.nota;
    ctx.lineWidth = 1.5;
    // Pět čar rovnoměrně mezi nízkou a vysokou notou.
    for (let i = 0; i < 5; i++) {
      const vyska = NOTY.vyskaNizke + (NOTY.vyskaVysoke - NOTY.vyskaNizke) * (i / 4);
      ctx.beginPath();
      ctx.moveTo(0, UROVEN_PODLAHY - vyska);
      ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY - vyska);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Jedna nota: letí vodorovně v dané výšce nad zemí. */
export class Nota {
  /**
   * @param {number} x – odkud letí
   * @param {number} vyska – px nad zemí (střed hlavičky)
   * @param {number} smer – 1 doprava, -1 doleva
   */
  constructor(x, vyska, smer) {
    this.x = x;
    this.y = UROVEN_PODLAHY - vyska;
    this.vx = smer * NOTY.rychlost;
    this.vysoka = vyska === NOTY.vyskaVysoke;
    this.zivy = true;
    this.skodi = true;
    this.t = 0;
  }

  get hitbox() {
    const r = NOTY.polomer;
    return { x: this.x - r, y: this.y - r, sirka: 2 * r, vyska: 2 * r };
  }

  /** Ohrožuje, dokud Sahura nepřeletěla (pak už se nevrací). */
  ohrozuje(hrac) {
    const { x, sirka } = this.hitbox;
    return this.vx < 0 ? x + sirka >= hrac.x : x <= hrac.x + hrac.sirka;
  }

  aktualizuj(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    if (this.x < -40 || this.x > SIRKA_PLATNA + 40) this.zivy = false;
  }

  vykresli(ctx) {
    const r = NOTY.polomer;
    ctx.save();
    ctx.translate(this.x, this.y + Math.sin(this.t * 10) * 1.5);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Nožička s praporkem vždy nahoru – dolů by u vysoké noty
    // sahala do výšky skrčeného Sahura a mátla by (nezraňuje).
    for (const [barva, tloustka] of [[BARVY.nota, 9], [BARVY.zlato, 4]]) {
      ctx.strokeStyle = barva;
      ctx.lineWidth = tloustka;
      ctx.beginPath();
      ctx.moveTo(r - 1, 0);
      ctx.lineTo(r - 1, -30);
      ctx.quadraticCurveTo(r + 11, -20, r + 7, -8);
      ctx.stroke();
    }
    // Hlavička – šikmá zlatá elipsa s odleskem.
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, r * 0.8, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.zlato;
    ctx.fill();
    ctx.strokeStyle = BARVY.nota;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = BARVY.leskZlata;
    ctx.beginPath();
    ctx.ellipse(-r * 0.35, -r * 0.2, r * 0.35, r * 0.17, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Velká (celá) nota: dutý ovál od země až do výšky hlavy.
 * Přeskočit ani podlézt nejde – jen kotoul skrz ni.
 */
export class VelkaNota extends Nota {
  constructor(x, smer) {
    super(x, NOTY.velkaVyska / 2, smer);
  }

  get hitbox() {
    return {
      x: this.x - NOTY.velkaPulSirka,
      y: UROVEN_PODLAHY - NOTY.velkaVyska,
      sirka: 2 * NOTY.velkaPulSirka,
      vyska: NOTY.velkaVyska,
    };
  }

  vykresli(ctx) {
    const ry = NOTY.velkaVyska / 2;
    const rx = NOTY.velkaPulSirka + 8;
    ctx.save();
    ctx.translate(this.x, this.y);
    // Celá nota: zlatý ovál s dutým středem, kolem zlatá záře –
    // na první pohled jiná než malé noty.
    ctx.shadowColor = BARVY.svicka;
    ctx.shadowBlur = 16;
    ctx.fillStyle = BARVY.zlato;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.moveTo(Math.cos(0.6) * rx * 0.45, Math.sin(0.6) * rx * 0.45);
    ctx.ellipse(0, 0, rx * 0.45, ry * 0.7, 0.6, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.shadowBlur = 0;
    ctx.strokeStyle = BARVY.nota;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Odlesk po levé straně.
    ctx.lineCap = 'round';
    ctx.strokeStyle = BARVY.leskZlata;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.76, ry * 0.86, 0, Math.PI * 1.05, Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }
}
