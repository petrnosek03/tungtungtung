// =============================================================
// patapim/pohyb.js – "živost" Patapima (jen pro oko)
// =============================================================
// Nic z toho neovlivňuje hru: hitboxy ani útoky o tomhle souboru
// nevědí. Počítá se tu:
//   - houpání nosu a propružení těla po dopadu (pružina: čím dál je
//     věc od klidu, tím víc ji to táhne zpátky, a tření ji brzdí),
//   - kam míří ruce (podle toho, jaký útok zrovna dělá),
//   - lístky, které z něj padají po dopadu a po zásahu,
//   - záře zuřivosti (rudé oči a rudý les).
// Čas si bere z rozdílu boss.cas mezi dvěma snímky.
// =============================================================

import { UROVEN_PODLAHY } from '../config.js';

// Kde visí ruce v klidu (souřadnice kresby, obr kouká doprava).
// "zadni" je ta blíž k nám, "predni" je na straně, kam kouká.
const KLID = { zadni: [-112, -186], predni: [106, -192] };

const omez = (x, od, doX) => Math.min(Math.max(x, od), doX);

export class Pohyb {
  constructor() {
    this.cas = null;
    this.zare = 0;                 // 0 = klid, 1 = zuří
    this.nos = { x: 0, v: 0 };     // vychýlení nosu (rad) a jeho rychlost
    this.telo = { x: 0, v: 0 };    // stlačení těla dolů (px)
    this.ruce = { zadni: [...KLID.zadni], predni: [...KLID.predni] };
    this.beh = 0;                  // 0 = stojí, 1 = běží (nohy se střídají)
    this.listky = [];
    this.minule = null;
    this.bylZasazen = false;
  }

  /** @param {import('./patapim.js').Patapim} boss */
  posun(boss) {
    const dt = this.cas === null ? 0 : omez(boss.cas - this.cas, 0, 0.05);
    this.cas = boss.cas;
    const ted = { x: boss.x, y: boss.y };
    const minule = this.minule ?? ted;
    this.minule = ted;
    if (dt === 0) return;

    const vx = omez((ted.x - minule.x) / dt, -1600, 1600) * boss.smer; // + = dopředu
    const zurivost = boss.zurivy && !boss.porazen ? 1 : 0;
    this.zare += omez(zurivost - this.zare, -dt * 1.5, dt * 1.5);

    // Nos: při běhu ho to táhne dozadu, při třesení plácá ze strany na stranu.
    let cilNosu = -vx * 0.0004 + Math.sin(boss.cas * 1.8) * 0.05;
    // Když brečí, nos se mu jen chvěje.
    if (boss.chveni > 0) cilNosu += Math.sin(boss.cas * 38) * (boss.brek > 0 ? 0.25 : 1.1);
    pruzina(this.nos, cilNosu, 190, 9, dt);

    // Tělo: dopad ho stlačí, pak se zhoupne zpátky.
    const dopadl = boss.spodek >= UROVEN_PODLAHY - 1 && ted.y - minule.y > 20;
    if (dopadl) {
      this.telo.v = 900;
      this.nos.v += 9;
      this.pridejListky(boss, 7);
    }
    pruzina(this.telo, 0, 300, 15, dt);

    const bezi = Math.abs(vx) > 250 && !boss.lezi && boss.naklon === 0 ? 1 : 0;
    this.beh += omez(bezi - this.beh, -dt * 8, dt * 12);

    // Ruce se k cíli plynule dotahují.
    const cil = cilRukou(boss);
    const podil = 1 - Math.exp(-dt * (boss.ruka !== null ? 40 : 14));
    for (const ktera of ['zadni', 'predni']) {
      for (const osa of [0, 1]) {
        this.ruce[ktera][osa] += (cil[ktera][osa] - this.ruce[ktera][osa]) * podil;
      }
    }

    // Míček z něj setřese pár lístků.
    const zasazen = boss.casZasahu > 0;
    if (zasazen && !this.bylZasazen) this.pridejListky(boss, 1);
    this.bylZasazen = zasazen;
    for (const list of this.listky) {
      list.vy += 260 * dt;
      list.vy = Math.min(list.vy, 130);
      list.x += (list.vx + Math.sin(boss.cas * 5 + list.faze) * 50) * dt;
      list.vx *= 1 - 2 * dt;
      list.y += list.vy * dt;
      list.zivot -= dt;
    }
    this.listky = this.listky.filter((list) => list.zivot > 0 && list.y < UROVEN_PODLAHY);
  }

