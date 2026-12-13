// =============================================================
// config.js – všechna nastavitelná čísla hry na jednom místě
// =============================================================
// Proč samostatný soubor? Když budeme ladit, jak vysoko Sahur
// skáče nebo jak rychle běhá, nemusíme hledat čísla po celém
// kódu – změníme je tady a projeví se všude.
//
// "export" znamená, že tyto konstanty mohou ostatní soubory
// načíst pomocí "import { ... } from './config.js'".
// =============================================================

// --- Rozměry herního plátna (v pixelech) ---
// Hra se vždy počítá v rozlišení 1280×720 (poměr stran 16:9).
// Na obrazovce se pak plátno pomocí CSS zvětší nebo zmenší,
// ale herní logika o tom vůbec neví – pro ni je svět vždy stejně velký.
export const SIRKA_PLATNA = 1280;
export const VYSKA_PLATNA = 720;

// --- Herní smyčka ---
// Hru aktualizujeme 60× za sekundu, bez ohledu na rychlost monitoru.
// Díky tomu se hra chová stejně na 60Hz i 144Hz monitoru.
export const KROKU_ZA_SEKUNDU = 60;

// --- Fyzika ---
// Jednotky: pixely za sekundu (rychlost) a pixely za sekundu² (zrychlení).
// Silná gravitace + silný odraz = skok stejně vysoký, ale rychlejší
// a "ostřejší". Výška skoku ≈ silaSkoku² / (2 × GRAVITACE),
// doba letu ≈ 2 × silaSkoku / GRAVITACE. (Ve hře vyjde skok o pár
// pixelů nižší, protože se počítá po krocích 1/60 s, ne plynule.)
export const GRAVITACE = 4200;        // jak silně padá vše dolů
export const MAX_RYCHLOST_PADU = 1900; // strop rychlosti pádu, aby postava "neprolétla" podlahou

// --- Svět ---
// Y-ová souřadnice horní hrany podlahy. Pozor: na Canvasu roste osa Y
// SMĚREM DOLŮ, takže 0 je horní okraj a 720 dolní okraj plátna.
export const UROVEN_PODLAHY = 620;

// --- Plošiny ---
export const PLOSINA = {
  tloustka: 18,          // jak tlusté prkno nakreslíme
  dobaPropadavani: 0.25, // jak dlouho (s) po S + W Sahur plošiny ignoruje
};

// --- Hráč (Tung Tung Tung Sahur) ---
export const HRAC = {
  // Sahur je schválně malý – "hrdina proti něčemu mnohem silnějšímu".
  // Boss je zhruba 8× širší a 2× vyšší než on.
  sirka: 40,          // šířka obdélníku (později podle obrázku postavy)
  vyska: 70,          // výška obdélníku
  vyskaSkrcena: 42,   // výška při skrčení (S)
  rychlostChuze: 530, // vodorovná rychlost v px/s
  silaSkoku: 1260,    // počáteční rychlost nahoru → skok ≈ 180 px, let ≈ 0,6 s
  zivoty: 3,
  zivotyPoRestartu: 2,         // restart u 2. a 3. bosse (u prvního je plný počet)
  nezranitelnostPoZasahu: 1.5, // s – ochranná doba po zásahu (bliká)
  odskokPoZasahu: 650,         // px/s – malý poskok nahoru po zásahu
};

// --- Kotoul (levé tlačítko myši) ---
export const KOTOUL = {
  // Sahur je nezranitelný PO CELOU dobu kotoulu – co hráč vidí
  // (zakulacený světlý Sahur), to platí. Těžkost dělá krátké trvání
  // a prodleva: kotoul se musí načasovat a nejde spamovat.
  rychlost: 1100, // px/s – za 0,2 s tedy urazí 220 px
  trvani: 0.2,    // jak dlouho kotoul (a jeho nezranitelnost) trvá
  prodleva: 0.25, // pauza po kotoulu, než jde udělat další
};

// --- Baseballový míček (útok) ---
export const MIC = {
  rychlost: 1300,  // px/s
  polomer: 10,     // velikost míčku
  // Sahur odpálí míček jednou za sekundu (každý odpal je vidět jako
  // švih pálkou). Dřív to bylo 5× za sekundu po 1 životu; teď je míček
  // silnější: 5 × 1 = 5 za sekundu → jeden míček za 5 životů.
  prodleva: 1,     // s mezi dvěma odpaly
  poskozeni: 5,    // kolik životů ubere bossovi jeden míček
  // Švih pálkou: nápřah dozadu, úder dopředu, dokmih. Míček vyletí
  // v okamžiku úderu (část švihu "okamzikUderu": 0 = začátek, 1 = konec).
  trvaniSwihu: 0.22, // s
  okamzikUderu: 0.55,
  // O kolik px pod temenem hlavy míček vyletí. Když je Sahur
  // skrčený, temeno je níž – a tím pádem i míček letí níž.
  odTemene: 20,
};

// Když boss útočí jedním směrem (kulomet, mláďata, kameny, noty, talíř),
// stojí u zdi – nejdál desetinu obrazovky od ní, nikdy uprostřed.
// Je-li dál, nejdřív se tam přesune (viz Boss.mistoUKraje).
export const OD_KRAJE = SIRKA_PLATNA * 0.1;

// --- Boss: Bombardiro Crocodilo ---
export const BOMBARDIRO = {
  // Velký boss proti malému Sahurovi. Kresba se podle těchto rozměrů
  // sama zvětší (viz vykresli v bombardiro.js).
  sirka: 330,
  vyska: 150,
  // Životy všech bossů jsou spočítané tak, aby souboj trval asi 50 s.
  // Bombardiro jich má míň, protože je často ve vzduchu a míčky ho minou.
  zivoty: 140,
  // Útoky, které míří na jednoho hráče – ve hře pro dva nad ním na
  // začátku útoku problikne šipka (ostatní jdou po celé aréně).
  mireneUtoky: ['kulomet', 'stremhlav', 'mladata'],
  klidX: 900,              // kde se boss vznáší na začátku souboje (levý horní roh)
  klidY: 50,               // a v jaké výšce přelétá horem (kulomet)
  pauzaNaZacatku: 0.6,     // s – než zaútočí poprvé (po úvodní scénce)
  // Pauza mezi útoky. DVĚ ČÍSLA V ZÁVORCE (tady i všude níž) jsou
  // dvě fáze bosse: [normální, zuřivý – pod polovinou životů].
  // (Pár dvojic je náhodné rozmezí od–do, u nich je to napsané.)
  // Boss se mezi útoky nikam nevrací – zůstane, kde útok skončil,
  // a další útok začne odtud. Přechody jsou tak rychlé a plynulé.
  // Pauza se začne odpočítávat až ve chvíli, kdy ve vzduchu nezbude
  // nic nebezpečného (kulky, bomby) – útoky se tak nepřekrývají.
  pauzaMeziUtoky: [0.15, 0.05],
};

