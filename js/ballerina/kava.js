// =============================================================
// kava.js – útok "káva": z šálku se valí káva skoro až ke stropu
// =============================================================
// Průběh:
//   'odstup' – odklouže ke zdi dál od Sahura; ve zbytku sálu se
//              objeví úzké kostky cukru (plošiny) – schody ke stropu,
//   'naklon' – nakloní šálek (varování), sál začne hnědnout,
//   'liti'   – z šálku se lije káva a hladina stoupá od podlahy až
//              těsně pod strop. Káva zraňuje – je potřeba vyskákat
//              po kostkách až na tu nejvyšší a tam přečkat,
//   'drzeni' – hladina chvíli stojí u stropu,
//   'odtok'  – káva opadne, kostky zmizí, sál zase zesvětlá.
// Za souboj jen dvakrát: jednou nad polovinou životů, jednou pod ní
// (hlídá ballerina.js).
// =============================================================

import { KAVA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';
import { Plosina } from '../plosina.js';

export class Kava {
  constructor() {
    this.faze = 'odstup';
    this.cas = 0;
    this.cilX = 0;
    this.kostky = [];
    this.hladina = null;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    // Ke zdi dál od Sahura; kostky do zbytku sálu.
    const sahur = hrac.x + hrac.sirka / 2;
    const vpravo = sahur < SIRKA_PLATNA / 2;
    this.cilX = vpravo ? SIRKA_PLATNA - KAVA.odZdi : KAVA.odZdi;
    const oblast = vpravo ? [40, SIRKA_PLATNA - KAVA.volnoUBaletky] : [KAVA.volnoUBaletky, SIRKA_PLATNA - 40];
    for (const [x, y] of rozmistiKostky(oblast, boss.nahoda)) {
      const kostka = new KostkaCukru(x - KAVA.sirkaKostky / 2, y);
      this.kostky.push(kostka);
      svet.plosiny.push(kostka);
    }
    this.hladina = new HladinaKavy(boss, KAVA.stoupani[boss.vztek]);
    svet.strelyBosse.push(this.hladina);
  }

  aktualizuj(dt, boss, svet) {
    if (this.faze === 'odstup') {
      if (boss.klouzej(this.cilX, dt)) {
        boss.toceni = 0;
        boss.smer = this.cilX > SIRKA_PLATNA / 2 ? -1 : 1; // čelem do sálu
        boss.ruce = 'roztazene';
        this.faze = 'naklon';
        this.cas = KAVA.naklon;
      }
      return false;
    }
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'naklon') {
      const t = 1 - this.cas / KAVA.naklon;
      boss.naklon = boss.smer * KAVA.uhelNaklonu * t;
      boss.kavaTon = t;
      if (this.cas === 0) {
        this.faze = 'liti';
        this.hladina.zacniStoupat();
      }
      return false;
    }

    if (this.faze === 'liti') {
      if (this.hladina.faze === 'drzeni') {
        this.faze = 'drzeni';
        this.cas = KAVA.drzeni;
      }
      return false;
    }

    if (this.faze === 'drzeni') {
      // Šálek se pomalu narovná – už neteče.
      boss.naklon = boss.smer * KAVA.uhelNaklonu * (this.cas / KAVA.drzeni);
      if (this.cas === 0) {
        this.faze = 'odtok';
        this.cas = KAVA.odtok;
        this.hladina.opadni();
      }
      return false;
    }

    // faze === 'odtok'
    boss.kavaTon = this.cas / KAVA.odtok;
    if (this.cas === 0) {
      this.zrus(svet, boss);
      return true;
    }
    return false;
  }

  /** Uklidí kávu i kostky (konec útoku, nebo zakopnutí po desce). */
  zrus(svet, boss) {
    for (const kostka of this.kostky) kostka.zivy = false;
    this.hladina.zivy = false;
    boss.kavaTon = 0;
    boss.naklon = 0;
  }

  /** Teče právě káva ze šálku? (kresba proudu) */
  get tece() {
    return this.faze === 'liti';
  }
}

/**
 * Rozmístí kostky: cik-cak od nejvyšší (pod stropem) dolů, v každém
 * patře jedna; ve dvou nejnižších patrech navíc jedna stranou.
 * @param {[number, number]} oblast – od–do (x), kam smí kostky
 * @returns {[number, number][]} středy x a horní hrany y
 */
