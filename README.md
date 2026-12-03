# TungTungTung.cz

Prohlížečová 2D plošinovka s boss souboji. Hlavní postava Tung Tung Tung Sahur
bojuje baseballovou pálkou proti brainrot bossům. Každý boss má pevné
(nenáhodné) vzorce útoků, které se hráč postupně učí.

Napsáno v čistém JavaScriptu (Canvas 2D, ES moduly), bez frameworků
a bez build kroku. Kód je podrobně komentovaný česky.

## Ovládání

| Klávesa | Akce |
|---|---|
| A / D | pohyb doleva / doprava |
| W | skok (po prohře: nový pokus) |
| S | skrčení |
| S + W | seskok z plošiny |
| levé tlačítko myši | úder pálkou do míčku (lze držet) |
| pravé tlačítko myši | kotoul s nezranitelností (na zemi i jednou ve vzduchu) |

## Spuštění na vlastním počítači

ES moduly nefungují při otevření souboru dvojklikem (`file://`),
stránku je potřeba servírovat přes lokální server. Ve složce projektu:

```
python -m http.server 8080
```

a pak otevřít http://localhost:8080

## Struktura

```
index.html      stránka se hrou (canvas)
css/styl.css    vycentrování a škálování plátna
js/main.js      vstupní bod – poskládá hru, řídí stavy (hra / prohra), spustí smyčku
js/config.js    všechna nastavitelná čísla (fyzika, ovládání, barvy)
js/smycka.js    herní smyčka s pevným časovým krokem
js/vstup.js     klávesnice a myš → stav "drží / právě stiskl"
js/hrac.js      postava hráče (chůze, skok, skrčení, kotoul, střelba, životy)
js/svet.js      aréna: plošiny, míčky, terč, sudy a jejich srážky
js/mic.js       baseballový míček
js/kolize.js    překryv dvou obdélníků (hitboxů)
js/casovac.js   přesné odpočítávání časovačů
js/rozhrani.js  srdíčka životů a obrazovka prohry
js/terc.js      DOČASNÝ cvičný terč (ve fázi 2 ho nahradí boss)
js/sud.js       DOČASNÝ kutálející se sud (ve fázi 2 ho nahradí boss)
favicon.svg     ikona webu
```

## Ladění

V konzoli prohlížeče (F12 → Console) je dostupný objekt `ladeni`:
`ladeni.hrac` (pozice, rychlost, životy…), `ladeni.svet`, `ladeni.stav`.
Hru jde i ručně krokovat: `ladeni.aktualizuj(1/60)` posune hru o jeden krok.

## Roadmapa

- [x] **Fáze 0** – repozitář, hosting, herní smyčka, pohyb obdélníku
- [x] **Fáze 1** – kompletní ovládání (skrčení, kotoul, střelba), plošiny, životy
- [ ] **Fáze 2** – první boss se vzorci útoků, výhra/prohra, nejlepší čas
- [ ] **Fáze 3** – grafika první úrovně (cutout animace, pozadí, filmový filtr)
- [ ] **Fáze 4** – menu, stav v URL a funkční historie prohlížeče, zadání a dokumentace
- [ ] **Fáze 5** – další bossové, interaktivní prvky, cutscény, zvuk