// Útok "nálet": přelet horem obrazovky se shazováním bomb.
export const NALET = {
  vyska: 30,            // y letadla při přeletu
  rychlost: 1200,       // px/s – přelet s bombami
  rychlostOdletu: 2200, // px/s – vylétnutí z obrazovky na začátku
  // px mezi bombami. Musí být víc než šířka výbuchu + šířka Sahura
  // (170 + 40), jinak mezi výbuchy nezbude mezera, kam uhnout.
  rozestupBomb: 250,
  // Bomby padají i kousek za kraj obrazovky (nejdál tolik px), aby
  // výbuch dosáhl i do rohu – jinak by se v něm dalo schovat.
  zaKrajem: 65,
  // O kolik px se rozestup zmenší v zuřivosti. Teď 0:
  // test ukázal, že s velkými rychlými bombami i malé zúžení
  // rozestupu dělá z některých míst nepřežitelnou past. Zuřivost se proto
  // projevuje jen kratšími pauzami mezi útoky (BOMBARDIRO.pauzaMeziUtoky).
  zuzeniRozestupu: 0,
  // O kolik sekund dřív, než bomba vypadne, se na zemi ukáže značka
  // (kde dopadne a kam až dosáhne výbuch). Bomba sama padá jen 0,2 s –
  // to je rychlejší než lidská reakce (asi 0,25 s). Bez značky by šlo
  // jen hádat, s ní jde reagovat: uhnout do mezery nebo kotoulem.
  predstihZnacky: 0.3,
  // Kolik přeletů udělá boss v jednom náletu (normálně, zuřivý).
  // Každý další přelet letí opačným směrem a bomby padají o půl
  // rozestupu vedle – přesně do mezer z minulého přeletu. Kdo by
  // zůstal stát v mezeře, dostane zásah; je potřeba se přesunout.
  pocetPreletu: [1, 1],   // 1 – ať se útoky víc střídají
  // Jak dlouho (s) je boss mimo obrazovku, než se otočí na další přelet.
  // Bez téhle chvilky by u kraje arény padla bomba zpáteční cesty hned
  // po té poslední – kotoul by se nestihl znovu nabít.
  otoceni: 0.25,
};

// Útok "kulomet": boss sletí nízko na kraj arény a střílí dávky.
//   vysoká dávka (z tlamy) – dlouhý proud, přeskočit nejde → SKRČIT SE
//   nízká dávka (z věžičky pod břichem) – krátká → PŘESKOČIT
//   stěna (svítí obě hlavně) – svislá řada kulek od země až nad
//     nejvyšší skok; trefí ve stoje, ve skrčení i ve skoku → KOTOUL
//     (proti kulkám – kotoul od nich je stejně rychlý jako ony)
// Výšky: stojící Sahur má temeno na y = 550, skrčený na y = 578.
// Vysoké kulky letí na y ≈ 556 (stojícího trefí, skrčeného ne),
// nízké na y ≈ 602 (trefí i skrčeného, ale přeskočit se dají).
export const KULOMET = {
  yVysoka: 556,          // y vysoké dávky; podle ní se boss postaví do výšky
  okraj: 20,             // px od kraje obrazovky, kde se boss vznáší
  rychlostPresunu: 2400, // px/s – přelet a sestup na místo
  varovani: 0.3,         // s – jak dlouho svítí hlaveň před dávkou
  // Vysoká dávka musí trvat déle, než Sahur vydrží ve vzduchu
  // nad kulkami (asi 0,48 s) – jinak by šla přeskočit místo skrčení.
  pocetVysoka: 12,
  pocetNizka: 3,
  rozestupKulek: 0.05,   // s mezi dvěma kulkami v dávce
  rychlostKulky: 1045,   // px/s
  polomerKulky: 7,
  // Stěna: kulky od y = stenaOd do stenaDo po "rozestupSteny" px.
  // Rozestup je menší než skrčený Sahur (42 px), takže mezerou neproklouzne.
  // Nejvyšší skok: temeno Sahura je asi na y = 370, stěna sahá výš.
  stenaOd: 340,
  stenaDo: 610,
  rozestupSteny: 30,
  sloupcuSteny: [1, 2], // 1 nebo 2 svislé řady za sebou (v zuřivosti)
  // Po stěně delší pauza: kotoul + jeho prodleva trvá 0,45 s a kotoul
  // proti stěně Sahura posune o 220 px blíž k bossovi (další kulky
  // tak doletí dřív). Bez delší pauzy by dvě stěny za sebou nešly přežít.
  pauzaPoStene: 0.45,
  // Po nízké dávce delší pauza: kdo ji přeskočí na poslední chvíli,
  // je ve vzduchu ještě ~0,5 s a na další dávku by nestihl reagovat.
  pauzaPoNizke: 0.25,
  // Kolik dávek a jaká pauza mezi nimi.
  pocetDavek: [4, 6],
  pauzaMeziDavkami: [0.08, 0.08], // s – v obou fázích stejně
  // V zuřivosti boss uprostřed útoku přeletí na DRUHÝ kraj
  // arény a střílí odtamtud – kulky najednou letí z opačné strany.
  prehozeniPoDavkach: 3, // po kolika dávkách přeletí
  // s – jak dlouho visí nahoře nad novým krajem, než sletí dolů.
  // Je to varování: kdo tam stojí, musí utéct, jinak do něj boss sletí.
  cekaniNahore: 0.6,
};

// Útok "mláďata": boss sletí nízko na kraj arény (jako u kulometu)
// a z tlamy plive malé krokodýly. Ti se chvíli plazí k Sahurovi
// a pak na něj skočí: obloukem (uhnout), nebo rovně (přeskočit).
export const MLADATA = {
  vyskaBosse: 460,          // y bosse (tlama je pak kousek nad zemí)
  pocet: [4, 5],         // kolik mláďat (vždy aspoň 1 oblouk a 1 výpad)
  otevreni: 0.25,           // s – tlama se otevírá, pak plivne
  mezera: [0.3, 0.7],       // s mezi plivnutími (náhodně od–do)
  sirka: 54,
  vyska: 26,
  gravitace: 5400,
  plazeni: [0.5, 1.2],      // s – jak dlouho se nejdéle plazí (náhodně od–do)
  rychlostPlazeni: 280,     // px/s
  dosahSkoku: 320,          // px – blíž k Sahurovi už se neplazí a skočí
  priprava: 0.25,           // s – přikrčení před skokem (varování)
  dobaOblouku: 0.5,         // s – jak dlouho trvá skok obloukem
  vyskaOblouku: 260,        // px – vrchol oblouku; výš než Sahurův skok,
                            // takže přes něj nejde přeskočit – je potřeba uhnout
  predstih: 0.2,            // s – oblouk míří tam, kde Sahur bude
  rychlostVypadu: 1100,     // px/s – rovný výpad po zemi (přeskočit)
};

// Útok "smrtící rotace" (krokodýlí "death roll"): boss se nahoře
// uprostřed převalí kolem své osy a vystřelí věnec kulek do všech
// stran. Další věnec je pootočený o půl mezery → pokaždé přejít.
export const ROTACE = {
  vyskaBosse: 150,          // y bosse při rotaci (pod lištou životů)
  rychlostNastupu: 2000,    // px/s
  otocka: 0.43,             // s – jedna otočka (svítí hlavně = varování)
  pocetVencu: [3, 4],
  pauza: [0.24, 0.24], // s mezi věnci (po výstřelu, před další otočkou)
  kulekVeVenci: 21,         // čím víc kulek, tím menší mezery mezi nimi
  rychlostKulky: 740,       // px/s – k zemi letí asi 0,6 s, dá se reagovat
  polomerKulky: 8,
};

