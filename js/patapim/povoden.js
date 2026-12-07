// =============================================================
// povoden.js – útok "povodeň": voda zaplaví arénu, zachrání kmeny
// =============================================================
// Průběh:
//   'dupnuti'   – obr dvakrát dupne a ze stromů spadnou kmeny,
//   'predVodou' – potok vpravo se vzdouvá (varování),
//   'voda'      – od potoka se arénou přežene voda. Voda zraňuje –
//                 je potřeba stát na kmeni (na kterémkoli – všechny
//                 vydrží). Kmeny plavou s proudem doleva.
//                 Pak voda opadne a kmeny zmizí.
// Celou dobu obra chrání vodní bublina – nejde zranit (patapim.js).
// Kmeny jsou pohyblivé plošiny (Plosina) – Sahur na nich stojí
// a plave s nimi (viz svet.js).
// =============================================================

import { POVODEN, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { prekryvaji } from '../kolize.js';
import { Plosina } from '../plosina.js';

export class Povoden {
  constructor() {
    this.faze = 'dupnuti';
    this.cas = 0;
    this.kmeny = [];
    this.voda = null;
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss, svet) {
    this.cas = POVODEN.dupnuti;
    // Kmeny rovnoměrně po té části arény, kde obr nestojí.
    const pocet = POVODEN.pocetKmenu[boss.vztek];
    const sirka = POVODEN.sirkaKmene;
    // Volné úseky podlahy: vlevo a vpravo od CELÉHO těla obra (ne jen
    // od chodidel – jinak kmen padne za obra). Vpravo navíc vynecháme
    // pás u potoka (POVODEN.odPotoka): tam voda dorazí hned a na kmen
    // by se nedalo včas doskočit.
    const pravyKraj = SIRKA_PLATNA - POVODEN.odPotoka;
    const useky = [
      [40, Math.min(boss.x - 40, pravyKraj)],
      [boss.x + boss.sirka + 40, pravyKraj],
    ].filter(([od, do_]) => do_ - od >= sirka);
    const celkem = useky.reduce((soucet, [od, do_]) => soucet + (do_ - od - sirka), 0);
    // Kmeny rozmístíme po "slepených" volných úsecích rovnoměrně.
    for (let i = 0; i < pocet; i++) {
      let misto = pocet === 1 ? celkem / 2 : (celkem * i) / (pocet - 1);
      for (const [od, do_] of useky) {
        const delka = do_ - od - sirka;
        if (misto <= delka + 0.001) {
          const kmen = new Kmen(od + misto, sirka, POVODEN.proud[boss.vztek]);
          this.kmeny.push(kmen);
          svet.plosiny.push(kmen);
          break;
        }
        misto -= delka;
      }
    }
  }

  aktualizuj(dt, boss, svet) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'dupnuti') {
      // Dvě dupnutí: nejdřív jedna noha, pak druhá.
      const postup = 1 - this.cas / POVODEN.dupnuti; // 0 → 1
      const strana = postup < 0.5 ? -1 : 1;
      const vlna = Math.sin((postup % 0.5) * 2 * Math.PI); // 0 → 1 → 0
      boss.zvednutiNohy = { strana, vyska: vlna * 60, posun: 0 };
      if (postup >= 0.5 && !this.prvniDupnuti) {
        this.prvniDupnuti = true;
        svet.otres = 0.2;
      }
      if (this.cas === 0) {
        boss.zvednutiNohy = null;
        svet.otres = 0.25;
        this.faze = 'predVodou';
        this.cas = POVODEN.predVodou;
        this.voda = new Voda(boss.vztek, this.kmeny);
        svet.strelyBosse.push(this.voda);
        for (const kmen of this.kmeny) {
          kmen.voda = this.voda;
        }
      }
      return false;
    }

    if (this.faze === 'predVodou') {
      if (this.cas === 0) {
        this.faze = 'voda';
        this.voda.vyraz();
      }
      return false;
    }

    // faze === 'voda': hotovo, až voda opadne a kmeny zmizí.
    return !this.voda.zivy && this.kmeny.every((kmen) => !kmen.zivy);
  }
}

