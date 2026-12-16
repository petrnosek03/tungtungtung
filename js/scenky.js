// =============================================================
// scenky.js – krátké scénky Bombardira: úvod a porážka
// =============================================================
// (Patapim má svoje scénky v patapim/scenky.js; jmenovku a nápis
// "TUNG!" používají oba – proto jsou tady exportované.)
// Scénka je "režisér": sama hýbe bossem i Sahurem podle pevného
// scénáře. Souboj mezitím stojí (neběží čas, boss neútočí,
// nic nezraňuje). Obě scénky mají stejné rozhraní:
//   aktualizuj(dt) → true, když scénka skončila,
//   vykresli(ctx)  → kreslí věci navíc (bombu, kouř, jmenovku…).
// Boss a Sahur se kreslí normálně v main.js.
//
// Scénky jsou schválně krátké (2–3 s) a úvod jde přeskočit –
// hra má zůstat svižná i při desátém pokusu.
// =============================================================

import { vykresliPrkno } from './rozhrani.js';
import { SCENKY, BOMBARDIRO, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { Bomba } from './bombardiro/bomba.js';
import { Rozpad } from './bombardiro/rozpad.js';
import { zahraj } from './zvuky.js';
import { preloz } from './jazyk.js';

// -------------------------------------------------------------
// Úvod bosse
// -------------------------------------------------------------
// Celý úvod (první hra):
//   'prelet'    – boss proletí nízko zprava doleva a pustí bombu,
//   'prisedani' – shora sletí na své výchozí místo,
//   'jmenovka'  – cvakne čelistmi a ukáže se jeho jméno. Jméno zůstane,
//                 dokud hráč nestiskne libovolnou klávesu (výzva pod ním).
// Krátký úvod (další pokus): jen 'jmenovka' – boss už je na místě.
// Klávesa dřív, než se ukáže jméno, přeskočí rovnou na jmenovku.
export class UvodBosse {
  /**
   * @param {import('./bombardiro/bombardiro.js').Bombardiro} boss
   * @param {boolean} kratky – true = jen krátká jmenovka
   */
  constructor(boss, kratky) {
    this.boss = boss;
    this.efekty = [];  // bomba a výbuch z úvodu (jen na ozdobu, nezraňují)
    this.bombaPustena = false;
    boss.smer = -1;    // kouká doleva, na Sahura

    this.naJmenovce = 0; // s – jak dlouho už svítí jméno
    if (kratky) {
      this.faze = 'jmenovka';
    } else {
      this.faze = 'prelet';
      boss.x = SIRKA_PLATNA + 40; // začne za pravým okrajem
      boss.y = SCENKY.uvod.vyskaPreletu;
      zahraj('prulet');
    }
  }

  aktualizuj(dt) {
    const boss = this.boss;
    boss.cas += dt; // kvůli houpání a vrtuli

    // Bomba a výbuch žijí ve vlastním seznamu. Bomba při dopadu přidá
    // výbuch do "svet.strelyBosse" – podstrčíme jí proto malý falešný
    // svět, jehož seznam je náš seznam efektů.
    const falesnySvet = { plosiny: [], strelyBosse: this.efekty };
    for (const efekt of [...this.efekty]) {
      efekt.aktualizuj(dt, falesnySvet);
    }
    this.efekty = this.efekty.filter((efekt) => efekt.zivy);

    if (this.faze === 'prelet') {
      boss.x -= SCENKY.uvod.rychlostPreletu * dt;
      const stred = boss.x + boss.sirka / 2;
      if (!this.bombaPustena && stred <= SCENKY.uvod.bombaNadX) {
        this.bombaPustena = true;
        this.efekty.push(new Bomba(stred, boss.y + boss.vyska, falesnySvet));
      }
      // Za levým okrajem → přeneseme ho nad výchozí místo.
      if (boss.x + boss.sirka < -20) {
        boss.x = BOMBARDIRO.klidX;
        boss.y = -boss.vyska - 40;
        this.faze = 'prisedani';
      }
      return false;
    }

    if (this.faze === 'prisedani') {
      if (boss.letNa(BOMBARDIRO.klidX, BOMBARDIRO.klidY, SCENKY.uvod.rychlostPrisedani, dt)) {
        this.faze = 'jmenovka';
      }
      return false;
    }

    // faze === 'jmenovka': chvíli cvaká čelistmi, pak čeká na klávesu.
    // Sinus dává hodnoty -1 až 1; záporné ořízneme na 0 (zavřeno).
    this.naJmenovce += dt;
    boss.otevreniCelisti = this.naJmenovce < SCENKY.uvod.jmenovka
      ? Math.max(0, Math.sin(this.naJmenovce * 14))
      : 0;
    return false; // konec úvodu určí hráč klávesou (main.js)
  }

  /** Už je vidět výzva "stiskni klávesu"? (main.js pak začne souboj) */
  get cekaNaKlavesu() {
    return this.faze === 'jmenovka' && this.naJmenovce >= SCENKY.uvod.vyzvaPo;
  }

  /** Přeskočení: boss rovnou na výchozí místo a hned jmenovka. */
  preskoc() {
    this.boss.x = BOMBARDIRO.klidX;
    this.boss.y = BOMBARDIRO.klidY;
    this.boss.otevreniCelisti = 0;
    this.efekty = [];
    this.faze = 'jmenovka';
  }

  vykresli(ctx) {
    for (const efekt of this.efekty) {
      efekt.vykresli(ctx);
    }
    if (this.faze === 'jmenovka') {
      // Jmenovka zajede zleva: postup 0 → 1 během prvních 0,15 s.
      vykresliJmenovku(ctx, Math.min(this.naJmenovce / 0.15, 1), this.boss.jmeno,
        this.cekaNaKlavesu ? this.naJmenovce : null);
    }
  }
}

/**
 * Dřevěná cedule se jménem bosse.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} postup – 0 = ještě mimo obrazovku, 1 = na místě
 * @param {string} jmeno – jméno bosse (velkými písmeny)
 * @param {number|null} [vyzva] – čas pro pohupování výzvy "stiskni klávesu";
 *   null = výzvu nekreslit
 */
export function vykresliJmenovku(ctx, postup, jmeno, vyzva = null) {
  const posun = (1 - postup) * -SIRKA_PLATNA; // zajíždí zleva
  const stredY = VYSKA_PLATNA / 2 - 40;
  ctx.save();
  ctx.translate(posun, 0);
  // Šířka cedule podle délky jména (dlouhé jméno = delší prkno).
  ctx.font = 'bold 56px Georgia, serif';
  const sirka = ctx.measureText(jmeno).width + 100;
  vykresliPrkno(ctx, SIRKA_PLATNA / 2, stredY - 55, sirka, 105, jmeno, 56);
  if (vyzva !== null) {
    // Výzva pod cedulí: jen text, zlehka se pohupuje. Tmavý obrys
    // kolem světlých písmen = čitelné v každé aréně.
    const text = preloz('Stiskni libovolnou klávesu pro začátek souboje');
    const y = stredY + 98 + Math.sin(vyzva * 3) * 4;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.strokeText(text, SIRKA_PLATNA / 2, y);
    ctx.fillStyle = BARVY.pozadi;
    ctx.fillText(text, SIRKA_PLATNA / 2, y);
  }
  ctx.restore(); // vrátí posun i zarovnání textu
}

// -------------------------------------------------------------
// Porážka bosse
// -------------------------------------------------------------
// Vždy stejný průběh, ať byl boss poražen kdekoli (ve vzduchu,
// na zemi, u kraje) – hráč pokaždé uvidí totéž:
//   'vzlet'   – boss rychle vyletí doprostřed nahoru, obraz se přiblíží,
//   'spirala' – ve vývrtce se nosem dolů řítí k zemi, hoří a kouří,
//   'vybuch'  – obří exploze, letadlo se rozlomí na dvě půlky, které
//               odletí každá na jinou stranu (rozpad.js),
//   'lezi'    – půlky kouří; Sahur třikrát ťukne pálkou o zem
//               ("tung tung tung") a scénka skončí.
// Na letišti je celou dobu poplach (letiste.js).
// Všechny části mají PEVNOU délku (ne rychlost), proto trvá scénka
// pokaždé stejně dlouho.
export class PorazkaBosse {
  /**
   * @param {import('./bombardiro/bombardiro.js').Bombardiro} boss
   * @param {import('./hrac.js').Hrac} hrac
   */
  constructor(boss, hrac) {
    this.boss = boss;
    this.hrac = hrac;
    this.faze = 'vzlet';
    this.cas = 0;         // čas od začátku právě probíhající části
    this.casKoure = 0;    // odpočet do dalšího obláčku
    this.kour = [];       // obláčky ohně a kouře: {x, y, r, zivot, ohen}
    boss.houpe = false;
    boss.varovani = null;
    boss.otevreniCelisti = 0.6; // tlama dokořán – "au!"

    // Odkud boss startuje (jeho střed) – odtud vzlétne.
    this.startX = boss.x + boss.sirka / 2;
    this.startY = boss.y + boss.vyska / 2;
    this.startNaklon = boss.naklon;
    // Dopadne na polovinu arény, kde NENÍ Sahur (aby nespadl na něj).
    const sahurVlevo = hrac.x + hrac.sirka / 2 < SIRKA_PLATNA / 2;
    this.dopadX = SIRKA_PLATNA / 2 + (sahurVlevo ? 1 : -1) * SCENKY.porazka.odstupDopadu;

    // Sahur: konec kotoulu i blikání, ať je ve scénce pěkně vidět.
    if (hrac.casKotoulu > 0) {
      hrac.casKotoulu = 0;
      hrac.ukonciKotoul();
    }
    hrac.casSwihu = 0;
    hrac.nastavSkrceni(false);
    hrac.vx = 0; // zastaví se – jinak by nohy zůstaly v půlce kroku
    hrac.casNezranitelnosti = 0;
    hrac.zarizeni = null;
  }

  /** Umístí bosse tak, aby jeho STŘED byl v bodě (x, y). */
  postavBosse(x, y) {
    this.boss.x = x - this.boss.sirka / 2;
    this.boss.y = y - this.boss.vyska / 2;
  }

  aktualizuj(dt) {
    const boss = this.boss;
    const hrac = this.hrac;
    const P = SCENKY.porazka;
    boss.cas += dt;
    // Probliknutí po poslední ráně musí doběhnout i tady (boss se teď
    // neaktualizuje sám) – jinak by zůstal celou scénku bílý.
    boss.casZasahu = Math.max(boss.casZasahu - dt, 0);
    this.cas += dt;

    // Sahur doskočí na zem (kdyby zrovna byl ve vzduchu).
    if (hrac.y + hrac.vyska < UROVEN_PODLAHY) {
      hrac.y = Math.min(hrac.y + 900 * dt, UROVEN_PODLAHY - hrac.vyska);
    }
    oslavuj(hrac, this.faze === 'lezi' ? this.cas : null);

    this.aktualizujKour(dt);

    if (this.faze === 'vzlet') {
      // t = 0 → 1 za pevnou dobu; "ease-out" (1 - (1-t)²) = rychlý
      // start a jemné zpomalení na konci.
      const t = Math.min(this.cas / P.vzlet, 1);
      const e = 1 - (1 - t) * (1 - t);
      this.postavBosse(
        this.startX + (SIRKA_PLATNA / 2 - this.startX) * e,
        this.startY + (P.vyskaVzletu - this.startY) * e,
      );
      // Na vrcholu se převáží nosem dolů.
      boss.naklon = this.startNaklon * (1 - e) + (P.nosDolu + 0.15) * t * t * t;
      if (t === 1) {
        this.faze = 'spirala';
        zahraj('vyvrtka');
        this.cas = 0;
      }
      return false;
    }

    if (this.faze === 'spirala') {
      const t = Math.min(this.cas / P.spirala, 1);
      // Osa spirály se posouvá ze středu k místu dopadu, boss kolem ní
      // krouží (sinus) a poloměr kroužení se zmenšuje k nule.
      const osaX = SIRKA_PLATNA / 2 + (this.dopadX - SIRKA_PLATNA / 2) * t;
      const uhel = t * P.otocek * Math.PI * 2;
      const x = osaX + Math.sin(uhel) * P.polomerSpiraly * (1 - t);
      // Dolů zrychleně (t²) – jako by padal.
      const zemY = UROVEN_PODLAHY - 150; // nos se dotkne země
      const y = P.vyskaVzletu + (zemY - P.vyskaVzletu) * t * t;
      this.postavBosse(x, y);
      // Vývrtka: nos míří dolů a letadlo se přitom točí kolem své osy.
      boss.naklon = P.nosDolu + Math.cos(uhel) * 0.15;
      boss.prevaleni = uhel;
      if (t === 1) {
        boss.rozpad = new Rozpad(x, boss.smer, boss.meritko);
        this.kour = [];      // exploze kouř rozmetá…
        this.casKoure = 0.8; // …a půlky začnou kouřit až po ní
        this.faze = 'vybuch';
        zahraj('velkyVybuch', x);
        this.cas = 0;
      }
      return false;
    }

    boss.rozpad.aktualizuj(dt);
    if (this.faze === 'vybuch') {
      if (this.cas >= P.vybuch) {
        this.faze = 'lezi';
        this.cas = 0;
      }
      return false;
    }

    // faze === 'lezi'
    return this.cas >= P.konec + P.dobeh;
  }

  /** Hlavní část dohraná → zbytek (doběh) jde odkliknout (viz main.js). */
  get dohrano() {
    return this.faze === 'lezi' && this.cas >= SCENKY.porazka.konec;
  }

  /**
   * Kouř: nové obláčky z bosse (ve vývrtce od ocasu, po výbuchu z obou půlek); staré
   * stoupají, rostou a mizí. Při pádu jsou čerstvé obláčky žhavé.
   */
  aktualizujKour(dt) {
    const boss = this.boss;
    this.casKoure -= dt;
    if (this.casKoure <= 0) {
      if (boss.rozpad === null) {
        this.casKoure = SCENKY.porazka.kourKazdych / 2;
        this.kour.push({ x: boss.x + boss.sirka / 2, y: boss.y + boss.vyska / 2 - (this.faze === 'spirala' ? 90 : 0), r: 20, zivot: 1, ohen: true });
      } else {
        this.casKoure = SCENKY.porazka.kourKazdych * 3;
        for (const { x, y } of boss.rozpad.ohniska) this.kour.push({ x, y: y - 40, r: 12, zivot: 1, ohen: false });
      }
    }
    for (const oblak of this.kour) {
      oblak.y -= 60 * dt;
      oblak.r += 40 * dt;
      oblak.zivot -= dt; // zmizí za 1 s
    }
    this.kour = this.kour.filter((oblak) => oblak.zivot > 0);
  }

  /**
   * Přiblížení obrazu (kamera) – čte ho main.js při kreslení světa.
   * zoom 1 = normální pohled; x, y = bod, kolem kterého se přibližuje.
   * Přibližuje se během vzletu, drží během spirály a po dopadu
   * se plynule vrátí.
   */
  get kamera() {
    const P = SCENKY.porazka;
    let podil; // 0 = bez přiblížení, 1 = plné přiblížení
    if (this.faze === 'vzlet') podil = Math.min(this.cas / P.vzlet, 1);
    else if (this.faze === 'spirala') podil = 1;
    else if (this.faze === 'vybuch') podil = Math.max(1 - this.cas / P.oddaleni, 0);
    else podil = 0;
    return {
      zoom: 1 + (P.priblizeni - 1) * podil,
      // Střed přiblížení: mezi středem arény a místem dopadu, u země –
      // vidět je spirála i Sahur.
      x: (SIRKA_PLATNA / 2 + this.dopadX) / 2,
      y: UROVEN_PODLAHY - 120,
      otres: this.boss.rozpad === null ? 0 : this.boss.rozpad.otres,
    };
  }

  /**
   * Úhel ťuknutí pálkou (0 = zvednutá, 1 = u země) podle času od dopadu.
   * Každé ťuknutí: pálka jde dolů a zase nahoru (půlvlna sinu).
   */
  get uderPalky() {
    return this.faze === 'lezi' ? uderPalky(this.cas) : 0;
  }

  vykresli(ctx) {
    // Oheň a kouř (poloprůhledné kruhy: žlutá → oranžová → šedá).
    ctx.save();
    for (const oblak of this.kour) {
      ctx.fillStyle = BARVY.kour;
      if (oblak.ohen && oblak.zivot > 0.72) ctx.fillStyle = oblak.zivot > 0.88 ? BARVY.vybuchStred : BARVY.vybuch;
      ctx.globalAlpha = oblak.zivot * 0.6;
      ctx.beginPath();
      ctx.arc(oblak.x, oblak.y, oblak.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    this.vykresliTung(ctx);
  }

  /** Nápis "TUNG!" nad Sahurem po každém ťuknutí. */
  vykresliTung(ctx) {
    if (this.faze !== 'lezi') return;
    vykresliTung(ctx, this.hrac, this.cas);
  }
}

/**
 * Oslava po porážce bosse: nastaví hráči ťuknutí pálkou (Sahur) i čas
 * oslavy (Cappuccino podle něj žongluje). Ťuknutí jsou pro obě postavy
 * stejná – podle nich zní zvuk (tung / cink).
 * @param {number|null} cas – s od začátku oslavy, null = neoslavuje
 */
export function oslavuj(hrac, cas) {
  hrac.tuknuti = cas === null ? 0 : uderPalky(cas);
  hrac.casOslavy = cas;
}

/**
 * Úhel ťuknutí pálkou (0 = zvednutá, 1 = u země) podle času od dopadu
 * bosse. Každé ťuknutí: pálka jde dolů a zase nahoru (půlvlna sinu).
 * @param {number} cas – s od dopadu bosse
 */
export function uderPalky(cas) {
  for (const zacatek of SCENKY.porazka.tuknuti) {
    const t = (cas - zacatek) / SCENKY.porazka.delkaTuknuti; // 0 → 1
    if (t >= 0 && t <= 1) return Math.sin(t * Math.PI);
  }
  return 0;
}

/**
 * Nápis "TUNG!" nad Sahurem po každém ťuknutí.
 * @param {number} cas – s od dopadu bosse
 */
export function vykresliTung(ctx, hrac, cas) {
  if (!hrac.napisOslavy) return; // Cappuccino neťuká, jen žongluje
  SCENKY.porazka.tuknuti.forEach((zacatek, i) => {
    // Nápis se objeví v polovině ťuknutí (pálka je u země)
    // a 0,5 s stoupá a mizí.
    const t = cas - zacatek - SCENKY.porazka.delkaTuknuti / 2;
    if (t < 0 || t > 0.5) return;
    ctx.save();
    ctx.globalAlpha = 1 - t / 0.5;
    ctx.fillStyle = BARVY.text;
    ctx.textAlign = 'center';
    ctx.font = `bold ${28 + i * 6}px Georgia, serif`; // každé TUNG větší
    // Nápis nesmí vylézt z obrazovky (Sahur může stát u zdi).
    const x = Math.min(Math.max(hrac.x + hrac.sirka / 2 + (i - 1) * 50, 70), SIRKA_PLATNA - 70);
    ctx.fillText('TUNG!', x, hrac.y - 38 - t * 60);
    ctx.restore();
  });
}
