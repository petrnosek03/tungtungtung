// =============================================================
// kava.js – útok "káva": z šálku se valí káva skoro až ke stropu
// =============================================================
// Průběh:
//   'odstup' – odklouže ke zdi dál od Sahura; ve zbytku sálu se
//              objeví úzké kostky cukru (plošiny) – schody ke stropu,
//   'naklon' – nakloní šálek (varování), sál začne hnědnout,
//   'liti'   – z šálku se lije káva (a v šálku jí ubývá, až je
//              prázdný) a hladina stoupá od podlahy až
//              těsně pod strop. Káva zraňuje – je potřeba vyskákat
//              po kostkách až na tu nejvyšší a tam přečkat,
//   'drzeni' – hladina chvíli stojí u stropu (s mlékem déle).
//              Stojí-li Sahur na nejvyšší kostce, může při 'liti'
//              i 'drzeni' pravým tlačítkem vylít mléko:
//   'mleko'  – káva zbělá, baletka přijde o desetinu životů,
//   'odtok'  – káva opadne, kostky zmizí, sál zase zesvětlá,
//   'omameni'– (jen po mléku) chvilku se jí motá hlava.
// Zasáhne-li káva Sahura, hned opadne – zraní jen jednou (a Sahur
// přitom přijde o mléko).
// Baletku káva nadnáší, takže šálek čouhá nad hladinou a proud je
// pořád vidět. Dokud ji nadnáší, míčky ji netrefí.
// =============================================================

