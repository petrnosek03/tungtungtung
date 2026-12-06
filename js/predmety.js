// =============================================================
// predmety.js – zařízení, která v souboji spadnou do arény
// =============================================================
// Každý boss má svoje zařízení (boss.zarizeni):
//   Bombardiro → RPG (raketa, viz rpg.js),
//   Patapim    → mýdlo (viz patapim/mydlo.js),
//   Ballerina  → konvička mléka (viz ballerina/mleko.js).
// Jak to funguje (pro všechny bosse stejně):
//   1) Když boss klesne pod určitý podíl životů (boss.prahyZarizeni),
//      spadne z nebe předmět – na tu polovinu arény, kde boss NENÍ.
//   2) Leží na zemi RPG.vydrz sekund; ke konci bliká a pak zmizí.
//   3) Kdo do něj vejde, sebere ho: hrac.zarizeni = 'raketa' / 'mydlo'
//      a boss na to zareaguje (boss.sebranoZarizeni).
//   4) Pravým tlačítkem ho Sahur použije (viz hrac.js).
// =============================================================

import { RPG, UROVEN_PODLAHY, SIRKA_PLATNA, BARVY } from './config.js';
import { prekryvaji } from './kolize.js';
import { odectiCas } from './casovac.js';

/**
 * Předmět, který spadne z nebe, chvíli leží a dá se sebrat.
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
    this.zbyva = RPG.vydrz;   // jak dlouho ještě vydrží na zemi
    this.zivy = true;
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
    this.zbyva = odectiCas(this.zbyva, dt);
    if (this.zbyva === 0) {
      this.zivy = false; // nikdo ho nesebral → zmizí
    }
  }

  vykresli(ctx) {
    // Ke konci bliká: v každém druhém úseku 0,1 s ho nenakreslíme.
    if (this.zbyva < RPG.blikaniOd && Math.floor(this.zbyva * 10) % 2 === 1) {
      return;
    }
    this.vykresliPredmet(ctx);

    // Poskakující šipka nad předmětem – "seber mě!". Poskakování dělá
    // sinus času (zbyva se každý krok mění).
    if (this.naZemi) {
      const stredX = this.x + this.sirka / 2;
      const y = this.y - 30 + Math.sin(this.zbyva * 10) * 6;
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
 * @param {import('./hrac.js').Hrac} hrac
 */
export function aktualizujPredmet(dt, svet, hrac) {
  const boss = svet.boss;

  // --- Spadnutí nového předmětu ---
  // Jen když žádný neleží, Sahur žádné zařízení nemá a nic nepoložil
  // (vždy jen jedno najednou). Boss ho může i odložit (odlozPredmet).
  const prah = boss.prahyZarizeni[svet.dalsiPrah];
  const volno = svet.predmet === null && hrac.zarizeni === null && svet.mydlo === null;
  if (prah !== undefined && boss.podilZivotu <= prah && volno && !boss.porazen && !boss.odlozPredmet) {
    svet.dalsiPrah += 1;
    // Na polovinu arény, kde boss NENÍ (náhodně v rámci ní).
    const sirka = 64;
    const bossVlevo = boss.x + boss.sirka / 2 < SIRKA_PLATNA / 2;
    const od = bossVlevo ? SIRKA_PLATNA / 2 : 20;
    const do_ = bossVlevo ? SIRKA_PLATNA - sirka - 20 : SIRKA_PLATNA / 2 - sirka;
    svet.predmet = boss.vytvorPredmet(od + Math.random() * (do_ - od));
  }

  if (svet.predmet === null) return;

  // --- Ležení a sebrání ---
  svet.predmet.aktualizuj(dt);
  if (!svet.predmet.zivy) {
    svet.predmet = null; // vypršel
    return;
  }
  if (prekryvaji(svet.predmet, hrac)) {
    hrac.zarizeni = svet.predmet.zarizeni;
    svet.predmet = null;
    boss.sebranoZarizeni(svet);
  }
}
