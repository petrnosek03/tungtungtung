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

import { SCENKY, BOMBARDIRO, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { Bomba, Vybuch } from './bombardiro/bomba.js';

// -------------------------------------------------------------
// Úvod bosse
// -------------------------------------------------------------
// Celý úvod (první hra):
//   'prelet'    – boss proletí nízko zprava doleva a pustí bombu,
//   'prisedani' – shora sletí na své výchozí místo,
//   'jmenovka'  – cvakne čelistmi a ukáže se jeho jméno.
// Krátký úvod (další pokus): jen 'jmenovka' – boss už je na místě.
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

    if (kratky) {
      this.faze = 'jmenovka';
      this.cas = SCENKY.uvod.jmenovkaKratka;
      this.delkaJmenovky = SCENKY.uvod.jmenovkaKratka;
    } else {
      this.faze = 'prelet';
      boss.x = SIRKA_PLATNA + 40; // začne za pravým okrajem
      boss.y = SCENKY.uvod.vyskaPreletu;
      this.delkaJmenovky = SCENKY.uvod.jmenovka;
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
        this.cas = this.delkaJmenovky;
      }
      return false;
    }

    // faze === 'jmenovka': dvakrát cvakne čelistmi.
    // Sinus dává hodnoty -1 až 1; záporné ořízneme na 0 (zavřeno).
    this.cas = Math.max(this.cas - dt, 0);
    const uplynulo = this.delkaJmenovky - this.cas;
    boss.otevreniCelisti = Math.max(0, Math.sin(uplynulo * 14));
    if (this.cas === 0) {
      boss.otevreniCelisti = 0;
      return true;
    }
    return false;
  }

  /** Přeskočení: boss rovnou na výchozí místo. */
  preskoc() {
    this.boss.x = BOMBARDIRO.klidX;
    this.boss.y = BOMBARDIRO.klidY;
    this.boss.otevreniCelisti = 0;
  }

  vykresli(ctx) {
    for (const efekt of this.efekty) {
      efekt.vykresli(ctx);
    }
    if (this.faze === 'jmenovka') {
      // Jmenovka zajede zleva: postup 0 → 1 během prvních 0,15 s.
      const uplynulo = this.delkaJmenovky - this.cas;
      vykresliJmenovku(ctx, Math.min(uplynulo / 0.15, 1), this.boss.jmeno);
    }
  }
}

/**
 * Pruh přes obrazovku se jménem bosse.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} postup – 0 = ještě mimo obrazovku, 1 = na místě
 * @param {string} jmeno – jméno bosse (velkými písmeny)
 */
export function vykresliJmenovku(ctx, postup, jmeno) {
  const posun = (1 - postup) * -SIRKA_PLATNA; // zajíždí zleva
  const stredY = VYSKA_PLATNA / 2 - 40;
  ctx.save();
  ctx.translate(posun, 0);
  ctx.fillStyle = 'rgba(29, 20, 12, 0.75)';
  ctx.fillRect(0, stredY - 60, SIRKA_PLATNA, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = BARVY.pozadi;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(jmeno, SIRKA_PLATNA / 2, stredY + 15);
  ctx.restore(); // vrátí posun i zarovnání textu
}

// -------------------------------------------------------------
// Porážka bosse
// -------------------------------------------------------------
// Vždy stejný průběh, ať byl boss poražen kdekoli (ve vzduchu,
// na zemi, u kraje) – hráč pokaždé uvidí totéž:
//   'vzlet'   – boss rychle vyletí doprostřed nahoru, obraz se přiblíží,
//   'spirala' – ve třech otočkách se po spirále zřítí k zemi a kouří,
//   'lezi'    – výbuch, obraz se vrátí; Sahur třikrát ťukne pálkou
//               o zem ("tung tung tung") a scénka skončí.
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
    this.kour = [];       // obláčky kouře: {x, y, r, zivot}
    this.efekty = [];     // výbuch při dopadu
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
    hrac.tuknuti = this.uderPalky;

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
      boss.naklon = this.startNaklon * (1 - e);
      if (t === 1) {
        this.faze = 'spirala';
        this.cas = 0;
      }
      return false;
    }

    if (this.faze === 'spirala') {
      const t = Math.min(this.cas / P.spirala, 1);
      // Osa spirály se posouvá ze středu k místu dopadu, boss kolem ní
      // krouží (sinus) a poloměr kroužení se zmenšuje k nule.
      const osaX = SIRKA_PLATNA / 2 + (this.dopadX - SIRKA_PLATNA / 2) * t;
      const uhel = t * P.otocek * Math.PI * 2; // celkem 3 otočky
      const x = osaX + Math.sin(uhel) * P.polomerSpiraly * (1 - t);
      // Dolů zrychleně (t²) – jako by padal.
      const zemY = UROVEN_PODLAHY - 40;
      const y = P.vyskaVzletu + (zemY - P.vyskaVzletu) * t * t;
      this.postavBosse(x, y);
      boss.naklon = uhel; // s každou otočkou se protočí i letadlo
      if (t === 1) {
        boss.naklon = 0.3; // leží nakřivo, nosem k zemi
        this.efekty.push(new Vybuch(x, UROVEN_PODLAHY));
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

  /** Kouř: nové obláčky ze středu bosse; staré stoupají, rostou a mizí. */
  aktualizujKour(dt) {
    const boss = this.boss;
    this.casKoure -= dt;
    if (this.casKoure <= 0) {
      this.casKoure = SCENKY.porazka.kourKazdych;
      this.kour.push({ x: boss.x + boss.sirka / 2, y: boss.y + boss.vyska / 2, r: 14, zivot: 1 });
    }
    for (const oblak of this.kour) {
      oblak.y -= 60 * dt;
      oblak.r += 40 * dt;
      oblak.zivot -= dt; // zmizí za 1 s
    }
    this.kour = this.kour.filter((oblak) => oblak.zivot > 0);
    for (const efekt of this.efekty) {
      efekt.aktualizuj(dt);
    }
    this.efekty = this.efekty.filter((efekt) => efekt.zivy);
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
    else podil = Math.max(1 - this.cas / P.oddaleni, 0);
    return {
      zoom: 1 + (P.priblizeni - 1) * podil,
      // Střed přiblížení: mezi středem arény a místem dopadu, u země –
      // vidět je spirála i Sahur.
      x: (SIRKA_PLATNA / 2 + this.dopadX) / 2,
      y: UROVEN_PODLAHY - 120,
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
    // Kouř (poloprůhledné šedé kruhy).
    ctx.save();
    ctx.fillStyle = BARVY.kour;
    for (const oblak of this.kour) {
      ctx.globalAlpha = oblak.zivot * 0.6;
      ctx.beginPath();
      ctx.arc(oblak.x, oblak.y, oblak.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    for (const efekt of this.efekty) {
      efekt.vykresli(ctx);
    }
    this.vykresliTung(ctx);
  }

  /** Nápis "TUNG!" nad Sahurem po každém ťuknutí. */
  vykresliTung(ctx) {
    if (this.faze !== 'lezi') return;
    vykresliTung(ctx, this.hrac, this.cas);
  }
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
    ctx.fillText('TUNG!', x, hrac.y - 20 - t * 60);
    ctx.restore();
  });
}
