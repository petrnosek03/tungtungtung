# TungTung.cz

Prohlížečová 2D plošinovka s boss souboji. Hlavní postava Tung Tung Tung Sahur
bojuje baseballovou pálkou proti brainrot bossům. Každý boss má pevné
(nenáhodné) vzorce útoků, které se hráč postupně učí.

Napsáno v čistém JavaScriptu (Canvas 2D, ES moduly), bez frameworků
a bez build kroku. Kód je podrobně komentovaný česky.

## Ovládání

| Klávesa | Akce |
|---|---|
| A / D | pohyb doleva / doprava |
| W | skok |
| S | skrčení *(fáze 1)* |
| levé tlačítko myši | úder pálkou do míčku *(fáze 1)* |
| pravé tlačítko myši | kotoul s nezranitelností *(fáze 1)* |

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
js/main.js      vstupní bod – poskládá hru a spustí smyčku
js/config.js    všechna nastavitelná čísla (fyzika, ovládání, barvy)
js/smycka.js    herní smyčka s pevným časovým krokem
js/vstup.js     klávesnice a myš → stav "drží / právě stiskl"
js/hrac.js      postava hráče (pohyb, skok, gravitace, kolize s podlahou)
favicon.svg     ikona webu
```

## Roadmapa

- [x] **Fáze 0** – repozitář, hosting, herní smyčka, pohyb obdélníku
- [ ] **Fáze 1** – kompletní ovládání (skrčení, kotoul, střelba), plošiny, životy
- [ ] **Fáze 2** – první boss se vzorci útoků, výhra/prohra, nejlepší čas
- [ ] **Fáze 3** – grafika první úrovně (cutout animace, pozadí, filmový filtr)
- [ ] **Fáze 4** – menu, stav v URL a funkční historie prohlížeče, zadání a dokumentace
- [ ] **Fáze 5** – další bossové, interaktivní prvky, cutscény, zvuk
