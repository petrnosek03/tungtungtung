// =============================================================
// kresba.js – vzhled Bombardira (jen kreslení, žádná pravidla)
// =============================================================
// Kreslí se otočený doprava kolem svého středu (0, 0). Čísla jsou
// navržená pro bosse širokého 220 px, zvětšení a zrcadlení dělá
// bombardiro.js. Skládá se odzadu dopředu: vzdálené křídlo, ocas,
// trup, kabina, věžička, hlava, bližší křídlo s motorem a bomba.
// =============================================================

import { BARVY } from '../config.js';

const OBRYS = BARVY.hracObrys;

// Barvy: šedý plech, rudé oko a tmavé vrtule.
const VZHLED = {
  kuze: '#8b8f83',
  kuzeTmava: '#5f6459',
  bricho: '#c9c6b4',
  kov: '#9a9d92',
  kovTmavy: '#6c7068',
  pruh: '#ecebe0',
  motor: '#6f7474',
  vrtule: '#33373a',
  oko: '#d8361f',
  hrbet: '#4b5046',
  tlama: '#7a2320',
  jazyk: '#e0766c',
};
// Po zásahu na okamžik zesvětlá.
const ZASAZENY = {
  ...VZHLED, kuze: '#f1f2e6', kuzeTmava: '#d5d7ca', bricho: '#fffef4', kov: '#f1f2e6', kovTmavy: '#dcded0', motor: '#dcded0',
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} p – póza:
 *   cas, linka (tloušťka obrysu), celist (0 = zavřená, 1 = dokořán),
 *   vrtule (úhel), pohled {x, y} (-1 až 1), vyraz ('zly', 'zuri', 'motaSe'),
 *   zasazen, bomba (visí pod ním?)
 */
export function vykresliBombardira(ctx, p) {
  const S = p.zasazen ? ZASAZENY : VZHLED;
  ctx.save();
  ctx.strokeStyle = OBRYS;
  ctx.lineWidth = p.linka;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  vzdaleneKridlo(ctx, p, S);
  ocas(ctx, p, S);
  trup(ctx, S);
  kabina(ctx);
  vezicka(ctx, S);
  hlava(ctx, p, S);
  blizsiKridlo(ctx, p, S);
  if (p.bomba) zavesenaBomba(ctx, p);
  ctx.restore();
}

// Tvar z bodů: [x, y] = rovná čára, [ohybX, ohybY, x, y] = oblouk.
function tvar(ctx, body, barva, obrys = true) {
  ctx.beginPath();
  body.forEach((b, i) => {
    if (i === 0) ctx.moveTo(b[0], b[1]);
    else if (b.length === 2) ctx.lineTo(b[0], b[1]);
    else ctx.quadraticCurveTo(b[0], b[1], b[2], b[3]);
  });
  ctx.closePath();
  ctx.fillStyle = barva;
  ctx.fill();
  if (obrys) ctx.stroke();
}

function kruh(ctx, x, y, rx, ry, barva, obrys = true) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = barva;
  ctx.fill();
  if (obrys) ctx.stroke();
}

function cara(ctx, body, barva, sirka) {
  ctx.save();
  ctx.strokeStyle = barva;
  ctx.lineWidth = sirka;
  ctx.beginPath();
  body.forEach((b, i) => {
    if (i === 0) ctx.moveTo(b[0], b[1]);
    else if (b.length === 2) ctx.lineTo(b[0], b[1]);
    else ctx.quadraticCurveTo(b[0], b[1], b[2], b[3]);
  });
  ctx.stroke();
  ctx.restore();
}

