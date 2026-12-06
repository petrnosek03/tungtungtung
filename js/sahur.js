// ============================================================
// sahur.js – kresba Sahura (jen vzhled, žádná pravidla hry)
//
// Sahur je dřevěný špalek: hlava a tělo v jednom, nahoře světlý řez,
// velké oči, dlouhý nos, široký úsměv, tenké ruce a nohy, bosá chodidla
// a baseballová pálka.
//
// Kreslíme v "místních" souřadnicích: bod 0,0 je na zemi mezi chodidly,
// x míří dopředu (kam se Sahur kouká) a záporné y nahoru. Díky tomu
// stačí jedna kresba – doleva ji jen zrcadlově překlopíme.
// ============================================================

import { BARVY, HRAC, KOTOUL } from './config.js';

const OBRYS = 2.5; // tloušťka obrysu v px

/**
 * Nakreslí celého Sahura v póze podle toho, co právě dělá.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./hrac.js').Hrac} hrac
 */
export function vykresliSahura(ctx, hrac) {
  ctx.save();
  ctx.translate(hrac.x + hrac.sirka / 2, hrac.y + hrac.vyska);
  ctx.scale(hrac.smer, 1);
  ctx.lineWidth = OBRYS;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = BARVY.hracObrys;

  if (hrac.casKotoulu > 0) {
    vykresliKotoul(ctx, hrac);
  } else {
    vykresliPostavu(ctx, hrac);
  }
  ctx.restore();
}

/** Stojící, běžící, skákající nebo skrčený Sahur. */
function vykresliPostavu(ctx, hrac) {
  const bezi = hrac.naZemi && hrac.vx !== 0;
  // Fáze kroku podle ujeté dráhy – nohy tak po zemi nekloužou.
  const krok = hrac.x * 0.045 * hrac.smer;

  // Špalek: spodní hrana, výška a šířka. Skrčený je nižší a širší.
  const telo = hrac.skrceny
    ? { spodek: -8, vyska: 37, sirka: 42 }
    : { spodek: -20, vyska: 58, sirka: 34 };
  if (bezi) {
    telo.spodek -= Math.abs(Math.sin(krok)) * 3; // při běhu poskakuje
  } else if (hrac.naZemi) {
    telo.vyska += Math.sin(hrac.cas * 4);        // v klidu dýchá
  }

  // Při běhu se naklání dopředu, ve skoku maličko dozadu.
  let naklon = 0;
  if (bezi) naklon = 0.1;
  else if (!hrac.naZemi) naklon = hrac.vy < 0 ? -0.06 : 0.06;

  vykresliNohy(ctx, hrac, telo, bezi, krok);

  ctx.save();
  ctx.rotate(naklon);
  // Pálka je v klidu ZA tělem (nezakrývá obličej), při úderu před ním.
  const vpredu = Math.min(Math.max((hrac.uhelPalky + 0.5) / 2.1, 0), 1);
  if (vpredu < 0.2) vykresliPalku(ctx, hrac, telo, vpredu);
  vykresliSpalek(ctx, telo, BARVY.hrac);
  vykresliOblicej(ctx, telo, vyrazSahura(hrac), hrac);
  vykresliVolnouRuku(ctx, hrac, telo, bezi, krok);
  if (vpredu >= 0.2) vykresliPalku(ctx, hrac, telo, vpredu);
  ctx.restore();
}

/**
 * Kotoul: schoulený světlý špalek se jednou otočí dokola. Světlá barva
 * hráči říká, že je právě nezranitelný.
 */
function vykresliKotoul(ctx, hrac) {
  const postup = 1 - hrac.casKotoulu / KOTOUL.trvani; // 0 → 1
  const stred = -HRAC.vyskaSkrcena / 2;

  // Čárky rychlosti za zády.
  ctx.save();
  ctx.strokeStyle = BARVY.hracKotoul;
  ctx.globalAlpha = 0.7;
  for (const [y, delka] of [[-12, 16], [0, 26], [12, 16]]) {
    usecka(ctx, -28, stred + y, -28 - delka, stred + y);
  }
  ctx.restore();

  ctx.translate(0, stred);
  ctx.rotate(postup * Math.PI * 2);
  const telo = { spodek: 20, vyska: 38, sirka: 38 };
  vykresliSpalek(ctx, telo, BARVY.hracKotoul);
  vykresliOblicej(ctx, telo, 'kotoul', hrac);
}

