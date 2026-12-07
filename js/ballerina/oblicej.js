// =============================================================
// oblicej.js – výrazy ve tváři Balleriny
// =============================================================
// Každý výraz je jen složení tří dílků: oči, pusa a obočí.
// Který se použije, rozhoduje Ballerina (viz "vyraz" v ballerina.js).
//   obočí: 0 = není vidět, kladné = zamračené, záporné = ustarané.
// =============================================================

import { BARVY } from '../config.js';

export const VYRAZY = {
  usmev: { oci: 'otevrene', pusa: 'usmev', oboci: 0 },
  lstiva: { oci: 'privrene', pusa: 'usklebek', oboci: 0.5 },       // stuha, káva
  soustredena: { oci: 'privrene', pusa: 'mala', oboci: 0.8 },      // talíř
  zpiva: { oci: 'stesti', pusa: 'zpev', oboci: 0 },                // noty
  nadsena: { oci: 'otevrene', pusa: 'smich', oboci: 0 },           // skok
  fouka: { oci: 'stesti', pusa: 'fouka', oboci: 0 },               // bubliny
  zasnena: { oci: 'zavrene', pusa: 'usmev', oboci: 0 },            // valčík, poklona
  bolest: { oci: 'zmacknute', pusa: 'o', oboci: 0 },               // zásah míčkem
  omamena: { oci: 'spiraly', pusa: 'o', oboci: 0 },                // mléko v kávě
  vydesena: { oci: 'otevrene', pusa: 'smutna', oboci: -1 },        // prohrává
  omdleva: { oci: 'zavrene', pusa: 'o', oboci: -0.8 },
  lezi: { oci: 'zavrene', pusa: 'smutna', oboci: -0.8 },
};

/**
 * Nakreslí obličej.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{oci: string, pusa: string, oboci: number}} vyraz
 * @param {object} kde
 * @param {number} kde.x – střed obličeje
 * @param {number} kde.y – výška očí
 * @param {number} kde.pohledX – kam se dívá (-1 až 1)
 * @param {number} kde.pohledY
 * @param {boolean} kde.mrk – právě mrká
 * @param {boolean} kde.zuriva – v zuřivosti se mračí a je víc červená
 * @param {number} kde.cas
 */
export function vykresliOblicej(ctx, vyraz, { x, y, pohledX, pohledY, mrk, zuriva, cas }) {
  const oci = mrk && vyraz.oci === 'otevrene' ? 'zavrene' : vyraz.oci;
  // Smutná se nemračí ani v zuřivosti.
  const oboci = vyraz.oboci < 0 ? vyraz.oboci : Math.max(vyraz.oboci, zuriva ? 0.8 : 0);
  ctx.save();
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tvářičky.
  ctx.fillStyle = zuriva ? 'rgba(235, 95, 120, 0.7)' : 'rgba(242, 140, 160, 0.55)';
  for (const ven of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + ven * 38, y + 18, zuriva ? 10 : 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ven of [-1, 1]) {
    // ven = strana vnějšího koutku
    kresliOko(ctx, oci, x + ven * 22, y, ven, pohledX, pohledY, zuriva);
    if (oboci !== 0) kresliOboci(ctx, x + ven * 22, y - 22, ven, oboci);
  }
  kresliPusu(ctx, vyraz.pusa, x, y + 26, pohledX, cas);
  ctx.restore();
}

/** Linka vytažená od oka do strany ("zub"). */
function kresliLinku(ctx, x, y, ven) {
  ctx.beginPath();
  ctx.moveTo(x + ven * 5, y - 12);
  ctx.quadraticCurveTo(x + ven * 15, y - 10, x + ven * 24, y - 14);
  ctx.quadraticCurveTo(x + ven * 19, y - 4, x + ven * 9, y + 2);
  ctx.closePath();
  ctx.fill();
}

