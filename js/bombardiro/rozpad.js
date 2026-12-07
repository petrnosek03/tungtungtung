// =============================================================
// rozpad.js – velkolepý konec Bombardira: exploze a dvě půlky
// =============================================================
// Vznikne při dopadu (viz PorazkaBosse ve scenky.js). Od té chvíle se
// místo celého letadla kreslí tohle:
//   - záblesk, obří výbuch, tlaková vlna po zemi a hřib kouře,
//   - příď (hlava s křídly) a ocas odletí každý na jinou stranu,
//     dopadnou a hoří; ocas zůstane zapíchnutý v zemi,
//   - plechy, zuby a listy vrtulí se rozletí po ranveji.
// Všechno se počítá z času od dopadu (cas). Nic z toho nezraňuje.
// =============================================================

import { UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA, BARVY } from '../config.js';
import { vykresliBombardira } from './kresba.js';

// Kde se letadlo zlomí: klikatá čára v souřadnicích kresby (kresba.js).
const ZLOM = [[-52, -70], [-52, -18], [-57, -9], [-49, 0], [-57, 9], [-50, 18], [-56, 30], [-54, 70]];

// Půlky: střed v kresbě, kam doletí (px od výbuchu; kladné = kam kouká
// nos), jak vysoko, jak leží (úhel), kolik px nad zemí je pak střed
// a kolikrát se v letu přetočí. "okraj" = kde kresba půlky končí,
// "ohen" = velikost plamenů.
const PULKY = {
  prid: { stred: [35, 5], kam: 150, vyska: 190, doba: 0.8, uhel: 0.12, nadZemi: 64, otocek: -1, okraj: 200, ohen: 0.9 },
  ocas: { stred: [-88, -4], kam: -115, vyska: 300, doba: 1, uhel: 1, nadZemi: 74, otocek: 2, okraj: -200, ohen: 0.7 },
};

const G = 1900; // px/s² – gravitace trosek

export class Rozpad {
  /**
   * @param {number} x – kde vybuchl
   * @param {number} smer – kam koukal (-1 doleva, 1 doprava)
   * @param {number} meritko – zvětšení kresby bosse
   */
  constructor(x, smer, meritko) {
    this.x = x;
    this.smer = smer;
    this.meritko = meritko;
    this.cas = 0;
    this.trosky = [];
    for (let i = 0; i < 22; i++) {
      this.trosky.push({
        druh: ['plech', 'plech', 'zub', 'vrtule'][i % 4],
        vx: (i % 2 === 0 ? -1 : 1) * (80 + Math.random() * 520),
        vy: 500 + Math.random() * 650,
        toceni: (Math.random() - 0.5) * 24,
        r: 7 + Math.random() * 9,
      });
    }
  }

  aktualizuj(dt) {
    this.cas += dt;
  }

  /** Otřes obrazu: velký při výbuchu, menší při dopadu půlek. */
  get otres() {
    const dopady = Object.values(PULKY).map((p) => (this.cas > p.doba ? 0.15 - (this.cas - p.doba) : 0));
    return Math.max(0.5 - this.cas, ...dopady, 0);
  }

  /** Kde je půlka a jak je otočená. */
  poloha(p) {
    const t = Math.min(this.cas / p.doba, 1);
    const zacatek = UROVEN_PODLAHY - 130;
    const konec = UROVEN_PODLAHY - p.nadZemi;
    return {
      x: this.x + this.smer * p.kam * t,
      y: zacatek + (konec - zacatek) * t - 4 * p.vyska * t * (1 - t),
      uhel: this.smer * (p.uhel + (1 - t) * p.otocek * Math.PI * 2),
      lezi: t === 1,
    };
  }

  /** Odkud se má kouřit (čte scénka, která kouř vypouští). */
  get ohniska() {
    return Object.values(PULKY).map((p) => this.poloha(p));
  }

