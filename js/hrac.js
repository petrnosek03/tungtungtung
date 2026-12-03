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
  PLOSINA,
  MIC,
  BARVY,
} from './config.js';
import { Mic } from './mic.js';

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
    this.skrceny = false; // je právě skrčený (drží S na zemi)?

    // Na čem právě stojí: 'podlaha', konkrétní objekt Plosina, nebo null (je ve vzduchu).
    this.podlozka = null;
    // Odpočet (v sekundách), po který Sahur propadá plošinami po S + W.
    this.casPropadavani = 0;
    // Odpočet do dalšího možného výstřelu.
    this.casDoVystrelu = 0;
  }

  /**
   * Posune hráče o jeden herní krok.
   * @param {number} dt – délka kroku v sekundách (1/60)
   * @param {import('./vstup.js').Vstup} vstup
   * @param {{plosiny: import('./svet.js').Plosina[], micky: Mic[]}} svet
   */
  aktualizuj(dt, vstup, svet) {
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

    // --- 1b) Skrčení ---
    // Skrčit se dá jen na zemi. Skrčený Sahur nechodí (jen se otáčí),
    // ale je nižší, takže pod ním proletí střely mířené výš.
    this.nastavSkrceni(vstup.drzi(OVLADANI.skrceni) && this.naZemi);
    if (this.skrceny) {
      this.vx = 0;
    }

    // --- 2) Skok, nebo seskok z plošiny ---
    // Skočit smí jen ze země (žádný dvojskok – zatím).
    if (vstup.stiskl(OVLADANI.skok) && this.naZemi) {
      const stojiNaPlosine = this.podlozka !== null && this.podlozka !== 'podlaha';
      if (vstup.drzi(OVLADANI.skrceni) && stojiNaPlosine) {
        // S + W na plošině = seskok. Na chvíli vypneme kolize
        // s plošinami, gravitace se postará o pád.
        this.casPropadavani = PLOSINA.dobaPropadavani;
      } else {
        this.vy = -HRAC.silaSkoku; // záporná = nahoru
      }
      this.naZemi = false;
    }

    // Odpočet propadávání (nikdy pod nulu).
    this.casPropadavani = Math.max(0, this.casPropadavani - dt);

    // --- 3) Gravitace ---
    // Každý krok přičteme k rychlosti pádu kousek gravitace.
    // Proto skok vypadá jako oblouk: nahoru zpomaluje, dolů zrychluje.
    this.vy += GRAVITACE * dt;
    if (this.vy > MAX_RYCHLOST_PADU) {
      this.vy = MAX_RYCHLOST_PADU;
    }

    // --- 4) Posun podle rychlosti ---
    // Než se pohneme, zapamatujeme si, kde byla spodní hrana (nohy).
    // Potřebujeme to u plošin: dopadnout smí jen ten, kdo byl
    // v minulém kroku NAD plošinou.
    const predchoziSpodek = this.y + this.vyska;

    // dráha = rychlost × čas (fyzika ze základky)
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // --- 5) Kolize s podlahou a plošinami ---
    this.naZemi = false;
    this.podlozka = null;
    const spodek = this.y + this.vyska;

    if (spodek >= UROVEN_PODLAHY) {
      // Podlaha je pevná – nedá se jí propadnout.
      this.postavNa(UROVEN_PODLAHY, 'podlaha');
    } else if (this.vy >= 0 && this.casPropadavani === 0) {
      // Na plošinu se dá dopadnout jen při pádu (vy >= 0).
      // Při výskoku (vy < 0) plošinami proletíme zespodu.
      for (const plosina of svet.plosiny) {
        // Překrývá se Sahur s plošinou vodorovně?
        const nadPlosinou =
          this.x < plosina.x + plosina.sirka && this.x + this.sirka > plosina.x;
        // Prošly nohy během tohoto kroku přes horní hranu plošiny?
        const protnulHranu = predchoziSpodek <= plosina.y && spodek >= plosina.y;

        if (nadPlosinou && protnulHranu) {
          this.postavNa(plosina.y, plosina);
          break; // stojíme – další plošiny už nás nezajímají
        }
      }
    }

    // --- 6) Okraje obrazovky ---
    // Boss aréna je jedna obrazovka, hráč z ní nesmí utéct.
    if (this.x < 0) this.x = 0;
    if (this.x + this.sirka > SIRKA_PLATNA) this.x = SIRKA_PLATNA - this.sirka;

    // --- 7) Střelba ---
    // Střílí se DRŽENÍM tlačítka; prodleva hlídá, aby z pálky
    // nevyletělo 60 míčků za sekundu. Střílíme až po pohybu,
    // aby míček vyletěl z místa, kde Sahur v tomto kroku opravdu je.
    // Ptáme se na "drží" NEBO "stiskl": rychlé kliknutí totiž může
    // trvat kratší dobu než jeden herní krok – tlačítko je stisknuté
    // i puštěné dřív, než se hra stihne zeptat "drží?", a výstřel
    // by se ztratil. "stiskl" si ho zapamatuje až do dalšího kroku.
    this.casDoVystrelu = Math.max(0, this.casDoVystrelu - dt);
    const chceStrilet = vstup.drzi(OVLADANI.utok) || vstup.stiskl(OVLADANI.utok);
    if (chceStrilet && this.casDoVystrelu === 0) {
      svet.micky.push(this.vystrel());
      this.casDoVystrelu = MIC.prodleva;
    }
  }

  /**
   * Vytvoří nový míček před Sahurem ve směru pohledu.
   * @returns {Mic}
   */
  vystrel() {
    // Vodorovně: těsně před přední hranou těla.
    const x = this.smer === 1 ? this.x + this.sirka + MIC.polomer : this.x - MIC.polomer;
    // Svisle: kousek pod temenem (skrčený → níž).
    const y = this.y + MIC.odTemene;
    return new Mic(x, y, this.smer);
  }

  /**
   * Postaví hráče nohama přesně na zadanou výšku a zastaví pád.
   * @param {number} vyskaPovrchu – Y horní hrany podlahy/plošiny
   * @param {'podlaha'|import('./svet.js').Plosina} podlozka – na čem stojí
   */
  postavNa(vyskaPovrchu, podlozka) {
    this.y = vyskaPovrchu - this.vyska;
    this.vy = 0;
    this.naZemi = true;
    this.podlozka = podlozka;
  }

  /**
   * Skrčí hráče, nebo ho zase narovná.
   * Výška se mění tak, aby NOHY zůstaly na místě: když se obdélník
   * zmenší o 35 px, posuneme jeho horní hranu (y) o 35 px dolů.
   * @param {boolean} skrcit – true = skrčit, false = narovnat
   */
  nastavSkrceni(skrcit) {
    const novaVyska = skrcit ? HRAC.vyskaSkrcena : HRAC.vyska;
    if (novaVyska !== this.vyska) {
      this.y += this.vyska - novaVyska;
      this.vyska = novaVyska;
    }
    this.skrceny = skrcit;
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
