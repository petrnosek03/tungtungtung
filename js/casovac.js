// =============================================================
// casovac.js – pomocná funkce pro odpočítávání času
// =============================================================

/**
 * Odečte od časovače uplynulý čas a nikdy nejde pod nulu.
 *
 * Proč ne jen "cas - dt"? Počítač ukládá desetinná čísla ve dvojkové
 * soustavě a 1/60 v ní nejde zapsat přesně (stejně jako 1/3 nejde
 * přesně zapsat desetinně: 0,333…). Po 18 odečtech 1/60 od 0,3 tak
 * nezbyde přesně 0, ale nepatrné 0,00000000000000005 – a časovač by
 * běžel o celý krok déle. Zbytky menší než miliardtina sekundy proto
 * bereme jako nulu.
 * @param {number} cas – současná hodnota časovače
 * @param {number} dt – uplynulý čas
 * @returns {number} nová hodnota (>= 0)
 */
export function odectiCas(cas, dt) {
  const zbytek = cas - dt;
  return zbytek > 1e-9 ? zbytek : 0;
}
