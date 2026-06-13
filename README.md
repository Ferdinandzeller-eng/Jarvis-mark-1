# JARVIS — Personal AI Desktop Interface

Futuristische KI-Assistent Desktop-App, verbunden mit deinem n8n-Webhook.

## Download

Lade die neueste Version unter **[Releases](../../releases/latest)** herunter:

- **Windows**: `JARVIS-Setup-x.x.x.exe`
- **macOS**: `JARVIS-x.x.x.dmg`

## Beim ersten Start

1. App starten
2. **Name** eingeben (wie JARVIS dich ansprechen soll)
3. **Webhook-URL** deiner n8n-Instanz eingeben
4. Fertig — JARVIS ist bereit

Die Einstellungen lassen sich jederzeit über das **⚙ Zahnrad-Symbol** oben rechts ändern.

## Funktionen

- Texteingabe und Sprachsteuerung (Deutsch)
- Text-to-Speech Antworten
- Sprach-Anruf-Modus (kontinuierliches Zuhören)
- Automatisches Auflegen bei Verabschiedung

## Selbst bauen

```bash
# Dependencies installieren
bun install

# Im Dev-Modus starten
bun run electron:dev

# Installer bauen (lokal)
bun run electron:build
```

### Installer automatisch via GitHub Actions

Erstelle ein Git-Tag → GitHub baut automatisch Installer für Windows & macOS:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Der Installer erscheint dann unter **Releases** zum Download.

> Für den Icon müssen Dateien in `build-assets/` hinterlegt sein:
> `icon.ico` (Windows), `icon.icns` (macOS), `icon.png` (Linux, min. 512×512)
