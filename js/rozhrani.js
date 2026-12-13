// =============================================================
// rozhrani.js – herní rozhraní (HUD): životy, čas, prkno s nápisem
// =============================================================
// "HUD" (heads-up display) = informace nakreslené přes hru,
// které se nehýbou se světem – životy, později třeba čas.
// =============================================================

import { kresliMesic } from './mesic.js';
import { kresliDuhu } from './duha.js';
import { HRAC, SIRKA_PLATNA, BARVY } from './config.js';

/**
 * Životy vlevo nahoře jako baseballové míčky (stejné, jaké Sahur
 * odpaluje): celý míček = zbývající život, vybledlý = ztracený.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} zivoty – kolik životů hráči zbývá
 */
export function vykresliZivoty(ctx, zivoty, ikona = vykresliMicekZivota) {
  for (let i = 0; i < HRAC.zivoty; i++) {
    const x = 40 + i * 44; // míčky vedle sebe s rozestupem 44 px
    const y = 80;
    ikona(ctx, x, y, 16, i < zivoty);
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
/**
 * Ukazatele výkonu (FPS, odezva…) malým písmem pod časem.
 * Jen když si je hráč zapne v Nastavení.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 */
export function vykresliUkazatele(ctx, text) {
  ctx.save();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = BARVY.pozadi;
  ctx.strokeText(text, SIRKA_PLATNA - 30, 114);
  ctx.fillStyle = BARVY.text;
  ctx.fillText(text, SIRKA_PLATNA - 30, 114);
  ctx.restore();
}

/**
 * Čas běhu vpravo nahoře. Vlevo od něj značka obtížnosti, ať je vidět,
 * v jaké se hraje: Lehká malá duha, Krvavý měsíc rudý měsíc.
 * @param {string} [obtiznost] – 'lehka', 'normalni', 'krvava'
 */
export function vykresliCas(ctx, sekundy, obtiznost = 'normalni') {
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'right';
  const vlevo = SIRKA_PLATNA - 30 - ctx.measureText(formatujCas(sekundy)).width;
  if (obtiznost === 'krvava') kresliMesic(ctx, vlevo - 22, 78, 12, false);
  if (obtiznost === 'lehka') kresliDuhu(ctx, vlevo - 24, 88, 15, 2.6);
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
 * Dřevěné prkno s vyřezaným nápisem (jmenovka bosse). Stejné dřevo
 * jako desky menu v css/styl.css: obrys, jedna barva, světlá hrana.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} stredX
 * @param {number} y – horní hrana
 * @param {number} sirka
 * @param {number} vyska
 * @param {string} text
 * @param {number} velikost – velikost písma v px
 */
export function vykresliPrkno(ctx, stredX, y, sirka, vyska, text, velikost) {
  const x = stredX - sirka / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, sirka, vyska, 10);
  ctx.fillStyle = '#cb9259';
  ctx.fill();
  ctx.fillStyle = '#e3b677';
  ctx.fillRect(x + 8, y + 4, sirka - 16, 4); // světlá horní hrana
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 5;
  ctx.stroke();
  // Vyřezaný text: nejdřív světlá hrana o kousek níž, přes ni tmavá písmena.
  ctx.font = `bold ${velikost}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 226, 173, 0.4)';
  ctx.fillText(text, stredX, y + vyska / 2 + 4);
  ctx.fillStyle = '#1c0f06';
  ctx.fillText(text, stredX, y + vyska / 2 + 2);
  ctx.restore();
}

/**
 * Uzdravení po poraženém bossovi: nad Sahurem vyletí míček s "+1"
 * a během chvilky stoupá a mizí.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed nad Sahurem
 * @param {number} y – výška nad hlavou Sahura
 * @param {number} postup – 0 (začátek) až 1 (zmizelo)
 * @param {Function} [ikona] – čím se kreslí život (v coopu má Cappuccino zrno)
 */
export function vykresliUzdraveni(ctx, x, y, postup, ikona = vykresliMicekZivota) {
  const vyska = y - 20 - postup * 50; // stoupá
  ctx.save();
  ctx.globalAlpha = 1 - postup;       // mizí
  ikona(ctx, x - 16, vyska, 14, true);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 5;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.fillStyle = BARVY.pozadi;
  ctx.strokeText('+1', x + 4, vyska + 11);
  ctx.fillText('+1', x + 4, vyska + 11);
  ctx.restore();
}

/**
 * Červená šipka dolů – ukazuje, na koho boss míří (hra pro dva).
 * @param {number} x – střed
 * @param {number} y – hrot šipky
 */
export function vykresliSipkuCile(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);        // hrot
  ctx.lineTo(-9, -11);
  ctx.lineTo(-3.5, -11);
  ctx.lineTo(-3.5, -24);
  ctx.lineTo(3.5, -24);
  ctx.lineTo(3.5, -11);
  ctx.lineTo(9, -11);
  ctx.closePath();
  ctx.fillStyle = '#e0352b';
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.stroke();
  ctx.restore();
}
