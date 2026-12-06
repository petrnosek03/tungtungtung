// =============================================================
// prostredi.js – pozadí a podlaha arény podle bosse
// =============================================================
//   'letiste' – Bombardiro: obloha, věž, hangár, ranvej,
//   'les'     – Patapim: stromy, koruny nahoře, potok vpravo,
//   'sal'     – Ballerina: bálový sál – okna s nocí, sloupy, závěsy,
//               lustry se svíčkami a parket. Sál je potemnělý
//               a na baletku svítí reflektor.
// Zatím jednoduché tvary – skutečná grafika přijde ve fázi 3.
// Všechna čísla jsou pevná (žádná náhoda), aby se les při každém
// snímku nekreslil jinak.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from './config.js';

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

// -------------------------------------------------------------
// Bálový sál (Ballerina Cappuccina)
// -------------------------------------------------------------
const OKNA = [260, 640, 1020];   // středy vysokých oken
const SLOUPY = [450, 830];       // pilastry mezi okny
const LUSTRY = [450, 830];       // lustry visí nad sloupy

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./ballerina/ballerina.js').Ballerina} boss – kvůli
 *   času (houpání lustrů) a tmy s reflektorem
 */
function vykresliSal(ctx, boss) {
  const cas = boss.cas;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;

  // Stěna a tmavší obložení dole.
  ctx.fillStyle = BARVY.salStena;
  ctx.fillRect(0, 0, SIRKA_PLATNA, UROVEN_PODLAHY);
  ctx.fillStyle = BARVY.salStenaTmava;
  ctx.fillRect(0, UROVEN_PODLAHY - 130, SIRKA_PLATNA, 130);
  ctx.beginPath();
  ctx.moveTo(0, UROVEN_PODLAHY - 130);
  ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY - 130);
  ctx.stroke();
  // Kazetové obložení (obdélníčky).
  ctx.lineWidth = 2;
  for (let x = 20; x < SIRKA_PLATNA; x += 110) {
    ctx.strokeRect(x, UROVEN_PODLAHY - 112, 86, 92);
  }
  ctx.lineWidth = 3;

  // Vysoká okna s obloukem: noc, hvězdy, v prostředním měsíc.
  for (const stred of OKNA) {
    const levy = stred - 75;
    ctx.beginPath();
    ctx.moveTo(levy, UROVEN_PODLAHY - 150);
    ctx.lineTo(levy, 190);
    ctx.arc(stred, 190, 75, Math.PI, 0);
    ctx.lineTo(levy + 150, UROVEN_PODLAHY - 150);
    ctx.closePath();
    ctx.fillStyle = BARVY.salOkno;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = BARVY.salMesic;
    for (let i = 0; i < 7; i++) {
      // Hvězdy: pevné "náhodné" pozice z jednoduchého vzorce.
      const hx = levy + ((i * 53 + stred) % 140) + 5;
      const hy = 140 + ((i * 97 + stred * 3) % 260);
      ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(cas * 1.5 + i));
      ctx.fillRect(hx, hy, 3, 3);
    }
    ctx.globalAlpha = 1;
    if (stred === 640) {
      ctx.beginPath();
      ctx.arc(stred + 25, 190, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Rám a příčky.
    ctx.strokeStyle = BARVY.zlato;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(stred, 115);
    ctx.lineTo(stred, UROVEN_PODLAHY - 150);
    ctx.moveTo(levy, 300);
    ctx.lineTo(levy + 150, 300);
    ctx.stroke();
    ctx.strokeStyle = BARVY.hracObrys;
  }

  // Pilastry (ploché sloupy) s hlavicí.
  for (const x of SLOUPY) {
    ctx.fillStyle = BARVY.salSloup;
    ctx.fillRect(x - 26, 90, 52, UROVEN_PODLAHY - 220);
    ctx.strokeRect(x - 26, 90, 52, UROVEN_PODLAHY - 220);
    ctx.fillRect(x - 38, 76, 76, 18);
    ctx.strokeRect(x - 38, 76, 76, 18);
    ctx.beginPath();
    ctx.moveTo(x - 10, 100);
    ctx.lineTo(x - 10, UROVEN_PODLAHY - 140);
    ctx.moveTo(x + 10, 100);
    ctx.lineTo(x + 10, UROVEN_PODLAHY - 140);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 3;
  }

  // Římsa nahoře se zlatým proužkem.
  ctx.fillStyle = BARVY.salSloup;
  ctx.fillRect(0, 50, SIRKA_PLATNA, 26);
  ctx.strokeRect(-5, 50, SIRKA_PLATNA + 10, 26);
  ctx.fillStyle = BARVY.zlato;
  ctx.fillRect(0, 70, SIRKA_PLATNA, 4);

  // Závěsy po stranách a draperie nahoře.
  for (const strana of [-1, 1]) {
    const okraj = strana === -1 ? 0 : SIRKA_PLATNA;
    ctx.beginPath();
    ctx.moveTo(okraj, 0);
    ctx.lineTo(okraj - strana * 110, 0);
    ctx.quadraticCurveTo(okraj - strana * 60, 260, okraj - strana * 95, UROVEN_PODLAHY);
    ctx.lineTo(okraj, UROVEN_PODLAHY);
    ctx.closePath();
    ctx.fillStyle = BARVY.zaves;
    ctx.fill();
    ctx.stroke();
    // Záhyby.
    ctx.strokeStyle = BARVY.zavesTmavy;
    for (const k of [0.3, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(okraj - strana * 110 * k, 0);
      ctx.quadraticCurveTo(okraj - strana * 70 * k, 300, okraj - strana * 90 * k, UROVEN_PODLAHY);
      ctx.stroke();
    }
    ctx.strokeStyle = BARVY.hracObrys;
    // Zlatá šňůra, která závěs stahuje.
    ctx.fillStyle = BARVY.zlato;
    ctx.beginPath();
    ctx.arc(okraj - strana * 72, 330, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = BARVY.zaves;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= SIRKA_PLATNA; x += 160) {
    ctx.quadraticCurveTo(x + 80, 70, x + 160, 0);
  }
  ctx.lineTo(SIRKA_PLATNA, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lustry: řetěz, tělo, ramena se svíčkami; jemně se houpou.
  for (const x of LUSTRY) {
    const vychyl = Math.sin(cas * 1.2 + x) * 0.04;
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(vychyl);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 120);
    ctx.stroke();
    // Záře svíček (průhledné kruhy).
    for (const [sx, sy] of [[-64, 150], [-32, 160], [0, 164], [32, 160], [64, 150]]) {
      const zar = ctx.createRadialGradient(sx, sy - 14, 2, sx, sy - 14, 34);
      zar.addColorStop(0, 'rgba(255, 233, 168, 0.8)');
      zar.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = zar;
      ctx.fillRect(sx - 34, sy - 48, 68, 68);
    }
    ctx.strokeStyle = BARVY.zlato;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-64, 150);
    ctx.quadraticCurveTo(0, 200, 64, 150);
    ctx.stroke();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.fillStyle = BARVY.zlato;
    ctx.beginPath();
    ctx.ellipse(0, 150, 20, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [sx, sy] of [[-64, 150], [-32, 160], [0, 164], [32, 160], [64, 150]]) {
      ctx.fillStyle = BARVY.salco;
      ctx.fillRect(sx - 4, sy - 16, 8, 16);
      ctx.strokeRect(sx - 4, sy - 16, 8, 16);
      ctx.fillStyle = BARVY.valcikPlamen;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 3.5, 6 + Math.sin(cas * 12 + sx) * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Parket: řady prken s posunutými spárami a lesklá hrana.
  ctx.fillStyle = BARVY.parket;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, VYSKA_PLATNA - UROVEN_PODLAHY);
  ctx.strokeStyle = 'rgba(43, 26, 14, 0.45)';
  ctx.lineWidth = 2;
  for (let rada = 0; rada < 5; rada++) {
    const y = UROVEN_PODLAHY + rada * 22;
    ctx.fillStyle = rada % 2 === 0 ? BARVY.parketSvetly : BARVY.parket;
    ctx.fillRect(0, y, SIRKA_PLATNA, 22);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SIRKA_PLATNA, y);
    for (let x = (rada % 2) * 60; x < SIRKA_PLATNA; x += 120) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 22);
    }
    ctx.stroke();
  }
  ctx.fillStyle = BARVY.zlato;
  ctx.fillRect(0, UROVEN_PODLAHY, SIRKA_PLATNA, 4);
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;

  // Káva: celý sál zhnědne (režim "color" přebarví odstín, světla
  // a stíny zůstanou – jako stará fotka).
  if (boss.kavaTon > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.75 * boss.kavaTon;
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
    ctx.restore();
  }

  // Sál je potemnělý, na baletku svítí kužel reflektoru (viz BALLERINA.tma).
  if (boss.tma > 0) {
    const x = boss.x + boss.sirka / 2;
    ctx.save();
    ctx.fillStyle = `rgba(14, 8, 24, ${boss.tma})`;
    ctx.beginPath();
    ctx.rect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
    // Díra ve tmě = kužel světla (evenodd: rect minus kužel).
    ctx.moveTo(x - 50, 0);
    ctx.lineTo(x + 50, 0);
    ctx.lineTo(x + 170, UROVEN_PODLAHY + 30);
    ctx.lineTo(x - 170, UROVEN_PODLAHY + 30);
    ctx.closePath();
    ctx.fill('evenodd');
    // Teplé světlo v kuželu.
    ctx.fillStyle = `rgba(255, 233, 168, ${boss.tma * 0.25})`;
    ctx.beginPath();
    ctx.moveTo(x - 50, 0);
    ctx.lineTo(x + 50, 0);
    ctx.lineTo(x + 170, UROVEN_PODLAHY + 30);
    ctx.lineTo(x - 170, UROVEN_PODLAHY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
