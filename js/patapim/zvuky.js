// =============================================================
// zvuky.js – recepty na zvuky Patapima
// =============================================================
// Stejná pravidla jako u Bombardira: jeden zvuk = jedna jasná věc.
//   vysoký zvuk = nebezpečí padá shora,
//   hluboký zvuk = jde po zemi → skočit.
// Varování jsou stejně dlouhá jako ta na obrazovce (config.js).
// Co recept znamená: syntezator.js.
// =============================================================

/** Rána: hluboký úder a k němu krátký šum. */
function rana(start, delka, vyska, filtr) {
  return [
    { start, delka, vyska, tvar: 'trojuhelnik', utlum: 2, zkresleni: 3 },
    { start, delka: delka * 0.75, filtr, utlum: 2, zkresleni: 3 },
  ];
}

/** Zavrčení "brr". */
function brr(start) {
  return { start, delka: 0.27, vyska: [125, 105], tvar: 'pila', chveni: [24, 0.25], filtr: 1300, nabeh: 0.03, utlum: 0.4, zkresleni: 2 };
}

export const ZVUKY_PATAPIMA = {
  // Úvod: "brr, brr" a tři údery "pa-ta-pim".
  jmenoPatapima: {
    hlasitost: 0.55,
    vrstvy: [
      brr(0), brr(0.33),
      ...rana(0.7, 0.14, [260, 170], 1500),
      ...rana(0.86, 0.14, [260, 170], 1500),
      ...rana(1.02, 0.28, [380, 240], 2200),
    ],
  },

  // --- Seskok: odrazí se, shora zakvílí, rána ---
  vyskok: {
    hlasitost: 0.4,
    vrstvy: [{ delka: 0.3, filtr: [500, 2200], pasmo: true, nabeh: 0.03, utlum: 1 }],
  },
  // Stín ztmavl (0,21 s) a obr padá (asi 0,1 s) – kvílení končí ránou.
  padShora: {
    hlasitost: 0.32,
    vrstvy: [
      { delka: 0.32, vyska: [1300, 600], tvar: 'pila', filtr: 3200, nabeh: 0.02, utlum: 0 },
      { delka: 0.32, vyska: [1313, 607], tvar: 'ctverec', filtr: 2400, nabeh: 0.02, utlum: 0, sila: 0.5 },
    ],
  },
  dopadObra: { hlasitost: 0.65, vrstvy: rana(0, 0.45, [150, 38], [2000, 300]) },
  // Vlny z hlíny v zuřivosti: 0,3 s se chystají, pak vyrazí → skočit.
  hlinenaVlna: {
    hlasitost: 0.45,
    vrstvy: [{ delka: 0.6, vyska: [100, 210, 120], tvar: 'pila', filtr: [500, 1600, 500], nabeh: 0.28, utlum: 0.6, zkresleni: 2 }],
  },

  // --- Přeběh: odfrkne si jako býk a dupe ---
  odfrknuti: {
    hlasitost: 0.5,
    vrstvy: [
      { delka: 0.24, filtr: [1800, 800], pasmo: true, nabeh: 0.02 },
      { delka: 0.24, vyska: [130, 80], tvar: 'pila', chveni: [35, 0.15], filtr: 1100, nabeh: 0.02, sila: 0.6 },
    ],
  },
  krok: { hlasitost: 0.45, vrstvy: rana(0, 0.16, [190, 75], [1800, 400]) },
  naraz: { hlasitost: 0.65, vrstvy: rana(0, 0.4, [210, 45], [3500, 500]) },

  // --- Brek: třikrát vzlykne (0,8 s), pak s každou vlnou slz zabrečí ---
  natahovani: {
    hlasitost: 0.4,
    vrstvy: [0, 0.27, 0.54].map((start, i) => (
      { start, delka: 0.18, vyska: [230 + i * 40, 300 + i * 50], tvar: 'pila', filtr: 1300, nabeh: 0.03, utlum: 0.6 }
    )),
  },
  breceni: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.64, vyska: [330, 560, 500, 300], tvar: 'pila', chveni: [8, 0.06], filtr: [800, 2200, 900], nabeh: 0.04, utlum: 0.5 }],
  },

  // --- Šišky: rána do kmene, hvízdání shora, klepnutí o zem ---
  uderDoStromu: { hlasitost: 0.55, vrstvy: rana(0, 0.3, [230, 160], 1800) },
  // Šišky padají 0,58 s.
  siskyPadaji: {
    hlasitost: 0.12,
    vrstvy: [{ delka: 0.57, vyska: [1900, 1600, 800], tvar: 'trojuhelnik', nabeh: 0.12, utlum: 0.3 }],
  },
  siskyDopad: {
    hlasitost: 0.4,
    vrstvy: [...rana(0, 0.08, [480, 300], 2500), ...rana(0.07, 0.08, [400, 260], 2500)],
  },

  // --- Kořeny: dupne, zem drnčí čím dál víc (0,5 s), vyrazí kořen ---
  dupnuti: { hlasitost: 0.6, vrstvy: rana(0, 0.28, [170, 50], [2000, 350]) },
  praskani: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.5, vyska: [90, 200], tvar: 'pila', chveni: [30, 0.3], filtr: [1000, 2600], nabeh: 0.3, utlum: 0, zkresleni: 2 }],
  },
  koren: { hlasitost: 0.42, vrstvy: rana(0, 0.2, [320, 90], [4000, 600]) },

  // --- Kámen: zavrčí (0,3 s) a kopne; podle zvuku jde poznat, co kámen dělá ---
  naprah: {
    hlasitost: 0.5,
    vrstvy: [{ delka: 0.29, vyska: [120, 240], tvar: 'pila', chveni: [32, 0.05], filtr: [600, 1500], nabeh: 0.04, utlum: 0.2 }],
  },
  // Kutálí se po zemi: dlouhé hluboké drnčení → skočit.
  kutaleni: {
    hlasitost: 0.5,
    vrstvy: [{ delka: 0.7, vyska: [130, 100], tvar: 'pila', chveni: [11, 0.25], filtr: 1800, nabeh: 0.01, utlum: 0.7, zkresleni: 3 }],
  },
  // Skáče: krátká rána při každém odrazu → nestát, kam dopadne.
  odskok: { hlasitost: 0.5, vrstvy: rana(0, 0.15, [340, 130], [2500, 600]) },

  // --- Povodeň: hukot sílí 0,7 s, pak se přižene voda ---
  hukot: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.75, filtr: [250, 1800], nabeh: 0.65, utlum: 0, zkresleni: 2 }],
  },
  voda: {
    hlasitost: 0.36,
    vrstvy: [{ delka: 1.35, filtr: [3000, 1100, 350], nabeh: 0.04, utlum: 1, zkresleni: 2 }],
  },
  // Míček se odrazil od vodní bubliny – obr teď nejde zranit.
  bublina: {
    hlasitost: 0.25,
    vrstvy: [{ delka: 0.12, filtr: [1800, 500], pasmo: true, utlum: 2 }],
  },

  // --- Mýdlo a porážka ---
  // Zařve "uáá".
  uklouznuti: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.5, vyska: [200, 480, 170], tvar: 'pila', chveni: [14, 0.05], filtr: [800, 2200, 700], nabeh: 0.03, utlum: 0.4 }],
  },
  // Padá jako strom: 0,7 s vrže čím dál rychleji.
  vrzani: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.7, vyska: [30, 50, 130], tvar: 'pila', filtr: [2500, 3500], nabeh: 0.05, utlum: 0, zkresleni: 2 }],
  },
  velkyDopad: { hlasitost: 0.75, vrstvy: rana(0, 1.1, [150, 34], [4000, 700, 200]) },
};
