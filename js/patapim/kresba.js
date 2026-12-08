// =============================================================
// patapim/kresba.js – jak Patapim vypadá
// =============================================================
// Lesní obr bez trupu: obrovská listnatá hlava s plnovousem, z ní
// rovnou dvě dlouhé nohy z listí omotané kořeny, dole obří bosá
// chodidla. K tomu hubené ruce a dlouhý převislý nos.
//
// Všechno se kreslí tak, že obr kouká DOPRAVA; když kouká doleva,
// obraz se převrátí (ctx.scale(-1, 1)). Počátek je bod mezi
// chodidly u země, osa y jde nahoru do záporných čísel (temeno -440).
// Pořadí odzadu: přední ruka a noha → hlava → zadní noha a ruka
// (ta je blíž k nám).
// =============================================================

import { SIRKA_PLATNA, UROVEN_PODLAHY, BARVY } from '../config.js';

const OBRYS = BARVY.hracObrys;
const DELKA_NOHY = 190; // px od boku ke kotníku, když je noha natažená
const DELKA_PAZE = 74;  // px – rameno–loket i loket–dlaň

/** Barvy obra; po zásahu na okamžik celý zbělá. */
function barvyObra(zasazen) {
  const b = {
    list: BARVY.mech, tmavy: BARVY.mechTmavy, vous: BARVY.vous,
    kuze: BARVY.kuze, kuzeTmava: BARVY.kuzeTmava, koren: BARVY.korenNohy, nehet: BARVY.zuby,
  };
  if (zasazen) for (const nazev in b) b[nazev] = BARVY.patapimZasah;
  return b;
}

/** @param {import('./patapim.js').Patapim} boss */
export function vykresliObra(ctx, boss) {
  const pohyb = boss.pohyb;
  const b = barvyObra(boss.casZasahu > 0);
  const s = boss.smer;
  // Podřep a propružení po dopadu: hlava jde dolů, kolena se ohnou.
  const dolu = boss.drep * 50 + pohyb.telo.x + Math.sin(boss.cas * 2.2) * 2;
  const tresX = boss.chveni > 0 ? Math.sin(boss.cas * 70) * boss.chveni : 0;

  ctx.save();
  // Když padá nebo leží, otáčí se kolem bodu mezi chodidly. Spodní
  // chodidlo by se zavrtalo do země, proto ho úměrně náklonu zvedneme.
  const zvednuti = Math.abs(Math.sin(boss.naklon)) * boss.rozpetiChodidel / 2;
  if (boss.porazen && boss.lezi) {
    // Poražený se propadá do země: co je pod ní, není vidět.
    ctx.beginPath();
    ctx.rect(-200, -200, SIRKA_PLATNA + 400, UROVEN_PODLAHY + 204);
    ctx.clip();
  }
  ctx.translate(boss.stredX, boss.spodek - zvednuti + boss.propadnuti);
  ctx.rotate(boss.naklon);
  ctx.scale(s, 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = OBRYS;
  ctx.lineWidth = 3.5;

  // Nohy: [zadní (u nás), přední]. x = pata chodidla v převrácených souřadnicích.
  const nohy = boss.chodidla.map((ch) => {
    const predni = ch.strana === s;
    const krok = Math.sin(boss.cas * 24 + (predni ? Math.PI : 0)) * pohyb.beh;
    return {
      predni,
      x: s * (ch.x + ch.sirka / 2 - boss.stredX) - ch.sirka / 2 + krok * 12,
      y: ch.y + ch.vyska - boss.spodek + boss.zaseknuti - Math.max(Math.cos(boss.cas * 24 + (predni ? Math.PI : 0)), 0) * 16 * pohyb.beh,
    };
  }).sort((a) => (a.predni ? -1 : 1));
  const [predniNoha, zadniNoha] = nohy;

  const kolebani = boss.kolebani * 0.05 + pohyb.beh * 0.05;
  const telo = (kresli) => {
    ctx.save();
    ctx.translate(-8 + tresX, dolu - 215);
    ctx.rotate(kolebani + (boss.chveni > 0 ? Math.sin(boss.cas * 38) * 0.05 : 0));
    ctx.translate(0, 215);
    kresli();
    ctx.restore();
  };

  telo(() => ruka(ctx, b, [62, -300], pohyb.ruce.predni, 1));
  noha(ctx, b, boss, predniNoha, 28 + tresX, dolu);
  telo(() => hlava(ctx, b, boss));
  noha(ctx, b, boss, zadniNoha, -46 + tresX, dolu);
  telo(() => {
    sukne(ctx, b);
    ruka(ctx, b, [-74, -312], pohyb.ruce.zadni, -1);
    if (boss.omameny || boss.lezi) hvezdicky(ctx, boss.cas);
  });
  ctx.restore();

  opadaneListi(ctx, boss);
}

// -------------------------------------------------------------
// Pomocné tvary
// -------------------------------------------------------------

/**
 * Laločnatý obrys (listí): body jdou PO SMĚRU hodin a mezi každými
 * dvěma se cesta vyboulí ven.
 */
function laloky(ctx, body, sila = 0.5, uzavrit = true) {
  ctx.beginPath();
  ctx.moveTo(...body[0]);
  const pocet = uzavrit ? body.length : body.length - 1;
  for (let i = 0; i < pocet; i++) {
    const [ax, ay] = body[i];
    const [cx, cy] = body[(i + 1) % body.length];
    const nx = (cy - ay) * sila; // kolmo ven
    const ny = -(cx - ax) * sila;
    ctx.bezierCurveTo(ax + nx, ay + ny, cx + nx, cy + ny, cx, cy);
  }
  if (uzavrit) ctx.closePath();
}

function vypln(ctx, barva) {
  ctx.fillStyle = barva;
  ctx.fill();
  ctx.stroke();
}

/** Obloučky naznačující jednotlivé listy: [x, y, velikost]. */
function listecky(ctx, barva, seznam) {
  ctx.save();
  ctx.strokeStyle = barva;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [x, y, r] of seznam) {
    ctx.moveTo(x - r, y - r * 0.3);
    ctx.quadraticCurveTo(x - r * 0.5, y + r * 0.8, x, y);
    ctx.quadraticCurveTo(x + r * 0.5, y + r * 0.8, x + r, y - r * 0.3);
  }
  ctx.stroke();
  ctx.restore();
}