// Útok "střemhlav": boss nad arénou míří na Sahura (na zemi je
// značka dopadu), pak se zastaví ("zámek") a střemhlav spadne dolů.
// Po dopadu chvíli leží na zemi – to je nejlepší chvíle ho trefovat.
// V zuřivosti při dopadu pošle po zemi rázové vlny (přeskočit).
export const STREMHLAV = {
  vyskaMireni: 40,        // y bosse při míření
  // px – jak blízko ke zdi může dopadnout. 0 = až do rohu, takže se tam
  // nedá schovat. Kdo v rohu je, musí vyběhnout, hned jak uvidí značku,
  // a po zámku udělat kotoul dál od zdi.
  odZdi: 0,
  rychlostNastupu: 2400,  // px/s – přelet nad Sahura
  // s – jak dlouho sleduje Sahura: náhodně mezi těmito dvěma čísly,
  // aby si hráč nemohl okamžik pádu jen odpočítat.
  casMireni: [0.35, 0.65], // náhodně od–do
  rychlostSledovani: 800, // px/s – jak rychle se při míření posouvá za Sahurem
  // s – boss míří s předstihem: tam, kde bude Sahur za tolik sekund,
  // když poběží dál stejným směrem. Kdo jen utíká jedním směrem,
  // vběhne mu přímo pod břicho; je potřeba změnit směr nebo kotoul.
  predstihMireni: 0.25,
  casZamku: 0.18,         // s – zastaví se a značka ztmavne: teď spadne!
  rychlostPadu: 4500,     // px/s – od zámku po dopad tak uběhne asi 0,28 s
  casNaZemi: [0.8, 0.8], // s – jak dlouho leží (v obou fázích stejně)
  rychlostVzletu: 1800,   // px/s
  pocetPadu: [1, 1],   // kolik pádů za útok (1 – ať se útoky víc střídají)
  // Rázové vlny (posílá je jen v zuřivosti).
  vlna: {
    rychlost: 650,        // px/s
    sirka: 34,
    vyska: 34,            // nízká – dá se přeskočit
    // s – než se vlna rozjede (a začne zraňovat). Hráč musí stihnout
    // zareagovat na dopad (lidská reakce ≈ 0,25 s) a vyskočit.
    zpozdeni: 0.3,
  },
};

// --- RPG (raketomet) ---
// Když boss klesne na 55 % životů, spadne do arény RPG (jen jednou)
// (kolem středu arény). Kdo ho sebere, má jednu raketu: pravé tlačítko
// ji odpálí šikmo nahoru a boss hned po současném útoku letí nálet.
// Zásah raketou ubere desetinu životů a bosse sestřelí na zem.
// Mine-li raketa, vrátí se Sahurovi – spotřebuje se jen zásahem.
export const RPG = {
  // Při jakém podílu životů bosse RPG spadne. Víc čísel = víc RPG
  // za souboj (např. [0.55, 0.25]); teď jen jedno.
  prahy: [0.55],
  sirka: 64,
  vyska: 22,
  rychlostPadu: 900,     // px/s – padá z nebe
  odStredu: SIRKA_PLATNA * 0.2, // px – spadne nejvýš 20 % arény od středu (všechna zařízení)
};

export const RAKETA = {
  rychlost: 1500,        // px/s
  uhel: 45,              // stupňů nad vodorovnou rovinou
  velikost: 1.7,         // zvětšení kresby rakety (1 = původní malá raketa)
  // Poloměr hitboxu – odpovídá nakreslené raketě. Zásah se počítá
  // s TRUPEM bosse (boss.hitboxTela), ne s jeho velkým obdélníkem,
  // takže raketa trefí jen tehdy, když se letadla opravdu dotkne.
  polomer: 14,
  prodleva: 0.3,         // s – pauza mezi raketami (aby nešly spamovat)
  podilPoskozeni: 0.1,   // kolik životů bosse ubere (desetinu maxima, jako každé zařízení)
};

// Sestřelený boss: spadne na zem, chvíli leží (snadný cíl),
// pak vzlétne a pokračuje v útocích.
export const SESTRELENI = {
  rychlostPadu: 2400,    // px/s
  casNaZemi: 3.1,        // s – jak dlouho leží (odměna za trefu raketou; stihne se i druhá raketa)
  rychlostVzletu: 1800,  // px/s
  vyskaPoVzletu: 40,     // y, kam vzlétne
};

export const BOMBA = {
  polomer: 32,
  pocatecniRychlost: 1200, // px/s – bomba je "vystřelená" dolů, nejen puštěná
  gravitace: 9000,         // mnohem silnější než u Sahura → dopadne asi za 0,2 s
  maxRychlost: 3600,
  sirkaVybuchu: 170,
  vyskaVybuchu: 130,
  // Výbuch zraňuje jen krátce (0,15 s) – kratší než kotoul (0,2 s),
  // takže dobře načasovaný kotoul ho celý "přečká". Pak ještě chvíli
  // neškodně dohasíná jako kouř, aby bylo vidět, kde bouchlo.
  trvaniVybuchu: 0.15,    // s – jak dlouho výbuch zraňuje
  dohasinani: 0.2,        // s – neškodný kouř po výbuchu
};

// =============================================================
// Boss 2: Brr Brr Patapim – lesní obr s obrovskými chodidly
// =============================================================
// Je obrovský, trochu nemotorný, ale silný. Nebezpečná jsou jen jeho
// CHODIDLA (dotek zraní) – tělo a nohy jsou vysoko nad Sahurem nebo
// mezi nimi proběhne. Po nemotorných útocích (dopad, náraz do stromu)
// chvíli stojí zaseknutý – to je chvíle ho trefovat.
export const PATAPIM = {
  sirka: 300,           // šířka těla (chodidla ve stoje: 2 × 120 = 240)
  vyska: 440,           // od chodidel po vršek hlavy
  rychlostPosunu: 1500, // px/s – před kameny a kořeny doběhne ke zdi
  zivoty: 220,          // souboj asi 50 s (stojí na zemi, míčky ho skoro vždy trefí)
  mireneUtoky: ['seskok', 'kamen', 'koreny'], // šipka nad cílem (viz BOMBARDIRO)
  startX: 920,          // kde stojí na začátku (levý okraj)
  pauzaNaZacatku: 0.6,
  // Stejně krátké pauzy jako Bombardiro – nemotorný, ale neúnavný.
  pauzaMeziUtoky: [0.15, 0.05],
  sirkaChodidla: 120,
  vyskaChodidla: 56,
  mezeraChodidel: 0,    // px mezi chodidly ve stoje (chodidla u sebe)
  // Které útoky umí: normálně / v zuřivosti (stejné, ale těžší –
  // např. kořeny po dvou a na konci past na kotoul).
  utoky: [
    ['seskok', 'prebeh', 'plac', 'kamen', 'sisky', 'povoden', 'koreny'],
    ['seskok', 'prebeh', 'plac', 'kamen', 'sisky', 'povoden', 'koreny'],
  ],
};

