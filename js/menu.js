// =============================================================
// menu.js – obrázek v úvodním menu (postavy ve večerní krajině)
// =============================================================
// Kreslí se na plátno #menu-pozadi, které leží pod dřevěnými deskami
// (ty jsou HTML, viz index.html). Obrázek se nehýbe, překreslí se jen
// při změně (v menu pro dva přibude vpravo Cappuccino). Postavy kreslí
// stejný kód jako ve hře, jen jsou zvětšené.
// Každá obtížnost má svou denní dobu: Lehká den s duhou a veselé
// postavy, Normální západ slunce, Krvavý měsíc noc s rudým měsícem
// a postavy se mračí rudýma očima.
// =============================================================

import { kresliMesic } from './mesic.js';
import { kresliDuhu } from './duha.js';

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, HRAC, BARVY } from './config.js';
import { Hrac } from './hrac.js';
import { vykresliSahura } from './sahur.js';
import { vykresliCappuccina } from './coop/cappuccino.js';

const KRESBY = { sahur: vykresliSahura, cappuccino: vykresliCappuccina };

// Plátno má dvojnásobné rozlišení, ať je obrázek ostrý i na velkém monitoru.
const ROZLISENI = 2;
const ZEM = 640; // y, kde začíná tráva
const SAHUR = { x: 225, y: 688, zvetseni: 3.6 }; // kde stojí a kolikrát je větší než ve hře
const VPRAVO = 990; // x postavy naproti (v menu pro dva)

/**
 * Nakreslí celý obrázek menu.
 * @param {{vlevo?: [string, number], vpravo?: [string, number]}} [postavy] –
 *   kdo stojí vlevo a vpravo a jak moc je vidět: ['sahur', 1] = plný Sahur,
 *   ['cappuccino', 0.35] = poloprůhledný Cappuccino (ještě není ve hře).
 */
export function nakresliMenu({ vlevo = ['sahur', 1], vpravo = null, obtiznost = 'normalni' } = {}) {
  const barvy = KRAJINY[obtiznost] ?? VECER;
  const platno = document.getElementById('menu-pozadi');
  platno.width = SIRKA_PLATNA * ROZLISENI;
  platno.height = VYSKA_PLATNA * ROZLISENI;
  const ctx = platno.getContext('2d');
  ctx.scale(ROZLISENI, ROZLISENI); // kreslíme v souřadnicích 1280 × 720
  krajina(ctx, barvy);
  postava(ctx, SAHUR.x, 1, vlevo[1], KRESBY[vlevo[0]], barvy.nalada);
  if (vpravo !== null) postava(ctx, VPRAVO, -1, vpravo[1], KRESBY[vpravo[0]], barvy.nalada);
}

/** Zvětšená postava vedle desky, pod ní stín. smer -1 = kouká doleva. */
function postava(ctx, x, smer, pruhlednost, kresba, nalada) {
  if (pruhlednost <= 0) return;
  ctx.save();
  ctx.globalAlpha = pruhlednost;
  ctx.fillStyle = 'rgba(43, 26, 14, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, SAHUR.y, 105, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hráč stojí na podlaze hry; posuneme ho nohama na místo a zvětšíme.
  const hrac = new Hrac(0, UROVEN_PODLAHY - HRAC.vyska);
  hrac.cas = 1; // okamžik, kdy nemrká
  hrac.smer = smer;
  hrac.nalada = nalada; // 'vesely' / 'zly' / null (viz sahur.js)
  ctx.translate(x, SAHUR.y);
  ctx.scale(SAHUR.zvetseni, SAHUR.zvetseni);
  ctx.translate(-hrac.sirka / 2, -UROVEN_PODLAHY);
  kresba(ctx, hrac);
  ctx.restore();
}

// -------------------------------------------------------------
// Krajina: večerní obloha, slunce, mraky, kopce a tráva
// -------------------------------------------------------------

// Barvy krajiny: večer (normálně) a noc Krvavého měsíce.
const DEN = {
  obloha: ['#6fb3e6', '#a9d6f2', '#e3f3fb'],
  mrak: 'rgba(255, 255, 255, 0.92)',
  kopceVzadu: '#9cc28a',
  kopceVpredu: '#6fa35a',
  trava: '#5f9a3c',
  nalada: 'vesely',
};
const VECER = {
  nalada: null,
  obloha: ['#5b6f9a', '#d99a86', '#f8d79a'],
  mrak: 'rgba(255, 238, 214, 0.75)',
  kopceVzadu: '#a9808a',
  kopceVpredu: '#7d8a66',
  trava: '#5f8a3c',
};
const NOC = {
  nalada: 'zly',
  obloha: ['#12070b', '#4a0f16', '#8a1d1c'],
  mrak: 'rgba(120, 30, 34, 0.55)',
  kopceVzadu: '#3a1418',
  kopceVpredu: '#26120f',
  trava: '#2c3a1c',
};

