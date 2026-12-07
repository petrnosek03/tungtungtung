// =============================================================
// menu.js – obrázek v úvodním menu (Sahur a všichni tři bossové)
// =============================================================
// Dřevěné desky jsou HTML (viz index.html). Aby některé postavy mohly
// být ZA deskou a jiné PŘED ní, kreslíme na dvě plátna:
//   #menu-pozadi  – leží pod deskami: krajina a Patapim,
//   #menu-popredi – leží nad deskami: Bombardiro, Ballerina, Sahur
//                   a kousek Patapima (nos a ruka na desce).
// Obrázek se nehýbe, proto ho stačí nakreslit jednou při načtení.
// Postavy kreslí stejný kód jako ve hře, jen jsou zvětšené.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { Hrac } from './hrac.js';
import { vykresliSahura } from './sahur.js';
import { Patapim } from './patapim/patapim.js';
import { vykresliObra } from './patapim/kresba.js';
import { vykresliBombardira } from './bombardiro/kresba.js';
import { Ballerina } from './ballerina/ballerina.js';

// Plátna mají dvojnásobné rozlišení, ať je obrázek ostrý i na velkém monitoru.
const ROZLISENI = 2;
const ZEM = 640; // y, kde začíná tráva

/** Nakreslí celý obrázek menu. Volá se jednou při startu. */
export function nakresliMenu() {
  const vzadu = pripravPlatno('menu-pozadi');
  krajina(vzadu);
  stin(vzadu, 273, 690, 190);
  patapim(vzadu);

  const vpredu = pripravPlatno('menu-popredi');
  // Z Patapima jen to, co přesahuje přes levý okraj desky: nos a ruka.
  vpredu.save();
  vpredu.beginPath();
  vpredu.rect(405, 225, 100, 265);
  vpredu.clip();
  patapim(vpredu);
  vpredu.restore();
  bombardiro(vpredu);
  ballerina(vpredu);
  sahur(vpredu);
}

/** Připraví plátno a vrátí jeho kontext; kreslí se v souřadnicích 1280 × 720. */
function pripravPlatno(id) {
  const platno = document.getElementById(id);
  platno.width = SIRKA_PLATNA * ROZLISENI;
  platno.height = VYSKA_PLATNA * ROZLISENI;
  const ctx = platno.getContext('2d');
  ctx.scale(ROZLISENI, ROZLISENI);
  return ctx;
}

/**
 * Posadí postavu nohama na místo (x, y) a zvětší ji.
 * @param {{x: number, y: number}} nohy – kde má postava nohy ve světě hry
 */
function postav(ctx, x, y, zvetseni, nohy, kresli) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(zvetseni, zvetseni);
  ctx.translate(-nohy.x, -nohy.y);
  kresli();
  ctx.restore();
}

