// =============================================================
// svet.js – herní svět (aréna): plošiny, míčky, boss a jeho střely
// =============================================================
// Svět drží všechno, co je v aréně, kromě hráče, a umí to
// posunout o jeden krok (aktualizujSvet) i nakreslit
// (vykresliPozadiSveta = za hráčem, vykresliPoprediSveta = před ním).
//
// Plošiny jsou "jednosměrné" (jako v Cupheadu):
//   - zespodu jimi Sahur proskočí,
//   - shora na ně dopadne a může na nich stát,
//   - se S + W z nich seskočí dolů.
// Díky tomu nemusíme řešit náraz hlavou do stropu ani do boku
// plošiny – stačí hlídat jen dopad shora (viz hrac.js).
// =============================================================

import { PLOSINA, MIC, RAKETA, BARVY } from './config.js';
import { prekryvaji } from './kolize.js';
import { Bombardiro } from './bombardiro/bombardiro.js';
import { aktualizujRpg } from './rpg.js';

export class Plosina {
  /**
   * @param {number} x – levý okraj
   * @param {number} y – HORNÍ hrana (na ni se dopadá)
   * @param {number} sirka – šířka v pixelech
   */
  constructor(x, y, sirka) {
    this.x = x;
    this.y = y;
    this.sirka = sirka;
    this.vyska = PLOSINA.tloustka; // jen pro vykreslení, kolize řeší horní hranu
  }

  /** Nakreslí plošinu jako dřevěné prkno. */
  vykresli(ctx) {
    ctx.fillStyle = BARVY.plosina;
    ctx.fillRect(this.x, this.y, this.sirka, this.vyska);
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, this.y, this.sirka, this.vyska);
  }
}

/**
 * Vytvoří zkušební arénu. Svět drží všechno, co v aréně je:
 *   - plosiny: tři plošiny – dvě po stranách níž, jedna uprostřed výš.
 *     Výšky jsou zvolené tak, aby šlo skočit z podlahy na boční
 *     plošinu a z ní na prostřední (Sahur vyskočí asi 180 px).
 *   - micky: Sahurovy míčky, které právě letí (na začátku žádné).
 *   - boss: Bombardiro Crocodilo.
 *   - strelyBosse: všechno, co boss vypustil (bomby, výbuchy…).
 *   - rpg: raketomet ležící v aréně (nebo null), dalsiPrah: který
 *     práh životů bosse (RPG.prahy) přijde na řadu (viz rpg.js).
 *   - cas: jak dlouho souboj trvá (s) – pro výsledný čas.
 * @param {function():number} [nahoda] – zdroj náhody pro bosse (pro testy)
 */
export function vytvorArenu(nahoda = Math.random) {
  return {
    // ZKOUŠKA: aréna bez plošin (těžší – žádný kryt před bombami).
    // Plošiny vrátíš odkomentováním řádků níže (smaž "//" na začátku).
    plosiny: [
      // new Plosina(170, 470, 230),  // levá   (150 px nad podlahou)
      // new Plosina(525, 360, 230),  // střední (260 px nad podlahou)
      // new Plosina(880, 470, 230),  // pravá
    ],
    micky: [],
    boss: new Bombardiro(nahoda),
    strelyBosse: [],
    rpg: null,
    dalsiPrah: 0,
    cas: 0,
  };
}

/**
 * Posune všechno v aréně o jeden krok a vyřeší srážky.
 * @param {number} dt
 * @param {ReturnType<typeof vytvorArenu>} svet
 * @param {import('./hrac.js').Hrac} hrac
 */
export function aktualizujSvet(dt, svet, hrac) {
  svet.cas += dt;
  const boss = svet.boss;

  // --- Boss (vybírá a provádí útoky, může přidávat střely) ---
  boss.aktualizuj(dt, svet, hrac);

  // Dotek s tělem bosse zraňuje (důležité u střemhlavého útoku).
  // Sestřelený boss nezraňuje (dotekZranuje = false).
  if (boss.dotekZranuje && prekryvaji(boss, hrac)) {
    hrac.zasah();
  }

  // --- RPG: spadnutí, ležení, sebrání (viz rpg.js) ---
  aktualizujRpg(dt, svet, hrac);

  // --- Míčky (a raketa): posunout a zkontrolovat zásah bosse ---
  for (const mic of svet.micky) {
    mic.aktualizuj(dt);
    // Raketa se počítá jen s trupem letadla (boss.hitboxTela),
    // míček s celým obdélníkem bosse.
    const cil = mic.sestreli ? boss.hitboxTela : boss;
    if (mic.zivy && !boss.porazen && prekryvaji(mic.hitbox, cil)) {
      if (mic.sestreli) {
        // Raketa: čtvrtina životů (bez násobení – i kdyby boss ležel)
        // a sestřelení na zem.
        boss.zasah(boss.maxZivoty * RAKETA.podilPoskozeni, false);
        boss.sestrel(svet);
      } else {
        boss.zasah(MIC.poskozeni);
      }
      mic.zivy = false; // míček se o bosse "rozbije"
      mic.trefila = true;
    }
    // Raketa, která vyletěla z obrazovky bez zásahu, se vrátí
    // Sahurovi – RPG se spotřebuje jen trefou.
    if (mic.sestreli && !mic.zivy && !mic.trefila) {
      hrac.maRaketu = true;
    }
  }

  // --- Střely bosse: posunout a zkontrolovat zásah hráče ---
  // Procházíme KOPII seznamu ([...]), protože bomba při dopadu přidá
  // do původního seznamu výbuch. Měnit seznam, který právě
  // procházíme, je zdroj záludných chyb – kopie tomu předejde.
  for (const strela of [...svet.strelyBosse]) {
    strela.aktualizuj(dt, svet);
    // Když je hráč nezranitelný, zasah() nic neudělá – o to se
    // stará hrac.zasah(), ne my tady.
    if (strela.zivy && strela.skodi && prekryvaji(strela.hitbox, hrac)) {
      hrac.zasah();
    }
  }

  // filter() vytvoří nový seznam jen z objektů, které jsou pořád živé.
  // Tím se zbavíme těch, co vyletěly z obrazovky nebo něco trefily.
  svet.micky = svet.micky.filter((mic) => mic.zivy);
  svet.strelyBosse = svet.strelyBosse.filter((strela) => strela.zivy);
}

/**
 * Nakreslí arénu za hráčem: plošiny a bosse.
 * (Hráče kreslí main.js, aby mohl určit, co je před ním a co za ním.)
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPozadiSveta(ctx, svet) {
  for (const plosina of svet.plosiny) {
    plosina.vykresli(ctx);
  }
  svet.boss.vykresli(ctx);
}

/**
 * Nakreslí věci PŘED hráčem: RPG na zemi, míčky a střely bosse.
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPoprediSveta(ctx, svet) {
  if (svet.rpg !== null) {
    svet.rpg.vykresli(ctx);
  }
  for (const mic of svet.micky) {
    mic.vykresli(ctx);
  }
  for (const strela of svet.strelyBosse) {
    strela.vykresli(ctx);
  }
}