// Útok "seskok" (jeho hlavní útok): podřepne, vyskočí z obrazovky,
// jeho stín na zemi sleduje Sahura, pak se zastaví (zámek) a obr
// dopadne s chodidly u sebe. Po dopadu se zasekne v zemi.
export const SESKOK = {
  drep: 0.12,              // s – krátký podřep před výskokem (varování)
  rychlostVyskoku: 6500,   // px/s
  casMireni: [0.1, 0.22],  // s – náhodně, ať se nedá odpočítat
  rychlostSledovani: 2500, // px/s – jak rychle stín dohání Sahura (drží se přímo na něm)
  predstih: 0,             // s – míří přesně na Sahura (žádný předstih)
  casZamku: 0.21,          // s – stín ztmavne: teď spadne!
  rychlostPadu: 9000,      // px/s – pád trvá asi 0,08 s; od zámku po dopad asi 0,29 s
  otres: 0.35,             // s – třesení obrazu po dopadu
  zaseknuti: [0.6, 0.6], // s – jak dlouho trčí v zemi (v obou fázích stejně)
  vytazeni: 0.2,           // s – vytahování chodidel ze země
  pocetSkoku: [1, 1],   // kolik seskoků za útok (1 – ať se útoky víc střídají)
  odZdi: 40,               // nedopadne až ke zdi – u zdi zůstane místo pro Sahura
};

// Útok "přeběh": roztáhne nohy a dupe přes celou arénu až ke zdi,
// do které nemotorně narazí. Chodidla jdou přeskočit, mezi nimi
// je mezera – dá se v ní chvíli běžet s obrem ("pod obrem").
export const PREBEH = {
  priprava: 0.2,             // s – krátké hrábnutí, pak náhle vyrazí – hrabe nohou jako býk (varování)
  rychlost: [1076, 1076], // px/s (v obou fázích stejně); Sahur běží 530 – neuteče
  mezera: 0,                 // px mezi chodidly při běhu – u sebe, ať jde proletět kotoulem
  pocet: [1, 1],          // kolik přeběhů za útok (1 – ať se útoky víc střídají)
  naraz: [0.525, 0],     // s – omámený po nárazu do zdi (zuřivý vůbec)
  otres: 0.25,
};

// Útok "brek": obr se rozbrečí a z očí mu do stran stříkají slzy.
// Každá vlna slz dopadne naráz; další vlna padá jinam než ta
// minulá – je potřeba se přesunout. Místa dopadu jsou vidět předem.
export const PLAC = {
  natahovani: 0.8,            // s – natahuje a popotahuje (varování)
  pocetVln: [3, 4],
  rozestup: [150, 150],  // px mezi místy dopadu kapek (zhruba)
  // ± px – každá kapka se náhodně hne. Malý rozptyl → mezery jsou
  // skoro stejné (ne úplně, ať to nevypadá jako pravítko).
  rozptyl: 10,
  vyskaVystriku: 150,         // px od temene – odkud slzy vyletí
  // Doba letu kapky = letZaklad + vzdálenost × letNaPx. Teď je pro
  // všechny stejná (letNaPx 0): kapky jedné vlny dopadnou NARÁZ –
  // vlny se nepřekrývají a dá se mezi nimi přejít.
  letZaklad: 0.6,
  letNaPx: 0,
  // Silná gravitace → vysoký oblouk a strmější dopad (značka na zemi
  // je pak jen trochu protáhlá směrem k obrovi).
  gravitace: 5000,
  // Další vlna vystříkne až PO DOPADU té předchozí (+ tahle krátká
  // pauza) – ve vzduchu je vždy jen jedna vlna a značky na zemi
  // patří přesně k ní.
  mezivlna: 0.12,             // s po dopadu vlny, než vystříkne další
  polomer: 14.7,
};

// Útok "šišky": praští do stromu a z korun padají šišky. Na zemi
// se předem ukáže stín, kam šiška dopadne.
export const SISKY = {
  uder: 0.35,               // s – nápřah a úder do stromu
  zpozdeni: 0.4,            // s – po úderu se stromy chvíli jen třesou, pak padají šišky
  pocetVln: [3, 5],
  rozestup: 200,            // px mezi šiškami v jedné vlně (zhruba)
  rozptyl: 25,              // ± px – náhodné posunutí každé šišky
  predstih: 0.58,           // s od objevení stínu do dopadu
  mezivlna: 0.35,           // s mezi vlnami
  polomer: 18,
  vyskaKorun: 40,           // y, odkud šišky padají
};

// Útok "kořeny": dupne a ze země pod Sahurem vyrážejí kořeny.
// Předem se ukáže prasklina. Kořen je vyšší než skok → uhnout.
export const KORENY = {
  odstup: 300,              // px – nejmíň tak daleko od Sahura stojí (středy)
  dupnuti: 0.3,             // s
  pocet: [4, 6],
  rozestup: 0.42,           // s mezi kořeny – stálý rytmus
  // Normální fáze je o 7 % svižnější (kořeny chodí jen po jednom):
  // násobí se tím rozestup, varování i vysunutí.
  tempo: [0.93, 1],
  varovani: 0.56,           // s – jak dlouho je vidět prasklina
  vysunuti: 0.08,           // s – vyrazí ze země
  nahore: 0.15,             // s – trčí nahoře; pak hned zajede – za Sahurem je rychle volno
  zasunuti: 0.12,           // s – zajede zpátky (už nezraňuje – dá se jít zpět)
  sirka: 54,
  vyska: 250,               // nejvyšší skok Sahura sahá asi 180 px nad zem
  // V zuřivosti vyrážejí 2 kořeny naráz. Druhý vyrazí vždy STEJNĚ daleko před Sahurem –
  // ve směru, kam se kouká: tam, kam by za dobu varování doběhl.
  vzdalenostDruheho: 290,   // px (≈ rychlost chůze × varování)
  // Past na konci série: pod Sahurem a směrem k obrovi
  // praskne řada kořenů, ze které se nedá utéct; na druhé straně těsně
  // vedle Sahura rychle vyrazí kořen a dlouho trčí → jediná cesta je
  // kotoul skrz něj (pryč od obra).
  past: {
    zaZady: 100,            // px – střed osamělého kořene od středu Sahura
    zadniVarovani: 0.15,    // s – zadní kořen vyrazí hned (dřív než řada)
    zadniNahore: 0.75,      // s – trčí, dokud řada nezajede (zpátky pěšky nejde)
    pocetVpredu: 8,         // kořenů v řadě (od Sahura dopředu, těsně vedle sebe)
  },
};

