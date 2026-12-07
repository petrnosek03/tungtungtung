// =============================================================
// deska.js – dřevěná deska během hry (pauza, prohra, výhra)
// =============================================================
// Deska je obyčejné HTML přes plátno (viz index.html a styl.css).
// Tady ji jen ukazujeme, schováváme a plníme texty. Co se po kliknutí
// stane, rozhoduje main.js.
// =============================================================

const deska = document.getElementById('deska-hry');
const nadpis = document.getElementById('deska-nadpis');
const text = document.getElementById('deska-text');
const napoveda = document.getElementById('deska-napoveda');
const pokracovat = document.getElementById('deska-pokracovat');
const znovu = document.getElementById('deska-znovu');
const menu = document.getElementById('deska-menu');

/**
 * Řekne desce, co mají tlačítka dělat. Volá se jednou při startu.
 * @param {{pokracovat: function, znovu: function, menu: function}} akce
 */
export function pripravDesku(akce) {
  pokracovat.addEventListener('click', akce.pokracovat);
  znovu.addEventListener('click', akce.znovu);
  menu.addEventListener('click', akce.menu);
  // Pravé tlačítko hráč v boji používá – ať mu na desce nevyskočí
  // nabídka prohlížeče.
  deska.addEventListener('contextmenu', (udalost) => udalost.preventDefault());
}

/**
 * Ukáže desku.
 * @param {object} obsah
 * @param {string} obsah.nadpis
 * @param {string} obsah.text – řádek pod nadpisem
 * @param {string} obsah.znovu – nápis na tlačítku restartu
 * @param {number} [obsah.zivoty] – kolik míčků na něm nakreslit
 * @param {boolean} [obsah.pauza] – ukázat i tlačítko Pokračovat?
 * @param {string} [obsah.napoveda] – jaká klávesa funguje (jen pauza)
 */
export function ukazDesku(obsah) {
  nadpis.textContent = obsah.nadpis;
  text.textContent = obsah.text;
  napoveda.textContent = obsah.napoveda ?? '';
  pokracovat.hidden = !obsah.pauza;
  znovu.textContent = obsah.znovu;
  const zivoty = obsah.zivoty ?? 0;
  for (let i = 0; i < zivoty; i++) {
    const micek = document.createElement('img');
    micek.src = 'favicon.svg'; // ikona stránky je baseballový míček
    // Popisek pro čtečky obrazovky stačí u prvního míčku.
    micek.alt = i === 0 ? ` (životy: ${zivoty})` : '';
    znovu.append(micek);
  }
  deska.hidden = false;
}

/** Přepíše řádek pod nadpisem (když dorazí odpověď ze žebříčku). */
export function prepisTextDesky(novy) {
  text.textContent = novy;
}

/** Schová desku a vrátí klávesy hře. */
export function schovejDesku() {
  deska.hidden = true;
  document.activeElement?.blur();
}
