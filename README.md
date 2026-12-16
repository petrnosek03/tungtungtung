# Dobrodružství Tung Tung Tung Sahura

**Hrát: https://tungtungtung.cz** (počítač, klávesnice a myš)

Prohlížečová 2D plošinovka s boss souboji. Hlavní postava Tung Tung Tung Sahur
bojuje baseballovou pálkou proti brainrot bossům. Každý boss má sadu
útoků s pevnými vzorci, které se hráč postupně učí; pořadí útoků se losuje.

Hra je „boss rush“: bossové jdou za sebou (Bombardiro Crocodilo →
Brr Brr Patapim → Ballerina Cappuccina), čas běží přes celý běh. Životy
se mezi bossy nedoplňují – po poraženém bossovi +1. Po prohře jde
zkusit znovu toho samého bosse. U prvního je to nový běh (3 životy, čas
od nuly), u dalších začne Sahur jen se dvěma životy a čas běží dál.

Nejlepší časy se zapisují do online žebříčku společného pro všechny hráče
(databáze Supabase). Server si sám měří každý souboj a nemožně rychlé
běhy nezapíše.

Napsáno v čistém JavaScriptu (Canvas 2D, ES moduly), bez frameworků
a bez build kroku. Kód je podrobně komentovaný česky.

## Ovládání

| Klávesa | Akce |
|---|---|
| A / D | pohyb doleva / doprava |
| W | skok |
| Esc | pauza; na desce zpět do menu (zeptá se) |
| R | na desce: restart bosse |
| mezerník | na desce: konec pauzy |
| S | skrčení |
| S + W | seskok z plošiny |
| levé tlačítko myši | kotoul s nezranitelností (na zemi i jednou ve vzduchu) |
| pravé tlačítko myši | použití zařízení (raketa z RPG, mýdlo, mléko) |

Pohyb, skok, skrčení, kotoul a zařízení si hráč může v menu (Ovládání)
přenastavit na jiné klávesy. Prohlížeč si je zapamatuje.

Míčky Sahur odpaluje pálkou automaticky, jednou za sekundu.

## Spuštění na vlastním počítači

ES moduly nefungují při otevření souboru dvojklikem (`file://`),
stránku je potřeba servírovat přes lokální server. Ve složce projektu:

```
python server.py
```

a pak otevřít http://localhost:8080

`server.py` je obyčejný Python server, který navíc prohlížeči zakazuje
ukládat soubory do mezipaměti – jinak by se po úpravě kódu mohla načíst
stará verze některých souborů a hra by se rozbila.

## Struktura

