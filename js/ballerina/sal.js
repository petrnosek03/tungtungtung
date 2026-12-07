// =============================================================
// sal.js – bálový sál Balleriny: kulisy, světla a opona
// =============================================================
// Sál žije, ale nikde se nic neukládá: všechno se počítá z času
// baletky (boss.cas). Stejný čas = stejný obrázek.
//   - obloha za okny: blikající hvězdy, měsíc, mraky a občas
//     padající hvězda, která přeletí za všemi okny,
//   - lustry se houpou jako kyvadla (po dopadu nebo ráně víc – viz
//     boss.houpani), plameny svíček se nahýbají proti pohybu,
//   - měsíc a svíčky se odrážejí v naleštěném parketu,
//   - v kuželu reflektoru poletuje prach,
//   - v zuřivosti (boss.zare) zrudne obloha, měsíc, svíčky i reflektor,
//   - opona: otevře se v úvodu a zavře po porážce.
// =============================================================

import { SAL, SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';

const OKNA = [260, 640, 1020];   // středy vysokých oken
const SLOUPY = [450, 830];       // pilastry mezi okny
const LUSTRY = [450, 830];       // lustry visí nad sloupy
const MESIC = { x: 678, y: 188, r: 32 };
// Hvězdy v okně (od jeho levého okraje); v každém okně jinak posunuté.
const HVEZDY = [[18, 150], [112, 142], [52, 205], [133, 236], [88, 262], [24, 318], [120, 345], [66, 372], [38, 428], [128, 440]];
// Svíčky na lustru (x, y od závěsu).
const SVICKY = [[-64, 150], [-32, 160], [0, 164], [32, 160], [64, 150]];

/**
 * Nakreslí celý sál (za vším ostatním).
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./ballerina.js').Ballerina} boss
 */
export function vykresliSal(ctx, boss) {
  const cas = boss.cas;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  vykresliStenu(ctx);
  for (const stred of OKNA) vykresliOkno(ctx, stred, cas, boss.zare);
  vykresliSloupy(ctx);
  vykresliZavesy(ctx, cas);
  for (const x of LUSTRY) vykresliLustr(ctx, x, boss);
  vykresliParket(ctx);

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

  vykresliTmu(ctx, boss);
  // Světla až NA tmu – jinak by je zhasla.
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(MESIC.x, MESIC.y, MESIC.r, 0, Math.PI * 2); // jen kotouč měsíce
  ctx.clip();
  vykresliMesic(ctx, boss.zare);
  ctx.restore();
  vykresliOdrazy(ctx, boss);
  for (const x of LUSTRY) vykresliPlameny(ctx, x, boss);
}

// -------------------------------------------------------------
// Kulisy
// -------------------------------------------------------------

/** Stěna a tmavší kazetové obložení dole. */
function vykresliStenu(ctx) {
  ctx.fillStyle = BARVY.salStena;
  ctx.fillRect(0, 0, SIRKA_PLATNA, UROVEN_PODLAHY);
  ctx.fillStyle = BARVY.salStenaTmava;
  ctx.fillRect(0, UROVEN_PODLAHY - 130, SIRKA_PLATNA, 130);
  ctx.beginPath();
  ctx.moveTo(0, UROVEN_PODLAHY - 130);
  ctx.lineTo(SIRKA_PLATNA, UROVEN_PODLAHY - 130);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let x = 20; x < SIRKA_PLATNA; x += 110) {
    ctx.strokeRect(x, UROVEN_PODLAHY - 112, 86, 92);
  }
  ctx.lineWidth = 3;
}

