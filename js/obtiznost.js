// =============================================================
// obtiznost.js – Lehká, Normální a Krvavý měsíc
// =============================================================
// Volí se v menu (prkno pod hlavní deskou) a platí pro celý běh,
// ve hře pro jednoho i pro dva (tam rozhoduje zakladatel).
//   zurivost        – kdy boss zuří: 'pulka' (pod polovinou životů,
//                     jako dřív), 'nikdy', nebo 'vzdy' (od začátku)
//   zivotyBosse     – násobek životů bosse
//   zarizeni        – padají v souboji zařízení (RPG, mýdlo, mléko)?
//   zivotyPoRestartu – s kolika životy se začne po pádu (u prvního
//                     bosse je restart nový běh, tedy vždy plné životy)
// =============================================================

import { HRAC } from './config.js';

export const OBTIZNOSTI = {
  lehka: {
    nazev: 'Lehká',
    popis: 'Bez zuřivosti, slabší bossové, po pádu 3 životy',
    zurivost: 'nikdy',
    zivotyBosse: 0.85,
    zarizeni: true,
    zivotyPoRestartu: 3,
  },
  normalni: {
    nazev: 'Normální',
    popis: 'Bossové zuří od půlky, po pádu 2 životy',
    zurivost: 'pulka',
    zivotyBosse: 1,
    zarizeni: true,
    zivotyPoRestartu: HRAC.zivotyPoRestartu,
  },
  krvava: {
    nazev: 'Krvavý měsíc',
    popis: 'Zuřivost hned, bez zařízení, po pádu 1 život',
    zurivost: 'vzdy',
    zivotyBosse: 1,
    zarizeni: false,
    zivotyPoRestartu: 1,
  },
};

/** Platný název obtížnosti (cokoli jiného = normální). */
export function platnaObtiznost(nazev) {
  return Object.hasOwn(OBTIZNOSTI, nazev) ? nazev : 'normalni';
}

/** S kolika životy začne restart bosse s tímto pořadím. */
export function zivotyPoRestartu(obtiznost, poradi) {
  return poradi === 0 ? HRAC.zivoty : OBTIZNOSTI[obtiznost].zivotyPoRestartu;
}
