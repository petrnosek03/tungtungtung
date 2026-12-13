// =============================================================
// coop/cappuccino.js – Cappuccino Assassino, druhý hráč v coopu
// =============================================================
// Kelímek kávy převlečený za nindžu: černé víčko, čelenka s kávovým
// zrnem, rukáv kelímku místo roušky a dvě katany.
//
// Hraje se za něj ÚPLNĚ stejně jako za Sahura: třída níž dědí z Hrac
// všechna pravidla (rychlost, hitbox, střelbu, životy) a mění jen
// kresbu. I střela je Sahurův míček, který jen jinak vypadá.
//
// Souřadnice jsou stejné jako v sahur.js: 0,0 je na zemi mezi
// chodidly, x míří dopředu a záporné y nahoru.
// =============================================================

import { BARVY, HRAC, KOTOUL, UROVEN_PODLAHY } from '../config.js';
import { Hrac } from '../hrac.js';
import { Mic } from '../mic.js';
import { vykresliNohy, koncetina, vyrazSahura, elipsa, usecka, oblouk, ZLE_OKO } from '../sahur.js';

const OBRYS = 2.5; // tloušťka obrysu, stejná jako u Sahura

const KELIMEK = {
  papir: '#f8f1e2',
  papirStin: '#c9b99d',
  cerna: '#4b403c',       // víčko, čelenka, rouška, ruce
  cernaSvetla: '#75665f', // odlesky na černé
  bota: '#8a5638',
  podrazka: '#5a3424',
  plech: '#b9c2c6',
  plechSvetly: '#e9eef0',
  duhovka: '#8b9499',
  cepel: '#dfe6e9',
  cepelStin: '#9aa6ad',
  jilec: '#5b3140',
  zlato: '#dba63f',
  para: '#ffffff',
};
// Při kotoulu je světlý jako Sahur – hráč tak vidí, že je nezranitelný.
const KELIMEK_KOTOUL = { ...KELIMEK, papir: '#fff4d6', cerna: '#a58a78', cernaSvetla: '#c9b2a0', plech: '#e3e6e2' };

export class Cappuccino extends Hrac {
  zvukOslavy = 'cink';
  napisOslavy = false;

  vykresliPostavu(ctx) {
    vykresliCappuccina(ctx, this);
  }

  /** Stejná střela jako Sahurův míček, jen nakreslená jako kunai. */
  vystrel() {
    const { x, y } = super.vystrel();
    return new Kunai(x, y, this.smer);
  }
}

export class Kunai extends Mic {
  vykresli(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(Math.sign(this.vx) * 1.25, 1.25); // jen kresba, hitbox má míčku
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = BARVY.hracObrys;
    // Čárky rychlosti.
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = KELIMEK.plechSvetly;
    ctx.lineWidth = 2;
    usecka(ctx, -27, -4, -42, -4);
    usecka(ctx, -27, 4, -38, 4);
    ctx.restore();
    // Kroužek a omotaná rukojeť.
    ctx.lineWidth = 5;
    elipsa(ctx, -19, 0, 3.6, 3.6);
    ctx.stroke();
    ctx.strokeStyle = KELIMEK.plech;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = KELIMEK.papir;
    ctx.beginPath();
    ctx.rect(-15, -2.4, 12, 4.8);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.1;
    for (const x of [-12.5, -9.5, -6.5]) usecka(ctx, x, -2.4, x + 1.8, 2.4);
    // Čepel ve tvaru listu, spodní půlka ve stínu.
    const cepel = (dolu) => {
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(2, -7.5);
      ctx.lineTo(22, 0);
      if (dolu) ctx.lineTo(2, 7.5);
      ctx.closePath();
    };
    cepel(true);
    ctx.fillStyle = KELIMEK.cepelStin;
    ctx.fill();
    cepel(false);
    ctx.fillStyle = KELIMEK.cepel;
    ctx.fill();
    cepel(true);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
    usecka(ctx, 0, 0, 18, 0);
    ctx.restore();
  }
}

/**
 * Nakreslí celého Cappuccina v póze podle toho, co právě dělá.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Hrac} hrac
 */