/** Vysoké okno s obloukem. Obloha je jedna společná – okno je jen výřez. */
function vykresliOkno(ctx, stred, cas, zare) {
  const levy = stred - 75;
  const ram = new Path2D();
  ram.moveTo(levy, UROVEN_PODLAHY - 150);
  ram.lineTo(levy, 190);
  ram.arc(stred, 190, 75, Math.PI, 0);
  ram.lineTo(levy + 150, UROVEN_PODLAHY - 150);
  ram.closePath();

  ctx.save();
  ctx.clip(ram);
  ctx.fillStyle = BARVY.salOkno;
  ctx.fillRect(levy, 100, 150, UROVEN_PODLAHY);
  if (zare > 0) {
    // Zuřivost: přes modrou oblohu se rozlije rudá.
    ctx.globalAlpha = zare;
    ctx.fillStyle = BARVY.zurivaObloha;
    ctx.fillRect(levy, 100, 150, UROVEN_PODLAHY);
    ctx.globalAlpha = 1;
  }
  // Hvězdy blikají, každá jinak rychle.
  ctx.fillStyle = BARVY.salMesic;
  for (const [i, [px, hy]] of HVEZDY.entries()) {
    const hx = levy + ((px + stred) % 150);
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(cas * (0.8 + (i % 3) * 0.4) + i * 2));
    ctx.beginPath();
    ctx.arc(hx, hy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  vykresliMesic(ctx, zare);
  vykresliPadajiciHvezdu(ctx, cas);
  vykresliMraky(ctx, cas);
  ctx.restore();

  // Rám a příčky.
  ctx.strokeStyle = BARVY.zlato;
  ctx.lineWidth = 5;
  ctx.stroke(ram);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(stred, 115);
  ctx.lineTo(stred, UROVEN_PODLAHY - 150);
  ctx.moveTo(levy, 300);
  ctx.lineTo(levy + 150, 300);
  ctx.stroke();
  ctx.strokeStyle = BARVY.hracObrys;
}

/** Měsíc se září a pár krátery; v zuřivosti (zare 0–1) krvavý. */
function vykresliMesic(ctx, zare) {
  kresliMesic(ctx, BARVY.salMesic, '246, 236, 200', MESIC.r * 3);
  if (zare === 0) return;
  // Rudý měsíc se kreslí přes obyčejný a postupně ho zakryje.
  ctx.save();
  ctx.globalAlpha *= zare;
  kresliMesic(ctx, BARVY.zurivyMesic, '255, 70, 60', MESIC.r * 5);
  ctx.restore();
}

function kresliMesic(ctx, barva, barvaZare, dosah) {
  const { x, y, r } = MESIC;
  const zar = ctx.createRadialGradient(x, y, r, x, y, dosah);
  zar.addColorStop(0, `rgba(${barvaZare}, 0.45)`);
  zar.addColorStop(1, `rgba(${barvaZare}, 0)`);
  ctx.fillStyle = zar;
  ctx.fillRect(x - dosah, y - dosah, dosah * 2, dosah * 2);
  ctx.fillStyle = barva;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 80, 50, 0.3)';
  for (const [kx, ky, kr] of [[-12, -8, 7], [10, 6, 9], [-6, 16, 5], [14, -16, 4]]) {
    ctx.beginPath();
    ctx.arc(x + kx, y + ky, kr, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Dva dlouhé mraky, které pomalu plují přes celou oblohu. */
function vykresliMraky(ctx, cas) {
  ctx.fillStyle = 'rgba(120, 135, 175, 0.4)';
  for (const [y, rychlost, posun] of [[222, 14, 500], [345, 9, 1150]]) {
    const x = ((posun + cas * rychlost) % (SIRKA_PLATNA + 400)) - 200;
    ctx.beginPath();
    ctx.ellipse(x, y, 95, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 45, y - 8, 55, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Padající hvězda: jednou za SAL.hvezdaKazdych přeletí za všemi okny. */
function vykresliPadajiciHvezdu(ctx, cas) {
  const { hvezdaKazdych, hvezdaLeti, hvezdaPoprve } = SAL;
  const odZacatku = cas - hvezdaPoprve;
  if (odZacatku < 0) return;
  const t = (odZacatku % hvezdaKazdych) / hvezdaLeti;
  if (t > 1) return;
  // Pokaždé z druhé strany a trochu jinak vysoko.
  const poradi = Math.floor(odZacatku / hvezdaKazdych);
  const smer = poradi % 2 === 0 ? 1 : -1;
  const x = smer === 1 ? 120 + t * 1040 : 1160 - t * 1040;
  const y = 135 + ((poradi * 37) % 60) + t * 170;
  const ocas = ctx.createLinearGradient(x, y, x - smer * 130, y - 21);
  ocas.addColorStop(0, 'rgba(255, 250, 225, 1)');
  ocas.addColorStop(1, 'rgba(255, 250, 225, 0)');
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = ocas;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - smer * 130, y - 21);
  ctx.stroke();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Pilastry (ploché sloupy) s hlavicí a římsa se zlatým proužkem. */
function vykresliSloupy(ctx) {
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
  ctx.fillStyle = BARVY.salSloup;
  ctx.fillRect(0, 50, SIRKA_PLATNA, 26);
  ctx.strokeRect(-5, 50, SIRKA_PLATNA + 10, 26);
  ctx.fillStyle = BARVY.zlato;
  ctx.fillRect(0, 70, SIRKA_PLATNA, 4);
}

/** Závěsy po stranách (lem se lehce vlní) a draperie nahoře. */
function vykresliZavesy(ctx, cas) {
  for (const strana of [-1, 1]) {
    const okraj = strana === -1 ? 0 : SIRKA_PLATNA;
    const vlna = Math.sin(cas * 0.9 + strana) * 7; // průvan od oken
    ctx.beginPath();
    ctx.moveTo(okraj, 0);
    ctx.lineTo(okraj - strana * 110, 0);
    ctx.quadraticCurveTo(okraj - strana * 60, 260, okraj - strana * (95 + vlna), UROVEN_PODLAHY);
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
      ctx.quadraticCurveTo(okraj - strana * 70 * k, 300, okraj - strana * (90 + vlna) * k, UROVEN_PODLAHY);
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
  vykresliDraperii(ctx);
}

/** Nařasená draperie podél horního okraje. */
function vykresliDraperii(ctx) {
  ctx.fillStyle = BARVY.zaves;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x < SIRKA_PLATNA; x += 160) {
    ctx.quadraticCurveTo(x + 80, 70, x + 160, 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Parket: řady prken s posunutými spárami a lesklá hrana. */
function vykresliParket(ctx) {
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
}

// -------------------------------------------------------------
// Lustry
// -------------------------------------------------------------

/** Vychýlení lustru (rad) – kyvadlo; po ráně se rozhoupe víc. */
function vychyleniLustru(x, boss) {
  return Math.sin(boss.cas * 1.7 + x) * (SAL.houpaniKlid + SAL.houpaniRana * boss.houpani);
}

/** Řetěz, tělo, ramena, křišťálové ověsky a svíčky (bez plamenů). */
function vykresliLustr(ctx, x, boss) {
  const vychyl = vychyleniLustru(x, boss);
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(vychyl);
  // Řetěz z oček.
  ctx.lineWidth = 2.5;
  for (let y = 8; y < 120; y += 13) {
    ctx.beginPath();
    ctx.ellipse(0, y, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Ramena.
  for (const [sirka, barva] of [[8, BARVY.hracObrys], [4, BARVY.zlato]]) {
    ctx.strokeStyle = barva;
    ctx.lineWidth = sirka;
    ctx.beginPath();
    ctx.moveTo(-64, 151);
    ctx.quadraticCurveTo(0, 204, 64, 151);
    ctx.stroke();
  }
  ctx.strokeStyle = BARVY.hracObrys;
  // Ověsky: visí svisle dolů, proto se proti lustru pootočí zpátky.
  ctx.lineWidth = 1.5;
  ctx.fillStyle = BARVY.vodaOkraj;
  for (const [ox, oy] of [[-48, 163], [-24, 175], [24, 175], [48, 163]]) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(-vychyl * 2.2);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(5, 13);
    ctx.lineTo(0, 22);
    ctx.lineTo(-5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Tělo s odleskem.
  ctx.lineWidth = 3;
  ctx.fillStyle = BARVY.zlato;
  ctx.beginPath();
  ctx.ellipse(0, 150, 20, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 246, 216, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-7, 140, 4, 10, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Svíčky s mističkou.
  for (const [sx, sy] of SVICKY) {
    ctx.fillStyle = BARVY.zlato;
    ctx.fillRect(sx - 8, sy - 2, 16, 4);
    ctx.strokeRect(sx - 8, sy - 2, 16, 4);
    ctx.fillStyle = BARVY.salco;
    ctx.fillRect(sx - 4, sy - 18, 8, 16);
    ctx.strokeRect(sx - 4, sy - 18, 8, 16);
  }
  ctx.restore();
}

/** Plameny a jejich záře. Plamen se nahýbá proti pohybu lustru. */
function vykresliPlameny(ctx, x, boss) {
  const svetlo = barvaSvetla([255, 225, 150], boss.zare);
  const cas = boss.cas;
  const vychyl = vychyleniLustru(x, boss);
  // Rychlost kyvadla = kam právě jede (o čtvrt kyvu dřív než vychýlení).
  const rychlost = Math.cos(cas * 1.7 + x) * (SAL.houpaniKlid + SAL.houpaniRana * boss.houpani);
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(vychyl);
  for (const [sx, sy] of SVICKY) {
    // Plápolání: dvě různě rychlé vlny, každá svíčka jinak.
    const plapol = Math.sin(cas * 11 + sx) * 0.6 + Math.sin(cas * 17.3 + sx * 3) * 0.4;
    const r = 34 + plapol * 4;
    const zar = ctx.createRadialGradient(sx, sy - 26, 2, sx, sy - 26, r);
    zar.addColorStop(0, `rgba(${svetlo}, 0.6)`);
    zar.addColorStop(1, `rgba(${svetlo}, 0)`);
    ctx.fillStyle = zar;
    ctx.fillRect(sx - r, sy - 26 - r, r * 2, r * 2);
    ctx.save();
    ctx.translate(sx, sy - 18);
    ctx.rotate(-vychyl + rychlost * 5 + plapol * 0.08);
    const vyska = 15 + plapol * 2.5;
    for (const [mira, barva] of [[1, boss.zare > 0.5 ? BARVY.zurivyMesic : BARVY.valcikPlamen], [0.55, '#fff3c4']]) {
      ctx.fillStyle = barva;
      ctx.beginPath();
      ctx.moveTo(0, -vyska * mira);
      ctx.quadraticCurveTo(5.5 * mira, -4 * mira, 0, 0);
      ctx.quadraticCurveTo(-5.5 * mira, -4 * mira, 0, -vyska * mira);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// Světla
// -------------------------------------------------------------

/** Barva světla: v klidu "klid", v zuřivosti (zare → 1) přejde do ruda. */
function barvaSvetla(klid, zare) {
  return klid.map((slozka, i) => Math.round(slozka + ([255, 80, 70][i] - slozka) * zare)).join(', ');
}

/** Sál je potemnělý, na baletku svítí kužel reflektoru (viz BALLERINA.tma). */
function vykresliTmu(ctx, boss) {
  if (boss.tma <= 0) return;
  const x = boss.x + boss.sirka / 2;
  const kuzel = new Path2D();
  kuzel.moveTo(x - 50, 0);
  kuzel.lineTo(x + 50, 0);
  kuzel.lineTo(x + 170, UROVEN_PODLAHY + 30);
  kuzel.lineTo(x - 170, UROVEN_PODLAHY + 30);
  kuzel.closePath();
  // Tma = celý sál minus kužel (evenodd: kde se tvary překryjí, je díra).
  const tma = new Path2D();
  tma.rect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
  tma.addPath(kuzel);
  ctx.save();
  ctx.fillStyle = `rgba(14, 8, 24, ${boss.tma})`;
  ctx.fill(tma, 'evenodd');
  ctx.fillStyle = `rgba(${barvaSvetla([255, 233, 168], boss.zare)}, ${boss.tma * 0.3})`;
  ctx.fill(kuzel);
  // Prach, který se v kuželu pomalu snáší.
  ctx.clip(kuzel);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 16; i++) {
    const px = x - 160 + ((i * 83) % 320) + Math.sin(boss.cas * 0.7 + i * 2) * 14;
    const py = (i * 137 + boss.cas * (10 + (i % 4) * 5)) % UROVEN_PODLAHY;
    ctx.globalAlpha = 0.25 + 0.3 * Math.sin(boss.cas * 1.3 + i) ** 2;
    ctx.beginPath();
    ctx.arc(px, py, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Odrazy v naleštěném parketu: měsíc (bledý sloupec třpytivých proužků
 * pod prostředním oknem) a slabší teplé proužky pod lustry.
 */
function vykresliOdrazy(ctx, boss) {
  const cas = boss.cas;
  const prouzky = (x, sirka, barva, sila) => {
    ctx.fillStyle = barva;
    for (let i = 0; i < 8; i++) {
      const y = UROVEN_PODLAHY + 10 + i * 11;
      // Každý proužek se vlní trochu jinak – jako na hladině.
      const posun = Math.sin(cas * 1.4 + i * 1.3) * 5;
      const delka = sirka * (0.65 + 0.35 * Math.sin(cas * 0.9 + i * 2.1)) * (1 - i * 0.05);
      ctx.globalAlpha = sila * (1 - i / 10);
      ctx.beginPath();
      ctx.ellipse(x + posun, y, delka, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  ctx.save();
  prouzky(MESIC.x, 42, `rgb(${barvaSvetla([232, 236, 255], boss.zare)})`, 0.5);
  for (const x of LUSTRY) {
    prouzky(x + Math.sin(vychyleniLustru(x, boss)) * -160, 60, BARVY.svicka, 0.16);
  }
  ctx.restore();
}

// -------------------------------------------------------------
// Opona
// -------------------------------------------------------------

/**
 * Opona přes jeviště: dvě půlky se sjíždějí ke středu. Sahur stojí
 * vždy před ní; baletka je v úvodu za ní a po porážce leží před ní.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} mira – 0 = otevřená, 1 = zavřená
 * @param {number} cas – kvůli vlnění
 * @param {number} svetloX – kam svítí kruh reflektoru (na Sahura)
 */
export function vykresliOponu(ctx, mira, cas, svetloX) {
  if (mira <= 0) return;
  const spodek = UROVEN_PODLAHY + 3;
  const zahybu = 9;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const strana of [-1, 1]) {
    const okraj = strana === -1 ? 0 : SIRKA_PLATNA;
    // Kolik px půlka zakrývá (zavřené se uprostřed kousek překryjí).
    const sirka = (SIRKA_PLATNA / 2 + 12) * mira;
    const zahyb = sirka / zahybu; // nahrnutá opona má záhyby hustě
    const kam = (i, y) => okraj - strana * (i * zahyb
      + (i === 0 ? 0 : Math.sin(cas * 2.2 + i * 0.8 + y / 170) * 5 * (1.3 - mira)));
    for (let i = 0; i < zahybu; i++) {
      // Jeden záhyb: světlejší vypouklý pruh s tmavým stínem na kraji.
      ctx.beginPath();
      ctx.moveTo(kam(i, 0), -5);
      ctx.lineTo(kam(i + 1, 0), -5);
      ctx.quadraticCurveTo(kam(i + 1, 300), 300, kam(i + 1, spodek), spodek);
      ctx.quadraticCurveTo((kam(i, spodek) + kam(i + 1, spodek)) / 2, spodek + 10, kam(i, spodek), spodek);
      ctx.quadraticCurveTo(kam(i, 300), 300, kam(i, 0), -5);
      ctx.closePath();
      ctx.fillStyle = BARVY.zaves;
      ctx.fill();
      ctx.strokeStyle = BARVY.zavesTmavy;
      ctx.lineWidth = Math.min(zahyb * 0.3, 12);
      ctx.stroke();
      // Zlatý lem dole.
      ctx.beginPath();
      ctx.moveTo(kam(i, spodek), spodek - 10);
      ctx.quadraticCurveTo((kam(i, spodek) + kam(i + 1, spodek)) / 2, spodek, kam(i + 1, spodek), spodek - 10);
      ctx.strokeStyle = BARVY.zlato;
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    // Obrys vnitřního okraje.
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kam(zahybu, 0), -5);
    ctx.quadraticCurveTo(kam(zahybu, 300), 300, kam(zahybu, spodek), spodek);
    ctx.stroke();
  }
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  vykresliDraperii(ctx);
  // Reflektor se přesune na Sahura: opona kolem něj potemní.
  const svetlo = ctx.createRadialGradient(svetloX, UROVEN_PODLAHY - 50, 90, svetloX, UROVEN_PODLAHY - 50, 300);
  svetlo.addColorStop(0, 'rgba(255, 233, 168, 0.22)');
  svetlo.addColorStop(0.35, 'rgba(14, 8, 24, 0.1)');
  svetlo.addColorStop(1, 'rgba(14, 8, 24, 0.5)');
  ctx.globalAlpha = mira;
  ctx.fillStyle = svetlo;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
  ctx.restore();
}
