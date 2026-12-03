# =============================================================
# server.py – jednoduchý vývojový server pro spuštění hry lokálně
# =============================================================
# Proč ne jen "python -m http.server"? Ten prohlížeči neříká, jestli
# si soubory smí ukládat do mezipaměti (cache). Prohlížeč si je pak
# občas nechá a po úpravě kódu načte STAROU verzi některých souborů –
# hra se rozbije, i když je kód v pořádku.
#
# Tenhle server dělá totéž, ale ke každé odpovědi přidá hlavičku
# "Cache-Control: no-store" = "neukládej si to, vždy si řekni o nové".
#
# Spuštění (ve složce projektu):   python server.py
# Pak otevřít:                     http://localhost:8080
# =============================================================

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8080
SLOZKA = Path(__file__).parent  # složka, ve které leží tento soubor


class BezCacheHandler(SimpleHTTPRequestHandler):
    """Obsluha požadavků, která zakazuje ukládání do mezipaměti."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    handler = partial(BezCacheHandler, directory=str(SLOZKA))
    with ThreadingHTTPServer(("", PORT), handler) as server:
        print(f"Hra běží na http://localhost:{PORT}  (ukončení: Ctrl+C)")
        server.serve_forever()
