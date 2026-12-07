// =============================================================
// pohyb.js – plynulé animace Bombardira (jen pro oko)
// =============================================================
// Útoky jen řeknou "boss je tady a dělá tohle". Pohyb se při každém
// kreslení podívá, co se děje, a podle toho plynule:
//   - naklání letadlo (dolů nosem dolů, nahoru nosem nahoru),
//   - otevírá tlamu, točí vrtulemi a mění výraz oka,
//   - cuká při výstřelu a převaluje se při rotaci,
//   - přidává částice: kouř, prach, nábojnice a bílé čáry za křídly.
// Na hru to nemá žádný vliv – zásahy ani útoky se tím nemění.
// =============================================================

import { UROVEN_PODLAHY, BARVY } from '../config.js';
import { Kulomet } from './kulomet.js';
import { Stremhlav } from './stremhlav.js';
import { Sestreleni } from './sestreleni.js';
import { Mladata } from './mladata.js';
import { Nalet } from './nalet.js';
import { Rotace } from './rotace.js';

const NEJVIC_CASTIC = 140;

export class Pohyb {
  constructor() {
    this.cas = null;       // boss.cas při minulém kreslení
    this.x = 0;            // kde byl minule (kvůli rychlosti)
    this.y = 0;
    this.naklon = 0;
    this.prevalovani = 0;  // úhel převalení při rotaci
    this.celist = 0;
    this.vrtule = 0;       // úhel vrtulí
    this.zpetnyRaz = 0;    // 1 = právě vystřelil, pak klesá k 0
    this.vyraz = 'zly';
    this.bomba = true;     // visí pod ním bomba?
    this.bezBomby = 0;     // s – za jak dlouho se zavěsí další
    this.minule = {};      // co bylo minule (poznáme výstřel, dopad, shoz)
    this.castice = [];
    this.casKoure = 0;
    this.zare = 0;         // jak moc je obloha rudá (0–1, viz letiste.js)
  }

  /** Posune animace o čas, který uběhl od minulého kreslení. */
  posun(boss) {
    const dt = this.cas === null ? 0 : Math.min(Math.max(boss.cas - this.cas, 0), 0.1);
    const skok = this.cas === null || Math.hypot(boss.x - this.x, boss.y - this.y) > 500;
    // Rychlost z posunu (po přenesení mimo obrazovku ji nepočítáme).
    const vx = dt > 0 && !skok ? (boss.x - this.x) / dt : 0;
    const vy = dt > 0 && !skok ? (boss.y - this.y) / dt : 0;
    if (dt > 0 || this.cas === null) {
      this.cas = boss.cas;
      this.x = boss.x;
      this.y = boss.y;
    }
    if (dt === 0) return;

    const utok = boss.utok;
    const lezi = boss.porazen || (utok instanceof Sestreleni && utok.faze !== 'vzlet')
      || (utok instanceof Stremhlav && utok.faze === 'naZemi');
    this.vyraz = 'zly';
    if (lezi) this.vyraz = 'motaSe';
    else if (boss.zurivy) this.vyraz = 'zuri';

    // Když zuří, obloha během vteřiny zrudne; po porážce se vyjasní.
    const cilZare = boss.zurivy && !boss.porazen ? 1 : 0;
    this.zare += Math.min(Math.max(cilZare - this.zare, -dt), dt);

    this.posunNaklon(dt, boss, utok, vy);
    this.posunCelist(dt, boss, utok, lezi);
    // Vrtule: vleže skoro stojí, při rychlém letu se točí víc.
    this.vrtule += dt * (lezi ? 3 : 24 + Math.hypot(vx, vy) / 150);
    this.zpetnyRaz = Math.max(this.zpetnyRaz - dt * 16, 0);
    this.bezBomby = Math.max(this.bezBomby - dt, 0);
    this.bomba = this.bezBomby === 0 && !lezi;

    this.poznejUdalosti(boss, utok);
    this.posunCastice(dt, boss, vx, vy, lezi);
  }