/** Motor s vrtulí; vrtule míří dopředu a díky perspektivě je to úzká elipsa. */
function motor(ctx, x, y, z, p, S, faze) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(z, z);
  tvar(ctx, [[-22, -3], [-16, -9, -4, -10], [8, -10], [8, 10], [-4, 10], [-16, 9, -22, 3]], S.kovTmavy);
  kruh(ctx, 8, 0, 5, 10.5, S.motor);
  for (const u of [-6, -2, 2, 6]) cara(ctx, [[5.5, u], [10.5, u]], OBRYS, 0.9);
  // Rozmazaný kotouč a tři listy, které se točí.
  ctx.save();
  ctx.globalAlpha *= 0.28;
  kruh(ctx, 15, 0, 7.5, 24, S.vrtule, false);
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const u = p.vrtule + faze + (i * Math.PI * 2) / 3;
    const kx = Math.sin(u) * 7;
    const ky = Math.cos(u) * 23;
    cara(ctx, [[15, 0], [15 + kx, ky]], OBRYS, 7.5);
    cara(ctx, [[15, 0], [15 + kx, ky]], S.vrtule, 4.2);
  }
  kruh(ctx, 16, 0, 4, 4.5, S.motor);
  ctx.restore();
}

function kokarda(ctx, x, y, rx, ry) {
  kruh(ctx, x, y, rx, ry, '#b8322a');
  kruh(ctx, x, y, rx * 0.68, ry * 0.68, '#f1ead2', false);
  kruh(ctx, x, y, rx * 0.36, ry * 0.36, '#3f7a3a', false);
}

function vzdaleneKridlo(ctx, p, S) {
  tvar(ctx, [[26, -8], [-22, -47], [-34, -54, -44, -48], [-22, -8]], S.kovTmavy);
  tvar(ctx, [[-14, -40.5], [-22, -47], [-34, -54, -44, -48], [-38, -37]], S.kovTmavy);
  motor(ctx, 8, -27, 0.72, p, S, 1);
}

function ocas(ctx, p, S) {
  const kyv = Math.sin(p.cas * 4) * 2;
  // Svislá ploutev.
  tvar(ctx, [[-66, -8], [-84, -20, -96 + kyv, -52], [-104 + kyv, -60, -113 + kyv, -52], [-112, -20, -110, 4]], S.kov);
  tvar(ctx, [[-92 + kyv * 0.8, -42], [-96 + kyv, -52], [-104 + kyv, -60, -113 + kyv, -52], [-113 + kyv * 0.8, -42]], S.kovTmavy);
  cara(ctx, [[-101 + kyv * 0.7, -38], [-101, -6]], OBRYS, 1.2);
}

function trup(ctx, S) {
  const obrysTrupu = [[60, -16], [10, -24, -40, -18], [-90, -12, -110, -5], [-117, 1, -110, 7], [-70, 22, -30, 30], [20, 38, 60, 30]];
  tvar(ctx, obrysTrupu, S.kov);
  ctx.save();
  ctx.clip();
  // Světlé břicho.
  tvar(ctx, [[70, 16], [0, 24, -110, 4], [-110, 40], [70, 40]], S.bricho, false);
  cara(ctx, [[60, 16.5], [0, 23, -108, 5]], OBRYS, 1.2);
  // Krokodýlí kůže přechází od krku do plechu v cípech.
  tvar(ctx, [[70, -30], [12, -30], [22, -14], [10, -8], [24, 0], [14, 8], [30, 19], [70, 18]], S.kuze, false);
  cara(ctx, [[14, -26], [22, -14], [10, -8], [24, 0], [14, 8], [30, 19]], OBRYS, 1.4);
  // Bílý pruh s kokardou.
  tvar(ctx, [[-58, -30], [-78, -30], [-82, 30], [-62, 34]], S.pruh, false);
  cara(ctx, [[-58, -30], [-62, 34]], OBRYS, 1.3);
  cara(ctx, [[-78, -30], [-82, 30]], OBRYS, 1.3);
  kokarda(ctx, -70, 0, 7.5, 8.5);
  // Spára mezi plechy a nýty.
  cara(ctx, [[-32, -24], [-34, 34]], OBRYS, 0.9);
  ctx.fillStyle = S.kovTmavy;
  for (let y = -14; y < 18; y += 6) ctx.fillRect(-30, y, 1.8, 1.8);
  for (let x = -104; x < -82; x += 6) ctx.fillRect(x, -1, 1.8, 1.8);
  ctx.restore();
  tvar(ctx, obrysTrupu, 'rgba(0,0,0,0)');
  // Vodorovná ocasní ploutev (k nám).
  tvar(ctx, [[-82, 3], [-100, 14, -124, 17], [-131, 14, -126, 9], [-108, -1]], S.kovTmavy);
  // Hřbetní ostny, směrem k ocasu menší.
  for (let i = 0; i < 6; i++) {
    const x = -8 - i * 14;
    const y = -21.5 + i * 1.9;
    const v = 9 - i * 0.8;
    tvar(ctx, [[x + 5.5, y + 1], [x - 5, y - v], [x - 6.5, y + 2]], S.hrbet);
  }
}

