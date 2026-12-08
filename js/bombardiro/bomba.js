// =============================================================
// bomba.js – bomba z náletu a její výbuch
// =============================================================
// Bomba padá rovně dolů (gravitace) a vybuchne na prvním povrchu
// pod sebou – na plošině, nebo na podlaze. Plošina tedy slouží
// jako kryt: kdo stojí pod ní, je před bombou v bezpečí.
//
// Celou dobu pádu je na povrchu vidět STÍN, který roste, jak se
// bomba blíží. To je "telegraf" – varování, kam bomba dopadne.
//
// Ještě PŘED vypuštěním bomby ukáže nálet na zemi Znacku – obrys
// toho, kam až dosáhne výbuch. Bomba totiž padá jen 0,2 s, což je
// rychleji, než hráč stihne zareagovat; značka mu dá čas navíc.
//
// Znacka, Bomba i Vybuch mají stejné rozhraní jako ostatní střely bosse:
//   hitbox, zivy, skodi, aktualizuj(dt, svet), vykresli(ctx)
// "skodi" říká, jestli dotek zraňuje (značka je jen obrázek).
// =============================================================

import { BOMBA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { tvarBomby } from './kresba.js';
import { zahraj } from '../zvuky.js';

/**
 * Najde nejvyšší povrch pod bodem (x, y): plošinu, nad kterou bod je,
 * nebo podlahu, pokud pod ním žádná plošina není.
 * @returns {number} y-ová souřadnice povrchu
 */
function najdiPovrch(x, y, plosiny) {
  let povrch = UROVEN_PODLAHY;
  for (const plosina of plosiny) {
    const nadPlosinou = x >= plosina.x && x <= plosina.x + plosina.sirka;
    // Plošina musí být pod bombou a výš než dosud nalezený povrch.
    if (nadPlosinou && plosina.y > y && plosina.y < povrch) {
      povrch = plosina.y;
    }
  }
  return povrch;
}

export class Znacka {
  /**
   * @param {number} x – střed budoucího dopadu
   * @param {{plosiny: object[]}} svet
   * @param {number} predstih – za kolik sekund bomba vypadne
   */
  constructor(x, svet, predstih) {
    this.x = x;
    this.povrch = najdiPovrch(x, 0, svet.plosiny);
    this.predstih = predstih;
    this.cas = 0;        // jak dlouho už značka svítí
    this.zivy = true;    // zhasne ji nálet, až nad ní pustí bombu
    this.skodi = false;  // značka je jen varování, nezraňuje
    this.jeZnacka = true; // při sestřelení bosse se značky mažou
  }

  // Značka nezraňuje, hitbox má jen kvůli společnému rozhraní.
  get hitbox() {
    return { x: this.x, y: this.povrch, sirka: 0, vyska: 0 };
  }

  aktualizuj(dt) {
    this.cas += dt;
  }

  vykresli(ctx) {
    // Značka postupně "naskakuje": 0 = právě se objevila, 1 = bomba padá.
    const postup = Math.min(this.cas / this.predstih, 1);
    ctx.save();
    const polosirka = BOMBA.sirkaVybuchu / 2;
    ctx.strokeStyle = BARVY.znacka;
    ctx.fillStyle = BARVY.znacka;
    ctx.lineWidth = 4;

    // Průsvitná výplň, která s blížící se bombou sytí.
    // Obrys je přesně tak široký jako výbuch – hráč vidí, kam až dosáhne.
    ctx.globalAlpha = 0.15 + postup * 0.25;
    ctx.beginPath();
    ctx.ellipse(this.x, this.povrch, polosirka, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Přerušovaný obrys = "tady to bude".
    ctx.globalAlpha = 0.6 + postup * 0.4;
    ctx.setLineDash([12, 8]);
    ctx.stroke();

    // Dvě svislé čárky na krajích – hranice výbuchu jsou vidět
    // i nad zemí, ne jen na ní.
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const kraj of [this.x - polosirka, this.x + polosirka]) {
      ctx.moveTo(kraj, this.povrch);
      ctx.lineTo(kraj, this.povrch - 24);
    }
    ctx.stroke();
    ctx.restore(); // vrátí průhlednost i plnou čáru pro další kreslení
  }
}

export class Bomba {
  /**
   * @param {number} x – střed bomby vodorovně
   * @param {number} y – střed bomby svisle (místo vypuštění)
   * @param {{plosiny: object[], strelyBosse: object[]}} svet
   */
  constructor(x, y, svet) {
    this.x = x;
    this.y = y;
    this.vy = BOMBA.pocatecniRychlost;
    this.polomer = BOMBA.polomer;
    this.vyskaStartu = y;
    this.povrch = najdiPovrch(x, y, svet.plosiny);
    this.zivy = true;
    this.skodi = true;
  }

  get hitbox() {
    return {
      x: this.x - this.polomer,
      y: this.y - this.polomer,
      sirka: this.polomer * 2,
      vyska: this.polomer * 2,
    };
  }

  aktualizuj(dt, svet) {
    // Bomba má vlastní (silnější) gravitaci než Sahur – padá rychleji.
    this.vy = Math.min(this.vy + BOMBA.gravitace * dt, BOMBA.maxRychlost);
    this.y += this.vy * dt;

    // Dopad: spodek bomby se dotkl povrchu → bomba zmizí, vznikne výbuch.
    if (this.y + this.polomer >= this.povrch) {
      this.zivy = false;
      svet.strelyBosse.push(new Vybuch(this.x, this.povrch));
      zahraj('vybuch', this.x);
    }
  }

  vykresli(ctx) {
    // Stín: elipsa na povrchu. "postup" = 0 při vypuštění, 1 při dopadu.
    const postup = (this.y - this.vyskaStartu) / (this.povrch - this.vyskaStartu);
    ctx.beginPath();
    // Stín na konci zhruba odpovídá šířce výbuchu – hráč vidí, kam až to dosáhne.
    const sirkaStinu = BOMBA.sirkaVybuchu / 2;
    ctx.ellipse(this.x, this.povrch, 10 + postup * (sirkaStinu - 10), 4 + postup * 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.stin;
    ctx.fill();

    // Svištící čáry nad bombou a bomba špičkou dolů.
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = BARVY.zuby;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [dx, delka] of [[-24, 50], [0, 80], [24, 50]]) {
      ctx.moveTo(this.x + dx, this.y - this.polomer * 2);
      ctx.lineTo(this.x + dx, this.y - this.polomer * 2 - delka);
    }
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(this.x, this.y);
    tvarBomby(ctx, this.polomer * 0.9, 3);
    ctx.restore();
  }
}

export class Vybuch {
  /**
   * @param {number} x – střed výbuchu
   * @param {number} povrch – y povrchu, na kterém bomba dopadla
   */
  constructor(x, povrch) {
    this.x = x;
    this.povrch = povrch;
    this.cas = 0;       // jak dlouho už výbuch trvá
    this.zivy = true;
    this.skodi = true;  // jen na začátku; pak už je to jen kouř
  }

  get hitbox() {
    return {
      x: this.x - BOMBA.sirkaVybuchu / 2,
      y: this.povrch - BOMBA.vyskaVybuchu,
      sirka: BOMBA.sirkaVybuchu,
      vyska: BOMBA.vyskaVybuchu,
    };
  }

  aktualizuj(dt) {
    this.cas += dt;
    // Malá rezerva (1e-9) kvůli nepřesnosti desetinných čísel – stejný
    // důvod jako u odectiCas v casovac.js.
    this.skodi = this.cas < BOMBA.trvaniVybuchu - 1e-9;
    if (this.cas >= BOMBA.trvaniVybuchu + BOMBA.dohasinani - 1e-9) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const sirka = BOMBA.sirkaVybuchu / 2;
    const vyska = BOMBA.vyskaVybuchu;
    ctx.save();
    ctx.lineJoin = 'round';

    if (!this.skodi) {
      // Dohasínání: šedé obláčky stoupají a mizí. Jiná barva = "už neškodí".
      const zbyva = Math.max(1 - (this.cas - BOMBA.trvaniVybuchu) / BOMBA.dohasinani, 0); // 1 → 0
      ctx.globalAlpha = zbyva * 0.65;
      ctx.fillStyle = BARVY.kour;
      for (const [dx, dy, r] of [[-0.55, 0.3, 26], [0, 0.55, 34], [0.5, 0.35, 28], [-0.15, 0.85, 22], [0.3, 0.8, 18]]) {
        ctx.beginPath();
        ctx.arc(this.x + dx * sirka, this.povrch - dy * vyska - (1 - zbyva) * 25, r * (0.7 + zbyva * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Kreslený výbuch: tři cípaté vrstvy v sobě, rychle vyrostou.
    const postup = this.cas / BOMBA.trvaniVybuchu; // 0 → 1
    const rust = 0.75 + 0.25 * Math.min(postup * 3, 1);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    for (const [podil, barva] of [[1, BARVY.vybuch], [0.68, BARVY.vybuchStred], [0.34, BARVY.zuby]]) {
      ctx.beginPath();
      ctx.moveTo(this.x - sirka * podil * rust, this.povrch);
      // Střídá dlouhé a krátké cípy po půlkruhu zleva doprava.
      for (let i = 1; i < 16; i++) {
        const uhel = Math.PI * (1 - i / 16);
        const r = (i % 2 === 0 ? 1 : 0.74) * podil * rust;
        ctx.lineTo(this.x + Math.cos(uhel) * sirka * r, this.povrch - Math.sin(uhel) * vyska * r);
      }
      ctx.lineTo(this.x + sirka * podil * rust, this.povrch);
      ctx.closePath();
      ctx.fillStyle = barva;
      ctx.fill();
      if (podil === 1) ctx.stroke();
    }
    ctx.restore();
  }
}
