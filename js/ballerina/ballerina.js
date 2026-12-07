// =============================================================
// ballerina.js – finální boss Ballerina Cappuccina (bálový sál)
// =============================================================
// Elegantní tanečnice se šálkem cappuccina místo hlavy. Společné
// věci (výběr útoků, vztek, zásahy) dědí ze třídy Boss. Tady je jen
// to, čím je jiná:
//   - kreslí se ZEPŘEDU (jako na obrázku), z dílů: noha na špičce,
//     volná noha, tutu, živůtek, ruce a šálek s obličejem. Útoky ji
//     "rozpohybují" přes animační vlastnosti (pozice nohou a rukou,
//     pirueta, podřep, úklona…),
//   - mezi útoky ladně klouže po špičkách (klouzej),
//   - dotek zraňuje jen užší pruh těla (ne široké tutu),
//   - zařízení je konvička mléka: Sahur ji při druhé kávě vylije
//     z nejvyšší kostky do kávy (mleko.js, kava.js),
//   - sál je potemnělý a svítí na ni reflektor,
//   - v zuřivosti (druhá fáze) zrudne měsíc, obloha i světla, šálek
//     praskne, káva v něm vře a přetéká a oči jí žhnou (viz zare).
//
// Souřadnice: x, y je levý horní roh obdélníku sirka × vyska, jako
// u všech objektů. Kreslí se ale od ŠPIČKY STOJNÉ NOHY (stredX, spodek).
// =============================================================