// Útok "kámen": kopne do balvanu. Dva druhy:
//   kutálí se po zemi → PŘESKOČIT,
//   skáče ve velkých obloucích → zůstat mimo místa dopadu (ukáže se stín).
export const KAMEN = {
  odstup: 300,              // px – nejmíň tak daleko od Sahura (středy)
  naprah: 0.3,              // s – zvedne nohu k nápřahu
  pocet: [3, 5],
  rychlost: [1240, 1240], // px/s (v obou fázích stejně)
  mezi: [0.1, 0.45],        // s mezi kopy – náhodně, ať se nedá chytit rytmus
  polomer: 38,
  delkaSkoku: [280, 460],   // px – délka oblouku skákajícího kamene (náhodně od–do)
  vyskaSkoku: 180,          // px – pod obloukem se Sahur (70 px) protáhne jen u vrcholu
};

// Útok "povodeň": dvakrát dupne, ze stromů spadnou kmeny a od potoka
// (vpravo) se přežene voda. Voda zraňuje – je potřeba vyskočit na kmen.
// Kmeny plavou s proudem; zachrání kterýkoli z nich.
export const POVODEN = {
  dupnuti: 0.45,            // s – dvě dupnutí, kmeny padají
  predVodou: 0.7,           // s – potok se vzdouvá (varování), pak voda vyrazí;
                            //     kmeny už leží – je čas na ně doskočit
  pocetKmenu: [2, 2],
  sirkaKmene: 100,
  tloustkaKmene: 24,
  odPotoka: 300,         // px od pravé zdi (potok), kam kmeny nepadají
  rychlostCela: 1600,       // px/s – jak rychle se voda přežene arénou
  hladina: 60,              // px nad podlahou
  nastup: 0.3,              // s – jak rychle voda stoupne
  trvani: [1.0, 1.0],  // s – jak dlouho je zaplaveno (od vyražení); čelo dojede k levé zdi za 0,8 s
  proud: [180, 200],   // px/s – kmeny plavou doleva
  odtok: 0.2,               // s – voda rychle opadne
  odstup: 4,                // kolik jiných útoků je aspoň mezi dvěma povodněmi
};

// Mýdlo – zařízení proti Patapimovi (pravé tlačítko ho položí na zem).
// Šlápne-li na něj obr (při přeběhu nebo dopadu), uklouzne, spadne
// na záda a chvíli leží.
export const MYDLO = {
  prahy: [0.55],            // při jakém podílu životů spadne do arény
  sirka: 44,
  vyska: 20,
};

export const UKLOUZNUTI = {
  podilPoskozeni: 0.1,      // pád ubere desetinu životů
  skluz: 0.3,               // s – ujíždí po mýdle
  pad: 0.35,                // s – padá na záda
  lezi: 3.2,                // s – leží (asi na 3 míčky)
  vstavani: 0.45,           // s
};

// Scénky Patapima.
export const SCENKY_PATAPIM = {
  uvod: {
    rychlostPadu: 2600,     // px/s – seskočí shora na své místo
    otres: 0.4,
    brrr: 0.6,              // s – otřese se (nad hlavou "!!")
  },
  porazka: {
    presun: 0.35,           // s – vrávoravě se postaví doprostřed
    vratky: 0.6,            // s – kymácí se
    pad: 0.7,               // s – padá obličejem dopředu
    otres: 0.5,
    priblizeni: 1.12,
    oddaleni: 0.4,          // s po dopadu – návrat obrazu
    tempoTuknuti: 0.6,      // Sahur ťuká pomaleji než u Bombardira (1 = stejně)
    hloubka: 300,           // px – o kolik se celkem propadne do země
    trhnuti: 0.35,          // s – po každém TUNG! se propadne o třetinu
    mechOd: 1.85,           // s po dopadu – na zemi začne růst mech
    mechRoste: 0.45,        // s
    konec: 2.8,             // s po dopadu – pak další boss / výhra
  },
};

// =============================================================
// Ballerina Cappuccina – finální boss (bálový sál)
// =============================================================
// Elegantní tanečnice se šálkem cappuccina místo hlavy. Ladně
// klouže po špičkách, útoky jsou "taneční čísla".
export const BALLERINA = {
  sirka: 140,           // obdélník pro míčky (tutu je nejširší místo)
  vyska: 330,           // od špičky po pěnu v šálku
  zivoty: 210,          // souboj asi 50 s
  mireneUtoky: ['stuha', 'talirky', 'noty', 'jete', 'pena', 'valcik'], // šipka nad cílem
  startX: 980,          // střed, kde stojí na začátku
  pauzaNaZacatku: 0.6,
  pauzaMeziUtoky: [0.2, 0.06],
  sirkaDotyku: 90,      // px – dotek zraňuje jen užší pruh (tělo, ne tutu)
  rychlostKlouzani: 1400, // px/s – přesun na špičkách mezi čísly
  // Které útoky umí: normálně / v zuřivosti.
  utoky: [
    ['stuha', 'talirky', 'noty', 'jete', 'pena', 'kava'],
    ['stuha', 'talirky', 'noty', 'jete', 'valcik', 'pena', 'kava'],
  ],
  // Sál je po celý souboj potemnělý a na baletku svítí reflektor;
  // v zuřivosti tmavší. Rozsvítí se jen, když se jí po mléku motá hlava.
  tma: [0.4, 0.55], // jak moc sál potemní (0 = vůbec, 1 = úplná tma)
  rychlostTmy: 1.5,       // za sekundu (rozsvícení po desce je rychlé)
};

// Útok "káva": z nakloněného šálku teče káva a sál se zaplní skoro
// ke stropu. Zachránit se dá jen na nejvyšší kostce cukru – je potřeba
// po úzkých kostkách vyskákat nahoru. Za souboj nejvýš 2×: jednou nad
// 60 % životů (než spadne mléko), podruhé jen když Sahur mléko sebere.
export const KAVA = {
  odZdi: 100,               // px – kam ke zdi odklouže (střed baletky)
  volnoUBaletky: 330,       // px od její zdi, kam kostky nedáváme (proud kávy)
  sirkaKostky: 46,          // px – úzké! (Sahur má 40)
  patra: [505, 390, 275, 160], // y horních hran kostek, zdola nahoru (skok ≈ 180 px)
  odstupKostek: [150, 210], // px – vodorovně mezi kostkami sousedních pater
  navicVPatrech: 2,         // ve dvou nejnižších patrech ještě jedna kostka
  odstupNavic: 260,         // px – jak daleko od hlavní kostky
  naklon: 0.9,              // s – nakloní šálek (varování), pak začne téct
  uhelNaklonu: 0.25,        // rad – úklon celého těla
  uhelHlavy: 0.75,          // rad – o kolik víc se nakloní samotný šálek
  doklopeni: 0.4,           // rad – jak šálek ubývá, klopí se ještě víc
  rychlostHlavy: 2.5,       // rad/s – jak rychle šálek zase narovná
  stoupani: [3.6, 3.0], // s – od podlahy pod strop (normálně, zuřivý)
  vrchHladiny: 200,         // y – nejvýš (nejvyšší kostka je nad tím)
  drzeni: 1.4,              // s – hladina stojí u stropu
  odtok: 0.7,               // s
  odtokPoZasahu: 0.35,      // s – zasáhla Sahura → hned opadne (jen jeden zásah)
  salekNadHladinou: 42,     // px – baletku káva nadnáší, ať je okraj šálku venku
};