  posunNaklon(dt, boss, utok, vy) {
    const rotuje = utok instanceof Rotace && !boss.porazen;
    this.prevalovani = rotuje ? boss.naklon : boss.prevaleni;
    // Točí se ve vzduchu (sestřelený, poražený) → přesně podle bosse.
    if (boss.porazen || (utok instanceof Sestreleni && utok.faze === 'pad')) {
      this.naklon = boss.naklon;
      return;
    }
    // Po otočkách zpátky do rozmezí -π až π, ať se neodmotává.
    this.naklon = Math.atan2(Math.sin(this.naklon), Math.cos(this.naklon));
    let cil = rotuje ? 0 : boss.naklon;
    if (cil === 0) cil = Math.min(Math.max(vy / 5000, -0.45), 0.35);
    if (utok instanceof Stremhlav && utok.faze === 'naZemi') cil = 0.2; // zabořený nos
    this.naklon += (cil - this.naklon) * (1 - Math.exp(-18 * dt));
  }

  posunCelist(dt, boss, utok, lezi) {
    let cil = boss.zurivy ? 0.15 + Math.sin(boss.cas * 5) * 0.08 : 0.04;
    if (lezi) cil = 0.45;
    if (utok instanceof Kulomet && utok.faze === 'davky' && utok.druhDavky !== 'nizko') {
      cil = utok.druhDavky === 'stena' ? 0.8 : 0.5; // střílí z tlamy
    }
    if (utok instanceof Stremhlav && utok.faze === 'zamek') cil = 0.6;
    if (utok instanceof Stremhlav && utok.faze === 'pad') cil = 1;
    if (utok instanceof Rotace && utok.faze !== 'nastup') cil = 0.7;
    cil = Math.max(cil, boss.otevreniCelisti);
    this.celist += (cil - this.celist) * (1 - Math.exp(-22 * dt));
  }

  /** Porovná, co je jinak než minule: výstřel, shozená bomba, dopad. */
  poznejUdalosti(boss, utok) {
    const ted = {
      utok,
      kulky: utok instanceof Kulomet ? utok.zbyvaKulek : 0,
      vence: utok instanceof Rotace ? utok.zbyva : 0,
      mladata: utok instanceof Mladata ? utok.zbyva : 0,
      bomby: utok instanceof Nalet ? utok.dalsiBomba : 0,
      naZemi: boss.y + boss.vyska >= UROVEN_PODLAHY - 2,
    };
    const m = this.minule;
    if (m.utok === utok) {
      if (ted.kulky < m.kulky || (utok instanceof Kulomet && utok.stavDavky === 'strelba' && m.kulky === 0 && ted.kulky > 0)) {
        this.zpetnyRaz = 1;
        this.pridejNabojnici(boss);
      }
      if (ted.vence < m.vence) {
        this.zpetnyRaz = 1;
        this.pridejKruh(boss);
      }
      if (ted.mladata < m.mladata) this.zpetnyRaz = 1;
      if (ted.bomby > m.bomby) this.bezBomby = 0.12;
    }
    if (ted.naZemi && m.naZemi === false) this.pridejPrach(boss);
    this.minule = ted;
  }

  // ------------------------------------------------------------
  // Částice
  // ------------------------------------------------------------

  /** Bod z kresby letadla (viz kresba.js) přepočítaný do arény. */
  bod(boss, x, y) {
    const m = boss.meritko;
    const u = this.naklon * boss.smer;
    const bx = x * boss.smer * m;
    const by = y * m;
    return {
      x: boss.x + boss.sirka / 2 + bx * Math.cos(u) - by * Math.sin(u),
      y: boss.y + boss.vyska / 2 + boss.houpani + bx * Math.sin(u) + by * Math.cos(u),
    };
  }

  pridej(castice) {
    if (this.castice.length < NEJVIC_CASTIC) this.castice.push({ t: 0, vx: 0, vy: 0, ...castice });
  }

  pridejNabojnici(boss) {
    const { x, y } = this.bod(boss, 30, 30);
    this.pridej({
      druh: 'nabojnice', x, y, doba: 0.7, uhel: Math.random() * 6,
      vx: -boss.smer * (80 + Math.random() * 160), vy: -220 - Math.random() * 160,
    });
  }

  /** Po výstřelu věnce se od letadla rozběhne tenký kruh. */
  pridejKruh(boss) {
    this.pridej({ druh: 'kruh', x: boss.x + boss.sirka / 2, y: boss.y + boss.vyska / 2, doba: 0.3 });
  }

