// =============================================================
// coop/coop.js – hra pro dva: připojení a průběh hry
// =============================================================
// Skládá dohromady spojení (spojeni.js), souhru (souhra.js) a souboj
// (souboj.js). Menu a herní smyčku má main.js: ten sem pošle, kdo hru
// zakládá nebo se připojuje, a pak volá krokCoop a vykresliCoop.
// =============================================================

import { SIRKA_PLATNA, OVLADANI, OVLADANI_DESKY, BARVY, KROKU_ZA_SEKUNDU, HRAC } from '../config.js';
import { ztichni } from '../zvuky.js';
import { MAX_DELKA_JMENA, OnlineBeh, textMista } from '../zebricek.js';
import { ukazDesku, schovejDesku, prepisTextDesky } from '../deska.js';
import { nastaveni, nastaveniOtevrene } from '../nastaveni.js';
import { POSTAVY, druhaPostava, obrazekZivota } from '../postavy.js';
import { platnaObtiznost, zivotyPoRestartu } from '../obtiznost.js';
import { formatujCas, vykresliUkazatele } from '../rozhrani.js';
import { aktualniFps } from '../smycka.js';
import { preloz } from '../jazyk.js';
import { objektySveta, zapamatujPolohy, kresliPlynule } from '../plynulost.js';
import { Spojeni, novyKod } from './spojeni.js';
import { Souhra } from './souhra.js';
import { Souboj, BIT, napis } from './souboj.js';

const PINGU = 8; // kolikrát změřit odezvu před začátkem
// Na zkoušení (rozhoduje ten, kdo hru založí), stejně jako ve hře pro jednoho:
//   ?boss=2    začne u Patapima,
//   ?zivoty=10 bossové začnou na 10 % životů,
//   ?mereni    ukáže odezvu, záseky a FPS (i bez zapnutí v Nastavení).
const parametry = new URLSearchParams(window.location.search);
const parametrBoss = Number(parametry.get('boss'));
const PRVNI_BOSS = [1, 2, 3].includes(parametrBoss) ? parametrBoss - 1 : 0;
const parametrZivoty = Number(parametry.get('zivoty'));
const PROCENTO_ZIVOTU = parametrZivoty >= 1 && parametrZivoty <= 100 ? parametrZivoty : 100;
const MERENI = parametry.has('mereni');
// Testovací hra (na počítači, ?boss=, ?zivoty=) se do žebříčku nezapisuje.
const TESTOVACI = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  || PRVNI_BOSS !== 0 || PROCENTO_ZIVOTU !== 100;

let vstup = null;         // klávesnice a myš (dostaneme od main.js)
let ui = null;            // co main.js chce vědět (viz pripravCoop)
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
let postavaKamarada = 'cappuccino';

// Žebříček: běh hlásí serveru jen zakladatel (viz zebricek.js).
let onlineBeh = null;     // hlášený běh, nebo null
let behSvet = null;       // aréna, pro kterou už šlo "start"
let bojBezi = false;      // běžel souboj při minulém kroku?
let textVyhry = '';       // co psát na desku po výhře (místo v žebříčku)

/**
 * Volá main.js jednou při startu.
 * @param {object} nastaveni
 * @param {import('../vstup.js').Vstup} nastaveni.vstup
 * @param {function()} nastaveni.zacalo – spojeno, hra běží (schovat menu)
 * @param {function(string)} nastaveni.konec – spojení skončilo (s důvodem)
 */
export function pripravCoop(nastaveni) {
  vstup = nastaveni.vstup;
  ui = nastaveni;
}


/** Založí hru. Vrátí kód, který se pošle kamarádovi. */
export function zalozHru(jmeno) {
  const kod = novyKod();
  zahaj(kod, true, jmeno);
  return kod;
}

/** Připojí se ke hře kamaráda. */
export function pripojSe(kod, jmeno) {
  zahaj(kod, false, jmeno);
}

/** Zruší rozjednané spojení nebo hru (Zpět v menu, zavření stránky). */
export function zrusCoop() {
  spojeni?.ukonci('');
}

// --- Připojení ---

function zahaj(kod, zaklada, jmeno) {
  mojeJmeno = jmeno;
  const tohle = new Spojeni(kod, zaklada, {
    spojeno() {
      spojeni.posliZpravu({ jmeno: mojeJmeno, postava: nastaveni.postava });
    },
    zprava: (zprava) => prislaZprava(zprava, zaklada),
    vstupy(data) {
      souhra?.prijmi(data);
      if (jsemPryc()) krokujNaPozadi();
    },
    konec: (duvod) => konec(tohle, duvod),
  });
  spojeni = tohle;
}

