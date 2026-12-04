// =============================================================
// rpg.js – raketomet RPG: předmět na zemi a raketa
// =============================================================
// Jak to funguje:
//   1) Když boss klesne pod 55 % životů (RPG.prahy), spadne
//      z nebe RPG – na tu polovinu arény, kde boss NENÍ.
//   2) RPG leží na zemi RPG.vydrz sekund; ke konci bliká a pak zmizí.
//   3) Kdo do něj vejde, sebere ho: Sahur má jednu raketu
//      (hrac.maRaketu) a boss musí hned po současném útoku letět
//      nálet (boss.vynutUtok) – to je šance raketu použít.
//   4) Pravým tlačítkem ji Sahur odpálí šikmo nahoru (viz hrac.js).
//      Když mine, vrátí se mu (viz svet.js) – spotřebuje se jen trefou.
//      Zásah ubere čtvrtinu životů a bosse sestřelí (viz svet.js).
// =============================================================

import { RPG, RAKETA, UROVEN_PODLAHY, SIRKA_PLATNA, BARVY } from './config.js';
import { prekryvaji } from './kolize.js';
import { odectiCas } from './casovac.js';

/** RPG ležící v aréně – dá se sebrat. */
export class RpgPredmet {
  /** @param {number} x – levý okraj */
  constructor(x) {
    this.x = x;
    this.y = -RPG.vyska;      // začíná nad obrazovkou a padá
    this.sirka = RPG.sirka;
    this.vyska = RPG.vyska;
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
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 3;
    // Trubka raketometu.
    ctx.fillStyle = BARVY.rpg;
    ctx.fillRect(this.x, this.y + 4, this.sirka - 16, this.vyska - 8);
    ctx.strokeRect(this.x, this.y + 4, this.sirka - 16, this.vyska - 8);
    // Hlavice rakety vpředu (kosočtverec).
    ctx.beginPath();
    ctx.moveTo(this.x + this.sirka - 16, this.y);
    ctx.lineTo(this.x + this.sirka, this.y + this.vyska / 2);
    ctx.lineTo(this.x + this.sirka - 16, this.y + this.vyska);
    ctx.closePath();
    ctx.fillStyle = BARVY.raketa;
    ctx.fill();
    ctx.stroke();

    // Poskakující šipka nad RPG – "seber mě!". Poskakování dělá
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
      ctx.fill();
      ctx.stroke();
    }
  }
}

/** Raketa vystřelená ze RPG – letí rovně šikmo nahoru. */
export class Raketa {
  /**
   * @param {number} x – střed
   * @param {number} y – střed
   * @param {number} smer – 1 doprava, -1 doleva
   */
  constructor(x, y, smer) {
    this.x = x;
    this.y = y;
    // Rozklad rychlosti do os pomocí úhlu (stupně → radiány: × π / 180).
    const uhel = (RAKETA.uhel * Math.PI) / 180;
    this.vx = smer * Math.cos(uhel) * RAKETA.rychlost;
    this.vy = -Math.sin(uhel) * RAKETA.rychlost; // záporná = nahoru
    this.polomer = RAKETA.polomer;
    this.sestreli = true; // podle toho svet.js pozná raketu od míčku
    this.trefila = false; // svet.js nastaví true při zásahu bosse
    this.zivy = true;
  }

  get hitbox() {
    return {
      x: this.x - this.polomer,
      y: this.y - this.polomer,
      sirka: this.polomer * 2,
      vyska: this.polomer * 2,
    };
  }

  aktualizuj(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < -60 || this.x < -60 || this.x > SIRKA_PLATNA + 60) {
      this.zivy = false;
    }
  }

  vykresli(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    // Natočíme raketu ve směru letu (Math.atan2 = úhel vektoru rychlosti).
    ctx.rotate(Math.atan2(this.vy, this.vx));
    // Zvětšení kresby (RAKETA.velikost) – ať je raketa dobře vidět.
    ctx.scale(RAKETA.velikost, RAKETA.velikost);
    // Plamen vzadu (bliká – délka se mění náhodně).
    ctx.fillStyle = BARVY.plamen;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-30 - Math.random() * 12, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    // Tělo a špička.
    ctx.fillStyle = BARVY.raketa;
    ctx.strokeStyle = BARVY.hracObrys;
    ctx.lineWidth = 2 / RAKETA.velikost; // obrys se zvětšením nemá ztloustnout
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(8, -6);
    ctx.lineTo(18, 0);
    ctx.lineTo(8, 6);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Hlídá spadnutí RPG, jeho ležení a sebrání. Volá se každý krok ze svet.js.
 * @param {number} dt
 * @param {object} svet – drží svet.rpg (předmět nebo null) a svet.dalsiPrah
 * @param {import('./hrac.js').Hrac} hrac
 */
export function aktualizujRpg(dt, svet, hrac) {
  const boss = svet.boss;

  // --- Spadnutí nového RPG ---
  // Jen když žádné neleží a Sahur nemá raketu u sebe (vždy jen jedno najednou).
  const podil = boss.zivoty / boss.maxZivoty;
  const prah = RPG.prahy[svet.dalsiPrah];
  if (prah !== undefined && podil <= prah && svet.rpg === null && !hrac.maRaketu && !boss.porazen) {
    svet.dalsiPrah += 1;
    // Na polovinu arény, kde boss NENÍ (náhodně v rámci ní).
    const bossVlevo = boss.x + boss.sirka / 2 < SIRKA_PLATNA / 2;
    const od = bossVlevo ? SIRKA_PLATNA / 2 : 20;
    const do_ = bossVlevo ? SIRKA_PLATNA - RPG.sirka - 20 : SIRKA_PLATNA / 2 - RPG.sirka;
    svet.rpg = new RpgPredmet(od + Math.random() * (do_ - od));
  }

  if (svet.rpg === null) return;

  // --- Ležení a sebrání ---
  svet.rpg.aktualizuj(dt);
  if (!svet.rpg.zivy) {
    svet.rpg = null; // vypršelo
    return;
  }
  if (prekryvaji(svet.rpg, hrac)) {
    svet.rpg = null;
    hrac.maRaketu = true;
    boss.vynutUtok('nalet'); // nálet přijde hned po současném útoku
  }
}
