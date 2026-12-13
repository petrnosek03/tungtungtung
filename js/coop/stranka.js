// =============================================================
// coop/stranka.js – stránka coop.html: připojení a průběh hry
// =============================================================
// POKUS: celý běh pro dva hráče. Skládá dohromady spojení
// (spojeni.js), souhru (souhra.js) a souboj (souboj.js).
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, OVLADANI, OVLADANI_DESKY, BARVY, KROKU_ZA_SEKUNDU } from '../config.js';
import { spustSmycku } from '../smycka.js';
import { Vstup } from '../vstup.js';
import { pripravOvladani, ovladaniKompletni } from '../ovladani.js';
import { pripravZvuky, ztichni } from '../zvuky.js';
import { nactiJmeno, ulozJmeno, MAX_DELKA_JMENA } from '../zebricek.js';
import { pripravDesku, ukazDesku, schovejDesku } from '../deska.js';
import { formatujCas } from '../rozhrani.js';
import { Spojeni, novyKod, DELKA_KODU } from './spojeni.js';
import { Souhra } from './souhra.js';
import { Souboj, BIT, napis } from './souboj.js';

const PINGU = 8; // kolikrát změřit odezvu před začátkem
// Na zkoušení: coop.html?boss=2 začne u Patapima (rozhoduje ten, kdo hru založí).
const parametrBoss = Number(new URLSearchParams(window.location.search).get('boss'));
const PRVNI_BOSS = [1, 2, 3].includes(parametrBoss) ? parametrBoss - 1 : 0;
// coop.html?zivoty=10 – bossové začnou na 10 % životů (jako ve hře pro jednoho).
const parametrZivoty = Number(new URLSearchParams(window.location.search).get('zivoty'));
const PROCENTO_ZIVOTU = parametrZivoty >= 1 && parametrZivoty <= 100 ? parametrZivoty : 100;

const platno = document.getElementById('platno');
const ctx = platno.getContext('2d');
platno.width = SIRKA_PLATNA;
platno.height = VYSKA_PLATNA;

const menu = document.getElementById('menu');
const poleJmena = document.getElementById('jmeno');
const poleKodu = document.getElementById('kod');
const tlacitkaPripojeni = [document.getElementById('zalozit'), document.getElementById('pripojit')];
const hlaseni = document.getElementById('hlaseni');
const oknoOvladani = document.getElementById('okno-ovladani');

const vstup = new Vstup(platno);
let spojeni = null;
let souhra = null;
let bityDesky = 0;        // zmáčknutá tlačítka desky, čekají na další krok
let videnyStav = null;    // pro jaký stav souboje je nastavená deska
let posledniTik = 0;      // ms – kdy naposledy proběhl krok hry
let posledniSnimek = 0;   // ms – kdy se naposledy kreslilo

/**
 * Nevidí hráč hru? Buď je schovaná (minimalizace, jiná karta), nebo ji
 * prohlížeč přestal kreslit, aniž by to řekl (třeba zakryté okno).
 */
function jsemPryc() {
  return document.hidden || performance.now() - posledniSnimek > 500;
}
let pingy = [];
let mojeJmeno = '';
let jmenoKamarada = '';

// --- Připojení ---

function zahaj(kod, zaklada) {
  mojeJmeno = ulozJmeno(poleJmena.value) || 'Sahur';
  if (!ovladaniKompletni()) {
    oknoOvladani.showModal();
    return;
  }
  for (const tlacitko of tlacitkaPripojeni) tlacitko.disabled = true;
  hlaseni.textContent = zaklada ? `Kód pro kamaráda: ${kod}. Čekám, až se připojí…` : 'Připojuji…';
  const tohle = new Spojeni(kod, zaklada, {
    spojeno() {
      hlaseni.textContent = 'Spojeno, začínáme…';
      spojeni.posliZpravu({ jmeno: mojeJmeno });
    },
    zprava: (zprava) => prislaZprava(zprava, zaklada),
    vstupy(data) {
      souhra?.prijmi(data);
      if (jsemPryc()) krokujNaPozadi();
    },
    konec: (duvod) => zpatkyDoMenu(duvod),
  });
  spojeni = tohle;
}

