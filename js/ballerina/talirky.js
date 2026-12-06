// =============================================================
// talirky.js – útok "talířky": talíř se roztříští a zpomalí se čas
// =============================================================
// Průběh:
//   'odstup'  – odklouže ke zdi, dál od Sahura (stojí-li tam už, zůstane),
//   'napriah' – drží talířek; přes sál se zaleskne čára, kudy poletí,
//   'strepy'  – talíř proletí bleskově ve výšce hlavy až ke zdi
//               (skrčit se nebo přeskočit) a roztříští se. Střepy
//               vyletí obloukem přes celý sál a pod stropem se
//               extrémně ZPOMALÍ ČAS – jen Sahur běhá normálně. Podle
//               drah střepů musí najít mezeru a stoupnout si do ní,
//               než se čas zase rozběhne a všechny dopadnou.
// =============================================================

import { TALIRKY, HRAC, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';
import { vykresliTalirek } from './kresba.js';

export class Talirky {
  constructor() {
    this.faze = 'odstup';
    this.cas = 0;
    this.cilX = 0;
    this.talir = null;
    this.strepy = null;
  }

  /** @param {import('./ballerina.js').Ballerina} boss */
  zacni(boss, svet, hrac) {
    this.cilX = boss.mistoUKraje(hrac, TALIRKY.odstup);
    boss.ruce = 'roztazene';
    boss.drziTalirek = true;
  }

  aktualizuj(dt, boss, svet, hrac) {
    if (this.faze === 'odstup') {
      if (boss.klouzej(this.cilX, dt)) {
        boss.toceni = 0;
        boss.otocSeK(hrac);
        this.talir = new Talir(boss.stredX + boss.smer * 60, boss.smer);
        svet.strelyBosse.push(this.talir);
        this.faze = 'napriah';
        this.cas = TALIRKY.napriah;
      }
      return false;
    }

    if (this.faze === 'napriah') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.talir.hod();
        boss.drziTalirek = false;
        boss.noha = { typ: 'passe', mira: 1 };
        this.faze = 'strepy';
      }
      return false;
    }

    // faze === 'strepy': talíř doletěl ke zdi → roztříští se.
    if (this.strepy === null) {
      boss.toceni += dt * 14;
      if (!this.talir.zivy) {
        this.strepy = new Strepy(this.talir.x, boss, hrac);
        svet.strelyBosse.push(this.strepy);
        svet.otres = TALIRKY.otres;
      }
      return false;
    }
    // Točí se v piruetě – ve zpomaleném čase i ona skoro stojí.
    boss.toceni += dt * 14 * this.strepy.tempo;
    if (this.strepy.skodi || !this.strepy.vybuchlo) return false;
    boss.toceni = 0;
    boss.noha = null;
    return true;
  }

  /** Kterým směrem útočí (viz Boss.jeZaZady). Střepy už
   *  padají všude, ty se nepřeruší. */
  get smerUtoku() {
    return this.faze === 'napriah' ? this.talir.smer : 0;
  }

  /** Sahur je za zády → útok končí. */
  prerus(boss) {
    this.talir.zivy = false;
    boss.postoj();
  }
}

/** Letící talíř. Než ho hodí, jen se leskne čára, kudy poletí. */
export class Talir {
  constructor(x, smer) {
    this.x = x;
    this.y = UROVEN_PODLAHY - TALIRKY.vyskaLetu;
    this.smer = smer;
    this.t = 0;
    this.hozeny = false;
    this.zivy = true;
    this.skodi = false;
  }

  get hitbox() {
    const r = TALIRKY.polomer;
    return { x: this.x - r, y: this.y - r * 0.6, sirka: 2 * r, vyska: r * 1.2 };
  }

  hod() {
    this.hozeny = true;
    this.skodi = true;
  }

  aktualizuj(dt) {
    this.t += dt;
    if (!this.hozeny) return;
    this.x += this.smer * TALIRKY.rychlost * dt;
    const r = TALIRKY.polomer;
    if (this.x < r || this.x > SIRKA_PLATNA - r) {
      this.x = Math.min(Math.max(this.x, r), SIRKA_PLATNA - r);
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    ctx.save();
    ctx.strokeStyle = BARVY.talirek;
    if (!this.hozeny) {
      // Varování: čára se protáhne přes sál až ke zdi a sílí.
      const t = Math.min(this.t / TALIRKY.napriah, 1);
      const zed = this.smer === 1 ? SIRKA_PLATNA : 0;
      ctx.globalAlpha = 0.25 + 0.6 * t;
      ctx.lineWidth = 2 + 3 * t;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + (zed - this.x) * Math.min(t * 2, 1), this.y);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // Za letícím talířem dlouhá světlá šmouha.
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.smer * 190, this.y);
    ctx.stroke();
    ctx.restore();
    vykresliTalirek(ctx, this.x, this.y, 0);
  }
}

