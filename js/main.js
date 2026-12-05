// =============================================================
// main.js – vstupní bod hry
// =============================================================
// Tento soubor načítá stránka index.html. Jeho úkolem je jen
// "poskládat" hru z jednotlivých dílů a řídit, v jakém STAVU hra je:
//   'uvod'    – úvodní scénka bosse (svět stojí, jde přeskočit),
//   'hra'     – normálně se hraje,
//   'porazka' – scénka porážky bosse (čas už neběží, nejde přeskočit),
//   'prohra'  – Sahurovi došly životy; svět stojí a čeká na W,
//   'vyhra'   – boss je poražen; svět stojí, ukáže se čas a čeká na W.
// Samotná logika žije v ostatních souborech.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, OVLADANI, HRAC, BARVY } from './config.js';
import { spustSmycku } from './smycka.js';
import { Vstup } from './vstup.js';
import { Hrac } from './hrac.js';
import { vytvorArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta } from './svet.js';
import { vykresliZivoty, vykresliZivotyBosse, vykresliKonec, formatujCas } from './rozhrani.js';
import { UvodBosse, PorazkaBosse } from './scenky.js';

// --- Plátno ---
// <canvas> je HTML prvek, do kterého se dá kreslit JavaScriptem.
const platno = document.getElementById('platno');

// getContext('2d') nám dá "štětec" (kontext) s funkcemi
// fillRect, drawImage, fillText… Všechno kreslení jde přes něj.
const ctx = platno.getContext('2d');

// Vnitřní rozlišení plátna = rozlišení herního světa.
// (Velikost na obrazovce řeší CSS, viz css/styl.css.)
platno.width = SIRKA_PLATNA;
platno.height = VYSKA_PLATNA;

// --- Herní objekty ---
// "let" místo "const", protože při novém pokusu je vytvoříme znovu.
const vstup = new Vstup(platno);
let svet;
let hrac;
let stav;
let scenka = null;      // právě běžící scénka (UvodBosse/PorazkaBosse), nebo null
let uvodVidel = false;  // viděl hráč už celý úvod? Pak jen krátká jmenovka.
// Jak dlouho už trvá obrazovka konce (prohra/výhra). W začne fungovat
// až po PAUZA_PO_KONCI sekundách – jinak by hráč, který zrovna mačká W
// kvůli skákání, obrazovku hned "proklikl" a ani by ji neviděl.
let casKonce = 0;
const PAUZA_PO_KONCI = 0.8;

// --- Testovací parametr v adrese ---
// URLSearchParams přečte část adresy za "?", např. "?zivoty=55".
// Číslo je v procentech (1 až 100); bez parametru je null = normální hra.
const parametrZivoty = Number(new URLSearchParams(window.location.search).get('zivoty'));
const TEST_ZIVOTY_BOSSE = parametrZivoty >= 1 && parametrZivoty <= 100 ? parametrZivoty : null;

/**
 * Připraví hru od začátku (první spuštění i každý nový pokus).
 * @param {function():number} [nahoda] – zdroj náhody pro bosse;
 *   normálně Math.random, testy si sem dají vlastní.
 * @param {boolean} [sUvodem] – začít úvodní scénkou? (testy ji vypnou)
 */
function novaHra(nahoda = Math.random, sUvodem = true) {
  svet = vytvorArenu(nahoda);
  // Testovací start: adresa s "?zivoty=55" začne souboj s bossem
  // na 55 % životů (hodí se na zkoušení RPG nebo útoků při vzteku).
  if (TEST_ZIVOTY_BOSSE !== null) {
    svet.boss.zivoty = svet.boss.maxZivoty * TEST_ZIVOTY_BOSSE / 100;
  }
  casKonce = 0;
  if (sUvodem) {
    // Sahur stojí rovnou na zemi; boss předvede úvod.
    hrac = new Hrac(60, UROVEN_PODLAHY - HRAC.vyska);
    scenka = new UvodBosse(svet.boss, uvodVidel);
    uvodVidel = true;
    stav = 'uvod';
  } else {
    hrac = new Hrac(60, UROVEN_PODLAHY - 200); // začne kousek nad zemí a dopadne
    scenka = null;
    stav = 'hra';
  }
}