function rozmistiKostky([od, do_], nahoda) {
  const patra = KAVA.patra; // y od nejnižšího po nejvyšší
  const okraj = KAVA.sirkaKostky;
  const kostky = [];
  let x = od + okraj + nahoda() * (do_ - od - 2 * okraj);
  for (let i = patra.length - 1; i >= 0; i--) {
    kostky.push([x, patra[i]]);
    // Další (nižší) kostka o kus vedle – na jednu nebo druhou stranu.
    const krok = KAVA.odstupKostek[0] + nahoda() * (KAVA.odstupKostek[1] - KAVA.odstupKostek[0]);
    let smer = nahoda() < 0.5 ? -1 : 1;
    if (x + smer * krok < od + okraj || x + smer * krok > do_ - okraj) smer = -smer;
    x += smer * krok;
  }
  // Navíc kostky v nižších patrech (víc cest nahoru), daleko od té hlavní.
  const hlavni = kostky.slice().reverse(); // hlavní kostky zdola nahoru
  for (let i = 0; i < KAVA.navicVPatrech; i++) {
    const x = hlavni[i][0];
    const vlevo = x - od > do_ - x;
    const nx = vlevo ? x - KAVA.odstupNavic : x + KAVA.odstupNavic;
    if (nx > od + okraj && nx < do_ - okraj) kostky.push([nx, patra[i]]);
  }
  return kostky;
}

/** Kostka cukru – úzká plošina. Při odtoku kávy se rozpustí (zmizí). */
export class KostkaCukru extends Plosina {
  constructor(x, y) {
    super(x, y, KAVA.sirkaKostky);
    this.vyska = KAVA.sirkaKostky * 0.7;
    this.objeveni = 0; // 0 → 1 (vyskočí z ničeho)
  }

  aktualizuj(dt) {
    this.objeveni = Math.min(1, this.objeveni + dt * 4);
  }

  vykresli(ctx) {
    const m = this.objeveni;
    const s = this.sirka;
    const v = this.vyska;
    ctx.save();
    ctx.translate(this.x + s / 2, this.y + v / 2);
    ctx.scale(m, m);
    ctx.fillStyle = BARVY.cukr;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.fillRect(-s / 2, -v / 2, s, v);
    ctx.strokeRect(-s / 2, -v / 2, s, v);
    // Horní plocha světlejší a pár krystalků.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-s / 2 + 3, -v / 2 + 3, s - 6, 6);
    ctx.fillStyle = BARVY.cukrStin;
    for (const [kx, ky] of [[-10, 4], [6, -2], [12, 8], [-2, 10]]) {
      ctx.fillRect(kx, ky, 3, 3);
    }
    ctx.restore();
  }
}

/**
 * Hladina kávy přes celý sál. Stoupá od podlahy až pod strop, chvíli
 * stojí, pak opadne. Zraňuje každého, kdo je pod hladinou.
 * Kreslí i proud kávy ze šálku.
 */
export class HladinaKavy {
  /**
   * @param {import('./ballerina.js').Ballerina} boss – odkud teče
   * @param {number} dobaStoupani – s, od podlahy ke stropu
   */
  constructor(boss, dobaStoupani) {
    this.boss = boss;
    this.dobaStoupani = dobaStoupani;
    this.faze = 'ceka';   // 'ceka' → 'stoupa' → 'drzeni' → 'opada'
    this.y = UROVEN_PODLAHY;
    this.cas = 0;
    this.t = 0;
    this.zivy = true;
    this.skodi = false;
    this.jeZnacka = true; // při zakopnutí baletky zmizí
  }

  get hitbox() {
    return { x: 0, y: this.y, sirka: SIRKA_PLATNA, vyska: UROVEN_PODLAHY - this.y };
  }

  /** Zraní Sahura, je-li pod hladinou (stačí nohy kousek pod ní). */
  zasahuje(hrac) {
    return this.skodi && prekryvaji(this.hitbox, hrac);
  }

  zacniStoupat() {
    this.faze = 'stoupa';
    this.cas = 0;
  }

  opadni() {
    this.faze = 'opada';
    this.cas = 0;
  }

  aktualizuj(dt) {
    this.t += dt;
    this.cas += dt;
    const vyskaMax = UROVEN_PODLAHY - KAVA.vrchHladiny;
    if (this.faze === 'stoupa') {
      // Rovnoměrně – ať se dá odhadnout, kolik času zbývá.
      const t = Math.min(1, this.cas / this.dobaStoupani);
      this.y = UROVEN_PODLAHY - vyskaMax * t;
      if (t === 1) {
        this.faze = 'drzeni';
      }
    } else if (this.faze === 'opada') {
      const t = Math.min(1, this.cas / KAVA.odtok);
      this.y = KAVA.vrchHladiny + vyskaMax * t;
    }
    // Zraňuje, dokud je aspoň trochu hluboko.
    this.skodi = UROVEN_PODLAHY - this.y > 12;
  }

