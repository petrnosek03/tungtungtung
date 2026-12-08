// =============================================================
// seskok.js – hlavní útok Patapima: výskok a dopad na Sahura
// =============================================================
// Průběh (proměnná "faze"):
//   'drep'      – podřepne (varování: chystá se skočit),
//   'vyskok'    – vyletí nahoru z obrazovky, chodidla dá k sobě,
//   'mireni'    – je mimo obrazovku; jeho STÍN na zemi náhodně
//                 dlouho sleduje Sahura (míří kousek před něj),
//   'zamek'     – stín se zastaví a ztmavne → teď dopadne!
//   'pad'       – padá dolů; chodidla zraňují,
//   'zaseknuty' – po dopadu (otřes obrazu) trčí chodidly v zemi
//                 (snadný cíl) – je nemotorný;
//                 od poloviny životů pošle do stran rázové vlny,
//   'vytazeni'  – vytáhne nohy ze země; pak další skok, nebo konec.
// Při dopadu jde šlápnout na mýdlo (muzeUklouznout).
// =============================================================

import { SESKOK, PATAPIM, HRAC, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';
import { Vlna } from '../bombardiro/stremhlav.js';

export class Seskok {
  constructor() {
    this.faze = 'drep';
    this.cas = 0;
    this.zbyvaSkoku = 0;
    this.stin = null;
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.zbyvaSkoku = SESKOK.pocetSkoku[boss.vztek];
    this.zacniDrep();
  }

  zacniDrep() {
    this.faze = 'drep';
    this.cas = SESKOK.drep;
  }

  /**
   * Kam (střed mezi chodidly) chce dopadnout: na Sahura, s předstihem
   * tam, kam běží. U zdi vždy nechá místo (SESKOK.odZdi).
   */
  cil(boss, hrac, predstih) {
    // Rychlost omezíme na chůzi – kotoul je rychlý, ale krátký.
    const rychlost = Math.max(-HRAC.rychlostChuze, Math.min(HRAC.rychlostChuze, hrac.vx));
    const x = hrac.x + hrac.sirka / 2 + rychlost * predstih;
    return boss.omezStred(x, SESKOK.odZdi);
  }

  aktualizuj(dt, boss, svet, hrac) {
    if (this.faze === 'drep') {
      boss.otocSeK(hrac);
      this.cas = odectiCas(this.cas, dt);
      boss.drep = 1 - this.cas / SESKOK.drep; // 0 → 1
      if (this.cas === 0) {
        this.faze = 'vyskok';
        boss.drep = 0;
        boss.mezera = 0; // chodidla k sobě – dopadne "sounož"
        zahraj('vyskok', boss.stredX);
      }
      return false;
    }

    if (this.faze === 'vyskok') {
      boss.y -= SESKOK.rychlostVyskoku * dt;
      if (boss.spodek < -60) {
        // Je mimo obrazovku → objeví se stín a začne míření.
        this.faze = 'mireni';
        const [od, do_] = SESKOK.casMireni;
        this.cas = od + boss.nahoda() * (do_ - od);
        // Stín se objeví rovnou pod Sahurem – míří na hráče od začátku.
        this.stin = new StinObra(this.cil(boss, hrac, SESKOK.predstih), boss.rozpetiChodidel);
        boss.x = this.stin.x - boss.sirka / 2;
        svet.strelyBosse.push(this.stin);
      }
      return false;
    }

    if (this.faze === 'mireni') {
      // Stín dohání Sahura omezenou rychlostí; obr (mimo obrazovku)
      // se posouvá s ním, takže pak dopadne přesně na stín.
      const rozdil = this.cil(boss, hrac, SESKOK.predstih) - this.stin.x;
      const krok = SESKOK.rychlostSledovani * dt;
      this.stin.x += Math.max(-krok, Math.min(krok, rozdil));
      boss.x = this.stin.x - boss.sirka / 2;
      boss.otocSeK(hrac);
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'zamek';
        this.cas = SESKOK.casZamku;
        this.stin.zamceny = true;
        zahraj('padShora', this.stin.x);
      }
      return false;
    }

    if (this.faze === 'zamek') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'pad';
      }
      return false;
    }

    if (this.faze === 'pad') {
      boss.y += SESKOK.rychlostPadu * dt;
      if (boss.spodek >= UROVEN_PODLAHY) {
        boss.y = UROVEN_PODLAHY - boss.vyska;
        this.stin.zivy = false;
        this.faze = 'zaseknuty';
        this.cas = SESKOK.zaseknuti[boss.vztek];
        svet.otres = SESKOK.otres;
        zahraj('dopadObra', boss.stredX);
        boss.zaseknuti = 18;
        // V okamžiku dopadu může šlápnout na mýdlo.
        boss.muzeUklouznout = true;
        // Rázové vlny do obou stran (až od poloviny životů). Vznikají
        // uvnitř chodidel, takže hráče těsně vedle nezasáhnou hned.
        if (boss.zurivy) {
          zahraj('hlinenaVlna', boss.stredX);
          const [leve, prave] = boss.chodidla;
          svet.strelyBosse.push(new Vlna(leve.x + 20, -1));
          svet.strelyBosse.push(new Vlna(prave.x + prave.sirka - 20, 1));
        }
      }
      return false;
    }

    if (this.faze === 'zaseknuty') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        this.faze = 'vytazeni';
        this.cas = SESKOK.vytazeni;
      }
      return false;
    }

    // faze === 'vytazeni': chodidla vyjedou ze země; před dalším
    // skokem zůstanou u sebe, na konci útoku se zase rozkročí.
    this.cas = odectiCas(this.cas, dt);
    const podil = this.cas / SESKOK.vytazeni; // 1 → 0
    boss.zaseknuti = 18 * podil;
    const posledni = this.zbyvaSkoku === 1;
    if (posledni) {
      boss.mezera = PATAPIM.mezeraChodidel * (1 - podil);
    }
    if (this.cas === 0) {
      this.zbyvaSkoku -= 1;
      if (this.zbyvaSkoku > 0) {
        this.zacniDrep();
        return false;
      }
      return true;
    }
    return false;
  }
}