// ------------------------------------------------------------
// Tělo
// ------------------------------------------------------------

/** Dřevěný špalek: válec se světlým řezem nahoře a léty dřeva. */
function vykresliSpalek(ctx, telo, barva) {
  const r = telo.sirka / 2;
  const nahore = telo.spodek - telo.vyska;
  const obrysTela = () => {
    ctx.beginPath();
    ctx.moveTo(-r, nahore);
    ctx.lineTo(-r, telo.spodek - 4);
    ctx.quadraticCurveTo(0, telo.spodek + 5, r, telo.spodek - 4);
    ctx.lineTo(r, nahore);
    ctx.closePath();
  };
  obrysTela();
  ctx.fillStyle = barva;
  ctx.fill();

  // Stín na zadní straně a svislá léta dřeva (jen uvnitř špalku).
  ctx.save();
  ctx.clip();
  ctx.fillStyle = BARVY.hracStin;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-r, nahore, 7, telo.vyska + 5);
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = BARVY.hracStin;
  ctx.lineWidth = 1.5;
  usecka(ctx, -r + 10, telo.spodek - 12, -r + 10, telo.spodek);
  usecka(ctx, -2, telo.spodek - 5, -2, telo.spodek + 2);
  usecka(ctx, r - 6, telo.spodek - 13, r - 6, telo.spodek);
  usecka(ctx, -r + 4, nahore + 12, -r + 4, nahore + 26);
  ctx.restore();

  obrysTela();
  ctx.stroke();

  // Řez nahoře s letokruhem.
  elipsa(ctx, 0, nahore, r, 5.5);
  ctx.fillStyle = BARVY.hracRez;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = BARVY.hracStin;
  ctx.lineWidth = 1.5;
  elipsa(ctx, 0, nahore, r * 0.5, 2.2);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------
// Obličej
// ------------------------------------------------------------

/** Jak se Sahur právě tváří: 'usmev', 'zasah' nebo 'mrtvy'. */
function vyrazSahura(hrac) {
  if (hrac.mrtvy) return 'mrtvy';
  // První půlvteřinu po zásahu se lekne.
  if (hrac.casNezranitelnosti > HRAC.nezranitelnostPoZasahu - 0.5) return 'zasah';
  return 'usmev';
}

