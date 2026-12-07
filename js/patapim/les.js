// =============================================================
// patapim/les.js – les Brr Brr Patapima (kulisy arény)
// =============================================================
// Odzadu dopředu: obloha se sluncem, tři řady stromů v mlze,
// vodopád s tůní a potokem (odtud přijde povodeň), paprsky světla,
// keře a kapradí, dva velké stromy po krajích (v jednom sova,
// v druhém něčí oči), koruny nahoře, světlušky, lesní půda.
// Všechno se hýbe podle boss.cas. Při otřesu se zatřesou koruny
// a padá listí. Při povodni vodopád zmohutní. Když obr zuří, les
// zrudne. Čísla jsou pevná (žádná náhoda), ať les nebliká.
//
// Co se nehýbe (obloha, vzdálené stromy, skála, půda), se nakreslí
// jen JEDNOU do schovaného plátna a pak se už jen kopíruje – kreslit
// to každý snímek znovu by zbytečně zatěžovalo slabší počítače.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';
import { vykresliListek } from './kresba.js';

const P = UROVEN_PODLAHY;
const L = BARVY.les;
// Řady stromů odzadu: barva, [x, šířka kmene], výška korun, jak moc se kývou.
const RADY = [
  { barva: L.daleko, koruny: 215, kyv: 2, stromy: [[70, 22], [165, 18], [270, 24], [350, 16], [465, 22], [560, 18], [650, 22], [880, 20], [960, 24], [1050, 18], [1150, 22], [1230, 18]] },
  { barva: L.stred, koruny: 165, kyv: 4, stromy: [[130, 36], [315, 30], [520, 38], [930, 34], [1110, 38]] },
  { barva: L.blizko, koruny: 115, kyv: 6, stromy: [[225, 50], [420, 44], [1010, 50]] },
];
// Předkreslené vrstvy (vzniknou při prvním kreslení lesa).
let pozadi = null;
let predniPuda = null;
const VODOPAD = { x: 745, sirka: 84, nahore: 235, dole: P - 92 };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{boss: import('./patapim.js').Patapim, otres: number}} svet
 */
export function vykresliLes(ctx, svet) {
  const boss = svet.boss;
  const cas = boss.cas;
  const zare = boss.pohyb.zare;
  const prival = boss.bublinaVody; // 0 = klid, 1 = povodeň
  const otres = Math.min(svet.otres * 4, 1);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  pozadi ??= predkresli((c) => {
    obloha(c);
    kmeny(c, RADY[0]);
    korunyRady(c, RADY[0], 0);
    mlha(c, 0.5);
    kmeny(c, RADY[1]);
    korunyRady(c, RADY[1], 0);
    skala(c);
    mlha(c, 0.3);
    kmeny(c, RADY[2]);
    louka(c);
  });
  predniPuda ??= predkresli(puda);
  ctx.drawImage(pozadi, 0, 0);
  korunyRady(ctx, RADY[2], cas);
  vodopad(ctx, cas, prival);
  paprsky(ctx, cas, zare);
  potok(ctx, cas, prival);
  pena(ctx, cas, prival);
  podrost(ctx, cas);
  if (zare > 0) {
    // Rudý nádech celého pozadí (popředí a obr zůstanou čitelní).
    const rudy = ctx.createLinearGradient(0, 0, 0, P);
    rudy.addColorStop(0, 'rgba(110, 30, 45, 0.75)');
    rudy.addColorStop(1, 'rgba(230, 85, 40, 0.5)');
    ctx.globalAlpha = zare * 0.75;
    ctx.fillStyle = rudy;
    ctx.fillRect(0, 0, SIRKA_PLATNA, P);
    ctx.globalAlpha = 1;
  }
  velkeStromy(ctx, cas, zare, otres);
  koruny(ctx, cas, otres);
  padajiciListi(ctx, cas, otres);
  svetlusky(ctx, cas, zare);
  ctx.drawImage(predniPuda, 0, 0);
  ctx.restore();
}

/** Nakreslí něco do nového schovaného plátna a vrátí ho. */
function predkresli(kresli) {
  const platno = document.createElement('canvas');
  platno.width = SIRKA_PLATNA;
  platno.height = VYSKA_PLATNA;
  kresli(platno.getContext('2d'));
  return platno;
}

