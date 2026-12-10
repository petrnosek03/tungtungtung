// =============================================================
// coop/souhra.js – aby dva počítače hrály přesně stejný souboj
// =============================================================
// Oba počítají celý souboj samy (souboj.js) a posílají si jen to, co
// hráč v kterém kroku mačká. Krok se provede, až když jsou známé
// vstupy OBOU hráčů.
//
// Na internet by se tak muselo pořád čekat. Proto se stisk neuplatní
// hned, ale až o pár kroků později ("zpozdeni", 1 krok = 17 ms) –
// mezitím stihne doletět i ke kamarádovi.
//
// Zprávy se můžou cestou ztratit. Každá proto nese všechny vstupy,
// o kterých ještě nevíme, že dorazily, takže ztracenou nahradí další.
// =============================================================

import { KROKU_ZA_SEKUNDU } from '../config.js';

const KROK_MS = 1000 / KROKU_ZA_SEKUNDU;
const KONTROLA = 30;     // po kolika krocích se porovná otisk hry

export class Souhra {
  /**
   * @param {object} co
   * @param {import('./souboj.js').Souboj} co.souboj
   * @param {number} co.ja – 0 = hru založil, 1 = připojil se
   * @param {number} co.zpozdeni – v krocích, na obou počítačích stejné
   * @param {function(ArrayBuffer):void} co.posli
   * @param {function():number} co.ctiVstup – bity stisknuté od minula
   * @param {function():void} co.rozeslySe – hry už nejsou stejné
   */
  constructor({ souboj, ja, zpozdeni, posli, ctiVstup, rozeslySe }) {
    Object.assign(this, { souboj, ja, zpozdeni, posli, ctiVstup, rozeslySe });
    this.krok = 0;                                   // který krok je na řadě
    // Prvních pár kroků nikdo nic nemačká (stisky ještě nemohly doletět).
    this.vstupy = [0, 1].map(() => new Array(zpozdeni).fill(0));
    this.dorucenoKamaradovi = zpozdeni;              // kolik našich vstupů už má
    this.otisky = new Map();                         // krok → otisk naší hry
    this.otiskKamarada = null;
    this.naskok = 0;        // o kolik kroků jsme napřed před kamarádem
    this.odBrzdeni = 0;
    this.ceka = 0;          // s – jak dlouho už čekáme na kamarádovy vstupy
    this.odezva = 0;        // ms tam a zpátky
    this.zaseky = 0;        // kolikrát se hra zastavila, protože vstupy nedorazily včas
    this.posledniZnacka = 0; // čas z jeho poslední zprávy…
    this.prislaV = 0;        // …a kdy přišla
  }

  /** Volá se 60× za sekundu místo obyčejného kroku hry. */
  tik(dt) {
    // Kdo je napřed, občas krok vynechá, ať na sebe počítače nečekají trhaně.
    this.odBrzdeni += 1;
    if (this.naskok > 1 && this.odBrzdeni >= 10) {
      this.odBrzdeni = 0;
      this.naskok -= 1;
      this.odesli();
      return;
    }
    const [moje, jeho] = [this.vstupy[this.ja], this.vstupy[1 - this.ja]];
    if (moje.length <= this.krok + this.zpozdeni) moje.push(this.ctiVstup());
    this.odesli();

    if (jeho.length <= this.krok) {
      if (this.ceka === 0) this.zaseky += 1;
      this.ceka += dt;
      return;
    }
    this.ceka = 0;
    this.souboj.krok(dt, [this.vstupy[0][this.krok], this.vstupy[1][this.krok]]);
    this.krok += 1;
    if (this.krok % KONTROLA === 0) {
      this.otisky.set(this.krok, this.souboj.otisk());
      this.otisky.delete(this.krok - 40 * KONTROLA);
      this.porovnej();
    }
  }

  odesli() {
    const moje = this.vstupy[this.ja];
    const od = this.dorucenoKamaradovi;
    const ted = Math.round(performance.now());
    const kontrola = this.krok - (this.krok % KONTROLA);
    this.posli(new Int32Array([
      this.krok,
      this.vstupy[1 - this.ja].length,    // kolik jeho vstupů máme
      kontrola, this.otisky.get(kontrola) ?? 0,
      ted,
      this.posledniZnacka, this.prislaV === 0 ? -1 : ted - this.prislaV,
      od,
      ...moje.slice(od, od + 200),
    ]).buffer);
  }

  /** Přišla zpráva od kamaráda. @param {ArrayBuffer} data */
  prijmi(data) {
    const [krok, maNasich, kontrola, otisk, znacka, nase, drzel, od, ...bity] = new Int32Array(data);
    const jeho = this.vstupy[1 - this.ja];
    bity.forEach((cislo, i) => {
      if (od + i === jeho.length) jeho.push(cislo); // už známé přeskočíme
    });
    this.dorucenoKamaradovi = Math.max(this.dorucenoKamaradovi, maNasich);

    const ted = Math.round(performance.now());
    if (znacka >= this.posledniZnacka) {
      this.posledniZnacka = znacka;
      this.prislaV = ted;
    }
    if (drzel >= 0) {
      const odezva = ted - nase - drzel;
      this.odezva += (odezva - this.odezva) * (this.odezva === 0 ? 1 : 0.05);
    }
    // Než zpráva doletěla, pokročil i on – o polovinu odezvy.
    const jehoKrok = krok + this.odezva / 2 / KROK_MS;
    this.naskok += (this.krok - jehoKrok - this.naskok) * 0.1;

    if (kontrola > 0) {
      this.otiskKamarada = { krok: kontrola, otisk };
      this.porovnej();
    }
  }

  porovnej() {
    if (this.otiskKamarada === null) return;
    const { krok, otisk } = this.otiskKamarada;
    const nas = this.otisky.get(krok);
    if (nas === undefined) return; // tak daleko ještě nejsme
    this.otiskKamarada = null;
    if (nas !== otisk) this.rozeslySe();
  }
}
