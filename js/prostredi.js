// =============================================================
// prostredi.js – pozadí a podlaha arény podle bosse
// =============================================================
//   'letiste' – Bombardiro: obloha, věž, hangár, ranvej,
//   'les'     – Patapim: stromy, koruny nahoře, potok vpravo,
//   'sal'     – Ballerina: bálový sál (viz ballerina/sal.js).
// Zatím jednoduché tvary – skutečná grafika přijde ve fázi 3.
// Všechna čísla jsou pevná (žádná náhoda), aby se les při každém
// snímku nekreslil jinak.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';
import { vykresliSal } from './ballerina/sal.js';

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
    vykresliLetiste(ctx);
  }
}

// Mraky: [x středu, y, velikost] – pevně dané.
const MRAKY = [[150, 150, 1], [470, 110, 0.8], [800, 170, 1.2], [1120, 120, 0.9]];

function vykresliLetiste(ctx) {
  // Obloha.
  ctx.fillStyle = BARVY.oblohaLetiste;
  ctx.fillRect(0, 0, SIRKA_PLATNA, UROVEN_PODLAHY);

  // Mraky: tři kruhy vedle sebe.
  ctx.fillStyle = BARVY.mrak;
  for (const [x, y, v] of MRAKY) {
    for (const [dx, dy, r] of [[-40, 8, 30], [0, 0, 42], [42, 10, 28]]) {
      ctx.beginPath();
      ctx.arc(x + dx * v, y + dy * v, r * v, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vzdálené kopce na obzoru.
  ctx.fillStyle = BARVY.kopce;
  ctx.beginPath();
  ctx.moveTo(0, UROVEN_PODLAHY);
  ctx.lineTo(0, UROVEN_PODLAHY - 90);
  ctx.quadraticCurveTo(220, UROVEN_PODLAHY - 170, 430, UROVEN_PODLAHY - 95);
  ctx.quadraticCurveTo(640, UROVEN_PODLAHY - 30, 860, UROVEN_PODLAHY - 120);
  ctx.quadraticCurveTo(1060, UROVEN_PODLAHY - 190, SIRKA_PLATNA, UROVEN_PODLAHY - 100);
  ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;

  // Řídicí věž vlevo: sloup a prosklená kabina nahoře.
  ctx.fillStyle = BARVY.budova;
  ctx.fillRect(110, UROVEN_PODLAHY - 250, 50, 250);
  ctx.strokeRect(110, UROVEN_PODLAHY - 250, 50, 250);
  ctx.fillRect(90, UROVEN_PODLAHY - 300, 90, 50);
  ctx.strokeRect(90, UROVEN_PODLAHY - 300, 90, 50);
  ctx.fillStyle = BARVY.okno;
  ctx.fillRect(98, UROVEN_PODLAHY - 292, 74, 22);
  ctx.strokeRect(98, UROVEN_PODLAHY - 292, 74, 22);

  // Hangár vpravo: půlkruhová střecha a vrata.
  ctx.fillStyle = BARVY.budova;
  ctx.beginPath();
  ctx.moveTo(900, UROVEN_PODLAHY);
  ctx.lineTo(900, UROVEN_PODLAHY - 110);
  ctx.quadraticCurveTo(1060, UROVEN_PODLAHY - 250, 1220, UROVEN_PODLAHY - 110);
  ctx.lineTo(1220, UROVEN_PODLAHY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BARVY.vrata;
  ctx.fillRect(990, UROVEN_PODLAHY - 120, 140, 120);
  ctx.strokeRect(990, UROVEN_PODLAHY - 120, 140, 120);
  ctx.beginPath();
  for (let x = 1018; x < 1130; x += 28) {
    ctx.moveTo(x, UROVEN_PODLAHY - 120);
    ctx.lineTo(x, UROVEN_PODLAHY);
  }
  ctx.stroke();

  // Větrný rukáv na tyči (uprostřed vzadu).
  ctx.beginPath();
  ctx.moveTo(620, UROVEN_PODLAHY);
  ctx.lineTo(620, UROVEN_PODLAHY - 130);
  ctx.stroke();
  ctx.fillStyle = BARVY.rukav;
  ctx.beginPath();
  ctx.moveTo(620, UROVEN_PODLAHY - 130);
  ctx.lineTo(680, UROVEN_PODLAHY - 122);
  ctx.lineTo(680, UROVEN_PODLAHY - 108);
  ctx.lineTo(620, UROVEN_PODLAHY - 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ranvej: asfalt, nahoře pruh trávy a uprostřed přerušovaná čára.
  ctx.fillStyle = BARVY.asfalt;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA - UROVEN_PODLAHY);
  ctx.fillStyle = BARVY.trava;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, 8);
  ctx.fillStyle = BARVY.caraRanveje;
  for (let x = 20; x < SIRKA_PLATNA; x += 120) {
    ctx.fillRect(x, UROVEN_PODLAHY + 45, 70, 8);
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