export function vykresliCappuccina(ctx, hrac) {
  ctx.save();
  ctx.translate(hrac.x + hrac.sirka / 2, hrac.y + hrac.vyska);
  ctx.scale(hrac.smer, 1);
  ctx.lineWidth = OBRYS;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = BARVY.hracObrys;
  if (hrac.casKotoulu > 0) vykresliKotoul(ctx, hrac);
  else vykresliStojiciho(ctx, hrac);
  ctx.restore();
}

/** Stojící, běžící, skákající nebo skrčený (pohyby jako Sahur). */
function vykresliStojiciho(ctx, hrac) {
  const naZemi = hrac.naZemi || hrac.y + hrac.vyska >= UROVEN_PODLAHY;
  const bezi = naZemi && hrac.vx !== 0;
  const krok = hrac.x * 0.042 * hrac.smer;

  // Kelímek: spodní hrana, výška i s víčkem, poloměr nahoře a dole.
  const telo = hrac.skrceny
    ? { spodek: -9, vyska: 40, nahore: 21, dole: 16 }
    : { spodek: -22, vyska: 66, nahore: 19, dole: 13 };
  if (bezi) telo.spodek -= Math.abs(Math.sin(krok)) * 3;
  else if (naZemi) telo.vyska += Math.sin(hrac.cas * 3) * 0.8;

  let naklon = 0;
  if (bezi) naklon = 0.14;
  else if (!naZemi) naklon = hrac.vy < 0 ? -0.06 : 0.06;

  if (naZemi && !bezi && !hrac.mrtvy) vykresliParu(ctx, hrac, telo);
  vykresliNohy(ctx, hrac, telo, naZemi, bezi, krok, KELIMEK.cerna, vykresliBotu);

  ctx.save();
  ctx.rotate(naklon);
  vykresliStuhy(ctx, hrac, telo, naZemi, bezi);
  // Zadní katana je v klidu za tělem, při seku před ním (jako pálka).
  const vpredu = Math.min(Math.max((hrac.uhelPalky + 0.5) / 2.1, 0), 1);
  if (vpredu < 0.2) vykresliZadniRuku(ctx, hrac, telo, vpredu);
  vykresliKelimek(ctx, telo, KELIMEK);
  vykresliOblicej(ctx, telo, vyrazSahura(hrac), hrac);
  vykresliPredniRuku(ctx, hrac, telo, naZemi, bezi, krok);
  if (vpredu >= 0.2) vykresliZadniRuku(ctx, hrac, telo, vpredu);
  ctx.restore();
}

/** Kotoul: schoulený světlý kelímek se jednou otočí dokola. */
function vykresliKotoul(ctx, hrac) {
  const postup = 1 - hrac.casKotoulu / KOTOUL.trvani;
  const stred = -HRAC.vyskaSkrcena / 2;
  ctx.save();
  ctx.strokeStyle = KELIMEK_KOTOUL.papir;
  ctx.globalAlpha = 0.7;
  for (const [y, delka] of [[-12, 16], [0, 26], [12, 16]]) {
    usecka(ctx, -28, stred + y, -28 - delka, stred + y);
  }
  ctx.restore();
  ctx.translate(0, stred);
  ctx.rotate(postup * Math.PI * 2);
  const telo = { spodek: 21, vyska: 42, nahore: 20, dole: 15 };
  vykresliKelimek(ctx, telo, KELIMEK_KOTOUL);
  vykresliOblicej(ctx, telo, 'usmev', hrac);
}

// ------------------------------------------------------------
// Tělo
// ------------------------------------------------------------

/**
 * Kelímek odshora: víčko, čelenka, papír s očima, rouška, papírové dno.
 * Výšky jsou díly celé výšky (0 = vršek víčka, 1 = dno).
 */
