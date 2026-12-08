// =============================================================
// zvuky.js – recepty na zvuky Bombardira
// =============================================================
// Každé varování zní jinak, ať ho hráč pozná i bez koukání:
//   vysoký zvuk = nebezpečí jde vysoko nebo shora,
//   hluboký zvuk = jde nízko po zemi → skočit.
// Varování jsou stejně dlouhá jako ta na obrazovce (config.js).
// Co recept znamená: syntezator.js.
// =============================================================

/** Dvě krátká pípnutí (svítí jedna hlaveň kulometu). */
function dvojitePipnuti(vyska, tvar, filtr) {
  return [0, 0.13].map((start) => ({ start, delka: 0.09, vyska, tvar, filtr, utlum: 0.7 }));
}

export const ZVUKY_BOMBARDIRA = {
  // Průlet letadla (úvod, přehození při kulometu).
  prulet: {
    hlasitost: 0.4,
    vrstvy: [
      { delka: 0.8, vyska: [95, 150, 85], tvar: 'pila', chveni: [38, 0.06], filtr: [500, 1600, 400], nabeh: 0.3, zkresleni: 2 },
      { delka: 0.8, filtr: [400, 1500, 400], pasmo: true, nabeh: 0.3, sila: 0.8 },
    ],
  },

  // --- Nálet: siréna, pak hvízdání a výbuch každé bomby ---
  sirena: {
    hlasitost: 0.34,
    vrstvy: [
      { delka: 0.6, vyska: [420, 860, 860, 560], tvar: 'pila', filtr: 2400, nabeh: 0.03, utlum: 0.5 },
      { delka: 0.6, vyska: [424, 868, 868, 565], tvar: 'ctverec', filtr: 1800, nabeh: 0.03, utlum: 0.5, sila: 0.5 },
    ],
  },
  // 0,3 s svítí značka a 0,2 s bomba padá – hvízdnutí končí výbuchem.
  hvizd: {
    hlasitost: 0.1,
    vrstvy: [{ delka: 0.5, vyska: [2300, 1900, 900], nabeh: 0.12, utlum: 0.3 }],
  },
  vybuch: {
    hlasitost: 0.5,
    vrstvy: [
      { delka: 0.5, filtr: [3500, 700, 200], utlum: 2, zkresleni: 3 },
      { delka: 0.35, vyska: [150, 48], tvar: 'trojuhelnik', utlum: 2, zkresleni: 2 },
    ],
  },

  // --- Kulomet: podle varování jde poznat, co přijde ---
  hlavenVysoko: { hlasitost: 0.24, vrstvy: dvojitePipnuti(1250, 'ctverec', 3500) }, // skrčit
  hlavenNizko: { hlasitost: 0.65, vrstvy: dvojitePipnuti(230, 'pila', 1500) },       // skočit
  // Obě hlavně: dlouhé drnčení místo dvou pípnutí → kotoul.
  hlavenStena: {
    hlasitost: 0.32,
    vrstvy: [{ delka: 0.3, vyska: [480, 960], tvar: 'ctverec', chveni: [24, 0.2], filtr: 3000, utlum: 0.2 }],
  },
  vystrel: {
    hlasitost: 0.24,
    vrstvy: [
      { delka: 0.07, filtr: [4000, 900], utlum: 3 },
      { delka: 0.06, vyska: [260, 90], tvar: 'trojuhelnik', utlum: 2, sila: 0.7 },
    ],
  },
  // Stěna nebo věnec kulek najednou.
  salva: {
    hlasitost: 0.42,
    vrstvy: [
      { delka: 0.22, filtr: [4500, 600], utlum: 3, zkresleni: 2 },
      { delka: 0.18, vyska: [240, 65], tvar: 'trojuhelnik', utlum: 2 },
    ],
  },

  // --- Střemhlav: zavrčí, když začne mířit, a zakvílí, když padá ---
  mireni: {
    hlasitost: 0.4,
    vrstvy: [{ delka: 0.35, vyska: [170, 330], tvar: 'pila', chveni: [32, 0.05], filtr: [700, 1500], nabeh: 0.05, utlum: 0.4 }],
  },
  // Od zámku po dopad uběhne asi 0,28 s.
  kvileni: {
    hlasitost: 0.38,
    vrstvy: [
      { delka: 0.29, vyska: [700, 1700], tvar: 'pila', filtr: 3800, nabeh: 0.01, utlum: 0 },
      { delka: 0.29, vyska: [707, 1730], tvar: 'ctverec', filtr: 2600, nabeh: 0.01, utlum: 0, sila: 0.5 },
    ],
  },
  dopad: {
    hlasitost: 0.65,
    vrstvy: [
      { delka: 0.4, vyska: [190, 42], tvar: 'trojuhelnik', utlum: 2, zkresleni: 3 },
      { delka: 0.3, filtr: [2500, 400], utlum: 2, zkresleni: 3, sila: 1.2 },
    ],
  },
  // Rázové vlny v zuřivosti: 0,3 s se chystají, pak vyrazí → skočit.
  razovaVlna: {
    hlasitost: 0.45,
    vrstvy: [{ delka: 0.55, vyska: [130, 260, 150], tvar: 'pila', filtr: [500, 1800, 500], nabeh: 0.28, utlum: 0.6, zkresleni: 2 }],
  },

  // --- Mláďata ---
  plivnuti: {
    hlasitost: 0.35,
    vrstvy: [
      { delka: 0.12, vyska: [180, 520], utlum: 1.5 },
      { delka: 0.05, filtr: 1800, utlum: 2, sila: 0.5 },
    ],
  },
  // Skočí obloukem: zvedne hlavu a pískne nahoru → uhnout.
  mladeOblouk: {
    hlasitost: 0.26,
    vrstvy: [{ delka: 0.22, vyska: [800, 1700], tvar: 'trojuhelnik', chveni: [30, 0.06], utlum: 0.5 }],
  },
  // Vyrazí rovně: přilehne a zavrčí → skočit.
  mladeVypad: {
    hlasitost: 0.5,
    vrstvy: [{ delka: 0.24, vyska: [260, 170], tvar: 'pila', chveni: [45, 0.12], filtr: 1300, utlum: 0.4 }],
  },

  // --- Smrtící rotace: svist sílí celou otočku (0,43 s), pak salva ---
  otocka: {
    hlasitost: 0.42,
    vrstvy: [
      { delka: 0.43, filtr: [500, 3000], pasmo: true, nabeh: 0.35, utlum: 0 },
      { delka: 0.43, vyska: [220, 660], tvar: 'trojuhelnik', chveni: [16, 0.15], nabeh: 0.3, utlum: 0, sila: 0.6 },
    ],
  },

  // --- Sestřelení a konec ---
  // Vývrtka po porážce trvá 1,7 s.
  vyvrtka: {
    hlasitost: 0.4,
    vrstvy: [
      { delka: 1.7, vyska: [1100, 750, 260], tvar: 'pila', chveni: [2.4, 0.12], filtr: 2200, nabeh: 0.15, utlum: 0.1 },
      { delka: 1.7, filtr: [600, 1200], pasmo: true, nabeh: 0.5, utlum: 0, sila: 0.4 },
    ],
  },
  velkyVybuch: {
    hlasitost: 0.75,
    vrstvy: [
      { delka: 1.4, filtr: [5000, 900, 250, 120], utlum: 2, zkresleni: 4 },
      { delka: 0.9, vyska: [160, 35], tvar: 'trojuhelnik', utlum: 2, zkresleni: 3 },
    ],
  },
};
