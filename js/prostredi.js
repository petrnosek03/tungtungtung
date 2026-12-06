// =============================================================
// prostredi.js – pozadí a podlaha arény podle bosse
// =============================================================
//   'letiste' – Bombardiro: vojenské letiště (viz bombardiro/letiste.js),
//   'les'     – Patapim: stromy, koruny nahoře, potok vpravo,
//   'sal'     – Ballerina: bálový sál (viz ballerina/sal.js).
// Zatím jednoduché tvary – skutečná grafika přijde ve fázi 3.
// Všechna čísla jsou pevná (žádná náhoda), aby se les při každém
// snímku nekreslil jinak.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { vykresliSal } from './ballerina/sal.js';
import { vykresliLetiste } from './bombardiro/letiste.js';

/**
 * Nakreslí prostředí arény (za vším ostatním).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{boss: {prostredi: string}}} svet
 */
export function vykresliProstredi(ctx, svet) {
  if (svet.boss.prostredi === 'les') {
    vykresliLes(ctx);
  } else if (svet.boss.prostredi === 'sal') {
    vykresliSal(ctx, svet.boss);
  } else {
    vykresliLetiste(ctx, svet.boss);
  }
}

// Stromy v pozadí: [x středu, šířka kmene] – vzdálené (světlé).
const STROMY_VZADU = [[90, 46], [260, 34], [430, 52], [610, 38], [790, 48], [960, 36], [1130, 44]];

function vykresliLes(ctx) {
  // Obloha mezi stromy.
  ctx.fillStyle = BARVY.oblohaLes;
  ctx.fillRect(0, 0, SIRKA_PLATNA, UROVEN_PODLAHY);

  // Vzdálené stromy: světlé kmeny a kulaté koruny.
  ctx.fillStyle = BARVY.stromyVzadu;
  for (const [x, sirka] of STROMY_VZADU) {
    ctx.fillRect(x - sirka / 2, 60, sirka, UROVEN_PODLAHY - 60);
  }
  for (let x = 40; x < SIRKA_PLATNA; x += 110) {
    ctx.beginPath();
    ctx.arc(x, 150 + (x % 3) * 18, 80, 0, Math.PI * 2);
    ctx.fill();
  }

  // Potok vpravo vzadu (odtud přijde povodeň).
  ctx.fillStyle = BARVY.potok;
  ctx.beginPath();
  ctx.moveTo(SIRKA_PLATNA, UROVEN_PODLAHY - 70);
  ctx.quadraticCurveTo(1180, UROVEN_PODLAHY - 60, 1150, UROVEN_PODLAHY - 30);
  ctx.quadraticCurveTo(1120, UROVEN_PODLAHY - 5, 1060, UROVEN_PODLAHY);
  ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY);
  ctx.closePath();
  ctx.fill();

  // Dva velké stromy po krajích (do nich obr naráží a třese s nimi).
  ctx.fillStyle = BARVY.kmenStromu;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  for (const x of [-30, SIRKA_PLATNA - 60]) {
    ctx.fillRect(x, 0, 90, UROVEN_PODLAHY);
    ctx.strokeRect(x, 0, 90, UROVEN_PODLAHY);
  }

  // Koruny nahoře: pás tmavě zelených kruhů přes celou šířku.
  ctx.fillStyle = BARVY.koruny;
  for (let x = 0; x <= SIRKA_PLATNA; x += 70) {
    ctx.beginPath();
    ctx.arc(x, 10 + (x % 140 === 0 ? 0 : 22), 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lesní půda s pruhem trávy nahoře.
  ctx.fillStyle = BARVY.hlina;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA - UROVEN_PODLAHY);
  ctx.fillStyle = BARVY.trava;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, 10);
  // Trsy trávy (malé trojúhelníčky).
  ctx.beginPath();
  for (let x = 12; x < SIRKA_PLATNA; x += 47) {
    ctx.moveTo(x, UROVEN_PODLAHY + 2);
    ctx.lineTo(x + 6, UROVEN_PODLAHY - 10);
    ctx.lineTo(x + 12, UROVEN_PODLAHY + 2);
  }
  ctx.fill();
}
