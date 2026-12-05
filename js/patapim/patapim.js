// =============================================================
// patapim.js – boss Brr Brr Patapim (lesní obr)
// =============================================================
// Obrovský, trochu nemotorný, ale silný lesní obr s velkými chodidly.
// Společné věci (výběr útoků, vztek, zásahy) dědí ze třídy Boss.
// Tady je jen to, čím je jiný:
//   - zraňují jen jeho CHODIDLA (hitboxyDotyku) – tělo je vysoko
//     a mezi nohama se dá proběhnout,
//   - útoky (tovarna) se přidávají podle vzteku (PATAPIM.utoky),
//   - zařízení je mýdlo: dokud leží na zemi, je každý druhý útok
//     přeběh; šlápne-li na něj, uklouzne (uklouznuti.js),
//   - kresba: obr se skládá z dílů (chodidla, nohy, tělo, ruce,
//     hlava), které útoky ovládají přes "animační" vlastnosti
//     (drep, mezera, naklon, ruka, zvednutiNohy…).
//
// Souřadnice: x, y je levý horní roh obdélníku sirka × vyska, jako
// u všech objektů. Kreslí se ale od STŘEDU MEZI CHODIDLY u země
// (stredX, spodek) – kolem tohoto bodu se obr i otáčí, když padá.
// =============================================================

