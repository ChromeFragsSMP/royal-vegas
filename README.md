# royal-vegas

**Royal Vegas 3D** ist ein deutschsprachiges 3D-Casino für den Browser, komplett in einer HTML-Datei. Gespielt wird nur mit Spielgeld.

Zum Spielen `index.html` herunterladen und im Browser öffnen. Beim Start wird eine Internetverbindung gebraucht, weil three.js und die Schriften nachgeladen werden.

## Inhalt

- Sieben Spiele: Roulette, Blackjack, Texas Hold'em, Baccarat, Craps, Spielautomat und Glücksrad
- Karriere in sechs Kapiteln, Pokerturnier, 26 Trophäen und Garderobe
- Straße mit Betteln, Pfandflaschen, Polizei und dem Geldeintreiber Bruno
- Croupiers und Gäste mit Bewegungsaufnahmen, deutschen Stimmen, Musik und Kameraregie

## Dateien

| Pfad | Zweck |
| --- | --- |
| `index.html` | das fertige Spiel |
| `original.html` | die erste Fassung, aus der Teile übernommen werden |
| `quellen/src` | Programmteile, Reihenfolge siehe `quellen/assemble.py` |
| `quellen/data` | gepackte Figuren, Bewegungen, Stimmen, Musik und Geräusche |
| `quellen/tools` | Werkzeuge, mit denen die Daten erzeugt wurden |
| `quellen/tests` | Prüfskripte für Playwright |

Neu bauen, nach Änderungen in `quellen/src`:

```bash
python3 quellen/assemble.py
```

Die Skripte in `quellen/tools` und `quellen/tests` stammen aus der Entwicklungsumgebung. Sie enthalten feste Pfade und brauchen Rohdaten, die hier nicht beiliegen. Zum Bauen des Spiels sind sie nicht nötig.

## Verwendetes Material

- Figuren: MakeHuman (CC0)
- Bewegungen: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, gefördert durch NSF EIA-0196217
- Stimmen: Computerstimmen auf Basis der freien Aufnahmen Thorsten und Kerstin (CC0)
- Geräusche: Kenney (CC0) und eigene Synthese
- Instrumente: MuseScore General (MIT)
- Schriften: Barlow und Limelight (OFL)
- 3D-Technik: three.js (MIT)
