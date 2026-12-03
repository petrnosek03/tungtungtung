// =============================================================
// main.js – vstupní bod hry
// =============================================================
// Tento soubor načítá stránka index.html. Jeho úkolem je jen
// "poskládat" hru z jednotlivých dílů:
//   - najít plátno (canvas) na stránce,
//   - vytvořit vstup (klávesnice, myš) a hráče,
//   - spustit herní smyčku.
// Samotná logika žije v ostatních souborech.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { spustSmycku } from './smycka.js';
import { Vstup } from './vstup.js';
import { Hrac } from './hrac.js';
import { vytvorArenu } from './svet.js';
import { prekryvaji } from './kolize.js';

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
const vstup = new Vstup(platno);
const svet = vytvorArenu();
const hrac = new Hrac(60, UROVEN_PODLAHY - 200); // začne kousek nad zemí a dopadne

// --- Jeden herní krok ---
function aktualizuj(dt) {
  hrac.aktualizuj(dt, vstup, svet);
  svet.terc.aktualizuj(dt);

  // Míčky: posunout a zkontrolovat zásah terče.
  for (const mic of svet.micky) {
    mic.aktualizuj(dt);
    if (mic.zivy && prekryvaji(mic.hitbox, svet.terc)) {
      svet.terc.zasazen();
      mic.zivy = false; // míček se o terč "rozbije"
    }
  }
  // filter() vytvoří nový seznam jen z míčků, které jsou pořád živé.
  // Tím se zbavíme těch, co vyletěly z obrazovky nebo něco trefily.
  svet.micky = svet.micky.filter((mic) => mic.zivy);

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

  // 3) Plošiny.
  for (const plosina of svet.plosiny) {
    plosina.vykresli(ctx);
  }

  // 4) Terč, hráč a míčky (míčky navrch, ať jsou vždy vidět).
  svet.terc.vykresli(ctx);
  hrac.vykresli(ctx);
  for (const mic of svet.micky) {
    mic.vykresli(ctx);
  }

  // 5) Nápověda k ovládání (dočasná, pro testování).
  ctx.fillStyle = BARVY.text;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A / D – chůze    W – skok    S – skrčení    S + W – seskok    levé tlačítko – střelba    (fáze 1)', 24, 40);
}

// --- Ladění ---
// Zpřístupníme si herní objekty v konzoli prohlížeče (F12 → Console).
// Napíšeš-li tam např. "ladeni.hrac", uvidíš aktuální pozici a rychlost
// Sahura. Hodí se při ladění i při automatickém testování.
window.ladeni = { hrac, vstup, svet, aktualizuj };

// --- Start ---
spustSmycku(aktualizuj, vykresli);