```
index.html      stránka se hrou (canvas)
server.py       vývojový server bez mezipaměti
css/styl.css    vycentrování a škálování plátna
js/main.js      vstupní bod – poskládá hru, řídí stavy (hra / prohra / výhra), spustí smyčku
js/nacti.js     spustí hru vždy v nejnovější verzi (kontrola souborů v prohlížeči)
js/config.js    všechna nastavitelná čísla (fyzika, ovládání, boss, barvy)
js/smycka.js    herní smyčka s pevným časovým krokem, limit FPS
js/plynulost.js plynulé kreslení mezi kroky (rychlé monitory)
js/nastaveni.js okno Nastavení: záložky a uložené volby
js/jazyk.js     překlad textů (čeština je v kódu, ostatní jazyky ve slovnících)
js/anglictina.js  anglický slovník
js/volbaJazyka.js  rozbalovací seznam jazyků (Nastavení → Preference)
js/postavy.js   za koho se hraje (Sahur, Cappuccino)
js/obtiznost.js pravidla obtížností (Lehká, Normální, Krvavý měsíc)
js/volbaObtiznosti.js  prkno s obtížností pod deskou menu
js/mesic.js     krvavý měsíc (menu a vedle času ve hře)
js/vstup.js     klávesnice a myš → stav "drží / právě stiskl"
js/ovladani.js  přenastavení kláves (Nastavení → Ovládání)
js/zvuky.js     přehrávání zvuků a hlasitost
js/syntezator.js  vyrobí zvuky výpočtem podle receptů (žádné zvukové soubory)
js/zvuky-sahura.js  recepty na zvuky Sahura a společné zvuky
js/hrac.js      postava hráče (chůze, skok, skrčení, kotoul, střelba, životy)
js/sahur.js     kresba Sahura (špalek, obličej, ruce, nohy, pálka)
js/svet.js      aréna: seznam bossů, plošiny, míčky, boss, střely bosse a jejich srážky
js/boss.js      společný základ bossů (výběr útoků, vztek, zásahy, zařízení)
js/plosina.js   plošina (i pohyblivá – nese hráče, který na ní stojí)
js/predmety.js  padající předmět se zařízením (společné pro RPG, mýdlo i mléko)
js/prostredi.js pozadí arén: letiště, les a bálový sál
js/mic.js       baseballový míček
js/kolize.js    překryv dvou obdélníků (hitboxů)
js/casovac.js   přesné odpočítávání časovačů
js/rozhrani.js  životy (míčky), životy bosse, formát času, prkno s nápisem
js/deska.js     dřevěná deska: pauza (Esc), prohra, výhra
js/menu.js      obrázek v úvodním menu (postavy ve večerní krajině)
js/rpg.js       RPG: předmět v aréně, raketa (zařízení na Bombardira)
js/scenky.js    scénky: úvod bosse (jméno + "stiskni klávesu") a jeho porážka
js/zebricek.js  jméno hráče a online žebříček (Supabase)
databaze/zebricek.sql  tabulky, funkce a anticheat žebříčku
js/bombardiro/  boss Bombardiro Crocodilo
  bombardiro.js   boss: jeho útoky, ústí hlavní, sestřelení
  zvuky.js        recepty na zvuky Bombardira
  kresba.js       vzhled letadla-krokodýla a bomby
  pohyb.js        plynulé animace, kouř, prach, nábojnice (jen pro oko)
  rozpad.js       konec Bombardira – exploze a dvě půlky letadla
  letiste.js      kulisy letiště (radar, mraky, hangár, rudá obloha v zuřivosti)
  nalet.js        útok nálet – přelet horem a shazování bomb
  bomba.js        značka dopadu, bomba se stínem a její výbuch
  kulomet.js      útok kulomet – vysoké dávky (skrčit), nízké (skočit), stěna (kotoul)
  stremhlav.js    útok střemhlav – míření, pád, rázové vlny
  mladata.js      útok mláďata – malí krokodýli se plazí a skočí (obloukem nebo rovně)
  rotace.js       útok smrtící rotace – otočka a věnec kulek do všech stran
  sestreleni.js   boss sestřelený raketou – pád, ležení, vzlet
js/patapim/     boss Brr Brr Patapim – lesní obr
  zvuky.js        recepty na zvuky Patapima
  patapim.js      boss: tělo z dílů, chodidla jako hitboxy, uklouznutí na mýdle
  seskok.js       útok seskok – výskok, stín nad Sahurem, dopad (od půlky životů vlny)
  prebeh.js       útok přeběh – rozběh přes arénu, náraz do zdi (omámení)
  plac.js         útok brek – obr se rozbrečí, slzy mu stříkají z očí obloukem do stran
  sisky.js        útok šišky – padají z korun se stínem, každá vlna jinam
  koreny.js       útok kořeny – prasklina pod Sahurem, pak vyrazí kořen
  kamen.js        útok kámen – rychlé kutálející a skákající balvany
  povoden.js      útok povodeň – vlna vody, plovoucí kmeny (zachrání kterýkoli); obr je nezranitelný
  mydlo.js        mýdlo: předmět, položené mýdlo a jeho kreslení
  uklouznuti.js   uklouzne na mýdle – pád na záda, leží (snadný cíl)
  scenky.js       úvod (seskočí do arény, "!!!") a porážka (padne jako strom)
js/ballerina/   boss Ballerina Cappuccina – finální boss v bálovém sále
  ballerina.js    boss: kresba z dílů (šálek místo hlavy), pózy, klouzání, finále (tma + reflektor)
  oblicej.js      výrazy ve tváři (oči + pusa + obočí)
  sal.js          bálový sál: okna s nocí, lustry, světla, odrazy a opona
  stuha.js        útok stuha – třpytivý pás, pak švih přes celý pás (jen kotoul)
  talirky.js      útok talířky – talíř se roztříští, čas se zpomalí, najít mezeru
  noty.js         útok noty – melodie po osnově: nízká (skok), vysoká (skrčení), velká (kotoul)
  jete.js         útok grand jeté – 1–2 skoky obloukem na Sahura, vlny po parketu (skok)
  valcik.js       útok valčík – prkna v rytmu vzplanou (i přes skok), tmavé prkno se posouvá
  kava.js         útok káva – sál se zaplní kávou skoro ke stropu, nahoru po kostkách cukru
  pena.js         útok pěna – bubliny ze šálku plují za Sahurem a vyrážejí na něj, míček je rozprskne
  mleko.js        konvička mléka: předmět a její kreslení
  kresba.js       sdílené drobné kresby (talířek)
  zvuky.js        recepty na zvuky Balleriny
  scenky.js       úvod (přitančí, poklona, lístky růží) a porážka (dotočí se a usedne)
coop.html       stará adresa hry pro dva, přesměruje na hlavní stránku
js/coop/        hra pro dva přes internet (menu Hrát → Dva hráči)
  coop.js         připojení a průběh hry pro dva (volá ho main.js)
  spojeni.js      spojí dva prohlížeče přes kód (WebRTC, seznámí je Supabase)
  souhra.js       posílá stisky kláves, aby oba počítače počítaly stejnou hru
  souboj.js       běh dvou hráčů přes všechny bosse
  cappuccino.js   druhá postava Cappuccino Assassino (jen vzhled, pravidla má Sahurova)
favicon.svg     ikona webu
```

