// =============================================================
// coop/spojeni.js – spojí dva prohlížeče přes krátký kód
// =============================================================
// Hra pak běží PŘÍMO mezi dvěma počítači (WebRTC), takže zprávy letí
// nejkratší cestou. Prohlížeče se ale nejdřív musí najít:
//   1) oba se v naší databázi (Supabase) připojí do "místnosti"
//      pojmenované podle kódu,
//   2) přes ni si vymění nabídku spojení a svoje adresy v internetu,
//   3) spojí se přímo a místnost opustí.
// Přímé spojení má dva kanály: rychlý (stisky; zpráva se smí ztratit)
// a spolehlivý (jména, začátek hry).
// =============================================================

const MISTNOSTI = 'wss://hsgkmyayvuuimofnzucv.supabase.co/realtime/v1/websocket';
// Veřejný klíč, stejný jako v zebricek.js.
const KLIC = 'sb_publishable_Btc1aaycJjJjWa9K6TPBDA_mlGAwV99';
// Servery, které prohlížeči jen řeknou, jakou má adresu v internetu.
const ADRESY = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
// Bez znaků, které se pletou (0/O, 1/I/L).
const ZNAKY = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const DELKA_KODU = 5;
const LIMIT_SPOJENI = 20000; // ms
const TICHO = 8000;          // ms bez zprávy → kamarád je pryč

export function novyKod() {
  const cisla = crypto.getRandomValues(new Uint32Array(DELKA_KODU));
  return Array.from(cisla, (cislo) => ZNAKY[cislo % ZNAKY.length]).join('');
}

export class Spojeni {
  /**
   * @param {string} kod
   * @param {boolean} zaklada – true = hru založil, false = připojuje se
   * @param {object} udalosti – co zavolat: spojeno(), zprava(objekt),
   *   vstupy(ArrayBuffer), konec(důvod)
   */
  constructor(kod, zaklada, udalosti) {
    this.zaklada = zaklada;
    this.udalosti = udalosti;
    this.tema = `realtime:coop-${kod}`;
    this.skoncilo = false;
    this.otevreno = false;
    this.obsazeno = false;   // zakladatel: někdo už se připojuje
    this.adresyNaPozdeji = [];
    this.cislo = 0;
    this.pripravPrimeSpojeni();
    this.vstupDoMistnosti();
    if (!zaklada) this.hlidac = setTimeout(() => this.ukonci('S tímhle kódem nikdo nečeká, nebo se nejde spojit.'), LIMIT_SPOJENI);
  }

  // ------------------------------------------------------------
  // Místnost: předávání zpráv, než jsou spojení přímo
  // ------------------------------------------------------------