  pridejPrach(boss) {
    for (let i = 0; i < 16; i++) {
      const strana = i % 2 === 0 ? -1 : 1;
      this.pridej({
        druh: 'prach', x: boss.x + boss.sirka / 2 + strana * Math.random() * 130, y: UROVEN_PODLAHY - 6,
        r: 10 + Math.random() * 14, doba: 0.5 + Math.random() * 0.4,
        vx: strana * (90 + Math.random() * 260), vy: -30 - Math.random() * 120,
      });
    }
  }

  posunCastice(dt, boss, vx, vy, lezi) {
    // Kouř z motorů: v zuřivosti a když leží. Ve scénce porážky kouří sám.
    this.casKoure -= dt;
    if (this.casKoure <= 0 && (boss.zurivy || lezi) && !boss.porazen) {
      this.casKoure = 0.06;
      for (const [x, y] of [[-16, 26], [-8, -27]]) {
        this.pridej({ druh: 'kour', ...this.bod(boss, x, y), r: 6 + Math.random() * 5, doba: 0.7, vx: -boss.smer * 60, vy: -50 });
      }
    }
    // Bílé čáry za konci křídel, když letí hodně rychle.
    if (Math.hypot(vx, vy) > 900 && !lezi) {
      for (const [x, y] of [[-44, 45], [-42, -48]]) {
        const konec = this.bod(boss, x, y);
        this.pridej({ druh: 'cara', ...konec, x2: konec.x - vx * dt, y2: konec.y - vy * dt, doba: 0.25 });
      }
    }
    for (const c of this.castice) {
      c.t += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.druh === 'nabojnice') {
        c.vy += 1600 * dt;
        if (c.y > UROVEN_PODLAHY - 3) {
          c.y = UROVEN_PODLAHY - 3;
          c.vy *= -0.4; // odskočí od země
        }
      }
    }
    this.castice = this.castice.filter((c) => c.t < c.doba);
  }

  /** Kouř a čáry – za letadlem. */
  vykresliVzadu(ctx) {
    ctx.save();
    for (const c of this.castice) {
      const zbyva = 1 - c.t / c.doba;
      if (c.druh === 'kour') {
        ctx.globalAlpha = zbyva * 0.5;
        ctx.fillStyle = BARVY.kourMotoru;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r * (1 + (1 - zbyva) * 1.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (c.druh === 'cara') {
        ctx.globalAlpha = zbyva * 0.75;
        ctx.strokeStyle = BARVY.zuby;
        ctx.lineWidth = 4 * zbyva;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x2, c.y2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Prach, nábojnice, kruh a vír při převalování – před letadlem. */
  vykresliVpredu(ctx, boss) {
    ctx.save();
    for (const c of this.castice) {
      const zbyva = 1 - c.t / c.doba;
      if (c.druh === 'prach') {
        ctx.globalAlpha = zbyva * 0.75;
        ctx.fillStyle = BARVY.prach;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r * (1 + (1 - zbyva)), 0, Math.PI * 2);
        ctx.fill();
      } else if (c.druh === 'nabojnice') {
        ctx.globalAlpha = Math.min(zbyva * 3, 1);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.uhel + c.t * 18);
        ctx.fillStyle = BARVY.zlato;
        ctx.strokeStyle = BARVY.hracObrys;
        ctx.lineWidth = 1.5;
        ctx.fillRect(-5, -2, 10, 4);
        ctx.strokeRect(-5, -2, 10, 4);
        ctx.restore();
      } else if (c.druh === 'kruh') {
        ctx.globalAlpha = zbyva * 0.8;
        ctx.strokeStyle = BARVY.zablesk;
        ctx.lineWidth = 7 * zbyva;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 60 + (1 - zbyva) * 130, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Vír: oblouky obíhají kolem převalujícího se letadla.
    if (this.prevalovani > 0 && !boss.porazen) {
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = BARVY.zuby;
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        const zacatek = this.prevalovani * 2 + i;
        ctx.beginPath();
        ctx.ellipse(boss.x + boss.sirka / 2 + i * 58, boss.y + boss.vyska / 2, 16, 84 - Math.abs(i) * 9, 0, zacatek, zacatek + 1.7);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