  vykresli(ctx, boss) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.vykresliSpaleninu(ctx);
    this.vykresliHrib(ctx);
    this.vykresliPulku(ctx, boss, PULKY.ocas);
    this.vykresliPulku(ctx, boss, PULKY.prid);
    this.vykresliTrosky(ctx);
    this.vykresliVybuch(ctx);
    ctx.restore();
  }

  /** Černý flek na ranveji. */
  vykresliSpaleninu(ctx) {
    ctx.fillStyle = 'rgba(25, 18, 14, 0.55)';
    ctx.beginPath();
    ctx.ellipse(this.x, UROVEN_PODLAHY + 8, 230 * Math.min(this.cas * 5, 1), 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  vykresliPulku(ctx, boss, p) {
    const { x, y, uhel, lezi } = this.poloha(p);
    const m = this.meritko;
    ctx.save();
    // Co je pod zemí, není vidět (zapíchnutý ocas).
    ctx.beginPath();
    ctx.rect(-100, -800, SIRKA_PLATNA + 200, UROVEN_PODLAHY + 808);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(uhel);
    ctx.scale(this.smer * m, m);
    ctx.translate(-p.stred[0], -p.stred[1]);
    // Výřez: jen jedna strana od zlomu.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.okraj, -70);
    for (const [zx, zy] of ZLOM) ctx.lineTo(zx, zy);
    ctx.lineTo(p.okraj, 70);
    ctx.clip();
    vykresliBombardira(ctx, {
      cas: boss.cas,
      linka: 3 / m,
      celist: lezi ? 0.25 : 0.9,
      vrtule: Math.min(this.cas, p.doba) * 12,
      pohled: boss.pohled,
      vyraz: 'motaSe',
      zasazen: false,
      bomba: false,
    });
    ctx.restore();
    // Roztržený okraj: tmavá klikatá čára jen přes trup, uvnitř žhne.
    for (const [sirka, barva] of [[8, BARVY.hracObrys], [3, BARVY.vybuch]]) {
      ctx.strokeStyle = barva;
      ctx.lineWidth = sirka;
      ctx.beginPath();
      for (const [zx, zy] of ZLOM.slice(1, -2)) ctx.lineTo(zx, zy);
      ctx.lineTo(-55, 24);
      ctx.stroke();
    }
    // Oheň v místě zlomu – plameny míří vždy nahoru.
    ctx.translate(-53, 2);
    ctx.scale(this.smer / m, 1 / m);
    ctx.rotate(-uhel);
    plameny(ctx, boss.cas + p.kam, p.ohen);
    ctx.restore();
  }

  vykresliTrosky(ctx) {
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2.5;
    for (const k of this.trosky) {
      // Šikmý vrh; po dopadu troska zůstane ležet.
      const zem = (k.vy + Math.sqrt(k.vy * k.vy + 2 * G * 120)) / G;
      const t = Math.min(this.cas, zem);
      ctx.save();
      ctx.translate(this.x + k.vx * t, UROVEN_PODLAHY - 120 - k.vy * t + (G * t * t) / 2 - 3);
      ctx.rotate(k.toceni * t);
      ctx.beginPath();
      if (k.druh === 'zub') {
        ctx.moveTo(-5, 5);
        ctx.lineTo(0, -10);
        ctx.lineTo(5, 5);
        ctx.fillStyle = BARVY.zuby;
      } else if (k.druh === 'vrtule') {
        ctx.ellipse(0, 0, 20, 4.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#33373a';
      } else {
        ctx.moveTo(-k.r, -k.r * 0.5);
        ctx.lineTo(k.r * 0.6, -k.r * 0.7);
        ctx.lineTo(k.r, k.r * 0.4);
        ctx.lineTo(-k.r * 0.4, k.r * 0.7);
        ctx.fillStyle = '#9a9d92';
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Cípatý výbuch ve třech vrstvách a tlaková vlna po zemi. */
  vykresliVybuch(ctx) {
    const t = this.cas / 0.55; // 0 → 1
    if (t < 1) {
      const rust = 1 - (1 - t) ** 4;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-100, -800, SIRKA_PLATNA + 200, UROVEN_PODLAHY + 812);
      ctx.clip();
      ctx.globalAlpha = Math.min((1 - t) * 3, 1);
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.lineWidth = 5;
      for (const [podil, barva] of [[1, '#c9431f'], [0.78, BARVY.vybuch], [0.54, BARVY.vybuchStred], [0.3, '#ffffff']]) {
        ctx.beginPath();
        for (let i = 0; i < 36; i++) {
          const u = (i / 36) * Math.PI * 2 + podil;
          const r = 330 * podil * rust * (i % 2 === 0 ? 1 : 0.72) * (1 + 0.1 * Math.sin(i * 5));
          ctx.lineTo(this.x + Math.cos(u) * r, UROVEN_PODLAHY - 90 + Math.sin(u) * r);
        }
        ctx.closePath();
        ctx.fillStyle = barva;
        ctx.fill();
        if (podil === 1) ctx.stroke();
      }
      ctx.restore();
    }
    const v = this.cas / 0.8;
    if (v < 1) {
      ctx.globalAlpha = 1 - v;
      ctx.strokeStyle = BARVY.zuby;
      ctx.lineWidth = 16 * (1 - v) + 2;
      ctx.beginPath();
      ctx.ellipse(this.x, UROVEN_PODLAHY + 10, 120 + 1000 * v, 12 + 70 * v, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Bílý záblesk přes celou obrazovku.
    if (this.cas < 0.22) {
      ctx.fillStyle = `rgba(255, 250, 230, ${0.95 * (1 - this.cas / 0.22)})`;
      ctx.fillRect(-100, -100, SIRKA_PLATNA + 200, VYSKA_PLATNA + 200);
    }
  }

  /** Hřib: noha a klobouk z koulí; nejdřív žhnou, pak zčernají a zmizí. */
  vykresliHrib(ctx) {
    const t = this.cas / 2.6;
    if (t >= 1) return;
    const vyska = 330 * (1 - (1 - t) ** 3);
    const zar = Math.max(1 - this.cas / 0.9, 0); // 1 = žhavý, 0 = jen kouř
    const koule = [[0, 0, 46], [-8, 0.25, 40], [8, 0.5, 42], [0, 0.72, 50],
      [-95, 0.86, 50], [95, 0.86, 50], [-52, 1, 66], [52, 1, 66], [0, 1.1, 78]];
    for (const [posun, barva, sila] of [[0, '#4a423c', 1], [-9, '#6d625a', 1], [0, BARVY.vybuch, zar]]) {
      ctx.globalAlpha = Math.min((1 - t) * 1.6, 0.9) * sila;
      ctx.fillStyle = barva;
      ctx.beginPath();
      for (const [dx, dy, r] of koule) {
        const R = r * (0.6 + 0.55 * Math.min(t * 3, 1)) * (posun === 0 ? 1 : 0.8);
        const kx = this.x + dx * Math.min(t * 4, 1.15) + posun;
        const ky = UROVEN_PODLAHY - 40 - dy * vyska + posun;
        ctx.moveTo(kx + R, ky);
        ctx.arc(kx, ky, R, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** Tři plápolající plameny kolem bodu 0, 0. */
function plameny(ctx, cas, velikost) {
  for (const [podil, barva] of [[1, '#e0481f'], [0.68, BARVY.vybuch], [0.36, BARVY.vybuchStred]]) {
    ctx.fillStyle = barva;
    for (const [x, v] of [[-17, 40], [0, 62], [17, 46]]) {
      const vyska = v * podil * velikost * (1 + 0.2 * Math.sin(cas * 17 + x));
      const sirka = 15 * podil * velikost;
      const ohyb = Math.sin(cas * 11 + x) * 7;
      ctx.beginPath();
      ctx.moveTo(x - sirka, 8);
      ctx.quadraticCurveTo(x - sirka, -vyska * 0.4, x + ohyb, -vyska);
      ctx.quadraticCurveTo(x + sirka, -vyska * 0.4, x + sirka, 8);
      ctx.closePath();
      ctx.fill();
    }
  }
}