function kabina(ctx) {
  tvar(ctx, [[2, -20], [6, -36, 20, -37], [34, -37, 43, -18]], '#a9d8ea');
  cara(ctx, [[15, -37], [13, -21]], OBRYS, 1.6);
  cara(ctx, [[28, -35], [29, -20]], OBRYS, 1.6);
  cara(ctx, [[18, -33], [17, -27]], '#ffffff', 2.4);
}

/** Bomba pod břichem; špičkou dopředu. */
function zavesenaBomba(ctx, p) {
  ctx.save();
  ctx.translate(-6, 45);
  ctx.rotate(Math.sin(p.cas * 5) * 0.05 - Math.PI / 2);
  ctx.scale(0.52, 0.52);
  tvarBomby(ctx, 17, p.linka * 1.8);
  ctx.restore();
}

/**
 * Bomba špičkou dolů kolem bodu 0, 0: tělo, žlutý proužek a křidélka.
 * Používá ji i padající bomba (bomba.js).
 * @param {number} r – poloměr těla
 */
export function tvarBomby(ctx, r, linka) {
  ctx.save();
  ctx.strokeStyle = OBRYS;
  ctx.lineWidth = linka;
  ctx.lineJoin = 'round';
  // Křidélka nahoře.
  tvar(ctx, [[-r * 0.25, -r * 0.9], [-r * 0.85, -r * 1.25], [-r * 0.85, -r * 1.9], [0, -r * 1.55], [r * 0.85, -r * 1.9], [r * 0.85, -r * 1.25], [r * 0.25, -r * 0.9]], '#6c7068');
  // Tělo: nahoře užší, dole kulatá špička.
  const telo = [[-r * 0.3, -r * 1.3], [-r, -r * 0.7, -r, 0], [-r, r * 0.75, 0, r * 1.15], [r, r * 0.75, r, 0], [r, -r * 0.7, r * 0.3, -r * 1.3]];
  tvar(ctx, telo, '#56624a');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#d3a836';
  ctx.fillRect(-r, r * 0.3, 2 * r, r * 0.26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(-r * 0.65, -r, r * 0.28, r * 1.1);
  ctx.restore();
  tvar(ctx, telo, 'rgba(0, 0, 0, 0)');
  ctx.restore();
}

/** Kulometná věžička pod břichem (ústí v bodě 72, 43). */
function vezicka(ctx, S) {
  tvar(ctx, [[48, 40], [72, 40], [72, 46], [48, 46]], '#3a3f42');
  tvar(ctx, [[30, 30], [32, 47, 44, 47], [56, 47, 57, 30]], S.motor);
  cara(ctx, [[36, 37], [52, 37]], OBRYS, 1.2);
}

function hlava(ctx, p, S) {
  const uhel = 0.1 + p.celist * 0.55;
  // Vnitřek tlamy: výplň mezi čelistmi od pantu asi do dvou třetin.
  const naCelisti = (d) => [54 + Math.cos(uhel) * d, 15 + Math.sin(uhel) * d];
  tvar(ctx, [[44, 8], [100, 6], [80, (6 + naCelisti(46)[1]) / 2 + 2, ...naCelisti(46)], naCelisti(0)], S.tlama);
  // Dolní čelist se otáčí kolem pantu vzadu.
  ctx.save();
  ctx.translate(54, 13);
  ctx.rotate(uhel);
  tvar(ctx, [[6, 3], [16, -7 - p.celist * 6, 30, -4 - p.celist * 3], [42, -4, 43, 3]], S.jazyk);
  tvar(ctx, [[-10, -6], [0, 1], [54, 0], [63, 1, 62, 6], [58, 12, 40, 12], [10, 17, -6, 14]], S.bricho);
  for (const x of [14, 24, 34, 44, 53]) tvar(ctx, [[x, 1], [x + 2.6, -6.5], [x + 5.2, 1]], BARVY.zuby);
  ctx.restore();

  // Horní čelist: nadočnicový hrbol, prohnutý čenich, nozdra na špičce.
  tvar(ctx, [
    [38, -16], [46, -24, 56, -25], [74, -27, 80, -13], [92, -8, 100, -9], [106, -16, 114, -10],
    [123, -5, 119, 4], [117, 11, 106, 9], [98, 14, 90, 10], [80, 15, 70, 11], [62, 16, 50, 17], [38, 14, 38, -16],
  ], S.kuze);
  // Horní zuby přesahují přes okraj.
  for (const [x, y, v] of [[62, 13, 7], [72, 11.5, 6], [82, 12.5, 7], [93, 11, 6], [103, 10, 8], [111, 8.5, 6]]) {
    tvar(ctx, [[x - 3, y - 1], [x, y + v], [x + 3, y - 1]], BARVY.zuby);
  }
  kruh(ctx, 112, -6, 2.6, 1.7, OBRYS, false);
  // Šupiny a vráska úsměvu u koutku.
  for (const [x, y] of [[88, -3], [95, 2], [82, 3], [101, -3], [47, -10], [45, -1]]) {
    cara(ctx, [[x - 2.6, y], [x, y - 3, x + 2.6, y]], S.kuzeTmava, 1.8);
  }
  cara(ctx, [[50, 4], [44, 10, 49, 17]], OBRYS, 1.8);
  oko(ctx, p, S);
}

/** Rudé oko s těžkým víčkem. Když zuří, svítí; po pádu se mu motá hlava. */
function oko(ctx, p, S) {
  if (p.vyraz === 'zuri') {
    ctx.save();
    ctx.globalAlpha *= 0.3 + Math.sin(p.cas * 9) * 0.12;
    kruh(ctx, 66, -15, 17, 17, '#ff5a2a', false);
    ctx.restore();
  }
  kruh(ctx, 66, -15, 9, 9.5, p.vyraz === 'motaSe' ? '#f1ead2' : S.oko);
  if (p.vyraz === 'motaSe') {
    // Točící se spirála.
    ctx.save();
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const u = i * 0.5 - p.cas * 7;
      ctx.lineTo(66 + Math.cos(u) * i * 0.29, -15 + Math.sin(u) * i * 0.29);
    }
    ctx.stroke();
    ctx.restore();
    cara(ctx, [[57, -27], [66, -31, 76, -24]], OBRYS, 3);
    return;
  }
  kruh(ctx, 68 + p.pohled.x * 3.5, -13 + p.pohled.y * 2, p.vyraz === 'zuri' ? 1.3 : 1.9, 6.2, OBRYS, false);
  // Víčko: šikmá čára dolů k čenichu = zlý pohled.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(66, -15, 9, 9.5, 0, 0, Math.PI * 2);
  ctx.clip();
  tvar(ctx, [[54, -28], [54, -20], [80, -12], [80, -28]], S.kuzeTmava);
  ctx.restore();
  cara(ctx, [[56, -20], [77, -13]], OBRYS, 3.6);
}

function blizsiKridlo(ctx, p, S) {
  tvar(ctx, [[20, 8], [-18, 42], [-30, 52, -44, 47], [-50, 43, -46, 36], [-32, 8]], S.kov);
  tvar(ctx, [[-7, 32], [-18, 42], [-30, 52, -44, 47], [-50, 43, -46, 36], [-43, 30]], S.kovTmavy);
  cara(ctx, [[-24, 12], [-37, 36]], OBRYS, 1.2);
  kokarda(ctx, -24, 24, 6.5, 5);
  motor(ctx, 6, 26, 0.95, p, S, 0);
}