function prislaZprava(zprava, zaklada) {
  if (zprava.jmeno !== undefined) {
    jmenoKamarada = String(zprava.jmeno).slice(0, MAX_DELKA_JMENA);
    // Zakladatel změří odezvu a podle ní určí zpoždění stisků.
    if (zaklada) {
      pingy = [];
      spojeni.posliZpravu({ ping: performance.now() });
    }
  } else if (zprava.ping !== undefined) {
    spojeni.posliZpravu({ pong: zprava.ping });
  } else if (zprava.pong !== undefined) {
    pingy.push(performance.now() - zprava.pong);
    if (pingy.length < PINGU) {
      spojeni.posliZpravu({ ping: performance.now() });
      return;
    }
    const odezva = pingy.sort((a, b) => a - b)[PINGU >> 1]; // prostřední hodnota
    const cesta = (odezva / 2 / 1000) * KROKU_ZA_SEKUNDU;   // kolik kroků letí zpráva
    const zpozdeni = Math.min(Math.max(Math.ceil(cesta + 1.5), 2), 8);
    const zacatek = {
      seminko: crypto.getRandomValues(new Int32Array(1))[0],
      zpozdeni,
      jmena: [mojeJmeno, jmenoKamarada],
      prvniBoss: PRVNI_BOSS,
      procentoZivotu: PROCENTO_ZIVOTU,
    };
    spojeni.posliZpravu({ zacatek });
    zacniHru(zacatek, 0);
  } else if (zprava.zacatek !== undefined) {
    zacniHru(zprava.zacatek, 1);
  }
}

function zacniHru({ seminko, zpozdeni, jmena, prvniBoss = 0, procentoZivotu = 100 }, ja) {
  souhra = new Souhra({
    souboj: new Souboj(seminko, jmena, ja, prvniBoss, procentoZivotu),
    ja,
    zpozdeni,
    posli: (data) => spojeni.posliVstupy(data),
    ctiVstup,
    rozeslySe: () => spojeni.ukonci('Hry se rozešly (každý počítač spočítal něco jiného). Řekni to prosím Petrovi.'),
  });
  videnyStav = null;
  bityDesky = 0;
  menu.hidden = true;
  document.activeElement?.blur();
  vstup.konecKroku();
}

function zpatkyDoMenu(duvod = '') {
  souhra = null;
  spojeni = null;
  ztichni();
  schovejDesku();
  menu.hidden = false;
  for (const tlacitko of tlacitkaPripojeni) tlacitko.disabled = false;
  hlaseni.textContent = duvod;
}

// --- Vstup a deska ---

/** Co jsem od minulého kroku zmáčkl, jako jedno číslo (viz BIT). */
function ctiVstup() {
  let bity = bityDesky | (jsemPryc() ? BIT.pryc : 0);
  bityDesky = 0;
  for (const akce of ['vlevo', 'vpravo', 'skrceni']) if (vstup.drzi(OVLADANI[akce])) bity |= BIT[akce];
  for (const akce of ['skok', 'kotoul', 'zarizeni', 'menu']) if (vstup.stiskl(OVLADANI[akce])) bity |= BIT[akce];
  if (vstup.stisklCokoli()) bity |= BIT.cokoli;
  vstup.konecKroku();
  return bity;
}

pripravDesku({
  pokracovat() { bityDesky |= BIT.pokracovat; },
  znovu() { bityDesky |= BIT.znovu; },
  menu() { spojeni?.ukonci('Hra skončila.'); },
  ne() {},
});

window.addEventListener('keydown', (udalost) => {
  if (souhra === null || udalost.repeat || udalost.ctrlKey || udalost.metaKey || udalost.altKey) return;
  const { stav } = souhra.souboj;
  if (!['pauza', 'prohra', 'vyhra'].includes(stav)) return;
  if (udalost.code === OVLADANI_DESKY.restart) bityDesky |= BIT.znovu;
  if (udalost.code === OVLADANI_DESKY.pokracovat && !(udalost.target instanceof HTMLButtonElement)) bityDesky |= BIT.pokracovat;
});