// Útok "stuha": švihne gymnastickou stuhou přes pás podlahy.
// Pás se předem ukáže (třpytivá čára); pak stuha švihne a zraní
// všechno v pásu. Pás je tak široký, že z něj nejde včas vyjít –
// je potřeba trefit KOTOUL přesně do švihu. Míří vždy tam, kde
// Sahur stojí ve chvíli, kdy se pás ukáže.
export const STUHA = {
  napriah: 0.3,             // s – zvedne ruku se stuhou (varování)
  pocet: 2,                 // kolik švihů za útok
  // V zuřivosti při první stuze (a pak při každé druhé) přijde třetí
  // švih mimo rytmus: baletka začne
  // jako na noty, ale místo not švihne.
  // Finta nesmí vypadat jako třetí švih v řadě: gesto drží
  // déle než u opravdových not – a ještě déle, když už stojí u zdi
  // a nikam neklouže.
  gestoFinty: 0.6,          // s
  gestoFintyNaMiste: 0.95,  // s
  posunFinty: 200,          // px – kratší klouzání se nepočítá
  varovani: 0.42,           // s – jak dlouho je pás vidět, než švihne
  // Švih zraňuje jen chvilku: kotoul (nezranitelnost 0,2 s) se pak dá
  // zmáčknout v okně ~0,1 s před švihem. Delší švih okno zužuje.
  svih: 0.08,               // s – jak dlouho švih zraňuje
  dozvuk: 0.25,             // s – stuha je ještě vidět, už nezraňuje
  bliknuti: 0.1,            // s před švihem pás bíle blikne (signál kotoulu)
  mezi: [0.61, 0.54], // s od švihu do ukázání dalšího pásu
  sirkaPasu: 480,           // px – širší než kam Sahur za varování dojde
  vyskaPasu: 230,           // px – vyšší než skok
};

// Útok "talířky": jeden talíř proletí bleskově ke zdi a roztříští se.
// Střepy vyletí nad celý sál, čas se extrémně zpomalí (Sahur běhá
// normálně) a pak všechny dopadnou – kromě jedné mezery.
export const TALIRKY = {
  odstup: 360,              // px – jak daleko od Sahura hází
  napriah: 0.55,            // s – čára ukazuje, kudy poletí (varování)
  rychlost: 3600,           // px/s
  vyskaLetu: 57,            // px nad zemí (střed) – skrčit se, nebo přeskočit
  polomer: 18,
  otres: 0.2,               // s – otřes obrazu při roztříštění
  strepu: 32,               // hustě vedle sebe (Sahur se mezi ně nevejde)
  polomerStrepu: 8,         // px – zásah (kresba je o kus větší)
  let: [1.1, 1.3],          // s – let střepu od zdi na podlahu
  gravitace: 2400,          // px/s²
  zacatekZpomaleni: 0.62,   // s po roztříštění (střepy jsou pod stropem)
  zpomaleni: [0.33, 0.31],  // s – jak dlouho je čas zpomalený (vždy stejně)
  tempo: 0.08,              // jak rychle mezitím běží střepům čas
  mezera: [65, 53],     // px – jediné bezpečné místo (Sahur má 40)
  // Mezera je náhodně kdekoli od místa, kde Sahur stojí, až po tuhle
  // vzdálenost vlevo i vpravo (dál by se za zpomalený čas nedalo doběhnout).
  vzdalenostMezery: 480,    // px
  mezeraOdZdi: 70,          // px
  mezeraOdBaletky: 130,     // px
  mizeni: 0.3,              // s – střep na podlaze zmizí
};

// Útok "noty": melodie letí sálem. Nízká nota → přeskočit,
// vysoká nota → skrčit se. V zuřivosti i velká (celá) nota přes obě
// výšky → jen kotoul.
export const NOTY = {
  gesto: 0.4,               // s – rozmáchne rukama (varování)
  pocet: [6, 10],
  // s mezi notami. Po vysoké notě krátce (skrčení se hned pustí),
  // po nízké dlouho – skok trvá 0,6 s a ve vzduchu se skrčit nedá.
  // Po velké notě středně (kotoul + jeho prodleva 0,45 s).
  // Krátké mezery se střídají (rytmus "melodie").
  rytmus: [0.27, 0.32],
  poSkoku: 0.66,
  poKotoulu: 0.48,
  rychlost: 900,            // px/s
  vyskaNizke: 16,           // px nad zemí (střed)
  vyskaVysoke: 57,          // px nad zemí (střed) – skrčený Sahur má 42 px
  polomer: 11,
  // Velké noty (v zuřivosti): v každé melodii přesně tolik, nikdy dvě za sebou: kotoul vede
  // k baletce a Sahur musí mezi nimi stihnout couvnout.
  pocetVelkych: 3,
  // Velká nota: dutý ovál od země až do výšky vysoké noty.
  velkaPulSirka: 26,        // px – polovina šířky zásahu
  velkaVyska: 68,           // px – od země nahoru (= vysoká nota + poloměr)
  // Baletka přeskakuje letící míčky piruetou ve vzduchu – ne každý,
  // jen asi jednou za dvě sekundy.
  skok: {
    rozestup: 1.8,          // s od skoku do dalšího (míček letí každou sekundu)
    doba: 0.7,              // s
    vyska: 190,             // px
    predMickem: 0.2,        // s – jak dlouho předem se odrazí
    preskociDo: 130,        // px – vyšší míček by nepřeskočila
  },
};

// Útok "grand jeté": velký skok obloukem na místo, kde Sahur stál.
// Po dopadu se po parketu na obě strany rozběhne vlna (přeskočit);
// v zuřivosti hned za ní druhá (obě jedním dobře načasovaným skokem).
export const JETE = {
  pocet: [1, 2],         // kolik skoků za sebou (normálně, zuřivý)
  plie: 0.28,               // s – podřep před skokem (varování)
  doba: 0.65,               // s – let
  vyska: 250,               // px – vrchol oblouku (šálek zůstane na obrazovce)
  odZdi: 120,               // px – nedopadne až ke zdi
  minSkok: 260,             // px – kratší skok nedělá
  // Stojí-li Sahur takhle blízko zdi, nemá kam uhnout – dopadne před něj.
  okraj: 250,               // px
  predSahura: 170,          // px
  rychlostVlny: 1150,       // px/s
  vyskaVlny: 34,            // px
  dobaVlny: 1.6,            // s – jak dlouho vlna běží (pak dojede ke zdi)
  druhaVlna: 0.25,          // s po první (Sahur je nad vlnou asi 0,5 s)
  dopad: 0.3,               // s – narovnání po dopadu (déle než druhaVlna)
};

// Útok "valčík": parket se rozsvěcuje v rytmu raz-dva-tři.
// Rozsvícená prkna za chvíli vzplanou – je potřeba doběhnout na jediné tmavé.
export const VALCIK = {
  uvod: 0.4,                // s – poklona (varování)
  pocetDob: [0, 8],      // kolik "dob" valčíku (valčík umí jen v zuřivosti)
  // s – jedna doba: rozsvícení → vzplanutí (normálně, zuřivý). Dvě prkna
  // daleko se dá doběhnout, v nejhorším případě s kotoulem.
  doba: [0.873, 0.81],
  vzplanuti: 0.18,          // s – jak dlouho prkno pálí (na konci doby)
  sirkaPrkna: 160,          // px – 8 prken přes sál
  vyskaPlamene: 230,        // px – vyšší než skok: plameny nejdou přeskočit
};