/** Čára s obrysem (kořeny, prsty, paže). */
function cara(ctx, barva, tloustka, obrys, kresli) {
  ctx.save();
  for (const [barvaCary, sirka] of [[OBRYS, tloustka + obrys * 2], [barva, tloustka]]) {
    ctx.strokeStyle = barvaCary;
    ctx.lineWidth = sirka;
    ctx.beginPath();
    kresli();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Kloub mezi bodem A a B, když mají oba díly danou délku (koleno,
 * loket). strana ±1 = na kterou stranu se ohýbá. Pythagorova věta:
 * kloub je nad středem spojnice ve výšce √(délka² − (d/2)²).
 */
function kloub([ax, ay], [bx, by], delka, strana) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy) || 1;
  const vyska = Math.sqrt(Math.max(delka * delka - (d * d) / 4, 0)) * strana;
  return [(ax + bx) / 2 + (dy / d) * vyska, (ay + by) / 2 - (dx / d) * vyska];
}

// -------------------------------------------------------------
// Noha a chodidlo
// -------------------------------------------------------------

function noha(ctx, b, boss, { x, y }, bokX, dolu) {
  ctx.save();
  if (boss.zaseknuti > 0) {
    // Zaseknuté chodidlo: co je pod zemí, není vidět.
    ctx.beginPath();
    ctx.rect(-400, -700, 800, 700);
    ctx.clip();
  }
  const bok = [bokX, -232 + dolu];
  const kotnik = [x + 33, y - 66];
  const koleno = kloub(bok, kotnik, DELKA_NOHY / 2, 1);
  // Bod na ose nohy (oblouk bok → koleno → kotník) a kolmice na ni.
  const ridici = [koleno[0] * 2 - (bok[0] + kotnik[0]) / 2, koleno[1] * 2 - (bok[1] + kotnik[1]) / 2];
  const naOse = (t, vedle) => {
    const u = 1 - t;
    const bod = [0, 1].map((i) => u * u * bok[i] + 2 * u * t * ridici[i] + t * t * kotnik[i]);
    const sm = [0, 1].map((i) => 2 * u * (ridici[i] - bok[i]) + 2 * t * (kotnik[i] - ridici[i]));
    const d = Math.hypot(...sm) || 1;
    return [bod[0] + (sm[1] / d) * vedle, bod[1] - (sm[0] / d) * vedle];
  };
  const sirka = (t) => 34 - 30 * t * (1 - t) - 7 * t;

  chodidlo(ctx, b, x, y);

  // Listnatá nohavice: pravá strana shora dolů, levá zpátky nahoru.
  const kraj = [0, 0.36, 0.7, 1];
  const body = [
    ...kraj.map((t) => naOse(t, sirka(t))),
    ...[...kraj].reverse().map((t) => naOse(t, -sirka(t))),
  ];
  laloky(ctx, body, 0.22);
  vypln(ctx, b.list);
  // Kolem nohy se vine jeden tlustý kořen a končí na nártu.
  cara(ctx, b.koren, 11, 3, () => {
    for (let t = 0.2; t < 1; t += 0.08) ctx.lineTo(...naOse(t, Math.sin(3.2 + t * 6) * 25));
    ctx.quadraticCurveTo(kotnik[0] + 22, kotnik[1] + 4, kotnik[0] + 44, kotnik[1] + 30);
  });
  ctx.restore();

  // Hroudy hlíny kolem zaseknutého chodidla.
  if (boss.zaseknuti > 0) {
    laloky(ctx, [[x - 20, 3], [x, -4], [x + 24, -7], [x + 50, -3], [x + 78, -6], [x + 106, -4], [x + 134, 3]], 0.45, false);
    vypln(ctx, BARVY.hlina);
  }
}