/** Oči, obočí, nos a pusa. Kouká trochu dopředu (posunuté o 2 px). */
function vykresliOblicej(ctx, telo, vyraz, hrac) {
  const nahore = telo.spodek - telo.vyska;
  // Na nízkém špalku (skrčení, kotoul) je obličej sražený k sobě.
  const s = telo.vyska < 45 ? 0.74 : 1;
  ctx.save();
  ctx.translate(2, nahore + 20 * s + (s < 1 ? 2 : 0));
  ctx.scale(1, s);

  const zavrene = vyraz === 'kotoul' || hrac.cas % 3.2 < 0.12; // občas mrkne
  for (const x of [-8, 8]) {
    vykresliOko(ctx, x, vyraz, zavrene);
  }

  // Husté obočí; při leknutí vyletí nahoru.
  const oboci = vyraz === 'zasah' ? -12.5 : -10;
  ctx.save();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = BARVY.hracOboci;
  oblouk(ctx, -14, oboci + 2, -9, oboci - 3, -3, oboci + 1);
  oblouk(ctx, 3, oboci + 1, 9, oboci - 3, 14, oboci + 2);
  ctx.restore();

  vykresliPusu(ctx, vyraz);

  // Dlouhý nos mezi očima.
  ctx.beginPath();
  ctx.moveTo(-1.5, 1);
  ctx.quadraticCurveTo(-4.5, 12, 1, 12.5);
  ctx.quadraticCurveTo(7.5, 12.5, 2.5, 1);
  ctx.fillStyle = BARVY.hracNos;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function vykresliOko(ctx, x, vyraz, zavrene) {
  if (vyraz === 'mrtvy') {
    usecka(ctx, x - 4, -4, x + 4, 4);
    usecka(ctx, x + 4, -4, x - 4, 4);
    return;
  }
  if (zavrene) {
    oblouk(ctx, x - 5, 0, x, 4, x + 5, 0);
    return;
  }
  elipsa(ctx, x, 0, 6.8, 7.8);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Leknutý má malé zorničky uprostřed, jinak kouká dopředu.
  const r = vyraz === 'zasah' ? 1.8 : 3.4;
  elipsa(ctx, x + (vyraz === 'zasah' ? 0 : 2), 0.5, r, r * 1.15);
  ctx.fillStyle = BARVY.hracObrys;
  ctx.fill();
  if (vyraz !== 'zasah') {
    elipsa(ctx, x + 3, -1, 1.1, 1.1); // odlesk
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.lineWidth = OBRYS;
}

function vykresliPusu(ctx, vyraz) {
  ctx.lineWidth = 1.8;
  if (vyraz === 'zasah' || vyraz === 'mrtvy') {
    elipsa(ctx, 1, 20, 4.5, 4.5); // "ó!"
    ctx.fillStyle = BARVY.hracPusa;
    ctx.fill();
    ctx.stroke();
    return;
  }
  // Široký otevřený úsměv: tmavá pusa, dole jazyk, nahoře zuby.
  const usta = () => {
    ctx.beginPath();
    ctx.moveTo(-12, 13);
    ctx.quadraticCurveTo(1, 18, 13, 13);
    ctx.quadraticCurveTo(11, 27, 1, 27);
    ctx.quadraticCurveTo(-10, 27, -12, 13);
    ctx.closePath();
  };
  usta();
  ctx.fillStyle = BARVY.hracPusa;
  ctx.fill();
  ctx.save();
  ctx.clip();
  elipsa(ctx, 1, 27, 6, 4);
  ctx.fillStyle = BARVY.hracJazyk;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.lineTo(14, 12);
  ctx.lineTo(13, 17);
  ctx.quadraticCurveTo(1, 22.5, -12, 17);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  usta();
  ctx.stroke();
}

// ------------------------------------------------------------
// Nohy, ruce a pálka
// ------------------------------------------------------------

/** Dvě tenké nohy s koleny a velkými bosými chodidly. */
function vykresliNohy(ctx, hrac, telo, bezi, krok) {
  // strana -1 = zadní noha, 1 = přední noha
  for (const strana of [-1, 1]) {
    const kycelX = strana * 8;
    let x = strana * 9; // kde je kotník
    let y = -4;
    let natoceni = 0;
    if (hrac.skrceny) {
      x = strana * 14;
    } else if (bezi) {
      // Nohy se střídají: jedna jde vpřed, druhá je o půl kroku jinde.
      const faze = krok + (strana === 1 ? 0 : Math.PI);
      x = Math.sin(faze) * 17;
      const zdvih = Math.max(Math.cos(faze), 0); // noha jdoucí vpřed je nad zemí
      y = -4 - zdvih * 9;
      natoceni = zdvih * 0.5;
    } else if (!hrac.naZemi) {
      // Nahoru: nohy pokrčené pod tělem. Dolů: natažené k zemi.
      x = hrac.vy < 0 ? strana * 10 - 5 : strana * 11;
      y = hrac.vy < 0 ? -10 - strana * 3 : -4;
      natoceni = hrac.vy < 0 ? 0.35 : 0.15;
    }
    const kolenoX = (kycelX + x) / 2 + 4;
    const kolenoY = (telo.spodek + y) / 2;
    koncetina(ctx, kycelX, telo.spodek, kolenoX, kolenoY, x, y);
    vykresliChodidlo(ctx, x, y, natoceni);
  }
}

/** Velké bosé chodidlo s prsty; 0,0 je kotník. */
function vykresliChodidlo(ctx, x, y, natoceni) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(natoceni);
  ctx.lineWidth = 2;
  ctx.fillStyle = BARVY.hrac;
  ctx.beginPath();
  ctx.moveTo(-5, 3);
  ctx.quadraticCurveTo(-5, -3, 1, -3);
  ctx.quadraticCurveTo(12, -2, 13, 1.5);
  ctx.quadraticCurveTo(13, 3.5, 11, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.2; // čárky mezi prsty
  usecka(ctx, 10, -0.5, 9.5, 1.5);
  usecka(ctx, 7, -1, 6.5, 1);
  ctx.restore();
}

/** Přední ruka bez pálky: v klidu visí, při běhu se kývá. */
function vykresliVolnouRuku(ctx, hrac, telo, bezi, krok) {
  const ramenoX = telo.sirka / 2 - 1;
  const ramenoY = telo.spodek - telo.vyska * 0.36;
  let x = ramenoX + 6;
  let y = ramenoY + 16;
  if (hrac.skrceny) {
    y = ramenoY + 9;
  } else if (bezi) {
    x += Math.sin(krok) * 6;
    y -= 5 + Math.sin(krok) * 4;
  } else if (!hrac.naZemi) {
    x += 5;
    y = ramenoY + (hrac.vy < 0 ? 6 : -10); // při pádu ruka vyletí nahoru
  }
  koncetina(ctx, ramenoX, ramenoY, ramenoX + 7, (ramenoY + y) / 2 + 1, x, y);
  vykresliRuku(ctx, x, y);
}

/**
 * Ruka s pálkou. V klidu ji drží za zády, při úderu (a ťuknutí o zem)
 * ji přetáhne dopředu. Úhel pálky počítá hrac.uhelPalky.
 * @param {number} vpredu – 0 = ruka vzadu, 1 = ruka vpředu
 */
function vykresliPalku(ctx, hrac, telo, vpredu) {
  const ramenoX = -telo.sirka / 2 + 1;
  const ramenoY = telo.spodek - telo.vyska * 0.36;
  const x = -telo.sirka / 2 - 7 + vpredu * (telo.sirka + 8);
  // Při ťuknutí jde ruka níž, aby konec pálky došel až na zem.
  const y = ramenoY + 4 + hrac.tuknuti * 12;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hrac.uhelPalky);
  ctx.fillStyle = BARVY.palka;
  ctx.beginPath();
  // Pálka míří nahoru: tenká rukojeť, široký zakulacený konec.
  ctx.moveTo(-2.5, 6);
  ctx.lineTo(-2.5, -10);
  ctx.quadraticCurveTo(-6.5, -26, -6.5, -42);
  ctx.quadraticCurveTo(-6, -49, 0, -49);
  ctx.quadraticCurveTo(6, -49, 6.5, -42);
  ctx.quadraticCurveTo(6.5, -26, 2.5, -10);
  ctx.lineTo(2.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4; // knoflík na konci rukojeti
  usecka(ctx, -2.5, 7, 2.5, 7);
  ctx.restore();

  koncetina(ctx, ramenoX, ramenoY, (ramenoX + x) / 2 - 3, y + 5, x, y);
  vykresliRuku(ctx, x, y);
}

/** Dlaň – malé kolečko. */
function vykresliRuku(ctx, x, y) {
  elipsa(ctx, x, y, 4.2, 4.2);
  ctx.fillStyle = BARVY.hrac;
  ctx.fill();
  ctx.save();
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** Tenká končetina přes kloub: tmavá silná čára a v ní světlejší tenčí. */
function koncetina(ctx, x1, y1, kloubX, kloubY, x2, y2) {
  ctx.save();
  for (const [barva, sirka] of [[BARVY.hracObrys, 7], [BARVY.hrac, 3.2]]) {
    ctx.strokeStyle = barva;
    ctx.lineWidth = sirka;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(kloubX, kloubY);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------
// Malé pomůcky pro kreslení
// ------------------------------------------------------------

function elipsa(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function usecka(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function oblouk(ctx, x1, y1, ohybX, ohybY, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(ohybX, ohybY, x2, y2);
  ctx.stroke();
}