/** Hodně kruhů jedním tahem: [x, y, r]. */
function kruhy(ctx, barva, seznam) {
  ctx.fillStyle = barva;
  ctx.beginPath();
  for (const [x, y, r] of seznam) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function obloha(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, P);
  g.addColorStop(0, L.oblohaNahore);
  g.addColorStop(1, L.oblohaDole);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIRKA_PLATNA, P);
  // Slunce prosvítá mezi stromy.
  kruhy(ctx, 'rgba(255, 250, 215, 0.35)', [[590, 250, 130]]);
  kruhy(ctx, 'rgba(255, 250, 215, 0.45)', [[590, 250, 90]]);
  kruhy(ctx, '#fffbe0', [[590, 250, 55]]);
}

/** Kmeny jedné řady stromů (dole rozšířené, s větví). */
function kmeny(ctx, { barva, koruny: y, stromy }) {
  ctx.fillStyle = barva;
  for (const [x, s] of stromy) {
    ctx.beginPath();
    ctx.moveTo(x - s / 2, 0);
    ctx.lineTo(x + s / 2, 0);
    ctx.quadraticCurveTo(x + s / 2, P - 90, x + s * 1.1, P);
    ctx.lineTo(x - s * 1.1, P);
    ctx.quadraticCurveTo(x - s / 2, P - 90, x - s / 2, 0);
    ctx.fill();
    // Větev.
    ctx.save();
    ctx.strokeStyle = barva;
    ctx.lineWidth = s * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y + 130);
    ctx.quadraticCurveTo(x + s, y + 110, x + s * 1.8, y + 70);
    ctx.stroke();
    ctx.restore();
  }
}

/** Koruny jedné řady; kývou se ve větru (nejbližší řada). */
function korunyRady(ctx, { barva, koruny: y, kyv }, cas) {
  const chumle = [];
  for (let x = -20, i = 0; x < SIRKA_PLATNA + 60; x += 62, i++) {
    const posun = Math.sin(cas * 1.1 + i * 0.9) * kyv;
    chumle.push([x + posun, y - 40 + ((i * 37) % 50), 52 + ((i * 23) % 22)]);
  }
  kruhy(ctx, barva, chumle);
  ctx.fillRect(0, 0, SIRKA_PLATNA, y - 30);
}

