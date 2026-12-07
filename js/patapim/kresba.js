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

import { BARVY } from '../config.js';

const OBRYS = BARVY.hracObrys;
const DELKA_NOHY = 190; // px od boku ke kotníku, když je noha natažená
const DELKA_PAZE = 74;  // px – rameno–loket i loket–dlaň

/** Barvy obra; po zásahu na okamžik celý zbělá. */
function barvyObra(zasazen) {
  const b = {
    list: BARVY.mech, tmavy: BARVY.mechTmavy, svetly: BARVY.mechSvetly, vous: BARVY.vous, vousStin: BARVY.vousStin,
    kuze: BARVY.kuze, kuzeTmava: BARVY.kuzeTmava, nos: BARVY.nosPatapima, spicka: BARVY.spickaNosu, koren: BARVY.korenNohy, nehet: BARVY.zuby,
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
  ctx.translate(boss.stredX, boss.spodek - zvednuti);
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
  const kraj = [0, 0.22, 0.42, 0.62, 0.82, 1];
  const body = [
    ...kraj.map((t) => naOse(t, sirka(t))),
    naOse(1.1, 10), naOse(1.07, -14),
    ...[...kraj].reverse().map((t) => naOse(t, -sirka(t))),
  ];
  laloky(ctx, body, 0.42);
  vypln(ctx, b.list);
  // Stín vzadu a obloučky listí.
  laloky(ctx, [naOse(0.05, -8), naOse(0.35, -6), naOse(0.65, -8), naOse(0.98, -10), naOse(0.95, -27), naOse(0.65, -22), naOse(0.35, -22), naOse(0.05, -28)], 0.2);
  ctx.fillStyle = b.tmavy;
  ctx.fill();
  listecky(ctx, b.svetly, [[...naOse(0.25, 14), 8], [...naOse(0.45, 10), 7], [...naOse(0.7, 17), 7]]);

  // Kořeny se kolem nohy kroutí a dole se rozbíhají po nártu.
  for (const [faze, od, konecX, konecY] of [[0, 0.3, -26, 40], [2.2, 0.2, 58, 32], [4.2, 0.42, 22, 36]]) {
    cara(ctx, b.koren, 5, 2, () => {
      ctx.moveTo(...naOse(od, Math.sin(faze + od * 7) * 20));
      for (let t = od + 0.08; t < 1; t += 0.08) ctx.lineTo(...naOse(t, Math.sin(faze + t * 7) * 21));
      ctx.quadraticCurveTo(kotnik[0] + konecX * 0.5, kotnik[1] + 4, kotnik[0] + konecX, kotnik[1] + konecY);
    });
  }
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
  ctx.moveTo(8, -76);
  ctx.bezierCurveTo(6, -48, -11, -38, -8, -16);
  ctx.bezierCurveTo(-3, 1, 10, 0, 24, 0);
  ctx.lineTo(112, 0);
  ctx.bezierCurveTo(132, -6, 130, -36, 110, -44);
  ctx.bezierCurveTo(88, -52, 72, -62, 60, -80);
  ctx.closePath();
  vypln(ctx, b.kuze);
  // Stín u chodidla, kotník a šlachy na nártu.
  ctx.fillStyle = b.kuzeTmava;
  ctx.beginPath();
  ctx.ellipse(22, -7, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = b.kuzeTmava;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(26, -32, 8, 0.2, Math.PI * 1.1);
  for (const [ax, ay, kx, ky] of [[72, -50, 66, -28], [87, -44, 83, -29], [101, -41, 99, -32]]) {
    ctx.moveTo(ax, ay);
    ctx.lineTo(kx, ky);
  }
  ctx.stroke();
  ctx.restore();
  // Prsty od malíčku po palec, každý s nehtem.
  for (const [px, r] of [[42, 10], [58, 11], [75, 12.5], [94, 14], [115, 18]]) {
    ctx.beginPath();
    ctx.ellipse(px, -r * 0.95, r, r * 0.95, 0, 0, Math.PI * 2);
    vypln(ctx, b.kuze);
    ctx.save();
    ctx.lineWidth = 2;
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
  laloky(ctx, [bod(-0.2, -14), bod(0.15, -16), bod(0.5, -14), bod(0.8, -8), bod(0.8, 8), bod(0.5, 14), bod(0.15, 16), bod(-0.2, 14)], 0.4);
  vypln(ctx, b.list);
}

// -------------------------------------------------------------
// Hlava = tělo
// -------------------------------------------------------------

function hlava(ctx, b, boss) {
  const cas = boss.cas;
  const houpani = Math.sin(cas * 1.8) * 2;

  // Listnatá hmota vzadu.
  laloky(ctx, [[-66, -412], [-24, -430], [22, -430], [60, -412], [80, -382], [76, -335], [72, -288], [56, -240], [18, -214], [-30, -210], [-66, -226], [-88, -262], [-99, -305], [-101, -350], [-90, -388]], 0.42);
  vypln(ctx, b.list);
  laloky(ctx, [[-60, -350], [-38, -300], [-40, -250], [-28, -222], [-62, -232], [-82, -266], [-92, -308], [-93, -350]], 0.25);
  ctx.fillStyle = b.tmavy;
  ctx.fill();
  listecky(ctx, b.list, [[-68, -322, 9], [-58, -284, 9], [-74, -266, 7], [-48, -246, 8]]);

  // Obličej.
  ctx.beginPath();
  ctx.ellipse(30, -344, 60, 50, 0, 0, Math.PI * 2);
  vypln(ctx, b.kuze);

  // Plnovous: špičaté prameny, konce se trochu pohupují.
  const h = houpani;
  const vous = [[-34, -352], [-46, -318], [-32, -322], [-40, -282], [-22, -290], [-24, -250], [-2, -264], [8 + h, -226], [24, -254], [42 + h, -230], [50, -262], [70, -250], [70, -284], [86, -292], [80, -322], [78, -336]];
  ctx.beginPath();
  ctx.moveTo(...vous[0]);
  for (let i = 1; i < vous.length; i++) {
    const [ax, ay] = vous[i - 1];
    const [cx, cy] = vous[i];
    ctx.quadraticCurveTo((ax + cx) / 2 + (i % 2 ? -5 : 3), (ay + cy) / 2 + 4, cx, cy);
  }
  ctx.quadraticCurveTo(58, -326, 26, -326);
  ctx.quadraticCurveTo(-10, -326, -34, -352);
  ctx.closePath();
  vypln(ctx, b.vous);
  ctx.save();
  ctx.strokeStyle = b.vousStin;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [ax, ay, cx, cy] of [[-22, -322, -26, -300], [-8, -300, -10, -276], [10, -286, 10, -250], [30, -286, 32, -262], [50, -292, 54, -270], [66, -306, 70, -290]]) {
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(ax + 4, (ay + cy) / 2, cx, cy);
  }
  ctx.stroke();
  ctx.restore();

  pusa(ctx, boss);
  oci(ctx, b, boss);
  nos(ctx, b, boss.pohyb.nos.x);

  // Koruna listí: klobouk s třásní do čela.
  laloky(ctx, [[-98, -356], [-98, -392], [-74, -420], [-40, -438], [0, -446], [40, -440], [76, -422], [100, -394], [92, -376], [66, -386], [40, -390], [12, -388], [-14, -380], [-38, -366], [-54, -344], [-78, -338]], 0.44);
  vypln(ctx, b.list);
  ctx.beginPath();
  ctx.fillStyle = b.svetly;
  for (const [x, y, rx, ry, uhel] of [[-46, -420, 24, 9, -0.4], [4, -430, 26, 9, 0], [52, -418, 20, 8, 0.45]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, uhel, 0, Math.PI * 2);
    ctx.fill();
  }
  listecky(ctx, b.tmavy, [[-76, -374, 9], [-50, -392, 10], [-18, -402, 10], [16, -408, 10], [50, -404, 10], [-64, -356, 7]]);
  // Lístek na temeni se kýve.
  ctx.save();
  ctx.translate(-12, -452);
  ctx.rotate(houpani * 0.05 + boss.pohyb.nos.x * 0.4);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-22, -10, -26, -28);
  ctx.quadraticCurveTo(-2, -26, 0, 0);
  ctx.quadraticCurveTo(4, -22, 24, -24);
  ctx.quadraticCurveTo(20, -6, 0, 0);
  vypln(ctx, b.svetly);
  ctx.restore();
}

/** Třáseň listí přes místo, kde se noha napojuje na hlavu. */
function sukne(ctx, b) {
  laloky(ctx, [[-88, -262], [-58, -274], [-24, -262], [-2, -240], [-10, -218], [-32, -206], [-56, -208], [-78, -224]], 0.42);
  ctx.fillStyle = b.list;
  ctx.fill();
  laloky(ctx, [[-2, -240], [-10, -218], [-32, -206], [-56, -208], [-78, -224], [-88, -262]], 0.42, false);
  ctx.stroke();
  listecky(ctx, b.tmavy, [[-58, -248, 8], [-32, -238, 8], [-54, -226, 7]]);
}

function pusa(ctx, boss) {
  const utoci = boss.chveni > 0 || (boss.nazevUtoku === 'seskok' && boss.utok.faze === 'pad') || boss.nazevUtoku === 'uklouznuti';
  ctx.save();
  ctx.beginPath();
  if (boss.omameny || boss.lezi) {
    ctx.ellipse(20, -300, 12, 10, 0, 0, Math.PI * 2);
    vypln(ctx, BARVY.hracPusa);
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
  const mrac = zare * 11;
  cara(ctx, b.koren, 8, 2.5, () => {
    ctx.moveTo(0, -374 - mrac * 0.2);
    ctx.quadraticCurveTo(20, -385 + mrac * 0.8, 39, -374 + mrac);
    ctx.moveTo(55, -372 + mrac);
    ctx.quadraticCurveTo(67, -382 + mrac * 0.7, 82, -371 - mrac * 0.2);
  });
}

function nos(ctx, b, vychyleni) {
  ctx.save();
  ctx.translate(46, -332);
  ctx.rotate(-vychyleni * 0.45);
  const tvar = () => {
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.bezierCurveTo(0, -18, 40, -20, 60, 8);
    ctx.bezierCurveTo(76, 32, 98, 62, 86, 86);
    ctx.bezierCurveTo(75, 104, 42, 98, 38, 74);
    ctx.bezierCurveTo(34, 50, 18, 34, 0, 25);
    ctx.bezierCurveTo(-16, 18, -18, 4, -12, -4);
    ctx.closePath();
  };
  tvar();
  ctx.fillStyle = b.nos;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = b.spicka;
  ctx.beginPath();
  ctx.ellipse(68, 84, 34, 27, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  tvar();
  ctx.stroke();
  // Odlesk, vrásky u kořene a nosní dírka.
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(38, -4);
  ctx.quadraticCurveTo(56, 10, 66, 34);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = b.kuzeTmava;
  ctx.beginPath();
  ctx.moveTo(8, -12);
  ctx.quadraticCurveTo(14, -2, 10, 8);
  ctx.moveTo(20, -13);
  ctx.quadraticCurveTo(26, -3, 22, 8);
  ctx.stroke();
  ctx.fillStyle = OBRYS;
  ctx.beginPath();
  ctx.ellipse(54, 85, 5, 3.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
