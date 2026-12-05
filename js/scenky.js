// =============================================================
// scenky.js – krátké scénky: úvod bosse a jeho porážka
// =============================================================
// Scénka je "režisér": sama hýbe bossem i Sahurem podle pevného
// scénáře. Souboj mezitím stojí (neběží čas, boss neútočí,
// nic nezraňuje). Obě scénky mají stejné rozhraní:
//   aktualizuj(dt) → true, když scénka skončila,
//   vykresli(ctx)  → kreslí věci navíc (bombu, kouř, jmenovku…).
// Boss a Sahur se kreslí normálně v main.js.
//
// Scénky jsou schválně krátké (asi 2 s) a jde je přeskočit –
// hra má zůstat svižná i při desátém pokusu.
// =============================================================

import { SCENKY, BOMBARDINO, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { Bomba, Vybuch } from './bombardino/bomba.js';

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
   * @param {import('./bombardino/bombardino.js').Bombardino} boss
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
        boss.x = BOMBARDINO.klidX;
        boss.y = -boss.vyska - 40;
        this.faze = 'prisedani';
      }
      return false;
    }

    if (this.faze === 'prisedani') {
      if (boss.letNa(BOMBARDINO.klidX, BOMBARDINO.klidY, SCENKY.uvod.rychlostPrisedani, dt)) {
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
    this.boss.x = BOMBARDINO.klidX;
    this.boss.y = BOMBARDINO.klidY;
    this.boss.otevreniCelisti = 0;
  }

  vykresli(ctx) {
    for (const efekt of this.efekty) {
      efekt.vykresli(ctx);
    }
    if (this.faze === 'jmenovka') {
      // Jmenovka zajede zleva: postup 0 → 1 během prvních 0,15 s.
      const uplynulo = this.delkaJmenovky - this.cas;
      vykresliJmenovku(ctx, Math.min(uplynulo / 0.15, 1));
    }
  }
}

/**
 * Pruh přes obrazovku se jménem bosse.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} postup – 0 = ještě mimo obrazovku, 1 = na místě
 */
