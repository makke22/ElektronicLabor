# ElektroLab

**Elektronik-Grundlagen interaktiv simulieren, messen und üben.**
Eine offline-fähige Web-App (PWA) für Elektro-Lehrlinge der Berufsgrundstufe am BBZ Bruneck (Südtirol).

**Live:** https://makke22.github.io/ElektronicLabor/

![Startseite, helles Erscheinungsbild](docs/screenshots/phase2-home-light.png)

| Dunkel                                                      | iPad hochkant                                               |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| ![Startseite dunkel](docs/screenshots/phase2-home-dark.png) | ![iPad hochkant](docs/screenshots/phase2-ipad-portrait.png) |

## Module

| Grundlagen                                                                    | Messen & Aufbauen                                  | Bauteile                  | Wechselstrom & Felder        |
| ----------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------- | ---------------------------- |
| Ohmsches Gesetz · Reihenschaltung · Parallelschaltung · Gemischte Schaltungen | Messtechnik mit virtuellem Multimeter · Breadboard | LED · Kondensator · Spule | Transformator · Schwingkreis |

Jedes Modul hat drei Ansichten: **Entdecken** (frei experimentieren), **Erklären** (Theorie mit Formel), **Üben** (Aufgaben mit automatischer Kontrolle, Toleranz ±2 %).

## Grundsätze

- **Normen:** CEI / CEI EN (IEC) – Schaltzeichen CEI EN 60617, Formelzeichen CEI EN 60027, Farbcode CEI EN 60062, E-Reihen CEI EN 60063, Messgeräte CEI EN 61010, Leiterfarben CEI EN 60445.
- **Datenschutz:** kein Konto, kein Tracking, kein Server. Alles läuft auf dem Gerät.
- **Geräte:** iPad, Chromebook, Windows 11; funktioniert offline (Schul-WLAN).
- **Barrierefreiheit:** WCAG 2.1 AA, Tastatur, Screenreader, Hell/Dunkel, reduzierte Bewegung.

## Entwicklung

Voraussetzung: Node.js 22.

```bash
npm ci
npm run dev        # Entwicklungsserver
npm test           # Unit- und Komponenten-Tests
npm run e2e        # Playwright
npm run build      # Produktions-Build
```

Projektregeln: [`CLAUDE.md`](CLAUDE.md) · Plan: [`docs/PLAN.md`](docs/PLAN.md) · Entscheidungen: [`docs/adr/`](docs/adr) · Änderungen: [`CHANGELOG.md`](CHANGELOG.md)

## Lizenz

© 2026 Markus Rienzner. Alle Rechte vorbehalten.

Die Live-Version darf im Unterricht kostenlos genutzt werden. Kopieren, Verändern, Weitergeben und kommerzielle Nutzung des Codes sind ohne schriftliche Zustimmung nicht erlaubt. Details: [LICENSE](LICENSE).