function prislaZprava(zprava, zaklada) {
  if (zprava.jmeno !== undefined) {
    jmenoKamarada = String(zprava.jmeno).slice(0, MAX_DELKA_JMENA);
    postavaKamarada = zprava.postava in POSTAVY ? zprava.postava : 'cappuccino';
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
      // Zakladatel hraje svou postavu, kamarád svou – chtějí-li stejnou, dostane tu druhou.
      obtiznost: platnaObtiznost(nastaveni.obtiznost),
      postavy: [nastaveni.postava, postavaKamarada === nastaveni.postava ? druhaPostava(nastaveni.postava) : postavaKamarada],
      prvniBoss: PRVNI_BOSS,
      procentoZivotu: PROCENTO_ZIVOTU,
    };
    spojeni.posliZpravu({ zacatek });
    zacniHru(zacatek, 0);
  } else if (zprava.zacatek !== undefined) {
    zacniHru(zprava.zacatek, 1);
  } else if (typeof zprava.misto === 'number' || zprava.misto === null) {
    // Zakladatel nám poslal, kolikátí jsme v žebříčku.
    ukazMisto(zprava.misto);
  }
}

/** Postavy ze zprávy, jen pokud jsou to opravdu dvě známé postavy. */
function platnePostavy(postavy) {
  const platne = Array.isArray(postavy) && postavy.length === 2 && postavy.every((nazev) => nazev in POSTAVY);
  return platne ? postavy : undefined;
}

function zacniHru({ seminko, zpozdeni, jmena, prvniBoss = 0, procentoZivotu = 100, postavy, obtiznost }, ja) {
  souhra = new Souhra({
    souboj: new Souboj(seminko, jmena, ja, prvniBoss, procentoZivotu, platnePostavy(postavy), platnaObtiznost(obtiznost)),
    ja,
    zpozdeni,
    posli: (data) => spojeni.posliVstupy(data),
    ctiVstup,
    rozeslySe: () => spojeni.ukonci('Hry se rozešly, řekni to Petrovi'),
  });
  videnyStav = null;
  bityDesky = 0;
  onlineBeh = null;
  behSvet = null;
  bojBezi = false;
  textVyhry = '';
  vstup.konecKroku();
  ui.zacalo();
}

