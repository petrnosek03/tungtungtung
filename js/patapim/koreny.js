// =============================================================
// koreny.js – útok "kořeny": ze země pod Sahurem vyrážejí kořeny
// =============================================================
// Průběh:
//   'dupnuti' – zvedne nohu a dupne (otřes),
//   'koreny'  – postupně pod Sahurem praskne zem; po chvilce z praskliny
//               vyrazí vysoký kořen. Přeskočit nejde (je vyšší než
//               skok) – je potřeba uhnout, nebo kotoul skrz.
//               Stálý rytmus (KORENY.rozestup): kořen míří vždy tam,
//               kde Sahur zrovna stojí → stačí se hýbat.
//               V zuřivosti vyrážejí dva naráz: pod Sahurem a vždy
//               stejně daleko před ním (kam se kouká) – tam, kam by
//               doběhl. Je tedy potřeba se zastavit nebo otočit.
//               Poslední kořen série je pak PAST (KORENY.past): na
//               straně OD OBRA těsně vedle Sahura vyrazí kořen a dlouho
//               trčí, pod Sahurem a směrem k obrovi praskne celá řada
//               → kotoul pryč od obra skrz ten osamělý kořen.
// =============================================================

import { KORENY, KOTOUL, HRAC, SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { odectiCas } from '../casovac.js';
import { vykresliListek } from './kresba.js';

export class Koreny {
  constructor() {
    this.faze = 'dupnuti';
    this.cas = 0;
    this.zbyva = 0;
    this.strana = 1; // kterou nohou dupne
  }

  /** @param {import('./patapim.js').Patapim} boss */
  zacni(boss, svet, hrac) {
    this.cas = KORENY.dupnuti;
    this.zbyva = KORENY.pocet[boss.vztek];
    boss.otocSeK(hrac);
    this.strana = boss.smer;
  }

  aktualizuj(dt, boss, svet, hrac) {
    this.cas = odectiCas(this.cas, dt);

    if (this.faze === 'dupnuti') {
      // Noha nahoru a prudce dolů (sinus: 0 → 1 → 0).
      const postup = 1 - this.cas / KORENY.dupnuti;
      boss.zvednutiNohy = { strana: this.strana, vyska: Math.sin(postup * Math.PI) * 70, posun: 0 };
      if (this.cas === 0) {
        boss.zvednutiNohy = null;
        svet.otres = 0.2;
        this.faze = 'koreny';
      }
      return false;
    }

    // faze === 'koreny'
    if (this.cas === 0 && this.zbyva > 0) {
      const stred = hrac.x + hrac.sirka / 2;
      if (this.zbyva === 1 && boss.zurivy) {
        this.zbyva = 0;
        this.vytvorPast(stred, boss, svet);
        return false;
      }
      const tempo = KORENY.tempo[boss.vztek];
      svet.strelyBosse.push(new Koren(stred, KORENY.varovani, KORENY.nahore, tempo));
      if (boss.zurivy) {
        // Druhý kořen vždy stejně daleko před Sahurem (kam se kouká).
        // U zdi by se tam nevešel – pak vyrazí na druhou stranu.
        let druhy = stred + hrac.smer * KORENY.vzdalenostDruheho;
        if (druhy < KORENY.sirka / 2 || druhy > SIRKA_PLATNA - KORENY.sirka / 2) {
          druhy = stred - hrac.smer * KORENY.vzdalenostDruheho;
        }
        svet.strelyBosse.push(new Koren(druhy));
      }
      this.zbyva -= 1;
      this.cas = KORENY.rozestup * tempo;
    }
    // Hotovo, až zajede poslední kořen.
    return this.zbyva === 0 && !svet.strelyBosse.some((strela) => strela instanceof Koren);
  }

  /**
   * Past: řada kořenů od Sahura směrem k obrovi + osamělý kořen
   * těsně za ním na druhé straně (vyrazí dřív a dlouho trčí).
   * Kotoul se tak vždy dělá pryč od obra – ne do jeho chodidel.
   * Nevejde-li se tam kotoul (Sahur u zdi), past se obrátí.
   */
  vytvorPast(stred, boss, svet) {
    const past = KORENY.past;
    const pul = KORENY.sirka / 2;
    const vArene = (x) => x >= pul && x <= SIRKA_PLATNA - pul;
    // Kam Sahur kotoulem doletí – musí to být v aréně a ne v obrovi.
    const delkaKotoulu = KOTOUL.rychlost * KOTOUL.trvani + HRAC.sirka;
    const volno = (dopredu) => {
      const dopad = stred - dopredu * delkaKotoulu;
      return dopad > 0 && dopad < SIRKA_PLATNA && (dopad < boss.x || dopad > boss.x + boss.sirka);
    };
    let dopredu = boss.stredX >= stred ? 1 : -1; // směr k obrovi
    if (!volno(dopredu)) dopredu = -dopredu;
    if (!volno(dopredu)) {
      // Sahur je zaklíněný (mezi obrem a zdí) – jen obyčejný kořen.
      svet.strelyBosse.push(new Koren(stred));
      return;
    }
    svet.strelyBosse.push(new Koren(stred - dopredu * past.zaZady, past.zadniVarovani, past.zadniNahore));
    for (let i = 0; i < past.pocetVpredu; i++) {
      const x = stred + dopredu * i * KORENY.sirka;
      // Narazí-li řada na zeď, poslední kořen se přisune až k ní
      // (Koren si polohu sám omezí na arénu) – u zdi nezbude škvíra.
      svet.strelyBosse.push(new Koren(x));
      if (!vArene(x)) break;
    }
  }
}

/**
 * Jeden kořen: prasklina (varování) → vyrazí → trčí → zajede.
 * Zraňuje, jen když je venku ze země.
 */
export class Koren {
  /**
   * @param {number} x – střed
   * @param {number} varovani – s, jak dlouho je vidět prasklina
   * @param {number} nahore – s, jak dlouho trčí venku
   * @param {number} tempo – násobek varování a vysunutí (viz KORENY.tempo)
   */
  constructor(x, varovani = KORENY.varovani, nahore = KORENY.nahore, tempo = 1) {
    varovani *= tempo;
    this.vysunuti = KORENY.vysunuti * tempo;
    this.varovani = varovani;
    this.nahore = nahore;
    const pul = KORENY.sirka / 2;
    this.x = Math.min(Math.max(x, pul), SIRKA_PLATNA - pul);
    this.faze = 'prasklina';
    this.cas = varovani;
    this.vyska = 0; // jak vysoko je právě venku
    this.zivy = true;
    this.skodi = false;
  }

  get hitbox() {
    return { x: this.x - KORENY.sirka / 2, y: UROVEN_PODLAHY - this.vyska, sirka: KORENY.sirka, vyska: this.vyska };
  }

  /** Kořen ohrožuje i ve fázi praskliny (pauza bosse na něj počká). */
  ohrozuje() {
    return true;
  }

  aktualizuj(dt) {
    this.cas = odectiCas(this.cas, dt);
    if (this.faze === 'prasklina') {
      if (this.cas === 0) {
        this.faze = 'vysunuti';
        this.cas = this.vysunuti;
      }
    } else if (this.faze === 'vysunuti') {
      this.vyska = KORENY.vyska * (1 - this.cas / this.vysunuti);
      if (this.cas === 0) {
        this.faze = 'nahore';
        this.cas = this.nahore;
      }
    } else if (this.faze === 'nahore') {
      if (this.cas === 0) {
        this.faze = 'zasunuti';
        this.cas = KORENY.zasunuti;
      }
    } else {
      this.vyska = KORENY.vyska * (this.cas / KORENY.zasunuti);
      if (this.cas === 0) {
        this.zivy = false;
      }
    }
    // Zraňuje, jen když trčí aspoň kousek ze země – a ne, když už
    // zajíždí zpátky (Sahur se může hned vrátit, kudy přišel).
    this.skodi = this.vyska > 10 && this.faze !== 'zasunuti';
  }

  vykresli(ctx) {
    const pul = KORENY.sirka / 2;
    ctx.save();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    // Prasklina v zemi: klikatá čára, která se s časem prodlužuje.
    if (this.faze === 'prasklina') {
      const postup = 1 - this.cas / this.varovani;
      const delka = pul * 1.6 * (0.4 + postup * 0.6);
      // Hlína se nad prasklinou zvedá a třese.
      ctx.fillStyle = BARVY.hlina;
      ctx.beginPath();
      ctx.ellipse(this.x + Math.sin(this.cas * 70) * 2, UROVEN_PODLAHY + 2, pul, 4 + postup * 10, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = BARVY.znacka;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(this.x - delka, UROVEN_PODLAHY + 2);
      ctx.lineTo(this.x - delka / 3, UROVEN_PODLAHY + 8);
      ctx.lineTo(this.x, UROVEN_PODLAHY + 1);
      ctx.lineTo(this.x + delka / 3, UROVEN_PODLAHY + 9);
      ctx.lineTo(this.x + delka, UROVEN_PODLAHY + 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // Kořen se celý vysouvá ze země (co je pod ní, není vidět).
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x - 90, 0, 180, UROVEN_PODLAHY);
    ctx.clip();
    ctx.translate(this.x, UROVEN_PODLAHY + KORENY.vyska - this.vyska);
    ctx.scale(this.x % 2 < 1 ? 1 : -1, 1); // ať nejsou všechny stejné
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const V = -KORENY.vyska;
    // Postranní výhonky.
    for (const [barva, tloustka] of [[BARVY.hracObrys, 13], [BARVY.koren, 7]]) {
      ctx.strokeStyle = barva;
      ctx.lineWidth = tloustka;
      ctx.beginPath();
      ctx.moveTo(8, V * 0.5);
      ctx.quadraticCurveTo(26, V * 0.55, 25, V * 0.68);
      ctx.moveTo(-10, V * 0.3);
      ctx.quadraticCurveTo(-27, V * 0.35, -26, V * 0.46);
      ctx.stroke();
    }
    // Zkroucený trn do špičky.
    ctx.beginPath();
    ctx.moveTo(-pul, 0);
    ctx.bezierCurveTo(-pul * 0.7, V * 0.2, -pul * 1.05, V * 0.38, -pul * 0.5, V * 0.55);
    ctx.bezierCurveTo(-pul * 0.1, V * 0.72, -pul * 0.6, V * 0.85, 0, V);
    ctx.bezierCurveTo(pul * 0.2, V * 0.84, pul * 0.65, V * 0.72, pul * 0.5, V * 0.52);
    ctx.bezierCurveTo(pul * 0.35, V * 0.35, pul * 0.95, V * 0.22, pul, 0);
    ctx.closePath();
    ctx.fillStyle = BARVY.koren;
    ctx.fill();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Světlá vlákna kůry.
    ctx.strokeStyle = BARVY.korenSvetly;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-pul * 0.4, V * 0.05);
    ctx.bezierCurveTo(-pul * 0.3, V * 0.25, -pul * 0.6, V * 0.38, -pul * 0.15, V * 0.55);
    ctx.quadraticCurveTo(pul * 0.15, V * 0.7, 0, V * 0.83);
    ctx.moveTo(pul * 0.45, V * 0.06);
    ctx.quadraticCurveTo(pul * 0.35, V * 0.22, pul * 0.1, V * 0.36);
    ctx.stroke();
    // Lístky na výhoncích.
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2;
    vykresliListek(ctx, 25, V * 0.7, -1.2, BARVY.mechSvetly);
    vykresliListek(ctx, -26, V * 0.48, -2, BARVY.mech);
    ctx.restore();
    // Rozházená hlína u země.
    ctx.fillStyle = BARVY.hlina;
    for (const [dx, r] of [[-28, 9], [-10, 7], [10, 8], [28, 9]]) {
      ctx.beginPath();
      ctx.arc(this.x + dx, UROVEN_PODLAHY + 2, r, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
