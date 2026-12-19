# Homeoffice Simulator

Pixel-Art-Browserspiel im Stil früher 90er-Aufbauspiele: Arbeitstage im Homeoffice von 8 bis 17 Uhr, Tag für Tag bis zur Kündigung – wie ein Roguelite. Man wechselt zwischen Arbeiten, Zocken und Haushalt, balanciert drei Leisten (Chef-Verdacht, Haussegen, Zock-Tagesziel der Freunde) und den Teams-Status und kauft vom Gehalt Gadgets wie einen Maus-Jiggler.

Status: Prototyp (MVP-Schritt 13).

## Spielen

- Online: über GitHub Pages (Link in der Seitenleiste des Repos unter „Environments“ / „Deployments“)
- Lokal: Ordner mit einem kleinen Webserver öffnen, z. B.

  ```bash
  python3 -m http.server 8000
  ```

  und dann `http://localhost:8000` aufrufen. Direkt per Doppelklick auf `index.html` geht nicht, weil das Spiel ES-Module nutzt.

## Aufbau

Reines HTML/CSS/JavaScript, kein Build-Schritt, keine Abhängigkeiten.

| Datei | Inhalt |
|---|---|
| `index.html` | Seitengerüst, Startscreen, Leisten |
| `style.css` | Layout inkl. Mobile/Querformat |
| `src/main.js` | Einstieg, Spielschleife, Eingaben |
| `src/config.js` | Balancing-Werte, Gadgets, Ränge, Freunde |
| `src/state.js` | Spielzustand und Tagesablauf |
| `src/activities.js` | Arbeiten, Haushalt, Zocken, Laufwege |
| `src/events.js` | Kevins Anruf und weitere Störungen |
| `src/meta.js` | Roguelite-Schleife, Shop, Spielstand (localStorage) |
| `src/world.js` | Raum, Objekte, Klickflächen |
| `src/render.js` | Zeichnen auf dem Canvas |
| `src/sprites.js` | Pixel-Sprites, Palette, Schrift |
| `src/sound.js` | Chiptune-Sounds (Web Audio, keine Audiodateien) |
| `src/ui.js` | Anzeigen, Overlays, Statuszeile |
| `sw.js`, `manifest.webmanifest`, `icons/` | Web-App: Symbol auf dem Startbildschirm, Vollbild, offline spielbar |
| `tools/make-icons.py` | Erzeugt die App-Symbole (nicht Teil der Seite) |

## Als App installieren

Seite am Handy öffnen, dann „Zum Startbildschirm hinzufügen“ (iPhone: Teilen-Menü in Safari, Android: Chrome-Menü). Das Spiel startet dann im Vollbild und läuft auch offline. Neue Versionen lädt es im Hintergrund und übernimmt sie beim nächsten Start.

## Veröffentlichen

Jeder Push auf `main` veröffentlicht das Spiel automatisch über GitHub Pages (`.github/workflows/pages.yml`).
