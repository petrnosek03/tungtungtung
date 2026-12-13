// =============================================================
// svet.js – herní svět (aréna): plošiny, míčky, boss a jeho střely
// =============================================================
// Svět drží všechno, co je v aréně, kromě hráče, a umí to
// posunout o jeden krok (aktualizujSvet) i nakreslit
// (vykresliPozadiSveta = za hráčem, vykresliPoprediSveta = před ním).
//
// Hra je "boss rush": bossové jdou po sobě (seznam BOSSOVE).
// Každý boss má vlastní arénu – vytvorArenu(…, poradi) ji připraví.

// =============================================================

import { MIC, RAKETA } from './config.js';
// Plošina se tu zatím nepoužívá (pevné plošiny jsou zakomentované níže).
// import { Plosina } from './plosina.js';
import { prekryvaji } from './kolize.js';
import { odectiCas } from './casovac.js';
import { Bombardiro } from './bombardiro/bombardiro.js';
import { Patapim } from './patapim/patapim.js';
import { Ballerina } from './ballerina/ballerina.js';
import { aktualizujPredmet } from './predmety.js';
import { OBTIZNOSTI } from './obtiznost.js';
import { zahraj } from './zvuky.js';

// Bossové v pořadí, v jakém na ně Sahur narazí.
export const BOSSOVE = [Bombardiro, Patapim, Ballerina];

/**
 * Vytvoří arénu pro jednoho bosse. Svět drží všechno, co v aréně je:
 *   - plosiny: plošiny (na začátku žádné; přidávají je útoky – kmeny
 *     při povodni). Tři pevné plošiny jsme zkusili a v souboji
 *     spíš překážely, proto jsou zakomentované.
 *   - micky: Sahurovy míčky (a raketa), které právě letí.
 *   - boss: boss této arény (BOSSOVE[poradi]).
 *   - strelyBosse: všechno, co boss vypustil (bomby, kapky, kořeny…).
 *   - predmet: zařízení ležící v aréně (RPG, mýdlo) nebo null;
 *     dalsiPrah: který práh životů bosse přijde na řadu (viz predmety.js).
 *   - mydlo: mýdlo položené na zemi (nebo null) – na něm Patapim uklouzne.
 *   - otres: jak dlouho (s) se ještě třese obraz (dopad obra…).
 *   - hraci: živí hráči (doplní aktualizujSvet); naRade: na kolikátého
 *     z nich boss právě útočí (v coopu se po každém útoku střídají).
 *   - cas: jak dlouho běh trvá (s) – pro výsledný čas. Při dalším bossovi
 *     nebo novém pokusu se čas nenuluje, ale pokračuje (viz main.js).
 * @param {function():number} [nahoda] – zdroj náhody pro bosse (pro testy)
 * @param {number} [poradi] – kolikátý boss (0 = první)
 * @param {string} [obtiznost] – 'lehka', 'normalni', 'krvava' (obtiznost.js)
 */
export function vytvorArenu(nahoda = Math.random, poradi = 0, obtiznost = 'normalni') {
  const pravidla = OBTIZNOSTI[obtiznost];
  const boss = new BOSSOVE[poradi](nahoda);
  boss.zurivost = pravidla.zurivost;
  boss.maxZivoty = Math.round(boss.maxZivoty * pravidla.zivotyBosse);
  boss.zivoty = Math.round(boss.zivoty * pravidla.zivotyBosse);
  return {
    obtiznost,
    plosiny: [
      // new Plosina(170, 470, 230),  // levá   (150 px nad podlahou)
      // new Plosina(525, 360, 230),  // střední (260 px nad podlahou)
      // new Plosina(880, 470, 230),  // pravá
    ],
    micky: [],
    boss,
    poradi,
    strelyBosse: [],
    predmet: null,
    dalsiPrah: 0,
    mydlo: null,
    otres: 0,
    hraci: [],
    naRade: 0,
    nahoda,
    cas: 0,
  };
}

/**
 * Uklidí arénu po porážce bosse: zmizí střely, míčky, předměty
 * i plošiny z útoků, ať ve scénce nic nevisí ve vzduchu.
 */
export function uklidArenu(svet) {
  svet.strelyBosse = [];
  svet.micky = [];
  svet.predmet = null;
  svet.mydlo = null;
  svet.plosiny = [];
}

/**
 * Posune všechno v aréně o jeden krok a vyřeší srážky.
 * @param {number} dt
 * @param {ReturnType<typeof vytvorArenu>} svet
 * @param {import('./hrac.js').Hrac[]} hraci – živí hráči (ve hře pro
 *   jednoho je v seznamu jen Sahur, v coopu dva)
 */