function kresliOko(ctx, druh, x, y, ven, pohledX, pohledY, zuriva) {
  ctx.fillStyle = BARVY.hracObrys;
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (druh === 'spiraly') { // omámená "@"
    ctx.lineWidth = 3;
    ctx.arc(x, y, 9, 0, Math.PI * 1.7);
    ctx.stroke();
    return;
  }
  if (druh === 'zmacknute') { // "> <"
    ctx.moveTo(x + ven * 11, y - 9);
    ctx.lineTo(x - ven * 8, y);
    ctx.lineTo(x + ven * 11, y + 9);
    ctx.stroke();
    return;
  }
  if (druh === 'zavrene' || druh === 'stesti') {
    // Víčko: oblouček dolů (spí, mrká), nebo nahoru (šťastná "^ ^").
    const zavrene = druh === 'zavrene';
    const zaklad = zavrene ? y : y + 5;
    ctx.moveTo(x - ven * 12, zaklad);
    ctx.quadraticCurveTo(x, zaklad + (zavrene ? 14 : -14), x + ven * 12, zaklad);
    // Řasa do strany (u zavřených očí dolů – nahoru by vypadala naštvaně).
    ctx.moveTo(x + ven * 9, zaklad + (zavrene ? 4 : -4));
    ctx.lineTo(x + ven * 19, zaklad + (zavrene ? 7 : -7));
    ctx.stroke();
    return;
  }
  // Jednoduché tmavé oko s linkou, kouká za Sahurem.
  const ox = x + pohledX * 3;
  const oy = y + pohledY * 2;
  ctx.save();
  if (druh === 'privrene') {
    // Horní víčko: oko je nahoře rovně uříznuté.
    ctx.rect(x - 40, y - 3, 80, 40);
    ctx.clip();
  }
  ctx.beginPath();
  ctx.ellipse(ox, oy, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  if (druh === 'otevrene') kresliLinku(ctx, ox, oy, ven);
  // V zuřivosti jí v očích žhne červená duhovka.
  if (zuriva) {
    ctx.beginPath();
    ctx.ellipse(ox + pohledX * 2, oy + 2, 7, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.zurivyMesic;
    ctx.fill();
  }
  // Odlesk až nakonec, ať ho linka nepřekryje; posune se směrem pohledu.
  ctx.beginPath();
  ctx.arc(ox + pohledX * 3 - 1, oy + (druh === 'privrene' ? 3 : -5), 3.5, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.zuby;
  ctx.fill();
  ctx.restore();
  if (druh === 'privrene') {
    ctx.beginPath();
    ctx.moveTo(x - ven * 13, y - 2);
    ctx.lineTo(x + ven * 11, y - 4);
    ctx.lineTo(x + ven * 23, y - 10);
    ctx.stroke();
  }
}

function kresliOboci(ctx, x, y, ven, sila) {
  ctx.lineWidth = 4;
  ctx.beginPath();
  // Zamračené: vnitřní konec níž; ustarané: vnitřní konec výš.
  ctx.moveTo(x - ven * 13, y + sila * 6);
  ctx.quadraticCurveTo(x, y - 1, x + ven * 12, y - sila * 4);
  ctx.stroke();
}

function kresliPusu(ctx, druh, x, y, pohledX, cas) {
  ctx.lineWidth = 3;
  ctx.fillStyle = BARVY.hracObrys;
  ctx.beginPath();
  switch (druh) {
    case 'o':
      ctx.ellipse(x, y + 2, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'zpev': { // otevírá se do melodie
      const otevreni = 0.5 + 0.5 * Math.abs(Math.sin(cas * 7));
      ctx.ellipse(x, y + 2, 7, 4 + 7 * otevreni, 0, 0, Math.PI * 2);
      ctx.fill();
      jazyk(ctx, x, y + 5 + 5 * otevreni, 5);
      break;
    }
    case 'smich': // otevřený úsměv
      ctx.moveTo(x - 13, y - 4);
      ctx.quadraticCurveTo(x, y - 1, x + 13, y - 4);
      ctx.quadraticCurveTo(x + 10, y + 13, x, y + 13);
      ctx.quadraticCurveTo(x - 10, y + 13, x - 13, y - 4);
      ctx.fill();
      ctx.stroke();
      jazyk(ctx, x, y + 9, 6);
      break;
    case 'fouka': // našpulené rty
      ctx.ellipse(x + pohledX * 3, y + 1, 5, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.ruzovaTmava;
      ctx.fill();
      ctx.stroke();
      break;
    case 'usklebek': { // jeden koutek výš (ten, kam se dívá)
      const s = pohledX < 0 ? -1 : 1;
      ctx.moveTo(x - s * 9, y + 2);
      ctx.quadraticCurveTo(x + s * 4, y + 9, x + s * 14, y - 5);
      ctx.stroke();
      break;
    }
    case 'mala':
      ctx.moveTo(x - 6, y + 3);
      ctx.lineTo(x + 6, y + 3);
      ctx.stroke();
      break;
    case 'smutna':
      ctx.arc(x, y + 12, 10, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
      break;
    default: // úsměv
      ctx.arc(x, y - 8, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
  }
}

function jazyk(ctx, x, y, sirka) {
  ctx.beginPath();
  ctx.ellipse(x, y, sirka, 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = BARVY.stuha;
  ctx.fill();
}
