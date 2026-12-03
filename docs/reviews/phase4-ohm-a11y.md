# Review Phase 4 – Modul „Ohmsches Gesetz“: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 2026-12-03, Branch `feat/ohm` (Basis `83c980b`). Geprüft: `src/modules/ohm/**`, `src/modules/shared/**`, `src/circuit-view/SchematicView*`, `src/charts/**` sowie die dort verwendeten UI-Bausteine (Slider, Toggle, SegmentedControl, GapInput, Callout, Formula).

Werkzeuge: `npm run build` + `vite preview`, Playwright/Chromium mit `@axe-core/playwright` (Tags wcag2a/aa, wcag21a/aa), Tastaturdurchlauf per Skript (Tab-Reihenfolge, Fokusstil), Kontrastberechnung gegen `tokens.css`, Emulation von `forced-colors: active`, `prefers-reduced-motion: reduce`, iPad-Viewport 820 × 1180 (Touch), Präsentationsmodus (`--font-scale: 1.5`), 640 px Breite (≈ 200 % Zoom), Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`.

## Ergebnis: **Barrierefreiheit freigegeben mit Hinweisen – Frame-Budget nach Nachbesserung eingehalten**

| Prüfung                                           | Ergebnis                                                                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| axe, Entdecken/Erklären/Üben, Light + Dark        | **0 Verstöße** (alle Stufen, nicht nur serious/critical)                                            |
| Tastatur                                          | alle Bedienelemente erreichbar und bedienbar, Fokus überall sichtbar (3 px Akzent bzw. Highlight)   |
| Live-Regionen beim Ziehen des U-Reglers           | 0 Mutationen bei 30 Reglerschritten (vorher wie nachher)                                            |
| Kontrast Physikfarben (Text auf Fläche/Karte)     | Light 4,78 … 7,04 : 1, Dark 5,49 … 12,05 : 1 – alle ≥ 4,5 : 1                                       |
| Touch-Ziele iPad 820 × 1180                       | alle ≥ 44 px (Hinweise siehe Befund 9)                                                              |
| `prefers-reduced-motion`                          | Stromfluss-Animation durch statische Pfeile **ersetzt** (0 animierte Ebenen), CSS-Übergänge 0,01 ms |
| `--font-scale: 1.5` (1024 px) / 640 px Breite     | kein horizontales Scrollen, kein abgeschnittener Inhalt                                             |
| Frame-Zeiten U-Regler, 4× CPU-Drosselung          | vorher p95 33,4 ms; **nach Nachbesserung p95 16,8 ms**, 2,3 % Frames > 20 ms (Befund 10)            |
| `npm run lint`, `typecheck`, `vitest`, Playwright | grün (600 Unit-Tests, 42 E2E-Tests)                                                                 |

## Befunde

| #   | Bereich                      | Befund                                                                                                                                                                                                                                                                                                                                                                                             | Status                                                                                                                                                                                             |
| --- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Slider U und R               | Natives `input[type=range]`, `aria-valuetext` mit gesprochener Einheit („10,1 Volt“, „4,7 Kiloohm“). Pfeil = 0,1 V bzw. ein E12-Wert, Shift + Pfeil / Bild auf/ab = 1 V bzw. eine Dekade (470 Ω → 4,7 kΩ), Hinweis per `aria-describedby`. Höhe 44 px.                                                                                                                                             | ✔                                                                                                                                                                                                  |
| 2   | Formeldreieck                | `radiogroup` mit Roving-Tabindex, Pfeiltasten/Pos1/Ende, sichtbarer Fokusrahmen, Namen „U, Spannung, 9 Volt“. Abgedeckte Größe zusätzlich schraffiert und mit „gesucht“ beschriftet (nicht nur Farbe). Die umgestellte Formel stand in einer Live-Region, wurde aber nur über ein geändertes `aria-label` eines `role="img"` aktualisiert – das melden NVDA/VoiceOver nicht.                       | ✔ **korrigiert** (`key={sought}`: neues Element wird angesagt)                                                                                                                                     |
| 3   | Überlast-Warnung             | „Zu viel Leistung“ erschien als `role="note"` nur visuell; Screenreader-Nutzer erfuhren beim Hochdrehen der Spannung nichts davon (WCAG 4.1.3).                                                                                                                                                                                                                                                    | ✔ **korrigiert**: eigene `role="status"`-Region mit festem Text, ändert sich nur beim Überschreiten bzw. Unterschreiten von 0,25 W – nicht bei jedem Reglerschritt. Test in `OhmDiscover.test.tsx` |
| 4   | Forscheraufträge             | Fünf gleichnamige Schaltflächen „Was beobachtest du?“ ohne Bezug zur Aufgabe in der Schaltflächenliste.                                                                                                                                                                                                                                                                                            | ✔ **korrigiert**: `aria-describedby` auf den Aufgabentext                                                                                                                                          |
| 5   | Messpunkte, Toggle           | „Messpunkt setzen“ meldet per `role="status"` („Messpunkt 1 gesetzt: U = 24 V, I = 5,11 mA.“), deaktiviert bei 12 Punkten mit Texthinweis. Toggle `role="switch"`, Leertaste schaltet, Fokusring am sichtbaren Schalter (`::before`).                                                                                                                                                              | ✔                                                                                                                                                                                                  |
| 6   | Tabs Entdecken/Erklären/Üben | `tablist` mit Pfeiltasten (Entdecken → Pfeil rechts → Erklären, `aria-selected`), Tabpanel fokussierbar.                                                                                                                                                                                                                                                                                           | ✔                                                                                                                                                                                                  |
| 7   | Üben                         | GapInput mit Namen „I in Milliampere“, `aria-invalid` + `aria-describedby` auf Rückmeldung (Icon + Text), Fokus springt nach „Prüfen“ auf das erste falsche Feld, Ergebnis über `role="status"`. Tipp/Lösung per Tastatur, Lösung mit `aria-expanded`/`aria-controls`. Aufgabenwahl mit `aria-pressed`.                                                                                            | ✔                                                                                                                                                                                                  |
| 8   | Schaltplan & Diagramm        | Schaltplan `role="group"` mit `<title>`, Bauteile und Zählpfeile `role="img"` mit Namen („Spannung U an R1: 9 Volt“), Leiter `aria-hidden`. Diagramm `role="application"` mit Pfeiltasten-Navigation, gedrosselter Live-Region (300 ms) nur bei Tastaturbedienung, Wertetabelle in `<details>`. Name des Schaltplans ändert sich beim Ziehen, ist aber keine Live-Region – also nicht geschwätzig. | ✔                                                                                                                                                                                                  |
| 9   | Touch-Ziele (Hinweis)        | Das Skript meldet die Segmente der Tab-Leiste mit 36 px Höhe; die Trefferfläche wird per `::after` auf 44 px erweitert – in Ordnung. GapInput: Eingabe 42 px innerhalb des 44 px hohen Rahmens; ein Tipp auf die Einheit „mA“ fokussiert das Feld nicht.                                                                                                                                           | Hinweis, nicht blockierend                                                                                                                                                                         |
| 10  | **Frame-Budget**             | Siehe unten: bei 4× Drosselung kostet jeder Reglerschritt ~20–25 ms Hauptthread. Budget < 16 ms verfehlt.                                                                                                                                                                                                                                                                                          | **behoben** (siehe Nachbesserung)                                                                                                                                                                  |
| 11  | Forced Colors                | Regeln vorhanden in Schaltplan (Systemfarben, `forced-color-adjust: none` mit CanvasText/Highlight/LinkText), Formeldreieck, Slider (native Darstellung), Toggle, Diagramm, GapInput, Lösungsbox; Fokus = `Highlight`. Emulation in Chromium: lesbar. Auf echtem Windows-Kontrastdesign noch einmal ansehen (Formeldreieck-Schraffur).                                                             | ✔ (manuelle Gegenprobe empfohlen)                                                                                                                                                                  |
| 12  | Screenreader beim Ziehen     | Beim Ziehen von U hört man nur den neuen U-Wert; I und P stehen in der Liste „Messwerte“ (keine Live-Region – bewusst, um nicht zu stören). Optional: entprellte Ansage „I = …“ ca. 500 ms nach dem Loslassen.                                                                                                                                                                                     | Vorschlag                                                                                                                                                                                          |

## Frame-Zeiten (Entdecken, U-Regler, 4× CPU-Drosselung, Chromium headless, 1440 × 900)

Messung: `requestAnimationFrame`-Abstände über 2 s, Regler einmal pro Frame verstellt (Eingabe-Events wie beim Ziehen) bzw. echte Maus-Ziehbewegung über CDP `Input.dispatchMouseEvent`. Ein Abstand von 16,7 ms = Frame gehalten, 33,4 ms = ein Frame verloren.

| Szenario                             | Frames | p50     | p95         | max     | Frames > 16,7 ms |
| ------------------------------------ | ------ | ------- | ----------- | ------- | ---------------- |
| Leerlauf (nur Stromfluss-Animation)  | 240    | 16,7 ms | 16,7 ms     | 16,8 ms | 0 %              |
| Regler je Frame verstellt (4 Läufe)  | 343    | 16,7 ms | **33,4 ms** | 50,1 ms | 39 %             |
| echte Maus-Ziehbewegung (3 Läufe)    | 248    | 16,7 ms | **49,9 ms** | 50,1 ms | 43 %             |
| reduzierte Bewegung, Regler je Frame | 191    | 16,7 ms | 33,4 ms     | 50,1 ms | 26 %             |

Streuung zwischen Läufen: 14–39 % verlorene Frames; p95 lag in allen Läufen bei 33 ms. Kosten je Reglerschritt (synchroner Input-Handler inkl. React-Render, Commit und uPlot-Zeichnen): p50 8,7 ms, p95 18–23 ms; dazu kommen Paint/Commit des Frames (~5 ms Paint).

CPU-Profil (unminifizierter Build, 4×) je Reglerschritt, grob:

- **uPlot `_commit` → `drawAxesGrid` → `setFontStyle` ≈ 10 ms**: Das Setzen von `ctx.font` erzwingt synchron Style-Neuberechnung und Layout der ganzen Seite (alle 68 Layouts im Trace stammen von dort). Kein Mehraufwand an sich – das Layout (≈ 5,6 ms, 61 von 547 Objekten schmutzig) fiele sonst im Frame an –, aber es zeigt, wie teuer das Layout nach jedem Schritt ist.
- **React-Render ≈ 9 ms**, davon KaTeX `renderToString` ≈ 2,6 ms (Formeldreieck: Formel mit Werten wird bei jedem Schritt neu gesetzt und per `innerHTML` getauscht), `SchematicView`, `OhmDiscover`.
- **Commit ≈ 3,8 ms** (v. a. `setProp`/`innerHTML` der KaTeX-Formeln).

Experimente mit eingeschleustem CSS (je 2–4 Läufe): Ausblenden des Formeldreiecks oder des Diagramms senkt die verlorenen Frames auf ≈ 10 %, `contain: layout style` auf den Karten wirkt im Rauschen (13–19 % gegenüber 14–25 %). Es gibt keinen einzelnen Ausreißer; das Budget ist nur mit mehreren Maßnahmen erreichbar. Das geht über eine kleine, lokale Korrektur hinaus, deshalb nicht im Review umgesetzt.

Empfehlungen (Reihenfolge nach erwartetem Nutzen):

1. **Diagramm:** Den Arbeitspunkt (Raute) nicht per `setData` mit vollem Neuzeichnen von Achsen und Gitter bewegen, sondern auf einer Overlay-Ebene (eigenes kleines Canvas oder SVG über dem Plot) bzw. über einen `draw`-Hook ohne Achsen-Neuaufbau. Geraden und Achsen ändern sich beim Ziehen von U nicht.
2. **Formeldreieck:** Die Formel mit Werten während des Ziehens nicht mit KaTeX neu setzen – z. B. `useDeferredValue` für `U`/`I` im Dreieck oder Werte als einfache Text-Spans in einer festen KaTeX-Schablone.
3. **Layout eindämmen:** feste Breiten (`min-width` in `ch`, `tabular-nums` ist schon da) für Messwert-Badges und Slider-Ausgabe, damit Textänderungen keine Neuberechnung der Kartenreihe auslösen; danach `contain: layout` erneut messen.
4. Nach der Änderung Messung mit dem Skript aus diesem Review wiederholen (Ziel: p95 ≤ 16,7 ms bei 4×), am besten zusätzlich auf einem echten Chromebook.

Hinweis zur Messumgebung: Headless-Chromium im Container rastert per Software; die Werte sind eher pessimistisch, die Größenordnung der Hauptthread-Kosten (≈ 20 ms je Schritt bei 4×) ist aber unabhängig davon.

## Korrekturen in diesem Review

- `src/modules/ohm/OhmDiscover.tsx`: stille Überlast-Warnung → zusätzliche `role="status"`-Region mit festem Text (meldet nur den Wechsel).
- `src/modules/ohm/FormulaTriangle.tsx`: Live-Region der Formel meldet den Wechsel der gesuchten Größe zuverlässig (`key`).
- `src/modules/shared/DiscoverTasks.tsx`: „Was beobachtest du?“ per `aria-describedby` mit der jeweiligen Aufgabe verknüpft.
- `src/modules/ohm/OhmDiscover.test.tsx`: Test für die Überlast-Ansage (einmal beim Überschreiten, nicht bei jedem Schritt).

## Offene Punkte

- Frame-Budget (Befund 10) – blockierend für die Plattformregel aus ADR 0006, nicht für WCAG.
- GapInput: Tipp auf die Einheit fokussiert das Feld nicht; Eingabefläche 42 px (Rahmen 44 px).
- Gegenprobe auf echtem Windows-11-Kontrastdesign und mit VoiceOver (iPad) / NVDA.
- Optional: entprellte Ansage von I nach dem Loslassen des Reglers.

## Nachbesserung Frame-Budget

Umgesetzt nach diesem Review:

- **Arbeitspunkt als Markierung über dem Diagramm:** Die Raute ist jetzt ein SVG über der Zeichenfläche (`ChartMarker` in `src/charts/Chart.tsx`). Ein Schritt am U-Regler verschiebt nur sie per `transform`; uPlot bekommt keine neuen Daten und zeichnet Achsen und Gitter nicht neu. Neue Daten gibt es nur noch bei R, beim Vergleich und bei Messpunkten. Die Wertetabelle enthält den Arbeitspunkt weiterhin; die Werte der Geraden an dieser Stelle werden linear zwischen den Stützstellen bestimmt, genau wie gezeichnet.
- **Formel mit Werten zurückgestellt:** `useDeferredValue` plus `memo`. KaTeX läuft mit niedriger Priorität, beim schnellen Ziehen überspringt React Zwischenstände.

Messung danach (gleiches Skript, 4 Läufe, 4× Drosselung, echte Maus-Ziehbewegung):

| Szenario | Frames | p50     | p95         | max     | Frames > 20 ms |
| -------- | ------ | ------- | ----------- | ------- | -------------- |
| vorher   | 316    | 16,7 ms | 33,4 ms     | 50,1 ms | ≈ 34 %         |
| nachher  | 1199   | 16,7 ms | **16,8 ms** | 50,1 ms | **2,3 %**      |

Einzelne verlorene Frames treten noch auf, wenn die zurückgestellte Formel gerendert wird. Das liegt im Rahmen. Auf einem echten Chromebook wird nachgemessen (Gerätetest, `docs/testing/geraetetest.md`).