/**
 * Voda: čelo vlny jede od pravé zdi doleva, za ním je zaplaveno.
 * Zraňuje každého, kdo je ve vodě – kromě Sahura na plovoucím kmeni.
 */
export class Voda {
  constructor(vztek, kmeny) {
    this.kmeny = kmeny;
    this.faze = 'vzdouvani'; // potok se vzdouvá (jen kresba)
    this.celo = SIRKA_PLATNA; // x levého okraje vody
    this.hladina = 0;         // px nad podlahou
    this.cas = 0;             // s od vyražení
    this.trvani = POVODEN.trvani[vztek];
    this.casOdtoku = 0;
    this.casVzdouvani = 0;    // pro vlnění potoka před vyražením
    this.zivy = true;
    this.skodi = false;
  }

  /** y hladiny. */
  get hladinaY() {
    return UROVEN_PODLAHY - this.hladina;
  }

  get hitbox() {
    return { x: this.celo, y: this.hladinaY, sirka: SIRKA_PLATNA - this.celo, vyska: this.hladina };
  }

  /** Voda vyrazí z potoka. */
  vyraz() {
    this.faze = 'prival';
    this.hladina = POVODEN.hladina;
  }

  /** Je místo x už zaplavené? */
  zaplavilo(x) {
    return this.faze !== 'vzdouvani' && x >= this.celo;
  }

  /**
   * Zraní voda Sahura? Ano, když je v ní – ale ne, když stojí na
   * kmeni (i když kmen zrovna vyplouvá nahoru) nebo na něj právě
   * dopadá shora.
   */
  zasahuje(hrac) {
    const naKmeni = hrac.podlozka instanceof Kmen;
    const dopadaNaKmen = this.kmeny.some((kmen) => hrac.x < kmen.x + kmen.sirka
      && hrac.x + hrac.sirka > kmen.x && hrac.y + hrac.vyska <= kmen.y + kmen.vyska / 2);
    return !naKmeni && !dopadaNaKmen && prekryvaji(this.hitbox, hrac);
  }

  aktualizuj(dt) {
    if (this.faze === 'vzdouvani') {
      this.casVzdouvani += dt;
      return;
    }
    this.cas += dt;
    if (this.faze === 'prival') {
      this.celo = Math.max(0, this.celo - POVODEN.rychlostCela * dt);
      if (this.cas >= this.trvani) {
        this.faze = 'odtok';
        this.casOdtoku = POVODEN.odtok;
      }
    } else {
      // Odtok: hladina klesá k nule.
      this.casOdtoku = odectiCas(this.casOdtoku, dt);
      this.hladina = POVODEN.hladina * (this.casOdtoku / POVODEN.odtok);
      if (this.casOdtoku === 0) {
        this.zivy = false;
      }
    }
    // Zraňuje, dokud je aspoň trochu hluboko.
    this.skodi = this.hladina > 12;
  }