function vykresliKelimek(ctx, telo, barvy) {
  const { spodek, vyska, nahore, dole } = telo;
  const vrch = spodek - vyska;
  const y = (dil) => vrch + vyska * dil;
  // Poloměr kelímku v dané výšce – směrem dolů se zužuje.
  const r = (dil) => nahore + (dole - nahore) * dil;
  const pas = (od, po) => {
    ctx.beginPath();
    ctx.moveTo(-r(od), y(od));
    ctx.quadraticCurveTo(0, y(od) + 4, r(od), y(od));
    ctx.lineTo(r(po), y(po));
    ctx.quadraticCurveTo(0, y(po) + 4, -r(po), y(po));
    ctx.closePath();
  };

  pas(0.05, 1);
  ctx.fillStyle = barvy.papir;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = barvy.cerna;
  ctx.lineWidth = 1.8;
  pas(0.67, 0.86); // rouška = rukáv kelímku
  ctx.fill();
  ctx.stroke();
  pas(0.05, 0.3); // čelenka
  ctx.fill();
  ctx.stroke();
  // Prošití roušky.
  ctx.strokeStyle = barvy.cernaSvetla;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([2.5, 2.5]);
  oblouk(ctx, -r(0.71), y(0.71), 0, y(0.71) + 4, r(0.71), y(0.71));
  oblouk(ctx, -r(0.82), y(0.82), 0, y(0.82) + 4, r(0.82), y(0.82));
  ctx.setLineDash([]);
  // Stín na zadní straně a lesk vpředu.
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = barvy.papirStin;
  ctx.globalCompositeOperation = 'multiply';
  ctx.beginPath();
  ctx.moveTo(-r(0) - 2, y(0));
  ctx.lineTo(-r(0) + 8, y(0));
  ctx.lineTo(-r(1) + 6, y(1) + 5);
  ctx.lineTo(-r(1) - 6, y(1) + 5);
  ctx.fill();
  ctx.restore();
  pas(0.05, 1);
  ctx.stroke();

  vykresliPlech(ctx, y(0.21) + 2, vyska < 50 ? 0.8 : 1, barvy);
  vykresliVicko(ctx, vrch, nahore, vyska * 0.14, barvy);
}

