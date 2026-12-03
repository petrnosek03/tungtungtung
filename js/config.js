// =============================================================
// config.js – všechna nastavitelná čísla hry na jednom místě
// =============================================================
// Proč samostatný soubor? Když budeme ladit, jak vysoko Sahur
// skáče nebo jak rychle běhá, nemusíme hledat čísla po celém
// kódu – změníme je tady a projeví se všude.
//
// "export" znamená, že tyto konstanty mohou ostatní soubory
// načíst pomocí "import { ... } from './config.js'".
// =============================================================

// --- Rozměry herního plátna (v pixelech) ---
// Hra se vždy počítá v rozlišení 1280×720 (poměr stran 16:9).
// Na obrazovce se pak plátno pomocí CSS zvětší nebo zmenší,
// ale herní logika o tom vůbec neví – pro ni je svět vždy stejně velký.
export const SIRKA_PLATNA = 1280;
export const VYSKA_PLATNA = 720;

// --- Herní smyčka ---
// Hru aktualizujeme 60× za sekundu, bez ohledu na rychlost monitoru.
// Díky tomu se hra chová stejně na 60Hz i 144Hz monitoru.
export const KROKU_ZA_SEKUNDU = 60;

// --- Fyzika ---
// Jednotky: pixely za sekundu (rychlost) a pixely za sekundu² (zrychlení).
// Silná gravitace + silný odraz = skok stejně vysoký, ale rychlejší
// a "ostřejší". Výška skoku ≈ silaSkoku² / (2 × GRAVITACE),
// doba letu ≈ 2 × silaSkoku / GRAVITACE. (Ve hře vyjde skok o pár
// pixelů nižší, protože se počítá po krocích 1/60 s, ne plynule.)
export const GRAVITACE = 4200;        // jak silně padá vše dolů
export const MAX_RYCHLOST_PADU = 1900; // strop rychlosti pádu, aby postava "neprolétla" podlahou

// --- Svět ---
// Y-ová souřadnice horní hrany podlahy. Pozor: na Canvasu roste osa Y
// SMĚREM DOLŮ, takže 0 je horní okraj a 720 dolní okraj plátna.
export const UROVEN_PODLAHY = 620;

// --- Plošiny ---
export const PLOSINA = {
  tloustka: 18,          // jak tlusté prkno nakreslíme
  dobaPropadavani: 0.25, // jak dlouho (s) po S + W Sahur plošiny ignoruje
};

// --- Hráč (Tung Tung Tung Sahur) ---
export const HRAC = {
  sirka: 50,          // šířka obdélníku (později podle obrázku postavy)
  vyska: 90,          // výška obdélníku
  vyskaSkrcena: 55,   // výška při skrčení (S)
  rychlostChuze: 530, // vodorovná rychlost v px/s
  silaSkoku: 1260,    // počáteční rychlost nahoru → skok ≈ 180 px, let ≈ 0,6 s
  zivoty: 3,
  nezranitelnostPoZasahu: 1.5, // s – ochranná doba po zásahu (bliká)
  odskokPoZasahu: 650,         // px/s – malý poskok nahoru po zásahu
};

// --- Kotoul (pravé tlačítko myši) ---
export const KOTOUL = {
  rychlost: 900,  // px/s – za 0,25 s tedy urazí 225 px
  trvani: 0.25,   // jak dlouho kotoul trvá
  // Nezranitelný je Sahur jen v PRVNÍ části kotoulu. Zbytek kotoulu
  // je "zranitelný dojezd" – kotoul tedy chce správné načasování,
  // nestačí ho jen zmáčknout kdykoli.
  nezranitelnost: 0.15,
  prodleva: 0.35, // pauza po kotoulu, než jde udělat další
};

