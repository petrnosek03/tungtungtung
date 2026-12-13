// ============================================================
// sahur.js – kresba Sahura (jen vzhled, žádná pravidla hry)
//
// Sahur je vysoký dřevěný špalek: hlava a tělo v jednom, nahoře světlý
// řez. Má lidský obličej jako vyřezaný do dřeva (zírající oči, dlouhý
// nos, rty, bradu), lidské ruce a nohy a baseballovou pálku. Kresba je
// o kus vyšší než oblast zásahu (40 × 70 px) – temeno se nepočítá.
//
// Kreslíme v "místních" souřadnicích: bod 0,0 je na zemi mezi chodidly,
// x míří dopředu (kam se Sahur kouká) a záporné y nahoru. Díky tomu
// stačí jedna kresba – doleva ji jen zrcadlově překlopíme.
// ============================================================

import { BARVY, HRAC, KOTOUL, UROVEN_PODLAHY } from './config.js';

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
  // Ve scénkách se hrac.naZemi nepočítá, proto se díváme i na výšku nohou.
  const naZemi = hrac.naZemi || hrac.y + hrac.vyska >= UROVEN_PODLAHY;
  const bezi = naZemi && hrac.vx !== 0;
  // Fáze kroku podle ujeté dráhy – nohy tak po zemi nekloužou.
  const krok = hrac.x * 0.042 * hrac.smer;

  // Špalek: spodní hrana, výška a šířka. Stojící je vysoký a štíhlý,
  // skrčený nižší a širší.
  const telo = hrac.skrceny
    ? { spodek: -10, vyska: 38, sirka: 35 }
    : { spodek: -26, vyska: 66, sirka: 28 };
  if (bezi) {
    telo.spodek -= Math.abs(Math.sin(krok)) * 3;   // při běhu poskakuje
  } else if (naZemi) {
    telo.vyska += Math.sin(hrac.cas * 3) * 0.8;    // v klidu dýchá
  }

  // Při běhu se naklání dopředu, ve skoku maličko dozadu.
  let naklon = 0;
  if (bezi) naklon = 0.1;
  else if (!naZemi) naklon = hrac.vy < 0 ? -0.06 : 0.06;

  vykresliNohy(ctx, hrac, telo, naZemi, bezi, krok);

  ctx.save();
  ctx.rotate(naklon);
  // Pálka je v klidu ZA tělem (nezakrývá obličej), při úderu před ním.
  const vpredu = Math.min(Math.max((hrac.uhelPalky + 0.5) / 2.1, 0), 1);
  if (vpredu < 0.2) vykresliPalku(ctx, hrac, telo, vpredu);
  vykresliSpalek(ctx, telo, BARVY.hrac);
  vykresliOblicej(ctx, telo, vyrazSahura(hrac), hrac);
  vykresliVolnouRuku(ctx, hrac, telo, naZemi, bezi, krok);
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
  const telo = { spodek: 20, vyska: 40, sirka: 34 };
  vykresliSpalek(ctx, telo, BARVY.hracKotoul);
  vykresliOblicej(ctx, telo, 'usmev', hrac);
}

// ------------------------------------------------------------
// Tělo
// ------------------------------------------------------------

