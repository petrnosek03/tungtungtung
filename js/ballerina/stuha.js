// =============================================================
// stuha.js – útok "stuha": švihy gymnastickou stuhou přes podlahu
// =============================================================
// Průběh:
//   'napriah' – zvedne ruku se stuhou (varování),
//   'svihy'   – dvakrát po sobě: na podlaze se ukáže třpytivý pás
//               (tam, kde Sahur právě stojí), po chvilce přes něj
//               stuha prudce švihne. Pás je široký a vysoký – vyjít
//               z něj včas nejde a přeskočit taky ne. Je potřeba
//               trefit KOTOUL (nezranitelnost) přesně do švihu.
//   Finta (v zuřivosti první stuha a pak každá druhá) – pak odklouže ke zdi a začne jako
//               útok noty ('odstup', 'gesto'), ale místo první noty
//               přijde ještě jeden švih.
// Každý pás je samostatný objekt (PasStuhy) v svet.strelyBosse.
// =============================================================

import { STUHA, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { Noty } from './noty.js';

export class Stuha {
  constructor() {
    this.faze = 'napriah';
    this.cas = 0;
    this.zbyva = 0;
    this.posledniPas = null;
    this.noty = null; // předstírané noty (finta)
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cas = STUHA.napriah;
    this.zbyva = STUHA.pocet;
    boss.otocSeK(hrac);
    boss.ruce = 'stuha';
    boss.uhelRuky = -Math.PI / 2; // ruka nahoru
    boss.noha = { typ: 'passe', mira: 0 };
  }

  aktualizuj(dt, boss, svet, hrac) {
    if (this.predstira) {
      this.predstirejNoty(dt, boss, svet, hrac);
      return false;
    }
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'napriah') {
      boss.noha.mira = 1 - this.cas / STUHA.napriah;
      if (this.cas === 0) this.faze = 'svihy';
      return false;
    }

    // faze === 'svihy'
    if (this.cas === 0 && this.zbyva > 0) {
      this.svihni(boss, svet, hrac);
      this.zbyva -= 1;
      this.cas = STUHA.varovani + STUHA.svih + STUHA.mezi[boss.vztek];
    }
    // Ruka míří k pásu: při varování napřažená, při švihu švihne dolů.
    if (this.posledniPas !== null && this.posledniPas.zivy) {
      const dlan = boss.dlanSeStuhou;
      const k = this.posledniPas.x - dlan.x;
      const nahoru = this.posledniPas.faze === 'varovani' ? -0.9 : 0.5;
      boss.uhelRuky = Math.atan2(nahoru, Math.sign(k) || 1);
      boss.smer = Math.sign(k) || boss.smer;
    }
    // Hotovo, až dozní poslední pás.
    if (this.zbyva > 0 || this.posledniPas.zivy) return false;
    if (this.noty !== null || !boss.zurivy) return true;
    boss.stuhVZurivosti += 1;
    if (boss.stuhVZurivosti % 2 === 0) return true; // finta jen při 1., 3., 5.…
    boss.postoj();
    this.noty = new Noty();
    this.noty.zacni(boss, svet, hrac);
    const klouze = Math.abs(this.noty.cilX - boss.stredX) >= STUHA.posunFinty;
    this.noty.cas = klouze ? STUHA.gestoFinty : STUHA.gestoFintyNaMiste;
    this.faze = this.noty.faze;
    return false;
  }

  /** Právě předstírá noty? (kvůli výrazu ve tváři) */
  get predstira() {
    return this.faze === 'odstup' || this.faze === 'gesto';
  }

  /** Finta: opravdový začátek not – ale než vyletí první, švihne stuha. */
  predstirejNoty(dt, boss, svet, hrac) {
    this.noty.aktualizuj(dt, boss, svet, hrac);
    this.faze = this.noty.faze;
    if (this.faze !== 'melodie') return;
    this.noty.prerus(boss); // osnova zmizí, žádná nota nevyletí
    boss.ruce = 'stuha';
    boss.noha = { typ: 'passe', mira: 1 };
    this.svihni(boss, svet, hrac);
    this.faze = 'svihy';
  }

  /** Ukáže pás tam, kde Sahur právě stojí; za chvíli jím švihne stuha. */
  svihni(boss, svet, hrac) {
    this.posledniPas = new PasStuhy(hrac.x + hrac.sirka / 2, boss);
    svet.strelyBosse.push(this.posledniPas);
    zahraj('stuhaVarovani', this.posledniPas.x);
  }
}

/** px – délka konce stuhy vystřiženého do V. */
const KONEC_STUHY = 26;