/** Bosé chodidlo: x = pata, y = zem. Hitbox je 120 × 56, kresba o chlup větší. */
function chodidlo(ctx, b, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(34, -78);
  ctx.bezierCurveTo(4, -70, -11, -40, -8, -16);
  ctx.bezierCurveTo(-3, 1, 10, 0, 24, 0);
  ctx.lineTo(112, 0);
  ctx.bezierCurveTo(132, -6, 130, -36, 110, -44);
  ctx.bezierCurveTo(88, -52, 72, -62, 60, -80);
  ctx.closePath();
  vypln(ctx, b.kuze);
  // Prsty od malíčku po palec, nehet má jen palec.
  for (const [px, r] of [[42, 10], [58, 11], [75, 12.5], [94, 14], [115, 18]]) {
    ctx.beginPath();
    ctx.ellipse(px, -r * 0.95, r, r * 0.95, 0, 0, Math.PI * 2);
    vypln(ctx, b.kuze);
    if (r < 18) continue;
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(px + r * 0.25, -r * 0.8, r * 0.48, r * 0.42, 0, 0, Math.PI * 2);
    vypln(ctx, b.nehet);
    ctx.restore();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// Ruka
// -------------------------------------------------------------

function ruka(ctx, b, rameno, dlan, strana) {
  const loket = kloub(rameno, dlan, DELKA_PAZE, strana);
  cara(ctx, b.kuze, 12, 3.5, () => {
    ctx.moveTo(...rameno);
    ctx.quadraticCurveTo(...loket, ...dlan);
  });
  // Prsty pokračují ve směru předloktí.
  const uhel = Math.atan2(dlan[1] - loket[1], dlan[0] - loket[0]);
  ctx.save();
  ctx.translate(...dlan);
  ctx.rotate(uhel);
  for (const [odklon, delka] of [[-0.95, 17], [-0.35, 25], [0.05, 27], [0.45, 24]]) {
    cara(ctx, b.kuze, 6, 3, () => {
      ctx.moveTo(4, 0);
      ctx.lineTo(Math.cos(odklon) * delka, Math.sin(odklon) * delka);
    });
  }
  ctx.beginPath();
  ctx.ellipse(3, 0, 11, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = b.kuze;
  ctx.fill();
  ctx.restore();
  // Listnatý rukáv od ramene k lokti.
  const dx = loket[0] - rameno[0];
  const dy = loket[1] - rameno[1];
  const d = Math.hypot(dx, dy) || 1;
  const bod = (t, vedle) => [rameno[0] + dx * t - (dy / d) * vedle, rameno[1] + dy * t + (dx / d) * vedle];
  laloky(ctx, [bod(-0.2, -14), bod(0.35, -15), bod(0.8, -11), bod(0.8, 11), bod(0.35, 15), bod(-0.2, 14)], 0.3);
  vypln(ctx, b.list);
}

// -------------------------------------------------------------
// Hlava = tělo
// -------------------------------------------------------------

function hlava(ctx, b, boss) {
  const cas = boss.cas;
  const houpani = Math.sin(cas * 1.8) * 2;

  // Listnatá hmota vzadu.
  laloky(ctx, [[-60, -415], [50, -415], [78, -370], [74, -300], [50, -236], [-8, -212], [-66, -226], [-92, -285], [-96, -352]], 0.28);
  vypln(ctx, b.list);

  // Obličej.
  ctx.beginPath();
  ctx.ellipse(30, -344, 60, 50, 0, 0, Math.PI * 2);
  vypln(ctx, b.kuze);

  // Plnovous: pět velkých špiček, konce se trochu pohupují.
  const h = houpani;
  ctx.beginPath();
  ctx.moveTo(-34, -352);
  for (const [ax, ay, x, y] of [
    [-50, -320, -48, -290], [-38, -296, -28, -296],
    [-34, -268, -22 + h, -246], [-8, -258, 0, -268],
    [4, -240, 22 + h, -222], [36, -244, 38, -266],
    [50, -252, 64 + h, -240], [66, -262, 64, -288],
    [78, -284, 90, -284], [84, -310, 78, -336],
  ]) ctx.quadraticCurveTo(ax, ay, x, y);
  ctx.quadraticCurveTo(58, -326, 26, -326);
  ctx.quadraticCurveTo(-10, -326, -34, -352);
  ctx.closePath();
  vypln(ctx, b.vous);

  pusa(ctx, boss);
  oci(ctx, b, boss);
  nos(ctx, b, boss.pohyb.nos.x);

  // Koruna listí: klobouk s třásní do čela.
  laloky(ctx, [[-96, -350], [-92, -402], [-46, -434], [12, -440], [66, -424], [98, -388], [58, -384], [12, -384], [-28, -370], [-54, -340]], 0.36);
  vypln(ctx, b.list);
  // Tři obloučky, ať je poznat, že je to listí.
  listecky(ctx, b.tmavy, [[-58, -384, 12], [-12, -408, 12], [42, -406, 12]]);
  // Lístek na temeni se kýve.
  ctx.save();
  ctx.translate(-12, -452);
  ctx.rotate(houpani * 0.05 + boss.pohyb.nos.x * 0.4);
  vykresliVyhonek(ctx, b.list);
  ctx.restore();
  if (boss.brek > 0) slzy(ctx, boss);
}

/** Třáseň listí přes místo, kde se noha napojuje na hlavu. */
function sukne(ctx, b) {
  const spodek = [[8, -244], [-16, -214], [-60, -210], [-90, -250]];
  laloky(ctx, [[-60, -280], [-16, -276], ...spodek], 0.3);
  ctx.fillStyle = b.list;
  ctx.fill();
  laloky(ctx, spodek, 0.3, false);
  ctx.stroke();
}

function pusa(ctx, boss) {
  const utoci = boss.chveni > 0 || (boss.nazevUtoku === 'seskok' && boss.utok.faze === 'pad') || boss.nazevUtoku === 'uklouznuti';
  ctx.save();
  ctx.beginPath();
  if (boss.omameny || boss.lezi) {
    ctx.ellipse(20, -300, 12, 10, 0, 0, Math.PI * 2);
    vypln(ctx, BARVY.hracPusa);
  } else if (boss.brek > 0) {
    // Brečí: pusa do obráceného úsměvu, při slzách dokořán.
    const o = boss.brek === 2 ? 1 + Math.sin(boss.cas * 20) * 0.12 : 0.45;
    ctx.moveTo(-12, -284);
    ctx.bezierCurveTo(-8, -298 - 26 * o, 48, -298 - 26 * o, 52, -284);
    ctx.quadraticCurveTo(20, -294 + 16 * o, -12, -284);
    ctx.closePath();
    vypln(ctx, BARVY.hracPusa);
    if (boss.brek === 2) {
      ctx.beginPath();
      ctx.ellipse(20, -290, 14, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = BARVY.jazyk;
      ctx.fill();
    }
  } else if (utoci) {
    // "Brrr": dokořán otevřená pusa, která se chvěje.
    const chveni = boss.chveni > 0 ? Math.sin(boss.cas * 50) * 4 : 0;
    ctx.ellipse(20, -298, 23 + chveni, 15 - chveni, 0, 0, Math.PI * 2);
    vypln(ctx, BARVY.hracPusa);
    ctx.beginPath();
    ctx.ellipse(20, -290, 13, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.jazyk;
    ctx.fill();
  } else {
    // Úsměv s horními zuby.
    ctx.moveTo(-10, -316);
    ctx.quadraticCurveTo(20, -306, 50, -312);
    ctx.quadraticCurveTo(40, -282, 16, -284);
    ctx.quadraticCurveTo(-4, -288, -10, -316);
    ctx.fillStyle = BARVY.hracPusa;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = BARVY.zuby;
    ctx.fillRect(-12, -318, 70, 14);
    ctx.restore();
    ctx.stroke();
  }
  ctx.restore();
}

function oci(ctx, b, boss) {
  const zare = boss.pohyb.zare;
  const mrka = boss.cas % 3.4 < 0.1;
  for (const [x, r] of [[66, 14], [22, 17]]) {
    const y = -357;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (boss.omameny || boss.lezi) {
      // Omámený: v očích spirály.
      vypln(ctx, BARVY.zuby);
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const uhel = i * 0.55 + boss.cas * 6;
        ctx.lineTo(x + Math.cos(uhel) * i * r * 0.033, y + Math.sin(uhel) * i * r * 0.033);
      }
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (boss.brek > 0) {
      // Pevně zavřené oko: oblouček dolů.
      vypln(ctx, b.kuzeTmava);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.75, y + 5);
      ctx.quadraticCurveTo(x, y - 9, x + r * 0.75, y + 5);
      ctx.stroke();
      continue;
    }
    if (mrka) {
      vypln(ctx, b.kuzeTmava);
      ctx.beginPath();
      ctx.moveTo(x - r, y + 2);
      ctx.quadraticCurveTo(x, y + 9, x + r, y + 2);
      ctx.stroke();
      continue;
    }
    vypln(ctx, zare > 0.5 ? BARVY.okoZurive : BARVY.zuby);
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y + 1, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = zare > 0.5 ? BARVY.duhovkaZuriva : BARVY.duhovkaPatapima;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.36, y + 1, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = OBRYS;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.15, y - r * 0.25, r * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = BARVY.zuby;
    ctx.fill();
  }
  // Huňatá obočí; v zuřivosti se stáhnou ke kořeni nosu.
  // Když brečí, naopak se u nosu zvednou.
  const mrac = boss.brek > 0 ? -12 : zare * 11;
  cara(ctx, b.koren, 8, 2.5, () => {
    ctx.moveTo(0, -374 - mrac * 0.2);
    ctx.quadraticCurveTo(20, -385 + mrac * 0.8, 39, -374 + mrac);
    ctx.moveTo(55, -372 + mrac);
    ctx.quadraticCurveTo(67, -382 + mrac * 0.7, 82, -371 - mrac * 0.2);
  });
}

/**
 * Drobné slzičky: nejdřív se kutálejí po tvářích, pak jich je víc
 * a odskakují malým obloukem do stran.
 */
function slzy(ctx, boss) {
  const naplno = boss.brek === 2;
  const pocet = naplno ? 7 : 2; // z každého oka
  ctx.lineWidth = 2;
  for (const [okoX, smer] of [[8, -1], [78, 1]]) {
    for (let i = 0; i < pocet; i++) {
      const t = (boss.cas * (naplno ? 1.6 : 1.1) + i / pocet) % 1; // 0 → 1 a znovu
      // Každá letí trochu jinak daleko, ať netvoří souvislý proud.
      const daleko = naplno ? 34 + ((i * 3) % 7) * 8 : 5;
      const x = okoX + smer * daleko * t;
      const y = -346 + (naplno ? -50 * t + 120 * t * t : 42 * t);
      const r = 5 * Math.min(t * 6, 1, (1 - t) * 4); // vyroste a zase zmizí
      if (r < 1) continue; // z tak malé by zbyla jen tečka obrysu
      ctx.beginPath();
      ctx.moveTo(x, y - r * 2);
      ctx.quadraticCurveTo(x + r, y - r * 0.6, x + r, y);
      ctx.arc(x, y, r, 0, Math.PI);
      ctx.quadraticCurveTo(x - r, y - r * 0.6, x, y - r * 2);
      ctx.closePath();
      vypln(ctx, BARVY.kapka);
    }
  }
}

/** Nos jako pálka: u očí úzký, dopředu se rozšiřuje do kulatého konce. */
function nos(ctx, b, vychyleni) {
  ctx.save();
  ctx.translate(44, -338);
  ctx.rotate(0.42 - vychyleni * 0.35);
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.bezierCurveTo(22, -13, 44, -27, 70, -28);
  ctx.bezierCurveTo(112, -28, 112, 30, 70, 30);
  ctx.bezierCurveTo(44, 29, 22, 15, -4, 13);
  ctx.bezierCurveTo(-15, 11, -15, -9, -4, -11);
  ctx.closePath();
  vypln(ctx, b.kuze);
  // Dvě vrásky u kořene.
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.quadraticCurveTo(17, 0, 13, 8);
  ctx.moveTo(24, -10);
  ctx.quadraticCurveTo(29, 0, 25, 9);
  ctx.stroke();
  ctx.restore();
}

/** Omámený: kolem hlavy krouží hvězdičky. */
function hvezdicky(ctx, cas) {
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const uhel = cas * 5 + (i * Math.PI) / 2;
    const x = Math.cos(uhel) * 100;
    const y = -468 + Math.sin(uhel) * 16;
    ctx.beginPath();
    for (let j = 0; j < 10; j++) {
      const a = -Math.PI / 2 + (j * Math.PI) / 5;
      const r = j % 2 === 0 ? 13 : 6;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    vypln(ctx, BARVY.zablesk);
  }
}

/** Lístky, které z obra opadaly. */
function opadaneListi(ctx, boss) {
  ctx.save();
  ctx.strokeStyle = OBRYS;
  ctx.lineWidth = 2;
  for (const list of boss.pohyb.listky) {
    ctx.globalAlpha = Math.min(list.zivot * 2, 1);
    vykresliListek(ctx, list.x, list.y, Math.sin(boss.cas * 5 + list.faze), list.faze > 3 ? BARVY.mech : BARVY.mechSvetly);
  }
  ctx.restore();
}

/** Výhonek se dvěma lístky (na temeni; po porážce zbude na mechu). */
export function vykresliVyhonek(ctx, barva) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-22, -10, -26, -28);
  ctx.quadraticCurveTo(-2, -26, 0, 0);
  ctx.quadraticCurveTo(4, -22, 24, -24);
  ctx.quadraticCurveTo(20, -6, 0, 0);
  vypln(ctx, barva);
}

/** Jeden lístek se žilkou (používá ho i les a scénky). */
export function vykresliListek(ctx, x, y, uhel, barva) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(uhel);
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(0, -9, 10, 0);
  ctx.quadraticCurveTo(0, 9, -10, 0);
  ctx.fillStyle = barva;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(13, 0);
  ctx.stroke();
  ctx.restore();
}