/**
 * Všechny střepy jednoho talíře (jeden objekt). Mají vlastní čas
 * (this.t), který běží různě rychle (tempo):
 *   normálně nahoru → skoro se zastaví → normálně dolů na podlahu.
 * Dopadnou po celém sále hustě vedle sebe, jen v jednom místě
 * zůstane mezera.
 */
export class Strepy {
  /**
   * @param {number} x – kde se talíř roztříštil (u zdi)
   * @param {import('./ballerina.js').Ballerina} boss
   * @param {import('../hrac.js').Hrac} hrac
   */
  constructor(x, boss, hrac) {
    this.t = 0;                                    // čas střepů
    this.zivy = true;
    this.skodi = false;
    const mezera = TALIRKY.mezera[boss.vztek];
    this.mezeraX = vyberMezeru(boss, hrac);
    this.zpomaleni = delkaZpomaleni(boss, hrac, this.mezeraX); // s, kolik ho ještě zbývá
    this.kusy = [];
    const pocet = TALIRKY.strepu;
    for (let i = 0; i < pocet; i++) {
      const cil = ((i + 0.3 + boss.nahoda() * 0.4) / pocet) * SIRKA_PLATNA;
      const doba = TALIRKY.let[0] + boss.nahoda() * (TALIRKY.let[1] - TALIRKY.let[0]);
      const kus = new Strep(x, cil, doba, boss.nahoda);
      // Kudy projde výškou stojícího Sahura? Do mezery nesmí.
      const vstup = kus.misto(kus.casVeVysce(HRAC.vyska + TALIRKY.polomerStrepu)).x;
      const od = Math.min(vstup, cil) - TALIRKY.polomerStrepu;
      const do_ = Math.max(vstup, cil) + TALIRKY.polomerStrepu;
      if (do_ < this.mezeraX - mezera / 2 || od > this.mezeraX + mezera / 2) this.kusy.push(kus);
    }
  }

  /** Už letěly střepy vzhůru a začaly být nebezpečné? */
  get vybuchlo() {
    return this.t >= TALIRKY.zacatekZpomaleni;
  }

  /** Stojí právě čas? */
  get zpomaleno() {
    return this.vybuchlo && this.zpomaleni > 0;
  }

  /** Jak rychle střepům běží čas (1 = normálně). */
  get tempo() {
    return this.zpomaleno ? TALIRKY.tempo : 1;
  }

  get hitbox() {
    return { x: 0, y: 0, sirka: 0, vyska: 0 };
  }

  zasahuje(hrac) {
    const r = TALIRKY.polomerStrepu;
    return this.kusy.some((kus) => {
      if (this.t >= kus.doba) return false; // už dopadl
      const { x, y } = kus.misto(this.t);
      return prekryvaji({ x: x - r, y: y - r, sirka: 2 * r, vyska: 2 * r }, hrac);
    });
  }

  aktualizuj(dt) {
    const tempo = this.tempo;
    if (this.zpomaleno) this.zpomaleni = odectiCas(this.zpomaleni, dt);
    this.t += dt * tempo;
    // Cestou nahoru od zdi ještě nezraňují (Sahur může stát hned vedle).
    const konec = Math.max(...this.kusy.map((kus) => kus.doba));
    this.skodi = this.vybuchlo && this.t < konec;
    if (this.t > konec + TALIRKY.mizeni) this.zivy = false;
  }