function vykresliJmenovku(ctx, postup) {
  const posun = (1 - postup) * -SIRKA_PLATNA; // zajíždí zleva
  const stredY = VYSKA_PLATNA / 2 - 40;
  ctx.save();
  ctx.translate(posun, 0);
  ctx.fillStyle = 'rgba(29, 20, 12, 0.75)';
  ctx.fillRect(0, stredY - 60, SIRKA_PLATNA, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = BARVY.pozadi;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(SCENKY.jmenoBosse, SIRKA_PLATNA / 2, stredY + 4);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(SCENKY.podtitulBosse, SIRKA_PLATNA / 2, stredY + 38);
  ctx.restore(); // vrátí posun i zarovnání textu
}

// -------------------------------------------------------------
// Porážka bosse
// -------------------------------------------------------------
//   'pad'  – boss se roztočí a ve spirále padá, za ním se kouří,
//   'lezi' – po dopadu výbuch; leží a kouří, Sahur třikrát ťukne
//            pálkou o zem ("tung tung tung") a scénka skončí.
export class PorazkaBosse {
  /**
   * @param {import('./bombardino/bombardino.js').Bombardino} boss
   * @param {import('./hrac.js').Hrac} hrac
   */
  constructor(boss, hrac) {
    this.boss = boss;
    this.hrac = hrac;
    this.faze = 'pad';
    this.vy = 0;          // rychlost pádu bosse
    this.cas = 0;         // čas od dopadu
    this.casKoure = 0;    // odpočet do dalšího obláčku
    this.kour = [];       // obláčky kouře: {x, y, r, zivot}
    this.efekty = [];     // výbuch při dopadu
    boss.houpe = false;
    boss.varovani = null;
    boss.otevreniCelisti = 0.6; // tlama dokořán – "au!"

    // Sahur: konec kotoulu i blikání, ať je ve scénce pěkně vidět.
    if (hrac.casKotoulu > 0) {
      hrac.casKotoulu = 0;
      hrac.ukonciKotoul();
    }
    hrac.nastavSkrceni(false);
    hrac.casNezranitelnosti = 0;
    hrac.maRaketu = false;
  }

  aktualizuj(dt) {
    const boss = this.boss;
    const hrac = this.hrac;
    boss.cas += dt;
    // Probliknutí po poslední ráně musí doběhnout i tady (boss se teď
    // neaktualizuje sám) – jinak by zůstal celou scénku bílý.
    boss.casZasahu = Math.max(boss.casZasahu - dt, 0);

    // Sahur doskočí na zem (kdyby zrovna byl ve vzduchu).
    if (hrac.y + hrac.vyska < UROVEN_PODLAHY) {
      hrac.y = Math.min(hrac.y + 900 * dt, UROVEN_PODLAHY - hrac.vyska);
    }

    // Kouř: nové obláčky ze středu bosse; staré rostou a mizí.
    this.casKoure -= dt;
    if (this.casKoure <= 0) {
      this.casKoure = SCENKY.porazka.kourKazdych;
      this.kour.push({ x: boss.x + boss.sirka / 2, y: boss.y + boss.vyska / 2, r: 14, zivot: 1 });
    }
    for (const oblak of this.kour) {
      oblak.y -= 60 * dt;    // stoupá
      oblak.r += 40 * dt;    // roste
      oblak.zivot -= dt;     // mizí (za 1 s)
    }
    this.kour = this.kour.filter((oblak) => oblak.zivot > 0);

    for (const efekt of this.efekty) {
      efekt.aktualizuj(dt);
    }
    this.efekty = this.efekty.filter((efekt) => efekt.zivy);

    if (this.faze === 'pad') {
      // Padá čím dál rychleji (gravitace) a točí se.
      this.vy += SCENKY.porazka.gravitace * dt;
      boss.y += this.vy * dt;
      boss.naklon += SCENKY.porazka.rotace * dt;
      // Celý na obrazovce: kdyby byl u kraje, posune se dovnitř.
      const min = 40;
      const max = SIRKA_PLATNA - boss.sirka - 40;
      boss.x = Math.min(Math.max(boss.x, min), max);

      // Dopad: střed letadla kousek nad zemí.
      const stredY = boss.y + boss.vyska / 2;
      if (stredY >= UROVEN_PODLAHY - 40) {
        boss.y = UROVEN_PODLAHY - 40 - boss.vyska / 2;
        boss.naklon = 0.3; // leží nakřivo, nosem k zemi
        this.efekty.push(new Vybuch(boss.x + boss.sirka / 2, UROVEN_PODLAHY));
        this.faze = 'lezi';
      }
      return false;
    }

    // faze === 'lezi'
    this.cas += dt;
    return this.cas >= SCENKY.porazka.konec;
  }

  /**
   * Úhel pálky (0 = zvednutá, 1 = ťuknutí o zem) podle času od dopadu.
   * Každé ťuknutí: pálka jde dolů a zase nahoru (půlvlna sinu).
   */
  get uderPalky() {
    if (this.faze !== 'lezi') return 0;
    for (const zacatek of SCENKY.porazka.tuknuti) {
      const t = (this.cas - zacatek) / SCENKY.porazka.delkaTuknuti; // 0 → 1
      if (t >= 0 && t <= 1) return Math.sin(t * Math.PI);
    }
    return 0;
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

    this.vykresliPalku(ctx);
    this.vykresliTung(ctx);
  }

  /** Pálka v ruce Sahura: zvednutá šikmo, při ťuknutí sklopená k zemi. */
  vykresliPalku(ctx) {
    const hrac = this.hrac;
    const rukaX = hrac.x + hrac.sirka / 2 + hrac.smer * 14;
    const rukaY = hrac.y + 40;
    // Úhel od svislice: zvednutá = 0,5 rad dozadu, ťuknutí = 2 rad dopředu.
    const uhel = (-0.5 + this.uderPalky * 2.5) * hrac.smer;
    ctx.save();
    ctx.translate(rukaX, rukaY);
    ctx.rotate(uhel);
    ctx.fillStyle = BARVY.palka;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Pálka míří "nahoru" (záporné y); dole tenká rukojeť, nahoře širší.
    ctx.moveTo(-3, 0);
    ctx.lineTo(-7, -48);
    ctx.lineTo(7, -48);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Nápis "TUNG!" nad Sahurem po každém ťuknutí. */
  vykresliTung(ctx) {
    if (this.faze !== 'lezi') return;
    const hrac = this.hrac;
    SCENKY.porazka.tuknuti.forEach((zacatek, i) => {
      // Nápis se objeví v polovině ťuknutí (pálka je u země)
      // a 0,5 s stoupá a mizí.
      const t = this.cas - zacatek - SCENKY.porazka.delkaTuknuti / 2;
      if (t < 0 || t > 0.5) return;
      ctx.save();
      ctx.globalAlpha = 1 - t / 0.5;
      ctx.fillStyle = BARVY.text;
      ctx.textAlign = 'center';
      ctx.font = `bold ${28 + i * 6}px Georgia, serif`; // každé TUNG větší
      ctx.fillText('TUNG!', hrac.x + hrac.sirka / 2 + (i - 1) * 50, hrac.y - 20 - t * 60);
      ctx.restore();
    });
  }
}
