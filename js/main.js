// =============================================================
// main.js – vstupní bod hry
// =============================================================
// Tento soubor spouští stránka index.html (přes nacti.js). Jeho úkolem je jen
// "poskládat" hru z jednotlivých dílů a řídit, v jakém STAVU hra je:
//   'menu'    – úvodní menu (HTML a obrázek přes plátno, viz menu.js),
//   'uvod'    – úvodní scénka bosse (svět stojí); souboj začne klávesou,
//   'hra'     – normálně se hraje,
//   'porazka' – scénka porážky bosse (čas už neběží; přeskočit jde až doběh),
//   'prechod' – obraz ztmavne a rozsvítí se v aréně dalšího bosse,
//   'pauza'   – Esc během souboje nebo úvodu: svět i čas stojí,
//   'prohra'  – Sahurovi došly životy; svět stojí a čeká na tlačítko
//               (znovu TENTÝŽ boss, nebo menu),
//   'vyhra'   – poslední boss je poražen; čas se zapíše do žebříčku,
//               svět stojí a čeká na tlačítko (nový běh, nebo menu),
//   'coop'    – hra pro dva; řídí ji js/coop/coop.js.
// Při pauze, prohře a výhře visí přes plátno dřevěná deska (deska.js).
//
// Hra je "boss rush": bossové jdou po sobě (BOSSOVE ve svet.js).
// Čas běhu se počítá celý – i pokusy, které skončily prohrou. Jen
// restart prvního bosse je nový běh, čas začne znovu od nuly.
// Samotná logika žije v ostatních souborech.
// =============================================================

import { SIRKA_PLATNA, VYSKA_PLATNA, UROVEN_PODLAHY, OVLADANI, OVLADANI_DESKY, HRAC, BARVY } from './config.js';
import { spustSmycku, aktualniFps } from './smycka.js';
import { objektySveta, zapamatujPolohy, kresliPlynule } from './plynulost.js';
import { Vstup } from './vstup.js';
import { Hrac } from './hrac.js';
import {
  BOSSOVE, vytvorArenu, uklidArenu, aktualizujSvet, vykresliPozadiSveta, vykresliPoprediSveta,
} from './svet.js';
import {
  vykresliZivoty, vykresliZivotyBosse, vykresliCas, formatujCas, vykresliUzdraveni, vykresliUkazatele,
} from './rozhrani.js';
import {
  pripravDesku, ukazDesku, prepisTextDesky, schovejDesku, zeptejSeNaMenu, zrusOtazku, ptaSe,
} from './deska.js';
import { nakresliMenu } from './menu.js';
import { POSTAVY, druhaPostava, ikonaZivota, obrazekZivota, jmenoPostavy } from './postavy.js';
import { pripravVolbuObtiznosti, prekresliObtiznost, ukazVolbuObtiznosti, seznamOtevreny, zavriSeznam } from './volbaObtiznosti.js';
import { OBTIZNOSTI, platnaObtiznost, zivotyPoRestartu as zivotyPoRestartuObtiznosti } from './obtiznost.js';
import { pripravOvladani, prekresliOvladani, ovladaniKompletni } from './ovladani.js';
import {
  pripravNastaveni, otevriNastaveni, nastaveniOtevrene, nastaveni, poZmeneNastaveni, ukazHlasitost,
} from './nastaveni.js';
import { vykresliProstredi } from './prostredi.js';
import { pripravZvuky, zahraj, ztichni } from './zvuky.js';
import { nactiZebricek, OnlineBeh, nactiJmeno, ulozJmeno, textMista } from './zebricek.js';
import {
  pripravCoop, zalozHru, pripojSe, zrusCoop, krokCoop, vykresliCoop, deskaCoop, prekresliDeskuCoop,
} from './coop/coop.js';
import { DELKA_KODU } from './coop/spojeni.js';
import { preloz, nastavJazyk } from './jazyk.js';
import { pripravVolbuJazyka } from './volbaJazyka.js';

// --- Plátno ---
// <canvas> je HTML prvek, do kterého se dá kreslit JavaScriptem.
const platno = document.getElementById('platno');

// getContext('2d') nám dá "štětec" (kontext) s funkcemi
// fillRect, drawImage, fillText… Všechno kreslení jde přes něj.
const ctx = platno.getContext('2d');

// Vnitřní rozlišení plátna = rozlišení herního světa.
// (Velikost na obrazovce řeší CSS, viz css/styl.css.)
platno.width = SIRKA_PLATNA;
platno.height = VYSKA_PLATNA;