  vykresli(ctx) {
    ctx.save();
    if (this.faze === 'vzdouvani') {
      // Potok u pravé zdi se vzdouvá: vlnící se hrb vody.
      const vyska = 20 + this.casVzdouvani * 30 + Math.abs(Math.sin(this.casVzdouvani * 16)) * 14;
      ctx.fillStyle = BARVY.voda;
      ctx.beginPath();
      ctx.ellipse(SIRKA_PLATNA, UROVEN_PODLAHY, 140, vyska, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const y = this.hladinaY;
    // Čelo vody není useknuté svisle: na délce "sraz" se hladina
    // vlnitě svažuje až k zemi (u zdi se sraz zkrátí na nulu).
    const sraz = Math.min(70, this.celo);
    const vrchCela = this.celo + sraz;
    const vlnka = (x) => Math.sin(x / 30 + this.cas * 8) * 3;
    // Body svahu čela: od země (t = 0) nahoru k hladině (t = 1).
    // Výška roste jako vyhlazená křivka (smoothstep) a navíc se vlní –
    // vlnění je nejsilnější uprostřed svahu, na koncích nulové.
    const svah = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const plynule = t * t * (3 - 2 * t);
      const vlneni = Math.sin(t * Math.PI * 3 - this.cas * 10) * 5 * Math.sin(t * Math.PI);
      svah.push([this.celo + sraz * t, UROVEN_PODLAHY - this.hladina * plynule + vlneni]);
    }
    svah[10][1] = y + vlnka(vrchCela);
    // Tělo vody: svah čela, pak hladina doprava, dolů a po zemi zpátky.
    ctx.fillStyle = BARVY.voda;
    ctx.beginPath();
    ctx.moveTo(this.celo, UROVEN_PODLAHY);
    for (const [x, yy] of svah) ctx.lineTo(x, yy);
    for (let x = vrchCela; x <= SIRKA_PLATNA; x += 20) ctx.lineTo(x, y + vlnka(x));
    ctx.lineTo(SIRKA_PLATNA, y + vlnka(SIRKA_PLATNA));
    ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY);
    ctx.closePath();
    ctx.fill();
    // Světlý okraj: po svahu čela a dál po hladině (pěna).
    ctx.strokeStyle = BARVY.vodaOkraj;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [x, yy] of svah) ctx.lineTo(x, yy);
    for (let x = vrchCela; x <= SIRKA_PLATNA; x += 20) ctx.lineTo(x, y + vlnka(x));
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Kmen: spadne ze stromu na zem, voda ho zvedne a nese doleva.
 */
export class Kmen extends Plosina {
  /**
   * @param {number} x – levý okraj
   * @param {number} sirka
   * @param {number} proud – px/s, jak rychle ho voda nese doleva
   */
  constructor(x, sirka, proud) {
    super(x, -POVODEN.tloustkaKmene - 20, sirka);
    this.vyska = POVODEN.tloustkaKmene;
    this.proud = proud;
    this.pada = true;
    this.voda = null;          // nastaví Povoden, až vznikne voda
    this.mizeni = 0;           // po opadnutí vody chvíli leží, pak zmizí
  }

  /** Na zemi: horní hrana kmene, když leží na podlaze. */
  get yNaZemi() {
    return UROVEN_PODLAHY - this.vyska;
  }

  aktualizuj(dt) {
    if (this.pada) {
      // Pád ze stromu.
      const krok = Math.min(1400 * dt, this.yNaZemi - this.y);
      this.posun(0, krok);
      this.pada = this.y < this.yNaZemi;
      return;
    }
    const voda = this.voda;
    if (voda === null || !voda.zaplavilo(this.x + this.sirka)) return;

    if (!voda.zivy) {
      // Voda je pryč → kmen chvíli leží a zmizí.
      this.mizeni += dt;
      this.zivy = this.mizeni < 0.1;
      return;
    }
    // Kmen plave napůl ponořený: horní hrana kousek nad hladinou.
    // (Když voda opadá, klesá s ní – ale ne pod zem.)
    const cilY = Math.min(voda.hladinaY - this.vyska / 2, this.yNaZemi);
    const dy = Math.max(-500 * dt, Math.min(300 * dt, cilY - this.y));
    // Proud nese kmen doleva (dokud nenarazí na zeď a dokud plave).
    const plave = voda.faze === 'prival' && this.y < this.yNaZemi - 2;
    const dx = plave ? -Math.min(this.proud * dt, this.x) : 0;
    this.posun(dx, dy);
  }

  vykresli(ctx) {
    ctx.save();
    // Kmen: hnědý zaoblený obdélník, na čele letokruhy.
    ctx.fillStyle = BARVY.kmen;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.sirka, this.vyska, this.vyska / 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(this.x + this.vyska / 2, this.y + this.vyska / 2, this.vyska / 4, this.vyska / 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Kůra: pár čárek.
    ctx.beginPath();
    for (let x = this.x + 30; x < this.x + this.sirka - 15; x += 28) {
      ctx.moveTo(x, this.y + 6);
      ctx.lineTo(x + 12, this.y + 8);
    }
    ctx.stroke();
    ctx.restore();
  }
}
