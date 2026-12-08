// =============================================================
// stremhlav.js – útok "střemhlav": pád z výšky na Sahura
// =============================================================
// Průběh útoku (proměnná "faze"):
//   'nastup' – boss přeletí nad Sahura do výšky pro míření
//              (je-li mimo obrazovku, objeví se rovnou nad ním),
//   'mireni' – náhodně dlouho se posouvá za Sahurem (míří kousek
//              před něj, kam běží); na zemi pod ním je značka,
//              kam dopadne,
//   'zamek'  – zastaví se, nakloní a značka ztmavne → teď spadne,
//   'pad'    – střemhlav dolů; kdo je pod ním, dostane zásah,
//   'naZemi' – chvíli leží na zemi (snadný cíl);
//              od poloviny životů pošle do stran rázové vlny (přeskočit),
//   'vzlet'  – vzlétne zpátky nahoru; pak buď další pád, nebo konec.
// =============================================================

import { STREMHLAV, HRAC, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

export class Stremhlav {
  constructor() {
    this.faze = 'nastup';
    this.cas = 0;          // časovač právě probíhající fáze
    this.zbyvaPadu = 0;    // kolik pádů ještě udělá
    this.znacka = null;    // značka dopadu na zemi
  }

  /** @param {import('./bombardiro.js').Bombardiro} boss */
  zacni(boss) {
    this.zbyvaPadu = STREMHLAV.pocetPadu[boss.vztek];
  }

  /**
   * Kam (x levého okraje) by boss chtěl, aby dopadl přímo na Sahura.
   * Omezíme to tak, aby nevyletěl z arény (u zdi zbude "odZdi" px).
   * @param {number} predstih – míří tam, kde bude Sahur za tolik sekund
   */
  cilX(boss, hrac, predstih = 0) {
    // Rychlost Sahura omezíme na rychlost chůze: kotoul je rychlý,
    // ale krátký – kdyby boss počítal s ním, mířil by moc daleko.
    const rychlost = Math.max(-HRAC.rychlostChuze, Math.min(HRAC.rychlostChuze, hrac.vx));
    const x = hrac.x + hrac.sirka / 2 + rychlost * predstih - boss.sirka / 2;
    const min = STREMHLAV.odZdi;
    const max = SIRKA_PLATNA - boss.sirka - STREMHLAV.odZdi;
    return Math.min(Math.max(x, min), max);
  }

  /**
   * Jeden krok útoku.
   * @returns {boolean} true = útok skončil
   */
  aktualizuj(dt, boss, svet, hrac) {
    // Boss se dívá na Sahura (kromě pádu – tam už je "zamčený").
    if (this.faze !== 'pad' && this.faze !== 'zamek') {
      boss.smer = hrac.x + hrac.sirka / 2 < boss.x + boss.sirka / 2 ? -1 : 1;
    }

    if (this.faze === 'nastup') {
      const mimo = boss.x + boss.sirka < 0 || boss.x > SIRKA_PLATNA || boss.y + boss.vyska < 0;
      if (mimo) {
        boss.x = this.cilX(boss, hrac);
        boss.y = -boss.vyska - 40;
      }
      if (boss.letNa(this.cilX(boss, hrac), STREMHLAV.vyskaMireni, STREMHLAV.rychlostNastupu, dt)) {
        this.zacniMireni(boss, svet);
      }
      return false;
    }

    if (this.faze === 'mireni') {
      // Posun za Sahurem omezenou rychlostí – boss ho "dohání".
      const rozdil = this.cilX(boss, hrac, STREMHLAV.predstihMireni) - boss.x;
      const krok = STREMHLAV.rychlostSledovani * dt;
      boss.x += Math.max(-krok, Math.min(krok, rozdil));
      this.znacka.x = boss.x + boss.sirka / 2;

      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'zamek';
        this.cas = STREMHLAV.casZamku;
        this.znacka.zamcena = true;
        boss.houpe = false;
        boss.naklon = 0.3; // nakloní se – chystá se k pádu
        zahraj('kvileni', this.znacka.x);
      }
      return false;
    }

    if (this.faze === 'zamek') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'pad';
        boss.naklon = 0.9; // nosem dolů
      }
      return false;
    }

    if (this.faze === 'pad') {
      boss.y += STREMHLAV.rychlostPadu * dt;
      const naZemi = UROVEN_PODLAHY - boss.vyska;
      if (boss.y >= naZemi) {
        boss.y = naZemi;
        boss.naklon = 0;
        svet.otres = 0.25; // zem se zatřese
        zahraj('dopad', this.znacka.x);
        this.znacka.zivy = false;
        this.faze = 'naZemi';
        this.cas = STREMHLAV.casNaZemi[boss.vztek];
        // Rázové vlny do obou stran – jen v zuřivosti.
        // Vznikají UVNITŘ bosse (u jeho okrajů), takže hráče, který
        // stojí těsně vedle, nezasáhnou hned – nejdřív se musí rozjet.
        if (boss.zurivy) {
          zahraj('razovaVlna', this.znacka.x);
          const pul = STREMHLAV.vlna.sirka / 2;
          svet.strelyBosse.push(new RazovaVlna(boss.x + pul, -1));
          svet.strelyBosse.push(new RazovaVlna(boss.x + boss.sirka - pul, 1));
        }
      }
      return false;
    }

    if (this.faze === 'naZemi') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'vzlet';
      }
      return false;
    }

    // faze === 'vzlet'
    if (boss.letNa(boss.x, STREMHLAV.vyskaMireni, STREMHLAV.rychlostVzletu, dt)) {
      this.zbyvaPadu -= 1;
      if (this.zbyvaPadu > 0) {
        this.zacniMireni(boss, svet);
        return false;
      }
      boss.houpe = true;
      return true;
    }
    return false;
  }

  /** Začne míření: časovač a nová značka dopadu na zemi. */
  zacniMireni(boss, svet) {
    this.faze = 'mireni';
    // Náhodná délka míření mezi casMireni[0] a casMireni[1].
    const [od, do_] = STREMHLAV.casMireni;
    this.cas = od + boss.nahoda() * (do_ - od);
    boss.houpe = true;
    this.znacka = new ZnackaDopadu(boss.x + boss.sirka / 2, boss.sirka);
    svet.strelyBosse.push(this.znacka);
    zahraj('mireni', this.znacka.x);
  }
}