export function aktualizujSvet(dt, svet, hraci) {
  svet.hraci = hraci;
  svet.cas += dt;
  const boss = svet.boss;

  svet.otres = odectiCas(svet.otres, dt);

  // --- Plošiny (pohyblivé kmeny…) ---
  // Kdo na plošině stojí, posune se s ní – jinak by mu "ujela" pod nohama.
  for (const plosina of svet.plosiny) {
    plosina.posunX = 0;
    plosina.posunY = 0;
    plosina.aktualizuj(dt);
    for (const hrac of hraci) {
      if (hrac.podlozka === plosina) {
        hrac.x += plosina.posunX;
        hrac.y += plosina.posunY;
      }
    }
  }
  svet.plosiny = svet.plosiny.filter((plosina) => plosina.zivy);
  // Stál Sahur na plošině, která právě zmizela? Pak spadne.
  for (const hrac of hraci) {
    if (hrac.podlozka !== null && hrac.podlozka !== 'podlaha' && !hrac.podlozka.zivy) {
      hrac.podlozka = null;
      hrac.naZemi = false;
    }
  }

  // --- Boss (vybírá a provádí útoky, může přidávat střely) ---
  // Útočí vždy na jednoho hráče; po každém útoku přijde na řadu další.
  const utocil = boss.utok !== null;
  boss.aktualizuj(dt, svet, hraci[svet.naRade % hraci.length]);
  if (utocil && boss.utok === null) svet.naRade += 1;

  // Dotek s bossem zraňuje – ale jen ty části, které boss určí
  // (Bombardiro celé tělo, Patapim jen chodidla; sestřelený nic).
  for (const plocha of boss.hitboxyDotyku) {
    for (const hrac of hraci) {
      if (prekryvaji(plocha, hrac)) hrac.zasah();
    }
  }

  // --- Zařízení: spadnutí, ležení, sebrání (viz predmety.js) ---
  aktualizujPredmet(dt, svet, hraci);
  if (svet.mydlo !== null) {
    svet.mydlo.aktualizuj(dt);
  }

  // --- Míčky (a raketa): posunout a zkontrolovat zásah bosse ---
  for (const mic of svet.micky) {
    mic.aktualizuj(dt);
    // Raketa se počítá jen s trupem letadla (boss.hitboxTela),
    // míček s tím, co boss určí (boss.hitboxMicku – obvykle celé tělo).
    const cil = mic.sestreli ? boss.hitboxTela : boss.hitboxMicku;
    if (mic.zivy && !boss.porazen && prekryvaji(mic.hitbox, cil)) {
      if (mic.sestreli) {
        // Raketa: desetina životů
        // a sestřelení na zem.
        boss.zasah(boss.maxZivoty * RAKETA.podilPoskozeni);
        boss.sestrel(svet);
        zahraj('vybuch', mic.x);
      } else {
        // Patapim v bublině se zranit nedá – míček se jen odrazí.
        zahraj(boss.zasah(MIC.poskozeni) ? 'trefa' : 'bublina', mic.x);
      }
      mic.zivy = false; // míček se o bosse "rozbije"
      mic.trefila = true;
    }
    // Raketa, která vyletěla z obrazovky bez zásahu, se vrátí
    // tomu, kdo ji vystřelil – spotřebuje se jen trefou.
    if (mic.sestreli && !mic.zivy && !mic.trefila) {
      const strelec = hraci.includes(mic.strelec) ? mic.strelec : hraci[0];
      strelec.zarizeni = 'raketa';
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
    // Některé střely si zásah posuzují samy (voda: na kmeni nezraní).
    for (const hrac of hraci) {
      const trefa = strela.zasahuje ? strela.zasahuje(hrac) : prekryvaji(strela.hitbox, hrac);
      if (strela.zivy && strela.skodi && trefa) {
        hrac.zasah();
      }
    }
  }

  // filter() vytvoří nový seznam jen z objektů, které jsou pořád živé.
  // Tím se zbavíme těch, co vyletěly z obrazovky nebo něco trefily.
  svet.micky = svet.micky.filter((mic) => mic.zivy);
  svet.strelyBosse = svet.strelyBosse.filter((strela) => strela.zivy);
}

/**
 * Nakreslí arénu za hráčem: bosse a plošiny.
 * (Hráče kreslí main.js, aby mohl určit, co je před ním a co za ním.)
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPozadiSveta(ctx, svet) {
  // Boss je za plošinami (kmeny plavou před obrem).
  svet.boss.vykresli(ctx);
  for (const plosina of svet.plosiny) {
    plosina.vykresli(ctx);
  }
}

/**
 * Nakreslí věci PŘED hráčem: mýdlo, předmět na zemi, míčky a střely bosse.
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof vytvorArenu>} svet
 */
export function vykresliPoprediSveta(ctx, svet) {
  if (svet.mydlo !== null) {
    svet.mydlo.vykresli(ctx);
  }
  if (svet.predmet !== null) {
    svet.predmet.vykresli(ctx);
  }
  for (const mic of svet.micky) {
    mic.vykresli(ctx);
  }
  for (const strela of svet.strelyBosse) {
    strela.vykresli(ctx);
  }
}
