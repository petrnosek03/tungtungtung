// =============================================================
// letiste.js – vojenské letiště Bombardira (kulisy arény)
// =============================================================
// Odzadu dopředu: obloha se sluncem, hory, mraky, vzdálená letka,
// sloupy kouře, kopce, hangár, řídicí věž s radarem, větrný rukáv,
// pytle s pískem a sudy, ranvej se světly.
// Všechno se hýbe podle boss.cas. Když Bombardiro zuří, obloha
// zrudne a na věži začne blikat poplašný maják. Po porážce je na
// letišti poplach: siréna, světlomety, rudá světla – a po výbuchu
// se anténa radaru ohne a jiskří.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';

const P = UROVEN_PODLAHY;
// Mraky: [x, y, velikost, rychlost v px/s] – vzdálenější jsou pomalejší.
const MRAKY = [[100, 105, 0.6, 5], [520, 80, 0.5, 5], [960, 120, 0.65, 5], [260, 190, 1, 12], [760, 160, 1.15, 12], [1180, 215, 0.85, 12]];
// Sloupy kouře na obzoru: [x, velikost].
const KOURE = [[395, 1], [745, 0.75]];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./bombardiro.js').Bombardiro} boss
 */
export function vykresliLetiste(ctx, boss) {
  const cas = boss.cas;
  const zare = boss.pohyb.zare; // 0 = klid, 1 = boss zuří
  const poplach = boss.porazen;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  vykresliOblohu(ctx, zare);
  vykresliHory(ctx);
  for (const mrak of MRAKY) vykresliMrak(ctx, mrak, cas);
  vykresliLetku(ctx, cas);
  for (const [x, v] of KOURE) vykresliKour(ctx, x, v, cas);
  vykresliKopce(ctx);
  if (poplach) vykresliSvetlomety(ctx, cas);
  vykresliHangar(ctx, cas, poplach);
  vykresliVez(ctx, cas, zare, poplach, boss.rozpad !== null);
  vykresliRukav(ctx, cas);
  vykresliZatarasy(ctx);
  vykresliRanvej(ctx, cas, poplach);
  if (poplach) vykresliPoplach(ctx, cas);
  ctx.restore();
}

// Tvar z bodů: [x, y] = čára, [ohybX, ohybY, x, y] = oblouk.
function cesta(ctx, body) {
  ctx.beginPath();
  body.forEach((b, i) => {
    if (i === 0) ctx.moveTo(b[0], b[1]);
    else if (b.length === 2) ctx.lineTo(b[0], b[1]);
    else ctx.quadraticCurveTo(b[0], b[1], b[2], b[3]);
  });
}

function obdelnik(ctx, x, y, s, v, barva) {
  ctx.fillStyle = barva;
  ctx.fillRect(x, y, s, v);
  ctx.strokeRect(x, y, s, v);
}