// Útok "pěna": ukloní se a ze šálku vyletí bubliny mléčné pěny.
// Plují za Sahurem a jedna po druhé na něj vyrazí (zamíří → výpad),
// prasknou až o podlahu nebo zeď. Uskočit nebo kotoulem skrz ni.
// Zasáhne-li jedna Sahura, ostatní už nezraní.
// Celý útok je krátký: baletka při něm stojí a dala by se moc dlouho
// trefovat. Mezi výpady je ale čas na další kotoul (0,45 s).
export const PENA = {
  odZdi: SIRKA_PLATNA * 0.25, // px – kde stojí (vždy na opačné půlce než Sahur)
  poklona: 0.265,           // s
  pocet: [3, 4],
  mezi: 0.095,              // s mezi bublinami
  rychlost: 190,            // px/s – jak rychle pluje za Sahurem
  prvniVypad: 0.45,         // s – kdy vyrazí první bublina
  odstupVypadu: 0.38,       // s – o kolik později vyrazí každá další (+ mezi)
  zamireni: 0.27,           // s – zachvěje se a zrůžoví (varování)
  rychlostVypadu: 1975,     // px/s
  polomer: 22,
  vyletRychlost: 600,       // px/s – vyletí ze šálku nahoru do stran
};

// Zařízení: konvička mléka. Na nejvyšší kostce ji Sahur pravým
// tlačítkem vylije do kávy – káva zbělá a baletce se krátce zamotá hlava.
export const MLEKO = {
  prahy: [0.6],             // na 60 % životů spadne do sálu (do té doby může přijít první káva)
  sirka: 48,
  vyska: 40,
  podilPoskozeni: 0.1,      // ubere desetinu životů
  drzeni: 2.2,              // s – s mlékem stojí hladina u stropu déle (čas ho vylít)
  beleni: 0.6,              // s – mléko teče a káva bělá
  omameni: 2.1,             // s po zmizení kostek (dopad ≈ 0,45 s, pak 1–2 míčky)
};

// Bálový sál: co se v něm hýbe (viz ballerina/sal.js).
export const SAL = {
  houpaniKlid: 0.03,        // rad – lustry se houpou pořád
  houpaniRana: 0.13,        // rad – o kolik víc po dopadu nebo ráně
  utlumeni: 0.5,            // za sekundu – jak rychle se zase uklidní
  hvezdaPoprve: 5,          // s – první padající hvězda
  hvezdaKazdych: 13,        // s
  hvezdaLeti: 1.1,          // s
  zrudnuti: 1.2,            // s – jak dlouho sál rudne, když se rozzuří
};

export const SCENKY_BALLERINA = {
  uvod: {
    priklouznuti: 0.9,      // s – přitančí zprava v piruetách
    poklona: 0.7,           // s – ukloní se publiku
  },
  porazka: {
    presun: 0.35,           // s – doprostřed
    celo: 0.9,              // s – ruka na čelo, zakloní se
    kymaceni: 1.3,          // s – kymácí se ze strany na stranu
    pad: 0.6,               // s – skácí se na zem
    rozliti: 1.3,           // s – káva se rozlévá kolem ní
    otres: 0.25,
    priblizeni: 1.12,
    oddaleni: 0.4,
    oponaPo: 1.5,           // s vleže, než se začne zavírat opona
    opona: 1.2,             // s – zavírání
    konec: 3,               // opona je zavřená
  },
};

// --- Ovládání ---
// Používáme "kódy kláves" (KeyW, KeyA…), ne znaky ("w", "a").
// Kód označuje FYZICKOU klávesu, takže ovládání funguje stejně
// na české i anglické klávesnici a nevadí ani zapnutý Caps Lock.
// Tlačítka myši si pojmenováváme sami (viz vstup.js).
// Tohle jsou výchozí klávesy, hráč si je může změnit (ovladani.js).
export const OVLADANI = {
  vlevo: 'KeyA',
  vpravo: 'KeyD',
  skok: 'KeyW',
  skrceni: 'KeyS',      // skrčení; na plošině S + W = seskok
  // Míčky Sahur odpaluje sám pořád dokola (automatická střelba) –
  // střílet se nic nestojí, takže by hráč stejně pořád držel tlačítko.
  kotoul: 'MysLeva',    // kotoul s nezranitelností
  zarizeni: 'MysPrava', // použití zařízení (raketa z RPG, mýdlo)
  menu: 'Escape',       // pauza v souboji
};

// Klávesy na dřevěné desce (pauza, prohra) – viz klavesaNaDesce v main.js.
export const OVLADANI_DESKY = {
  pokracovat: 'Space',  // konec pauzy
  restart: 'KeyR',      // restart bosse
  menu: 'Escape',       // zpět do menu – nejdřív se zeptá
  ano: 'Enter',
  ne: 'Escape',
};

// --- Barvy (dočasné, než budeme mít grafiku) ---
// Sépiové tóny už teď, ať si zvykáme na atmosféru starého filmu.
// --- Scénky (krátké, ať hra zůstane svižná) ---
// Úvod bosse: nízký přelet s jednou bombou, slétnutí na místo,
// cvaknutí čelistí a jmenovka. Při dalším pokusu jen krátká jmenovka.
// Po porážce: boss se ve spirále zřítí a Sahur třikrát ťukne pálkou.
// Úvod jde přeskočit libovolnou herní klávesou nebo kliknutím,
// porážka ne (hráč v zápalu boje mačká klávesy a odklikl by ji).
export const SCENKY = {
  uvod: {
    vyskaPreletu: 330,      // y bosse při nízkém přeletu
    rychlostPreletu: 2000,  // px/s
    bombaNadX: 700,         // nad jakým x pustí bombu
    rychlostPrisedani: 1500, // px/s – slétnutí shora na výchozí místo
    jmenovka: 2.1,          // s – jak dlouho boss při jmenovce cvaká čelistmi
    // Jméno pak zůstane, dokud hráč nestiskne klávesu. Výzva se ukáže
    // až po chvilce – kdo zrovna mačkal klávesy, neodklikne ji omylem.
    vyzvaPo: 0.5,           // s od zobrazení jména
  },
  porazka: {
    vzlet: 0.45,            // s – rychlý vzlet doprostřed nahoru
    nosDolu: 1.25,          // rad – sklon letadla ve vývrtce (π/2 = kolmo dolů)
    vyskaVzletu: 240,       // y středu bosse po vzletu
    spirala: 1.7,           // s – pád ve vývrtce nosem dolů
    otocek: 4,              // kolikrát se při pádu otočí
    polomerSpiraly: 130,    // px – jak široko krouží (na začátku pádu)
    odstupDopadu: 220,      // px od středu arény, kam dopadne (strana bez Sahura)
    vybuch: 1.2,            // s – exploze, rozletí se dvě půlky (pak ťuká Sahur)
    priblizeni: 1.15,       // jak moc se obraz přiblíží (1 = vůbec)
    oddaleni: 0.4,          // s po dopadu – návrat obrazu
    kourKazdych: 0.04,      // s – jak často se vypustí obláček kouře
    tuknuti: [0.3, 0.55, 0.8], // s od části 'lezi' – tři ťuknutí pálkou
    delkaTuknuti: 0.2,      // s – jedno ťuknutí (dolů a zpět)
    konec: 1.5,             // s po dopadu – od teď jde scénka odkliknout
    // s – o kolik scénka trvá ještě déle (doběh). Během doběhu ji
    // jde přeskočit kliknutím nebo klávesou; předtím ne (hráč v zápalu
    // boje mačká dál a odklikl by ji omylem). Platí pro oba bosse.
    dobeh: 1.2,
  },
};

