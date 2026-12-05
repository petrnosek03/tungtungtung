# TungTungTung.cz

Prohlížečová 2D plošinovka s boss souboji. Hlavní postava Tung Tung Tung Sahur
bojuje baseballovou pálkou proti brainrot bossům. Každý boss má sadu
útoků s pevnými vzorci, které se hráč postupně učí; pořadí útoků se losuje.

Napsáno v čistém JavaScriptu (Canvas 2D, ES moduly), bez frameworků
a bez build kroku. Kód je podrobně komentovaný česky.

## Ovládání

| Klávesa | Akce |
|---|---|
| A / D | pohyb doleva / doprava |
| W | skok (po prohře: nový pokus) |
| S | skrčení |
| S + W | seskok z plošiny |
| levé tlačítko myši | kotoul s nezranitelností (na zemi i jednou ve vzduchu) |
| pravé tlačítko myši | výstřel rakety (jen po sebrání RPG) |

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
js/config.js    všechna nastavitelná čísla (fyzika, ovládání, boss, barvy)
js/smycka.js    herní smyčka s pevným časovým krokem
js/vstup.js     klávesnice a myš → stav "drží / právě stiskl"
js/hrac.js      postava hráče (chůze, skok, skrčení, kotoul, střelba, životy)
js/svet.js      aréna: plošiny, míčky, boss, střely bosse a jejich srážky
js/mic.js       baseballový míček
js/kolize.js    překryv dvou obdélníků (hitboxů)
js/casovac.js   přesné odpočítávání časovačů
js/rozhrani.js  životy (míčky), životy bosse, obrazovky konce, formát času
js/rpg.js       RPG: předmět v aréně, raketa
js/scenky.js    scénky: úvod bosse (dá se přeskočit) a jeho porážka
js/zebricek.js  jméno hráče a žebříček dokončených běhů (zatím v prohlížeči)
js/bombardino/  boss Bombardino Crocodilo
  bombardino.js   boss: výběr útoků (náhodně z dostupných), vztek, zásahy
  nalet.js        útok nálet – přelet horem a shazování bomb
  bomba.js        značka dopadu, bomba se stínem a její výbuch
  kulomet.js      útok kulomet – vysoké dávky (skrčit), nízké (skočit), stěna (kotoul)
  stremhlav.js    útok střemhlav – míření, pád, rázové vlny
  sestreleni.js   boss sestřelený raketou – pád, ležení, vzlet
favicon.svg     ikona webu
```

## Boss: jak vybírá útoky

Útoky se losují náhodně z těch, které boss zrovna umí, ale nikdy ne
stejný dvakrát po sobě. Se ztrátou životů roste „vztek“ (0 / 1 / 2):
kratší pauzy a víc dávek kulometu – bez viditelných fází. Útok jde vynutit
(`vynutUtok`), pak přijde hned po dokončení toho současného.

## Ladění

V konzoli prohlížeče (F12 → Console) je dostupný objekt `ladeni`:
`ladeni.hrac` (pozice, rychlost, životy…), `ladeni.svet`, `ladeni.stav`.
Hru jde i ručně krokovat: `ladeni.aktualizuj(1/60)` posune hru o jeden krok.
`ladeni.novaHra()` spustí nový souboj.

## Roadmapa

- [x] **Fáze 0** – repozitář, hosting, herní smyčka, pohyb obdélníku
- [x] **Fáze 1** – kompletní ovládání (skrčení, kotoul, střelba), plošiny, životy
- [ ] **Fáze 2** – první boss se vzorci útoků, výhra/prohra, nejlepší čas
- [ ] **Fáze 3** – grafika první úrovně (cutout animace, pozadí, filmový filtr)
- [ ] **Fáze 4** – menu, stav v URL a funkční historie prohlížeče, zadání a dokumentace
- [ ] **Fáze 5** – další bossové, interaktivní prvky, cutscény, zvuk
