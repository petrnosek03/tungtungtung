// =============================================================
// syntezator.js – vyrobí zvuk výpočtem, bez zvukových souborů
// =============================================================
// Zvuk v počítači je dlouhá řada čísel od -1 do 1: kde má být zrovna
// membrána reproduktoru. Těch čísel je 44 100 na každou sekundu.
// Tady je spočítáme podle "receptu".
//
// Recept má jednu nebo víc VRSTEV, které se sečtou. Vrstva je buď
//   tón  (má "vyska" v Hz – čím víc, tím vyšší zvuk), nebo
//   šum  (nemá výšku; hodí se na výbuchy, vítr a rány).
//
// Co jde u vrstvy nastavit (stačí to, co je potřeba):
//   delka      s – jak dlouho zní
//   start      s – o kolik později než začátek zvuku (jinak 0)
//   sila       jak je hlasitá proti ostatním vrstvám (jinak 1)
//   nabeh      s – za jak dlouho zesílí na plno
//   utlum      jak rychle slábne: 0 = drží, 1 = rovnoměrně, 3 = rána
//   vyska      číslo, nebo seznam výšek, kterými plynule projede
//   tvar       barva tónu: 'sinus' (čistý), 'trojuhelnik', 'ctverec'
//              nebo 'pila' (ostrý)
//   chveni     [kolikrát za sekundu, o jaký díl výšky]
//   filtr      Hz (číslo nebo seznam) – vyšší zvuky utlumí
//   pasmo      true = filtr nechá jen okolí té výšky
//   zkresleni  víc než 1 = drsnější a plnější
// =============================================================

export const VZORKU_ZA_SEKUNDU = 44100;
const KONEC = 0.008; // s – ztišení na konci vrstvy, ať nelupne

const TVARY = {
  // f = kde v jedné vlně zrovna jsme, 0 až 1.
  sinus: (f) => Math.sin(f * Math.PI * 2),
  trojuhelnik: (f) => 1 - 4 * Math.abs(f - 0.5),
  ctverec: (f) => (f < 0.5 ? 1 : -1),
  pila: (f) => 2 * f - 1,
};

/**
 * Hodnota mezi body seznamu, např. [400, 800, 600] v půlce = 800.
 * Mezi body násobí, nesčítá – ucho tak slyší rovnoměrný posun.
 * @param {number|number[]} body
 * @param {number} t – 0 = začátek, 1 = konec
 */
function mezi(body, t) {
  if (!Array.isArray(body)) return body;
  const misto = t * (body.length - 1);
  const i = Math.min(Math.floor(misto), body.length - 2);
  return body[i] * (body[i + 1] / body[i]) ** (misto - i);
}

/** Přičte jednu vrstvu do zvuku. */
function pridejVrstvu(zvuk, vrstva) {
  const {
    delka, start = 0, sila = 1, nabeh = 0.003, utlum = 1, vyska = null,
    tvar = 'sinus', chveni = null, filtr = null, pasmo = false, zkresleni = 1,
  } = vrstva;
  const prvni = Math.round(start * VZORKU_ZA_SEKUNDU);
  const pocet = Math.round(delka * VZORKU_ZA_SEKUNDU);
  let faze = 0;
  // Paměť filtru (dvě čísla, "state variable filter").
  let f1 = 0;
  let f2 = 0;

  for (let i = 0; i < pocet; i++) {
    const cas = i / VZORKU_ZA_SEKUNDU;
    const t = i / pocet; // 0 → 1

    let vzorek;
    if (vyska === null) {
      vzorek = Math.random() * 2 - 1; // šum = náhodná čísla
    } else {
      let hz = mezi(vyska, t);
      if (chveni !== null) hz *= 1 + Math.sin(cas * chveni[0] * Math.PI * 2) * chveni[1];
      faze = (faze + hz / VZORKU_ZA_SEKUNDU) % 1;
      vzorek = TVARY[tvar](faze);
    }

    if (filtr !== null) {
      const g = Math.tan((Math.PI * mezi(filtr, t)) / VZORKU_ZA_SEKUNDU);
      const tlumeni = pasmo ? 0.5 : 1.2;
      const b = (f1 + g * (vzorek - f2)) / (1 + g * (g + tlumeni));
      const d = f2 + g * b;
      f1 = 2 * b - f1;
      f2 = 2 * d - f2;
      vzorek = pasmo ? b : d;
    }
    // tanh zaoblí špičky – stejně zní přebuzený zesilovač.
    if (zkresleni > 1) vzorek = Math.tanh(vzorek * zkresleni);

    const obalka = Math.min(cas / nabeh, 1) * (1 - t) ** utlum * Math.min((delka - cas) / KONEC, 1);
    zvuk[prvni + i] += vzorek * obalka * sila;
  }
}

/**
 * Vyrobí zvuk podle receptu.
 * @param {{hlasitost: number, vrstvy: object[]}} recept –
 *   hlasitost = nejvyšší špička hotového zvuku (0 až 1)
 * @returns {Float32Array}
 */
export function vyrobZvuk({ hlasitost, vrstvy }) {
  const delka = Math.max(...vrstvy.map((vrstva) => (vrstva.start ?? 0) + vrstva.delka));
  const zvuk = new Float32Array(Math.ceil(delka * VZORKU_ZA_SEKUNDU) + 1);
  for (const vrstva of vrstvy) pridejVrstvu(zvuk, vrstva);
  // Všechno vynásobíme tak, aby nejvyšší špička byla přesně "hlasitost".
  let spicka = 0;
  for (const vzorek of zvuk) spicka = Math.max(spicka, Math.abs(vzorek));
  return zvuk.map((vzorek) => (vzorek / spicka) * hlasitost);
}