  pridejListky(boss, pocet) {
    const telo = boss.hitboxMicku;
    for (let i = 0; i < pocet; i++) {
      this.listky.push({
        x: telo.x + telo.sirka * (0.2 + Math.random() * 0.6),
        y: telo.y + telo.vyska * Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 500,
        vy: -60 - Math.random() * 160,
        faze: Math.random() * 6,
        zivot: 1.2 + Math.random() * 0.8,
      });
    }
  }
}

/** Jeden krok pružiny: táhne "stav" k cíli a tření ho brzdí. */
function pruzina(stav, cil, tuhost, treni, dt) {
  stav.v += ((cil - stav.x) * tuhost - stav.v * treni) * dt;
  stav.x += stav.v * dt;
}

/** Kam mají mířit ruce – každý útok má svoje gesto. */
function cilRukou(boss) {
  const c = boss.cas;
  const houpani = Math.sin(c * 1.8) * 5;
  let zadni = [KLID.zadni[0] + houpani, KLID.zadni[1]];
  let predni = [KLID.predni[0] + houpani, KLID.predni[1]];
  const faze = boss.utok ? boss.utok.faze : null;
  if (boss.lezi || boss.omameny) {
    zadni = [-150, -240 + Math.sin(c * 6) * 12];
    predni = [140, -235 + Math.sin(c * 6 + 2) * 12];
    if (Math.abs(boss.naklon) > 0.8) {
      // Leží: ruka u země se natáhne podél těla (jinak by zajela pod zem).
      if (boss.naklon * boss.smer > 0) predni = [94, -190];
      else zadni = [-100, -190];
    }
  } else if (boss.nazevUtoku === 'seskok' && faze !== 'drep' && faze !== 'zaseknuty' && faze !== 'vytazeni') {
    zadni = [-140, -425]; // ve vzduchu má ruce nahoře
    predni = [140, -420];
  } else if (boss.nazevUtoku === 'uklouznuti') {
    zadni = [-150, -360 + Math.sin(c * 25) * 40]; // máchá, aby nespadl
    predni = [150, -360 - Math.sin(c * 25) * 40];
  } else if (boss.nazevUtoku === 'prebeh' && faze === 'beh') {
    zadni = [-165, -265 + Math.sin(c * 24) * 14]; // ruce vlají za ním
    predni = [40, -190];
  } else if (boss.brek > 0) {
    zadni = [-122, -272 + Math.sin(c * 16) * 20]; // zoufale mává pěstmi
    predni = [134, -268 - Math.sin(c * 16) * 20];
  } else if (boss.chveni > 0) {
    zadni = [-138, -250 + Math.sin(c * 45) * 26];
    predni = [134, -250 - Math.sin(c * 45) * 26];
  } else if (boss.nazevUtoku === 'povoden') {
    zadni = [-112 + Math.sin(c * 5) * 12, -410]; // přivolává vodu
    predni = [116 + Math.sin(c * 5) * 12, -410];
  } else if (boss.nazevUtoku === 'koreny') {
    zadni = [-135, -200 + Math.sin(c * 15) * 10]; // prsty nad zemí tahá kořeny
    predni = [145, -240 + Math.sin(c * 15) * 14];
  } else if (boss.nazevUtoku === 'kamen') {
    zadni = [-145, -245];
    predni = [120, -235];
  }
  if (boss.ruka !== null) {
    // Úder do stromu (šišky).
    const z = boss.ruka.zvednuti;
    predni = [112 + 50 * z, -195 - 215 * z];
  }
  return { zadni, predni };
}
