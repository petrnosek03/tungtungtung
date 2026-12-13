// =============================================================
// plynulost.js – plynulý pohyb i na rychlých monitorech
// =============================================================
// Hra se posouvá 60× za sekundu (smycka.js), monitor ale kreslí
// třeba 144× nebo 240×. Bez tohohle souboru by se stejný obrázek
// ukázal několikrát po sobě a pohyb by vypadal jako 60 FPS.
//
// Proto si před každým krokem hry zapamatujeme, kde co bylo, a při
// kreslení postavy, bosse a střely posuneme na místo MEZI minulým
// a současným krokem ("interpolace"). Po nakreslení je hned vrátíme
// – logika hry (fyzika, zásahy, coop) se tím vůbec nemění.
// =============================================================

/** Objekt → kde byl před posledním krokem ({x, y}). */
const predchozi = new WeakMap();

/** Větší skok (teleport, nový pokus) se nedopočítává – jen by se mihl. */
const MAX_SKOK = 120; // px za jeden krok

/** Všechno, co se v aréně hýbe a kreslí se podle x a y. */
export function objektySveta(svet, hraci) {
  const objekty = [...hraci, svet.boss, ...svet.plosiny, ...svet.micky, ...svet.strelyBosse];
  if (svet.predmet !== null) objekty.push(svet.predmet);
  if (svet.mydlo !== null) objekty.push(svet.mydlo);
  return objekty;
}

/** Zapamatuje si polohy. Volá se před každým krokem hry. */
export function zapamatujPolohy(objekty) {
  for (const objekt of objekty) {
    if (Number.isFinite(objekt.x) && Number.isFinite(objekt.y)) predchozi.set(objekt, { x: objekt.x, y: objekt.y });
  }
}

/**
 * Nakreslí scénu s objekty posunutými mezi minulou a současnou polohu.
 * @param {object[]} objekty
 * @param {number} alfa – 0 = minulý krok, 1 = současný
 * @param {function():void} kresli – nakreslí celou scénu
 */
export function kresliPlynule(objekty, alfa, kresli) {
  const vratit = [];
  if (alfa < 1) {
    for (const objekt of objekty) {
      const minule = predchozi.get(objekt);
      if (minule === undefined) continue; // nový objekt – ještě nemá kam
      const dx = objekt.x - minule.x;
      const dy = objekt.y - minule.y;
      if ((dx === 0 && dy === 0) || Math.abs(dx) > MAX_SKOK || Math.abs(dy) > MAX_SKOK) continue;
      vratit.push([objekt, objekt.x, objekt.y]);
      objekt.x = minule.x + dx * alfa;
      objekt.y = minule.y + dy * alfa;
    }
  }
  try {
    kresli();
  } finally {
    // Skutečné polohy zpátky, ať logika hry počítá s pravými čísly.
    for (const [objekt, x, y] of vratit) {
      objekt.x = x;
      objekt.y = y;
    }
  }
}
