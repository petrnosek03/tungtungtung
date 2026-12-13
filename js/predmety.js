// =============================================================
// predmety.js – zařízení, která v souboji spadnou do arény
// =============================================================
// Každý boss má svoje zařízení (boss.zarizeni):
//   Bombardiro → RPG (raketa, viz rpg.js),
//   Patapim    → mýdlo (viz patapim/mydlo.js),
//   Ballerina  → konvička mléka (viz ballerina/mleko.js).
// Jak to funguje (pro všechny bosse stejně):
//   1) Když boss klesne pod určitý podíl životů (boss.prahyZarizeni),
//      spadne z nebe předmět – kolem středu arény (RPG.odStredu).
//   2) Leží na zemi tak dlouho, dokud ho Sahur nesebere.
//   3) Kdo do něj vejde, sebere ho: hrac.zarizeni = 'raketa' / 'mydlo'
//      a boss na to zareaguje (boss.utokKvuliZarizeni).
//   4) Pravým tlačítkem ho Sahur použije (viz hrac.js).
// =============================================================

import { RPG, UROVEN_PODLAHY, SIRKA_PLATNA, BARVY } from './config.js';
import { prekryvaji } from './kolize.js';
import { zahraj } from './zvuky.js';
import { OBTIZNOSTI } from './obtiznost.js';

/**
 * Předmět, který spadne z nebe, leží a dá se sebrat.
 * Potomci (RpgPredmet, MydloPredmet) dopíšou jen vykresliPredmet.
 */
export class PadajiciPredmet {
  /**
   * @param {number} x – levý okraj
   * @param {number} sirka
   * @param {number} vyska
   * @param {string} zarizeni – co Sahur dostane, když ho sebere
   */
  constructor(x, sirka, vyska, zarizeni) {
    this.x = x;
    this.y = -vyska;          // začíná nad obrazovkou a padá
    this.sirka = sirka;
    this.vyska = vyska;
    this.zarizeni = zarizeni;
    this.naZemi = false;
    this.cas = 0;             // s na zemi – pro poskakování šipky
  }

  aktualizuj(dt) {
    if (!this.naZemi) {
      this.y += RPG.rychlostPadu * dt;
      if (this.y + this.vyska >= UROVEN_PODLAHY) {
        this.y = UROVEN_PODLAHY - this.vyska;
        this.naZemi = true;
      }
      return;
    }
    this.cas += dt;
  }

  vykresli(ctx) {
    this.vykresliPredmet(ctx);

    // Poskakující šipka nad předmětem – "seber mě!". Poskakování dělá
    // sinus času.
    if (this.naZemi) {
      const stredX = this.x + this.sirka / 2;
      const y = this.y - 30 + Math.sin(this.cas * 10) * 6;
      ctx.beginPath();
      ctx.moveTo(stredX - 12, y);
      ctx.lineTo(stredX + 12, y);
      ctx.lineTo(stredX, y + 16);
      ctx.closePath();
      ctx.fillStyle = BARVY.plamen;
      ctx.strokeStyle = BARVY.hracObrys;
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
    }
  }

  /** Samotná kresba předmětu – dopíše potomek. */
  vykresliPredmet(ctx) {}
}

/**
 * Hlídá spadnutí předmětu, jeho ležení a sebrání. Volá se každý krok ze svet.js.
 * @param {number} dt
 * @param {object} svet – drží svet.predmet (předmět nebo null) a svet.dalsiPrah
 * @param {import('./hrac.js').Hrac[]} hraci
 */
export function aktualizujPredmet(dt, svet, hraci) {
  const boss = svet.boss;

  // --- Spadnutí nového předmětu ---
  // Jen když žádný neleží, nikdo žádné zařízení nemá a nic nepoložil
  // (vždy jen jedno najednou). Boss ho může i odložit (odlozPredmet).
  const prah = boss.prahyZarizeni[svet.dalsiPrah];
  const volno = svet.predmet === null && hraci.every((hrac) => hrac.zarizeni === null) && svet.mydlo === null
    && OBTIZNOSTI[svet.obtiznost].zarizeni; // v Krvavém měsíci nic nepadá
  if (prah !== undefined && boss.podilZivotu <= prah && volno && !boss.porazen && !boss.odlozPredmet) {
    svet.dalsiPrah += 1;
    // Kolem středu arény: náhodně až o RPG.odStredu vlevo nebo vpravo.
    // (nahoda() * 2 - 1 dává číslo od -1 do 1.)
    const stredX = SIRKA_PLATNA / 2 + (svet.nahoda() * 2 - 1) * RPG.odStredu;
    svet.predmet = boss.vytvorPredmet(stredX - RPG.sirka / 2);
  }

  if (svet.predmet === null) return;

  // --- Ležení a sebrání ---
  svet.predmet.aktualizuj(dt);
  const hrac = hraci.find((nekdo) => prekryvaji(svet.predmet, nekdo)); // kdo dřív přijde
  if (hrac !== undefined) {
    hrac.zarizeni = svet.predmet.zarizeni;
    svet.predmet = null;
    zahraj('sebrani', hrac.x);
  }
}