// --- Herní objekty ---
// "let" místo "const", protože při novém pokusu je vytvoříme znovu.
const vstup = new Vstup(platno);
let svet;
let hrac;
let stav;
let scenka = null;      // právě běžící scénka (úvod/porážka bosse), nebo null
// Pořadí bossů, jejichž celý úvod už hráč viděl – příště jen krátká jmenovka.
// Set je "množina": každou hodnotu obsahuje nejvýš jednou.
const videneUvody = new Set();
// Přechod mezi bossy: jak dlouho už trvá a jestli už se přepnula aréna.
const DELKA_PRECHODU = 0.7;
let casPrechodu = 0;
let prechodPrepnut = false;
let obtiznostBehu = 'normalni'; // obtížnost právě hraného běhu (obtiznost.js)
let onlineBeh = null;   // běh hlášený serveru kvůli žebříčku, nebo null (testovací)
let bojBezi = false;    // co jsme serveru hlásili naposled: běží souboj?
let bojOhlasen = false; // ohlásili jsme už začátek tohoto souboje?
// Životy Sahura se mezi bossy NEDOPLŇUJÍ – po poraženém bossovi
// dostane jen +1 (nejvýš do plna). Restart u prvního bosse začne
// s plnými životy, u dalších bossů jen s HRAC.zivotyPoRestartu.
let stavPredPauzou = 'hra';  // kam se vrátit po pauze ('hra' nebo 'uvod')
const DELKA_UZDRAVENI = 1.0; // s – animace "+1" nad Sahurem
let uzdraveni = null;        // čas animace "+1", nebo null (neběží)
// Jak dlouho už trvá obrazovka konce (prohra/výhra). Tlačítka
// fungují až po PAUZA_PO_KONCI sekundách – jinak by hráč, který zrovna
// kliká kvůli kotoulu, obrazovku hned "proklikl" a ani by ji neviděl.
let casKonce = 0;
const PAUZA_PO_KONCI = 0.8;

// --- Testovací parametry v adrese ---
// URLSearchParams přečte část adresy za "?", např. "?zivoty=45&boss=2".
//   zivoty – bossové začnou na tolika procentech životů (1 až 100),
//   boss   – začít rovnou u N-tého bosse (1 = Bombardiro, 2 = Patapim,
//            3 = Ballerina).
// Testovací běhy se nezapisují do žebříčku.
const parametry = new URLSearchParams(window.location.search);
const parametrZivoty = Number(parametry.get('zivoty'));
const TEST_ZIVOTY_BOSSE = parametrZivoty >= 1 && parametrZivoty <= 100 ? parametrZivoty : null;
const parametrBoss = Number(parametry.get('boss'));
const TEST_PRVNI_BOSS =
  Number.isInteger(parametrBoss) && parametrBoss >= 1 && parametrBoss <= BOSSOVE.length ? parametrBoss - 1 : 0;
// Na vlastním počítači se hra ladí, takže ani odtud se nic nezapisuje.
const NA_POCITACI = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const TESTOVACI_BEH = NA_POCITACI || TEST_ZIVOTY_BOSSE !== null || TEST_PRVNI_BOSS !== 0;

/**
 * Připraví nový běh od prvního bosse (první spuštění i "hrát znovu").
 * @param {function():number} [nahoda] – zdroj náhody pro bosse;
 *   normálně Math.random, testy si sem dají vlastní.
 * @param {boolean} [sUvodem] – začít úvodní scénkou? (testy ji vypnou)
 */
function novaHra(nahoda = Math.random, sUvodem = true) {
  obtiznostBehu = platnaObtiznost(nastaveni.obtiznost);
  onlineBeh = TESTOVACI_BEH ? null : new OnlineBeh('sam', obtiznostBehu);
  zacniBosse(TEST_PRVNI_BOSS, 0, nahoda, sUvodem);
}

/**
 * Připraví souboj s jedním bossem (začátek běhu, další boss,
 * nový pokus po prohře).
 * @param {number} poradi – kolikátý boss (0 = první)
 * @param {number} cas – kolik sekund už běh trvá (čas pokračuje)
 * @param {function():number} [nahoda]
 * @param {boolean} [sUvodem]
 * @param {number} [zivotyHrace] – s kolika životy Sahur začne
 */
function zacniBosse(poradi, cas, nahoda = Math.random, sUvodem = true, zivotyHrace = HRAC.zivoty) {
  ztichni();
  svet = vytvorArenu(nahoda, poradi, obtiznostBehu);
  svet.cas = cas;
  bojOhlasen = false;
  // Testovací start: adresa s "?zivoty=45" začne souboje s bossy
  // na 45 % životů (hodí se na zkoušení zařízení nebo útoků v zuřivosti).
  if (TEST_ZIVOTY_BOSSE !== null) {
    svet.boss.zivoty = svet.boss.maxZivoty * TEST_ZIVOTY_BOSSE / 100;
  }
  casKonce = 0;
  uzdraveni = null;
  if (sUvodem) {
    // Sahur stojí rovnou na zemi; boss předvede úvod.
    hrac = new POSTAVY[nastaveni.postava](60, UROVEN_PODLAHY - HRAC.vyska);
    scenka = svet.boss.vytvorUvod(videneUvody.has(poradi));
    videneUvody.add(poradi);
    stav = 'uvod';
  } else {
    hrac = new POSTAVY[nastaveni.postava](60, UROVEN_PODLAHY - 200); // začne kousek nad zemí a dopadne
    scenka = null;
    stav = 'hra';
  }
  hrac.zivoty = zivotyHrace;
}

