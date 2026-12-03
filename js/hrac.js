// =============================================================
// hrac.js – postava hráče (Tung Tung Tung Sahur)
// =============================================================
// Zatím je Sahur jen hnědý obdélník. To je záměr: nejdřív musí
// být pohyb příjemný a hratelný, grafiku "nasadíme" až potom.
//
// Pozice (x, y) označuje LEVÝ HORNÍ roh obdélníku.
// Rychlost (vx, vy) je v pixelech za sekundu:
//   vx > 0 → doprava, vx < 0 → doleva
//   vy > 0 → dolů,    vy < 0 → nahoru (osa Y na Canvasu roste dolů!)
// =============================================================

import {
  HRAC,
  OVLADANI,
  GRAVITACE,
  MAX_RYCHLOST_PADU,
  UROVEN_PODLAHY,
  SIRKA_PLATNA,
  BARVY,
} from './config.js';

export class Hrac {
  /**
   * @param {number} x – počáteční vodorovná pozice
   * @param {number} y – počáteční svislá pozice
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.sirka = HRAC.sirka;
    this.vyska = HRAC.vyska;
    this.vx = 0;
    this.vy = 0;
    this.naZemi = false; // stojí právě na pevné zemi? (smí skočit)
    this.smer = 1;       // kam se kouká: 1 = doprava, -1 = doleva
  }

  /**
   * Posune hráče o jeden herní krok.
   * @param {number} dt – délka kroku v sekundách (1/60)
   * @param {import('./vstup.js').Vstup} vstup
   */
  aktualizuj(dt, vstup) {
    // --- 1) Vodorovný pohyb podle kláves ---
    let smerPohybu = 0;
    if (vstup.drzi(OVLADANI.vlevo)) smerPohybu -= 1;
    if (vstup.drzi(OVLADANI.vpravo)) smerPohybu += 1;
    // Když hráč drží A i D zároveň, odečtou se na 0 a stojí.

    this.vx = smerPohybu * HRAC.rychlostChuze;

    // Směr pohledu měníme jen při pohybu – když hráč pustí klávesy,
    // Sahur se dál kouká tam, kam šel naposledy (důležité pro střelbu).
    if (smerPohybu !== 0) {
      this.smer = smerPohybu;
    }

    // --- 2) Skok ---
    // Skočit smí jen ze země (žádný dvojskok – zatím).
    if (vstup.stiskl(OVLADANI.skok) && this.naZemi) {
      this.vy = -HRAC.silaSkoku; // záporná = nahoru
      this.naZemi = false;
    }

    // --- 3) Gravitace ---
    // Každý krok přičteme k rychlosti pádu kousek gravitace.
    // Proto skok vypadá jako oblouk: nahoru zpomaluje, dolů zrychluje.
    this.vy += GRAVITACE * dt;
    if (this.vy > MAX_RYCHLOST_PADU) {
      this.vy = MAX_RYCHLOST_PADU;
    }

    // --- 4) Posun podle rychlosti ---
    // dráha = rychlost × čas (fyzika ze základky)
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // --- 5) Kolize s podlahou ---
    // Pokud spodní hrana hráče (y + výška) je pod podlahou,
    // vrátíme ho přesně na podlahu a zastavíme pád.
    if (this.y + this.vyska >= UROVEN_PODLAHY) {
      this.y = UROVEN_PODLAHY - this.vyska;
      this.vy = 0;
      this.naZemi = true;
    } else {
      this.naZemi = false;
    }

    // --- 6) Okraje obrazovky ---
    // Boss aréna je jedna obrazovka, hráč z ní nesmí utéct.
    if (this.x < 0) this.x = 0;
    if (this.x + this.sirka > SIRKA_PLATNA) this.x = SIRKA_PLATNA - this.sirka;
  }

  /**
   * Nakreslí hráče.
   * @param {CanvasRenderingContext2D} ctx – "štětec" plátna
   */
  vykresli(ctx) {
    // Tělo – plný obdélník s obrysem.
    ctx.fillStyle = BARVY.hrac;
    ctx.fillRect(this.x, this.y, this.sirka, this.vyska);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.sirka, this.vyska);

    // "Oko" – malý čtvereček na straně, kam se Sahur kouká.
    // Díky němu hned vidíme, že se směr pohledu mění správně.
    const okoX = this.smer === 1 ? this.x + this.sirka - 18 : this.x + 8;
    ctx.fillStyle = BARVY.hracObrys;
    ctx.fillRect(okoX, this.y + 18, 10, 10);
  }
}