// --- Baseballový míček (útok) ---
export const MIC = {
  rychlost: 1300,  // px/s
  polomer: 10,     // velikost míčku
  prodleva: 0.2,   // nejkratší čas (s) mezi dvěma výstřely při držení tlačítka
  poskozeni: 1,    // kolik životů ubere bossovi
  // O kolik px pod temenem hlavy míček vyletí. Když je Sahur
  // skrčený, temeno je níž – a tím pádem i míček letí níž.
  odTemene: 30,
};

// --- Boss: Bombardino Crocodilo ---
export const BOMBARDINO = {
  sirka: 220,
  vyska: 100,
  zivoty: 150,
  klidX: 980,              // kde se vznáší mezi útoky (levý horní roh)
  klidY: 50,
  rychlostPresunu: 900,    // px/s – jak rychle přelétá na místo
  pauzaNaZacatku: 1.2,     // s – než zaútočí poprvé
  // Pauza mezi útoky podle "vzteku" (0 = plné životy, 1 = pod 2/3, 2 = pod 1/3).
  // Čím méně životů, tím rychleji útočí – bez viditelných fází.
  pauzaMeziUtoky: [0.7, 0.5, 0.35],
};

// Útok "nálet": přelet horem obrazovky se shazováním bomb.
export const NALET = {
  vyska: 30,            // y letadla při přeletu
  rychlost: 1200,       // px/s
  // px mezi bombami. Musí být víc než šířka výbuchu + šířka Sahura
  // (170 + 50), jinak mezi výbuchy nezbude mezera, kam uhnout.
  rozestupBomb: 250,
  // O kolik px se rozestup zmenší s každým stupněm vzteku. Teď 0:
  // test ukázal, že s velkými rychlými bombami i malé zúžení
  // rozestupu dělá z některých míst nepřežitelnou past. Vztek se proto
  // projevuje jen kratšími pauzami mezi útoky (BOMBARDINO.pauzaMeziUtoky).
  zuzeniRozestupu: 0,
};

export const BOMBA = {
  polomer: 32,
  pocatecniRychlost: 1200, // px/s – bomba je "vystřelená" dolů, nejen puštěná
  gravitace: 9000,         // mnohem silnější než u Sahura → dopadne asi za 0,2 s
  maxRychlost: 3600,
  sirkaVybuchu: 170,
  vyskaVybuchu: 130,
  trvaniVybuchu: 0.25,    // s – jak dlouho výbuch zraňuje
};

// --- Ovládání ---
// Používáme "kódy kláves" (KeyW, KeyA…), ne znaky ("w", "a").
// Kód označuje FYZICKOU klávesu, takže ovládání funguje stejně
// na české i anglické klávesnici a nevadí ani zapnutý Caps Lock.
// Tlačítka myši si pojmenováváme sami (viz vstup.js).
export const OVLADANI = {
  vlevo: 'KeyA',
  vpravo: 'KeyD',
  skok: 'KeyW',
  skrceni: 'KeyS',      // skrčení; na plošině S + W = seskok
  utok: 'MysLeva',      // úder pálkou do míčku (lze držet)
  kotoul: 'MysPrava',   // kotoul s nezranitelností
};

// --- Barvy (dočasné, než budeme mít grafiku) ---
// Sépiové tóny už teď, ať si zvykáme na atmosféru starého filmu.
export const BARVY = {
  pozadi: '#e8d9b5',
  podlaha: '#6b4a2b',
  plosina: '#a8763e',
  mic: '#fbf6e9',
  svyMicku: '#a3261b',
  srdce: '#a3261b',
  bombardino: '#6f7f4a',        // olivová – vojenské letadlo
  bombardinoTmave: '#4a5732',
  bombardinoZasah: '#e9edd9',   // krátké probliknutí při zásahu
  zuby: '#fbf6e9',
  bomba: '#2b2b2b',
  vybuch: '#e8892b',
  vybuchStred: '#f6d365',
  stin: 'rgba(43, 26, 14, 0.35)',
  zivotyBosse: '#a3261b',
  hrac: '#8a5a2e',
  hracObrys: '#2b1a0e',
  hracKotoul: '#d9a066',
  text: '#2b1a0e',
};
