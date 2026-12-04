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

    // Bomba: tmavý kruh se stabilizátorem nahoře.
    ctx.fillStyle = BARVY.bomba;
    ctx.fillRect(this.x - this.polomer * 0.6, this.y - this.polomer - 12, this.polomer * 1.2, 12);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.polomer, 0, Math.PI * 2);
    ctx.fill();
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
    const stredY = this.povrch - BOMBA.vyskaVybuchu / 2;

    if (!this.skodi) {
      // Dohasínání: šedý kouř, který mizí. Jiná barva = "už neškodí".
      const zbyva = 1 - (this.cas - BOMBA.trvaniVybuchu) / BOMBA.dohasinani; // 1 → 0
      ctx.globalAlpha = Math.max(zbyva, 0) * 0.6;
      ctx.beginPath();
      ctx.ellipse(this.x, stredY - 15, BOMBA.sirkaVybuchu / 2 * 0.8, BOMBA.vyskaVybuchu / 2 * 0.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.kour;
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }

    // Výbuch se během svého trvání zvětšuje a bledne.
    const postup = this.cas / BOMBA.trvaniVybuchu; // 0 → 1
    ctx.globalAlpha = 1 - postup * 0.6;
    ctx.beginPath();
    ctx.ellipse(this.x, stredY, BOMBA.sirkaVybuchu / 2, BOMBA.vyskaVybuchu / 2 * (0.7 + postup * 0.3), 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.vybuch;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(this.x, stredY + 10, BOMBA.sirkaVybuchu / 4, BOMBA.vyskaVybuchu / 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.vybuchStred;
    ctx.fill();
    ctx.globalAlpha = 1; // vrátit plnou neprůhlednost pro další kreslení
  }
}
