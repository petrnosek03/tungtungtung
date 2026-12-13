// =============================================================
// duha.js – duha (obtížnost Lehká)
// =============================================================
// Velká v pozadí menu, malá ve hře vedle času. Pět plochých pruhů
// s tmavým obrysem jako všechno ve hře; kreslí se jen horní půlka
// kruhu (konce se schovají za kopce, nebo stojí na řádku času).
// =============================================================

import { BARVY } from './config.js';

const PRUHY = ['#e0533f', '#f39a3c', '#f6d365', '#7dbb57', '#5b9bd5'];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed oblouku
 * @param {number} y – střed oblouku (spodní okraj duhy)
 * @param {number} r – vnější poloměr
 * @param {number} sirka – šířka jednoho pruhu
 */
export function kresliDuhu(ctx, x, y, r, sirka) {
  ctx.save();
  ctx.lineCap = 'butt';
  PRUHY.forEach((barva, i) => {
    ctx.beginPath();
    ctx.arc(x, y, r - sirka * (i + 0.5), Math.PI, 0);
    ctx.strokeStyle = barva;
    ctx.lineWidth = sirka + 0.5; // přesah, ať mezi pruhy nesvítí škvíra
    ctx.stroke();
  });
  // Obrys zvenku a zevnitř.
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = Math.max(1.5, sirka * 0.3);
  for (const polomer of [r, r - sirka * PRUHY.length]) {
    ctx.beginPath();
    ctx.arc(x, y, polomer, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}
