// =============================================================
// kolize.js – pomocné funkce pro zjišťování srážek
// =============================================================
// Ve hře všechno považujeme za obdélníky (tzv. "hitboxy"):
// hráče, míček, bosse i jeho střely. Obdélník má x, y (levý horní roh),
// šířku a výšku. Ani kulatý míček tomu nevadí – na malém
// objektu hráč rozdíl mezi kruhem a čtvercem nepozná.
// =============================================================

/**
 * Překrývají se dva obdélníky?
 *
 * Myšlenka: dva obdélníky se NEpřekrývají právě tehdy, když je
 * jeden celý vlevo, vpravo, nad nebo pod tím druhým. Ve všech
 * ostatních případech se překrývají. Tady to máme zapsané naopak –
 * všechny čtyři podmínky "není úplně mimo" musí platit zároveň.
 *
 * @param {{x:number, y:number, sirka:number, vyska:number}} a
 * @param {{x:number, y:number, sirka:number, vyska:number}} b
 * @returns {boolean}
 */
export function prekryvaji(a, b) {
  return (
    a.x < b.x + b.sirka && // levá hrana A je vlevo od pravé hrany B
    a.x + a.sirka > b.x && // pravá hrana A je vpravo od levé hrany B
    a.y < b.y + b.vyska && // horní hrana A je nad spodní hranou B
    a.y + a.vyska > b.y    // spodní hrana A je pod horní hranou B
  );
}

/**
 * Útok, který si pamatuje svůj cíl (pěna, mláďata, valčík): padl-li ten
 * hráč v coopu, přejde na živého. Ve hře pro jednoho je cíl vždy živý.
 * @param {{hraci?: object[]}} [svet] – svet.hraci = živí hráči
 * @param {object} hrac – dosavadní cíl
 */
export function zivyCil(svet, hrac) {
  const zivi = svet?.hraci;
  if (!zivi || zivi.length === 0 || zivi.includes(hrac)) return hrac;
  return zivi[0];
}