## Bossové: jak vybírají útoky

Útoky se střídají v kolech jako zamíchané karty: každý přijde jednou
v náhodném pořadí, pak se zamíchá znovu. Tři útoky po sobě jsou vždy různé.
Každý boss má dvě fáze: normální a zuřivou (pod polovinou životů) –
kratší pauzy, těžší útoky a nové kolo.

Přednost mají útoky kvůli zařízení (raketa → nálet, mýdlo → přeběh,
mléko → káva) a valčík, kterým začíná zuřivost Balleriny. Káva a povodeň
chodí jen občas.

Míček ubere 5 životů. Životy bossů (140 / 220 / 210) jsou spočítané tak,
aby každý souboj trval asi 50 s.

Bossové nejdou trefit kdykoli – každý má „okna“:
- **Bombardiro** létá vysoko; trefit jde hlavně po střemhlavém pádu nebo sestřelení.
- **Patapim** je na zemi a trefit jde skoro pořád (kromě seskoku – to je mimo
  obrazovku a povodně, kdy ho chrání bublina), má proto víc životů.
- **Ballerina** tančí na zemi, ale často klouže a skáče. Sál je potemnělý
  a svítí na ni reflektor; rozsvítí se, jen když se jí po mléku motá hlava.

Každý boss má své zařízení, které padá do arény při ztrátě životů
a ubere mu desetinu životů:
- **RPG** (Bombardiro) – raketa ho sestřelí; dokud ji Sahur drží, létá Bombardiro
  častěji náletem.
- **Mýdlo** (Patapim) – Sahur ho položí na zem; když na něj Patapim šlápne
  (přeběh, dopad seskoku), uklouzne, spadne na záda a chvíli leží.
- **Mléko** (Ballerina) – kdo ho sebere, vyvolá druhou kávu; na nejvyšší
  kostce cukru ho Sahur pravým tlačítkem vylije, káva zbělá a baletce se
  zamotá hlava. Zasáhne-li ho káva nebo to nestihne, o mléko přijde.

## Ladění

Na vlastním počítači (localhost) je v konzoli prohlížeče (F12 → Console)
dostupný objekt `ladeni`:
`ladeni.hrac` (pozice, rychlost, životy…), `ladeni.svet`, `ladeni.stav`.
Hru jde i ručně krokovat: `ladeni.aktualizuj(1/60)` posune hru o jeden krok.
`ladeni.novaHra()` spustí nový běh.

Pro testování jdou do adresy přidat parametry (takový běh se nezapíše
do žebříčku):
- `?boss=2` – začne rovnou druhým bossem (`?boss=3` třetím),
- `?zivoty=30` – boss začne s 30 % životů.

## Stav

- [x] ovládání, plošiny, životy
- [x] tři bossové se dvěma fázemi, zařízeními a scénkami
- [x] grafika a animace kreslené kódem
- [x] menu, pauza, online žebříček, vlastní doména
- [ ] školní dokumentace

Autor: Petr Nosek
