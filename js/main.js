// =============================================================
// main.js – vstupní bod hry
// =============================================================
// Tento soubor načítá stránka index.html. Jeho úkolem je jen
// "poskládat" hru z jednotlivých dílů a řídit, v jakém STAVU hra je:
//   'hra'    – normálně se hraje,
//   'prohra' – Sahurovi došly životy; svět stojí a čeká na W.
// Samotná logika žije v ostatních souborech.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, OVLADANI, BARVY } from './config.js';
import { spustSmycku } from './smycka.js';
import { Vstup } from './vstup.js';
import { Hrac } from './hrac.js';
import { vytvorArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta } from './svet.js';
import { vykresliZivoty, vykresliProhru } from './rozhrani.js';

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
// Jak dlouho už trvá obrazovka prohry. W začne fungovat až po
// PAUZA_PO_PROHRE sekundách – jinak by hráč, který zrovna mačká W
// kvůli skákání, obrazovku hned "proklikl" a ani by ji neviděl.
let casProhry = 0;
const PAUZA_PO_PROHRE = 0.8;

/** Připraví hru od začátku (první spuštění i každý nový pokus). */
function novaHra() {
  svet = vytvorArenu();
  hrac = new Hrac(60, UROVEN_PODLAHY - 200); // začne kousek nad zemí a dopadne
  stav = 'hra';
  casProhry = 0;
}

// --- Jeden herní krok ---
function aktualizuj(dt) {
  if (stav === 'hra') {
    hrac.aktualizuj(dt, vstup, svet);
    aktualizujSvet(dt, svet, hrac);
    if (hrac.mrtvy) {
      stav = 'prohra';
    }
  } else if (stav === 'prohra') {
    // Svět stojí. Po krátké pauze čekáme, až hráč stiskne W.
    casProhry += dt;
    if (casProhry >= PAUZA_PO_PROHRE && vstup.stiskl(OVLADANI.skok)) {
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

  // 3) Aréna za hráčem (plošiny, sudy, terč), hráč, aréna před hráčem (míčky).
  vykresliPozadiSveta(ctx, svet);
  hrac.vykresli(ctx);
  vykresliPoprediSveta(ctx, svet);

  // 4) Rozhraní: životy a nápověda.
  vykresliZivoty(ctx, hrac.zivoty);
  ctx.fillStyle = BARVY.text;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A/D chůze   W skok   S skrčení   S+W seskok   levé tl. střelba   pravé tl. kotoul   (fáze 1)', 24, 40);

  // 5) Při prohře přes vše ztmavení a nápis.
  if (stav === 'prohra') {
    vykresliProhru(ctx);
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
};

// --- Start ---
novaHra();
spustSmycku(aktualizuj, vykresli);