function mlha(ctx, sila) {
  const g = ctx.createLinearGradient(0, P - 260, 0, P);
  g.addColorStop(0, 'rgba(236, 246, 220, 0)');
  g.addColorStop(1, `rgba(236, 246, 220, ${sila})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, P - 260, SIRKA_PLATNA, 260);
}

/** Skála, ze které padá vodopád. */
function skala(ctx) {
  const { x, nahore } = VODOPAD;
  ctx.beginPath();
  for (const [bx, by] of [[x - 175, P], [x - 150, P - 120], [x - 118, P - 150], [x - 112, P - 250], [x - 80, P - 290], [x - 70, nahore - 8], [x - 30, nahore - 26], [x + 45, nahore - 22], [x + 78, nahore + 6], [x + 92, P - 280], [x + 128, P - 235], [x + 135, P - 140], [x + 172, P - 105], [x + 190, P]]) ctx.lineTo(bx, by);
  ctx.closePath();
  ctx.fillStyle = L.skala;
  ctx.fill();
  // Osvětlené plošky a mech na římsách.
  ctx.fillStyle = L.skalaSvetla;
  for (const b of [[x - 110, P - 248, x - 80, P - 288, x - 68, P - 200, x - 100, P - 170], [x - 148, P - 118, x - 118, P - 148, x - 100, P - 80, x - 140, P - 40], [x + 88, P - 270, x + 126, P - 232, x + 112, P - 160, x + 84, P - 190]]) {
    ctx.beginPath();
    for (let i = 0; i < b.length; i += 2) ctx.lineTo(b[i], b[i + 1]);
    ctx.fill();
  }
  kruhy(ctx, L.mechSkaly, [[x - 98, P - 272, 16], [x - 78, P - 290, 13], [x - 134, P - 136, 15], [x - 116, P - 150, 12], [x + 110, P - 254, 15], [x + 128, P - 236, 11], [x + 154, P - 122, 15], [x - 58, nahore - 14, 14], [x + 66, nahore - 8, 14]]);
}

/** Proud vody a v něm padající světlé pruhy. Při povodni je širší a rychlejší. */
function vodopad(ctx, cas, prival) {
  const { x, nahore, dole } = VODOPAD;
  const pul = VODOPAD.sirka / 2 + prival * 22;
  ctx.fillStyle = L.voda;
  ctx.beginPath();
  ctx.moveTo(x - pul * 0.75, nahore - 10);
  ctx.quadraticCurveTo(x, nahore - 24, x + pul * 0.75, nahore - 10);
  ctx.lineTo(x + pul, dole);
  ctx.lineTo(x - pul, dole);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = L.vodaSvetla;
  ctx.lineWidth = 5;
  ctx.beginPath();
  const delka = dole - nahore + 120;
  for (let i = 0; i < 16; i++) {
    const px = x - pul + ((i * 41) % 100) / 100 * pul * 2;
    const py = nahore - 80 + ((i * 97 + cas * (340 + prival * 380)) % delka);
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + 36 + (i % 3) * 18);
  }
  ctx.stroke();
  ctx.restore();
}

/** Pěna a vodní tříšť tam, kde vodopád dopadá do tůně. */
function pena(ctx, cas, prival) {
  const { x } = VODOPAD;
  const dole = VODOPAD.dole + 6;
  const pul = VODOPAD.sirka / 2 + prival * 22;
  const bubliny = [];
  for (let i = 0; i < 9; i++) {
    bubliny.push([x - pul - 8 + i * (pul * 2 + 16) / 8, dole + Math.sin(cas * 7 + i * 2) * 4, 11 + Math.sin(cas * 5 + i) * 3 + prival * 7]);
  }
  kruhy(ctx, L.vodaSvetla, bubliny);
  for (let i = 0; i < 5; i++) {
    const t = (cas * 0.35 + i / 5) % 1;
    ctx.globalAlpha = 0.28 * (1 - t);
    kruhy(ctx, '#ffffff', [[x - 60 + i * 30 + Math.sin(i) * 20 * t, dole - t * 70, 18 + t * 34]]);
  }
  ctx.globalAlpha = 1;
}

/** Mlžná louka mezi stromy a arénou. */
function louka(ctx) {
  ctx.fillStyle = L.louka;
  ctx.beginPath();
  ctx.moveTo(0, P);
  ctx.lineTo(0, P - 34);
  ctx.bezierCurveTo(200, P - 60, 420, P - 30, 600, P - 72);
  ctx.bezierCurveTo(760, P - 110, 900, P - 84, 1060, P - 80);
  ctx.quadraticCurveTo(1180, P - 76, SIRKA_PLATNA, P - 86);
  ctx.lineTo(SIRKA_PLATNA, P);
  ctx.fill();
}

/** Tůň pod vodopádem a potok, který z ní teče k pravému okraji. */
function potok(ctx, cas, prival) {
  const y = P - 92 - prival * 10;
  ctx.fillStyle = L.breh;
  ctx.beginPath();
  ctx.ellipse(745, P - 72, 178, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  const voda = () => {
    ctx.beginPath();
    ctx.moveTo(590, P - 74);
    ctx.bezierCurveTo(600, y - 8, 850, y - 10, 900, P - 76);
    ctx.bezierCurveTo(980, P - 62, 1040, P - 74, 1110, P - 66);
    ctx.quadraticCurveTo(1200, P - 60, SIRKA_PLATNA, P - 72);
    ctx.lineTo(SIRKA_PLATNA, P);
    ctx.lineTo(1090, P);
    ctx.bezierCurveTo(1040, P - 34, 940, P - 40, 860, P - 46);
    ctx.bezierCurveTo(760, P - 34, 600, P - 40, 590, P - 74);
    ctx.closePath();
  };
  voda();
  ctx.save();
  ctx.lineWidth = 12;
  ctx.strokeStyle = L.breh;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = L.voda;
  ctx.fill();
  // Odlesky plují s proudem doprava.
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = L.vodaSvetla;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const x = 590 + ((i * 131 + cas * (45 + prival * 260)) % 720);
    const py = P - 68 + (i % 4) * 8 + Math.max(x - 1000, 0) * 0.06 * (i % 4);
    ctx.moveTo(x, py);
    ctx.quadraticCurveTo(x + 12, py - 4 + Math.sin(cas * 3 + i) * 2, x + 26, py);
  }
  ctx.stroke();
  ctx.restore();
  // Kameny v potoce a leknín.
  for (const [x, yy, r] of [[925, P - 52, 13], [1075, P - 40, 17], [1182, P - 22, 15]]) {
    ctx.fillStyle = L.skala;
    ctx.beginPath();
    ctx.ellipse(x, yy, r, r * 0.65, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  const lx = 668 + Math.sin(cas * 0.8) * 4;
  ctx.fillStyle = L.mechSkaly;
  ctx.beginPath();
  ctx.ellipse(lx, P - 58, 18, 6, 0, 0.3, Math.PI * 2);
  ctx.lineTo(lx, P - 58);
  ctx.fill();
  kruhy(ctx, '#f6c9d0', [[lx - 6, P - 64, 5], [lx + 4, P - 64, 5], [lx - 1, P - 68, 5]]);
}

/** Šikmé paprsky slunce, pomalu se přelévají. */
function paprsky(ctx, cas, zare) {
  ctx.save();
  ctx.fillStyle = '#fffbd6';
  [[330, 60], [480, 95], [640, 55], [860, 80], [1080, 60]].forEach(([x, s], i) => {
    ctx.globalAlpha = (0.13 + 0.07 * Math.sin(cas * 0.7 + i * 1.7)) * (1 - zare * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x + s, 60);
    ctx.lineTo(x + s * 1.9 - 200, P);
    ctx.lineTo(x - s * 0.4 - 200, P);
    ctx.fill();
  });
  ctx.restore();
}

/** Keře, kapradí a houby u země. */
function podrost(ctx, cas) {
  kruhy(ctx, L.ker, [[95, P - 8, 40], [140, P - 4, 32], [400, P - 2, 30], [440, P - 8, 38], [485, P, 28], [1245, P - 6, 34]]);
  kruhy(ctx, L.kerSvetly, [[88, P - 20, 20], [432, P - 22, 18], [1240, P - 18, 15]]);
  // Kapradí: listy do vějíře, kývou se.
  ctx.save();
  ctx.strokeStyle = L.kapradi;
  for (const [x, v] of [[200, 1], [345, 0.8], [545, 0.9], [985, 0.7]]) {
    for (let i = -2; i <= 2; i++) {
      const uhel = i * 0.5 + Math.sin(cas * 1.4 + x + i) * 0.05;
      const ex = x + Math.sin(uhel) * 62 * v;
      const ey = P - Math.cos(uhel) * 54 * v;
      const ox = x + Math.sin(uhel) * 26 * v;
      const oy = P - Math.cos(uhel) * 52 * v;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, P);
      ctx.quadraticCurveTo(ox, oy, ex, ey);
      for (let t = 0.3; t < 1; t += 0.17) {
        const u = 1 - t;
        const px = u * u * x + 2 * u * t * ox + t * t * ex;
        const py = u * u * P + 2 * u * t * oy + t * t * ey;
        const r = 13 * v * (1.1 - t);
        ctx.moveTo(px - r, py + r * 0.5);
        ctx.lineTo(px, py);
        ctx.lineTo(px + r, py + r * 0.5);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  // Muchomůrky.
  for (const [x, v] of [[268, 1], [292, 0.65], [590, 0.8]]) {
    ctx.fillStyle = '#f3ead0';
    ctx.fillRect(x - 4 * v, P - 20 * v, 8 * v, 20 * v);
    ctx.fillStyle = '#c9523f';
    ctx.beginPath();
    ctx.ellipse(x, P - 19 * v, 17 * v, 14 * v, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    kruhy(ctx, '#f3ead0', [[x - 7 * v, P - 24 * v, 2.5 * v], [x + 3 * v, P - 28 * v, 2.5 * v], [x + 9 * v, P - 22 * v, 2 * v]]);
  }
}

/** Dva velké stromy po krajích (do nich obr naráží a třese s nimi). */
function velkeStromy(ctx, cas, zare, otres) {
  const tres = Math.sin(cas * 60) * 3 * otres;
  for (const strana of [1, -1]) {
    ctx.save();
    if (strana === -1) {
      ctx.translate(SIRKA_PLATNA, 0);
      ctx.scale(-1, 1);
    }
    ctx.translate(tres, 0);
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(54, 0);
    ctx.bezierCurveTo(46, 200, 50, 420, 60, 540);
    ctx.quadraticCurveTo(66, P - 14, 112, P + 2);
    ctx.lineTo(-20, P + 2);
    ctx.closePath();
    ctx.fillStyle = BARVY.kmenStromu;
    ctx.fill();
    ctx.stroke();
    // Stín u kraje a rýhy v kůře.
    ctx.fillStyle = L.kuraTmava;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(14, 0);
    ctx.bezierCurveTo(8, 250, 12, 450, 24, P);
    ctx.lineTo(-20, P);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = L.kuraTmava;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const [x, y, d] of [[34, 120, 60], [42, 200, 45], [28, 380, 70], [44, 430, 60], [36, 500, 60], [56, 560, 42]]) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - 5, y + d / 2, x + 2, y + d);
    }
    ctx.stroke();
    ctx.restore();
    // Dutina.
    ctx.beginPath();
    ctx.ellipse(27, 320, 20, 29, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2a1a10';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = L.kuraTmava;
    ctx.stroke();
    if (strana === 1) sova(ctx, cas, zare, otres);
    else {
      // Něčí oči; při otřesu se schovají, v zuřivosti rudě svítí.
      const otevreno = otres > 0.1 || cas % 4.2 < 0.14 ? 0.1 : 1;
      ctx.fillStyle = zare > 0.5 ? '#ff5a3c' : '#f6e27a';
      for (const x of [20, 34]) {
        ctx.beginPath();
        ctx.ellipse(x, 320, 5, 6 * otevreno, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Choroše na kmeni.
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.fillStyle = '#d9a566';
    for (const [y, r] of [[468, 17], [490, 13]]) {
      ctx.beginPath();
      ctx.ellipse(54, y, r, r * 0.5, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Sova kouká z dutiny: mrká a při otřesu vykulí oči. */
function sova(ctx, cas, zare, otres) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(27, 320, 18, 27, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(27 + Math.sin(cas * 0.6) * 2, 330 - otres * 5);
  ctx.lineWidth = 2;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.fillStyle = '#a97c50';
  ctx.beginPath();
  ctx.moveTo(-16, 30);
  ctx.lineTo(-16, -8);
  ctx.lineTo(-13, -22);
  ctx.quadraticCurveTo(0, -14, 13, -22);
  ctx.lineTo(16, -8);
  ctx.lineTo(16, 30);
  ctx.fill();
  ctx.stroke();
  const zavreno = otres === 0 && cas % 5 < 0.16;
  for (const x of [-7, 7]) {
    ctx.beginPath();
    ctx.arc(x, -6, 7, 0, Math.PI * 2);
    ctx.fillStyle = zavreno ? '#8a6038' : '#f8ecc0';
    ctx.fill();
    ctx.stroke();
    if (!zavreno) kruhy(ctx, zare > 0.5 ? '#a3261b' : BARVY.hracObrys, [[x + Math.sin(cas * 0.6) * 2, -6, otres > 0 ? 2 : 3.5]]);
  }
  ctx.fillStyle = '#e8a23c';
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.lineTo(0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Koruny nahoře: dvě vrstvy listí přes celou šířku (odtud padají šišky a kmeny). */
function koruny(ctx, cas, otres) {
  for (const [barva, y, krok, r, faze] of [[L.korunyTmave, 24, 74, 52, 0], [BARVY.koruny, 4, 66, 48, 2]]) {
    const chumle = [];
    for (let x = -10, i = 0; x < SIRKA_PLATNA + 50; x += krok, i++) {
      const tres = Math.sin(cas * 55 + i * 2) * 5 * otres;
      chumle.push([x + Math.sin(cas * 1.3 + i + faze) * 4 + tres, y + ((i * 29 + faze * 7) % 20) + tres * 0.6, r + ((i * 17) % 10)]);
    }
    kruhy(ctx, barva, chumle);
  }
  // Světlé obloučky listů.
  ctx.save();
  ctx.strokeStyle = L.korunySvetle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 20, i = 0; x < SIRKA_PLATNA; x += 48, i++) {
    const lx = x + Math.sin(cas * 1.3 + i) * 4;
    const ly = 14 + ((i * 31) % 34);
    ctx.moveTo(lx - 9, ly);
    ctx.quadraticCurveTo(lx - 4, ly + 9, lx, ly + 2);
    ctx.quadraticCurveTo(lx + 4, ly + 9, lx + 9, ly);
  }
  ctx.stroke();
  ctx.restore();
}

/** Pár listů padá pořád; při otřesu je vidět všechny. */
function padajiciListi(ctx, cas, otres) {
  ctx.save();
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    if (i > 3 && otres === 0) break;
    const t = (cas * (0.11 + (i % 3) * 0.03) + i * 0.29) % 1;
    ctx.globalAlpha = (i > 3 ? otres : 1) * 0.75 * Math.min((1 - t) * 6, 1);
    const x = ((i * 397 + 130) % SIRKA_PLATNA) + Math.sin(cas * 1.8 + i) * 35;
    vykresliListek(ctx, x, 60 + t * (P - 70), Math.sin(cas * 2.2 + i) * 1.2, i % 2 ? L.kerSvetly : '#d8a23e');
  }
  ctx.restore();
}

/** Světlušky poletují a pohasínají; když obr zuří, jsou z nich rudé jiskry. */
function svetlusky(ctx, cas, zare) {
  ctx.save();
  ctx.fillStyle = zare > 0.5 ? '#ff8a4a' : '#fff6a0';
  for (let i = 0; i < 16; i++) {
    const x = 90 + ((i * 271) % 1100) + Math.sin(cas * 0.5 + i * 2) * 45;
    const y = 190 + ((i * 137) % 370) + Math.sin(cas * 0.8 + i * 3) * 24 - zare * 20;
    const svit = Math.max(Math.sin(cas * 1.6 + i * 1.9), 0);
    for (const [r, a] of [[9, 0.22], [3, 0.95]]) {
      ctx.globalAlpha = svit * a;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Lesní půda: laločnatý trávník, hlína s kamínky a kořínky. */
function puda(ctx) {
  ctx.fillStyle = BARVY.hlina;
  ctx.fillRect(0, P, SIRKA_PLATNA, VYSKA_PLATNA - P);
  ctx.fillStyle = L.hlinaTmava;
  ctx.fillRect(0, P + 62, SIRKA_PLATNA, VYSKA_PLATNA - P - 62);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 3 ? L.hlinaSvetla : '#8f8a78';
    ctx.beginPath();
    ctx.ellipse((i * 173 + 40) % SIRKA_PLATNA, P + 36 + ((i * 29) % 52), 7 + (i % 4) * 3, 5 + (i % 3) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = L.hlinaSvetla;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const x of [70, 360, 690, 905, 1190]) {
    ctx.moveTo(x, P + 14);
    ctx.quadraticCurveTo(x + 26, P + 34, x + 12, P + 56);
    ctx.moveTo(x + 16, P + 32);
    ctx.quadraticCurveTo(x + 40, P + 40, x + 50, P + 54);
  }
  ctx.stroke();
  ctx.restore();
  // Trávník: rovný nahoře (tam se chodí), dole laločnatý.
  ctx.beginPath();
  ctx.moveTo(0, P);
  ctx.lineTo(0, P + 12);
  for (let x = 0, i = 0; x < SIRKA_PLATNA; x += 32, i++) ctx.quadraticCurveTo(x + 16, P + 24 + ((i * 7) % 12), x + 32, P + 12);
  ctx.lineTo(SIRKA_PLATNA, P);
  ctx.closePath();
  ctx.fillStyle = BARVY.trava;
  ctx.fill();
  ctx.fillStyle = L.travaSvetla;
  ctx.fillRect(0, P, SIRKA_PLATNA, 5);
  ctx.beginPath();
  for (let x = 14, i = 0; x < SIRKA_PLATNA; x += 43, i++) {
    const v = 8 + (i % 3) * 3;
    ctx.moveTo(x, P + 1);
    ctx.lineTo(x + 1, P - v);
    ctx.lineTo(x + 6, P - 1);
    ctx.lineTo(x + 11, P - v * 0.8);
    ctx.lineTo(x + 13, P + 1);
  }
  ctx.fill();
}