/**
 * Pás podlahy, přes který stuha švihne:
 *   'varovani' – třpytivá přerušovaná čára a jiskry (neškodí),
 *   'svih'     – stuha prolétne pásem ve vlnách (zraňuje),
 *   'dozvuk'   – stuha zmizí (neškodí).
 */
export class PasStuhy {
  /**
   * @param {number} x – střed pásu
   * @param {import('./ballerina.js').Ballerina} boss – odkud stuha vychází
   */
  constructor(x, boss) {
    this.x = x;
    this.boss = boss;
    this.faze = 'varovani';
    this.cas = STUHA.varovani;
    this.zivy = true;
    this.skodi = false;
    this.t = 0;           // čas od vzniku – pro animaci
  }

  get hitbox() {
    return {
      x: this.x - STUHA.sirkaPasu / 2,
      y: UROVEN_PODLAHY - STUHA.vyskaPasu,
      sirka: STUHA.sirkaPasu,
      vyska: STUHA.vyskaPasu,
    };
  }

  /** Ohrožuje po celou dobu (pauza bosse počká, až dozní). */
  ohrozuje() {
    return this.faze !== 'dozvuk';
  }

  aktualizuj(dt) {
    this.t += dt;
    this.cas = odectiCas(this.cas, dt);
    if (this.cas > 0) return;
    if (this.faze === 'varovani') {
      this.faze = 'svih';
      this.cas = STUHA.svih;
      this.skodi = true;
      zahraj('svihStuhy', this.x);
    } else if (this.faze === 'svih') {
      this.faze = 'dozvuk';
      this.cas = STUHA.dozvuk;
      this.skodi = false;
    } else {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const pul = STUHA.sirkaPasu / 2;
    const levy = Math.max(this.x - pul, 0);
    const pravy = Math.min(this.x + pul, SIRKA_PLATNA);
    ctx.save();
    ctx.lineCap = 'round';
    if (this.faze === 'varovani') {
      const postup = 1 - this.cas / STUHA.varovani; // 0 → 1
      // Světlý pruh na podlaze – sílí, jak se blíží švih.
      ctx.fillStyle = `rgba(231, 115, 154, ${0.12 + 0.22 * postup})`;
      ctx.fillRect(levy, UROVEN_PODLAHY - STUHA.vyskaPasu, pravy - levy, STUHA.vyskaPasu);
      // Přerušovaná vlnka podél pásu ve výšce, kudy stuha poletí.
      ctx.strokeStyle = BARVY.stuha;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -this.t * 80;
      vlnka(ctx, levy, pravy, UROVEN_PODLAHY - STUHA.vyskaPasu / 2, 26, this.t * 4);
      ctx.setLineDash([]);
      // Okraje pásu.
      ctx.strokeStyle = `rgba(217, 122, 150, ${0.5 + 0.5 * postup})`;
      ctx.lineWidth = 2;
      for (const x of [levy, pravy]) {
        ctx.beginPath();
        ctx.moveTo(x, UROVEN_PODLAHY);
        ctx.lineTo(x, UROVEN_PODLAHY - STUHA.vyskaPasu);
        ctx.stroke();
      }
      // Jiskry ve středu – čím blíž švih, tím víc a jasněji.
      ctx.fillStyle = BARVY.zablesk;
      for (let i = 0; i < 6; i++) {
        const u = this.t * 5 + i;
        const x = this.x + Math.sin(u * 1.7) * pul * 0.8;
        const y = UROVEN_PODLAHY - STUHA.vyskaPasu / 2 + Math.cos(u * 2.3) * 60;
        ctx.globalAlpha = postup;
        jiskra(ctx, x, y, 4 + 4 * postup);
      }
      // Těsně před švihem pás bílým bliknutím řekne "TEĎ kotoul".
      if (this.cas < STUHA.bliknuti) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 6;
        ctx.strokeRect(levy + 3, UROVEN_PODLAHY - STUHA.vyskaPasu + 3, pravy - levy - 6, STUHA.vyskaPasu - 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(levy, UROVEN_PODLAHY - STUHA.vyskaPasu, pravy - levy, STUHA.vyskaPasu);
      }
      ctx.restore();
      return;
    }
    // Švih: jedna souvislá stuha od dlaně a pak ve vlnách přes celý pás.
    // Stuha zraní jen v krátkém okamžiku švihu, ale vidět je ještě
    // chvíli po něm (dozvuk) – švih tak vypadá plynule.
    const mizeni = this.faze === 'dozvuk' ? Math.min(1, this.cas / (STUHA.dozvuk * 0.5)) : 1;
    ctx.globalAlpha = mizeni;
    const dlan = this.boss.dlanSeStuhou;
    const vyskaStredu = UROVEN_PODLAHY - STUHA.vyskaPasu / 2;
    const zacatek = Math.abs(dlan.x - levy) < Math.abs(dlan.x - pravy) ? levy : pravy;
    const vlny = bodyStuhy(zacatek, zacatek === levy ? pravy : levy, vyskaStredu, STUHA.vyskaPasu / 2 - 16, this.t * 30);
    vykresliStuhu(ctx, [...bodyOdDlane(dlan, vlny), ...vlny]);
    ctx.restore();
  }
}

/** Body vlnící se stuhy od x1 k x2. */
function bodyStuhy(x1, x2, y, a, faze) {
  const smer = Math.sign(x2 - x1);
  const delka = Math.abs(x2 - x1) - KONEC_STUHY; // konec se vejde do pásu
  const body = [];
  for (let d = 0; d <= delka; d += 8) {
    const x = x1 + smer * d;
    body.push({ x, y: y + Math.sin(x / 38 + faze) * a });
  }
  return body;
}

/**
 * Část stuhy od dlaně k první vlně. Je to Bézierova křivka: začíná
 * v dlani, končí v prvním bodě vln a "táhnou" ji dva pomocné body.
 * Druhý leží proti směru vlny, takže křivka do ní vjede bez zlomu.
 */
function bodyOdDlane(dlan, vlny) {
  const [cil, dalsi] = vlny;
  const tah = Math.min(Math.hypot(cil.x - dlan.x, cil.y - dlan.y) * 0.4, 120);
  const krok = Math.hypot(dalsi.x - cil.x, dalsi.y - cil.y);
  const p1 = { x: dlan.x + (cil.x - dlan.x) * 0.4, y: dlan.y - 40 };
  const p2 = { x: cil.x - (dalsi.x - cil.x) / krok * tah, y: cil.y - (dalsi.y - cil.y) / krok * tah };
  const body = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 24; // 0 = dlaň, 1 = první vlna
    const z = 1 - t;
    const bod = (osa) => z ** 3 * dlan[osa] + 3 * z * z * t * p1[osa] + 3 * z * t * t * p2[osa] + t ** 3 * cil[osa];
    body.push({ x: bod('x'), y: bod('y') });
  }
  return body;
}

