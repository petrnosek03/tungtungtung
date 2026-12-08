// =============================================================
// prebeh.js – útok "přeběh": obr dupe přes celou arénu
// =============================================================
// Průběh:
//   'priprava' – otočí se ke vzdálenější zdi, dá nohy k sobě a hrabe
//                nohou jako býk (varování),
//   'beh'      – náhle vyrazí ke zdi; zraňují chodidla. Obr je
//                rychlejší než Sahur, chodidla má u sebe. Jak přežít:
//                kotoul skrz obě chodidla (proti němu), nebo je přeskočit,
//   'naraz'    – nemotorně narazí do zdi a je chvíli omámený
//                (chvíli stojí, poškození ale bere normální); (počet přeběhů za útok je v configu – teď 1),
//   'srovnani' – dá nohy zase k sobě a útok končí.
// Při běhu jde šlápnout na mýdlo (muzeUklouznout).
// =============================================================

import { PREBEH, PATAPIM, SIRKA_PLATNA } from '../config.js';
import { odectiCas } from '../casovac.js';
import { zahraj } from '../zvuky.js';

const DOBA_SROVNANI = 0.25; // s – nohy zpátky k sobě

export class Prebeh {
  constructor() {
    this.faze = 'priprava';
    this.cas = 0;
    this.zbyva = 0;     // kolik přeběhů ještě
    this.smer = 1;      // kam běží: -1 doleva, 1 doprava
    this.rychlost = 0;  // px/s (čte ho i uklouznutí – jak rychle ujede)
    this.casBehu = 0;   // pro kolébání
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss) {
    this.zbyva = PREBEH.pocet[boss.vztek];
    this.zacniPripravu(boss);
  }

  zacniPripravu(boss) {
    this.faze = 'priprava';
    this.cas = PREBEH.priprava;
    // Běží ke vzdálenější zdi – tedy přes celou arénu.
    this.smer = boss.stredX < SIRKA_PLATNA / 2 ? 1 : -1;
    boss.smer = this.smer;
    zahraj('odfrknuti', boss.stredX);
    this.mezeraNaZacatku = boss.mezera;
  }

  aktualizuj(dt, boss, svet) {
    if (this.faze === 'priprava') {
      this.cas = odectiCas(this.cas, dt);
      const postup = 1 - this.cas / PREBEH.priprava; // 0 → 1
      // Nastaví mezeru mezi nohama (v první polovině přípravy) – hlídáme, aby
      // chodidla přitom nevyjela ze zdi.
      boss.mezera = this.mezeraNaZacatku + (PREBEH.mezera - this.mezeraNaZacatku) * Math.min(postup * 2, 1);
      boss.postavNa(boss.omezStred(boss.stredX));
      // Zadní noha hrabe: kmitá nahoru a dolů.
      boss.zvednutiNohy = {
        strana: -this.smer,
        vyska: Math.abs(Math.sin(postup * Math.PI * 3)) * 26,
        posun: -this.smer * Math.abs(Math.sin(postup * Math.PI * 3)) * 20,
      };
      if (this.cas === 0) {
        this.faze = 'beh';
        boss.zvednutiNohy = null;
        this.rychlost = PREBEH.rychlost[boss.vztek];
        this.casBehu = 0;
      }
      return false;
    }

    if (this.faze === 'beh') {
      this.casBehu += dt;
      boss.muzeUklouznout = true;
      boss.x += this.smer * this.rychlost * dt;
      // Kolébání z nohy na nohu (jen kresba).
      const minule = boss.kolebani;
      boss.kolebani = Math.sin(this.casBehu * 12);
      // Překlopil se na druhou nohu (změna znaménka) = krok.
      if (minule * boss.kolebani <= 0) zahraj('krok', boss.stredX);
      // Narazil chodidlem do zdi?
      const stred = boss.omezStred(boss.stredX);
      if (stred !== boss.stredX) {
        boss.postavNa(stred);
        boss.kolebani = 0;
        this.faze = 'naraz';
        this.cas = PREBEH.naraz[boss.vztek];
        svet.otres = PREBEH.otres;
        zahraj('naraz', boss.stredX);
        boss.omameny = this.cas > 0;
      }
      return false;
    }

    if (this.faze === 'naraz') {
      this.cas = odectiCas(this.cas, dt);
      if (this.cas === 0) {
        boss.omameny = false;
        this.zbyva -= 1;
        if (this.zbyva > 0) {
          this.zacniPripravu(boss);
        } else {
          this.faze = 'srovnani';
          this.cas = DOBA_SROVNANI;
        }
      }
      return false;
    }

    // faze === 'srovnani': nohy zpátky k sobě (kolem středu).
    this.cas = odectiCas(this.cas, dt);
    const podil = this.cas / DOBA_SROVNANI; // 1 → 0
    boss.mezera = PATAPIM.mezeraChodidel + (PREBEH.mezera - PATAPIM.mezeraChodidel) * podil;
    return this.cas === 0;
  }
}