  vykresli(ctx) {
    ctx.save();
    if (UROVEN_PODLAHY - this.y < 1) {
      ctx.restore();
      this.vykresliProud(ctx);
      return;
    }
    // Káva: tmavne do hloubky, nahoře pruh pěny (crema) a vlnky.
    const vlnka = (x) => Math.sin(x / 45 + this.t * 3) * 4 + Math.sin(x / 17 - this.t * 5) * 2;
    const gradient = ctx.createLinearGradient(0, this.y, 0, UROVEN_PODLAHY);
    gradient.addColorStop(0, 'rgba(122, 74, 38, 0.93)');
    gradient.addColorStop(1, 'rgba(58, 32, 16, 0.96)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, UROVEN_PODLAHY);
    for (let x = 0; x <= SIRKA_PLATNA; x += 16) ctx.lineTo(x, this.y + vlnka(x));
    ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY);
    ctx.closePath();
    ctx.fill();
    // Crema – světlý pruh po hladině.
    ctx.strokeStyle = BARVY.kavaSvetla;
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let x = 0; x <= SIRKA_PLATNA; x += 16) ctx.lineTo(x, this.y + vlnka(x) + 3);
    ctx.stroke();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= SIRKA_PLATNA; x += 16) ctx.lineTo(x, this.y + vlnka(x) - 1);
    ctx.stroke();
    // Bublinky stoupající v kávě.
    ctx.fillStyle = 'rgba(232, 200, 150, 0.5)';
    for (let i = 0; i < 14; i++) {
      const bx = (i * 97 + 40) % SIRKA_PLATNA;
      const hloubka = UROVEN_PODLAHY - this.y;
      const by = UROVEN_PODLAHY - ((this.t * 60 + i * 53) % Math.max(hloubka, 1));
      ctx.beginPath();
      ctx.arc(bx + Math.sin(this.t * 2 + i) * 6, by, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    // Baletka je zdrojem kávy – kreslíme ji ještě jednou PŘED kávou,
    // ať se pod hladinou neztratí (a je vidět, odkud káva teče).
    this.boss.vykresli(ctx);
    this.vykresliProud(ctx);
    ctx.restore();
  }
  /** Proud kávy z okraje nakloněného šálku dolů na hladinu. */
  vykresliProud(ctx) {
    ctx.save();
    const utok = this.boss.utok;
    const okraj = okrajSalku(this.boss);
    if (utok instanceof Kava && utok.tece && okraj.y < this.y) {
      const sirka = 22;
      ctx.fillStyle = BARVY.kava;
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(okraj.x - sirka / 2, okraj.y);
      for (let y = okraj.y; y <= this.y; y += 16) {
        ctx.lineTo(okraj.x - sirka / 2 + Math.sin(y / 20 + this.t * 14) * 3, y);
      }
      for (let y = this.y; y >= okraj.y; y -= 16) {
        ctx.lineTo(okraj.x + sirka / 2 + Math.sin(y / 20 + this.t * 14) * 3, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Světlý pruh v proudu.
      ctx.strokeStyle = BARVY.kavaSvetla;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(okraj.x - 3, okraj.y + 6);
      ctx.lineTo(okraj.x - 3, this.y);
      ctx.stroke();
      // Šplouchání u hladiny.
      ctx.fillStyle = BARVY.pena;
      for (let i = 0; i < 5; i++) {
        const u = this.t * 9 + i * 1.3;
        ctx.beginPath();
        ctx.arc(okraj.x + Math.sin(u) * 30, this.y - Math.abs(Math.cos(u)) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/**
 * Okraj šálku na straně, kam se baletka naklání (odtud teče káva) –
 * v souřadnicích světa. Šálek je v kresbě nad špičkou nohy: okraj
 * na (±62, -310), celé to je otočené o úklon kolem špičky.
 */
function okrajSalku(boss) {
  const lx = boss.smer * 62;
  const ly = -310;
  const a = boss.naklon;
  return {
    x: boss.stredX + lx * Math.cos(a) - ly * Math.sin(a),
    y: boss.spodek + lx * Math.sin(a) + ly * Math.cos(a),
  };
}