  vykresli(ctx) {
    ctx.save();
    if (this.zpomaleno) {
      // Zpomalený čas: sál zmodrá a je vidět, kam který střep letí.
      ctx.fillStyle = 'rgba(70, 110, 210, 0.2)';
      ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
      ctx.strokeStyle = BARVY.talirek;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.5;
      for (const kus of this.kusy) {
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const { x, y } = kus.misto(this.t + ((kus.doba - this.t) * i) / 10);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const kus of this.kusy) kus.vykresli(ctx, this.t);
    ctx.restore();
  }
}

/** Jeden střep: letí obloukem (parabola) od zdi na dané místo podlahy. */
class Strep {
  /**
   * @param {number} x0 – odkud letí
   * @param {number} cil – x, kam dopadne
   * @param {number} doba – s, za jak dlouho dopadne
   * @param {() => number} nahoda
   */
  constructor(x0, cil, doba, nahoda) {
    this.x0 = x0;
    this.doba = doba;
    this.vx = (cil - x0) / doba;
    // Rychlost nahoru taková, aby byl přesně za "doba" na podlaze.
    this.vy = (TALIRKY.gravitace * doba) / 2 - TALIRKY.vyskaLetu / doba;
    this.uhel = nahoda() * Math.PI * 2;
    this.otaceni = (nahoda() - 0.5) * 16;
    this.velikost = 10 + nahoda() * 5;
  }

  /** Kde je v čase t (po dopadu zůstane ležet). */
  misto(t) {
    const cas = Math.min(t, this.doba);
    const vyska = TALIRKY.vyskaLetu + this.vy * cas - (TALIRKY.gravitace * cas * cas) / 2;
    return { x: this.x0 + this.vx * cas, y: UROVEN_PODLAHY - vyska };
  }

  /** Kdy cestou DOLŮ proletí danou výškou nad zemí. */
  casVeVysce(vyska) {
    const g = TALIRKY.gravitace;
    return (this.vy + Math.sqrt(this.vy * this.vy - 2 * g * (vyska - TALIRKY.vyskaLetu))) / g;
  }

  vykresli(ctx, t) {
    const { x, y } = this.misto(t);
    const v = this.velikost;
    ctx.save();
    // Po dopadu zmizí.
    ctx.globalAlpha = Math.min(Math.max(1 - (t - this.doba) / TALIRKY.mizeni, 0), 1);
    ctx.translate(x, y);
    ctx.rotate(this.uhel + this.otaceni * Math.min(t, this.doba));
    ctx.beginPath();
    ctx.moveTo(-v, v * 0.6);
    ctx.lineTo(-v * 0.2, -v);
    ctx.lineTo(v, v * 0.3);
    ctx.lineTo(v * 0.2, v * 0.8);
    ctx.closePath();
    ctx.fillStyle = BARVY.talirek;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.fill();
    ctx.stroke();
    // Kousek zlatého proužku z talířku.
    ctx.beginPath();
    ctx.moveTo(-v * 0.4, v * 0.35);
    ctx.lineTo(v * 0.4, v * 0.1);
    ctx.strokeStyle = BARVY.zlato;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** Střed mezery: náhodně v okně kolem Sahura, ale ne u baletky ani za ní. */
function vyberMezeru(boss, hrac) {
  const sahur = hrac.x + hrac.sirka / 2;
  // Okno se vejde do sálu: u zdi se celé posune na druhou stranu.
  const okno = TALIRKY.oknoMezery;
  let od = Math.min(Math.max(sahur - okno / 2, 0), SIRKA_PLATNA - okno);
  let do_ = od + okno;
  od = Math.max(od, TALIRKY.mezeraOdZdi);
  do_ = Math.min(do_, SIRKA_PLATNA - TALIRKY.mezeraOdZdi);
  if (sahur > boss.stredX) od = Math.max(od, boss.stredX + TALIRKY.mezeraOdBaletky);
  else do_ = Math.min(do_, boss.stredX - TALIRKY.mezeraOdBaletky);
  if (od < do_) return od + boss.nahoda() * (do_ - od);
  // Na jeho straně není místo → zůstane nad Sahurem.
  return Math.min(Math.max(sahur, TALIRKY.mezeraOdZdi), SIRKA_PLATNA - TALIRKY.mezeraOdZdi);
}

/** Na jak dlouho se zpomalí čas: podle toho, jak daleko mezera je. */
function delkaZpomaleni(boss, hrac, mezeraX) {
  const { zaklad, proVzdalenost, rychlost, nejmin } = TALIRKY.zpomaleni;
  const vzdalenost = Math.abs(mezeraX - (hrac.x + hrac.sirka / 2));
  return Math.max(zaklad[boss.vztek] + (vzdalenost - proVzdalenost[boss.vztek]) / rychlost, nejmin);
}
