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
 * Ztmaví celou obrazovku a napíše, že Sahur prohrál.
 * @param {CanvasRenderingContext2D} ctx
 */
export function vykresliProhru(ctx) {
  // Poloprůhledný tmavý obdélník přes celé plátno.
  // Čtvrté číslo v rgba() je průhlednost: 0 = nevidět, 1 = plné.
  ctx.fillStyle = 'rgba(29, 20, 12, 0.7)';
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  ctx.fillStyle = BARVY.pozadi;
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Sahur padl!', SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 - 20);
  ctx.font = '28px Georgia, serif';
  ctx.fillText('Stiskni W pro nový pokus', SIRKA_PLATNA / 2, VYSKA_PLATNA / 2 + 40);
  ctx.textAlign = 'left'; // vrátíme výchozí zarovnání
}