function vykresliOblohu(ctx, zare) {
  const obloha = ctx.createLinearGradient(0, 0, 0, P);
  obloha.addColorStop(0, BARVY.oblohaLetiste);
  obloha.addColorStop(0.85, BARVY.oblohaObzor);
  ctx.fillStyle = obloha;
  ctx.fillRect(0, 0, SIRKA_PLATNA, P);
  if (zare > 0) {
    const rudy = ctx.createLinearGradient(0, 0, 0, P);
    rudy.addColorStop(0, 'rgba(120, 70, 80, 0.45)');
    rudy.addColorStop(1, BARVY.zareLetiste);
    ctx.globalAlpha = zare * 0.6;
    ctx.fillStyle = rudy;
    ctx.fillRect(0, 0, SIRKA_PLATNA, P);
    ctx.globalAlpha = 1;
  }
  // Nízké slunce.
  ctx.fillStyle = 'rgba(255, 246, 214, 0.35)';
  for (const r of [85, 62]) {
    ctx.beginPath();
    ctx.arc(590, 395, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(590, 395, 42, 0, Math.PI * 2);
  ctx.fill();
}

function vykresliHory(ctx) {
  cesta(ctx, [[0, P], [0, 440], [110, 385], [190, 430], [300, 365], [420, 450], [520, 420], [650, 470], [790, 400], [880, 445], [1010, 370], [1130, 430], [1210, 395], [1280, 430], [1280, P]]);
  ctx.fillStyle = BARVY.hory;
  ctx.fill();
}

/** Mrak pluje doprava; za okrajem se vrátí zleva. */
function vykresliMrak(ctx, [x0, y, v, rychlost], cas) {
  const x = ((x0 + cas * rychlost + 120) % (SIRKA_PLATNA + 240)) - 120;
  for (const [posun, barva] of [[7, BARVY.mrakStin], [0, BARVY.mrak]]) {
    ctx.fillStyle = barva;
    ctx.beginPath();
    for (const [dx, dy, r] of [[-62, 14, 20], [-32, 2, 32], [8, -8, 40], [46, 6, 28], [70, 16, 18]]) {
      ctx.moveTo(x + (dx + r) * v, y + (dy + posun) * v);
      ctx.arc(x + dx * v, y + (dy + posun) * v, r * v, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

/** Jednou za 14 s přeletí v dálce tři malá letadla. */
function vykresliLetku(ctx, cas) {
  const x = -60 + ((cas + 10) % 14) * 190;
  if (x > SIRKA_PLATNA + 120) return;
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (const [dx, dy] of [[0, 0], [-46, -16], [-46, 16]]) {
    const y = 265 + dy + Math.sin(cas * 2 + dx) * 3;
    ctx.strokeStyle = BARVY.mrak;
    ctx.lineWidth = 2;
    cesta(ctx, [[x + dx - 14, y], [x + dx - 120, y]]);
    ctx.stroke();
    ctx.fillStyle = BARVY.kourMotoru;
    cesta(ctx, [[x + dx + 13, y], [x + dx + 2, y - 2], [x + dx - 6, y - 9], [x + dx - 3, y - 2], [x + dx - 14, y - 6], [x + dx - 13, y + 2], [x + dx + 2, y + 3]]);
    ctx.fill();
  }
  ctx.restore();
}

/** Sloup kouře na obzoru: obláčky stoupají a vítr je unáší doprava. */
function vykresliKour(ctx, x, v, cas) {
  ctx.fillStyle = BARVY.kourMotoru;
  for (let i = 0; i < 9; i++) {
    const t = (i / 9 + cas * 0.05) % 1; // 0 = u země, 1 = nahoře
    ctx.globalAlpha = 0.22 * Math.sin(t * Math.PI);
    ctx.beginPath();
    ctx.arc(x + t * t * 110 * v + Math.sin(i * 2 + cas) * 4, 505 - t * 210 * v, (9 + t * 30) * v, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function vykresliKopce(ctx) {
  cesta(ctx, [[0, P], [0, P - 90], [220, P - 165, 430, P - 95], [640, P - 35, 860, P - 115], [1060, P - 185, SIRKA_PLATNA, P - 100], [SIRKA_PLATNA, P]]);
  ctx.fillStyle = BARVY.kopce;
  ctx.fill();
  cesta(ctx, [[0, P], [0, P - 38], [180, P - 62, 380, P - 34], [620, P - 12, 830, P - 40], [1080, P - 66, SIRKA_PLATNA, P - 36], [SIRKA_PLATNA, P]]);
  ctx.fillStyle = BARVY.kopceTmave;
  ctx.fill();
  // Plot z ostnatého drátu mezi věží a hangárem.
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 200; x <= 880; x += 68) {
    ctx.moveTo(x, P);
    ctx.lineTo(x, P - 40);
    ctx.lineTo(x + 7, P - 48);
  }
  for (const y of [14, 26, 38]) {
    ctx.moveTo(200, P - y);
    ctx.lineTo(880, P - y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Dva světlomety za věží a hangárem křížem prohledávají oblohu. */
function vykresliSvetlomety(ctx, cas) {
  for (const [x, smer] of [[230, 1], [870, -1]]) {
    ctx.save();
    ctx.translate(x, P - 30);
    ctx.rotate(smer * (0.35 + Math.sin(cas * 2.2 + x) * 0.45));
    const svetlo = ctx.createLinearGradient(0, 0, 0, -620);
    svetlo.addColorStop(0, 'rgba(255, 244, 200, 0.55)');
    svetlo.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = svetlo;
    cesta(ctx, [[-8, 0], [-75, -620], [75, -620], [8, 0]]);
    ctx.fill();
    ctx.restore();
  }
}

/** Poplach: celé letiště rudě pulzuje a z věže houká siréna. */
function vykresliPoplach(ctx, cas) {
  ctx.save();
  ctx.fillStyle = `rgba(210, 30, 20, ${0.07 + 0.13 * Math.max(Math.sin(cas * 10), 0)})`;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
  // Zvukové vlny od majáku na obě strany.
  ctx.strokeStyle = '#ff5a2a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const t = (cas * 1.6 + i / 3) % 1;
    ctx.globalAlpha = 1 - t;
    for (const stred of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(135, P - 318, 72 + t * 55, stred - 0.45, stred + 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function vykresliHangar(ctx, cas, poplach) {
  const strecha = [[900, P], [900, P - 105], [1060, P - 255, 1220, P - 105], [1220, P]];
  cesta(ctx, strecha);
  ctx.closePath();
  ctx.fillStyle = BARVY.budova;
  ctx.fill();
  // Vlnitý plech a stín na pravé straně.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = BARVY.budovaStin;
  ctx.globalAlpha = 0.6;
  ctx.fillRect(1176, P - 260, 50, 260);
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  for (let x = 914; x < 1220; x += 16) {
    ctx.moveTo(x, P);
    ctx.lineTo(x, P - 260);
  }
  ctx.stroke();
  ctx.restore();
  cesta(ctx, strecha);
  ctx.closePath();
  ctx.stroke();

  // Pootevřená vrata: uvnitř tma a z ní občas koukají rudé oči.
  obdelnik(ctx, 965, P - 112, 190, 112, '#3a342c');
  const mrka = cas % 5;
  if (poplach || (mrka > 1.2 && mrka < 4.4 && !(mrka > 2.7 && mrka < 2.85))) {
    ctx.fillStyle = '#d8361f';
    for (const x of [1048, 1070]) {
      ctx.beginPath();
      ctx.ellipse(x, P - 44, poplach ? 7 : 5, poplach ? 8 : 3.5, 0, 0, Math.PI * 2); // při poplachu vyvalené
      ctx.fill();
    }
  }
  for (const x of [965, 1090]) {
    obdelnik(ctx, x, P - 112, 65, 112, BARVY.vrata);
    ctx.save();
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5;
    cesta(ctx, [[x + 8, P - 8], [x + 57, P - 104]]);
    ctx.stroke();
    ctx.restore();
  }
  // Kokarda nad vraty.
  for (const [r, barva] of [[21, '#b8322a'], [14.5, '#f1ead2'], [7.5, '#3f7a3a']]) {
    ctx.fillStyle = barva;
    ctx.beginPath();
    ctx.arc(1060, P - 143, r, 0, Math.PI * 2);
    ctx.fill();
    if (r === 21) ctx.stroke();
  }
}

/** Řídicí věž: otáčí se na ní radar a v zuřivosti bliká maják. */
function vykresliVez(ctx, cas, zare, poplach, zniceny) {
  cesta(ctx, [[106, P], [114, P - 250], [156, P - 250], [164, P]]);
  ctx.closePath();
  ctx.fillStyle = BARVY.budova;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = BARVY.budovaStin;
  ctx.globalAlpha = 0.6;
  ctx.fillRect(143, P - 250, 30, 250);
  ctx.restore();
  cesta(ctx, [[106, P], [114, P - 250], [156, P - 250], [164, P]]);
  ctx.closePath();
  ctx.stroke();
  for (const y of [195, 130]) obdelnik(ctx, 126, P - y, 13, 20, BARVY.okno);
  obdelnik(ctx, 121, P - 46, 26, 46, BARVY.vrata);

  // Prosklená kabina, nahoře širší.
  cesta(ctx, [[96, P - 250], [84, P - 300], [186, P - 300], [174, P - 250]]);
  ctx.closePath();
  ctx.fillStyle = BARVY.okno;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = BARVY.zuby;
  ctx.globalAlpha = 0.6;
  cesta(ctx, [[104, P - 290], [110, P - 266]]);
  ctx.stroke();
  ctx.restore();
  cesta(ctx, [[121, P - 250], [117, P - 300]]);
  ctx.moveTo(149, P - 250);
  ctx.lineTo(153, P - 300);
  ctx.stroke();
  obdelnik(ctx, 90, P - 254, 90, 10, BARVY.budovaStin);
  obdelnik(ctx, 78, P - 310, 114, 11, BARVY.budovaStin);

  // Radar: talíř se otáčí, proto se zužuje a rozšiřuje. Při poplachu
  // se točí jako splašený; výbuch ho ohne a zůstane viset.
  const otoceni = zniceny ? 1 : Math.cos(cas * (poplach ? 12 : 1.6));
  ctx.save();
  if (zniceny) {
    ctx.translate(135, P - 310);
    ctx.rotate(-1.15 + Math.sin(cas * 5) * 0.06);
    ctx.translate(-135, 310 - P);
  }
  cesta(ctx, [[135, P - 310], [135, P - 332]]);
  ctx.stroke();
  ctx.save();
  ctx.translate(135, P - 340);
  ctx.scale(Math.sign(otoceni || 1) * Math.max(Math.abs(otoceni), 0.12), 1);
  cesta(ctx, [[-26, -14], [0, 22, 26, -14], [0, -4, -26, -14]]);
  ctx.closePath();
  ctx.fillStyle = BARVY.mrakStin;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  cesta(ctx, [[135, P - 340], [135, P - 356]]);
  ctx.stroke();
  ctx.restore();
  if (zniceny && Math.sin(cas * 23) > 0.2) {
    // Jiskry u ohnuté tyče.
    ctx.save();
    ctx.strokeStyle = BARVY.zablesk;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const u = -2.6 + i * 0.5 + Math.sin(cas * 40 + i) * 0.3;
      ctx.moveTo(131 + Math.cos(u) * 8, P - 316 + Math.sin(u) * 8);
      ctx.lineTo(131 + Math.cos(u) * 22, P - 316 + Math.sin(u) * 22);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Poplašný maják na rohu střechy.
  const sviti = (poplach || zare > 0.3) && Math.sin(cas * 10) > 0;
  if (sviti) {
    ctx.fillStyle = 'rgba(230, 60, 30, 0.3)';
    ctx.beginPath();
    ctx.arc(178, P - 317, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = sviti ? '#ff5a2a' : '#8a3a2c';
  ctx.beginPath();
  ctx.arc(178, P - 312, 7, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Větrný rukáv: pruhy se vlní, čím dál od tyče, tím víc. */
function vykresliRukav(ctx, cas) {
  cesta(ctx, [[500, P], [500, P - 135]]);
  ctx.stroke();
  const vlna = (i) => Math.sin(cas * 6 - i * 0.9) * i * 1.8 + i * 1.5;
  for (let i = 0; i < 5; i++) {
    const x = 500 + i * 15;
    const pul = 15 - i * 1.8;
    cesta(ctx, [[x, P - 119 + vlna(i) - pul], [x + 15, P - 119 + vlna(i + 1) - pul + 1.8], [x + 15, P - 119 + vlna(i + 1) + pul - 1.8], [x, P - 119 + vlna(i) + pul]]);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? BARVY.rukav : BARVY.mrak;
    ctx.fill();
    ctx.stroke();
  }
}

/** Pytle s pískem a sudy u krajů (jen kulisa). */
function vykresliZatarasy(ctx) {
  ctx.save();
  ctx.lineWidth = 2.5;
  for (const [x, y] of [[22, 9], [56, 9], [39, 25]]) {
    ctx.fillStyle = BARVY.pytel;
    ctx.beginPath();
    ctx.ellipse(x, P - y, 19, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const x of [1228, 1254]) {
    obdelnik(ctx, x, P - 36, 23, 36, BARVY.sud);
    cesta(ctx, [[x, P - 24], [x + 23, P - 24]]);
    ctx.moveTo(x, P - 12);
    ctx.lineTo(x + 23, P - 12);
    ctx.stroke();
  }
  ctx.restore();
}

/** Ranvej: asfalt se stopami pneumatik, čára a postranní světla. */
function vykresliRanvej(ctx, cas, poplach) {
  ctx.fillStyle = BARVY.asfalt;
  ctx.fillRect(0, P, SIRKA_PLATNA, VYSKA_PLATNA - P);
  ctx.fillStyle = BARVY.asfaltTmavy;
  ctx.fillRect(0, P + 74, SIRKA_PLATNA, VYSKA_PLATNA - P - 74);
  for (const [x, y, s] of [[180, 30, 260], [240, 37, 240], [760, 64, 300], [830, 30, 190]]) ctx.fillRect(x, P + y, s, 4);
  ctx.fillStyle = BARVY.trava;
  ctx.fillRect(0, P, SIRKA_PLATNA, 8);
  ctx.fillStyle = BARVY.caraRanveje;
  for (let x = 20; x < SIRKA_PLATNA; x += 120) {
    cesta(ctx, [[x + 8, P + 45], [x + 78, P + 45], [x + 70, P + 54], [x, P + 54]]);
    ctx.fill();
  }
  // Praskliny.
  ctx.save();
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  cesta(ctx, [[390, P + 62], [412, P + 70], [405, P + 82], [430, P + 94]]);
  ctx.moveTo(1010, P + 18);
  ctx.lineTo(1030, P + 27);
  ctx.lineTo(1052, P + 24);
  ctx.stroke();
  ctx.restore();
  // Světla se rozsvěcují postupně zleva doprava; při poplachu blikají
  // všechna naráz rudě.
  for (let i = 0; i < 11; i++) {
    const sviti = poplach ? Math.sin(cas * 10) > 0 : Math.floor(cas * 8) % 14 === i;
    const x = 40 + i * 120;
    ctx.fillStyle = '#8c8060';
    if (sviti) ctx.fillStyle = poplach ? '#ff3a20' : BARVY.zablesk;
    if (sviti) {
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(x, P + 18, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(x, P + 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