/**
 * Stín obra na zemi: kam dopadne. Jen varování – nezraňuje.
 * Během míření sleduje Sahura, po "zámku" ztmavne. Čím níž obr
 * je, tím je stín tmavší (při pádu tmavne).
 */
export class StinObra {
  constructor(x, sirka) {
    this.x = x;           // střed
    this.sirka = sirka;
    this.zamceny = false;
    this.zivy = true;
    this.skodi = false;
    this.jeZnacka = true; // při uklouznutí se značky mažou
  }

  get hitbox() {
    return { x: this.x, y: UROVEN_PODLAHY, sirka: 0, vyska: 0 };
  }

  aktualizuj() {}

  vykresli(ctx) {
    const pul = this.sirka / 2;
    ctx.save();
    ctx.fillStyle = BARVY.znacka;
    ctx.strokeStyle = BARVY.znacka;
    ctx.lineWidth = 4;
    ctx.globalAlpha = this.zamceny ? 0.5 : 0.2;
    ctx.beginPath();
    ctx.ellipse(this.x, UROVEN_PODLAHY, pul, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = this.zamceny ? 1 : 0.7;
    ctx.setLineDash(this.zamceny ? [] : [12, 8]);
    ctx.stroke();
    // Svislé čárky na krajích – kam až chodidla dosáhnou.
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const kraj of [this.x - pul, this.x + pul]) {
      ctx.moveTo(kraj, UROVEN_PODLAHY);
      ctx.lineTo(kraj, UROVEN_PODLAHY - (this.zamceny ? 70 : 35));
    }
    ctx.stroke();
    ctx.restore();
  }
}
