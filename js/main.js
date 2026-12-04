// =============================================================
// main.js – vstupní bod hry
// =============================================================
// Tento soubor načítá stránka index.html. Jeho úkolem je jen
// "poskládat" hru z jednotlivých dílů a řídit, v jakém STAVU hra je:
//   'hra'    – normálně se hraje,
//   'prohra' – Sahurovi došly životy; svět stojí a čeká na W,
//   'vyhra'  – boss je poražen; svět stojí, ukáže se čas a čeká na W.
// Samotná logika žije v ostatních souborech.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, OVLADANI, BARVY } from './config.js';
import { spustSmycku } from './smycka.js';
import { Vstup } from './vstup.js';
import { Hrac } from './hrac.js';
import { vytvorArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta } from './svet.js';
import { vykresliZivoty, vykresliZivotyBosse, vykresliKonec, formatujCas } from './rozhrani.js';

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
 */
function novaHra(nahoda = Math.random) {
  svet = vytvorArenu(nahoda);
  // Testovací start: adresa s "?zivoty=55" začne souboj s bossem
  // na 55 % životů (hodí se na zkoušení RPG nebo útoků při vzteku).
  if (TEST_ZIVOTY_BOSSE !== null) {
    svet.boss.zivoty = svet.boss.maxZivoty * TEST_ZIVOTY_BOSSE / 100;
  }
  hrac = new Hrac(60, UROVEN_PODLAHY - 200); // začne kousek nad zemí a dopadne
  stav = 'hra';
  casKonce = 0;
}

// --- Jeden herní krok ---
function aktualizuj(dt) {
  if (stav === 'hra') {
    hrac.aktualizuj(dt, vstup, svet);
    aktualizujSvet(dt, svet, hrac);
    // Výhra má přednost: když hráč dá bossovi poslední ránu ve stejném
    // kroku, ve kterém sám přijde o poslední život, počítá se výhra.
    if (svet.boss.porazen) {
      stav = 'vyhra';
    } else if (hrac.mrtvy) {
      stav = 'prohra';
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

// --- Vykreslení jednoho snímku ---
// Kreslíme jako malíř: nejdřív pozadí, pak věci vpředu.
// Co se nakreslí později, překryje to, co je pod tím.
function vykresli() {
  // 1) Pozadí – vyplníme celé plátno a tím smažeme minulý snímek.
  ctx.fillStyle = BARVY.pozadi;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  // 2) Podlaha – od úrovně podlahy až po spodní okraj.
  ctx.fillStyle = BARVY.podlaha;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA - UROVEN_PODLAHY);

  // 3) Aréna za hráčem (plošiny, boss), hráč, aréna před hráčem (míčky, bomby).
  vykresliPozadiSveta(ctx, svet);
  hrac.vykresli(ctx);
  vykresliPoprediSveta(ctx, svet);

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
  novaHra,
};

// --- Start ---
novaHra();
spustSmycku(aktualizuj, vykresli);