/** Deska se mění podle stavu souboje – ten je na obou počítačích stejný. */
function srovnejDesku() {
  const { souboj } = souhra;
  const kdoJePryc = souboj.pryc.indexOf(true);
  const ted = `${souboj.stav} ${kdoJePryc}`;
  if (ted === videnyStav) return;
  videnyStav = ted;
  const { stav } = souboj;
  const text = `Čas: ${formatujCas(souboj.svet.cas)}`;
  const prvni = souboj.svet.poradi === 0;
  const spolecne = { znovu: prvni ? 'Znovu od začátku' : 'Restart bosse' };
  if (stav === 'pauza' && kdoJePryc >= 0) {
    ukazDesku({ ...spolecne, nadpis: 'Pauza', text: `${souboj.jmena[kdoJePryc]} má hru minimalizovanou` });
  } else if (stav === 'pauza') {
    ukazDesku({ ...spolecne, nadpis: 'Pauza', text: prvni ? text : `${text}   ·   restart: oba 2 životy`, pauza: true, napoveda: 'Mezerník = pokračovat      R = restart' });
  } else if (stav === 'prohra') {
    const dal = prvni ? 'Nový pokus začne od 0:00' : `Čas běží dál: ${formatujCas(souboj.svet.cas)}`;
    ukazDesku({ ...spolecne, nadpis: 'Padli jste oba!', text: dal, napoveda: 'R = restart' });
  } else if (stav === 'vyhra') {
    const { boss } = souboj.svet;
    const nadpis = `${boss.plneJmeno} ${boss.zenskyRod ? 'poražena' : 'poražen'}!`;
    ukazDesku({ znovu: 'Hrát znovu', nadpis, text: `${souboj.jmena.join(' & ')}   ·   ${text}` });
  } else {
    schovejDesku();
  }
}

// --- Formulář ---

document.getElementById('formular-hry').addEventListener('submit', (udalost) => {
  udalost.preventDefault();
  const kod = poleKodu.value.trim().toUpperCase();
  if (kod.length === DELKA_KODU) zahaj(kod, false);
  else hlaseni.textContent = `Kód má ${DELKA_KODU} znaků.`;
});
document.getElementById('zalozit').addEventListener('click', () => zahaj(novyKod(), true));
document.getElementById('tlacitko-ovladani').addEventListener('click', () => oknoOvladani.showModal());
oknoOvladani.querySelector('.zavrit').addEventListener('click', () => oknoOvladani.close());
window.addEventListener('pagehide', () => spojeni?.ukonci(''));

// --- Start ---
pripravOvladani();
pripravZvuky();
poleJmena.value = nactiJmeno();

function krok(dt) {
  if (souhra === null) return;
  posledniTik = performance.now();
  souhra.tik(dt);
  if (souhra !== null) srovnejDesku(); // tik mohl hru ukončit
}

/**
 * Minimalizovanému oknu prohlížeč herní smyčku zastaví. Kamarád by
 * pak na naše vstupy marně čekal. Zprávy ale chodí dál, a tak nás
 * krokují ony: oběma se zapne pauza (BIT.pryc) a spojení vydrží.
 */
function krokujNaPozadi() {
  const kroku = Math.round((performance.now() - posledniTik) * KROKU_ZA_SEKUNDU / 1000);
  for (let i = 0; i < Math.min(kroku, 5); i++) krok(1 / KROKU_ZA_SEKUNDU);
}

// Měření pro hledání lagu: snímky za sekundu (pomalý počítač) vedle
// odezvy a záseků (internet).
let snimku = 0;
let fps = 0;
setInterval(() => {
  fps = snimku;
  snimku = 0;
}, 1000);

spustSmycku(krok, () => {
  snimku += 1;
  posledniSnimek = performance.now();
  if (souhra === null) {
    ctx.fillStyle = BARVY.pozadi;
    ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
    return;
  }
  souhra.souboj.vykresli(ctx);
  const mereni = `odezva ${Math.round(souhra.odezva)} ms · záseky ${souhra.zaseky} · ${fps} fps`;
  napis(ctx, mereni, SIRKA_PLATNA - 30, 116, 14, BARVY.pozadi, 'right');
  if (souhra.ceka > 0.4) napis(ctx, 'Čeká se na kamaráda…', SIRKA_PLATNA / 2, 160, 30, BARVY.pozadi);
});

// Jen na vlastním počítači: přístup pro zkoušení z konzole.
if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
  window.ladeni = { get souhra() { return souhra; }, get spojeni() { return spojeni; }, vstup };
}