const KRAJINY = { lehka: DEN, normalni: VECER, krvava: NOC };

function krajina(ctx, barvy) {
  const obloha = ctx.createLinearGradient(0, 0, 0, ZEM);
  obloha.addColorStop(0, barvy.obloha[0]);
  obloha.addColorStop(0.55, barvy.obloha[1]);
  obloha.addColorStop(1, barvy.obloha[2]);
  ctx.fillStyle = obloha;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  if (barvy === DEN) {
    // Slunce vysoko vpravo, pod ním duha vedle desky (konce za kopci).
    ctx.fillStyle = 'rgba(255, 244, 196, 0.45)';
    ctx.beginPath();
    ctx.arc(1170, 85, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0b0';
    ctx.beginPath();
    ctx.arc(1170, 85, 45, 0, Math.PI * 2);
    ctx.fill();
    kresliDuhu(ctx, 1045, 600, 230, 17);
  } else if (barvy === NOC) {
    hvezdy(ctx);
    kresliMesic(ctx, 1065, 335, 145); // vpravo vedle desky, ať je celý vidět
  } else {
    // Zapadající slunce za deskou, kolem něj dvě slabší záře.
    for (const [r, barva] of [[330, 'rgba(255, 236, 184, 0.18)'], [270, 'rgba(255, 236, 184, 0.28)'], [210, '#ffe6ab']]) {
      ctx.fillStyle = barva;
      ctx.beginPath();
      ctx.arc(SIRKA_PLATNA / 2, 500, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const [x, y, v] of [[95, 90, 1], [1190, 285, 0.9], [905, 250, 0.6]]) mrak(ctx, x, y, v, barvy.mrak);

  kopce(ctx, barvy.kopceVzadu, [[0, 500], [190, 410, 380, 500], [560, 570, 760, 500], [980, 400, 1280, 490]]);
  kopce(ctx, barvy.kopceVpredu, [[0, 570], [260, 500, 520, 590], [760, 640, 960, 570], [1120, 520, 1280, 560]]);

  // Tráva s tmavým obrysem jako podlahy arén.
  ctx.fillStyle = barvy.trava;
  ctx.fillRect(0, ZEM, SIRKA_PLATNA, VYSKA_PLATNA - ZEM);
  ctx.fillStyle = BARVY.hracObrys;
  ctx.fillRect(0, ZEM, SIRKA_PLATNA, 4);
}

/** Pás kopců: první bod, pak oblouky [ohybX, ohybY, x, y]. */
function kopce(ctx, barva, [zacatek, ...oblouky]) {
  ctx.beginPath();
  ctx.moveTo(...zacatek);
  for (const oblouk of oblouky) ctx.quadraticCurveTo(...oblouk);
  ctx.lineTo(SIRKA_PLATNA, ZEM);
  ctx.lineTo(0, ZEM);
  ctx.closePath();
  ctx.fillStyle = barva;
  ctx.fill();
}

/** Pár drobných hvězd na noční obloze (pevná místa, ať obrázek neskáče). */
function hvezdy(ctx) {
  ctx.fillStyle = 'rgba(255, 214, 200, 0.7)';
  for (const [x, y, r] of [[60, 40, 1.6], [180, 150, 1.2], [300, 60, 1.4], [420, 20, 1], [980, 40, 1.5],
    [1080, 130, 1.2], [1230, 60, 1.6], [1150, 200, 1], [40, 230, 1.1], [700, 25, 1.2], [560, 110, 1]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function mrak(ctx, x, y, velikost, barva) {
  ctx.fillStyle = barva;
  ctx.beginPath();
  for (const [dx, dy, r] of [[-62, 14, 20], [-32, 2, 32], [8, -8, 40], [46, 6, 28], [70, 16, 18]]) {
    ctx.moveTo(x + (dx + r) * velikost, y + dy * velikost);
    ctx.arc(x + dx * velikost, y + dy * velikost, r * velikost, 0, Math.PI * 2);
  }
  ctx.fill();
}
