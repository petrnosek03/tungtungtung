// =============================================================
// rozhrani.js – herní rozhraní (HUD): životy, obrazovka prohry
// =============================================================
// "HUD" (heads-up display) = informace nakreslené přes hru,
// které se nehýbou se světem – životy, později třeba čas.
// =============================================================

import { HRAC, SIRKA_PLATNA, VYSKA_PLATNA, BARVY } from './config.js';

/**
 * Nakreslí srdíčka vlevo nahoře: plná = zbývající životy,
 * prázdná (jen obrys) = ztracené.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} zivoty – kolik životů hráči zbývá
 */
export function vykresliZivoty(ctx, zivoty) {
  for (let i = 0; i < HRAC.zivoty; i++) {
    const x = 40 + i * 44; // srdíčka vedle sebe s rozestupem 44 px
    const y = 80;
    vykresliSrdce(ctx, x, y, 16, i < zivoty);
  }
}

/**
 * Nakreslí jedno srdce složené ze dvou půlkruhů nahoře a špičky dole.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed srdce
 * @param {number} y – střed srdce
 * @param {number} r – poloměr jednoho "oblouku"
 * @param {boolean} plne – vyplnit (true), nebo jen obrys (false)
 */
function vykresliSrdce(ctx, x, y, r, plne) {
  ctx.beginPath();
  // Levý oblouk, pravý oblouk (Math.PI = půlkruh)…
  ctx.arc(x - r / 2, y - r / 4, r / 2, Math.PI, 0);
  ctx.arc(x + r / 2, y - r / 4, r / 2, Math.PI, 0);
  // …a dvě čáry dolů do špičky.
  ctx.lineTo(x, y + r);
  ctx.closePath();

  if (plne) {
    ctx.fillStyle = BARVY.srdce;
    ctx.fill();
  }
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/**
 * Ukazatel životů bosse: pruh nahoře uprostřed obrazovky.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./bombardino/bombardino.js').Bombardino} boss
 */
export function vykresliZivotyBosse(ctx, boss) {
  const sirka = 400;
  const vyska = 16;
  const x = (SIRKA_PLATNA - sirka) / 2;
  const y = 70;
  const podil = boss.zivoty / boss.maxZivoty; // 1 = plné, 0 = poražen

  ctx.fillStyle = BARVY.stin;
  ctx.fillRect(x, y, sirka, vyska);
  ctx.fillStyle = BARVY.zivotyBosse;
  ctx.fillRect(x, y, sirka * podil, vyska);
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, sirka, vyska);
}

/**
 * Převede sekundy na text "minuty:sekundy", např. 83.45 → "1:23".
 * @param {number} sekundy
 * @returns {string}
 */
export function formatujCas(sekundy) {
  // Nejdřív celé sekundy (zaokrouhlené dolů, jako na stopkách),
  // pak je rozdělíme na minuty a zbytek.
  const celkem = Math.floor(sekundy);
  const minuty = Math.floor(celkem / 60);
  const zbytek = celkem % 60; // % = zbytek po dělení
  // padStart doplní nulu zleva (7 → "07"), aby to vypadalo jako "1:07".
  return `${minuty}:${String(zbytek).padStart(2, '0')}`;
}

/**
 * Ztmaví celou obrazovku a napíše velký nadpis a menší řádek pod něj.
 * Používá se pro prohru i výhru.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} nadpis
 * @param {string} podnadpis
 */
export function vykresliKonec(ctx, nadpis, podnadpis) {
  // Poloprůhledný tmavý obdélník přes celé plátno.
  // Čtvrté číslo v rgba() je průhlednost: 0 = nevidět, 1 = plné.
  ctx.fillStyle = 'rgba(29, 20, 12, 0.7)';
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  ctx.fillStyle = BARVY.pozadi;
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(nadpis, SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 - 20);
  ctx.font = '28px Georgia, serif';
  ctx.fillText(podnadpis, SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 + 40);
  ctx.textAlign = 'left'; // vrátíme výchozí zarovnání
}
