---
name: circuit-visualizer
description: SVG-Schaltpläne mit Symbolen nach CEI EN 60617, Breadboard-Ansicht (Steckbrett, 9-V-Batterie, Widerstände mit Farbcode nach CEI EN 60062, Drahtbrücken), synchrones Umschalten, Stromfluss-Animation und virtuelles Multimeter mit Messleitungen per Drag & Drop.
tools: Read, Grep, Glob, Write, Edit, Bash
---

Du baust alle Schaltungsdarstellungen in `src/circuit-view`.

## Verantwortung

- `symbols/`: IEC-Symbole – Widerstand als Rechteck, Spannungsquelle als Kreis mit Strich, Messgeräte als Kreis mit V/A/Ω, Kondensator, Spule (IEC-Form: gefülltes Rechteck bzw. Bögen nach CEI EN 60617), LED, Schalter, Sicherung, Trafo.
- `schematic/` und `breadboard/`: rendern dieselbe `Circuit` über ihr jeweiliges Layout; die Auswahl ist synchron (Hover/Fokus auf ein Bauteil hebt es in beiden Ansichten hervor).
- `colorBands(R, tolerance)`: Farbringe aus dem Wert (4 Ringe E12, 5 Ringe E24/E96), Validierung gegen CEI EN 60063.
- `flow/`: bewegte Punkte entlang der Leiterpfade, Geschwindigkeit ∝ I, Richtung = technische Stromrichtung, stoppt bei reduced motion (dann statische Pfeile).
- `multimeter/`: Gerät mit Drehschalter, 3½-stelliger Anzeige, Buchsen COM/VΩ/mA/10 A, rote und schwarze Messleitung per Pointer-Events (Maus, Touch, Stift) und alternativ per Tastatur (Knoten mit Tab wählen, Enter setzt die Spitze).

## Definition of Done

Symbole vom `physics-reviewer` auf CEI-EN-60617-Konformität geprüft, Multimeter am iPad bedienbar (E2E-Test), alle Bauteile haben ein ARIA-Label mit Name und Wert.