// --- Jeden herní krok ---
function aktualizuj(dt) {
  if (stav === 'pauza') {
    // Všechno stojí; klávesy na desce řeší klavesaNaDesce.
    vstup.konecKroku();
    return;
  }
  if ((stav === 'hra' || stav === 'uvod') && vstup.stiskl(OVLADANI.menu)) {
    pozastav();
    vstup.konecKroku();
    return;
  }
  hrac.cas += dt; // hodiny pro animace Sahura (dýchá a mrká i ve scénkách)
  if (stav === 'menu') {
    // Menu je nehybný obrázek a ovládá se myší v HTML – není co počítat.
  } else if (stav === 'uvod') {
    // Úvod: hraje scénka a nakonec ukáže jméno bosse s výzvou.
    // Klávesa/kliknutí při výzvě začne souboj; dřív jen přeskočí
    // scénku rovnou na jmenovku.
    if (vstup.stisklCokoli()) {
      if (scenka.cekaNaKlavesu) {
        zacniSouboj();
      } else if (scenka.faze !== 'jmenovka') {
        scenka.preskoc();
        ztichni();
      }
    } else {
      scenka.aktualizuj(dt);
    }
  } else if (stav === 'hra') {
    hrac.aktualizuj(dt, vstup, svet);
    aktualizujSvet(dt, svet, [hrac]);
    // Výhra má přednost: když hráč dá bossovi poslední ránu ve stejném
    // kroku, ve kterém sám přijde o poslední život, počítá se výhra.
    if (svet.boss.porazen) {
      // Čas se zastaví (svět se už neaktualizuje) a přijde scénka.
      // Střely, míčky a kmeny zmizí, ať ve scénce nevisí ve vzduchu.
      uklidArenu(svet);
      scenka = svet.boss.vytvorPorazku(hrac);
      stav = 'porazka';
    } else if (hrac.mrtvy) {
      stav = 'prohra';
      ukazProhru();
    }
  } else if (stav === 'porazka') {
    // Scénka porážky – hlavní část NEJDE přeskočit: hráč v zápalu boje
    // mačká klávesy dál a scénku by omylem hned odklikl. Až je dohraná
    // (boss leží), zbytek (doběh) jde odkliknout.
    const odkliknuto = scenka.dohrano && vstup.stisklCokoli();
    // Boss leží → Sahur si vyléčí 1 život (jen když přijde další boss
    // a nemá plno). Nad ním vyletí "+1".
    const dalsiBoss = svet.poradi + 1 < BOSSOVE.length;
    if (uzdraveni === null && scenka.faze === 'lezi' && dalsiBoss && hrac.zivoty < HRAC.zivoty) {
      hrac.zivoty += 1;
      uzdraveni = 0;
    }
    if (uzdraveni !== null) {
      uzdraveni += dt;
    }
    // Sahur ťuká pálkou: zvuk, jakmile je pálka skoro u země.
    const minule = hrac.tuknuti;
    const konecScenky = scenka.aktualizuj(dt);
    if (hrac.tuknuti >= 0.9 && minule < 0.9) zahraj(hrac.zvukOslavy, hrac.x);
    if (konecScenky || odkliknuto) {
      if (svet.poradi + 1 < BOSSOVE.length) {
        // Další boss: obraz ztmavne a rozsvítí se v jeho aréně.
        stav = 'prechod';
        casPrechodu = 0;
        prechodPrepnut = false;
      } else {
        // Poslední boss poražen – konec běhu.
        scenka = null;
        stav = 'vyhra';
        ukazVyhru();
      }
    }
  } else if (stav === 'prechod') {
    // V půlce přechodu (obraz je černý) se přepne aréna na dalšího
    // bosse. Sahur si nese své životy, čas běží dál.
    casPrechodu += dt;
    if (!prechodPrepnut && casPrechodu >= DELKA_PRECHODU / 2) {
      prechodPrepnut = true;
      zacniBosse(svet.poradi + 1, svet.cas, Math.random, true, hrac.zivoty);
      stav = 'prechod'; // zacniBosse nastavila 'uvod' – úvod počká na konec přechodu
    }
    if (casPrechodu >= DELKA_PRECHODU) {
      stav = 'uvod';
    }
  } else {
    // Prohra nebo výhra: svět stojí, dál jen tlačítka na desce.
    casKonce += dt;
  }

  // Až všichni zpracují vstup, smažeme "nové stisky".
  vstup.konecKroku();
}

/**
 * Hlásí serveru, kdy souboj běží a kdy stojí (kvůli kontrole času).
 * Souboj stojí i tehdy, když je stránka schovaná – prohlížeč hru zastaví.
 */
function sledujBoj() {
  const bezi = stav === 'hra' && !document.hidden;
  if (bezi === bojBezi) return;
  bojBezi = bezi;
  if (onlineBeh === null) return;
  if (bezi) {
    onlineBeh.ohlas(bojOhlasen ? 'pokracuj' : 'start', svet.poradi);
    bojOhlasen = true;
  } else {
    onlineBeh.ohlas(svet.boss.porazen ? 'porazen' : 'stop', svet.poradi);
  }
}
document.addEventListener('visibilitychange', sledujBoj);

