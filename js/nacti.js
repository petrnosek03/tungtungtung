// ============================================================
// nacti.js – spustí hru vždy v nejnovější verzi
//
// Prohlížeč si soubory z webu pamatuje až 10 minut. Po vydání nové
// verze by tak mohl smíchat staré soubory s novými a hra by spadla.
// Proto se u každého souboru hry nejdřív zeptáme serveru, jestli se
// nezměnil (cache: 'no-cache'), a teprve potom hru spustíme.
// ============================================================

const hotovo = new Set(); // adresy, které už jsme zkontrolovali

/** Zkontroluje jeden soubor a pak všechny, které si sám importuje. */
async function zkontroluj(adresa) {
  if (hotovo.has(adresa)) return;
  hotovo.add(adresa);
  const odpoved = await fetch(adresa, { cache: 'no-cache' });
  const kod = await odpoved.text();
  // Najde všechna  from './soubor.js'  a převede je na celé adresy.
  const importy = [...kod.matchAll(/from '(\.[^']+)'/g)].map((nalez) => new URL(nalez[1], adresa).href);
  await Promise.all(importy.map(zkontroluj));
}

const hra = new URL('./main.js', import.meta.url).href;
try {
  await zkontroluj(hra);
} catch {
  // Kontrola se nepovedla (třeba výpadek sítě) – zkusíme hru spustit i tak.
}
import(hra);
