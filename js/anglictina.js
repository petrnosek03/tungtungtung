// =============================================================
// anglictina.js – anglický slovník (český text → anglický)
// =============================================================
// Klíč musí být přesně stejný jako text v kódu nebo v index.html.
// {cas}, {kdo}… jsou místa, kam hra doplní hodnotu.
// =============================================================

export const ANGLICTINA = {
  // --- Stránka ---
  'tungtungtung.cz – Dobrodružství Tung Tung Tung Sahura': 'tungtungtung.cz – The Adventures of Tung Tung Tung Sahur',
  'Tung Tung Tung Sahur – 2D plošinovka s boss souboji proti brainrot postavám. Hraj přímo v prohlížeči.':
    'Tung Tung Tung Sahur – a 2D platformer with boss fights against brainrot characters. Play right in your browser.',
  'Dobrodružství Tung Tung Tung Sahura': 'The Adventures of Tung Tung Tung Sahur',
  'Tvůj prohlížeč nepodporuje element canvas, hru proto nelze spustit.':
    'Your browser does not support the canvas element, so the game cannot run.',

  // --- Menu ---
  'Dobrodružství': 'The Adventures of',
  'Tung Tung Tung Sahura': 'Tung Tung Tung Sahur',
  'Zpět': 'Back',
  'Hrát': 'Play',
  'Žebříček': 'Leaderboard',
  'Nastavení': 'Settings',
  'Jméno': 'Name',
  'Jeden hráč': 'One player',
  'Dva hráči': 'Two players',

  // --- Obtížnosti ---
  'Obtížnost': 'Difficulty',
  'Lehká': 'Easy',
  'Normální': 'Normal',
  'Krvavý měsíc': 'Blood Moon',
  'Bez zuřivosti, slabší bossové, po pádu 3 životy': 'No rage, weaker bosses, 3 lives after a defeat',
  'Bossové zuří od půlky, po pádu 2 životy': 'Bosses rage at half health, 2 lives after a defeat',
  'Zuřivost hned, bez zařízení, po pádu 1 život': 'Instant rage, no gadgets, 1 life after a defeat',

  // --- Hra pro dva: připojení ---
  'Založit hru': 'Host game',
  'Zkopírovat': 'Copy',
  'Zkopírovat odkaz': 'Copy link',
  'Zkopírováno': 'Copied',
  'Nejde': 'Failed',
  'Kód od kamaráda': 'Code from a friend',
  'Kód': 'Code',
  'Připojit': 'Join',
  'Kód má 5 znaků': 'The code has 5 characters',
  'Kód nenalezen': 'Code not found',
  'Server teď nejde, zkus to za chvíli': 'The server is down, try again in a moment',
  'Spojení spadlo': 'Connection lost',
  'Nepodařilo se spojit': 'Could not connect',
  'Vaše sítě se neumí spojit, zkuste jiný internet': 'Your networks cannot connect, try a different internet connection',
  'Kamarád se odpojil': 'Your friend disconnected',
  'Kamarád neodpovídá': 'Your friend is not responding',
  'Hry se rozešly, řekni to Petrovi': 'The games went out of sync, please tell Petr',

  // --- Deska ve hře ---
  'Pauza': 'Paused',
  'Pokračovat': 'Resume',
  'Restart bosse': 'Restart boss',
  'Hrát znovu': 'Play again',
  'Zpět do menu': 'Back to menu',
  'Zpět do menu?': 'Back to menu?',
  'Rozehraný běh skončí': 'Your current run will end',
  'Ano': 'Yes',
  'Ne': 'No',
  'Čas: {cas}': 'Time: {cas}',
  '{kdo} padl!': '{kdo} is down!',
  'Padli jste oba!': "You're both down!",
  'Nový pokus začne od 0:00': 'A new attempt starts from 0:00',
  'Čas běží dál: {cas}': 'The clock keeps running: {cas}',
  '{kdo} poražen!': '{kdo} defeated!',
  '{kdo} poražena!': '{kdo} defeated!',
  '{kdo} je mimo hru': '{kdo} is away',
  ' (životy: {pocet})': ' (lives: {pocet})',
  'Mezerník = pokračovat      R = restart      Esc = menu': 'Space = resume      R = restart      Esc = menu',
  'Mezerník = pokračovat      R = restart': 'Space = resume      R = restart',
  'Enter = ano      Esc = ne': 'Enter = yes      Esc = no',

  // --- Nápisy na plátně ---
  'Stiskni libovolnou klávesu pro začátek souboje': 'Press any key to start the fight',
  'Čeká se na tebe': 'Waiting for you',
  'Čeká se na kamaráda': 'Waiting for your friend',
  '{fps} FPS   odezva {ms} ms   záseky {zaseky}': '{fps} FPS   ping {ms} ms   stalls {zaseky}',

  // --- Žebříček ---
  'Režim': 'Mode',
  'Od každého jen nejlepší čas': 'Best time per player only',
  'Načítám…': 'Loading…',
  'Žebříček se nepodařilo načíst, zkus to za chvíli': 'Could not load the leaderboard, try again in a moment',
  'Zatím nikdo, buď první!': 'Nobody yet, be the first!',
  'Ukládám…': 'Saving…',
  'Nový rekord!': 'New record!',
  '{misto}. místo v žebříčku': '#{misto} on the leaderboard',
  'Do žebříčku se nezapsalo': 'Not saved to the leaderboard',

  // --- Nastavení ---
  'Zavřít': 'Close',
  'Zvuk': 'Sound',
  'Ovládání': 'Controls',
  'Obraz': 'Display',
  'Preference': 'General',
  'Hlasitost': 'Volume',
  '{hlasitost} %': '{hlasitost}%',
  'Limit FPS': 'FPS limit',
  'Bez limitu': 'Unlimited',
  'Ukazatele výkonu': 'Performance stats',
  'Vypnuto': 'Off',
  'Zapnuto': 'On',
  'Postava': 'Character',
  'Jazyk': 'Language',
  'Změna postavy platí od dalšího souboje': 'A new character applies from the next fight',

  // --- Ovládání ---
  'chůze vlevo': 'walk left',
  'chůze vpravo': 'walk right',
  'skok': 'jump',
  'skrčení': 'crouch',
  'kotoul': 'roll',
  'použití zařízení': 'use gadget',
  'Klikni na klávesu a změň ji': 'Click a key to change it',
  'Výchozí': 'Default',
  'chybí': 'missing',
  'stiskni klávesu…': 'press a key…',
  'Stiskni klávesu nebo tlačítko myši': 'Press a key or a mouse button',
  'Chybí: {akce}': 'Missing: {akce}',
  'Tahle klávesa nejde': 'This key cannot be used',
  'Tohle tlačítko nejde': 'This button cannot be used',
  'levé tlačítko myši': 'left mouse button',
  'pravé tlačítko myši': 'right mouse button',
  'kolečko myši': 'mouse wheel',
  'šipka vlevo': 'left arrow',
  'šipka vpravo': 'right arrow',
  'šipka nahoru': 'up arrow',
  'šipka dolů': 'down arrow',
  'mezerník': 'space',
  'levý Shift': 'left Shift',
  'pravý Shift': 'right Shift',
  'čárka': 'comma',
  'tečka': 'period',
  'pomlčka': 'hyphen',

  'Hra potřebuje zapnutý JavaScript. Zapni ho prosím v nastavení prohlížeče.':
    'The game needs JavaScript. Please turn it on in your browser settings.',
};
