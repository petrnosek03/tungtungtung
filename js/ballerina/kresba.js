// =============================================================
// kresba.js – drobné kresby Balleriny sdílené víc soubory
// =============================================================

import { BARVY } from '../config.js';

/** Talířek viděný z boku (elipsa se zlatým proužkem). */
export function vykresliTalirek(ctx, x, y, otoceni) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(otoceni);
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.talirek;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -1, 12, 3, 0, 0, Math.PI * 2);
  ctx.strokeStyle = BARVY.zlato;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