// --- Jeden herní krok ---
function aktualizuj(dt) {
  if (stav === 'uvod') {
    // Úvod: hraje scénka; libovolná klávesa/kliknutí ji přeskočí.
    if (vstup.stisklCokoli()) {
      scenka.preskoc();
      zacniSouboj();
    } else if (scenka.aktualizuj(dt)) {
      zacniSouboj();
    }
  } else if (stav === 'hra') {
    hrac.aktualizuj(dt, vstup, svet);
    aktualizujSvet(dt, svet, hrac);
    // Výhra má přednost: když hráč dá bossovi poslední ránu ve stejném
    // kroku, ve kterém sám přijde o poslední život, počítá se výhra.
    if (svet.boss.porazen) {
      // Čas se zastaví (svět se už neaktualizuje) a přijde scénka.
      // Střely a míčky zmizí, ať ve scénce nevisí ve vzduchu.
      svet.strelyBosse = [];
      svet.micky = [];
      svet.rpg = null;
      scenka = new PorazkaBosse(svet.boss, hrac);
      stav = 'porazka';
    } else if (hrac.mrtvy) {
      stav = 'prohra';
    }
  } else if (stav === 'porazka') {
    // Scénka porážky – NEJDE přeskočit: hráč v zápalu boje mačká
    // klávesy dál a scénku by omylem hned odklikl.
    if (scenka.aktualizuj(dt)) {
      scenka = null;
      stav = 'vyhra';
    }
  } else {
    // Prohra nebo výhra: svět stojí. Po krátké pauze čekáme na W.
    casKonce += dt;
    if (casKonce >= PAUZA_PO_KONCI && vstup.stiskl(OVLADANI.skok)) {
      novaHra();
    }
  }

  // Až všichni zpracují vstup, smažeme "nové stisky".
  vstup.konecKroku();
}

/** Konec úvodu: scénka zmizí a začne se hrát. */
function zacniSouboj() {
  scenka = null;
  stav = 'hra';
}

// --- Vykreslení jednoho snímku ---
// Kreslíme jako malíř: nejdřív pozadí, pak věci vpředu.
// Co se nakreslí později, překryje to, co je pod tím.
function vykresli() {
  // 1) Pozadí – vyplníme celé plátno a tím smažeme minulý snímek.
  ctx.fillStyle = BARVY.pozadi;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  // Kamera: scénka porážky může obraz přiblížit. Měníme jen kreslení
  // SVĚTA (ne rozhraní), proto save() teď a restore() před bodem 4.
  // Přiblížení kolem bodu (x, y): posun na bod, zvětšení, posun zpět.
  ctx.save();
  const kamera = scenka !== null ? scenka.kamera : undefined;
  if (kamera !== undefined) {
    ctx.translate(kamera.x, kamera.y);
    ctx.scale(kamera.zoom, kamera.zoom);
    ctx.translate(-kamera.x, -kamera.y);
  }

  // 2) Podlaha – od úrovně podlahy až po spodní okraj.
  ctx.fillStyle = BARVY.podlaha;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA - UROVEN_PODLAHY);

  // 3) Aréna za hráčem (plošiny, boss), hráč, aréna před hráčem (míčky, bomby).
  vykresliPozadiSveta(ctx, svet);
  hrac.vykresli(ctx);
  vykresliPoprediSveta(ctx, svet);
  if (scenka !== null) {
    scenka.vykresli(ctx); // bomba, kouř, jmenovka…
  }
  ctx.restore(); // konec kamery – rozhraní se kreslí bez přiblížení

  // 4) Rozhraní: životy hráče, životy bosse a nápověda.
  vykresliZivoty(ctx, hrac.zivoty);
  vykresliZivotyBosse(ctx, svet.boss);
  ctx.fillStyle = BARVY.text;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A/D chůze   W skok   S skrčení   S+W seskok   levé tl. kotoul   pravé tl. raketa (s RPG)   střelba je automatická', 24, 40);

  // 5) Konec hry: přes vše ztmavení a nápis.
  if (stav === 'prohra') {
    vykresliKonec(ctx, 'Sahur padl!', 'Stiskni W pro nový pokus');
  } else if (stav === 'vyhra') {
    vykresliKonec(ctx, 'Bombardino poražen!', `Čas: ${formatujCas(svet.cas)}   ·   W = hrát znovu`);
  }
}

// --- Ladění ---
// Zpřístupníme si herní objekty v konzoli prohlížeče (F12 → Console).
// Napíšeš-li tam např. "ladeni.hrac", uvidíš aktuální pozici a rychlost
// Sahura. Hodí se při ladění i při automatickém testování.
// Používáme "get", protože hráč a svět se při novém pokusu mění –
// ladeni.hrac tak vždy vrátí toho aktuálního.
window.ladeni = {
  get hrac() { return hrac; },
  get svet() { return svet; },
  get stav() { return stav; },
  vstup,
  aktualizuj,
  vykresli,
  novaHra,
  // Příští novaHra() ukáže zase celý úvod (jako po načtení stránky).
  zapomenUvod() { uvodVidel = false; },
};

// --- Start ---
novaHra();
spustSmycku(aktualizuj, vykresli);
