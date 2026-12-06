// =============================================================
// rozhrani.js – herní rozhraní (HUD): životy, obrazovka konce
// =============================================================
// "HUD" (heads-up display) = informace nakreslené přes hru,
// které se nehýbou se světem – životy, později třeba čas.
// =============================================================

import { HRAC, SIRKA_PLATNA, VYSKA_PLATNA, BARVY } from './config.js';

/**
 * Životy vlevo nahoře jako baseballové míčky (stejné, jaké Sahur
 * odpaluje): celý míček = zbývající život, vybledlý = ztracený.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} zivoty – kolik životů hráči zbývá
 */
export function vykresliZivoty(ctx, zivoty) {
  for (let i = 0; i < HRAC.zivoty; i++) {
    const x = 40 + i * 44; // míčky vedle sebe s rozestupem 44 px
    const y = 80;
    vykresliMicekZivota(ctx, x, y, 16, i < zivoty);
  }
}

/**
 * Nakreslí jeden míček: bílý kruh se dvěma červenými švy.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed
 * @param {number} y – střed
 * @param {number} r – poloměr
 * @param {boolean} plny – zbývající život (true), nebo ztracený (false)
 */
export function vykresliMicekZivota(ctx, x, y, r, plny) {
  ctx.save();
  // Ztracený život: míček skoro průhledný – je vidět, kolik jich bylo.
  ctx.globalAlpha = plny ? 1 : 0.25;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.mic;
  ctx.fill();
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Švy: dva oblouky, jejichž středy leží mimo míček po stranách.
  ctx.strokeStyle = BARVY.svyMicku;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - r, y, r * 0.7, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + r, y, r * 0.7, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();
  ctx.restore();
}

/**
 * Ukazatel životů bosse: pruh nahoře uprostřed obrazovky.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./bombardiro/bombardiro.js').Bombardiro} boss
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
 * Čas běhu vpravo nahoře (minuty:sekundy).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} sekundy
 */
export function vykresliCas(ctx, sekundy) {
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'right';
  // Světlý obrys – čitelné i na tmavých korunách stromů.
  ctx.lineWidth = 5;
  ctx.strokeStyle = BARVY.pozadi;
  ctx.strokeText(formatujCas(sekundy), SIRKA_PLATNA - 30, 88);
  ctx.fillStyle = BARVY.text;
  ctx.fillText(formatujCas(sekundy), SIRKA_PLATNA - 30, 88);
  ctx.textAlign = 'left'; // vrátíme výchozí zarovnání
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
 * @param {string} [napoveda] – menší řádek dole (co stisknout)
 */
export function vykresliKonec(ctx, nadpis, podnadpis, napoveda = '') {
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
  ctx.font = '22px Georgia, serif';
  ctx.fillText(napoveda, SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 + 90);
  ctx.textAlign = 'left'; // vrátíme výchozí zarovnání
}

/**
 * Uzdravení po poraženém bossovi: nad Sahurem vyletí míček s "+1"
 * a během chvilky stoupá a mizí.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed nad Sahurem
 * @param {number} y – výška nad hlavou Sahura
 * @param {number} postup – 0 (začátek) až 1 (zmizelo)
 */
export function vykresliUzdraveni(ctx, x, y, postup) {
  const vyska = y - 20 - postup * 50; // stoupá
  ctx.save();
  ctx.globalAlpha = 1 - postup;       // mizí
  vykresliMicekZivota(ctx, x - 16, vyska, 14, true);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 5;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.fillStyle = BARVY.pozadi;
  ctx.strokeText('+1', x + 4, vyska + 11);
  ctx.fillText('+1', x + 4, vyska + 11);
  ctx.restore();
}
