# Homeoffice Simulator – Arbeitsregeln für Claude

Pixel-Art-Browserspiel. Man versucht im Homeoffice möglichst faul zu sein, ohne dass Chef und Familie es merken. Roguelite-Struktur: Tag für Tag bis zur Kündigung, Gadgets und Geld bleiben erhalten.

- Live: https://hanni1337.github.io/homeoffice-simulator/
- Roadmap, Feedback und offene Entscheidungen: Projektdokument `claude/feedback-naechste-version.md` im claude.ai-Projekt „Spiel: Home Office Simulator“. Vor jedem neuen Feature lesen.

## Kommunikation

- Der Projektinhaber ist kein Spieleentwickler, aber technisch versiert. Antworten auf Deutsch, kurz, ohne Fachjargon-Ballast.
- Vor größeren Änderungen am Spielgefühl (Balancing, neue Mechaniken) kurz den Plan nennen; kleine Korrekturen direkt umsetzen.
- Werte, die der Projektinhaber noch nicht bestätigt hat (Preise, Zeiten), als Vorschlag kennzeichnen.

## Technik

- Reines HTML, CSS und JavaScript (ES-Module). Kein Build-Schritt, kein npm, keine externen Bibliotheken oder CDNs. So bleibt es.
- Alles wird auf ein Canvas von 320×200 Pixeln gezeichnet und hochskaliert. Pixel-Art bleibt pixelig: keine Weichzeichnung, ganzzahlige Koordinaten.
- Sounds werden per Web Audio im Browser erzeugt (Chiptune). Keine Audiodateien.
- Muss am PC und am Handy im Querformat funktionieren (Touch, Vollbild, Handy-Ausschnitt `VIEW_HOUSE` in `main.js`).

## Wo was hingehört

| Datei | Inhalt |
|---|---|
| `src/config.js` | **Alle** Balancing-Werte, Gadgets, Ränge, Freunde, Titel. Neue Zahlen kommen hierher, nicht in die Logik. Raten pro Spielminute, Dauern in Spielminuten. |
| `src/state.js` | Spielzustand eines Tages, Zeitfortschritt |
| `src/activities.js` | Arbeiten, Zocken, Haushalt, Laufen, Teams-Status, Aufgaben |
| `src/events.js` | Kevins Anruf und weitere Störungen |
| `src/meta.js` | Roguelite-Schleife über Tage hinweg, Shop, Spielstand in `localStorage` |
| `src/world.js` | Raum, Objekte, Klickflächen |
| `src/render.js` | Zeichnen |
| `src/sprites.js` | Sprites als Pixel-Arrays, Palette, Pixel-Schrift |
| `src/sound.js` | Sounds |
| `src/ui.js` | HTML-Anzeigen, Overlays, Statuszeile |
| `src/main.js` | Spielschleife, Eingaben, Ablauf zwischen Tagen, Anmeldung des Service Workers |
| `sw.js` | Service Worker (offline, Updates). **Neue Dateien in `FILES` eintragen.** `__BUILD__` ersetzt der Workflow durch die Commit-Kennung. |
| `manifest.webmanifest` | Steckbrief der Web-App (Name, Symbol, Vollbild, Querformat) |
| `icons/` | App-Symbole; erzeugt mit `python3 tools/make-icons.py` (Pillow), nicht von Hand bearbeiten |

Neue Ordner oder Dateien im Hauptverzeichnis müssen auch in `.github/workflows/pages.yml` (Schritt „Seite zusammenstellen“) stehen, sonst fehlen sie online.

## Spielstand

- Gespeichert in `localStorage` unter `homeoffice-simulator.save`, mit `VERSION` in `meta.js`.
- Ändert sich die Struktur des Spielstands, `VERSION` erhöhen. Achtung: Das setzt bei allen Spielern den Fortschritt zurück. Den Projektinhaber vorher fragen.

## Arbeitsablauf

1. Änderungen direkt auf `main` committen und pushen; Commit-Nachrichten auf Deutsch, kurz, was sich für den Spieler ändert.
2. Commit-Autor: `Hanni1337 <Hanni1337@users.noreply.github.com>`. Keine Klarnamen oder privaten Angaben in Code, Commits oder Dokumenten.
3. Jeder Push auf `main` veröffentlicht automatisch über GitHub Actions (`.github/workflows/pages.yml`, dauert ca. 1 Minute). Nach dem Push prüfen, ob der Lauf erfolgreich war (`gh run list`).
4. Vor dem Push selbst testen: lokal mit `python3 -m http.server` starten und die Seite im Browser ansehen; keine Fehler in der Konsole.
5. Nach jedem fertigen Feature die Roadmap im Projektdokument aktualisieren (was gebaut ist, Abweichungen, offene Punkte).
6. Größere Experimente (z. B. Prototyp der Karriereleiter-Animation) in einem eigenen Branch oder einer eigenen Datei, bis der Projektinhaber sie freigibt.
