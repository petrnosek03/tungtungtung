// =============================================================
// patapim/scenky.js – úvod a porážka Brr Brr Patapima
// =============================================================
// Stejné rozhraní jako scénky Bombardira (viz ../scenky.js):
//   aktualizuj(dt) → true, když scénka skončila,
//   vykresli(ctx)  → věci navíc (listí, jmenovka, "TUNG!"),
//   kamera         → přiblížení obrazu (nebo undefined).
// =============================================================

import { SCENKY, SCENKY_PATAPIM, PATAPIM, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { vykresliJmenovku, uderPalky, vykresliTung } from '../scenky.js';
import { vykresliListek } from './kresba.js';

const S = SCENKY_PATAPIM;

// -------------------------------------------------------------
// Úvod
// -------------------------------------------------------------
// Celý úvod (poprvé):
//   'pad'      – seskočí shora na své místo (otřes, padá listí),
//   'brrr'     – otřese se (nad hlavou "!!!"),
//   'jmenovka' – jeho jméno přes obrazovku; zůstane, dokud hráč
//                nestiskne libovolnou klávesu (jako u Bombardira).
// Krátký úvod (další pokus): jen 'jmenovka'.
export class UvodPatapima {
  /**
   * @param {import('./patapim.js').Patapim} boss
   * @param {boolean} kratky
   */
  constructor(boss, kratky) {
    this.boss = boss;
    this.listi = [];
    this.otres = 0;
    boss.smer = -1;
    this.naJmenovce = 0; // s – jak dlouho už svítí jméno
    if (kratky) {
      this.faze = 'jmenovka';
    } else {
      this.faze = 'pad';
      boss.x = PATAPIM.startX;
      boss.y = -boss.vyska - 60;
    }
  }

  aktualizuj(dt) {
    const boss = this.boss;
    boss.cas += dt;
    this.otres = Math.max(this.otres - dt, 0);
    aktualizujListi(this.listi, dt);

    if (this.faze === 'pad') {
      boss.y += S.uvod.rychlostPadu * dt;
      if (boss.spodek >= UROVEN_PODLAHY) {
        boss.y = UROVEN_PODLAHY - boss.vyska;
        this.otres = S.uvod.otres;
        this.listi.push(...vytvorListi(14));
        this.faze = 'brrr';
        this.cas = S.uvod.brrr;
        boss.bublina = '!!!';
      }
      return false;
    }

    if (this.faze === 'brrr') {
      this.cas = Math.max(this.cas - dt, 0);
      boss.chveni = 5;
      if (this.cas === 0) {
        boss.chveni = 0;
        boss.bublina = null;
        this.faze = 'jmenovka';
      }
      return false;
    }

    // faze === 'jmenovka': čeká na klávesu (konec úvodu určí main.js).
    this.naJmenovce += dt;
    return false;
  }

  /** Už je vidět výzva "stiskni klávesu"? */
  get cekaNaKlavesu() {
    return this.faze === 'jmenovka' && this.naJmenovce >= SCENKY.uvod.vyzvaPo;
  }

  /** Přeskočení: obr rovnou na místě a hned jmenovka. */
  preskoc() {
    this.boss.postavNa(PATAPIM.startX + PATAPIM.sirka / 2);
    this.boss.postoj();
    this.boss.chveni = 0;
    this.boss.bublina = null;
    this.faze = 'jmenovka';
  }

  /** Bez přiblížení, jen otřes po dopadu (main.js s ním zatřese obrazem). */
  get kamera() {
    return { zoom: 1, x: 0, y: 0, otres: this.otres };
  }

  vykresli(ctx) {
    vykresliListi(ctx, this.listi);
    if (this.faze === 'jmenovka') {
      vykresliJmenovku(ctx, Math.min(this.naJmenovce / 0.15, 1), this.boss.jmeno,
        this.cekaNaKlavesu ? this.naJmenovce : null);
    }
  }
}

// -------------------------------------------------------------
// Porážka
// -------------------------------------------------------------
// Vždy stejný průběh (pevné délky), ať byl poražen kdekoli:
//   'presun' – vrávoravě se postaví doprostřed arény (i ze vzduchu
//              nebo ze země, když ležel),
//   'vratky' – kymácí se, obraz se přiblíží,
//   'pad'    – padne jako podťatý strom na stranu, kde není Sahur,
//   'lezi'   – otřes, prach a listí; Sahur třikrát ťukne pálkou.
export class PorazkaPatapima {
  /**
   * @param {import('./patapim.js').Patapim} boss
   * @param {import('../hrac.js').Hrac} hrac
   */
  constructor(boss, hrac) {
    this.boss = boss;
    this.hrac = hrac;
    this.faze = 'presun';
    this.cas = 0;
    this.listi = [];
    this.prach = [];
    this.otres = 0;

    this.startX = boss.stredX;
    this.startSpodek = boss.spodek;
    this.startNaklon = boss.naklon;
    this.startMezera = boss.mezera;
    boss.postoj();
    boss.naklon = this.startNaklon;
    boss.omameny = true;
    // Padne na stranu, kde Sahur NENÍ.
    const sahurVlevo = hrac.x + hrac.sirka / 2 < SIRKA_PLATNA / 2;
    this.strana = sahurVlevo ? 1 : -1;
    boss.smer = -this.strana; // kouká na Sahura → padne na záda

    // Sahur: konec kotoulu, blikání a zařízení – ať je ve scénce vidět.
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

  aktualizuj(dt) {
    const boss = this.boss;
    const hrac = this.hrac;
    boss.cas += dt;
    boss.casZasahu = Math.max(boss.casZasahu - dt, 0);
    this.cas += dt;
    this.otres = Math.max(this.otres - dt, 0);
    aktualizujListi(this.listi, dt);
    for (const oblak of this.prach) {
      oblak.r += 50 * dt;
      oblak.zivot -= dt;
    }
    this.prach = this.prach.filter((oblak) => oblak.zivot > 0);

    // Sahur doskočí na zem (kdyby zrovna byl ve vzduchu).
    if (hrac.y + hrac.vyska < UROVEN_PODLAHY) {
      hrac.y = Math.min(hrac.y + 900 * dt, UROVEN_PODLAHY - hrac.vyska);
    }
    hrac.tuknuti = this.faze === 'lezi' ? uderPalky(this.cas) : 0;

    if (this.faze === 'presun') {
      // Plynule doprostřed na zem a narovnat se (ease-out).
      const t = Math.min(this.cas / S.porazka.presun, 1);
      const e = 1 - (1 - t) * (1 - t);
      const stred = this.startX + (SIRKA_PLATNA / 2 - this.startX) * e;
      const spodek = this.startSpodek + (UROVEN_PODLAHY - this.startSpodek) * e;
      boss.x = stred - boss.sirka / 2;
      boss.y = spodek - boss.vyska;
      boss.naklon = this.startNaklon * (1 - e);
      boss.mezera = this.startMezera + (PATAPIM.mezeraChodidel - this.startMezera) * e;
      if (t === 1) {
        this.faze = 'vratky';
        this.cas = 0;
      }
      return false;
    }

    if (this.faze === 'vratky') {
      // Kymácení: sinus, který se zvětšuje.
      const t = this.cas / S.porazka.vratky;
      boss.naklon = Math.sin(t * Math.PI * 3) * 0.1 * (0.5 + t);
      if (t >= 1) {
        this.faze = 'pad';
        this.cas = 0;
        this.naklonPredPadem = boss.naklon;
      }
      return false;
    }

    if (this.faze === 'pad') {
      // Padá jako strom: pomalu a pak čím dál rychleji (t³).
      const t = Math.min(this.cas / S.porazka.pad, 1);
      const cil = this.strana * Math.PI / 2;
      boss.naklon = this.naklonPredPadem + (cil - this.naklonPredPadem) * t * t * t;
      if (t === 1) {
        boss.lezi = true;
        this.otres = S.porazka.otres;
        this.listi.push(...vytvorListi(20));
        // Prach podél celého ležícího těla.
        for (let i = 0; i <= 6; i++) {
          this.prach.push({ x: boss.stredX + this.strana * i * 70, y: UROVEN_PODLAHY - 10, r: 20, zivot: 0.8 });
        }
        this.faze = 'lezi';
        this.cas = 0;
      }
      return false;
    }

    // faze === 'lezi'
    return this.cas >= S.porazka.konec + SCENKY.porazka.dobeh;
  }

  /** Hlavní část dohraná → zbytek (doběh) jde odkliknout (viz main.js). */
  get dohrano() {
    return this.faze === 'lezi' && this.cas >= S.porazka.konec;
  }

  /** Přiblížení během vrávorání a pádu, po dopadu návrat (+ otřes). */
  get kamera() {
    const P = S.porazka;
    let podil;
    if (this.faze === 'presun') podil = Math.min(this.cas / P.presun, 1);
    else if (this.faze === 'lezi') podil = Math.max(1 - this.cas / P.oddaleni, 0);
    else podil = 1;
    return {
      zoom: 1 + (P.priblizeni - 1) * podil,
      x: SIRKA_PLATNA / 2 + this.strana * 150,
      y: UROVEN_PODLAHY - 150,
      otres: this.otres,
    };
  }

  vykresli(ctx) {
    ctx.save();
    ctx.fillStyle = BARVY.kour;
    for (const oblak of this.prach) {
      ctx.globalAlpha = oblak.zivot * 0.7;
      ctx.beginPath();
      ctx.arc(oblak.x, oblak.y, oblak.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    vykresliListi(ctx, this.listi);
    if (this.faze === 'lezi') {
      vykresliTung(ctx, this.hrac, this.cas);
    }
  }
}

// -------------------------------------------------------------
// Padající listí (po dopadu obra)
// -------------------------------------------------------------

/** Vytvoří lístky nahoře v korunách stromů. */
function vytvorListi(pocet) {
  const listi = [];
  for (let i = 0; i < pocet; i++) {
    listi.push({
      x: Math.random() * SIRKA_PLATNA,
      y: 20 + Math.random() * 60,
      faze: Math.random() * Math.PI * 2,
      zivot: 1.6,
    });
  }
  return listi;
}

function aktualizujListi(listi, dt) {
  for (const list of listi) {
    list.y += 160 * dt;
    list.faze += 4 * dt;
    list.x += Math.sin(list.faze) * 60 * dt; // houpe se ze strany na stranu
    list.zivot -= dt;
  }
  // Mrtvé lístky odstraníme přímo ze seznamu (splice), aby se změna
  // projevila i tam, kde na seznam ukazuje scénka.
  for (let i = listi.length - 1; i >= 0; i--) {
    if (listi[i].zivot <= 0) listi.splice(i, 1);
  }
}

function vykresliListi(ctx, listi) {
  ctx.save();
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 1.5;
  for (const list of listi) {
    ctx.globalAlpha = Math.min(list.zivot, 1);
    vykresliListek(ctx, list.x, list.y, Math.sin(list.faze), BARVY.mechSvetly);
  }
  ctx.restore();
}