/** Konec úvodu: scénka zmizí a začne se hrát. */
function zacniSouboj() {
  scenka = null;
  stav = 'hra';
  zahraj('tungTungTung', hrac.x);
  // Krvavý měsíc: boss zuří od začátku, ať je to slyšet hned.
  if (svet.boss.zurivost === 'vzdy') zahraj('zurivost');
}

// --- Dřevěná deska: pauza, prohra, výhra ---

/** S kolika životy začne restart právě hraného bosse. */
function zivotyPoRestartu() {
  return zivotyPoRestartuObtiznosti(obtiznostBehu, svet.poradi);
}

/** Esc v souboji: zastaví hru a ukáže desku. */
function pozastav() {
  stavPredPauzou = stav;
  stav = 'pauza';
  ztichni();
  ukazPauzu();
}

function ukazPauzu() {
  ukazDesku({
    nadpis: preloz('Pauza'),
    text: preloz('Čas: {cas}', { cas: formatujCas(svet.cas) }),
    pauza: true,
    znovu: preloz('Restart bosse'),
    zivoty: zivotyPoRestartu(),
    ikona: obrazekZivota(hrac),
    napoveda: preloz('Mezerník = pokračovat      R = restart      Esc = menu'),
  });
}

/** Konec pauzy: hra běží dál přesně tam, kde přestala. */
function pokracuj() {
  if (stav !== 'pauza') return;
  stav = stavPredPauzou;
  schovejDesku();
  vstup.konecKroku(); // klávesa, která pauzu ukončila, nemá nic udělat ve hře
}

function ukazProhru() {
  ukazDesku({
    nadpis: preloz('{kdo} padl!', { kdo: jmenoPostavy(hrac) }),
    text: svet.poradi === 0
      ? preloz('Nový pokus začne od 0:00')
      : preloz('Čas běží dál: {cas}', { cas: formatujCas(svet.cas) }),
    znovu: preloz('Restart bosse'),
    zivoty: zivotyPoRestartu(),
    ikona: obrazekZivota(hrac),
    napoveda: 'R = restart      Esc = menu',
  });
}

function ukazVyhru() {
  const text = preloz('Čas: {cas}', { cas: formatujCas(svet.cas) });
  // Ballerina je žena → "poražena".
  const porazen = svet.boss.zenskyRod ? '{kdo} poražena!' : '{kdo} poražen!';
  ukazDesku({
    nadpis: preloz(porazen, { kdo: svet.boss.plneJmeno }),
    text: onlineBeh === null ? text : `${text}      ${preloz('Ukládám…')}`,
    znovu: preloz('Hrát znovu'),
  });
  if (onlineBeh === null) return;
  // Odpověď serveru přijde za chvilku. Mezitím mohl hráč začít nový
  // běh – pak už na desku nic nepíšeme.
  const beh = onlineBeh;
  beh.dokonci(nactiJmeno(), svet.cas).then((misto) => {
    if (stav !== 'vyhra' || beh !== onlineBeh) return;
    prepisTextDesky(`${text}      ${textMista(misto)}`);
  });
}

/**
 * Smí už deska reagovat? Po prohře a výhře až za PAUZA_PO_KONCI –
 * hráč v zápalu boje ještě kliká.
 */
function deskaReaguje() {
  return stav === 'pauza' || casKonce >= PAUZA_PO_KONCI;
}

/** Restart bosse (z pauzy i po prohře), po výhře nový běh. */
function hrajZnovu() {
  if (!deskaReaguje()) return;
  schovejDesku();
  if (stav === 'vyhra' || svet.poradi === 0) {
    // U prvního bosse hráč ještě nic neporazil, restart je tedy nový
    // běh s časem od nuly (jinak by se vyplatilo stránku načíst znovu).
    novaHra();
  } else {
    // Znovu TENTÝŽ boss; čas běhu pokračuje.
    zacniBosse(svet.poradi, svet.cas, Math.random, true, zivotyPoRestartu());
  }
  vstup.konecKroku(); // ať stejná klávesa hned nepřeskočí úvod
}

function zpetDoMenu() {
  if (!deskaReaguje()) return;
  schovejDesku();
  ukazMenu();
}

// Deska je jedna pro obě hry; ve hře pro dva tlačítka obslouží coop.js.
pripravDesku({
  pokracovat: () => (stav === 'coop' ? deskaCoop.pokracovat() : pokracuj()),
  znovu: () => (stav === 'coop' ? deskaCoop.znovu() : hrajZnovu()),
  menu: () => (stav === 'coop' ? deskaCoop.menu() : zpetDoMenu()),
  nastaveni: () => otevriNastaveni(undefined, true),
  ne: zrusOtazku,
});

/**
 * Klávesy na desce při pauze a prohře. Esc se nejdřív zeptá, ať hráč
 * omylem nepřijde o rozehraný běh.
 */
