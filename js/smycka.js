// =============================================================
// smycka.js – herní smyčka: 60 kroků za sekundu
// =============================================================
// Každá hra dělá pořád dokola dvě věci:
//   1) AKTUALIZUJ – posuň postavy, spočítej kolize, odečti životy…
//   2) VYKRESLI   – nakresli aktuální stav na obrazovku.
//
// Prohlížeč nám nabízí funkci requestAnimationFrame(), která zavolá
// naši funkci těsně před tím, než překreslí obrazovku (typicky 60×
// za sekundu, na rychlých monitorech třeba 144×).
//
// PROBLÉM: kdybychom hru posouvali "o kousek při každém snímku",
// na 144Hz monitoru by běžela 2,4× rychleji než na 60Hz.
//
// ŘEŠENÍ – "pevný časový krok" (fixed timestep):
// Logiku hry posouváme VŽDY o přesně 1/60 sekundy. Měříme, kolik
// skutečného času uběhlo, střádáme ho do "zásobníku" a z něj
// ukrajujeme kroky po 1/60 s. Na rychlém monitoru tak některé
// snímky neprovedou žádný krok, na pomalém zase dva. Hra ale běží
// všude stejně rychle a fyzika (skoky, pády) je vždy stejná.
// =============================================================

import { KROKU_ZA_SEKUNDU } from './config.js';

// Délka jednoho kroku v sekundách (1/60 ≈ 0,0167 s).
const KROK = 1 / KROKU_ZA_SEKUNDU;

// Pojistka: když uživatel přepne na jinou záložku, prohlížeč smyčku
// pozastaví. Po návratu by "uběhlo" třeba 30 sekund a hra by je chtěla
// dohnat najednou (postava by propadla podlahou). Proto víc než
// čtvrt sekundy najednou nikdy nedoháníme.
const MAX_DELTA = 0.25;

// Kolik snímků se za poslední sekundu opravdu nakreslilo (ukazatel FPS).
let snimku = 0;
let fps = 0;
setInterval(() => {
  fps = snimku;
  snimku = 0;
}, 1000);

/** Snímky za sekundu (kolikrát se za poslední sekundu kreslilo). */
export function aktualniFps() {
  return fps;
}

/**
 * Spustí nekonečnou herní smyčku.
 * @param {function(number):void} aktualizuj – zavolá se s délkou kroku (v sekundách)
 * @param {function(number):void} vykresli – zavolá se jednou za snímek obrazovky;
 *   dostane, jak daleko je čas mezi minulým a příštím krokem (0 až 1) –
 *   podle toho se pohyb kreslí plynule (viz plynulost.js)
 * @param {function():number} [limitFps] – nejvýš kolik snímků za sekundu
 *   kreslit (0 = kolik zvládne monitor)
 */
export function spustSmycku(aktualizuj, vykresli, limitFps = () => 0) {
  // performance.now() vrací přesný čas v milisekundách od načtení stránky.
  let posledniCas = performance.now();
  let zasobnik = 0; // nastřádaný, zatím nezpracovaný čas (v sekundách)
  let dalsiSnimek = 0; // kdy nejdřív smí přijít další snímek (při limitu FPS)

  // Tato funkce se zavolá při každém snímku. Prohlížeč jí předá
  // aktuální čas jako parametr "ted".
  function snimek(ted) {
    // Kolik času uběhlo od minulého snímku (převod ms → s).
    let delta = (ted - posledniCas) / 1000;
    posledniCas = ted;

    // Uplatníme pojistku proti obřím skokům v čase.
    if (delta > MAX_DELTA) {
      delta = MAX_DELTA;
    }

    zasobnik += delta;

    // Dokud je v zásobníku aspoň jeden celý krok, provedeme ho.
    while (zasobnik >= KROK) {
      aktualizuj(KROK);
      zasobnik -= KROK;
    }

    // Limit FPS: snímek, který přišel moc brzo, vynecháme. Hlídáme
    // průměr (dalsiSnimek roste o celý interval), takže 60 na 144Hz
    // monitoru je opravdu 60, ne jen každý třetí snímek.
    const limit = limitFps();
    if (limit > 0) {
      const interval = 1000 / limit;
      if (ted < dalsiSnimek - 1) {
        requestAnimationFrame(snimek);
        return;
      }
      dalsiSnimek += interval;
      if (dalsiSnimek < ted) dalsiSnimek = ted + interval; // hodně pozadu – začneme znovu
    }

    // Vykreslujeme jen jednou za snímek – kreslit vícekrát by
    // nemělo smysl, uživatel by stejně viděl jen ten poslední.
    vykresli(zasobnik / KROK);
    snimku += 1;

    // Požádáme prohlížeč o další snímek → tím vzniká nekonečná smyčka.
    requestAnimationFrame(snimek);
  }

  // První spuštění.
  requestAnimationFrame(snimek);
}
