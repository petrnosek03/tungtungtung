// =============================================================
// zvuky-sahura.js – recepty na zvuky Sahura a společné zvuky
// =============================================================
// Sahur je schválně skoro potichu: kroky, skok ani odpaly nezní,
// aby byla slyšet varování bossů. Co recept znamená: syntezator.js.
// =============================================================

/** Úder do dutého špalku ("tung"). */
function tung(start, vyska) {
  return [
    { start, delka: 0.26, vyska: [vyska * 1.25, vyska, vyska], utlum: 3 },
    { start, delka: 0.09, vyska: vyska * 2.7, utlum: 3, sila: 0.45 },
    { start, delka: 0.02, filtr: 2500, utlum: 2, sila: 0.6 }, // ťuknutí pálky
  ];
}

export const ZVUKY_SAHURA = {
  tung: { hlasitost: 0.6, vrstvy: tung(0, 300) },
  // Cappuccino chytil katanu (oslava po porážce bosse): krátké kovové cinknutí.
  cink: {
    hlasitost: 0.35,
    vrstvy: [
      { delka: 0.22, vyska: 2350, tvar: 'trojuhelnik', utlum: 3 },
      { delka: 0.14, vyska: 3520, utlum: 3, sila: 0.4 },
      { delka: 0.015, filtr: 6000, utlum: 2, sila: 0.4 },
    ],
  },
  // Začátek souboje. Musí skončit dřív, než boss poprvé zaútočí (0,6 s).
  tungTungTung: { hlasitost: 0.6, vrstvy: [...tung(0, 270), ...tung(0.16, 270), ...tung(0.32, 340)] },

  // Sahur dostal zásah – nejvýraznější zvuk ve hře.
  zasah: {
    hlasitost: 0.95,
    vrstvy: [
      { delka: 0.07, filtr: 3500, utlum: 2, sila: 1.2 },
      { delka: 0.38, vyska: [620, 240, 110], tvar: 'ctverec', filtr: 2200, utlum: 1.5 },
      { delka: 0.3, vyska: [170, 70], tvar: 'trojuhelnik', utlum: 2, zkresleni: 2 },
    ],
  },
  kotoul: {
    hlasitost: 0.2,
    vrstvy: [{ delka: 0.2, filtr: [500, 1500, 600], pasmo: true, nabeh: 0.06 }],
  },
  // Míček trefil bosse. Zní každou sekundu, proto tiše a krátce.
  trefa: {
    hlasitost: 0.2,
    vrstvy: [
      { delka: 0.07, vyska: [520, 330], tvar: 'trojuhelnik', utlum: 3 },
      { delka: 0.02, filtr: 3000, utlum: 2, sila: 0.5 },
    ],
  },
  sebrani: {
    hlasitost: 0.28,
    vrstvy: [
      { delka: 0.1, vyska: 660, tvar: 'trojuhelnik' },
      { start: 0.08, delka: 0.1, vyska: 880, tvar: 'trojuhelnik' },
      { start: 0.16, delka: 0.25, vyska: 1320, tvar: 'trojuhelnik', utlum: 2 },
    ],
  },
  // Položené mýdlo, vylité mléko.
  pouziti: {
    hlasitost: 0.35,
    vrstvy: [{ delka: 0.14, vyska: [300, 750], utlum: 1.5 }],
  },
  raketa: {
    hlasitost: 0.5,
    vrstvy: [
      { delka: 0.5, filtr: [700, 3500, 1500], nabeh: 0.02, utlum: 1.5, zkresleni: 2 },
      { delka: 0.15, vyska: [220, 80], tvar: 'trojuhelnik', utlum: 2 },
    ],
  },

  // Boss se rozzuřil – společné pro všechny tři.
  zurivost: {
    hlasitost: 0.8,
    vrstvy: [
      { delka: 0.9, vyska: [110, 190, 150, 80], tvar: 'pila', chveni: [28, 0.12], filtr: [700, 1800, 500], nabeh: 0.06, zkresleni: 3 },
      { delka: 0.9, filtr: [500, 1300, 400], pasmo: true, nabeh: 0.08, sila: 0.7 },
    ],
  },
};