import { PATAPIM, MYDLO, UKLOUZNUTI, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { Boss } from '../boss.js';
import { prekryvaji } from '../kolize.js';
import { MydloPredmet } from './mydlo.js';
import { UvodPatapima, PorazkaPatapima } from './scenky.js';
import { Seskok } from './seskok.js';
import { Prebeh } from './prebeh.js';
import { Otrepani } from './otrepani.js';
import { Sisky } from './sisky.js';
import { Koreny } from './koreny.js';
import { Kamen } from './kamen.js';
import { Povoden } from './povoden.js';
import { Uklouznuti } from './uklouznuti.js';

// "Továrna" na útoky: název → funkce, která vytvoří nový objekt útoku.
const TOVARNA_UTOKU = {
  seskok: () => new Seskok(),
  prebeh: () => new Prebeh(),
  otrepani: () => new Otrepani(),
  sisky: () => new Sisky(),
  koreny: () => new Koreny(),
  kamen: () => new Kamen(),
  povoden: () => new Povoden(),
};

export class Patapim extends Boss {
  /** @param {function():number} nahoda – zdroj náhody (viz Boss) */
  constructor(nahoda = Math.random) {
    super(PATAPIM, nahoda);
    this.jmeno = 'BRR BRR PATAPIM';
    this.kratkeJmeno = 'Patapim';
    this.prostredi = 'les';
    this.prahyZarizeni = MYDLO.prahy;
    this.tovarna = TOVARNA_UTOKU;
    this.x = PATAPIM.startX;
    this.y = UROVEN_PODLAHY - PATAPIM.vyska;
    // Smí právě uklouznout na mýdle? Nastavují útoky (přeběh, dopad
    // seskoku) – každý krok znovu, viz aktualizuj.
    this.muzeUklouznout = false;
    this.postoj();
  }

  /**
   * Vrátí všechny "animační" vlastnosti do klidového postoje.
   * Útoky je během svého průběhu mění; kresba podle nich obra kreslí.
   */
  postoj() {
    this.drep = 0;          // 0 = stojí rovně, 1 = hluboký podřep
    this.mezera = PATAPIM.mezeraChodidel; // px mezi chodidly
    this.naklon = 0;        // otočení kolem bodu mezi chodidly (rad); ±π/2 = leží
    this.lezi = false;      // leží na zádech (po uklouznutí, po porážce)
    this.ruka = null;       // zvednutá ruka: {strana: -1|1, zvednuti: 0–1}
    this.zvednutiNohy = null; // zvednutá noha: {strana: -1|1, vyska: px, posun: px}
    this.zaseknuti = 0;     // px – jak hluboko trčí chodidla v zemi
    this.chveni = 0;        // px – třesení (otřepání)
    this.kolebani = 0;      // -1 až 1 – kolébání při běhu
    this.omameny = false;   // hvězdičky kolem hlavy (po nárazu)
    this.bublina = null;    // znaky v bublině nad hlavou ("!!", "?!")
  }

  /** Každý útok začíná z klidového postoje (nic nezůstane z minulého). */
  zacniUtok(nazev, svet, hrac) {
    this.postoj();
    super.zacniUtok(nazev, svet, hrac);
  }

  /** Které útoky umí – s rostoucím vztekem přibývají. */
  dostupneUtoky() {
    return PATAPIM.utoky[this.vztek];
  }

  /** Střed mezi chodidly (vodorovně). */
  get stredX() {
    return this.x + this.sirka / 2;
  }

  /** Spodní hrana (chodidla). */
  get spodek() {
    return this.y + this.vyska;
  }

  /** Postaví obra středem mezi chodidly na danou x (a na zem). */
  postavNa(stredX) {
    this.x = stredX - this.sirka / 2;
    this.y = UROVEN_PODLAHY - this.vyska;
  }

  /** Jak široko sahají chodidla (od levého kraje levého po pravý kraj pravého). */
  get rozpetiChodidel() {
    return 2 * PATAPIM.sirkaChodidla + this.mezera;
  }

  /**
   * Obdélníky obou chodidel [levé, pravé] – přesně tam, kde jsou
   * nakreslená (zvednutá noha je výš, zaseknutá trčí v zemi).
   */
  get chodidla() {
    const sirka = PATAPIM.sirkaChodidla;
    const vyska = PATAPIM.vyskaChodidla - this.zaseknuti;
    const y = this.spodek - vyska;
    const chodidla = [
      { x: this.stredX - this.mezera / 2 - sirka, y, sirka, vyska, strana: -1 },
      { x: this.stredX + this.mezera / 2, y, sirka, vyska, strana: 1 },
    ];
    if (this.zvednutiNohy !== null) {
      const noha = chodidla[this.zvednutiNohy.strana === -1 ? 0 : 1];
      noha.y -= this.zvednutiNohy.vyska;
      noha.x += this.zvednutiNohy.posun;
    }
    return chodidla;
  }

  /**
   * Zraňují jen chodidla – a jen když obr stojí rovně. Padá-li nebo
   * leží (naklon), jsou chodidla ve vzduchu a nezraňují.
   */
  get hitboxyDotyku() {
    return this.lezi || this.naklon !== 0 ? [] : this.chodidla;
  }

  /**
   * Je obr právě zranitelný celý? Jen v "oknech": trčí zaseknutý
   * v zemi (seskok), je omámený (přeběh) nebo leží (mýdlo). Poznáme to
   * podle násobiče poškození – ten je v oknech větší než 1.
   */
  get zranitelny() {
    return this.nasobicPoskozeni > 1 || this.lezi;
  }

  /**
   * Čím jde obra trefit míčkem:
   *   v okně (zranitelný) – celý obr; vleže nízký široký obdélník,
   *   jinak – jen tělo NAD pancířem nohou. Míček ze země letí moc nízko
   *   (do pancíře), takže je potřeba vyskočit a trefit tělo.
   */
  get hitboxMicku() {
    if (this.lezi) {
      // Leží: tělo jde od chodidel (stredX) na stranu, kam padl.
      const delka = this.vyska;
      const x = this.naklon > 0 ? this.stredX : this.stredX - delka;
      return { x, y: UROVEN_PODLAHY - 260, sirka: delka, vyska: 260 };
    }
    if (this.zranitelny) {
      return { x: this.x, y: this.y, sirka: this.sirka, vyska: this.vyska };
    }
    return { x: this.x, y: this.y, sirka: this.sirka, vyska: this.vyska - PATAPIM.vyskaPancire };
  }

  /**
   * Pancíř: spodek nohou (lýtka a chodidla). Míček se od něj odrazí.
   * V okně (zranitelný) pancíř nemá.
   */
  get hitboxStitu() {
    if (this.zranitelny || this.naklon !== 0) {
      return null;
    }
    const rozpeti = this.rozpetiChodidel;
    return {
      x: this.stredX - rozpeti / 2,
      y: this.spodek - PATAPIM.vyskaPancire,
      sirka: rozpeti,
      vyska: PATAPIM.vyskaPancire,
    };
  }

  /**
   * Leží-li na zemi mýdlo, je každý druhý útok přeběh – při něm
   * obr na mýdlo určitě šlápne (dupe přes celou arénu).
   */
  utokKvuliZarizeni(hrac, svet) {
    if (svet.mydlo !== null && this.posledniUtok !== 'prebeh') {
      return 'prebeh';
    }
    return null;
  }

  /** Vytvoří mýdlo, které spadne do arény (volá predmety.js). */
  vytvorPredmet(x) {
    return new MydloPredmet(x);
  }

  vytvorUvod(kratky) {
    return new UvodPatapima(this, kratky);
  }

  vytvorPorazku(hrac) {
    return new PorazkaPatapima(this, hrac);
  }

  /**
   * Jeden krok: útoky (zděděné z Boss) + kontrola mýdla.
   */
  aktualizuj(dt, svet, hrac) {
    // Útok si "muzeUklouznout" nastaví sám v každém kroku, kdy na
    // mýdlo šlápnout jde (běh, dopad). Jinak je false.
    this.muzeUklouznout = false;
    super.aktualizuj(dt, svet, hrac);

    const mydlo = svet.mydlo;
    if (mydlo !== null && mydlo.naZemi && this.muzeUklouznout
      && this.chodidla.some((chodidlo) => prekryvaji(chodidlo, mydlo))) {
      svet.mydlo = null;
      this.uklouzni(svet);
    }
  }

  /**
   * Šlápl na mýdlo: přeruší útok, ubere si pětinu životů a padne.
   * Jede-li zrovna (přeběh), ještě kus ujede po mýdle.
   */
  uklouzni(svet) {
    // Značky přerušeného útoku (stín seskoku…) by visely – smažeme je.
    svet.strelyBosse = svet.strelyBosse.filter((strela) => !strela.jeZnacka);
    const rychlost = this.nazevUtoku === 'prebeh' ? this.utok.rychlost : 0;
    const smer = this.nazevUtoku === 'prebeh' ? this.utok.smer : this.smer;
    this.zasah(this.maxZivoty * UKLOUZNUTI.podilPoskozeni, false);
    this.postoj();
    this.mezera = PATAPIM.mezeraChodidel;
    this.nasobicPoskozeni = 1;
    this.nazevUtoku = 'uklouznuti';
    this.utok = new Uklouznuti(smer, rychlost);
    this.utok.zacni(this, svet);
  }

  /**
   * Hlídá, aby chodidla nevyjela z arény (při dané mezeře).
   * @param {number} stredX – kam by chtěl
   * @param {number} [odZdi] – kolik px nechat u zdi
   */
  omezStred(stredX, odZdi = 0) {
    const pul = this.rozpetiChodidel / 2 + odZdi;
    return Math.min(Math.max(stredX, pul), SIRKA_PLATNA - pul);
  }

  // ------------------------------------------------------------
  // Kresba
  // ------------------------------------------------------------

  /**
   * Nakreslí obra z dílů. Počátek souřadnic je bod mezi chodidly
   * u země, osa y jde nahoru do záporných čísel (hlava je na -440).
   * @param {CanvasRenderingContext2D} ctx
   */
  vykresli(ctx) {
    const zasazen = this.casZasahu > 0;
    const mech = zasazen ? BARVY.patapimZasah : BARVY.mech;
    const mechTmavy = zasazen ? BARVY.patapimZasah : BARVY.mechTmavy;
    const kuze = zasazen ? BARVY.patapimZasah : BARVY.kuze;
    const s = this.smer;
    // Podřep: tělo i hlava jdou dolů, nohy se "zkrátí".
    const dolu = this.drep * 50;
    // Třesení a kolébání – jen kresba.
    const tresX = this.chveni > 0 ? Math.sin(this.cas * 70) * this.chveni : 0;
    const kolebani = this.kolebani * 0.06;

    // Když se obr naklání (padá, leží), otáčí se kolem bodu mezi
    // chodidly. Spodní chodidlo by se pak zavrtalo do země – proto
    // ho úměrně náklonu zvedneme (vleže o půl rozpětí chodidel).
    const zvednuti = Math.abs(Math.sin(this.naklon)) * this.rozpetiChodidel / 2;
    ctx.save();
    ctx.translate(this.stredX + tresX, this.spodek - zvednuti);
    ctx.rotate(this.naklon);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';

    const chodidla = this.chodidla.map((ch) => ({
      // Převod do souřadnic kresby (vůči bodu mezi chodidly).
      x: ch.x - this.stredX,
      y: ch.y - this.spodek,
      sirka: ch.sirka,
      vyska: ch.vyska + this.zaseknuti,
      strana: ch.strana,
    }));

    // --- Nohy: hruškovité – u boku tenké, dole mohutná lýtka ---
    // Lýtka jsou obalená kůrou: to je "pancíř", od kterého se míčky
    // odrážejí (PATAPIM.vyskaPancire). Kůra je proto vidět i v kresbě.
    const bokY = -210 + dolu;
    for (const ch of chodidla) {
      const dole = ch.x + ch.sirka / 2;
      const nahore = ch.strana * 40;
      // Obrys nohy: bok (úzký) → lýtko (nejširší) → kotník.
      const lytkoY = ch.y - 70;
      const obrysNohy = () => {
        ctx.beginPath();
        ctx.moveTo(nahore - 16, bokY);
        ctx.bezierCurveTo(nahore - 18, lytkoY - 60, dole - 86, lytkoY, dole - 44, ch.y + 12);
        ctx.lineTo(dole + 44, ch.y + 12);
        ctx.bezierCurveTo(dole + 86, lytkoY, nahore + 18, lytkoY - 60, nahore + 16, bokY);
        ctx.closePath();
      };
      obrysNohy();
      ctx.fillStyle = mech;
      ctx.fill();
      // Kůra na lýtku: tmavší spodek nohy s rýhami (jen uvnitř nohy).
      ctx.save();
      obrysNohy();
      ctx.clip();
      ctx.fillStyle = zasazen ? BARVY.patapimZasah : BARVY.kmenStromu;
      ctx.fillRect(dole - 80, -PATAPIM.vyskaPancire, 160, PATAPIM.vyskaPancire + 10);
      ctx.beginPath();
      for (const x of [-30, -8, 16, 36]) {
        ctx.moveTo(dole + x, -PATAPIM.vyskaPancire + 12);
        ctx.lineTo(dole + x + 4, ch.y);
      }
      ctx.stroke();
      ctx.restore();
      obrysNohy();
      ctx.stroke();
      // Pár tmavších chomáčů mechu na stehně.
      ctx.fillStyle = mechTmavy;
      for (let i = 1; i <= 2; i++) {
        const t = i / 3;
        ctx.beginPath();
        ctx.arc(nahore + (dole - nahore) * t * 0.5 + (i % 2 ? 8 : -8), bokY + 20 + i * 18, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- Chodidla: velká, kožová, s prsty vpředu ---
    for (const ch of chodidla) {
      ctx.beginPath();
      ctx.roundRect(ch.x, ch.y, ch.sirka, ch.vyska, [26, 26, 10, 10]);
      ctx.fillStyle = kuze;
      ctx.fill();
      ctx.stroke();
      // Pět prstů podél spodní hrany.
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(ch.x + 14 + i * 23, ch.y + ch.vyska - 12, 11 - Math.abs(i - 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Bláto kolem zaseknutých chodidel.
    if (this.zaseknuti > 0) {
      ctx.fillStyle = BARVY.hlina;
      for (const ch of chodidla) {
        ctx.beginPath();
        ctx.ellipse(ch.x + ch.sirka / 2, 0, ch.sirka / 2 + 16, this.zaseknuti + 6, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
    }

    // Od boků nahoru se tělo kolébá (při běhu) kolem boků.
    ctx.translate(0, bokY);
    ctx.rotate(kolebani);
    ctx.translate(0, -bokY);

    // --- Ruce (za tělem): visí dolů, nebo jedna zvednutá ---
    for (const strana of [-1, 1]) {
      const ramenoX = strana * 66;
      const ramenoY = -320 + dolu;
      let rukaX = strana * 104;
      let rukaY = -205 + dolu;
      if (this.ruka !== null && this.ruka.strana === strana) {
        // Zvednutá ruka: od visící polohy nahoru a do strany.
        const z = this.ruka.zvednuti;
        rukaX = strana * (104 + 50 * z);
        rukaY = -205 + dolu - 200 * z;
      }
      ctx.beginPath();
      ctx.moveTo(ramenoX, ramenoY);
      ctx.lineTo(rukaX, rukaY);
      ctx.lineWidth = 26;
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.stroke();
      ctx.lineWidth = 20;
      ctx.strokeStyle = mech;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.beginPath();
      ctx.arc(rukaX, rukaY, 17, 0, Math.PI * 2);
      ctx.fillStyle = kuze;
      ctx.fill();
      ctx.stroke();
    }

    // --- Tělo: štíhlý mechový chumel (hlavní je hlava a nohy) ---
    ctx.beginPath();
    ctx.ellipse(0, -280 + dolu, 76, 92, 0, 0, Math.PI * 2);
    ctx.fillStyle = mech;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = mechTmavy;
    for (const [x, y] of [[-36, -310], [24, -250], [42, -320], [-14, -228], [-48, -258]]) {
      ctx.beginPath();
      ctx.arc(x, y + dolu, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Hlava ---
    const hlavaY = -370 + dolu;
    // Chomáče mechu nahoře (vlasy).
    ctx.fillStyle = mech;
    for (const [x, y, r] of [[-60, -48, 26], [-25, -62, 28], [15, -64, 28], [52, -50, 26], [75, -25, 20], [-80, -22, 20]]) {
      ctx.beginPath();
      ctx.arc(x, hlavaY + y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, hlavaY, 90, 68, 0, 0, Math.PI * 2);
    ctx.fillStyle = mech;
    ctx.fill();
    ctx.stroke();
    // Obličej (kůže), trochu natočený ke směru pohledu.
    const tvarX = s * 12;
    ctx.beginPath();
    ctx.ellipse(tvarX, hlavaY + 8, 58, 50, 0, 0, Math.PI * 2);
    ctx.fillStyle = kuze;
    ctx.fill();
    ctx.stroke();
    // Oči: bělmo a zornice posunutá ke směru pohledu.
    for (const posun of [-24, 22]) {
      ctx.beginPath();
      ctx.arc(tvarX + posun, hlavaY - 10, 13, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.zuby;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tvarX + posun + s * 5, hlavaY - 9, 5, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.hracObrys;
      ctx.fill();
    }
    // Ústa – úsměv (omámený má pusu otevřenou).
    ctx.beginPath();
    if (this.omameny || this.lezi) {
      ctx.ellipse(tvarX - s * 4, hlavaY + 36, 12, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.hracObrys;
      ctx.fill();
    } else {
      ctx.arc(tvarX - s * 4, hlavaY + 24, 18, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
    // Obří převislý nos – jeho poznávací znamení (kreslí se po ústech,
    // ať je přes ně). Sahá daleko před obličej a visí přes pusu.
    ctx.beginPath();
    ctx.moveTo(tvarX - s * 10, hlavaY - 22);
    ctx.quadraticCurveTo(tvarX + s * 105, hlavaY - 18, tvarX + s * 80, hlavaY + 46);
    ctx.quadraticCurveTo(tvarX + s * 40, hlavaY + 66, tvarX + s * 6, hlavaY + 22);
    ctx.closePath();
    ctx.fillStyle = kuze;
    ctx.fill();
    ctx.stroke();

    // Omámený: hvězdičky kolem hlavy.
    if (this.omameny) {
      ctx.fillStyle = BARVY.zablesk;
      for (let i = 0; i < 3; i++) {
        const uhel = this.cas * 6 + (i * Math.PI * 2) / 3;
        vykresliHvezdu(ctx, Math.cos(uhel) * 85, hlavaY - 80 + Math.sin(uhel) * 14, 11);
      }
    }
    ctx.restore();

    // Bublina s textem nad hlavou – kreslí se bez otočení (čitelná).
    if (this.bublina !== null) {
      ctx.save();
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = BARVY.text;
      // Nad tělem: ve stoje nad hlavou, vleže nad ležícím tělem.
      const telo = this.hitboxMicku;
      const x = telo.x + telo.sirka / 2 + Math.sin(this.cas * 50) * 3;
      ctx.fillText(this.bublina, x, telo.y - 18 + (this.lezi ? 0 : this.drep * 50));
      ctx.restore();
    }
  }
}

/** Malá pěticípá hvězda (omámení). */
function vykresliHvezdu(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const uhel = -Math.PI / 2 + (i * Math.PI) / 5;
    const polomer = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(uhel) * polomer, y + Math.sin(uhel) * polomer);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