/** Dřevěný špalek: nahoře světlý řez, u obličeje širší, v pase užší. */
function vykresliSpalek(ctx, telo, barva) {
  const r = telo.sirka / 2;
  const nahore = telo.spodek - telo.vyska;
  const pas = telo.spodek - telo.vyska * 0.3;
  const obrysTela = () => {
    ctx.beginPath();
    ctx.moveTo(-r, nahore);
    ctx.quadraticCurveTo(-r + 3, pas, -r + 1, telo.spodek - 2);
    ctx.quadraticCurveTo(0, telo.spodek + 4, r - 1, telo.spodek - 2);
    ctx.quadraticCurveTo(r - 3, pas, r, nahore);
    ctx.closePath();
  };
  obrysTela();
  ctx.fillStyle = barva;
  ctx.fill();

  // Stín na zadní straně a léta dřeva pod bradou (jen uvnitř špalku).
  ctx.save();
  ctx.clip();
  ctx.fillStyle = BARVY.hracStin;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(-r, nahore, 6, telo.vyska + 5);
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = BARVY.hracStin;
  ctx.lineWidth = 1.2;
  const leta = telo.vyska * 0.3; // jak vysoko léta sahají
  oblouk(ctx, -r + 8, telo.spodek + 2, -r + 10, telo.spodek - leta * 0.5, -r + 7, telo.spodek - leta);
  oblouk(ctx, -1, telo.spodek + 3, -3, telo.spodek - leta * 0.4, 0, telo.spodek - leta * 0.75);
  oblouk(ctx, r - 9, telo.spodek + 2, r - 12, telo.spodek - leta * 0.5, r - 8, telo.spodek - leta);
  oblouk(ctx, r - 4, telo.spodek, r - 6, telo.spodek - leta * 0.6, r - 4, telo.spodek - leta * 1.3);
  ctx.restore();

  obrysTela();
  ctx.stroke();

  // Řez nahoře s letokruhem.
  elipsa(ctx, 0, nahore, r, 4.5);
  ctx.fillStyle = BARVY.hracRez;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = BARVY.hracStin;
  ctx.lineWidth = 1.2;
  elipsa(ctx, 0, nahore, r * 0.5, 1.8);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------
// Obličej – lidský, jako vyřezaný do dřeva
// ------------------------------------------------------------

/** Jak se Sahur právě tváří: 'usmev', 'zasah' nebo 'mrtvy'. */
/** Duhovka zlé postavy (menu Krvavého měsíce). */
export const ZLE_OKO = '#d0141c';

export function vyrazSahura(hrac) {
  if (hrac.mrtvy) return 'mrtvy';
  // První půlvteřinu po zásahu se lekne.
  if (hrac.casNezranitelnosti > HRAC.nezranitelnostPoZasahu - 0.5) return 'zasah';
  return 'usmev';
}

/**
 * Bod 0,0 obličeje je mezi očima. Kouká trochu dopředu (o 1 px).
 * hrac.nalada (jen v menu): 'zly' (Krvavý měsíc) = zamračený s rudýma
 * očima, 'vesely' (Lehká) = zvednuté obočí a růžové tváře.
 */
function vykresliOblicej(ctx, telo, vyraz, hrac) {
  if (hrac.nalada) vyraz = hrac.nalada;
  const nahore = telo.spodek - telo.vyska;
  // Na nízkém špalku (skrčení, kotoul) je obličej širší a sražený.
  const nizky = telo.vyska < 45;
  const sy = nizky ? 0.8 : 1;
  ctx.save();
  ctx.translate(1, nahore + (nizky ? 14 : 19));
  ctx.scale(telo.sirka / 31, sy);

  vykresliRysy(ctx);
  if (vyraz === 'vesely') {
    // Růžové tváře pod očima.
    ctx.save();
    ctx.fillStyle = 'rgba(240, 110, 110, 0.45)';
    elipsa(ctx, -9.5, 8.5, 3.6, 2.2);
    ctx.fill();
    elipsa(ctx, 10, 8.5, 3.4, 2.2);
    ctx.fill();
    ctx.restore();
  }

  const zavrene = hrac.cas % 6 < 0.1; // mrkne jen málokdy – pořád zírá
  for (const x of [-6.5, 6.5]) {
    vykresliOko(ctx, x, vyraz, zavrene);
  }

  // Klenuté obočí; při leknutí vyletí nahoru. Zlý se mračí:
  // obočí jde šikmo dolů k nosu.
  const oboci = vyraz === 'zasah' || vyraz === 'vesely' ? -11.5 : -9.3;
  ctx.strokeStyle = BARVY.hracOboci;
  ctx.lineWidth = vyraz === 'zly' ? 3 : 2.4;
  if (vyraz === 'zly') {
    oblouk(ctx, -13, oboci - 2.5, -8, oboci - 1.5, -2.5, oboci + 4.5);
    oblouk(ctx, 2.5, oboci + 4.5, 8, oboci - 1.5, 12.5, oboci - 2.5);
  } else {
    oblouk(ctx, -12.5, oboci + 2.5, -8, oboci - 3.5, -2.5, oboci + 1.5);
    oblouk(ctx, 2.5, oboci + 1.5, 8, oboci - 3.5, 12, oboci + 2.5);
  }
  ctx.strokeStyle = BARVY.hracObrys;

  vykresliPusu(ctx, vyraz);
  vykresliNos(ctx);
  ctx.restore();
}

/** Světlé líce a brada a rýhy od nosu ke koutkům – dělají lidskou tvář. */
function vykresliRysy(ctx) {
  ctx.save();
  ctx.fillStyle = BARVY.hracNos;
  ctx.globalAlpha = 0.7;
  elipsa(ctx, -8, 10.5, 2.8, 2.2);
  ctx.fill();
  elipsa(ctx, 9, 10.5, 2.6, 2.2);
  ctx.fill();
  elipsa(ctx, 1, 25.5, 4.5, 2.4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = BARVY.hracStin;
  ctx.lineWidth = 1.3;
  oblouk(ctx, -4.5, 9.5, -10, 10.5, -12, 15.5);
  oblouk(ctx, 6, 9.5, 10, 9.5, 11.5, 12.5);
  oblouk(ctx, -7, 25, 1, 33, 9, 25); // brada
  ctx.restore();
}

function vykresliOko(ctx, x, vyraz, zavrene) {
  ctx.save();
  if (vyraz === 'mrtvy') {
    ctx.lineWidth = 2.2;
    usecka(ctx, x - 3.5, -3.5, x + 3.5, 3.5);
    usecka(ctx, x + 3.5, -3.5, x - 3.5, 3.5);
  } else if (zavrene) {
    ctx.lineWidth = 2;
    oblouk(ctx, x - 5, 0, x, 4, x + 5, 0);
  } else {
    elipsa(ctx, x, 0, 5.8, 5.8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Upřený pohled: hnědá duhovka, kolem které je vidět bělmo.
    // Leknutý má jen tečky.
    const zornickaX = x + (vyraz === 'zasah' ? 0 : 0.8);
    if (vyraz !== 'zasah') {
      elipsa(ctx, zornickaX, 0, 3.1, 3.1);
      ctx.fillStyle = vyraz === 'zly' ? ZLE_OKO : BARVY.hracDuhovka;
      ctx.fill();
    }
    elipsa(ctx, zornickaX, 0, 1.6, 1.6);
    ctx.fillStyle = BARVY.hracObrys;
    ctx.fill();
    elipsa(ctx, zornickaX + 1.1, -1.2, 0.8, 0.8); // lesk
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    // Horní víčko (silnější linka) a váček pod okem.
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, 0, 5.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = BARVY.hracStin;
    ctx.lineWidth = 1.1;
    oblouk(ctx, x - 3, 7.3, x, 8.5, x + 3, 7.3);
  }
  ctx.restore();
}

/** Dlouhý nos: hřbet vychází z čela, dole chřípí a nosní dírka. */
function vykresliNos(ctx) {
  ctx.beginPath();
  ctx.moveTo(-0.8, -4);
  ctx.quadraticCurveTo(-0.5, 5, -3, 8.5);
  ctx.quadraticCurveTo(-4, 11.5, -0.5, 11.3);
  ctx.quadraticCurveTo(2, 13.5, 4.2, 11.2);
  ctx.quadraticCurveTo(6.6, 10.5, 4.8, 8);
  ctx.quadraticCurveTo(2.2, 4, 1.6, -4);
  ctx.fillStyle = BARVY.hracNos;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

function vykresliPusu(ctx, vyraz) {
  if (vyraz === 'zasah' || vyraz === 'mrtvy') {
    elipsa(ctx, 1, 18.5, 3.6, 4); // "ó!"
    ctx.fillStyle = BARVY.hracPusa;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    return;
  }
  // Rty: tmavší dřevo, horní s prohnutím uprostřed, spodní plnější.
  ctx.beginPath();
  ctx.moveTo(-9.5, 14.5);
  ctx.quadraticCurveTo(-3, 16.5, -0.5, 15.8);
  ctx.lineTo(1, 16.4);
  ctx.lineTo(2.5, 15.8);
  ctx.quadraticCurveTo(5, 16.5, 11, 14);
  ctx.quadraticCurveTo(7, 22.5, 1, 22.5);
  ctx.quadraticCurveTo(-6, 22.5, -9.5, 14.5);
  ctx.closePath();
  ctx.fillStyle = BARVY.hracRty;
  ctx.fill();
  // Zavřený, až moc široký úsměv; přední koutek je o kousek výš.
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-11, 13);
  ctx.bezierCurveTo(-7, 20.5, 7.5, 21, 12, 11.5);
  ctx.stroke();
}

// ------------------------------------------------------------
// Nohy, ruce a pálka
// ------------------------------------------------------------

/**
 * Dvě lidské nohy s koleny a velkými bosými chodidly. Stejně se hýbe
 * i Cappuccino (coop/cappuccino.js), jen má jinou barvu a boty.
 */
export function vykresliNohy(ctx, hrac, telo, naZemi, bezi, krok, barva = BARVY.hrac, chodidlo = vykresliChodidlo) {
  // strana -1 = zadní noha, 1 = přední noha
  for (const strana of [-1, 1]) {
    const kycelX = strana * 6.5;
    let x = strana * 8 - 2; // kde je kotník
    let y = -4;
    let natoceni = 0;
    let koleno = 2;         // o kolik je koleno vysunuté dopředu
    if (hrac.skrceny) {
      x = strana * 12 - 2;
      koleno = strana * 6;
    } else if (bezi) {
      // Nohy se střídají: jedna jde vpřed, druhá je o půl kroku jinde.
      const faze = krok + (strana === 1 ? 0 : Math.PI);
      x = Math.sin(faze) * 18 - 2;
      const zdvih = Math.max(Math.cos(faze), 0); // noha jdoucí vpřed je nad zemí
      y = -4 - zdvih * 10;
      natoceni = zdvih * 0.5;
      koleno = 3 + zdvih * 6;
    } else if (!naZemi) {
      // Nahoru: nohy pokrčené pod tělem. Dolů: natažené k zemi.
      x = hrac.vy < 0 ? strana * 9 - 6 : strana * 10 - 2;
      y = hrac.vy < 0 ? -11 - strana * 3 : -4;
      natoceni = hrac.vy < 0 ? 0.35 : 0.15;
      koleno = hrac.vy < 0 ? 8 : 3;
    }
    const kolenoX = (kycelX + x) / 2 + koleno;
    const kolenoY = (telo.spodek + y) / 2;
    koncetina(ctx, [kycelX, telo.spodek, 2.6], [kolenoX, kolenoY, 2.2], [x, y, 1.5], barva);
    chodidlo(ctx, x, y, natoceni);
  }
}

/** Velké bosé chodidlo s prsty; 0,0 je kotník. */
function vykresliChodidlo(ctx, x, y, natoceni) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(natoceni);
  ctx.lineWidth = 1.8;
  ctx.fillStyle = BARVY.hrac;
  ctx.beginPath();
  ctx.moveTo(-4, 3.5);
  ctx.quadraticCurveTo(-5, -1, -1.8, -2.5);
  ctx.lineTo(1.8, -2.5);
  ctx.quadraticCurveTo(5, -0.5, 11, 0);
  ctx.lineTo(11, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Čtyři kulaté prsty od nejmenšího po palec.
  ctx.lineWidth = 1.2;
  for (const [prstX, r] of [[5, 1.3], [7.3, 1.5], [9.8, 1.7], [12.8, 2.3]]) {
    elipsa(ctx, prstX, 4 - r, r, r);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Přední ruka bez pálky: v klidu visí až pod špalek, při běhu se kývá. */
function vykresliVolnouRuku(ctx, hrac, telo, naZemi, bezi, krok) {
  const rameno = [telo.sirka / 2 - 2, telo.spodek - telo.vyska * 0.38];
  let x = rameno[0] + 5;
  let y = rameno[1] + 25;
  let loketX = rameno[0] + 6;
  let natoceni = 0.1; // kam míří prsty (0 = dolů, záporné = dopředu)
  if (hrac.skrceny) {
    y = rameno[1] + 12;
  } else if (bezi) {
    // Pokrčený loket, ruka se kývá dopředu a dozadu.
    x += 5 + Math.sin(krok) * 7;
    y = rameno[1] + 13 - Math.sin(krok) * 5;
    loketX = rameno[0] + 1 + Math.sin(krok) * 4;
    natoceni = -1.6;
  } else if (!naZemi) {
    x += 7;
    y = rameno[1] + (hrac.vy < 0 ? 12 : -8); // při pádu ruka vyletí nahoru
    natoceni = hrac.vy < 0 ? -0.9 : -2.6;
  }
  const loketY = Math.max((rameno[1] + y) / 2, rameno[1] + 8);
  koncetina(ctx, [...rameno, 2.6], [loketX, loketY, 2], [x, y, 1.6]);
  vykresliDlan(ctx, x, y, natoceni);
}

/** Otevřená lidská dlaň s palcem a čtyřmi prsty; 0,0 je zápěstí. */
function vykresliDlan(ctx, x, y, natoceni) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(natoceni);
  // Nejdřív všechno tmavě a silněji (obrys), pak dřevem a tenčeji.
  for (const [barva, okraj] of [[BARVY.hracObrys, 1.4], [BARVY.hrac, 0]]) {
    ctx.fillStyle = ctx.strokeStyle = barva;
    elipsa(ctx, 0, 3, 3 + okraj, 3.2 + okraj);
    ctx.fill();
    ctx.lineWidth = 1.5 + okraj * 2;
    usecka(ctx, 2.2, 2.5, 4.8, 5.5); // palec
    for (const [odX, doX, doY] of [[-2.3, -3.8, 8.5], [-0.8, -1.4, 10], [0.8, 0.9, 10], [2, 3, 8.8]]) {
      usecka(ctx, odX, 4.5, doX, doY);
    }
  }
  ctx.restore();
}

/**
 * Ruka s pálkou. Před soubojem ji má opřenou o zem. V souboji ji drží
 * za zády a při úderu (a ťuknutí o zem) ji přetáhne dopředu. Úhel pálky
 * počítá hrac.uhelPalky.
 * @param {number} vpredu – 0 = ruka vzadu, 1 = ruka vpředu
 */
function vykresliPalku(ctx, hrac, telo, vpredu) {
  const rameno = [-telo.sirka / 2 + 2, telo.spodek - telo.vyska * 0.38];
  let x = -telo.sirka / 2 - 7 + vpredu * (telo.sirka + 8);
  // Při ťuknutí jde ruka níž, aby konec pálky došel až na zem.
  let y = rameno[1] + (hrac.skrceny ? 5 : 12) + hrac.tuknuti * 16;
  let uhel = hrac.uhelPalky;
  if (hrac.odpociva) {
    x = -telo.sirka / 2 - 4;
    y = -33;
    uhel = -2.2; // šikmo dolů za sebe
  }
  const loket = hrac.odpociva
    ? [x - 2, (rameno[1] + y) / 2]
    : [(rameno[0] + x) / 2 - 3, Math.max(y + 2, rameno[1] + 9)];
  koncetina(ctx, [...rameno, 2.6], [...loket, 2], [x, y, 1.6]);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(uhel);
  ctx.fillStyle = BARVY.palka;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  // Pálka míří nahoru: tenká rukojeť, široký zakulacený konec.
  ctx.moveTo(-2, 7);
  ctx.lineTo(-2, -10);
  ctx.quadraticCurveTo(-6, -26, -6, -42);
  ctx.quadraticCurveTo(-5.5, -49, 0, -49);
  ctx.quadraticCurveTo(5.5, -49, 6, -42);
  ctx.quadraticCurveTo(6, -26, 2, -10);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 3.5; // knoflík na konci rukojeti
  usecka(ctx, -2.2, 8, 2.2, 8);
  ctx.strokeStyle = BARVY.hracStin; // léta dřeva
  ctx.lineWidth = 1.1;
  usecka(ctx, -1.5, -20, -2.5, -38);
  usecka(ctx, 2, -28, 2.5, -42);

  // Pěst kolem rukojeti: čtyři sevřené prsty nad sebou.
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.fillStyle = BARVY.hrac;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-4.2, -4.8, 8.4, 9.6, 3);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1;
  for (const prst of [-2.4, 0, 2.4]) {
    usecka(ctx, -0.5, prst, 4, prst);
  }
  ctx.restore();
}

/**
 * Lidská ruka nebo noha ze dvou článků (rameno–loket–zápěstí).
 * Každý bod je [x, y, poloměr] – článek se tak může zužovat.
 */
export function koncetina(ctx, zacatek, kloub, konec, barvaKuze = BARVY.hrac) {
  // Nejdřív celá tmavá a o kousek silnější (obrys), pak barvou přes ni.
  for (const [barva, okraj] of [[BARVY.hracObrys, 1.8], [barvaKuze, 0]]) {
    ctx.fillStyle = barva;
    clanek(ctx, zacatek, kloub, okraj);
    clanek(ctx, kloub, konec, okraj);
  }
}

/** Jeden zužující se článek: dva kruhy a mezi nimi výplň. */
function clanek(ctx, [x1, y1, r1], [x2, y2, r2], okraj) {
  const a = r1 + okraj;
  const b = r2 + okraj;
  // Kolmý směr k článku (jednotkový vektor otočený o 90°).
  const delka = Math.hypot(x2 - x1, y2 - y1) || 1;
  const kx = -(y2 - y1) / delka;
  const ky = (x2 - x1) / delka;
  ctx.beginPath();
  ctx.moveTo(x1 + kx * a, y1 + ky * a);
  ctx.lineTo(x2 + kx * b, y2 + ky * b);
  ctx.lineTo(x2 - kx * b, y2 - ky * b);
  ctx.lineTo(x1 - kx * a, y1 - ky * a);
  ctx.closePath();
  ctx.fill();
  elipsa(ctx, x1, y1, a, a);
  ctx.fill();
  elipsa(ctx, x2, y2, b, b);
  ctx.fill();
}

// ------------------------------------------------------------
// Malé pomůcky pro kreslení
// ------------------------------------------------------------

export function elipsa(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function usecka(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function oblouk(ctx, x1, y1, ohybX, ohybY, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(ohybX, ohybY, x2, y2);
  ctx.stroke();
}