function konec(tohle, duvod) {
  if (tohle !== spojeni) return; // staré spojení, už nás nezajímá
  const bezela = souhra !== null;
  souhra = null;
  spojeni = null;
  if (bezela) {
    ztichni();
    schovejDesku();
  }
  ui.konec(duvod);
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

/** Tlačítka desky během hry pro dva (main.js je sem přepošle). */
export const deskaCoop = {
  pokracovat() { bityDesky |= BIT.pokracovat; },
  znovu() { bityDesky |= BIT.znovu; },
  menu() { spojeni?.ukonci(''); },
};

window.addEventListener('keydown', (udalost) => {
  if (souhra === null || nastaveniOtevrene() || udalost.repeat || udalost.ctrlKey || udalost.metaKey || udalost.altKey) return;
  const { stav } = souhra.souboj;
  if (!['pauza', 'prohra', 'vyhra'].includes(stav)) return;
  if (udalost.code === OVLADANI_DESKY.restart) bityDesky |= BIT.znovu;
  if (udalost.code === OVLADANI_DESKY.pokracovat && !(udalost.target instanceof HTMLButtonElement)) bityDesky |= BIT.pokracovat;
});

/** Po změně jazyka v pauze: příští krok napíše desku znovu. */
export function prekresliDeskuCoop() {
  videnyStav = null;
}

/** Deska se mění podle stavu souboje – ten je na obou počítačích stejný. */
function srovnejDesku() {
  const { souboj } = souhra;
  const kdoJePryc = souboj.pryc.indexOf(true);
  const ted = `${souboj.stav} ${kdoJePryc}`;
  if (ted === videnyStav) return;
  videnyStav = ted;
  const { stav } = souboj;
  if (stav === 'uvod') textVyhry = ''; // nový souboj – staré místo pryč
  const cas = formatujCas(souboj.svet.cas);
  // Restart jako ve hře pro jednoho: u prvního bosse plné životy, dál dva.
  const spolecne = {
    znovu: preloz('Restart bosse'),
    zivoty: zivotyPoRestartu(souboj.obtiznost, souboj.svet.poradi),
    ikona: obrazekZivota(souboj.hraci[souboj.ja]), // ikona mé postavy
  };
  if (stav === 'pauza' && kdoJePryc >= 0) {
    ukazDesku({ ...spolecne, nadpis: preloz('Pauza'), text: preloz('{kdo} je mimo hru', { kdo: souboj.jmena[kdoJePryc] }) });
  } else if (stav === 'pauza') {
    ukazDesku({ ...spolecne, nadpis: preloz('Pauza'), text: cas, pauza: true, napoveda: preloz('Mezerník = pokračovat      R = restart') });
  } else if (stav === 'prohra') {
    ukazDesku({ ...spolecne, nadpis: preloz('Padli jste oba!'), text: cas, napoveda: 'R = restart' });
  } else if (stav === 'vyhra') {
    const { boss } = souboj.svet;
    const nadpis = preloz(boss.zenskyRod ? '{kdo} poražena!' : '{kdo} poražen!', { kdo: boss.plneJmeno });
    ukazDesku({ znovu: preloz('Hrát znovu'), nadpis, text: textVyhry === '' ? cas : `${cas}      ${textVyhry}` });
    ulozVyhru();
  } else {
    schovejDesku();
  }
}

window.addEventListener('pagehide', () => spojeni?.ukonci(''));

/** Jeden krok hry pro dva (volá herní smyčka v main.js). */
export function krokCoop(dt) {
  if (souhra === null) return;
  // Pro plynulé kreslení. Když se čeká na kamaráda, krok neproběhne –
  // polohy se pak nezmění a obraz stojí.
  zapamatujPolohy(objektySveta(souhra.souboj.svet, souhra.souboj.hraci));
  posledniTik = performance.now();
  souhra.tik(dt);
  if (souhra === null) return; // tik mohl hru ukončit
  sledujBeh();
  srovnejDesku();
}

/**
 * Zakladatel hlásí serveru, kdy souboj běží a kdy stojí (jako
 * sledujBoj v main.js). Nový běh začíná prvním bossem – i restart
 * prvního bosse je nový běh od 0:00.
 */
function sledujBeh() {
  const { souboj } = souhra;
  if (souboj.ja !== 0 || TESTOVACI) return;
  const { svet } = souboj;
  const bezi = souboj.stav === 'hra';
  if (bezi === bojBezi) return;
  bojBezi = bezi;
  if (!bezi) {
    onlineBeh?.ohlas(svet.boss.porazen ? 'porazen' : 'stop', svet.poradi);
  } else if (svet === behSvet) {
    onlineBeh?.ohlas('pokracuj', svet.poradi);
  } else {
    if (svet.poradi === 0) onlineBeh = new OnlineBeh('dva', souboj.obtiznost);
    behSvet = svet;
    onlineBeh?.ohlas('start', svet.poradi);
  }
}

/** Po výhře: zakladatel zapíše dvojici a pošle kamarádovi, kolikátí jsou. */
function ulozVyhru() {
  const { souboj } = souhra;
  if (souboj.ja !== 0 || onlineBeh === null) return;
  const beh = onlineBeh;
  onlineBeh = null; // zapisuje se jen jednou
  const tato = souhra;
  prepisTextDesky(`${formatujCas(souboj.svet.cas)}      ${preloz('Ukládám…')}`);
  beh.dokonci(mojeJmeno, souboj.svet.cas, jmenoKamarada).then((misto) => {
    if (souhra !== tato) return; // mezitím hra skončila
    spojeni.posliZpravu({ misto });
    ukazMisto(misto);
  });
}

/** Napíše na desku výhry místo v žebříčku. */
function ukazMisto(misto) {
  textVyhry = textMista(misto);
  if (souhra?.souboj.stav === 'vyhra') {
    prepisTextDesky(`${formatujCas(souhra.souboj.svet.cas)}      ${textVyhry}`);
  }
}

/**
 * Minimalizovanému oknu prohlížeč herní smyčku zastaví. Kamarád by
 * pak na naše vstupy marně čekal. Zprávy ale chodí dál, a tak nás
 * krokují ony: oběma se zapne pauza (BIT.pryc) a spojení vydrží.
 */
function krokujNaPozadi() {
  const kroku = Math.round((performance.now() - posledniTik) * KROKU_ZA_SEKUNDU / 1000);
  for (let i = 0; i < Math.min(kroku, 5); i++) krokCoop(1 / KROKU_ZA_SEKUNDU);
}

// Měření pro hledání lagu: snímky za sekundu (pomalý počítač) vedle
// odezvy a záseků (internet).

/** Nakreslí hru pro dva (volá herní smyčka v main.js). */
export function vykresliCoop(ctx, alfa = 1) {
  posledniSnimek = performance.now();
  if (souhra === null) return;
  const { souboj } = souhra;
  kresliPlynule(objektySveta(souboj.svet, souboj.hraci), alfa, () => souboj.vykresli(ctx));
  if (MERENI || nastaveni.ukazatele === 'ano') {
    vykresliUkazatele(ctx, preloz(
      '{fps} FPS   odezva {ms} ms   záseky {zaseky}',
      { fps: aktualniFps(), ms: Math.round(souhra.odezva), zaseky: souhra.zaseky },
    ));
  }
  if (souhra.ceka > 0.4) napis(ctx, preloz('Čeká se na kamaráda'), SIRKA_PLATNA / 2, 160, 30, BARVY.pozadi);
}

// Jen na vlastním počítači: přístup pro zkoušení z konzole.
if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
  window.ladeniCoop = { get souhra() { return souhra; }, get spojeni() { return spojeni; } };
}