import { KAVA, MLEKO, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { prekryvaji } from '../kolize.js';
import { Plosina } from '../plosina.js';

const OPAKOVANI_LITI = 0.5; // s – po kolika znovu zazní zvuk lití

/**
 * Kdo nese mléko? V coopu to nemusí být ten, na koho Ballerina zrovna
 * útočí. Když ho nikdo nemá, vrátí cíl útoku.
 */
function drzitelMleka(svet, cil) {
  return svet.hraci.find((nekdo) => nekdo.zarizeni === 'mleko') ?? cil;
}

export class Kava {
  constructor() {
    this.faze = 'odstup';
    this.cas = 0;
    this.cilX = 0;
    this.kostky = [];
    this.hladina = null;
    this.dobaOdtoku = 0;
    this.poMleku = false; // vylil Sahur mléko?
    this.casLiti = 0;     // s, než zase zazní lití
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    // Ke zdi dál od Sahura (v coopu od toho, kdo nese mléko); kostky do zbytku sálu.
    const drzitel = drzitelMleka(svet, hrac);
    const sahur = drzitel.x + drzitel.sirka / 2;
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

  aktualizuj(dt, boss, svet, cil) {
    const hrac = drzitelMleka(svet, cil);
    if (this.faze === 'odstup') {
      if (boss.klouzej(this.cilX, dt)) {
        boss.toceni = 0;
        boss.smer = this.cilX > SIRKA_PLATNA / 2 ? -1 : 1; // čelem do sálu
        boss.ruce = 'roztazene';
        this.faze = 'naklon';
        this.cas = KAVA.naklon;
        zahraj('kavaVarovani');
      }
      return false;
    }
    this.cas = odectiCas(this.cas, dt);
    this.nadnes(boss);
    // Dolila → šálek se narovná.
    if (this.faze !== 'naklon' && this.faze !== 'liti') {
      const krok = Math.min(Math.abs(boss.naklonHlavy), KAVA.rychlostHlavy * dt);
      boss.naklonHlavy -= Math.sign(boss.naklonHlavy) * krok;
    }

    // Káva Sahura zasáhla → hned opadne (a mléko je pryč).
    if (this.hladina.zasahla && (this.faze === 'liti' || this.faze === 'drzeni')) {
      if (hrac.zarizeni === 'mleko') hrac.zarizeni = null;
      this.zacniOdtok(KAVA.odtokPoZasahu);
      return false;
    }

    if (this.faze === 'naklon') {
      const t = 1 - this.cas / KAVA.naklon;
      boss.naklon = boss.smer * KAVA.uhelNaklonu * t;
      boss.naklonHlavy = boss.smer * KAVA.uhelHlavy * t * t * (3 - 2 * t);
      boss.kavaTon = t;
      if (this.cas === 0) {
        this.faze = 'liti';
        this.hladina.zacniStoupat();
      }
      return false;
    }

    if (this.faze === 'liti') {
      this.casLiti = odectiCas(this.casLiti, dt);
      if (this.casLiti === 0) {
        zahraj('liti', boss.stredX);
        this.casLiti = OPAKOVANI_LITI;
      }
      // Co je v sále, už není v šálku; čím míň v něm zbývá, tím víc ho klopí.
      const vylito = (UROVEN_PODLAHY - this.hladina.y) / (UROVEN_PODLAHY - KAVA.vrchHladiny);
      boss.kavaVSalku = 1 - vylito;
      boss.naklonHlavy = boss.smer * (KAVA.uhelHlavy + KAVA.doklopeni * vylito);
      if (this.hladina.faze === 'drzeni') {
        this.faze = 'drzeni';
        this.cas = hrac.zarizeni === 'mleko' ? MLEKO.drzeni : KAVA.drzeni;
      }
      return false;
    }

    if (this.faze === 'drzeni') {
      if (this.cas === 0) {
        // Nestihl ho vylít → mléko je pryč (další káva už nebude).
        if (hrac.zarizeni === 'mleko') hrac.zarizeni = null;
        this.zacniOdtok(KAVA.odtok);
      }
      return false;
    }

    if (this.faze === 'mleko') {
      this.hladina.mleko = 1 - this.cas / MLEKO.beleni;
      if (this.cas === 0) {
        this.poMleku = true;
        boss.omamena = true;
        zahraj('motaniHlavy', boss.stredX);
        this.zacniOdtok(KAVA.odtok);
        boss.zasah(boss.maxZivoty * MLEKO.podilPoskozeni);
      }
      return false;
    }

    if (this.faze === 'odtok') {
      const zbyva = this.cas / this.dobaOdtoku; // 1 → 0
      boss.kavaTon = Math.min(boss.kavaTon, zbyva);
      boss.kavaVSalku = Math.max(boss.kavaVSalku, 1 - zbyva); // káva se vrací do šálku
      boss.naklon = boss.smer * KAVA.uhelNaklonu * zbyva;
      if (this.cas > 0) return false;
      this.uklid(boss);
      if (!this.poMleku) return true;
      this.faze = 'omameni';
      this.cas = MLEKO.omameni;
      return false;
    }

    // faze === 'omameni': vrávorá, Sahur mezitím dopadne na zem.
    boss.naklon = Math.sin(this.cas * 9) * 0.08;
    if (this.cas > 0) return false;
    boss.naklon = 0;
    boss.omamena = false;
    return true;
  }

  /**
   * Sahur klikl, že chce vylít mléko. Jde to, když už káva teče a on
   * stojí na nejvyšší kostce (kostky[0], viz rozmistiKostky).
   * @returns {boolean} true = vylil
   */
  vylijMleko(hrac) {
    const teceNeboStoji = this.faze === 'liti' || this.faze === 'drzeni';
    if (!teceNeboStoji || this.hladina.zasahla || hrac.podlozka !== this.kostky[0]) return false;
    this.faze = 'mleko';
    this.cas = MLEKO.beleni;
    this.hladina.vylijMleko(hrac);
    return true;
  }

  zacniOdtok(doba) {
    this.faze = 'odtok';
    this.cas = doba;
    this.dobaOdtoku = doba;
    this.hladina.opadni(doba);
    zahraj('kavaOdtece');
  }

  /** Káva baletku nadnáší: okraj šálku drží kousek nad hladinou. */
  nadnes(boss) {
    // y okraje nakloněného šálku, kdyby stála na zemi. (Čím víc ho klopí,
    // tím je okraj níž. Narovnaný šálek má okraj výš, ale kvůli tomu se
    // nepotopí – proto aspoň -207.)
    const okraj = bodSalku(boss, boss.smer * 57, -310).y - boss.spodek;
    const okrajNaZemi = UROVEN_PODLAHY + Math.max(-207, okraj);
    const zdvih = Math.max(0, okrajNaZemi + KAVA.salekNadHladinou - this.hladina.y);
    boss.y = UROVEN_PODLAHY - boss.vyska - zdvih;
  }

  /** Káva i kostky zmizí, baletka stojí zase na zemi. */
  uklid(boss) {
    for (const kostka of this.kostky) kostka.zivy = false;
    this.hladina.zivy = false;
    boss.postavNa(boss.stredX);
    boss.kavaTon = 0;
    boss.naklon = 0;
    boss.naklonHlavy = 0;
    boss.kavaVSalku = 1;
  }

  /** Nadnáší ji právě káva? (míčky ji netrefí) */
  get plave() {
    return ['liti', 'drzeni', 'mleko', 'odtok'].includes(this.faze);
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
    this.odY = UROVEN_PODLAHY; // odkud opadá
    this.dobaOdtoku = KAVA.odtok;
    this.zasahla = false;      // zranila Sahura
    this.zdrojMleka = null;    // odkud Sahur lije mléko
    this.mleko = 0;            // 0 = káva, 1 = úplně bílá
    this.cas = 0;
    this.t = 0;
    this.zivy = true;
    this.skodi = false;
  }

  get hitbox() {
    return { x: 0, y: this.y, sirka: SIRKA_PLATNA, vyska: UROVEN_PODLAHY - this.y };
  }

  /**
   * Zraní Sahura, je-li pod hladinou. Opravdový zásah (ne v kotoulu
   * ani v ochranné době) si zapamatuje – káva pak hned opadne.
   */
  zasahuje(hrac) {
    if (!this.skodi || !prekryvaji(this.hitbox, hrac)) return false;
    if (!hrac.nezranitelny) this.zasahla = true;
    return true;
  }

  zacniStoupat() {
    this.faze = 'stoupa';
    this.cas = 0;
  }

  /** Začne opadat z výšky, kde právě je. Opadající káva nezraňuje. */
  opadni(doba) {
    this.faze = 'opada';
    this.cas = 0;
    this.dobaOdtoku = doba;
    this.odY = this.y;
  }

  /** Sahur lije mléko – od kostky, na které stojí. */
  vylijMleko(hrac) {
    this.faze = 'drzeni'; // dál už nestoupá
    this.zdrojMleka = { x: hrac.x + hrac.sirka / 2, y: hrac.y + 34, smer: hrac.smer };
  }

  aktualizuj(dt) {
    this.t += dt;
    this.cas += dt;
    if (this.faze === 'stoupa') {
      // Rovnoměrně – ať se dá odhadnout, kolik času zbývá.
      const t = Math.min(1, this.cas / this.dobaStoupani);
      this.y = UROVEN_PODLAHY - (UROVEN_PODLAHY - KAVA.vrchHladiny) * t;
      if (t === 1) this.faze = 'drzeni';
    } else if (this.faze === 'opada') {
      const t = Math.min(1, this.cas / this.dobaOdtoku);
      this.y = this.odY + (UROVEN_PODLAHY - this.odY) * t;
    }
    // Zraňuje, dokud neopadá a je aspoň trochu hluboko.
    this.skodi = this.faze !== 'opada' && this.zdrojMleka === null && UROVEN_PODLAHY - this.y > 12;
  }

  vykresli(ctx) {
    this.vykresliProud(ctx);
    if (UROVEN_PODLAHY - this.y < 1) return;
    ctx.save();
    // Káva: tmavne do hloubky, nahoře pruh pěny (crema) a vlnky.
    // Po vylití mléka plynule zbělá (this.mleko 0 → 1).
    const vlnka = (x) => Math.sin(x / 45 + this.t * 3) * 4 + Math.sin(x / 17 - this.t * 5) * 2;
    const gradient = ctx.createLinearGradient(0, this.y, 0, UROVEN_PODLAHY);
    gradient.addColorStop(0, smichej([122, 74, 38], this.mleko, 0.9));
    gradient.addColorStop(1, smichej([58, 32, 16], this.mleko, 0.96));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, UROVEN_PODLAHY);
    for (let x = 0; x <= SIRKA_PLATNA; x += 16) ctx.lineTo(x, this.y + vlnka(x));
    ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY);
    ctx.closePath();
    ctx.fill();
    // Crema – světlý pruh po hladině, nad ním obrys.
    for (const [barva, sirka, posun] of [[BARVY.kavaSvetla, 8, 3], [BARVY.hracObrys, 3, -1]]) {
      ctx.strokeStyle = barva;
      ctx.lineWidth = sirka;
      ctx.beginPath();
      for (let x = 0; x <= SIRKA_PLATNA; x += 16) ctx.lineTo(x, this.y + vlnka(x) + posun);
      ctx.stroke();
    }
    // Bublinky stoupající v kávě.
    ctx.fillStyle = 'rgba(232, 200, 150, 0.5)';
    const hloubka = UROVEN_PODLAHY - this.y;
    for (let i = 0; i < 14; i++) {
      const bx = (i * 97 + 40) % SIRKA_PLATNA;
      const by = UROVEN_PODLAHY - ((this.t * 60 + i * 53) % hloubka);
      ctx.beginPath();
      ctx.arc(bx + Math.sin(this.t * 2 + i) * 6, by, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    // Mléko: proud od Sahura a bílý oblak, který se rozlévá kávou.
    if (this.zdrojMleka !== null && this.faze !== 'opada') {
      const z = this.zdrojMleka;
      const cilX = z.x + z.smer * 46;
      ctx.fillStyle = `rgba(255, 253, 246, ${0.8 * (1 - this.mleko)})`;
      ctx.beginPath();
      ctx.ellipse(cilX, this.y + 6, 40 + 900 * this.mleko, Math.min(10 + 260 * this.mleko, Math.max(hloubka - 6, 0)), 0, 0, Math.PI);
      ctx.fill();
      ctx.lineCap = 'round';
      for (const [barva, sirka] of [[BARVY.hracObrys, 14], [BARVY.mleko, 9]]) {
        ctx.strokeStyle = barva;
        ctx.lineWidth = sirka;
        ctx.beginPath();
        ctx.moveTo(z.x + z.smer * 20, z.y);
        ctx.quadraticCurveTo(cilX, z.y, cilX, this.y + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * Proud kávy ze šálku: přeteče přes nejnižší místo okraje a padá
   * volným pádem (parabola). Jako skutečný proud je u okraje široký
   * a pádem se zužuje. (Kávu UVNITŘ šálku kreslí ballerina.js.)
   */
  vykresliProud(ctx) {
    const utok = this.boss.utok;
    if (!(utok instanceof Kava) || !utok.tece) return;
    const s = this.boss.smer;
    const okraj = bodSalku(this.boss, s * 57, -310);
    // Čelo proudu na začátku teprve padá – má stejné zrychlení jako proud.
    const konecY = Math.min(this.y + 5, okraj.y + (PAD_KAVY * this.cas * this.cas) / 2);
    const dobaPadu = Math.sqrt((2 * (konecY - okraj.y)) / PAD_KAVY);
    // Dochází-li káva v šálku, proud zeslábne.
    const sila = Math.min(1, 0.25 + this.boss.kavaVSalku * 5);
    // Body levého a pravého kraje proudu odshora dolů.
    const vnejsi = [];
    const vnitrni = [];
    for (let i = 0; i <= 16; i++) {
      const t = (dobaPadu * i) / 16;
      const y = okraj.y + (PAD_KAVY * t * t) / 2;
      // Dole se proud maličko vlní (čím níž, tím víc).
      const vlneni = Math.sin(y / 26 - this.t * 22) * Math.min(t * 5, 1.6);
      const x = okraj.x + s * 70 * t + vlneni;
      const pul = (5.5 + 7 * Math.exp(-t * 9)) * sila;
      vnejsi.push([x + s * pul, y - (i === 0 ? 7 : 0)]);
      vnitrni.push([x - s * pul, y + (i === 0 ? 3 : 0)]);
    }
    // Začátek leží uvnitř šálku, ať proud plynule naváže na kávu v něm.
    const uvnitr = bodSalku(this.boss, s * 40, -310);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = BARVY.kava;
    ctx.beginPath();
    ctx.moveTo(uvnitr.x, uvnitr.y + 4);
    ctx.quadraticCurveTo(okraj.x, okraj.y - 14, ...vnejsi[0]);
    for (const bod of vnejsi) ctx.lineTo(...bod);
    for (const bod of vnitrni.slice().reverse()) ctx.lineTo(...bod);
    ctx.closePath();
    ctx.fill();
    // Obrys jen po stranách – nahoře navazuje na kávu, dole na hladinu.
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2.5;
    for (const strana of [vnejsi, vnitrni]) {
      ctx.beginPath();
      for (const bod of strana) ctx.lineTo(...bod);
      ctx.stroke();
    }
    // Tenký odlesk, který se směrem dolů ztrácí.
    const lesk = ctx.createLinearGradient(0, okraj.y, 0, okraj.y + 150);
    lesk.addColorStop(0, 'rgba(214, 160, 104, 0.9)');
    lesk.addColorStop(1, 'rgba(214, 160, 104, 0)');
    ctx.strokeStyle = lesk;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 1; i <= 16; i++) ctx.lineTo(vnejsi[i][0] - s * 5, vnejsi[i][1]);
    ctx.stroke();
    // Kde proud dopadá: kapky odskakují obloukem a po hladině se
    // rozbíhají kruhy.
    if (konecY >= this.y) {
      const x = okraj.x + s * 70 * dobaPadu;
      ctx.strokeStyle = BARVY.kavaSvetla;
      for (let i = 0; i < 2; i++) {
        const t = (this.t * 1.4 + i / 2) % 1;
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        ctx.ellipse(x, this.y, 12 + 46 * t, 3 + 5 * t, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const t = (this.t * 2.3 + i * 0.37) % 1;
        const smer = ((i * 7) % 5) - 2; // různě do stran
        ctx.beginPath();
        ctx.arc(x + smer * 15 * t + Math.sign(smer || 1) * 6, this.y - (14 + i * 4) * 4 * t * (1 - t), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/** Zrychlení padající kávy (px/s²) – pomalejší než Sahur, ať proud vynikne. */
const PAD_KAVY = 1800;

/** Barva kávy [r, g, b] smíchaná s mlékem (podil 0 = káva, 1 = bílá). */
function smichej(kava, podil, pruhlednost) {
  const mleko = [250, 243, 228];
  const barva = kava.map((c, i) => Math.round(c + (mleko[i] - c) * podil));
  return `rgba(${barva.join(', ')}, ${pruhlednost})`;
}

/**
 * Bod šálku v souřadnicích světa. Místní souřadnice jsou jako v kresbě
 * baletky (počátek na špičce nohy, okraj šálku na ±62, -310). Nejdřív
 * se otočí samotný šálek kolem krku (naklonHlavy), pak celé tělo kolem
 * špičky nohy (naklon).
 */
function bodSalku(boss, lx, ly) {
  const krk = -214;
  const hlava = otoc(lx, ly - krk, boss.naklonHlavy);
  const telo = otoc(hlava.x, hlava.y + krk, boss.naklon);
  return { x: boss.stredX + telo.x, y: boss.spodek + telo.y };
}

function otoc(x, y, uhel) {
  return { x: x * Math.cos(uhel) - y * Math.sin(uhel), y: x * Math.sin(uhel) + y * Math.cos(uhel) };
}