function klavesaNaDesce(udalost) {
  if (nastaveniOtevrene()) return; // klávesy patří oknu Nastavení
  if ((stav !== 'pauza' && stav !== 'prohra') || !deskaReaguje() || udalost.repeat) return;
  // Ctrl+R (nové načtení stránky) a podobné zkratky necháme prohlížeči.
  if (udalost.ctrlKey || udalost.metaKey || udalost.altKey) return;
  const klavesa = udalost.code;
  // Je-li tlačítko vybrané Tabem, Enter a mezerník ho zmáčknou samy.
  const naTlacitku = udalost.target instanceof HTMLButtonElement;
  if (ptaSe()) {
    if (klavesa === OVLADANI_DESKY.ne) zrusOtazku();
    else if (klavesa === OVLADANI_DESKY.ano && !naTlacitku) zpetDoMenu();
  } else if (klavesa === OVLADANI_DESKY.menu) {
    zeptejSeNaMenu();
  } else if (klavesa === OVLADANI_DESKY.restart) {
    hrajZnovu();
  } else if (klavesa === OVLADANI_DESKY.pokracovat && stav === 'pauza' && !naTlacitku) {
    pokracuj();
  }
}
window.addEventListener('keydown', klavesaNaDesce);

// --- Vykreslení jednoho snímku ---
// Kreslíme jako malíř: nejdřív pozadí, pak věci vpředu.
// Co se nakreslí později, překryje to, co je pod tím.
function vykresli() {
  // Menu má vlastní obrázek přes celé plátno (menu.js).
  if (stav === 'menu') return;

  // 1) Pozadí – vyplníme celé plátno a tím smažeme minulý snímek.
  ctx.fillStyle = BARVY.pozadi;
  ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);

  // Kamera: scénka porážky může obraz přiblížit. Měníme jen kreslení
  // SVĚTA (ne rozhraní), proto save() teď a restore() před bodem 4.
  // Přiblížení kolem bodu (x, y): posun na bod, zvětšení, posun zpět.
  ctx.save();
  const kamera = scenka !== null ? scenka.kamera : undefined;
  if (kamera !== undefined) {
    ctx.translate(kamera.x, kamera.y);
    ctx.scale(kamera.zoom, kamera.zoom);
    ctx.translate(-kamera.x, -kamera.y);
  }
  // Otřes (dopad obra…): celý svět se o pár px náhodně posune.
  // Otřes může přijít ze světa (útok) nebo ze scénky.
  const otres = Math.max(svet.otres, kamera !== undefined && kamera.otres ? kamera.otres : 0);
  // Když svět stojí (pauza, prohra), obraz se netřese.
  if (otres > 0 && stav !== 'pauza' && stav !== 'prohra') {
    const sila = Math.min(otres, 0.3) * 40; // slábne, jak otřes doznívá
    ctx.translate((Math.random() - 0.5) * sila, (Math.random() - 0.5) * sila);
  }

  // 2) Prostředí arény (les, letiště…) a podlaha.
  vykresliProstredi(ctx, svet);

  // 3) Aréna za hráčem (plošiny, boss), hráč, aréna před hráčem (míčky, bomby).
  vykresliPozadiSveta(ctx, svet);
  svet.boss.vykresliZaHracem(ctx, hrac);
  hrac.vykresli(ctx);
  vykresliPoprediSveta(ctx, svet);
  if (scenka !== null) {
    scenka.vykresli(ctx); // bomba, kouř, jmenovka…
  }
  ctx.restore(); // konec kamery – rozhraní se kreslí bez přiblížení

  // "+1" nad Sahurem po poraženém bossovi. Kreslíme až BEZ kamery,
  // ale na místo, kde Sahura kamera ukazuje (přepočet přes přiblížení),
  // a hlídáme okraje obrazovky – u zdi by se jinak useklo.
  if (uzdraveni !== null && uzdraveni < DELKA_UZDRAVENI) {
    let x = hrac.x + hrac.sirka / 2;
    let y = hrac.y;
    if (kamera !== undefined) {
      x = kamera.x + (x - kamera.x) * kamera.zoom;
      y = kamera.y + (y - kamera.y) * kamera.zoom;
    }
    x = Math.min(Math.max(x, 40), SIRKA_PLATNA - 60);
    vykresliUzdraveni(ctx, x, y, uzdraveni / DELKA_UZDRAVENI, ikonaZivota(hrac));
  }

  // 4) Rozhraní: životy hráče, životy bosse a čas.
  vykresliZivoty(ctx, hrac.zivoty, ikonaZivota(hrac));
  vykresliZivotyBosse(ctx, svet.boss);
  vykresliCas(ctx, svet.cas, obtiznostBehu);
  if (nastaveni.ukazatele === 'ano') vykresliUkazatele(ctx, `${aktualniFps()} FPS`);

  // 5) Přechod mezi bossy: černá, která přibývá a zase ubývá.
  //    Průhlednost 0 → 1 (v půlce) → 0.
  if (stav === 'prechod') {
    const t = casPrechodu / DELKA_PRECHODU; // 0 → 1
    ctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.abs(t * 2 - 1)})`;
    ctx.fillRect(0, 0, SIRKA_PLATNA, VYSKA_PLATNA);
  }
}

// --- Ladění ---
// Zpřístupníme si herní objekty v konzoli prohlížeče (F12 → Console).
// Napíšeš-li tam např. "ladeni.hrac", uvidíš aktuální pozici a rychlost
// Sahura. Hodí se při ladění i při automatickém testování.
// Používáme "get", protože hráč a svět se při novém pokusu mění –
// ladeni.hrac tak vždy vrátí toho aktuálního.
// Jen na vlastním počítači – na webu by šlo v konzoli podvádět.
if (NA_POCITACI) window.ladeni = {
  get hrac() { return hrac; },
  get svet() { return svet; },
  get stav() { return stav; },
  vstup,
  aktualizuj,
  vykresli,
  novaHra,
  zacniBosse,
  // Příští souboj ukáže zase celý úvod (jako po načtení stránky).
  zapomenUvod() { videneUvody.clear(); },
};

// --- Úvodní menu (HTML) ---
const menu = document.getElementById('menu');
const formularHry = document.getElementById('formular-hry');
const poleJmena = document.getElementById('jmeno');
const poleKodu = document.getElementById('kod');
const oknoZebricek = document.getElementById('okno-zebricek');
const seznamZebricku = document.getElementById('seznam-zebricku');
const tlacitkoZpet = document.getElementById('zpet');
const tlacitkaSJmenem = [document.getElementById('tlacitko-sam'), document.getElementById('tlacitko-dva')];
const tlacitkoZalozit = document.getElementById('zalozit');
const tlacitkoPripojit = document.getElementById('pripojit');
const mujKod = document.getElementById('muj-kod');
const kodHry = document.getElementById('kod-hry');
const tlacitkoKopirovat = document.getElementById('kopirovat');
const hlaseni = document.getElementById('hlaseni');

// Obrazovky menu a kam z nich vede šipka zpět.
const OBRAZOVKY = { hlavni: null, hrat: 'hlavni', coop: 'hrat' };
let obrazovka = 'hlavni';

// Odkaz od kamaráda (?kod=ABCDE): po zadání jména se rovnou připojí.
let kodZOdkazu = (new URLSearchParams(window.location.search).get('kod') ?? '').trim().toUpperCase();
if (kodZOdkazu.length !== DELKA_KODU) kodZOdkazu = '';

/** Ukáže menu. (Aréna a hráč musí existovat, i když nejsou vidět.) */
function ukazMenu(kam = 'hlavni') {
  ztichni();
  svet = vytvorArenu();
  hrac = new Hrac(60, UROVEN_PODLAHY - HRAC.vyska);
  scenka = null;
  stav = 'menu';
  poleJmena.value = nactiJmeno();
  menu.hidden = false;
  prepniObrazovku(kam);
}

/** Přepne obrazovku menu (hlavni / hrat / coop). */
function prepniObrazovku(kam) {
  obrazovka = kam;
  for (const jmeno of Object.keys(OBRAZOVKY)) {
    document.getElementById(`obrazovka-${jmeno}`).hidden = jmeno !== kam;
  }
  tlacitkoZpet.hidden = OBRAZOVKY[kam] === null;
  hlidejJmeno();
  if (kam === 'coop') ukazCoopMenu('nic');
  else nakresliMenu({ vlevo: [nastaveni.postava, 1], obtiznost: platnaObtiznost(nastaveni.obtiznost) });
  ukazVolbuObtiznosti(true);
  // Kurzor rovnou tam, kde se píše.
  if (kam === 'hrat' && poleJmena.value.trim() === '') poleJmena.focus();
  else document.activeElement?.blur();
}

/** Bez jména se dál nejde. */
function hlidejJmeno() {
  const bezJmena = poleJmena.value.trim() === '';
  for (const tlacitko of tlacitkaSJmenem) tlacitko.disabled = bezJmena;
}

/**
 * Obrazovka pro dva podle toho, jak je na tom spojení:
 * 'nic' – ještě nic nezačalo, 'zaklada' – čeká se na kamaráda,
 * 'pripojuje' – připojuje se ke kamarádovi.
 * Postavy vedle desky: kdo ještě není ve hře, je poloprůhledný.
 */
let fazeCoop = 'nic'; // poslední fáze obrazovky pro dva (pro překreslení)

function ukazCoopMenu(faze, kod = kodHry.textContent) {
  fazeCoop = faze;
  tlacitkoZalozit.hidden = faze === 'zaklada';
  mujKod.hidden = faze !== 'zaklada';
  kodHry.textContent = kod;
  tlacitkoKopirovat.textContent = preloz('Zkopírovat');
  poleKodu.hidden = faze === 'zaklada';
  tlacitkoPripojit.hidden = faze === 'zaklada';
  tlacitkoZalozit.disabled = faze !== 'nic';
  tlacitkoPripojit.disabled = faze !== 'nic';
  poleKodu.disabled = faze !== 'nic';
  if (faze !== 'nic') hlaseni.textContent = '';
  // Vlevo já (moje postava z Preferencí), vpravo kamarád – poloprůhledný,
  // dokud se nepřipojí (pak už hra začne).
  nakresliMenu({ vlevo: [nastaveni.postava, 1], vpravo: [druhaPostava(nastaveni.postava), 0.35], obtiznost: platnaObtiznost(nastaveni.obtiznost) });
  // Obtížnost volí zakladatel – kdo se připojuje, ji nemění.
  ukazVolbuObtiznosti(faze !== 'pripojuje');
}


/** Je hra připravená začít? Chybí-li klávesa v ovládání, ukáže okno. */
function muzeHrat() {
  ulozJmeno(poleJmena.value);
  if (ovladaniKompletni()) return true;
  otevriNastaveni('ovladani');
  return false;
}

function hrajSam() {
  if (poleJmena.value.trim() === '' || !muzeHrat()) return;
  menu.hidden = true;
  vstup.konecKroku(); // Enter na tlačítku nemá přeskočit úvod bosse
  // Enter by jinak dál "mačkal" tlačítko, které má fokus.
  document.activeElement.blur();
  novaHra();
}

function pripojKKodu(kod) {
  if (kod.length !== DELKA_KODU) {
    hlaseni.textContent = preloz('Kód má 5 znaků');
    return;
  }
  if (!muzeHrat()) return;
  ukazCoopMenu('pripojuje');
  pripojSe(kod, nactiJmeno());
}

// Enter: na obrazovce Hrát = Jeden hráč, na obrazovce pro dva = Připojit.
formularHry.addEventListener('submit', (udalost) => {
  udalost.preventDefault(); // jinak by prohlížeč stránku znovu načetl
  if (obrazovka === 'hrat') hrajSam();
  else if (obrazovka === 'coop' && !poleKodu.disabled) pripojKKodu(poleKodu.value.trim().toUpperCase());
});

document.getElementById('tlacitko-hrat').addEventListener('click', () => prepniObrazovku('hrat'));
poleJmena.addEventListener('input', hlidejJmeno);

document.getElementById('tlacitko-dva').addEventListener('click', () => {
  if (poleJmena.value.trim() === '') return;
  ulozJmeno(poleJmena.value);
  prepniObrazovku('coop');
  hlaseni.textContent = '';
  if (kodZOdkazu !== '') {
    poleKodu.value = kodZOdkazu;
    kodZOdkazu = '';
    pripojKKodu(poleKodu.value);
  }
});

tlacitkoZalozit.addEventListener('click', () => {
  if (!muzeHrat()) return;
  hlaseni.textContent = '';
  const kod = zalozHru(nactiJmeno());
  ukazCoopMenu('zaklada', kod);
});

tlacitkoPripojit.addEventListener('click', () => pripojKKodu(poleKodu.value.trim().toUpperCase()));

// Kopíruje rovnou odkaz: kamarád ho otevře, zadá jméno a je připojený.
tlacitkoKopirovat.addEventListener('click', async () => {
  const odkaz = `${window.location.origin}${window.location.pathname}?kod=${kodHry.textContent}`;
  try {
    await navigator.clipboard.writeText(odkaz);
    tlacitkoKopirovat.textContent = preloz('Zkopírováno');
  } catch {
    tlacitkoKopirovat.textContent = preloz('Nejde');
  }
});

/** Šipka zpět (i Esc): o obrazovku výš, rozjednané spojení se zruší. */
function zpet() {
  const kam = OBRAZOVKY[obrazovka];
  if (kam === null) return;
  zrusCoop();
  prepniObrazovku(kam);
}
tlacitkoZpet.addEventListener('click', zpet);
window.addEventListener('keydown', (udalost) => {
  if (stav !== 'menu' || menu.hidden || udalost.code !== 'Escape') return;
  if (document.querySelector('dialog[open]') !== null) return; // Esc zavírá okno
  if (seznamOtevreny()) {
    zavriSeznam(); // Esc nejdřív zavře rozbalenou obtížnost
    return;
  }
  zpet();
});

/** Přepíše do zvoleného jazyka všechno, co je právě na stránce. */
function zmenJazyk() {
  nastavJazyk(nastaveni.jazyk);
  prekresliObtiznost();
  prekresliOvladani();
  ukazHlasitost();
  tlacitkoKopirovat.textContent = preloz('Zkopírovat');
  hlaseni.textContent = '';
  // Nastavení jde otevřít i z pauzy – pod ním visí deska.
  if (stav === 'pauza') ukazPauzu();
  else if (stav === 'coop') prekresliDeskuCoop();
}
poZmeneNastaveni((klic) => {
  if (klic === 'jazyk') zmenJazyk();
});

// Jiná postava v Preferencích → hned ji ukázat v menu.
poZmeneNastaveni((klic) => {
  if ((klic === 'postava' || klic === 'obtiznost') && stav === 'menu') {
    if (obrazovka === 'coop') ukazCoopMenu(fazeCoop);
    else prepniObrazovku(obrazovka);
  }
});

pripravCoop({
  vstup,
  zacalo() {
    stav = 'coop';
    menu.hidden = true;
    document.activeElement?.blur();
  },
  konec(duvod) {
    // Zpět v menu ukončí spojení samo – tam už je obrazovka přepnutá.
    if (stav !== 'coop' && obrazovka !== 'coop') return;
    poleKodu.value = '';
    ukazMenu('coop');
    hlaseni.textContent = preloz(duvod);
  },
});

document.getElementById('tlacitko-nastaveni').addEventListener('click', () => {
  otevriNastaveni();
});

// Žebříček se otevře na Jednom hráči a obtížnosti zvolené v menu.
const zebricekVolba = { rezim: 'sam', obtiznost: 'normalni' };
const zalozkyZebricku = [...oknoZebricek.querySelectorAll('[data-zebricek-rezim], [data-zebricek-obtiznost]')];
for (const zalozka of zalozkyZebricku) {
  zalozka.addEventListener('click', () => {
    if (zalozka.dataset.zebricekRezim) zebricekVolba.rezim = zalozka.dataset.zebricekRezim;
    else zebricekVolba.obtiznost = zalozka.dataset.zebricekObtiznost;
    ukazZebricek();
  });
}

/** Vyznačí vybrané záložky a načte jejich žebříček. */
function ukazZebricek() {
  for (const zalozka of zalozkyZebricku) {
    const vybrana = zalozka.dataset.zebricekRezim === zebricekVolba.rezim
      || zalozka.dataset.zebricekObtiznost === zebricekVolba.obtiznost;
    zalozka.classList.toggle('vybrana', vybrana);
    zalozka.setAttribute('aria-selected', String(vybrana));
  }
  naplnZebricek(zebricekVolba.rezim, zebricekVolba.obtiznost);
}

document.getElementById('tlacitko-zebricek').addEventListener('click', () => {
  zebricekVolba.rezim = 'sam';
  zebricekVolba.obtiznost = platnaObtiznost(nastaveni.obtiznost);
  ukazZebricek();
  oknoZebricek.showModal();
});

// Křížek zavře okno, ve kterém leží.
for (const tlacitko of document.querySelectorAll('dialog .zavrit')) {
  tlacitko.addEventListener('click', () => tlacitko.closest('dialog').close());
}

let nacitani = 0; // pořadí načítání – pomalá stará odpověď nepřepíše novou

/** Načte jeden žebříček ze serveru a vypíše ho do seznamu v okně. */
async function naplnZebricek(rezim, obtiznost) {
  const toto = ++nacitani;
  // Místo seznamu jen jedna věta (načítá se, chyba, prázdno).
  const napis = (veta) => {
    const radek = document.createElement('li');
    radek.className = 'veta';
    radek.textContent = preloz(veta);
    seznamZebricku.replaceChildren(radek); // zároveň smaže staré řádky
  };
  napis('Načítám…');
  let zebricek;
  try {
    zebricek = await nactiZebricek(rezim, obtiznost);
  } catch {
    if (toto === nacitani) napis('Žebříček se nepodařilo načíst, zkus to za chvíli');
    return;
  }
  if (toto !== nacitani) return; // mezitím přišla jiná záložka
  if (zebricek.length === 0) {
    napis('Zatím nikdo, buď první!');
    return;
  }
  seznamZebricku.replaceChildren();
  for (const zaznam of zebricek) {
    const radek = document.createElement('li');
    // textContent (ne innerHTML): jméno se vypíše jako text, i kdyby
    // v něm byly znaky jako < > – nemůže tak "rozbít" stránku.
    radek.textContent = zaznam.jmeno;
    const cas = document.createElement('span');
    cas.className = 'cas';
    cas.textContent = formatujCas(zaznam.cas);
    radek.append(cas);
    seznamZebricku.append(radek);
  }
}

// --- Start: nejdřív menu ---
pripravOvladani();
pripravNastaveni();
pripravVolbuObtiznosti();
pripravVolbuJazyka();
pripravZvuky();
zmenJazyk(); // uložený jazyk
ukazMenu(kodZOdkazu === '' ? 'hlavni' : 'hrat');
// Kód z odkazu z adresy zmizí, ať se po obnovení stránky nepřipojuje znovu.
if (kodZOdkazu !== '') window.history.replaceState(null, '', window.location.pathname);
spustSmycku((dt) => {
  if (stav === 'coop') {
    krokCoop(dt);
    return;
  }
  zapamatujPolohy(objektySveta(svet, [hrac])); // pro plynulé kreslení
  aktualizuj(dt);
  sledujBoj();
}, (alfa) => {
  if (stav === 'coop') vykresliCoop(ctx, alfa);
  else kresliPlynule(objektySveta(svet, [hrac]), alfa, vykresli);
}, () => Number(nastaveni.limitFps));