/** Plastové víčko: lem, nižší vršek a pítko vpředu. */
function vykresliVicko(ctx, vrch, r, vyska, barvy) {
  ctx.fillStyle = barvy.cerna;
  ctx.beginPath(); // vršek
  ctx.moveTo(-r + 2, vrch + vyska * 0.5);
  ctx.lineTo(-r + 4, vrch - 5);
  ctx.quadraticCurveTo(0, vrch - 9, r - 4, vrch - 5);
  ctx.lineTo(r - 2, vrch + vyska * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath(); // pítko
  ctx.roundRect(r - 14, vrch - 10, 8, 5, 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.lineWidth = OBRYS;
  ctx.beginPath(); // lem, o kousek širší než kelímek
  ctx.roundRect(-r - 2.5, vrch, r * 2 + 5, vyska * 0.85, 3.5);
  ctx.fill();
  ctx.stroke();
  ctx.save(); // odlesky
  ctx.strokeStyle = barvy.cernaSvetla;
  ctx.lineWidth = 1.8;
  usecka(ctx, -r + 3, vrch + 3, r - 4, vrch + 3);
  usecka(ctx, -r + 8, vrch - 4, -2, vrch - 5.5);
  ctx.restore();
}

/** Plíšek čelenky. Místo znaku vesnice má kávové zrno. */
function vykresliPlech(ctx, y, meritko, barvy) {
  ctx.save();
  ctx.translate(2, y);
  ctx.scale(1, meritko);
  ctx.lineWidth = 1.6;
  ctx.fillStyle = barvy.plech;
  ctx.beginPath();
  ctx.roundRect(-12, -5.2, 24, 10.4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = barvy.plechSvetly;
  ctx.lineWidth = 1.3;
  usecka(ctx, -10, -3.3, 8, -3.3);
  ctx.fillStyle = ctx.strokeStyle = BARVY.hracObrys;
  for (const x of [-9.6, 9.6]) {
    elipsa(ctx, x, 0.5, 0.9, 0.9);
    ctx.fill();
  }
  ctx.rotate(-0.5);
  elipsa(ctx, 0, 0, 4.4, 3); // zrno a jeho rýha
  ctx.fill();
  ctx.strokeStyle = barvy.plech;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.bezierCurveTo(-1.5, -2, 1.5, 2, 4, 0);
  ctx.stroke();
  ctx.restore();
}

/** Dva cípy čelenky za hlavou. Vlají podle rychlosti. */
function vykresliStuhy(ctx, hrac, telo, naZemi, bezi) {
  const x = -telo.nahore + 1;
  const y = telo.spodek - telo.vyska * 0.77;
  const vitr = bezi ? 1 : 0.35;
  const svisle = naZemi ? 0 : -hrac.vy * 0.012; // při skoku visí, při pádu letí nahoru
  for (const [posun, delka] of [[0, 25], [2.2, 19]]) {
    const vlna = Math.sin(hrac.cas * (bezi ? 16 : 3.5) + posun) * (bezi ? 3 : 1.8);
    const konecX = x - delka * (0.55 + vitr * 0.45);
    const konecY = y + 5 + (1 - vitr) * 17 + posun * 2.5 + svisle + vlna;
    ctx.fillStyle = KELIMEK.cerna;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.quadraticCurveTo(x - delka * 0.5, y - 4 - vlna, konecX, konecY - 3);
    ctx.lineTo(konecX - 2, konecY + 4);
    ctx.quadraticCurveTo(x - delka * 0.4, y + 5 - vlna, x, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.lineWidth = OBRYS;
}

/** Dva tenké proužky páry nad pítkem. */
function vykresliParu(ctx, hrac, telo) {
  const x0 = telo.nahore - 10;
  const y0 = telo.spodek - telo.vyska - 9;
  ctx.save();
  ctx.strokeStyle = KELIMEK.para;
  ctx.lineWidth = 2.2;
  for (const posun of [0, 0.5]) {
    const t = (hrac.cas * 0.5 + posun) % 1; // 0 = vznikla, 1 = rozplynula se
    const y = y0 - t * 12;
    const vlna = Math.sin(hrac.cas * 2.5 + posun * 9) * 2;
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.bezierCurveTo(x0 + 4 + vlna, y - 3, x0 - 4 + vlna, y - 6, x0 + vlna, y - 10);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------
// Obličej – jen oči a obočí, pusu má pod rouškou
// ------------------------------------------------------------

function vykresliOblicej(ctx, telo, vyraz, hrac) {
  const nizky = telo.vyska < 50;
  ctx.save();
  ctx.translate(2, telo.spodek - telo.vyska * 0.5 + 1.5);
  ctx.scale(nizky ? 1.05 : 1, nizky ? 0.8 : 1);
  const zavrene = hrac.cas % 6 < 0.1;
  for (const strana of [-1, 1]) {
    const x = strana * 8;
    if (vyraz === 'mrtvy') {
      ctx.lineWidth = 2.6;
      usecka(ctx, x - 4, -4, x + 4, 4);
      usecka(ctx, x + 4, -4, x - 4, 4);
      continue;
    }
    if (hrac.nalada === 'vesely') {
      // Veselý (menu Lehké): oči přimhouřené úsměvem jako "^ ^"
      // a obočí rovně nahoře.
      ctx.lineWidth = 2.6;
      oblouk(ctx, x - 6, 2, x, -5, x + 6, 2);
      usecka(ctx, strana * 13.5, -11, strana * 3.5, -11.5);
      continue;
    }
    if (zavrene && vyraz !== 'zasah') {
      ctx.lineWidth = 2.2;
      oblouk(ctx, x - 6, 0, x, 4, x + 6, 0);
    } else {
      vykresliOko(ctx, x, vyraz, hrac.nalada === 'zly');
    }
    // Zamračené obočí: u nosu níž. Leknutému vyletí nahoru.
    const lek = vyraz === 'zasah';
    ctx.lineWidth = 3.4;
    usecka(ctx, strana * 14.5, lek ? -9 : -9.5, strana * 2.8, lek ? -11.5 : -4.2);
  }
  ctx.restore();
}

function vykresliOko(ctx, x, vyraz, zly = false) {
  const lek = vyraz === 'zasah';
  ctx.save();
  elipsa(ctx, x, 0, 7, 7.2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const zx = x + (lek ? 0 : 1);
  if (!lek) {
    elipsa(ctx, zx, 0.5, 4.8, 4.8);
    ctx.fillStyle = zly ? ZLE_OKO : KELIMEK.duhovka; // zlý = menu Krvavého měsíce
    ctx.fill();
  }
  elipsa(ctx, zx, 0.5, lek ? 1.8 : 3.2, lek ? 1.8 : 3.2);
  ctx.fillStyle = BARVY.hracObrys;
  ctx.fill();
  elipsa(ctx, zx + 1.6, -1.4, 1.3, 1.3);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  elipsa(ctx, x, 0, 7, 7.2);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------
// Boty, ruce a katany
// ------------------------------------------------------------

/** Bota; 0,0 je kotník. */
function vykresliBotu(ctx, x, y, natoceni) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(natoceni);
  ctx.lineWidth = 1.8;
  ctx.fillStyle = KELIMEK.bota;
  ctx.beginPath();
  ctx.moveTo(-5, 3.6);
  ctx.lineTo(-4.2, -4);
  ctx.lineTo(3.2, -4);
  ctx.quadraticCurveTo(4, -1.6, 8, -1.4);
  ctx.quadraticCurveTo(13, -0.8, 13, 3.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = KELIMEK.podrazka;
  ctx.lineWidth = 1.3;
  usecka(ctx, -4, 1.6, 12, 1.6);
  ctx.restore();
}

/** Zadní ruka: seká stejně, jako Sahur odpaluje (hrac.uhelPalky). */
function vykresliZadniRuku(ctx, hrac, telo, vpredu) {
  const sirka = telo.nahore + telo.dole;
  const rameno = [-sirka / 2 + 1.5, telo.spodek - telo.vyska * 0.31];
  if (hrac.casOslavy !== null) {
    const { zadni } = zonglovani(hrac.casOslavy, sirka, rameno[1]);
    vykresliRukuOslavy(ctx, rameno, zadni, -1);
    return;
  }
  let x = -sirka / 2 - 8 + vpredu * (sirka + 10);
  let y = rameno[1] + (hrac.skrceny ? 3 : 8) + hrac.tuknuti * 14;
  let uhel = hrac.uhelPalky - 0.25;
  if (hrac.odpociva) {
    x = -sirka / 2 - 8;
    y = rameno[1] + (hrac.skrceny ? 4 : 10);
    uhel = -0.95;
  }
  koncetina(ctx, [...rameno, 2.4], [(rameno[0] + x) / 2 - 3, Math.max(y + 2, rameno[1] + 8), 2], [x, y, 1.6], KELIMEK.cerna);
  vykresliKatanu(ctx, x, y, uhel, -1);
}

/** Přední ruka s druhou katanou. */
function vykresliPredniRuku(ctx, hrac, telo, naZemi, bezi, krok) {
  const sirka = telo.nahore + telo.dole;
  const rameno = [sirka / 2 - 0.5, telo.spodek - telo.vyska * 0.31];
  if (hrac.casOslavy !== null) {
    const { predni, letici } = zonglovani(hrac.casOslavy, sirka, rameno[1]);
    vykresliRukuOslavy(ctx, rameno, predni, 1);
    // Katany ve vzduchu až nakonec – letí před postavou.
    for (const k of letici) vykresliKatanu(ctx, k.x, k.y, k.uhel, k.ohyb);
    return;
  }
  let x = sirka / 2 + 8;
  let y = rameno[1] + (hrac.skrceny ? 4 : 10);
  let uhel = 0.95;
  if (bezi) {
    x += Math.sin(krok) * 4;
    y += -2 - Math.sin(krok) * 3;
    uhel = 1.25 - Math.sin(krok) * 0.15;
  } else if (!naZemi) {
    y = rameno[1] + (hrac.vy < 0 ? 10 : -4);
    uhel = hrac.vy < 0 ? 1.5 : 0.6;
  }
  koncetina(ctx, [...rameno, 2.4], [(rameno[0] + x) / 2 + 2, Math.max((rameno[1] + y) / 2 + 3, rameno[1] + 6), 2], [x, y, 1.6], KELIMEK.cerna);
  vykresliKatanu(ctx, x, y, uhel, 1);
}

// ------------------------------------------------------------
// Oslava po porážce bosse: žonglování katanami
// ------------------------------------------------------------
// Místo Sahurových tří ťuknutí pálkou třikrát chytí katanu – vždy
// přesně v okamžiku, kdy by Sahur ťukl (zazní "cink"):
//   1) katana A letí ze zadní ruky do přední (0 → 0,4 s),
//   2) katana B letí z přední do zadní (0,15 → 0,65 s),
//   3) obě vyletí nahoru a chytí je zvednutýma rukama tak, že se
//      čepele zkříží nad hlavou (0,68 → 0,9 s).
// Pak tak drží katany až do konce scénky.

const ZONGL = {
  a: [0, 0.4],          // s – let katany A (zadní → přední ruka)
  b: [0.15, 0.65],      // s – let katany B (přední → zadní ruka)
  krizem: [0.68, 0.9],  // s – obě nahoru a chytit zkřížené
  vyska: 78,            // px – jak vysoko letí přes hlavu
  vyskaKrizem: 46,
};

/** 0 → 1 mezi časy od a do (předtím 0, potom 1). */
function prubeh(cas, [od, ddo]) {
  return Math.min(Math.max((cas - od) / (ddo - od), 0), 1);
}

/** Bod na oblouku z jedné ruky do druhé (p = 0 → 1). */
function oblouk2(z, kam, p, vyska) {
  return [z[0] + (kam[0] - z[0]) * p, z[1] + (kam[1] - z[1]) * p - 4 * vyska * p * (1 - p)];
}

/**
 * Kde jsou ruce a katany v čase oslavy. Ruka je {x, y, katana} –
 * katana je {uhel, ohyb} nebo null (prázdná ruka); letici = katany
 * ve vzduchu {x, y, uhel, ohyb}.
 */
function zonglovani(cas, sirka, ramenoY) {
  const vysoko = ramenoY - 2; // ruce zvednuté před tělem
  const Z = [-sirka / 2 - 4, vysoko];
  const P = [sirka / 2 + 6, vysoko];
  // Na konci ruce zvednuté po stranách, čepele zkřížené nad hlavou (X).
  const krizem = prubeh(cas, ZONGL.krizem);
  const Zk = [Z[0] - 3 * krizem, vysoko - 32 * krizem];
  const Pk = [P[0] + 3 * krizem, vysoko - 32 * krizem];
  const otacka = Math.PI * 2;
  const letici = [];
  let zadni = { x: Zk[0], y: Zk[1], katana: null };
  let predni = { x: Pk[0], y: Pk[1], katana: null };

  // Katana A (patří k zadní ruce, ohyb -1)
  const pa = prubeh(cas, ZONGL.a);
  if (pa === 0) zadni.katana = { uhel: -0.3, ohyb: -1 };
  else if (pa < 1) {
    const [x, y] = oblouk2(Z, P, pa, ZONGL.vyska);
    letici.push({ x, y, uhel: -0.3 + (0.6 + otacka) * pa, ohyb: -1 });
  } else if (krizem === 0) predni.katana = { uhel: 0.3, ohyb: -1 };
  else if (krizem < 1) {
    const [x, y] = oblouk2(P, Pk, krizem, ZONGL.vyskaKrizem);
    letici.push({ x, y, uhel: 0.3 + (otacka - 1.05) * krizem, ohyb: -1 });
  } else predni.katana = { uhel: -0.75, ohyb: -1 };

  // Katana B (patří k přední ruce, ohyb 1)
  const pb = prubeh(cas, ZONGL.b);
  if (pb === 0) predni.katana = { uhel: 0.3, ohyb: 1 };
  else if (pb < 1) {
    const [x, y] = oblouk2(P, Z, pb, ZONGL.vyska + 14);
    letici.push({ x, y, uhel: 0.3 - (0.6 + otacka) * pb, ohyb: 1 });
  } else if (krizem === 0) zadni.katana = { uhel: -0.3, ohyb: 1 };
  else if (krizem < 1) {
    const [x, y] = oblouk2(Z, Zk, krizem, ZONGL.vyskaKrizem);
    letici.push({ x, y, uhel: -0.3 - (otacka - 1.05) * krizem, ohyb: 1 });
  } else zadni.katana = { uhel: 0.75, ohyb: 1 };

  return { zadni, predni, letici };
}

/** Ruka při oslavě: zvednutá pěst, případně s katanou. */
function vykresliRukuOslavy(ctx, rameno, ruka, strana) {
  // Loket vždy kus do strany a níž než pěst – i u ruky zvednuté nad hlavu.
  const loket = [(rameno[0] + ruka.x) / 2 + strana * 6, Math.max((rameno[1] + ruka.y) / 2 + 4, ruka.y + 8)];
  koncetina(ctx, [...rameno, 2.4], [...loket, 2], [ruka.x, ruka.y, 1.6], KELIMEK.cerna);
  if (ruka.katana !== null) vykresliKatanu(ctx, ruka.x, ruka.y, ruka.katana.uhel, ruka.katana.ohyb);
  else {
    // Prázdná ruka: jen pěst (stejná jako na jílci).
    ctx.save();
    ctx.fillStyle = KELIMEK.cerna;
    ctx.beginPath();
    ctx.roundRect(ruka.x - 4.2, ruka.y - 4.4, 8.4, 9.2, 3);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Katana v ruce; 0,0 je pěst, čepel míří nahoru.
 * @param {number} ohyb – na kterou stranu se čepel prohýbá (1 / -1)
 */
function vykresliKatanu(ctx, x, y, uhel, ohyb) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(uhel);
  ctx.scale(ohyb, 1);
  // Čepel: hřbet a ostří se sbíhají do špičky.
  ctx.beginPath();
  ctx.moveTo(-2.2, -7);
  ctx.quadraticCurveTo(-1.5, -26, -7, -43);
  ctx.quadraticCurveTo(3.2, -28, 2.6, -7);
  ctx.closePath();
  ctx.fillStyle = KELIMEK.cepel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = KELIMEK.cepelStin;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0.6, -9);
  ctx.quadraticCurveTo(0.9, -25, -4.2, -37);
  ctx.stroke();
  // Jílec, záštita a pěst.
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = KELIMEK.jilec;
  ctx.beginPath();
  ctx.roundRect(-2.3, -6, 4.6, 17, 1.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = KELIMEK.zlato;
  ctx.beginPath();
  ctx.roundRect(-5.2, -8, 10.4, 3.2, 1.4);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = KELIMEK.cerna;
  ctx.beginPath();
  ctx.roundRect(-4.2, -4.4, 8.4, 9.2, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = KELIMEK.cernaSvetla;
  ctx.lineWidth = 1;
  for (const prst of [-1.8, 0.6, 3]) usecka(ctx, -1, prst, 3, prst);
  ctx.restore();
}

/**
 * Život Cappuccina v rohu obrazovky: kávové zrno místo Sahurova míčku.
 * Stejná velikost i průhlednost ztraceného života jako u míčku.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x – střed
 * @param {number} y – střed
 * @param {number} r – poloměr (jako u míčku)
 * @param {boolean} plny – false = ztracený život
 */
export function vykresliZrnkoZivota(ctx, x, y, r, plny) {
  ctx.save();
  ctx.globalAlpha = plny ? 1 : 0.25;
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = BARVY.kava;
  ctx.strokeStyle = BARVY.hracObrys;
  ctx.lineWidth = 3;
  elipsa(ctx, 0, 0, r * 0.8, r * 1.05);
  ctx.fill();
  ctx.stroke();
  // Odlesk na pražené slupce.
  ctx.fillStyle = BARVY.kavaSvetla;
  elipsa(ctx, -r * 0.38, -r * 0.45, r * 0.16, r * 0.3);
  ctx.fill();
  // Rýha uprostřed zrna – mírné „S“.
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.bezierCurveTo(-r * 0.45, -r * 0.3, r * 0.45, r * 0.3, 0, r * 0.85);
  ctx.stroke();
  ctx.restore();
}
