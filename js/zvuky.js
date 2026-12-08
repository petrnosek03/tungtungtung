// =============================================================
// zvuky.js – přehrávání zvuků a hlasitost
// =============================================================
// Zvuky se nestahují: při startu je podle receptů vyrobí
// syntezator.js. Zbytek hry jen zavolá třeba  zahraj('vybuch', x).
//
// Přehrává je Web Audio (je přímo v prohlížeči). Zvuk projde řetězem:
//   zvuk → strana (vlevo/vpravo) → hlasitost → omezovač → reproduktor
// =============================================================

import { SIRKA_PLATNA } from './config.js';
import { vyrobZvuk, VZORKU_ZA_SEKUNDU } from './syntezator.js';
import { ZVUKY_SAHURA } from './zvuky-sahura.js';
import { ZVUKY_BOMBARDIRA } from './bombardiro/zvuky.js';
import { ZVUKY_PATAPIMA } from './patapim/zvuky.js';
import { ZVUKY_BALLERINY } from './ballerina/zvuky.js';

const RECEPTY = { ...ZVUKY_SAHURA, ...ZVUKY_BOMBARDIRA, ...ZVUKY_PATAPIMA, ...ZVUKY_BALLERINY };

const KLIC_HLASITOSTI = 'tungtung-hlasitost';
const VYCHOZI_HLASITOST = 70; // procent
const DO_STRANY = 0.6;        // jak moc jde zvuk do strany (1 = úplně)
const ROZPTYL = 0.04;         // o kolik se náhodně mění výška, ať opakování nenudí

const NAJEDNOU = 20;          // ms – stejný zvuk podruhé tak brzo nezazní

/** Hotové zvuky: název → AudioBuffer. */
export const zvuky = new Map();

const posuvnik = document.getElementById('posuvnik-hlasitosti');
let zarizeni = null;       // AudioContext – vznikne až po prvním kliknutí
let hlasitost = null;      // uzel, který zesiluje všechno
const hrajici = new Set(); // právě znějící zvuky
const naposledy = new Map(); // název → kdy zazněl naposled (ms)

/** Posuvník 0–100 → zesílení. Druhá mocnina, protože tak slyší ucho. */
function zesileni() {
  return (Number(posuvnik.value) / 100) ** 2;
}

/**
 * Zapne zvuk. Prohlížeč ho povolí až po kliknutí nebo klávese,
 * proto se volá při každé (podruhé už většinou nemá co dělat).
 */
function zapni() {
  if (zarizeni === null) {
    if (!window.AudioContext) return; // starý prohlížeč – hra bude potichu
    zarizeni = new AudioContext();
    hlasitost = zarizeni.createGain();
    hlasitost.gain.value = zesileni();
    // Omezovač: když zní moc zvuků najednou, ztiší je, ať to nechrčí.
    const omezovac = zarizeni.createDynamicsCompressor();
    omezovac.threshold.value = -8;
    omezovac.ratio.value = 12;
    omezovac.attack.value = 0.002;
    omezovac.release.value = 0.15;
    // Omezovač všechno trochu zesílí, tak to tady zase ubereme.
    const konec = zarizeni.createGain();
    konec.gain.value = 0.8;
    hlasitost.connect(omezovac).connect(konec).connect(zarizeni.destination);
  }
  if (zarizeni.state !== 'running') zarizeni.resume().catch(() => {});
}

/**
 * Zahraje zvuk.
 * @param {string} nazev – název receptu
 * @param {number} [x] – kde v aréně zní (px); podle toho jde víc zleva,
 *   nebo zprava
 */
export function zahraj(nazev, x = SIRKA_PLATNA / 2) {
  if (zarizeni === null || zarizeni.state !== 'running' || !zvuky.has(nazev)) return;
  // Dopadne-li třeba šest šišek naráz, stačí zvuk jednou.
  const ted = performance.now();
  if (ted - (naposledy.get(nazev) ?? -Infinity) < NAJEDNOU) return;
  naposledy.set(nazev, ted);

  const zdroj = zarizeni.createBufferSource();
  zdroj.buffer = zvuky.get(nazev);
  zdroj.playbackRate.value = 1 + (Math.random() * 2 - 1) * ROZPTYL;
  const strana = zarizeni.createStereoPanner();
  const podil = Math.min(Math.max(x / SIRKA_PLATNA, 0), 1); // 0 = levý kraj
  strana.pan.value = (podil * 2 - 1) * DO_STRANY;
  zdroj.connect(strana).connect(hlasitost);
  hrajici.add(zdroj);
  zdroj.addEventListener('ended', () => hrajici.delete(zdroj));
  zdroj.start();
}

/** Utne všechno, co zní (pauza, restart, menu, schovaná stránka). */
export function ztichni() {
  for (const zdroj of hrajici) zdroj.stop();
  hrajici.clear();
}

/**
 * Vyrobí všechny zvuky. Po každém pustí ke slovu prohlížeč, takže se
 * menu ukáže hned a nic se nezasekne.
 */
async function vyrobZvuky() {
  for (const [nazev, recept] of Object.entries(RECEPTY)) {
    const vzorky = vyrobZvuk(recept);
    const zvuk = new AudioBuffer({ length: vzorky.length, sampleRate: VZORKU_ZA_SEKUNDU });
    zvuk.copyToChannel(vzorky, 0);
    zvuky.set(nazev, zvuk);
    await new Promise((dal) => setTimeout(dal));
  }
}

/** Začne vyrábět zvuky a oživí posuvník. Volá se jednou při startu. */
export function pripravZvuky() {
  vyrobZvuky();

  let ulozena = null;
  try {
    ulozena = localStorage.getItem(KLIC_HLASITOSTI);
  } catch {
    // úložiště nejde použít – platí výchozí hlasitost
  }
  posuvnik.value = ulozena ?? VYCHOZI_HLASITOST;

  // 'input' = při každém pohnutí, 'change' = až po puštění.
  posuvnik.addEventListener('input', () => {
    if (hlasitost !== null) hlasitost.gain.value = zesileni();
  });
  posuvnik.addEventListener('change', () => {
    zahraj('tung'); // ukázka, jak hlasité to teď je
    try {
      localStorage.setItem(KLIC_HLASITOSTI, posuvnik.value);
    } catch {
      // viz výše
    }
  });

  for (const udalost of ['pointerdown', 'keydown']) {
    window.addEventListener(udalost, zapni, { capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ztichni();
  });
}
