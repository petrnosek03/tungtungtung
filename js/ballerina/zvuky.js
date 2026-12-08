// =============================================================
// zvuky.js – recepty na zvuky Balleriny
// =============================================================
// Stejná pravidla jako u ostatních bossů: jeden zvuk = jedna jasná věc.
//   vysoký tón = skrčit se,
//   hluboký tón = skočit,
//   drnčivý tón = kotoul.
// Hraje jí orchestr (tón 'pila' s filtrem zní jako smyčec) a k tomu
// cinká porcelán. Varování jsou stejně dlouhá jako ta na obrazovce
// (config.js). Co recept znamená: syntezator.js.
// =============================================================

/** Cinknutí porcelánu. */
function cink(start, vyska, sila = 1) {
  return { start, delka: 0.16, vyska, tvar: 'trojuhelnik', utlum: 3, sila };
}

/** Brnknutí o strunu. */
function brnk(start, vyska) {
  return { start, delka: 0.22, vyska, tvar: 'pila', filtr: [vyska * 6, vyska * 2], utlum: 2 };
}

export const ZVUKY_BALLERINY = {
  // Úvod: přitančí (0,9 s) za zvuku harfy.
  prichodBaletky: {
    hlasitost: 0.4,
    vrstvy: [brnk(0, 262), brnk(0.14, 330), brnk(0.28, 392), brnk(0.42, 523), brnk(0.56, 659), brnk(0.7, 784)],
  },

  // --- Stuha: třpyt sílí (0,42 s) a pípne, když pás bíle blikne → kotoul ---
  stuhaVarovani: {
    hlasitost: 0.32,
    vrstvy: [
      { delka: 0.42, vyska: [420, 840], tvar: 'ctverec', chveni: [24, 0.12], filtr: 2400, nabeh: 0.25, utlum: 0, sila: 0.7 },
      { start: 0.32, delka: 0.09, vyska: 1400, tvar: 'ctverec', filtr: 3500, utlum: 0.5 },
    ],
  },
  svihStuhy: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.16, filtr: [7000, 1200], utlum: 3, zkresleni: 2 }],
  },

  // --- Talířky: zvoní čím dál výš (0,55 s), pak talíř proletí a rozbije se ---
  talirMireni: {
    hlasitost: 0.3,
    vrstvy: [{ delka: 0.55, vyska: [700, 1500], tvar: 'pila', filtr: 3200, nabeh: 0.3, utlum: 0 }],
  },
  roztristeni: {
    hlasitost: 0.45,
    vrstvy: [
      { delka: 0.3, filtr: [9000, 3000], utlum: 3, zkresleni: 2 },
      cink(0, 2300), cink(0.05, 3100, 0.8), cink(0.11, 2700, 0.6),
    ],
  },
  // Čas se zastaví (asi 0,32 s): všechno se stáhne dolů → najít mezeru.
  zpomaleni: {
    hlasitost: 0.38,
    vrstvy: [{ delka: 0.32, vyska: [520, 130], tvar: 'pila', filtr: [2200, 700], nabeh: 0.01, utlum: 0.2 }],
  },
  // Čas se rozběhne: střepy 0,45 s padají a pak se vysypou na parket.
  strepyPadaji: {
    hlasitost: 0.28,
    vrstvy: [
      { delka: 0.45, vyska: [2100, 900], tvar: 'trojuhelnik', nabeh: 0.08, utlum: 0.2, sila: 0.4 },
      { start: 0.45, delka: 0.28, filtr: [8000, 3000], utlum: 2, sila: 0.8 },
      cink(0.46, 2500), cink(0.53, 3200), cink(0.61, 2800),
    ],
  },

  // --- Noty: orchestr naladí (0,4 s); každá nota zazní, když vyletí ---
  notyGesto: {
    hlasitost: 0.42,
    vrstvy: [220, 330, 440].map((vyska) => (
      { delka: 0.4, vyska, tvar: 'pila', chveni: [6, 0.01], filtr: 1800, nabeh: 0.15, utlum: 0.3 }
    )),
  },
  notaNizka: {  // skočit
    hlasitost: 0.6,
    vrstvy: [{ delka: 0.26, vyska: 175, tvar: 'pila', filtr: 1500, nabeh: 0.01, utlum: 1 }],
  },
  notaVysoka: { // skrčit
    hlasitost: 0.28,
    vrstvy: [{ delka: 0.2, vyska: 1050, tvar: 'pila', filtr: 3500, nabeh: 0.01, utlum: 1 }],
  },
  notaVelka: {  // kotoul
    hlasitost: 0.3,
    vrstvy: [{ delka: 0.36, vyska: 480, tvar: 'ctverec', chveni: [24, 0.2], filtr: 3000, nabeh: 0.01, utlum: 0.3 }],
  },

  // --- Grand jeté: podřep (0,28 s) a let (0,65 s); tón letí s ní a končí dopadem ---
  jete: {
    hlasitost: 0.3,
    vrstvy: [{ delka: 0.93, vyska: [300, 620, 980, 520], tvar: 'pila', chveni: [7, 0.02], filtr: 2600, nabeh: 0.06, utlum: 0.1 }],
  },
  dopadSpicky: {
    hlasitost: 0.55,
    vrstvy: [
      { delka: 0.25, vyska: [220, 65], tvar: 'trojuhelnik', utlum: 2, zkresleni: 3 },
      { delka: 0.15, filtr: [2800, 500], utlum: 2, zkresleni: 2, sila: 0.7 },
    ],
  },
  // Vlna po parketu → skočit.
  vlnaParketu: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.45, vyska: [230, 130], tvar: 'pila', filtr: [1800, 600], nabeh: 0.02, utlum: 0.7, zkresleni: 2 }],
  },

  // --- Valčík: raz-dva-tři, na konci každé doby vzplanou prkna ---
  valcikUvod: { hlasitost: 0.4, vrstvy: [brnk(0, 392), brnk(0.2, 494)] },
  valcikRaz: { hlasitost: 0.6, vrstvy: [brnk(0, 196)] },
  valcikDvaTri: { hlasitost: 0.4, vrstvy: [brnk(0, 494), brnk(0, 587)] },
  plameny: {
    hlasitost: 0.42,
    vrstvy: [{ delka: 0.28, filtr: [700, 2800, 500], nabeh: 0.03, utlum: 1, zkresleni: 3 }],
  },

  // --- Pěna: bubliny vyletí; každá zapíská, než vyrazí (0,27 s) ---
  bublinaVen: {
    hlasitost: 0.35,
    vrstvy: [{ delka: 0.08, vyska: [240, 480], tvar: 'trojuhelnik', utlum: 1.5 }],
  },
  bublinaMiri: {
    hlasitost: 0.28,
    vrstvy: [{ delka: 0.27, vyska: [650, 1300], tvar: 'trojuhelnik', chveni: [30, 0.08], nabeh: 0.02, utlum: 0.2 }],
  },
  bublinaPraskla: {
    hlasitost: 0.28,
    vrstvy: [{ delka: 0.08, filtr: [5000, 1500], utlum: 3 }],
  },

  // --- Káva: 0,9 s naléhavě stoupá → nahoru na kostky! ---
  kavaVarovani: {
    hlasitost: 0.42,
    vrstvy: [
      { delka: 0.9, vyska: [170, 560], tvar: 'pila', chveni: [9, 0.06], filtr: [900, 2400], nabeh: 0.1, utlum: 0 },
      { delka: 0.9, filtr: [300, 1500], nabeh: 0.8, utlum: 0, sila: 0.6 },
    ],
  },
  // Káva se lije. Opakuje se, dokud hladina stoupá (kava.js).
  liti: {
    hlasitost: 0.2,
    vrstvy: [{ delka: 0.7, filtr: [700, 1300, 700], nabeh: 0.2, utlum: 0.6 }],
  },
  kavaOdtece: {
    hlasitost: 0.32,
    vrstvy: [{ delka: 0.7, filtr: [2000, 250], nabeh: 0.05, utlum: 0.8 }],
  },
  // Po mléku se jí motá hlava.
  motaniHlavy: {
    hlasitost: 0.28,
    vrstvy: [{ delka: 1.1, vyska: [760, 330], tvar: 'pila', chveni: [5, 0.16], filtr: 2000, nabeh: 0.03, utlum: 0.5 }],
  },

  // --- Porážka: povzdechne si (0,9 s), šálek řinčí (1,3 s), padá (0,6 s) ---
  povzdech: {
    hlasitost: 0.34,
    vrstvy: [{ delka: 0.85, vyska: [620, 820, 560, 330], tvar: 'pila', chveni: [7, 0.04], filtr: [1400, 2400, 900], nabeh: 0.06, utlum: 0.5 }],
  },
  rinceni: {
    hlasitost: 0.26,
    // Cinkne vždycky, když se překývne na druhou stranu.
    vrstvy: [0.13, 0.39, 0.65, 0.91, 1.17].flatMap((start) => [cink(start, 2100), cink(start + 0.05, 2500, 0.7)]),
  },
  padBaletky: {
    hlasitost: 0.28,
    vrstvy: [{ delka: 0.6, vyska: [1000, 260], tvar: 'pila', filtr: 2400, nabeh: 0.15, utlum: 0 }],
  },
  dopadBaletky: {
    hlasitost: 0.7,
    vrstvy: [
      { delka: 0.5, vyska: [180, 42], tvar: 'trojuhelnik', utlum: 2, zkresleni: 3 },
      { delka: 0.6, filtr: [6000, 900, 300], utlum: 2, zkresleni: 3 },
      cink(0.04, 2300), cink(0.12, 2900, 0.7),
    ],
  },
};
