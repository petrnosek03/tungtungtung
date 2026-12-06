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
//
// Jeden herní krok (metoda aktualizuj) má tyto části:
//   1) odpočet časovačů (prodlevy, trvání kotoulu…)
//   2) zahájení kotoulu, pokud o něj hráč požádal
//   3) BUĎ pohyb při kotoulu, NEBO běžné ovládání (chůze, skrčení, skok, gravitace)
//   4) posun podle rychlosti + kolize s podlahou, plošinami a okraji
//   5) střelba (ne během kotoulu)
// =============================================================

import {
  HRAC,
  KOTOUL,
  OVLADANI,
  GRAVITACE,
  MAX_RYCHLOST_PADU,
  UROVEN_PODLAHY,
  SIRKA_PLATNA,
  PLOSINA,
  MIC,
  RAKETA,
  BARVY,
} from './config.js';
import { Mic } from './mic.js';
import { Raketa } from './rpg.js';
import { PolozeneMydlo, vykresliMydlo } from './patapim/mydlo.js';
import { vykresliKonvicku } from './ballerina/mleko.js';
import { odectiCas } from './casovac.js';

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
    this.naZemi = false;  // stojí právě na pevné zemi? (smí skočit)
    this.smer = 1;        // kam se kouká: 1 = doprava, -1 = doleva
    this.skrceny = false; // je právě skrčený (drží S na zemi)?

    // Na čem právě stojí: 'podlaha', konkrétní objekt Plosina, nebo null (je ve vzduchu).
    this.podlozka = null;

    // --- Časovače (všechny v sekundách, odpočítávají se k nule) ---
    this.casPropadavani = 0; // jak dlouho ještě propadá plošinami po S + W
    this.casDoVystrelu = 0;  // za jak dlouho smí znovu vystřelit (míček)
    this.casDoZarizeni = 0;    // za jak dlouho smí znovu použít zařízení
    this.casSwihu = 0;       // > 0 = právě švihá pálkou (odpal míčku)
    this.odpalil = false;    // vyletěl už v tomto švihu míček?
    // Ťuknutí pálkou o zem (0 = pálka zvednutá, 1 = u země) – nastavuje
    // ho scénka po porážce bosse ("tung tung tung").
    this.tuknuti = 0;
    this.casKotoulu = 0;     // > 0 = právě se kutálí; kolik kotoulu zbývá
    this.casDoKotoulu = 0;   // prodleva, než smí udělat další kotoul

    this.smerKotoulu = 1;               // kam se právě kutálí
    this.kotoulVeVzduchuPouzit = false; // ve vzduchu smí jen jeden kotoul za skok

    // --- Životy ---
    this.zivoty = HRAC.zivoty;
    this.casNezranitelnosti = 0; // ochranná doba po zásahu (Sahur bliká)

    // Zařízení, které Sahur drží (pravé tlačítko ho použije):
    //   null – nic, 'raketa' – raketa z RPG, 'mydlo' – mýdlo,
    //   'mleko' – konvička mléka (viz ballerina/mleko.js).
    this.zarizeni = null;
  }

  /**
   * Je hráč právě nezranitelný? Po celou dobu kotoulu
   * a chvíli po zásahu.
   * "get" = čte se jako vlastnost: hrac.nezranitelny (bez závorek).
   */
  get nezranitelny() {
    return this.casKotoulu > 0 || this.casNezranitelnosti > 0;
  }

  /** Došly životy? */
  get mrtvy() {
    return this.zivoty <= 0;
  }

  /**
   * Zavolá se, když hráče něco zasáhne.
   * @returns {boolean} true = zásah se počítal, false = hráč byl
   *   nezranitelný (kotoul / ochranná doba) a nic se nestalo.
   */
  zasah() {
    if (this.nezranitelny || this.mrtvy) {
      return false;
    }
    this.zivoty -= 1;
    this.casNezranitelnosti = HRAC.nezranitelnostPoZasahu;
    // Malý odskok nahoru – hráč zásah nejen vidí, ale i "cítí".
    this.vy = -HRAC.odskokPoZasahu;
    this.naZemi = false;
    return true;
  }

  /**
   * Posune hráče o jeden herní krok.
   * @param {number} dt – délka kroku v sekundách (1/60)
   * @param {import('./vstup.js').Vstup} vstup
   * @param {{plosiny: import('./svet.js').Plosina[], micky: Mic[]}} svet
   */
  aktualizuj(dt, vstup, svet) {
    // --- 1) Časovače ---
    this.odpocitejCasovace(dt);

    // Kterým směrem hráč drží šipky: -1 = A, 1 = D, 0 = nic (nebo obojí).
    let smerPohybu = 0;
    if (vstup.drzi(OVLADANI.vlevo)) smerPohybu -= 1;
    if (vstup.drzi(OVLADANI.vpravo)) smerPohybu += 1;

    // --- 2) Zahájení kotoulu ---
    if (vstup.stiskl(OVLADANI.kotoul) && this.muzeKotoul()) {
      this.zacniKotoul(smerPohybu);
    }

    // --- 3) Pohyb: kotoul, nebo běžné ovládání ---
    if (this.casKotoulu > 0) {
      // Při kotoulu letí stálou rychlostí vodorovně a gravitace
      // na něj nepůsobí (krátký "dash", jako v Cupheadu).
      this.vx = this.smerKotoulu * KOTOUL.rychlost;
      this.vy = 0;
    } else {
      this.ovladani(dt, vstup, smerPohybu);
    }

    // --- 4) Posun a kolize ---
    this.pohybAKolize(dt, svet);

    // --- 5) Střelba ---
    // Zařízení (raketa, mýdlo) jde použít na každé stisknutí, i během
    // kotoulu – hráč ho používá sám a musí se na něj dát spolehnout.
    this.pouzijZarizeni(vstup, svet);
    // Míčky (automaticky) – ale během kotoulu ne.
    if (this.casKotoulu === 0) {
      this.strelba(svet);
    }
  }

  /** Sníží všechny časovače o uplynulý čas (nikdy pod nulu). */
  odpocitejCasovace(dt) {
    this.casPropadavani = odectiCas(this.casPropadavani, dt);
    this.casDoVystrelu = odectiCas(this.casDoVystrelu, dt);
    this.casDoZarizeni = odectiCas(this.casDoZarizeni, dt);
    this.casSwihu = odectiCas(this.casSwihu, dt);
    this.casDoKotoulu = odectiCas(this.casDoKotoulu, dt);
    this.casNezranitelnosti = odectiCas(this.casNezranitelnosti, dt);

    if (this.casKotoulu > 0) {
      this.casKotoulu = odectiCas(this.casKotoulu, dt);
      if (this.casKotoulu === 0) {
        this.ukonciKotoul();
      }
    }
  }

  // ------------------------------------------------------------
  // Kotoul
  // ------------------------------------------------------------

  /** Smí teď hráč zahájit kotoul? */
  muzeKotoul() {
    if (this.casKotoulu > 0) return false;   // už se kutálí
    if (this.casDoKotoulu > 0) return false; // ještě běží prodleva
    // Na zemi vždy; ve vzduchu jen jednou za skok.
    return this.naZemi || !this.kotoulVeVzduchuPouzit;
  }

  /**
   * Zahájí kotoul.
   * @param {number} smerPohybu – držený směr (-1, 0, 1); při 0 se
   *   kutálí tam, kam se Sahur kouká.
   */
  zacniKotoul(smerPohybu) {
    this.smerKotoulu = smerPohybu !== 0 ? smerPohybu : this.smer;
    this.smer = this.smerKotoulu;
    this.casKotoulu = KOTOUL.trvani;
    if (!this.naZemi) {
      this.kotoulVeVzduchuPouzit = true;
    }
    this.skrceny = false;
    // Kotoul přeruší rozpracovaný švih. Když míček ještě nevyletěl,
    // vrátíme i prodlevu – po kotoulu Sahur hned odpálí znovu.
    if (this.casSwihu > 0 && !this.odpalil) {
      this.casDoVystrelu = 0;
    }
    this.casSwihu = 0;
    // Při kotoulu je Sahur "schoulený" – stejně malý jako při skrčení.
    this.nastavVysku(HRAC.vyskaSkrcena);
  }

  /** Ukončí kotoul: narovná se a spustí prodlevu. */
  ukonciKotoul() {
    this.nastavVysku(HRAC.vyska);
    this.casDoKotoulu = KOTOUL.prodleva;
  }

  // ------------------------------------------------------------
  // Běžné ovládání (chůze, skrčení, skok, gravitace)
  // ------------------------------------------------------------

  /**
   * @param {number} dt
   * @param {import('./vstup.js').Vstup} vstup
   * @param {number} smerPohybu – -1, 0 nebo 1
   */
  ovladani(dt, vstup, smerPohybu) {
    // --- Chůze ---
    this.vx = smerPohybu * HRAC.rychlostChuze;

    // Směr pohledu měníme jen při pohybu – když hráč pustí klávesy,
    // Sahur se dál kouká tam, kam šel naposledy (důležité pro střelbu).
    if (smerPohybu !== 0) {
      this.smer = smerPohybu;
    }

    // --- Skrčení ---
    // Skrčit se dá jen na zemi. Skrčený Sahur nechodí (jen se otáčí),
    // ale je nižší, takže pod ním proletí střely mířené výš.
    this.nastavSkrceni(vstup.drzi(OVLADANI.skrceni) && this.naZemi);
    if (this.skrceny) {
      this.vx = 0;
    }

    // --- Skok, nebo seskok z plošiny ---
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

    // --- Gravitace ---
    // Každý krok přičteme k rychlosti pádu kousek gravitace.
    // Proto skok vypadá jako oblouk: nahoru zpomaluje, dolů zrychluje.
    this.vy += GRAVITACE * dt;
    if (this.vy > MAX_RYCHLOST_PADU) {
      this.vy = MAX_RYCHLOST_PADU;
    }
  }

  // ------------------------------------------------------------
  // Posun a kolize
  // ------------------------------------------------------------

  /**
   * @param {number} dt
   * @param {{plosiny: import('./svet.js').Plosina[]}} svet
   */
  pohybAKolize(dt, svet) {
    // Než se pohneme, zapamatujeme si, kde byla spodní hrana (nohy).
    // Potřebujeme to u plošin: dopadnout smí jen ten, kdo byl
    // v minulém kroku NAD plošinou.
    const predchoziSpodek = this.y + this.vyska;

    // dráha = rychlost × čas (fyzika ze základky)
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // --- Podlaha a plošiny ---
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
        // Pohyblivá plošina (kmen) se mohla od minula posunout: když
        // stoupá, mohla by nohy "předběhnout" – proto bereme i to,
        // kde byla její hrana minule (plosina.y - posunY), a tu nižší.
        const minulaHrana = Math.max(plosina.y, plosina.y - plosina.posunY);
        const protnulHranu = predchoziSpodek <= minulaHrana && spodek >= plosina.y;

        if (nadPlosinou && protnulHranu) {
          this.postavNa(plosina.y, plosina);
          break; // stojíme – další plošiny už nás nezajímají
        }
      }
    }

    // Po dopadu na zem se znovu "nabije" kotoul ve vzduchu.
    if (this.naZemi) {
      this.kotoulVeVzduchuPouzit = false;
    }

    // --- Okraje obrazovky ---
    // Boss aréna je jedna obrazovka, hráč z ní nesmí utéct.
    if (this.x < 0) this.x = 0;
    if (this.x + this.sirka > SIRKA_PLATNA) this.x = SIRKA_PLATNA - this.sirka;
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

  // ------------------------------------------------------------
  // Střelba
  // ------------------------------------------------------------

  /**
   * Střelba míčků je AUTOMATICKÁ: kdykoli uplyne prodleva, Sahur
   * švihne pálkou a v okamžiku úderu (MIC.okamzikUderu) vyletí míček.
   * Střílíme až po pohybu, aby míček vyletěl z místa, kde Sahur
   * v tomto kroku opravdu je.
   */
  strelba(svet) {
    // Začátek švihu, jakmile je pálka "nabitá".
    if (this.casSwihu === 0 && this.casDoVystrelu === 0) {
      this.casSwihu = MIC.trvaniSwihu;
      this.casDoVystrelu = MIC.prodleva;
      this.odpalil = false;
    }
    // Úder: švih došel do okamžiku úderu → míček letí.
    if (this.casSwihu > 0 && !this.odpalil && this.postupSwihu >= MIC.okamzikUderu) {
      svet.micky.push(this.vystrel());
      this.odpalil = true;
    }
  }

  /** Jak daleko je švih: 0 = začátek, 1 = konec (bez švihu 0). */
  get postupSwihu() {
    return this.casSwihu > 0 ? 1 - this.casSwihu / MIC.trvaniSwihu : 0;
  }

  /**
   * Úhel pálky v radiánech: 0 = svisle nahoru, kladný = dopředu
   * (ve směru pohledu), záporný = dozadu.
   *   v klidu je zvednutá trochu dozadu (-0,5),
   *   při švihu: nápřah (-1,5) → úder vodorovně dopředu (1,6) → zpět,
   *   při ťuknutí (scénka) se sklopí až k zemi (2,0).
   */
  get uhelPalky() {
    const klid = -0.5;
    const p = this.postupSwihu;
    if (this.casSwihu > 0) {
      // Tři úseky švihu; v každém plynulý přechod mezi dvěma úhly.
      if (p < 0.4) return klid + (-1.5 - klid) * (p / 0.4);        // nápřah
      if (p < 0.7) return -1.5 + (1.6 + 1.5) * ((p - 0.4) / 0.3);  // úder
      return 1.6 + (klid - 1.6) * ((p - 0.7) / 0.3);               // zpět
    }
    return klid + this.tuknuti * 2.5;
  }

  /** Nakreslí pálku v ruce Sahura (otočenou podle uhelPalky). */
  vykresliPalku(ctx) {
    const rukaX = this.x + this.sirka / 2 + this.smer * 14;
    const rukaY = this.y + this.vyska * 0.57;
    ctx.save();
    ctx.translate(rukaX, rukaY);
    ctx.rotate(this.uhelPalky * this.smer); // zrcadlení podle směru pohledu
    ctx.fillStyle = BARVY.palka;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Pálka míří "nahoru" (záporné y): dole tenká rukojeť, nahoře širší.
    ctx.moveTo(-3, 0);
    ctx.lineTo(-7, -48);
    ctx.lineTo(7, -48);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Pravé tlačítko: použije zařízení, které Sahur drží.
   *   raketa – vystřelí ji šikmo nahoru (když mine, vrátí se, viz svet.js),
   *   mydlo  – položí mýdlo na zem pod sebe (viz patapim/mydlo.js),
   *   mleko  – vylije ho do kávy (viz ballerina/mleko.js).
   * Má vlastní krátkou prodlevu, nezávislou na míčcích – jinak by
   * kliknutí v době, kdy se "nabíjí" míček, propadlo.
   */
  pouzijZarizeni(vstup, svet) {
    // Stačí "stiskl": ten si stisk pamatuje až do dalšího herního
    // kroku, takže se neztratí ani hodně rychlé kliknutí.
    if (this.zarizeni === null || this.casDoZarizeni > 0 || !vstup.stiskl(OVLADANI.zarizeni)) return;
    // Mléko jde vylít jen z nejvyšší kostky cukru do kávy; jinde
    // klik nic neudělá a mléko zůstane (viz ballerina/kava.js).
    if (this.zarizeni === 'mleko' && !svet.boss.vylijMleko(this)) return;
    const stredX = this.x + this.sirka / 2;
    if (this.zarizeni === 'raketa') {
      // Raketa vyletí od hlavy šikmo nahoru.
      svet.micky.push(new Raketa(stredX, this.y + MIC.odTemene, this.smer));
    } else if (this.zarizeni === 'mydlo') {
      // Mýdlo spadne z ruky na zem přímo pod Sahura.
      svet.mydlo = new PolozeneMydlo(stredX, this.y + this.vyska);
    }
    this.zarizeni = null;
    this.casDoZarizeni = RAKETA.prodleva;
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

  // ------------------------------------------------------------
  // Výška postavy (skrčení, kotoul)
  // ------------------------------------------------------------

  /**
   * Skrčí hráče, nebo ho zase narovná.
   * @param {boolean} skrcit – true = skrčit, false = narovnat
   */
  nastavSkrceni(skrcit) {
    this.nastavVysku(skrcit ? HRAC.vyskaSkrcena : HRAC.vyska);
    this.skrceny = skrcit;
  }

  /**
   * Změní výšku postavy tak, aby NOHY zůstaly na místě: když se
   * obdélník zmenší o 28 px, posuneme jeho horní hranu (y) o 28 px dolů.
   * @param {number} novaVyska
   */
  nastavVysku(novaVyska) {
    if (novaVyska !== this.vyska) {
      this.y += this.vyska - novaVyska;
      this.vyska = novaVyska;
    }
  }

  // ------------------------------------------------------------
  // Kreslení
  // ------------------------------------------------------------

  /**
   * Nakreslí hráče.
   * @param {CanvasRenderingContext2D} ctx – "štětec" plátna
   */
  vykresli(ctx) {
    // Blikání po zásahu: čas rozdělíme na úseky po 0,1 s a v každém
    // druhém úseku Sahura nenakreslíme. Math.floor zaokrouhluje dolů,
    // "% 2" je zbytek po dělení dvěma (střídá se 0 a 1).
    if (this.casNezranitelnosti > 0 && Math.floor(this.casNezranitelnosti * 10) % 2 === 1) {
      return;
    }

    // Během kotoulu je Sahur zakulacený a světlý – hráč tak vidí,
    // že je právě nezranitelný.
    ctx.fillStyle = this.casKotoulu > 0 ? BARVY.hracKotoul : BARVY.hrac;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;

    ctx.beginPath();
    const zaobleni = this.casKotoulu > 0 ? this.vyska / 2 : 0;
    ctx.roundRect(this.x, this.y, this.sirka, this.vyska, zaobleni);
    ctx.fill();
    ctx.stroke();

    // "Oko" – malý čtvereček na straně, kam se Sahur kouká.
    // Díky němu hned vidíme, že se směr pohledu mění správně.
    const okoX = this.smer === 1 ? this.x + this.sirka - 14 : this.x + 6;
    ctx.fillStyle = BARVY.hracObrys;
    ctx.fillRect(okoX, this.y + 12, 8, 8);

    // Pálka (během kotoulu ne – Sahur je schoulený do klubíčka).
    if (this.casKotoulu === 0) {
      this.vykresliPalku(ctx);
    }

    // Má mléko? Nad hlavou malá konvička jako připomínka.
    if (this.zarizeni === 'mleko') {
      vykresliKonvicku(ctx, this.x + this.sirka / 2, this.y - 18, 0.6);
    }

    // Má mýdlo? Nad hlavou malé mýdlo jako připomínka.
    if (this.zarizeni === 'mydlo') {
      vykresliMydlo(ctx, this.x + this.sirka / 2, this.y - 14, 0.6);
    }

    // Má raketu? Nad hlavou malá raketka jako připomínka.
    if (this.zarizeni === 'raketa') {
      const stredX = this.x + this.sirka / 2;
      const y = this.y - 18;
      ctx.fillStyle = BARVY.plamen;
      ctx.beginPath();
      ctx.moveTo(stredX - 6, y + 10);
      ctx.lineTo(stredX, y + 18);
      ctx.lineTo(stredX + 6, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = BARVY.raketa;
      ctx.beginPath();
      ctx.moveTo(stredX - 6, y + 10);
      ctx.lineTo(stredX - 6, y);
      ctx.lineTo(stredX, y - 8);
      ctx.lineTo(stredX + 6, y);
      ctx.lineTo(stredX + 6, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}