/**
 * Značka na zemi: kam boss dopadne. Jen varování – nezraňuje.
 * Během míření se posouvá s bossem, po "zámku" ztmavne.
 */
export class ZnackaDopadu {
  constructor(x, sirka) {
    this.x = x;            // střed
    this.sirka = sirka;
    this.zamcena = false;
    this.zivy = true;
    this.skodi = false;
    this.jeZnacka = true; // při sestřelení bosse se značky mažou
  }

  get hitbox() {
    return { x: this.x, y: UROVEN_PODLAHY, sirka: 0, vyska: 0 };
  }

  aktualizuj() {}

  vykresli(ctx) {
    const polosirka = this.sirka / 2;
    ctx.save();
    ctx.strokeStyle = BARVY.znacka;
    ctx.fillStyle = BARVY.znacka;
    ctx.lineWidth = 4;
    // Zamčená značka je sytá a plná, mířící jen poloprůhledná a přerušovaná.
    ctx.globalAlpha = this.zamcena ? 0.45 : 0.15;
    ctx.beginPath();
    ctx.ellipse(this.x, UROVEN_PODLAHY, polosirka, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = this.zamcena ? 1 : 0.7;
    ctx.setLineDash(this.zamcena ? [] : [12, 8]);
    ctx.stroke();
    // Svislé čárky na krajích – kam až boss dosáhne.
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const kraj of [this.x - polosirka, this.x + polosirka]) {
      ctx.moveTo(kraj, UROVEN_PODLAHY);
      ctx.lineTo(kraj, UROVEN_PODLAHY - (this.zamcena ? 60 : 30));
    }
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Vlna po dopadu (Patapim ji má z bahna): nízký val, který jede po zemi
 * od bosse pryč. Chvíli (zpozdeni) jen naznačuje, že se rozjede,
 * a teprve pak se pohne a zraňuje.
 */
export class Vlna {
  /**
   * @param {number} x – odkud vyjíždí (okraj bosse)
   * @param {number} smer – -1 doleva, 1 doprava
   */
  constructor(x, smer) {
    this.x = x;  // střed vlny
    this.smer = smer;
    this.cekani = STREMHLAV.vlna.zpozdeni;
    this.zivy = true;
    this.skodi = false; // začne škodit, až se rozjede
  }

  get hitbox() {
    const { sirka, vyska } = STREMHLAV.vlna;
    return { x: this.x - sirka / 2, y: UROVEN_PODLAHY - vyska, sirka, vyska };
  }

  /**
   * Ohrožuje vlna ještě hráče? Jakmile ho přejede, už se nevrátí.
   * @param {import('../hrac.js').Hrac} hrac
   */
  ohrozuje(hrac) {
    const pul = STREMHLAV.vlna.sirka / 2;
    if (this.smer < 0) return this.x + pul >= hrac.x;
    return this.x - pul <= hrac.x + hrac.sirka;
  }

  aktualizuj(dt) {
    if (this.cekani > 0) {
      this.cekani = odectiCas(this.cekani, dt);
      this.skodi = this.cekani === 0;
      return;
    }
    this.x += this.smer * STREMHLAV.vlna.rychlost * dt;
    if (this.x < -50 || this.x > SIRKA_PLATNA + 50) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    const { sirka, vyska } = STREMHLAV.vlna;
    ctx.save();
    ctx.translate(this.x, UROVEN_PODLAHY);
    ctx.scale(this.smer, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Než se rozjede, je jen poloprůhledná (varování).
    const sila = this.skodi ? 1 : 0.4;
    const s = sirka / 2;
    // Tři hroudy za sebou (jako oblouky rázové vlny); zadní jsou menší
    // a slabší. Přední je tam, kde vlna zraňuje.
    for (const [vzadu, mira, pruhlednost] of [[50, 0.5, 0.5], [29, 0.72, 0.75], [0, 1, 1]]) {
      ctx.save();
      ctx.globalAlpha = sila * pruhlednost;
      ctx.translate(-vzadu, 0);
      ctx.scale(mira, mira);
      // Hrouda: vzadu pozvolný svah, vpředu zakulacené čelo.
      ctx.beginPath();
      ctx.moveTo(-s * 1.3, 0);
      ctx.quadraticCurveTo(-s * 0.7, -vyska, s * 0.2, -vyska);
      ctx.quadraticCurveTo(s * 1.15, -vyska, s, 0);
      ctx.closePath();
      ctx.fillStyle = BARVY.vlna;
      ctx.fill();
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.lineWidth = 4;
      ctx.stroke();
      // Jediný detail: světlý odlesk podél hřbetu.
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -vyska * 0.52);
      ctx.quadraticCurveTo(-s * 0.25, -vyska * 0.77, s * 0.25, -vyska * 0.77);
      ctx.strokeStyle = BARVY.vlnaOdlesk;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

/**
 * Rázová vlna Bombardira: chová se stejně jako Vlna, jen jinak vypadá –
 * zářivé oblouky tlaku ")))", které se ženou po zemi.
 */
export class RazovaVlna extends Vlna {
  vykresli(ctx) {
    const { sirka, vyska } = STREMHLAV.vlna;
    ctx.save();
    ctx.translate(this.x, UROVEN_PODLAHY);
    ctx.scale(this.smer, 1);
    // Než se rozjede, je jen poloprůhledná (varování).
    const sila = this.skodi ? 1 : 0.4;
    ctx.lineCap = 'round';
    // Tři oblouky za sebou; zadní jsou nižší a slabší. Přední je tam,
    // kde vlna zraňuje.
    for (const [vzadu, mira, pruhlednost] of [[44, 0.6, 0.4], [23, 0.8, 0.7], [0, 1, 1]]) {
      ctx.globalAlpha = sila * pruhlednost;
      ctx.beginPath();
      ctx.moveTo(-sirka / 2 - vzadu, -vyska * mira);
      ctx.quadraticCurveTo(sirka * 0.75 - vzadu, -vyska * mira * 0.8, sirka / 2 - vzadu, -2);
      for (const [tloustka, barva] of [[13, BARVY.hracObrys], [8, BARVY.razovaVlna], [3, '#ffffff']]) {
        ctx.lineWidth = tloustka * mira;
        ctx.strokeStyle = barva;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