/** Saténová stuha: tmavý obrys, růžová, jeden odlesk; konec do V. */
function vykresliStuhu(ctx, body) {
  ctx.lineJoin = 'round';
  // Konec natočený po směru stuhy.
  const konec = body[body.length - 1];
  const pred = body[body.length - 2];
  ctx.save();
  ctx.translate(konec.x, konec.y);
  ctx.rotate(Math.atan2(konec.y - pred.y, konec.x - pred.x));
  ctx.beginPath();
  ctx.moveTo(-4, -7);
  ctx.lineTo(KONEC_STUHY, -9);
  ctx.lineTo(KONEC_STUHY * 0.45, 0);
  ctx.lineTo(KONEC_STUHY, 9);
  ctx.lineTo(-4, 7);
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = BARVY.stuha;
  ctx.fill();
  ctx.restore();
  // Obrys celé stuhy, na něj růžová a tenký odlesk kousek nad středem.
  ctx.lineCap = 'butt';
  for (const [sirka, barva, posun] of [[20, BARVY.hracObrys, 0], [14, BARVY.stuha, 0], [3, BARVY.stuhaSvetla, -3]]) {
    ctx.strokeStyle = barva;
    ctx.lineWidth = sirka;
    ctx.beginPath();
    for (const { x, y } of body) ctx.lineTo(x, y + posun);
    ctx.stroke();
  }
}

/** Vlnitá čára od x1 do x2 kolem výšky y (amplituda a, posun fáze). */
function vlnka(ctx, x1, x2, y, a, faze) {
  ctx.beginPath();
  for (let x = x1; x <= x2; x += 8) {
    ctx.lineTo(x, y + Math.sin(x / 38 + faze) * a);
  }
  ctx.stroke();
}

/** Čtyřcípá jiskra. */
function jiskra(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2);
  ctx.lineTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r * 2, y);
  ctx.lineTo(x + r * 0.5, y + r * 0.5);
  ctx.lineTo(x, y + r * 2);
  ctx.lineTo(x - r * 0.5, y + r * 0.5);
  ctx.lineTo(x - r * 2, y);
  ctx.lineTo(x - r * 0.5, y - r * 0.5);
  ctx.closePath();
  ctx.fill();
}