function stin(ctx, x, y, sirka) {
  ctx.fillStyle = 'rgba(43, 26, 14, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y, sirka, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

// -------------------------------------------------------------
// Postavy
// -------------------------------------------------------------

/** Patapim: největší, vlevo za deskami. Rukou se drží okraje desky. */
function patapim(ctx) {
  const boss = new Patapim();
  boss.smer = 1;
  boss.cas = 1;
  boss.pohyb.ruce.predni = [129, -200]; // dlaň na okraji desky
  postav(ctx, 273, 690, 1.25, { x: boss.stredX, y: boss.spodek }, () => vykresliObra(ctx, boss));
}

/** Bombardiro: přilétá zprava a zakusuje se do rohu cedule. */
function bombardiro(ctx) {
  ctx.save();
  ctx.translate(1204, 126);
  ctx.rotate(0.08);
  ctx.scale(-1.45, 1.45);
  vykresliBombardira(ctx, {
    cas: 1, linka: 2.4, celist: 0.8, vrtule: 0.6, pohled: { x: 0.9, y: 0.4 }, vyraz: 'zly', zasazen: false, bomba: true,
  });
  ctx.restore();
}

/** Ballerina: vpravo na špičce, sukní přes okraj desky. */
function ballerina(ctx) {
  const boss = new Ballerina();
  boss.smer = -1;
  boss.cas = 1;
  boss.ruce = 'nahoru';
  boss.noha = { typ: 'arabeska', mira: 1 };
  boss.pohled = { x: -1, y: 0 };
  boss.posunPohyb();
  stin(ctx, 946, 690, 60);
  postav(ctx, 946, 690, 1.25, { x: boss.stredX, y: boss.spodek }, () => boss.vykresliPostavu(ctx));
}

/** Sahur: nejblíž k nám, před levým dolním rohem desky. */
function sahur(ctx) {
  const hrac = new Hrac(0, UROVEN_PODLAHY - 70);
  hrac.cas = 1;
  stin(ctx, 420, 706, 62);
  postav(ctx, 420, 706, 2.2, { x: hrac.x + hrac.sirka / 2, y: UROVEN_PODLAHY }, () => vykresliSahura(ctx, hrac));
}

// -------------------------------------------------------------
// Krajina: večerní obloha, slunce, mraky, kopce a tráva
// -------------------------------------------------------------

function krajina(ctx) {
  const obloha = ctx.createLinearGradient(0, 0, 0, ZEM);
  obloha.addColorStop(0, '#5b6f9a');
  obloha.addColorStop(0.55, '#d99a86');
  obloha.addColorStop(1, '#f8d79a');
  ctx.fillStyle = obloha;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  // Zapadající slunce za deskou, kolem něj dvě slabší záře.
  for (const [r, barva] of [[330, 'rgba(255, 236, 184, 0.18)'], [270, 'rgba(255, 236, 184, 0.28)'], [210, '#ffe6ab']]) {
    ctx.fillStyle = barva;
    ctx.beginPath();
    ctx.arc(SIRKA_PLATNA / 2, 500, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const [x, y, v] of [[95, 90, 1], [1190, 285, 0.9], [905, 250, 0.6]]) mrak(ctx, x, y, v);

  kopce(ctx, '#a9808a', [[0, 500], [190, 410, 380, 500], [560, 570, 760, 500], [980, 400, 1280, 490]]);
  kopce(ctx, '#7d8a66', [[0, 570], [260, 500, 520, 590], [760, 640, 960, 570], [1120, 520, 1280, 560]]);

  // Tráva s tmavým obrysem jako podlahy arén.
  ctx.fillStyle = '#5f8a3c';
  ctx.fillRect(0, ZEM, SIRKA_PLATNA, VYSKA_PLATNA - ZEM);
  ctx.fillStyle = BARVY.hracObrys;
  ctx.fillRect(0, ZEM, SIRKA_PLATNA, 4);
}

/** Pás kopců: první bod, pak oblouky [ohybX, ohybY, x, y]. */
function kopce(ctx, barva, [zacatek, ...oblouky]) {
  ctx.beginPath();
  ctx.moveTo(...zacatek);
  for (const oblouk of oblouky) ctx.quadraticCurveTo(...oblouk);
  ctx.lineTo(SIRKA_PLATNA, ZEM);
  ctx.lineTo(0, ZEM);
  ctx.closePath();
  ctx.fillStyle = barva;
  ctx.fill();
}

function mrak(ctx, x, y, velikost) {
  ctx.fillStyle = 'rgba(255, 238, 214, 0.75)';
  ctx.beginPath();
  for (const [dx, dy, r] of [[-62, 14, 20], [-32, 2, 32], [8, -8, 40], [46, 6, 28], [70, 16, 18]]) {
    ctx.moveTo(x + (dx + r) * velikost, y + dy * velikost);
    ctx.arc(x + dx * velikost, y + dy * velikost, r * velikost, 0, Math.PI * 2);
  }
  ctx.fill();
}