  vstupDoMistnosti() {
    this.mistnost = new WebSocket(`${MISTNOSTI}?apikey=${KLIC}&vsn=1.0.0`);
    this.mistnost.addEventListener('open', () => {
      this.doMistnosti('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
      // Bez pravidelné zprávy by nás server po minutě odpojil.
      this.tep = setInterval(() => this.doMistnosti('heartbeat', {}, 'phoenix'), 25000);
    });
    this.mistnost.addEventListener('message', (udalost) => {
      const { event, payload } = JSON.parse(udalost.data);
      if (event === 'phx_reply' && payload.status === 'error') this.ukonci('Server spojení odmítl. Zkus to za chvíli.');
      else if (event === 'phx_reply' && !this.vMistnosti) {
        this.vMistnosti = true;
        if (!this.zaklada) this.vzkaz({ jsemTu: true });
      } else if (event === 'broadcast') this.prisel(payload.payload);
    });
    this.mistnost.addEventListener('close', () => {
      clearInterval(this.tep);
      if (!this.otevreno) this.ukonci('Spojení se serverem spadlo. Zkus to znovu.');
    });
  }

  doMistnosti(event, payload, topic = this.tema) {
    if (this.mistnost.readyState !== WebSocket.OPEN) return;
    this.cislo += 1;
    this.mistnost.send(JSON.stringify({ topic, event, payload, ref: String(this.cislo), join_ref: '1' }));
  }

  vzkaz(payload) {
    this.doMistnosti('broadcast', { type: 'broadcast', event: 'vzkaz', payload });
  }

  /** Vzkaz od kamaráda: nabídka spojení, odpověď na ni, nebo jeho adresa. */
  async prisel({ jsemTu, popis, adresa }) {
    const { primo } = this;
    try {
      if (jsemTu && this.zaklada && !this.obsazeno) {
        this.obsazeno = true;
        this.hlidac = setTimeout(() => this.ukonci('Nepodařilo se spojit. Zkuste to znovu, nebo jiný internet.'), LIMIT_SPOJENI);
        await primo.setLocalDescription();
        this.vzkaz({ popis: primo.localDescription });
      } else if (popis && popis.type === (this.zaklada ? 'answer' : 'offer')) {
        await primo.setRemoteDescription(popis);
        for (const drivejsi of this.adresyNaPozdeji.splice(0)) await primo.addIceCandidate(drivejsi);
        if (!this.zaklada) {
          await primo.setLocalDescription();
          this.vzkaz({ popis: primo.localDescription });
        }
      } else if (adresa) {
        // Adresa může přijít dřív než nabídka – pak počká.
        if (primo.remoteDescription === null) this.adresyNaPozdeji.push(adresa);
        else await primo.addIceCandidate(adresa);
      }
    } catch (chyba) {
      console.error('Spojení:', chyba);
    }
  }

  // ------------------------------------------------------------
  // Přímé spojení
  // ------------------------------------------------------------

  pripravPrimeSpojeni() {
    this.primo = new RTCPeerConnection({ iceServers: ADRESY });
    this.primo.addEventListener('icecandidate', ({ candidate }) => {
      if (candidate !== null) this.vzkaz({ adresa: candidate });
    });
    this.primo.addEventListener('connectionstatechange', () => {
      if (this.primo.connectionState === 'failed') {
        this.ukonci(this.otevreno ? 'Spojení s kamarádem spadlo.' : 'Vaše sítě se neumí spojit přímo. Zkuste jiný internet.');
      }
    });
    // "negotiated" = oba si kanály založí sami pod stejným číslem.
    this.spolehlivy = this.primo.createDataChannel('zpravy', { negotiated: true, id: 0 });
    this.rychly = this.primo.createDataChannel('vstupy', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.rychly.binaryType = 'arraybuffer';
    const otevrel = () => {
      if (this.spolehlivy.readyState !== 'open' || this.rychly.readyState !== 'open' || this.otevreno) return;
      this.otevreno = true;
      clearTimeout(this.hlidac);
      this.mistnost.close();
      this.naposledy = performance.now();
      this.hlidacTicha = setInterval(() => this.hlidejTicho(), 1000);
      this.udalosti.spojeno();
    };
    for (const kanal of [this.spolehlivy, this.rychly]) {
      kanal.addEventListener('open', otevrel);
      kanal.addEventListener('close', () => this.ukonci('Kamarád se odpojil.'));
    }
    this.spolehlivy.addEventListener('message', ({ data }) => {
      this.naposledy = performance.now();
      const zprava = JSON.parse(data);
      if (!zprava.ziju) this.udalosti.zprava(zprava);
    });
    this.rychly.addEventListener('message', ({ data }) => {
      this.naposledy = performance.now();
      this.udalosti.vstupy(data);
    });
  }

  /** Každou sekundu: dáme vědět, že žijeme, a zkontrolujeme kamaráda. */
  hlidejTicho() {
    this.posliZpravu({ ziju: true });
    if (performance.now() - this.naposledy > TICHO) this.ukonci('Kamarád přestal odpovídat.');
  }

  /** Spolehlivá zpráva (jména, začátek hry). */
  posliZpravu(zprava) {
    if (this.spolehlivy.readyState === 'open') this.spolehlivy.send(JSON.stringify(zprava));
  }

  /** Rychlá zpráva se stisky; může se ztratit. */
  posliVstupy(data) {
    if (this.rychly.readyState === 'open') this.rychly.send(data);
  }

  ukonci(duvod) {
    if (this.skoncilo) return;
    this.skoncilo = true;
    clearTimeout(this.hlidac);
    clearInterval(this.hlidacTicha);
    this.mistnost.close();
    this.primo.close();
    this.udalosti.konec(duvod);
  }
}