export const BARVY = {
  pozadi: '#e8d9b5',
  podlaha: '#6b4a2b',
  plosina: '#a8763e',
  mic: '#fbf6e9',
  svyMicku: '#a3261b',
  mlade: '#8b8f83',             // mláďata Bombardira
  mladeTmave: '#4b5046',
  mladeBricho: '#d8d4be',
  zuby: '#fbf6e9',
  vybuch: '#e8892b',
  vybuchStred: '#f6d365',
  stin: 'rgba(43, 26, 14, 0.35)',
  zivotyBosse: '#a3261b',
  znacka: '#a3261b',
  kulka: '#2b1a0e',              // obrys náboje
  naboj: '#ffcf3a',
  zablesk: '#f6d365',            // svítící hlaveň před dávkou (varování)
  kourMotoru: '#4a4742',         // kouř z motorů zuřivého Bombardira
  prach: '#b5a68a',              // prach po dopadu letadla
  kour: '#8c8070',               // dohasínající výbuch (už neškodí)
  razovaVlna: '#6fdcff', // rázová vlna Bombardira
  vlna: '#7a5a3a',               // bahnitá vlna po dopadu Patapima
  vlnaOdlesk: '#c79a66',         // světlý odlesk na jejích hroudách
  rpg: '#556b2f',                // raketomet (olivový)
  raketa: '#3b3b3b',
  plamen: '#e8892b',            // varování, kam dopadne bomba
  hrac: '#c57f3f',               // dřevo Sahura
  hracStin: '#8a4f24',           // léta a stín na dřevě
  hracRez: '#f0c88f',            // světlý řez nahoře
  hracNos: '#dc9d5a',            // světlá místa: nos, líce, brada
  hracRty: '#a65a30',
  hracOboci: '#5a3216',
  hracPusa: '#5c1a17',
  hracDuhovka: '#8a4f22',
  hracObrys: '#2b1a0e',
  hracKotoul: '#ffe2ad',         // při kotoulu je světlý = nezranitelný
  text: '#2b1a0e',
  palka: '#e8c795',              // pálka Sahura
  // Bombardiro a letiště
  oblohaLetiste: '#a9cdd6',      // nahoře
  oblohaObzor: '#f3e3c0',        // u obzoru
  zareLetiste: '#e2703a',        // rudá záře, když boss zuří
  mrak: '#f7f3e6',
  mrakStin: '#dcdccf',
  hory: '#b4c5b8',
  kopce: '#c1c795',
  kopceTmave: '#a5ae78',
  budova: '#cfc09b',
  budovaStin: '#ab9c79',
  okno: '#8fbccb',
  vrata: '#9a8d70',
  rukav: '#e8892b',
  asfalt: '#5a554f',
  asfaltTmavy: '#4c4843',
  caraRanveje: '#e8e0c8',
  pytel: '#c9b48a',
  sud: '#a8452f',
  // Patapim a les
  mech: '#83a440',               // listí obra
  mechTmavy: '#5b7a2e',
  mechSvetly: '#a9c05c',
  vous: '#ddd596',
  kuze: '#f0c896',
  kuzeTmava: '#d29f68',
  korenNohy: '#8d6136',          // kořeny omotané kolem nohou, obočí
  jazyk: '#d9705f',
  duhovkaPatapima: '#3f8fc4',
  okoZurive: '#ffd9c2',
  duhovkaZuriva: '#e0281c',
  patapimZasah: '#f3f0d8',
  kmenStromu: '#6b4a2b',
  koruny: '#3f6a2c',
  les: {                         // kulisy lesa (patapim/les.js)
    oblohaNahore: '#cfe6d2', oblohaDole: '#f4f3d0',
    daleko: '#c3dabb', blizko: '#86ae8b',
    skala: '#8fa096', skalaSvetla: '#a9b8ab', mechSkaly: '#7fa666',
    voda: '#7cc0d8', vodaSvetla: '#dff4f7', breh: '#93ad78', louka: '#b4cf98',
    ker: '#6f9c63', kerSvetly: '#8db873',
    kuraTmava: '#523620', korunyTmave: '#305224',
    hlinaTmava: '#4a351e', hlinaSvetla: '#77593a', travaSvetla: '#97b84c',
  },
  hlina: '#5c4326',
  trava: '#6f8f3a',
  voda: 'rgba(70, 140, 200, 0.6)',
  vodaOkraj: '#d9eef9',
  kapka: '#5b9bd5',
  siska: '#8a5a2e',
  koren: '#5a3d22',
  korenSvetly: '#9c7245',
  kamen: '#8c8c84',
  kamenTmavy: '#6d6e68',
  kmen: '#8a5a32',
  kmenSvetly: '#b98549',
  kmenTmavy: '#5f3f22',
  mydlo: '#f4a6c6',
  bublina: '#ffffff',
  // Ballerina a bálový sál
  salStena: '#e9d6c0',
  salStenaTmava: '#cdb291',
  salSloup: '#f3e8d6',
  salOkno: '#2f3b5c',          // noc za okny
  salMesic: '#f6ecc8',
  zurivaObloha: '#a01c28', // okna sálu, když Ballerina zuří
  zurivyMesic: '#f0483a',  // její měsíc, svíčky a oči
  zaves: '#8e2a3a',
  zavesTmavy: '#6a1d2a',
  zlato: '#d8b25a',
  leskZlata: '#fff0bd',
  svicka: '#ffe9a8',
  parket: '#9a6a3c',
  parketSvetly: '#b07d4b',
  salco: '#f6efe2',            // šálek (hlava)
  kava: '#7b4a2a',
  kavaSvetla: '#c08a5a',
  pena: '#f3e2c4',
  ruzova: '#f2a7bd',
  cukr: '#fbf8f1',
  cukrStin: '#d8cfc0',
  ruzovaTmava: '#d97a96',
  kuzeBaletky: '#f6dcc2',
  ballerinaZasah: '#fff6ea',
  stuha: '#e7739a',
  stuhaSvetla: '#ffd1e0',
  nota: '#2b1a0e',
  talirek: '#fbf6e9',
  valcikSvit: 'rgba(255, 200, 90, 0.7)',
  valcikPlamen: '#ffb347',
  konvicka: '#b9c0c8',
  mleko: '#fffdf6',
};