import { BALLERINA, KAVA, MLEKO, SAL, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { Boss } from '../boss.js';
import { prekryvaji } from '../kolize.js';
import { odectiCas } from '../casovac.js';
import { MlekoPredmet } from './mleko.js';
import { UvodBalleriny, PorazkaBalleriny } from './scenky.js';
import { Stuha } from './stuha.js';
import { Talirky } from './talirky.js';
import { Noty } from './noty.js';
import { Jete } from './jete.js';
import { Valcik } from './valcik.js';
import { Pena } from './pena.js';
import { Kava } from './kava.js';
import { vykresliTalirek } from './kresba.js';
import { VYRAZY, vykresliOblicej } from './oblicej.js';
import { vykresliOponu } from './sal.js';

// "Továrna" na útoky: název → funkce, která vytvoří nový objekt útoku.
const TOVARNA_UTOKU = {
  stuha: () => new Stuha(),
  talirky: () => new Talirky(),
  noty: () => new Noty(),
  jete: () => new Jete(),
  valcik: () => new Valcik(),
  pena: () => new Pena(),
  kava: () => new Kava(),
};

// Jak se tváří při kterém útoku (výrazy viz oblicej.js).
const VYRAZ_PRI_UTOKU = {
  stuha: 'lstiva',
  talirky: 'soustredena',
  noty: 'zpiva',
  jete: 'nadsena',
  valcik: 'zasnena',
  pena: 'fouka',
  kava: 'lstiva',
};

export class Ballerina extends Boss {
  /** @param {function():number} nahoda – zdroj náhody (viz Boss) */
  constructor(nahoda = Math.random) {
    super(BALLERINA, nahoda);
    this.jmeno = 'BALLERINA CAPPUCCINA';
    this.plneJmeno = 'Ballerina Cappuccina'; // na konečné obrazovce
    this.zenskyRod = true; // "Ballerina Cappuccina poražena!" (viz main.js)
    this.prostredi = 'sal';
    this.prahyZarizeni = MLEKO.prahy;
    this.tovarna = TOVARNA_UTOKU;
    this.tma = BALLERINA.tma[0]; // jak moc je sál potemnělý, 0–1 (už v úvodu)
    this.kavaTon = 0;            // jak moc je sál zhnědlý od kávy, 0–1
    this.bylaKava = false;       // první káva jen jednou (druhá viz utokKvuliZarizeni)
    this.bylValcik = false;      // v zuřivosti přijde jako první (viz dostupneUtoky)
    this.stuhVZurivosti = 0;     // kolik stuh už v zuřivosti bylo (finta ob jednu)
    this.zare = 0;               // jak moc je sál rudý (zuřivost), 0–1; jen kresba
    this.houpani = 0;            // jak moc jsou rozhoupané lustry, 0–1
    this.opona = 0;              // 0 = otevřená, 1 = zavřená
    this.vitez = null;           // po porážce Sahur – opona se zavře až ZA baletkou
    this.pohled = { x: -1, y: 0 }; // kam kouká (-1 až 1)
    this.casGrimasy = 0;         // s – po zásahu zmáčkne oči
    this.pohyb = null;           // plynulé ruce, noha a sukně (viz dotahni)
    this.postavNa(BALLERINA.startX);
    this.postoj();
  }

  /**
   * Vrátí všechny "animační" vlastnosti do klidového postoje.
   * Útoky je během svého průběhu mění; kresba podle nich baletku kreslí.
   */
  postoj() {
    this.drep = 0;          // 0 = stojí na špičce, 1 = hluboké plié
    this.noha = null;       // volná noha: {typ: 'passe'|'arabeska', mira: 0–1}
    this.ruce = 'klid';     // 'klid', 'nahoru', 'roztazene', 'stuha', 'poklona', 'celo'
    this.uhelRuky = 0;      // ruka se stuhou: úhel (rad), kam míří
    this.toceni = 0;        // pirueta: úhel otočení (rad); 0 = čelem k nám
    this.naklon = 0;        // úklon kolem špičky (rad)
    this.naklonHlavy = 0;   // o kolik víc je nakloněný samotný šálek (lití kávy)
    this.vyrazScenky = null; // výraz, který určila scénka (jinak podle útoku)
    this.kavaVSalku = 1;    // 1 = plný šálek, 0 = prázdný
    this.kaluz = 0;         // rozlitá káva kolem ležící baletky, 0–1
    this.bublina = null;    // znaky nad hlavou ("♪", "?!")
    this.omamena = false;   // hvězdičky kolem šálku
    this.drziTalirek = false;
  }

  /** Každý útok začíná z klidového postoje (nic nezůstane z minulého). */
  zacniUtok(nazev, svet, hrac) {
    this.postoj();
    if (nazev === 'kava') this.bylaKava = true;
    if (nazev === 'valcik') this.bylValcik = true;
    super.zacniUtok(nazev, svet, hrac);
  }

  /**
   * Které útoky umí – v zuřivosti přibudou další. Káva sama od sebe
   * jen jednou a dřív, než spadne mléko (60 %); podruhé ji vyvolá mléko.
   * Zuřivost začíná vždy valčíkem (přednost má jen káva kvůli mléku).
   */
  dostupneUtoky() {
    if (this.zurivy && !this.bylValcik) return ['valcik'];
    if (this.bylaKava || this.uzJeMleko) {
      return BALLERINA.utoky[this.vztek].filter((nazev) => nazev !== 'kava');
    }
    return BALLERINA.utoky[this.vztek];
  }

  /** Klesly už životy na práh, kdy padá mléko? */
  get uzJeMleko() {
    return this.zivoty <= this.maxZivoty * MLEKO.prahy[0];
  }

  /** Střed (vodorovně) – pod ním je špička stojné nohy. */
  get stredX() {
    return this.x + this.sirka / 2;
  }

  /** Spodní hrana (špička). */
  get spodek() {
    return this.y + this.vyska;
  }

  /** Postaví baletku špičkou na danou x (a na zem). */
  postavNa(stredX) {
    this.x = stredX - this.sirka / 2;
    this.y = UROVEN_PODLAHY - this.vyska;
  }

  /** Nedovolí, aby vyjela z arény (střed aspoň "odZdi" od zdi). */
  omezStred(stredX, odZdi = 90) {
    return Math.min(Math.max(stredX, odZdi), SIRKA_PLATNA - odZdi);
  }

  /**
   * Ladně klouže po špičkách k cílové x (zpomalí před cílem).
   * @returns {boolean} true = je na místě
   */
  klouzej(cilX, dt) {
    const rozdil = cilX - this.stredX;
    if (Math.abs(rozdil) < 2) {
      this.postavNa(cilX);
      return true;
    }
    // Rychlost klesá s blížícím se cílem (min. 25 %) – "doklouže".
    const rychlost = BALLERINA.rychlostKlouzani * Math.max(0.25, Math.min(1, Math.abs(rozdil) / 200));
    const krok = Math.sign(rozdil) * Math.min(Math.abs(rozdil), rychlost * dt);
    this.postavNa(this.stredX + krok);
    this.smer = Math.sign(rozdil);
    this.toceni += krok * 0.02; // při klouzání se lehce otáčí
    return false;
  }

  /** Jak se právě tváří (název z VYRAZY). */
  get vyraz() {
    if (this.vyrazScenky !== null) return this.vyrazScenky;
    if (this.omamena) return 'omamena';
    if (this.casGrimasy > 0) return 'bolest';
    if (this.utok === null) return 'usmev';
    // Stuha předstírá noty → tváří se, jako by chtěla zpívat.
    if (this.nazevUtoku === 'stuha' && this.utok.predstira) return 'zpiva';
    return VYRAZ_PRI_UTOKU[this.nazevUtoku];
  }

  zasah(poskozeni, nasobit) {
    super.zasah(poskozeni, nasobit);
    this.casGrimasy = 0.22;
  }

  /** Čím jde baletku trefit míčkem: celý obdélník. */
  get hitboxMicku() {
    // Když ji nadnáší káva, netrefí ji nic (prázdný obdélník mimo sál).
    if (this.utok instanceof Kava && this.utok.plave) return { x: -1000, y: -1000, sirka: 0, vyska: 0 };
    return { x: this.x, y: this.y, sirka: this.sirka, vyska: this.vyska };
  }

  /** Tělo = stejný obdélník jako pro míček. */
  get hitboxTela() {
    return this.hitboxMicku;
  }

  /** Dotek zraňuje jen užší pruh (tělo a šálek, ne tutu). */
  get hitboxyDotyku() {
    // Při kávě nezraňuje dotek: ke zdi klouže piruetou (i kolem
    // Sahura) a pak je pod hladinou – zraňuje jen káva. Ani při
    // valčíku: bezpečné prkno může být zrovna pod ní. Ani když před
    // notami a talířky klouže ke zdi – může jet skrz Sahura, a to
    // bez varování. Stojí-li Sahur na konci útoku pořád v ní, nezraní ho, dokud se nerozejdou.
    if (this.bezDoteku) return [];
    return [this.pruhDoteku];
  }

  get pruhDoteku() {
    const sirka = BALLERINA.sirkaDotyku;
    return { x: this.stredX - sirka / 2, y: this.y + 10, sirka, vyska: this.vyska - 10 };
  }

  /** Vytvoří konvičku mléka, která spadne do arény (volá predmety.js). */
  vytvorPredmet(x) {
    return new MlekoPredmet(x);
  }

  /** Během kávy mléko nespadne (leželo by pod hladinou) – až po ní. */
  get odlozPredmet() {
    return this.utok instanceof Kava;
  }

  /**
   * Sahur chce vylít mléko (pravé tlačítko, volá hrac.js).
   * @returns {boolean} true = povedlo se
   */
  vylijMleko(hrac) {
    return this.utok instanceof Kava && this.utok.vylijMleko(hrac);
  }

  /** Má-li Sahur mléko, přijde hned druhá káva (viz mleko.js). */
  utokKvuliZarizeni(hrac) {
    return hrac.zarizeni === 'mleko' ? 'kava' : null;
  }

  vytvorUvod(kratky) {
    return new UvodBalleriny(this, kratky);
  }

  vytvorPorazku(hrac) {
    this.vitez = hrac;
    this.kavaTon = 0; // kdyby prohrála uprostřed kávy
    return new PorazkaBalleriny(this, hrac);
  }

  /**
   * Jeden krok: útoky (zděděné z Boss) + světla v sále. V zuřivosti
   * je tma větší; když se jí po mléku motá hlava, sál se rozsvítí.
   */
  aktualizuj(dt, svet, hrac) {
    super.aktualizuj(dt, svet, hrac);
    this.casGrimasy = odectiCas(this.casGrimasy, dt);
    // Otřes (dopad, roztříštěný talíř) rozhoupe lustry; pak se uklidní.
    this.houpani = svet.otres > 0 ? 1 : Math.max(this.houpani - dt * SAL.utlumeni, 0);
    // Oči plynule sledují Sahura.
    const k = Math.min(dt * 8, 1);
    const kX = (hrac.x + hrac.sirka / 2 - this.stredX) / 200;
    const kY = (hrac.y - this.y) / 300;
    this.pohled.x += (Math.min(Math.max(kX, -1), 1) - this.pohled.x) * k;
    this.pohled.y += (Math.min(Math.max(kY, -1), 1) - this.pohled.y) * k;
    const odklouzava = this.utok !== null && this.utok.faze === 'odstup';
    if (odklouzava || this.utok instanceof Kava || this.utok instanceof Valcik) this.bezDoteku = true;
    else if (!prekryvaji(this.pruhDoteku, hrac)) this.bezDoteku = false;
    const cil = this.omamena ? 0 : BALLERINA.tma[this.vztek];
    const krok = dt * BALLERINA.rychlostTmy;
    this.tma += Math.sign(cil - this.tma) * Math.min(Math.abs(cil - this.tma), krok);
  }

  // ------------------------------------------------------------
  // Kresba
  // ------------------------------------------------------------

  /**
   * Nakreslí baletku z dílů. Počátek souřadnic je špička stojné nohy
   * u země, osa y jde nahoru do záporných čísel (pěna je asi na -320).
   * Pirueta = kresba se zúží (scale x podle cos úhlu); když je k nám
   * zády, obličej se nekreslí.
   * @param {CanvasRenderingContext2D} ctx
   */
  vykresli(ctx) {
    this.posunPohyb();
    // Po porážce se opona zavře za ní: zůstane ležet na předscéně.
    if (this.vitez !== null) {
      vykresliOponu(ctx, this.opona, this.cas, this.vitez.x + this.vitez.sirka / 2);
    }
    if (this.kaluz > 0) this.vykresliKaluz(ctx);
    ctx.save();
    if (this.opona > 0 && this.vitez === null) {
      // Jen mezerou mezi půlkami opony – pod jejím lemem by čouhala ruka.
      const zakryto = (SIRKA_PLATNA / 2) * this.opona;
      ctx.beginPath();
      ctx.rect(zakryto, 0, SIRKA_PLATNA - 2 * zakryto, UROVEN_PODLAHY + 100);
      ctx.clip();
    }
    // Slabý odraz v naleštěném parketu: ta samá baletka vzhůru nohama.
    if (this.kaluz === 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, UROVEN_PODLAHY + 4, SIRKA_PLATNA, 100);
      ctx.clip();
      ctx.globalAlpha = 0.16;
      ctx.translate(0, 2 * UROVEN_PODLAHY + 4);
      ctx.scale(1, -1);
      this.vykresliPostavu(ctx);
      ctx.restore();
    }
    this.vykresliPostavu(ctx);
    ctx.restore();
    this.vykresliBublinu(ctx);
  }

  /** V úvodu je opona PŘED baletkou – otevře se a ukáže ji. */
  vykresliZaHracem(ctx, hrac) {
    if (this.vitez !== null) return;
    vykresliOponu(ctx, this.opona, this.cas, hrac.x + hrac.sirka / 2);
  }

  /**
   * Plynulé pohyby. Útoky jen řeknou "ruce nahoru"; kresba ruce, volnou
   * nohu a sukni k nové poloze během chvilky dotáhne (dotahni). Je to
   * jen pro oko – na hru to nemá vliv, proto se to počítá až při kreslení.
   */
  posunPohyb() {
    if (this.pohyb === null) this.pohyb = { cas: this.cas, x: this.stredX, y: this.y, dt: 0, body: {}, sukne: 0, vlaje: 0 };
    const p = this.pohyb;
    p.dt = Math.min(Math.max(this.cas - p.cas, 0), 0.1);
    if (p.dt > 0) {
      // Sukně se opožďuje za pohybem: do strany se nakloní, při pádu vzlétne.
      const naklon = Math.min(Math.max((p.x - this.stredX) / p.dt / 6000, -0.2), 0.2);
      const vzlet = Math.min(Math.max((this.y - p.y) / p.dt / 60, -10), 14);
      const k = 1 - Math.exp(-12 * p.dt);
      p.sukne += (naklon - p.sukne) * k;
      p.vlaje += (vzlet - p.vlaje) * k;
    }
    // Zuřivost: sál během chvilky zrudne, po porážce se zase uklidní.
    const zmena = (this.zurivy && !this.porazen ? p.dt : -p.dt) / SAL.zrudnuti;
    this.zare = Math.min(Math.max(this.zare + zmena, 0), 1);
    p.cas = this.cas;
    p.x = this.stredX;
    p.y = this.y;
  }

  /** Bod (loket, dlaň, koleno…) se plynule přiblíží k cíli; vrátí, kde je. */
  dotahni(nazev, cil, rychlost) {
    const { body, dt } = this.pohyb;
    const bod = body[nazev];
    if (bod === undefined) {
      body[nazev] = { ...cil };
      return body[nazev];
    }
    const k = 1 - Math.exp(-rychlost * dt);
    bod.x += (cil.x - bod.x) * k;
    bod.y += (cil.y - bod.y) * k;
    return bod;
  }

  /** Samotná postava z dílů (kreslí se dvakrát: odraz a baletka). */
  vykresliPostavu(ctx) {
    const zasazena = this.casZasahu > 0;
    const B = {
      kuze: zasazena ? BARVY.ballerinaZasah : BARVY.kuzeBaletky,
      ruzova: zasazena ? BARVY.ballerinaZasah : BARVY.ruzova,
      ruzovaTmava: zasazena ? BARVY.ballerinaZasah : BARVY.ruzovaTmava,
      salek: zasazena ? BARVY.ballerinaZasah : BARVY.salco,
    };
    const otoceni = Math.cos(this.toceni);
    const zepredu = otoceni >= 0;
    // Zúžení při piruetě – ale nikdy úplně na nulu (byla by neviditelná).
    const sx = Math.sign(otoceni || 1) * Math.max(Math.abs(otoceni), 0.18);

    ctx.save();
    ctx.translate(this.stredX, this.spodek);
    ctx.rotate(this.naklon);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.save();
    ctx.scale(sx, 1);
    const dych = Math.sin(this.cas * 2.6) * 1.5; // lehce dýchá
    const kycleY = -150 + this.drep * 34 + dych;
    const hrudY = kycleY - 52;
    // Volná noha je vzadu za tutu, stojná vpředu.
    this.vykresliVolnouNohu(ctx, B, kycleY);
    this.vykresliStojnouNohu(ctx, B, kycleY);
    this.vykresliRuce(ctx, B, hrudY, -1);
    this.vykresliTelo(ctx, B, kycleY, hrudY);
    this.vykresliRuce(ctx, B, hrudY, 1);
    ctx.restore();

    // Šálek se při piruetě neztenčuje tolik (je kulatý) – jen trochu.
    ctx.save();
    ctx.scale(0.75 + 0.25 * Math.abs(sx), 1);
    ctx.translate(0, hrudY - 12);
    ctx.rotate(this.naklonHlavy); // šálek se naklání kolem krku
    this.vykresliSalek(ctx, B, 0, zepredu);
    // Ruka na čele patří před šálek (a naklání se s ním).
    if (this.ruce === 'celo') vykresliRuku(ctx, B, { x: this.smer * 22, y: 18 }, { x: this.smer * 70, y: -26 }, { x: this.smer * 16, y: -76 });
    ctx.restore();

    ctx.restore();
  }

  /** Stojná noha: od kyčle ke špičce; v plié se koleno pokrčí. */
  vykresliStojnouNohu(ctx, B, kycleY) {
    const koleno = { x: this.drep * 16, y: kycleY / 2 };
    noha(ctx, B, [[4, kycleY], [koleno.x + 4, koleno.y], [2, -16]]);
    spicka(ctx, B, 2, -16, 0);
  }

  /** Volná noha: dole vedle stojné, passé (koleno do strany) nebo arabeska (dozadu). */
  vykresliVolnouNohu(ctx, B, kycleY) {
    let koleno = { x: -14, y: kycleY / 2 + 4 };
    let spickaB = { x: -14, y: -12 };
    if (this.noha !== null) {
      const m = this.noha.mira;
      let cilKoleno;
      let cilSpicka;
      if (this.noha.typ === 'passe') {
        cilKoleno = { x: -52, y: kycleY + 44 };
        cilSpicka = { x: -2, y: kycleY + 78 };
      } else {
        // Arabeska: noha natažená dozadu (proti směru pohledu).
        cilKoleno = { x: -this.smer * 70, y: kycleY + 8 };
        cilSpicka = { x: -this.smer * 146, y: kycleY - 6 };
      }
      koleno = { x: koleno.x + (cilKoleno.x - koleno.x) * m, y: koleno.y + (cilKoleno.y - koleno.y) * m };
      spickaB = { x: spickaB.x + (cilSpicka.x - spickaB.x) * m, y: spickaB.y + (cilSpicka.y - spickaB.y) * m };
    }
    koleno = this.dotahni('koleno', koleno, 22);
    spickaB = this.dotahni('spicka', spickaB, 22);
    noha(ctx, B, [[-6, kycleY], [koleno.x, koleno.y], [spickaB.x, spickaB.y]]);
    const uhel = Math.atan2(spickaB.y - koleno.y, spickaB.x - koleno.x) - Math.PI / 2;
    spicka(ctx, B, spickaB.x, spickaB.y, uhel);
  }

  /** Tutu (vrstvené, s volánky), živůtek s mašlí a krk. */
  vykresliTelo(ctx, B, kycleY, hrudY) {
    // Při piruetě se sukně roztáhne, při pohybu se za tělem opožďuje.
    const roztazeni = 1 + 0.12 * Math.abs(Math.sin(this.toceni));
    ctx.save();
    ctx.translate(0, kycleY);
    ctx.rotate(this.pohyb.sukne);
    ctx.scale(roztazeni, 1);
    ctx.translate(0, -kycleY);
    // Spodní vrstva tutu – zubatý okraj (volánky).
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const u = Math.PI + (i / 16) * Math.PI; // spodní půlka elipsy
      const r = i % 2 === 0 ? 1 : 0.86;
      ctx.lineTo(Math.cos(u) * -82 * r, kycleY + 4 - Math.sin(u) * (26 - this.pohyb.vlaje) * r);
    }
    ctx.lineTo(-66, kycleY - 8);
    ctx.quadraticCurveTo(0, kycleY - 22, 66, kycleY - 8);
    ctx.closePath();
    ctx.fillStyle = B.ruzova;
    ctx.fill();
    ctx.stroke();
    // Horní vrstva (světlejší).
    ctx.beginPath();
    ctx.ellipse(0, kycleY - 4, 64, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.stuhaSvetla;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Živůtek: zúžený do pasu, srdíčkový výstřih.
    ctx.beginPath();
    ctx.moveTo(-16, kycleY - 8);
    ctx.quadraticCurveTo(-24, kycleY - 34, -22, hrudY + 6);
    ctx.quadraticCurveTo(-10, hrudY - 2, 0, hrudY + 6);
    ctx.quadraticCurveTo(10, hrudY - 2, 22, hrudY + 6);
    ctx.quadraticCurveTo(24, kycleY - 34, 16, kycleY - 8);
    ctx.closePath();
    ctx.fillStyle = B.ruzova;
    ctx.fill();
    ctx.stroke();
    // Mašle v pase.
    ctx.fillStyle = B.ruzovaTmava;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, kycleY - 12);
      ctx.lineTo(s * 13, kycleY - 19);
      ctx.lineTo(s * 13, kycleY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Krk.
    ctx.fillStyle = B.kuze;
    ctx.fillRect(-6, hrudY - 14, 12, 14);
    ctx.strokeRect(-6, hrudY - 14, 12, 14);
  }

  /**
   * Jedna ruka (strana -1 = levá, 1 = pravá) – dvě rovné části s loktem.
   * Polohu ruky určuje this.ruce (a pro stuhu this.uhelRuky).
   */
  vykresliRuce(ctx, B, hrudY, strana) {
    const rameno = { x: strana * 22, y: hrudY + 6 };
    let loket;
    let dlan;
    switch (this.ruce) {
      case 'nahoru': // obě ruce obloukem nad hlavou (5. pozice)
        loket = { x: strana * 52, y: hrudY - 70 };
        dlan = { x: strana * 16, y: hrudY - 150 };
        break;
      case 'roztazene': // do stran, lehce dolů (2. pozice)
        loket = { x: strana * 66, y: hrudY + 4 };
        dlan = { x: strana * 112, y: hrudY + 14 };
        break;
      case 'poklona': // jedna ruka k srdci, druhá do strany dolů
        if (strana === this.smer) {
          loket = { x: strana * 60, y: hrudY + 30 };
          dlan = { x: strana * 100, y: hrudY + 66 };
        } else {
          loket = { x: strana * 40, y: hrudY + 40 };
          dlan = { x: strana * 4, y: hrudY + 22 };
        }
        break;
      case 'celo': // omdlévá: jedna ruka na čele (viz vykresli), druhá bezvládně
        if (strana === this.smer) return;
        loket = { x: strana * 50, y: hrudY + 34 };
        dlan = { x: strana * 74, y: hrudY + 76 };
        break;
      case 'stuha':
        if (strana === 1) {
          // Ruka se stuhou míří úhlem uhelRuky (0 = doprava, -π/2 = nahoru).
          // Kresba je zrcadlená podle smeru – úhel přepočteme.
          const u = this.uhelRuky;
          loket = { x: rameno.x + Math.cos(u) * 46, y: rameno.y + Math.sin(u) * 46 };
          dlan = { x: rameno.x + Math.cos(u) * 92, y: rameno.y + Math.sin(u) * 92 };
        } else {
          loket = { x: strana * 60, y: hrudY - 20 };
          dlan = { x: strana * 84, y: hrudY - 64 };
        }
        break;
      default: // klid: ruce dole do oválu (přípravná pozice)
        loket = { x: strana * 40, y: hrudY + 40 };
        dlan = { x: strana * 22, y: hrudY + 74 };
    }
    const rychlost = this.ruce === 'stuha' ? 40 : 16; // švih stuhou je prudký
    loket = this.dotahni(`loket${strana}`, loket, rychlost);
    dlan = this.dotahni(`dlan${strana}`, dlan, rychlost);
    vykresliRuku(ctx, B, rameno, loket, dlan);
    // Talířek v ruce (útok talířky).
    if (this.drziTalirek && strana === 1) {
      vykresliTalirek(ctx, dlan.x, dlan.y - 8, 0);
    }
    // Pozici dlaně si pamatujeme (stuha z ní vychází) – v souřadnicích světa.
    if (strana === 1) {
      this.dlanMistni = dlan;
    }
  }

  /**
   * Šálek cappuccina místo hlavy: šálek s uchem, káva s latte art
   * srdíčkem a obličej (oči s linkami, tvářičky, úsměv).
   * @param {number} spodekY – kde šálek sedí na krku
   * @param {boolean} zepredu – je k nám čelem? (jinak bez obličeje)
   */
  vykresliSalek(ctx, B, spodekY, zepredu) {
    const vrchY = spodekY - 96;
    const s = this.smer;
    // Ucho vzadu (proti směru pohledu) – vpředu by přes něj tekla káva.
    ctx.beginPath();
    ctx.ellipse(-s * 62, vrchY + 40, 22, 26, 0, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = B.salek;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = BARVY.hracObrys;
    // Tělo šálku: nahoře široké, dole zakulacené.
    ctx.beginPath();
    ctx.moveTo(-62, vrchY);
    ctx.bezierCurveTo(-62, spodekY - 20, -40, spodekY, 0, spodekY);
    ctx.bezierCurveTo(40, spodekY, 62, spodekY - 20, 62, vrchY);
    ctx.closePath();
    ctx.fillStyle = B.salek;
    ctx.fill();
    ctx.stroke();
    if (this.zurivy && zepredu) this.vykresliPrasklinu(ctx, vrchY);
    // Káva navrchu a pěna s latte art srdíčkem.
    ctx.beginPath();
    ctx.ellipse(0, vrchY, 62, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = B.salek;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, vrchY + 1, 54, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.kava;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, vrchY + 1, 40, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.kavaSvetla;
    ctx.fill();
    ctx.fillStyle = BARVY.pena;
    ctx.beginPath();
    ctx.moveTo(0, vrchY + 6);
    ctx.bezierCurveTo(-16, vrchY - 2, -8, vrchY - 8, 0, vrchY - 3);
    ctx.bezierCurveTo(8, vrchY - 8, 16, vrchY - 2, 0, vrchY + 6);
    ctx.fill();

    if (this.naklonHlavy !== 0) this.vykresliHladinuVSalku(ctx, B, vrchY);
    else if (this.kavaVSalku < 1) this.vykresliNeplnySalek(ctx, vrchY);

    if (this.kavaVSalku > 0.5 && this.naklonHlavy === 0) {
      if (this.zare > 0 && this.kavaVSalku === 1) this.vykresliVreni(ctx, vrchY);
      this.vykresliParu(ctx, vrchY);
    }

    if (!zepredu) return;
    // Obličej, mírně posunutý ke směru pohledu (výrazy viz oblicej.js).
    vykresliOblicej(ctx, VYRAZY[this.vyraz], {
      x: s * 6,
      y: vrchY + 44,
      pohledX: this.pohled.x,
      pohledY: this.pohled.y,
      // Mrkne asi každé 3 sekundy, občas dvakrát za sebou.
      mrk: this.cas % 3.1 < 0.11 || (this.cas + 0.25) % 9.3 < 0.11,
      zuriva: this.zurivy && !this.porazen,
      cas: this.cas,
    });
    // Omámená: hvězdičky kolem šálku.
    if (this.omamena) {
      ctx.fillStyle = BARVY.zablesk;
      for (let i = 0; i < 3; i++) {
        const uhel = this.cas * 6 + (i * Math.PI * 2) / 3;
        hvezda(ctx, Math.cos(uhel) * 80, vrchY - 20 + Math.sin(uhel) * 12, 10);
      }
    }
  }

  /** Prasklina v šálku (od okraje dolů); zůstane i po porážce. */
  vykresliPrasklinu(ctx, vrchY) {
    const x = -this.smer * 34; // na straně, kam se nekouká
    const s = -this.smer;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + s * 6, vrchY + 10);
    ctx.lineTo(x - s * 3, vrchY + 20);
    ctx.lineTo(x + s * 12, vrchY + 29);
    ctx.lineTo(x + s * 5, vrchY + 39);
    ctx.lineTo(x + s * 13, vrchY + 48);
    ctx.moveTo(x + s * 12, vrchY + 29);
    ctx.lineTo(x + s * 22, vrchY + 33);
    ctx.stroke();
    ctx.restore();
  }

  /** Vroucí káva: bubliny na hladině a pramínky přes okraj šálku. */
  vykresliVreni(ctx, vrchY) {
    ctx.save();
    ctx.lineWidth = 2;
    // Pramínky stékají a zase se stahují, každý jindy.
    ctx.fillStyle = BARVY.kava;
    for (const [i, x] of [this.smer * 53, this.smer * 6].entries()) { // u kraje a mezi obočím
      const delka = this.zare * (12 + 7 * Math.sin(this.cas * 2.5 + i * 2));
      const okraj = vrchY + 14 * Math.sqrt(1 - (x / 62) ** 2) - 5; // přední okraj šálku
      ctx.beginPath();
      ctx.roundRect(x - 4, okraj, 8, 5 + delka, [0, 0, 4, 4]);
      ctx.fill();
      ctx.stroke();
    }
    // Bubliny rostou a praskají.
    ctx.fillStyle = BARVY.kavaSvetla;
    for (let i = 0; i < 5; i++) {
      const t = (this.cas * 1.8 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.arc(-40 + i * 20, vrchY - 1 + (i % 2) * 4, 9 * t * this.zare, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Pára nad kávou; v zuřivosti káva vře – páry je víc a je rychlejší. */
  vykresliParu(ctx, vrchY) {
    const vre = this.zurivy && !this.porazen;
    const pramenu = vre ? 5 : 3;
    // Ve chvíli, kdy se rozzuří (zare jde z 0 na 1), pára vyletí vysoko.
    const vybuch = vre ? Math.sin(Math.PI * this.zare) : 0;
    const sila = ctx.globalAlpha; // v odrazu je všechno průhlednější
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fff8ea';
    for (let i = 0; i < pramenu; i++) {
      const t = (this.cas * (vre ? 1.1 : 0.45) + i / pramenu) % 1; // 0 → 1: stoupá a mizí
      const x = (i - (pramenu - 1) / 2) * (vre ? 20 : 24);
      const y = vrchY - 8 - t * (vre ? 46 + 70 * vybuch : 34);
      ctx.globalAlpha = sila * 0.75 * Math.sin(Math.PI * t);
      ctx.lineWidth = 5 - 2 * t + 5 * vybuch;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        ctx.lineTo(x + Math.sin(k * 1.1 + this.cas * 3 + i) * 4 - this.pohyb.sukne * 60 * t, y - k * 4);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Nakloněný šálek: je vidět vnitřek a hladina kávy v něm zůstává
   * VODOROVNÁ (jako doopravdy) – káva se přelije k nižšímu okraji.
   */
  vykresliHladinuVSalku(ctx, B, vrchY) {
    const mira = Math.min(Math.abs(this.naklonHlavy) / KAVA.uhelHlavy, 1);
    const uhel = this.naklon + this.naklonHlavy;
    ctx.save();
    ctx.translate(0, vrchY);
    // Otvor šálku se k nám trochu víc otevře.
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 14 + 6 * mira, 0, 0, Math.PI * 2);
    ctx.fillStyle = B.salek;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 1, 55, 10 + 6 * mira, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.cukrStin; // vnitřní stěna ve stínu
    ctx.fill();
    ctx.clip();
    // Zpátky do vodorovna: káva je všechno pod rovnou čárou hladiny.
    ctx.rotate(-uhel);
    // Plný šálek má hladinu nahoře; jak káva ubývá, klesá až k nejnižšímu
    // místu okraje – tam z něj vyteče poslední kapka.
    const plna = -60 * Math.abs(Math.sin(uhel)) * (1 - 0.65 * mira) - 12 * (1 - mira);
    const prazdna = 55 * Math.abs(Math.sin(uhel)) + 14 * Math.abs(Math.cos(uhel));
    const hladina = prazdna + (plna - prazdna) * this.kavaVSalku;
    ctx.fillStyle = BARVY.kava;
    ctx.fillRect(-90, hladina, 180, 160);
    ctx.fillStyle = BARVY.kavaSvetla; // pěna u hladiny
    ctx.fillRect(-90, hladina, 180, 5);
    ctx.restore();
  }

  /** Vzpřímený, ale ne plný šálek: je vidět vnitřní stěna a káva níž. */
  vykresliNeplnySalek(ctx, vrchY) {
    const k = this.kavaVSalku;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, vrchY + 1, 54, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.cukrStin;
    ctx.fill();
    ctx.clip();
    if (k > 0) {
      ctx.beginPath();
      ctx.ellipse(0, vrchY + 1 + (1 - k) * 16, 54 - (1 - k) * 8, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.kava;
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Káva rozlitá po parketu: vyteče z ležícího šálku a rozteče se
   * kolem celé baletky. (Leží na stranu, kam se kouká.)
   */
  vykresliKaluz(ctx) {
    const k = this.kaluz;
    const s = this.smer;
    const usta = this.stredX + s * 305;   // kde leží okraj šálku
    const stred = this.stredX + s * 170;  // střed celé baletky
    const x = usta + (stred - usta) * k;
    const y = UROVEN_PODLAHY + 34;
    ctx.save();
    for (const [mira, barva] of [[1, BARVY.hracObrys], [0.985, BARVY.kavaSvetla], [0.95, BARVY.kava]]) {
      // Nepravidelný okraj (louže, ne přesná elipsa).
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = (i / 40) * Math.PI * 2;
        const vlna = 1 + 0.05 * Math.sin(u * 3 + 1) + 0.04 * Math.sin(u * 5);
        ctx.lineTo(x + Math.cos(u) * 270 * k * vlna * mira, y + Math.sin(u) * 42 * Math.sqrt(k) * vlna * mira);
      }
      ctx.closePath();
      ctx.fillStyle = barva;
      ctx.fill();
    }
    ctx.restore();
  }

  /** Bublina s textem nad šálkem (♪, ?!). */
  vykresliBublinu(ctx) {
    if (this.bublina === null) return;
    ctx.save();
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = BARVY.text;
    const telo = this.hitboxMicku;
    ctx.fillText(this.bublina, telo.x + telo.sirka / 2 + Math.sin(this.cas * 8) * 4, telo.y - 16);
    ctx.restore();
  }

  /**
   * Kde je ruka se stuhou (v souřadnicích světa) – odtud vychází stuha.
   * Počítá se z poslední kresby; před první kresbou vrátí rameno.
   */
  get dlanSeStuhou() {
    const d = this.dlanMistni || { x: 60, y: -200 };
    const sx = Math.sign(Math.cos(this.toceni) || 1) * Math.max(Math.abs(Math.cos(this.toceni)), 0.18);
    return { x: this.stredX + d.x * sx, y: this.spodek + d.y };
  }
}

// ------------------------------------------------------------
// Pomocné kreslicí funkce
// ------------------------------------------------------------

/** Ruka: baletně oblá křivka rameno – loket – dlaň. */
function vykresliRuku(ctx, B, rameno, loket, dlan) {
  ctx.beginPath();
  ctx.moveTo(rameno.x, rameno.y);
  // Oblá křivka, která prochází loktem (kontrolní bod je kus za ním).
  ctx.quadraticCurveTo(
    loket.x * 2 - (rameno.x + dlan.x) / 2,
    loket.y * 2 - (rameno.y + dlan.y) / 2,
    dlan.x,
    dlan.y,
  );
  ctx.lineWidth = 10;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = B.kuze;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.beginPath();
  ctx.arc(dlan.x, dlan.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = B.kuze;
  ctx.fill();
  ctx.stroke();
}

/** Noha: lomená čára přes body (kyčel, koleno, kotník) – obrys a kůže. */
function noha(ctx, B, body) {
  ctx.beginPath();
  ctx.moveTo(body[0][0], body[0][1]);
  for (const [x, y] of body.slice(1)) ctx.lineTo(x, y);
  ctx.lineWidth = 14;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = B.kuze;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = BARVY.hracObrys;
}

/** Baletní špička (růžová) s mašličkou; uhel = natočení (0 = dolů). */
function spicka(ctx, B, x, y, uhel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(uhel);
  ctx.beginPath();
  ctx.ellipse(0, 6, 7, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = B.ruzova;
  ctx.fill();
  ctx.stroke();
  // Stužky překřížené přes kotník.
  ctx.strokeStyle = B.ruzovaTmava;
  ctx.beginPath();
  ctx.moveTo(-7, -10);
  ctx.lineTo(7, -2);
  ctx.moveTo(7, -10);
  ctx.lineTo(-7, -2);
  ctx.stroke();
  ctx.restore();
}

/** Malá pěticípá hvězda. */
function hvezda(ctx, x, y, r) {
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
