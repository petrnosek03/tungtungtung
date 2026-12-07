// =============================================================
// prostredi.js – pozadí a podlaha arény podle bosse
// =============================================================
//   'letiste' – Bombardiro: vojenské letiště (viz bombardiro/letiste.js),
//   'les'     – Patapim: les s vodopádem a potokem (viz patapim/les.js),
//   'sal'     – Ballerina: bálový sál (viz ballerina/sal.js).
// =============================================================

import { vykresliSal } from './ballerina/sal.js';
import { vykresliLetiste } from './bombardiro/letiste.js';
import { vykresliLes } from './patapim/les.js';

/**
 * Nakreslí prostředí arény (za vším ostatním).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{boss: {prostredi: string}}} svet
 */
export function vykresliProstredi(ctx, svet) {
  if (svet.boss.prostredi === 'les') {
    vykresliLes(ctx, svet);
  } else if (svet.boss.prostredi === 'sal') {
    vykresliSal(ctx, svet.boss);
  } else {
    vykresliLetiste(ctx, svet.boss);
  }
}
