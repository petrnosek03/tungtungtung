// =============================================================
// mesic.js – krvavý měsíc (obtížnost Krvavý měsíc)
// =============================================================
// Velký v pozadí menu, malý ve hře vedle času. Kreslí ho jedna
// funkce: rudý kotouč se září, tmavší "moře" a krátery, světlejší
// okraj nahoře vlevo a tmavý obrys jako všechno ve hře.
// =============================================================

import { BARVY } from './config.js';

// Moře a krátery jako [x, y, poloměr] v jednotkách poloměru měsíce
// (0,0 = střed, 1 = okraj).
const MORE = [[-0.32, -0.28, 0.34], [0.18, -0.38, 0.22], [0.28, 0.12, 0.3], [-0.12, 0.34, 0.24]];
const KRATERY = [[-0.55, 0.12, 0.1], [0.5, -0.12, 0.08], [0.05, -0.05, 0.07], [-0.2, -0.62, 0.06], [0.42, 0.52, 0.09], [-0.48, 0.55, 0.05]];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed
 * @param {number} y – střed
 * @param {number} r – poloměr
 * @param {boolean} [zare] – kreslit kolem záři (v menu ano, ve hře ne)
 */
export function kresliMesic(ctx, x, y, r, zare = true) {
  ctx.save();
  if (zare) {
    for (const [nasobek, barva] of [[1.55, 'rgba(200, 30, 30, 0.10)'], [1.3, 'rgba(210, 40, 36, 0.16)'], [1.12, 'rgba(230, 60, 48, 0.22)']]) {
      ctx.fillStyle = barva;
      ctx.beginPath();
      ctx.arc(x, y, r * nasobek, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Kotouč: světlejší nahoře vlevo, tmavší dole vpravo.
  const svetlo = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  svetlo.addColorStop(0, '#e8533f');
  svetlo.addColorStop(0.6, '#b8251f');
  svetlo.addColorStop(1, '#7a1214');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = svetlo;
  ctx.fill();

  // Všechno další jen uvnitř kotouče.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(90, 10, 14, 0.35)';
  for (const [mx, my, mr] of MORE) {
    ctx.beginPath();
    ctx.ellipse(x + mx * r, y + my * r, mr * r, mr * r * 0.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [kx, ky, kr] of KRATERY) {
    // Kráter: tmavá prohlubeň a světlý okraj na straně ke světlu.
    ctx.fillStyle = 'rgba(80, 8, 12, 0.45)';
    ctx.beginPath();
    ctx.arc(x + kx * r, y + ky * r, kr * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 140, 110, 0.45)';
    ctx.lineWidth = Math.max(1, r * 0.018);
    ctx.beginPath();
    ctx.arc(x + kx * r, y + ky * r, kr * r, Math.PI * 0.55, Math.PI * 1.45, false);
    ctx.stroke();
  }
  // Stín na pravé dolní straně – měsíc vypadá kulatý.
  const stin = ctx.createRadialGradient(x - r * 0.5, y - r * 0.5, r * 0.9, x - r * 0.3, y - r * 0.3, r * 1.9);
  stin.addColorStop(0, 'rgba(40, 0, 6, 0)');
  stin.addColorStop(1, 'rgba(40, 0, 6, 0.55)');
  ctx.fillStyle = stin;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Obrys
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = Math.max(2, r * 0.025);
  ctx.stroke();
  ctx.restore();
}
