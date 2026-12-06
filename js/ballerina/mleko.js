// =============================================================
// mleko.js – konvička mléka: zařízení proti Ballerině
// =============================================================
//   1) Na polovině životů baletky spadne do sálu konvička (viz predmety.js).
//   2) Sahur ji sebere (hrac.zarizeni = 'mleko'). Baletka na to hned
//      odpoví druhou kávou (Ballerina.utokKvuliZarizeni).
//   3) Na nejvyšší kostce ho Sahur pravým tlačítkem vylije: káva
//      zbělá, baletka přijde o desetinu životů a krátce se jí zamotá
//      hlava (viz kava.js). Může hned, jak tam vyšplhá – nemusí čekat,
//      až hladina vystoupá. Rychlý hráč tak kávu ukončí dřív.
//   4) Zasáhne-li ho káva, nebo mléko nestihne vylít, přijde o něj.
// Jinde než na nejvyšší kostce klik nic neudělá (nejde ho vyplýtvat).
// =============================================================

import { MLEKO, BARVY } from '../config.js';
import { PadajiciPredmet } from '../predmety.js';

/** Konvička ležící v sále – dá se sebrat. */
export class MlekoPredmet extends PadajiciPredmet {
  /** @param {number} x – levý okraj */
  constructor(x) {
    super(x, MLEKO.sirka, MLEKO.vyska, 'mleko');
  }

  vykresliPredmet(ctx) {
    vykresliKonvicku(ctx, this.x + this.sirka / 2, this.y + this.vyska / 2, 1);
  }
}

/**
 * Nakreslí kovovou konvičku s mlékem (střed x, y).
 * @param {number} velikost – 1 = jako na zemi
 */
export function vykresliKonvicku(ctx, x, y, velikost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(velikost, velikost);
  ctx.lineJoin = 'round';
  // Ucho vpravo: tmavý obrys, v něm kov.
  for (const [sirka, barva] of [[9, BARVY.hracObrys], [4, BARVY.konvicka]]) {
    ctx.lineWidth = sirka;
    ctx.strokeStyle = barva;
    ctx.beginPath();
    ctx.arc(15, 2, 9, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  // Tělo s hubičkou vlevo.
  ctx.lineWidth = 3;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.fillStyle = BARVY.konvicka;
  ctx.beginPath();
  ctx.moveTo(-22, -20);
  ctx.lineTo(13, -20);
  ctx.lineTo(17, 20);
  ctx.lineTo(-17, 20);
  ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Mléko nahoře.
  ctx.fillStyle = BARVY.mleko;
  ctx.beginPath();
  ctx.ellipse(-2, -20, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
