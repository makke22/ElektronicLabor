# Changelog

Alle wichtigen Änderungen an ElektroLab. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Projektplan, Architekturentscheidungen (ADR 0001–0006), Projektregeln (`CLAUDE.md`) und zehn Subagenten-Rollen.
- Projektgerüst: Vite 8, React 19, TypeScript 6 (strict), ESLint mit Schichtgrenzen, Prettier, Vitest, Playwright.
- CI (Lint, Typecheck, Kontrastprüfung, Unit-Tests mit Coverage, Build, E2E auf Chromium/WebKit/iPad/Chromebook/Windows) und Deployment auf GitHub Pages.
- PWA-Grundlage (Manifest, Service Worker, Icons).
- Design System nach Apple HIG und App-Shell mit Sidebar.
- Simulations-Engine (DC): MNA-Solver, Sicherungen, Kurzschluss- und Floating-Node-Erkennung, Multimeter-Modell (3½ Stellen, V/mA/10 A/Ω, OL, Fehlbedienungen), Einheiten mit deutscher und gesprochener Ausgabe, E12/E24 nach CEI EN 60063.
- 100 unabhängige Referenztests des Physik-Reviews; Coverage der Engine 99 %.
- Bausteine für Module: Schaltplan nach CEI EN 60617 mit Zählpfeilen und Stromfluss-Animation, Farbcode nach CEI EN 60062, Diagramme (uPlot) mit Tabellen-Alternative und Tastaturbedienung, Lernaufgaben mit Toleranzprüfung (±2 %), Glossar DE↔IT.
- Modul **Ohmsches Gesetz** mit Entdecken (Stromkreis, Regler, Formeldreieck, U-I-Kennlinie mit Messpunkten, Forscheraufträge), Erklären und Üben (Aufgaben in drei Stufen, Neue Werte, Tipps, Lösung).
- Teilbare Aufgaben-Links über `?seed=` und `?t=`.
- Modul **Reihenschaltung**: Entdecken mit 2–6 Widerständen, Amperemeter (automatische Bereichswahl) an jeder Messstelle, Messwerte eintragen und prüfen, Erklärung, warum das Messgerät etwas weniger anzeigt (Shunt), Warnung bei durchgebrannter Sicherung, Spannungsbalken U₁ + U₂ + … = U; Erklären und Üben.
- Multimeter-Anzeige (LCD) mit Bereich und Screenreader-Text.
- Modul **Parallelschaltung**: Entdecken mit 2–6 Zweigen, Amperemeter (automatische Bereichswahl) in der Hauptleitung und in jedem Zweig, Messwerte eintragen und prüfen, Knotenregel mit Erklärung der kleinen Abweichung durch das Messgerät, Warnung bei durchgebrannter Sicherung, Balken I₁ + I₂ + … = I; Erklären und Üben.
- Modul **Messtechnik / Multimeter**: Messplatz mit Quelle, Schalter, R₁, Drahtbrücke und R₂. Messspitzen lassen sich auf die Messpunkte A–D ziehen oder per Auswahl setzen. Dazu kommen Drehschalter (Aus, V, mA, 10 A, Ω) mit Messbereich, eine Gerätesicherung, die durchgebrannt bleibt, bis man sie ersetzt, und Hinweise zu typischen Fehlern (OL, Err unter Spannung, Amperemeter parallel, Voltmeter in Reihe, vertauschte Leitungen, zu großer Bereich). Vier Messaufträge (U₁, U, I, R₂); Erklären; Üben mit drei Vorlagen (Messbereich wählen, Auflösung, Belastungsfehler des Voltmeters).

### Behoben

- Lückenfelder: Antippen der Einheit (z. B. „mA“) setzt den Cursor ins Feld.
- Schaltplan: Der Name antippbarer Bauteile beginnt mit der sichtbaren Beschriftung (Sprachsteuerung), ein seitlich verschiebbarer Schaltplan ist per Tastatur erreichbar.
- Üben: Schaltpläne mit vielen Widerständen brechen in zwei Reihen um.
- Buttons: Hover über Transparenz senkte den Textkontrast unter 4,5:1 (in Safari/iPad aufgefallen). Jetzt Rahmen bzw. dunklere Fläche, eigener Token `--color-accent-strong-hover`.
- CI: E2E-Tests laufen im offiziellen Playwright-Container (die Browser-Installation hing), Jobs mit Zeitlimit.
- Breite Fenster: Regler und Formeldreieck stehen jetzt rechts neben der Simulation statt alle Karten in einer schmalen Spalte. Die Reglerspalte bleibt nur bei ausreichender Fensterhöhe beim Scrollen stehen.
- Flüssigere Regler im Ohm-Modul: Der Arbeitspunkt im Diagramm wird nur noch verschoben statt neu gezeichnet, die Formel mit Werten folgt mit niedriger Priorität (Frame-Budget bei 4-facher CPU-Drosselung eingehalten).
- Screenreader hören jetzt die Überlast-Warnung, den Wechsel im Formeldreieck und zu welchem Forscherauftrag ein „Was beobachtest du?“ gehört.
