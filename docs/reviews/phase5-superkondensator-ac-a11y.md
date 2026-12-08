# Review Phase 5 – Modul „Superkondensator“, Wechselstrom-Teil: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 8. Dezember 2026, Branch `feat/superkondensator-ac`, Commit `8f76ded`. Die Laufzeitmessungen liefen an einem frischen `npm run build`, ausgeliefert mit `vite preview --port 4173`. Der Server ist danach beendet. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/supercap/SupercapAcDiscover.tsx`, `Oscilloscope.tsx` (+ `.module.css`), `SupercapExperiments.tsx`, `SupercapDiscover.module.css`, `figures.ts`, `src/circuit-view/acScene.ts`, `symbols/Symbols.tsx` (`AcSourceSymbol`), `symbols/ariaLabel.ts`, `src/content/modules/supercap.ts` (Erklären „Kondensatoren am Wechselstrom“, „Laden und Entladen am Oszilloskop“; Üben `supercap-xc`, `supercap-ac-reihe`, `supercap-oszi`), `src/content/glossary.ts`. Route `#/supercap` mit Abb. 4, Abb. 5, Abb. 8 und der Wechsel zwischen Gleich- und Wechselstrom-Ansicht. Den Gleichstrom-Teil selbst habe ich nicht erneut geprüft (siehe `phase5-superkondensator-a11y.md`).

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Tab-Folge mit Größen und `aria-valuetext`, Pfeiltasten in der Auswahl „Aufbau“ über die Grenze Gleich-/Wechselstrom
- MutationObserver auf allen Live-Regionen beim Ziehen der Regler
- ARIA-Snapshot aller drei Aufbauten, Kontrast an den Token-Farben (Light/Dark), Pixelprobe im Canvas
- `forced-colors: active`, `prefers-reduced-motion`, Wechsel des Farbschemas bei offener Abb. 8
- Reflow bei 320 px mit gefüllten Tabellen
- Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, Zeit je Reglerschritt, CPU-Profil

## Ergebnis: **nicht freigegeben – 3 × „Muss“, 5 × „Sollte“, 9 × „Hinweise“**

Die Grundlage ist gut:

- axe meldet in 20 Scans (Light und Dark, Abb. 4/5/8 in mehreren Zuständen, Erklären, drei Üben-Vorlagen) **keinen Verstoß**.
- Der Wechsel zwischen Gleich- und Wechselstrom-Ansicht hält den Fokus auf der Auswahl „Aufbau“, auch per Pfeiltaste über Abb. 3 → Abb. 4 und Abb. 5 → Abb. 6 und zurück, mit sichtbarem Fokusring ✔. Das Rechenmodell bleibt beim Wechsel erhalten ✔.
- Kanal 2 ist gestrichelt, die gewählten Messpunkte sind fett und größer, nicht nur farbig ✔.
- Die Live-Region `#sc-status` bleibt sparsam: Regler „Spannung“ 15 Schritte und „Frequenz f“ 5 Schritte mit gefüllter Tabelle ergeben **eine** Ansage („Tabelle wurde geleert“) ✔. Die Cursor-Werte und Badges sind nicht live ✔.
- Das Oszilloskop ist `role="img"` mit Namen, dazu gibt es „Werte als Tabelle“ mit `caption` und Zeilenköpfen ✔.
- Touch-Ziele ≥ 44 px, `prefers-reduced-motion` ohne laufende Animationen ✔.

Offen sind drei Muss-Befunde:

1. Bei 320 px schiebt die Tabelle in Abb. 4 die Seite um 10 px seitlich.
2. Der Schaltplan sagt im Realmodus die **tatsächlichen** Kapazitäten an („234 Nanofarad“), sichtbar steht der Aufdruck „0,22 µF“. Die Sprachausgabe verrät damit das Messergebnis.
3. Der Regler „Frequenz f“ in Abb. 8 kostet bis 200 ms je Schritt (p95 100–167 ms).

| Prüfung                   | Ergebnis                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                       | 20 Scans in L und D: Abb. 4 leer, realistisch mit „Generator nachregeln“ und teilgefüllter Tabelle, „Rechnung zum Vergleich“ an; Abb. 5 gefüllt; Abb. 8 mit offener Tabelle und mit „Zeitbasis zu langsam“; Erklären; Üben `supercap-xc`, `supercap-ac-reihe`, `supercap-oszi`. **0 Verstöße.** „incomplete“ nur `color-contrast` (SVG, Canvas), von Hand geprüft.                                                                     |
| Wechsel Gleich-/Wechsel   | Pfeil rechts ab Abb. 3 → Abb. 4 → Abb. 5 → Abb. 6 → Abb. 7 → Abb. 8 → Abb. 1, Pfeil links zurück, Pos1/Ende: Fokus jedes Mal auf dem gewählten Radio, `:focus-visible` ✔. Mausklick Abb. 6 → Abb. 5: Fokus ebenfalls auf dem Radio ✔. Status: innerhalb der Wechselstrom-Ansicht „Abb. 5: Kondensatoren parallel …“, beim Wechsel der Ansicht leer → Hinweis 12.                                                                       |
| Tastatur                  | Abb. 4: Aufbau → Rechenmodell → Frequenz f → Spannung → Messspitzen → Rechnung zum Vergleich → Messwert übernehmen → Tabelle kopieren → Tabelle leeren → Forscheraufträge. Abb. 8: Aufbau → Rechenmodell → Kurvenform → Frequenz f → Spannung (Spitze-Spitze) → Widerstand R → Kondensator C → Zeitbasis → Kanal 1 → Kanal 2 → Cursor t → „Werte als Tabelle“ → „Bildschirm als PNG“ → Aufträge. Logisch, entspricht der Sichtfolge ✔. |
| Namen/Rollen              | Messspitzen „A–B: Messspitzen an A und B“, beginnt mit der sichtbaren Beschriftung ✔ (2.5.3). „Messwert A–E übernehmen“ ist bei A–E gesperrt, der Grund steht darunter ✔. Schaltplan-Gruppe mit Messpunkten und Lage im Namen ✔. Bauteilnamen im Realmodus → Muss 2. Cursor-Regler nur mit Zeit → Sollte 6.                                                                                                                            |
| Live-Regionen             | Siehe oben: 1 Ansage bei 20 Reglerschritten ✔. Callouts „Generator nachregeln“ und „Zeitbasis zu langsam“ sind `role="note"`, ihr laufender Messwert wird also nicht angesagt ✔.                                                                                                                                                                                                                                                       |
| Kontrast L / D            | Canvas auf `--color-grouped-bg-tertiary`: Kanal 1 18,8 / 13,9 : 1, Kanal 2 6,31 / 5,34 : 1, Cursor 4,93 / 7,19 : 1, Trigger- und Nullmarke wie Kanal 1 ✔. Raster 1,68 / 1,48 : 1 → Hinweis 11. Kanal 1 gegen Kanal 2 nur 2,98 / 2,61 : 1, aber durch Strichart getrennt ✔. Legende Kanal 2 (`--q-voltage-fg`) 7,04 / 6,52 : 1, aktive Messpunkte (`--color-accent-fg`) 5,57 / 6,01 : 1, Stufenstreifen Bonus 7,02 / 4,80 : 1 ✔.        |
| Info nicht nur über Farbe | Kanal 1 durchgezogen, Kanal 2 gestrichelt, Legende mit Strichsymbol „—“ / „- -“ ✔. Gewählte Messpunkte fett mit größerem Punkt ✔. Badges mit Formelzeichen ✔.                                                                                                                                                                                                                                                                          |
| `forced-colors: active`   | Schaltplan, Segmente, Regler, Fokus sichtbar ✔. Canvas: Rahmen `CanvasText`, der Inhalt behält seine eigenen Farben und ist in sich kontrastreich ✔. Beim **Umschalten** (Farbschema, Kontrastdesign, Einstellung „Darstellung“) zeichnet das Oszilloskop aber nicht neu → Sollte 5.                                                                                                                                                   |
| `prefers-reduced-motion`  | Der Wechselstrom-Teil hat keine Animation. `document.getAnimations()` mit `reduce`: 0 ✔.                                                                                                                                                                                                                                                                                                                                               |
| Reflow 320 px             | Abb. 5 und Abb. 8 (offene Tabelle, Canvas 236 px breit): 0 px ✔. Abb. 4 nach „Messwert übernehmen“: **10 px** → Muss 1. Erklären und alle drei Üben-Vorlagen: 0 px ✔. Schaltplantext wird bei 320 px klein → Hinweis 16.                                                                                                                                                                                                               |
| Touch-Ziele               | Regler 310 × 44, Schalter 51 × 44, Knöpfe ≥ 149 × 44, „Werte als Tabelle“ 638 × 44 ✔. Segmente 36 px + `::after` = 44 ✔.                                                                                                                                                                                                                                                                                                               |
| Tabellen                  | Messtabelle Abb. 4/5: `caption` „Reihenschaltung bei 1 kHz“, `th scope="col"`/`scope="row"`, echte Indizes (X<sub>C</sub>, R<sub>M</sub>, C<sub>1</sub>), leere Zellen gesprochen „noch leer“ / „entfällt“ / „selbst rechnen“ ✔. Kopierte TSV behält „X_C“ ✔. Oszilloskop-Tabelle: `caption`, Zeit als Zeilenkopf ✔, Zeitspalte immer in ms → Hinweis 17.                                                                              |
| Schaltplan                | `AcSourceSymbol` „Funktionsgenerator G, 3 Volt“ ✔. Messpunkte A–E bzw. K1/K2 als `aria-hidden`-Overlay, im Gruppennamen beschrieben ✔. Überdeckungen von Beschriftungen in Abb. 4 und Abb. 5 → Hinweis 9.                                                                                                                                                                                                                              |
| Erklären/Üben             | axe 0 ✔. Erklären: alle neuen Formeln mit `spoken` ✔ („X C gleich 1 durch 2 pi mal f mal C gleich U durch I“). Üben: Lücken „X C in Ohm“, „C gesamt in Nanofarad“, „tau in Mikrosekunde“ ✔. Gegeben „Zeit f = 1 kHz“ → Sollte 7. Lösungsformeln „2\pi“, „\dfrac3 VWurzel aus …“ → Sollte 8.                                                                                                                                            |

## Muss

1. **Reflow: Die Messtabelle in Abb. 4 schiebt die Seite bei 320 px seitlich (WCAG 1.4.10).**
   `SupercapAcDiscover.tsx:578–615` (Tabelle mit 6 Spalten), Kopf `:585–590` mit `pairHead` „(A–B)“.
   Gemessen bei 320 × 640 px: Leer passt die Tabelle. Sobald ein Wert drinsteht („1,901“), wird sie 289 px breit, ragt 10 px über die Karte, und `scrollWidth − clientWidth` der Seite ist 10. Die Spalte „gesamt (B–E)“ wird abgeschnitten. Die Köpfe umbrechen auf 4 Zeilen („(B–“ / „C)“). Der E2E-Test „Reflow“ prüft nur den Startzustand von Abb. 1 und bleibt deshalb grün.
   _Vorschlag:_
   - Die Tabelle in eine fokussierbare, seitlich verschiebbare Region legen, wie die Diagrammtabellen: `<div role="region" aria-label="Messtabelle, seitlich verschiebbar" tabIndex={0} style="overflow-x:auto">`.
   - Zusätzlich die Köpfe entlasten: das Messspitzenpaar als zweite Zeile mit `white-space: nowrap` („A–B“ ohne Klammern), „Größe“-Spalte schmaler.
   - E2E: 320 px, Abb. 4, alle fünf Werte übernehmen, „Rechnung zum Vergleich“ an, dann Overflow ≤ 0.

2. **Sprachausgabe und Bild sagen im Schaltplan Verschiedenes: Realmodus verrät die tatsächliche Kapazität (WCAG 1.1.1, 1.3.1).**
   `src/circuit-view/SchematicView.tsx:416` (`componentAriaLabel(c)` nutzt `c.C`), `acScene.ts:104`, `:110`, `:116`, `:202`, `:259` (`valueText` = Aufdruck), `:245` (Generator „6 V ss“).
   Gemessen (ARIA-Snapshot, Realistisch):
   - Abb. 4/5/8 sichtbar „C₁ 0,22 µF“, gesprochen „Kondensator C1, 234 Nanofarad“; C₂ „501 Nanofarad“, C₃ „958 Nanofarad“.
   - Abb. 8 sichtbar „Generator 6 V ss“, gesprochen „Funktionsgenerator G, 6 Volt“ (Spitze-Spitze fehlt). Sichtbar „R“, gesprochen „Widerstand R1“.

   Die Aufgabe in Abb. 4/5 ist genau, aus U und I die tatsächliche Kapazität zu bestimmen und mit dem Aufdruck zu vergleichen. Mit Screenreader hört man das Ergebnis, bevor man misst. Sehende und Screenreader-Nutzer bekommen also verschiedene Informationen. Im Idealmodus stimmt der Wert, aber die Einheit wechselt („220 Nanofarad“ statt „0,22 µF“).
   _Vorschlag:_ In `PartPlacement` ein `valueSpoken` ergänzen (oder `valueText` gesprochen weiterreichen). `SchematicView` setzt dann `Kondensator C1, 0,22 Mikrofarad (Aufdruck)` bzw. `Funktionsgenerator G, 6 Volt Spitze-Spitze`. In `acScene.ts` die Namen wie sichtbar vergeben („R“ statt „R1“ in Abb. 8) oder `label` gesprochen verwenden. Komponententest: Realmodus → Name enthält „0,22 Mikrofarad“, nicht den Zufallswert.

3. **Frame-Budget: Regler „Frequenz f“ in Abb. 8 kostet 150–200 ms je Schritt (ADR 0006, INP).**
   `Oscilloscope.tsx:46–145` (jede Änderung zeichnet alles neu), `:51–53` (`canvas.width`/`height` werden bei jedem Zeichnen neu gesetzt, das legt den Puffer neu an), `:109–121` (2 × 600 Stützstellen, Kanal 2 gestrichelt).
   Gemessen bei 4×: p95 **100 / 167 / 100 ms**, max 200 ms, 32–46 % der Frames > 20 ms, 10–13 Long Tasks (bis 213 ms) in 2 s. Zeit je Schritt bis zum übernächsten Frame: 43–54 ms bis 5 kHz, **146–207 ms ab 10 kHz**. Im CPU-Profil steckt die Zeit fast ganz in „(program)“, also im Rastern des Canvas. Bei 1 ms/Teil und ≥ 10 kHz ist die Kurve ein Zickzack aus 600 senkrechten Strichen über die ganze Höhe, Kanal 2 davon gestrichelt. Das ist teuer und zeigt ohnehin nur ein Muster (Callout „Zeitbasis zu langsam“).
   _Vorschlag:_
   - Puffer nur bei Größenänderung neu anlegen (`if (canvas.width !== w) canvas.width = w`), sonst `clearRect`.
   - Liegen mehr als etwa 1 Periode je 4 px auf dem Schirm, je Pixelspalte nur Min/Max zeichnen (eine Hüllfläche, `fill` statt gestricheltem `stroke`). Das ist auch ehrlicher als das Aliasing-Muster.
   - Beim Ziehen über `useDeferredValue(fsIdx)` zeichnen, der Reglerwert folgt sofort.

   Danach nachmessen. Ziel wie bei den anderen Reglern: p95 ≤ 33 ms in dieser Sandbox.

## Sollte

4. **Der Cursor zeichnet das ganze Oszilloskop neu (CLAUDE.md „bewegliche Punkte als Overlay“).**
   `Oscilloscope.tsx:131–138` und Abhängigkeit `cursor` in `:145`. Jeder Cursorschritt zeichnet Raster, beide Kurven und legt den Puffer neu an.
   Gemessen (a): p95 **50 / 33 / 50 ms**, 25–31 % der Frames > 20 ms, Long Tasks bis 68 ms. Bei der Spannung in Abb. 4 (nur SVG/React) sind es 17–33 ms.
   _Vorschlag:_ Den Cursor als eigenes Element über dem Canvas zeichnen: ein absolut positioniertes `<div aria-hidden>` mit `left: calc(…%)` und `border-inline-start: 1.5px dashed var(--color-orange-fg)` (in `forced-colors` `Highlight`). Oder ein zweiter, kleiner Canvas nur für den Cursor. Kurven und Raster hängen dann nicht mehr an `cursor`.

5. **Das Oszilloskop zeichnet bei einem Wechsel von Farbschema oder Kontrastdesign nicht neu.**
   `Oscilloscope.tsx:141–144`: Neu gezeichnet wird nur bei Parametern oder Größe. `Chart` nutzt dafür `subscribeThemeChange` (`src/charts/theme.ts:65`).
   Gemessen: Abb. 8 offen, Light → Dark: Der Canvas bleibt hell (Pixel `#f2f2f7`) in einer dunklen Karte, auch nach `forced-colors: active`. Das trifft die Einstellung „Darstellung“ im Einstellungsblatt genauso. Der Kontrast im Bild bleibt in sich gut, aber eine helle Fläche in der dunklen Ansicht blendet. Bei Windows-Kontrastdesigns passen Raster (`CanvasText`) und Fläche (Token) dann nicht mehr zusammen.
   _Vorschlag:_ Im Effekt `const off = subscribeThemeChange(draw)` und im Aufräumen `off()`.

6. **Cursor-Regler meldet nur die Zeit, nicht die Spannungen am Cursor (WCAG 1.3.1, Bedienbarkeit mit Screenreader).**
   `SupercapAcDiscover.tsx:790–801`. `aria-valuetext` ist „2,00 ms“. Die Werte u₁ und u<sub>C</sub> stehen in den Badges (`:493–529`), die (richtig) nicht live sind. Wer den Cursor mit Pfeiltasten über die Kurve schiebt, um „63 %“ zu finden (Auftrag 5), muss nach jedem Schritt den Regler verlassen und die Liste lesen.
   _Vorschlag:_ `formatSpoken={(d) => \`${fmtTime(d * tb, tb)}: u 1 ${…} Volt, u C ${…} Volt\`}`. Das ist keine Live-Region, sondern wird nur beim eigenen Schritt gesprochen, also im Sinne von „Live-Regionen sparsam“.

7. **Frequenz wird in Üben als „Zeit“ gesprochen.**
   `src/modules/shared/ExerciseView.tsx:58` (`Hz: 'time'`), Badge-Name aus `src/ui/quantities.ts:22`.
   Gemessen in `supercap-xc` und `supercap-ac-reihe`: Gegeben „Zeit f gleich 1 kHz“ (der Name ist versteckt, nur die Sprachausgabe hört ihn).
   _Vorschlag:_ Eine Größe `frequency` in `quantities.ts` (Name „Frequenz“, Farbe wie Zeit) und `Hz: 'frequency'`.

8. **Lösungsformeln in Üben werden falsch vorgelesen.**
   `src/modules/shared/speech.ts:8` (`/\^\{?2\}?/` frisst die schließende Klammer von `\sqrt{…^2}`), `SYMBOLS` ohne `\pi`, `src/content/exercise/helpers.ts:109` (`µ: '\\mu '` ergibt „µ F“). Inhalte `src/content/modules/supercap.ts:486`, `:530`, `:531`.
   Gemessene Namen:
   - „X C gleich 1 durch 2\pi mal 1 kHz mal 220 nF gleich 723 Ω“
   - „I gleich \dfrac3 VWurzel aus (1 kΩ) hoch 2 plus (498 Ω) hoch 2 gleich 2,69 mA“
   - „C gesamt gleich 1 durch 1/470 nF plus 1/1 µ F“, „tau gleich 1 kΩ mal 220 nF gleich 220 µ s“

   _Vorschlag:_ In `speech.ts` `[/\\pi\b/g, ' pi ']` in `SYMBOLS`, die Hoch-2-Regel als `/\^\{2\}|\^2/g`, nach `\mu` kein Leerzeichen (`'\\mu{}'` oder in `texToSpeech` `µ\s+` → `µ`). Einen Test mit genau diesen drei Ausdrücken ergänzen.

## Hinweise

9. **Beschriftungen überdecken sich im Schaltplan.** `acScene.ts:102–116` (Abb. 4) und `:185`, `:197` (Abb. 5). In Abb. 4 schneiden die Kondensatorplatten die Werte „0,22 µF“ und „0,47 µF“ (zwischen Komma und µ). In Abb. 5 liegt „I<sub>ges</sub>“ auf dem Amperemeterkreis, „I₁“–„I₃“ berühren ihre Kreise, „C₁“–„C₃“ und „1 µF“ (Abb. 4, C₃) berühren die Platten (Screenshots `sch4-1440.png`, `sch5-1440.png`). Vorschlag: Werte oberhalb der Kondensatoren eine Rasterzeile höher (`labelSide: 'above'` mit mehr Abstand), Amperemeter-Beschriftung `left` mit Abstand ≥ Kreisradius + 4.

10. **Der Name des Oszilloskops beschreibt die Einstellungen, nicht das Bild.** `SupercapAcDiscover.tsx:479`. Gut: Kurvenform, Frequenz, Strichart, Zeitbasis, V/Teil. Es fehlt, was man sieht. Vorschlag: einen Satz anhängen, z. B. „Kanal 2 steigt nach der Flanke bis 5,9 V und fällt danach auf 0,1 V.“ (Min/Max aus `scopeTable`). Bei „Zeitbasis zu langsam“ ergänzen: „Die Kurven sind zu dicht und nicht lesbar.“

11. **Raster im Oszilloskop 1,68 : 1 (L) bzw. 1,48 : 1 (D).** `Oscilloscope.tsx:68` (`--color-separator`). Die Werte gibt es exakt über Cursor und Tabelle, deshalb kein Muss. Beim Ablesen „Kästchen zählen“ (Erklären: „Die Zeitbasis sagt, wie viel Zeit ein Kästchen bedeutet“) hilft ein kräftigeres Raster, z. B. `--color-separator-opaque` für die Hauptteilung.

12. **Ansage beim Aufbauwechsel uneinheitlich.** `SupercapAcDiscover.tsx:676`. Innerhalb der Wechselstrom-Ansicht steht „Abb. 5: Kondensatoren parallel am Generator.“ in der Status-Region, beim Wechsel der Ansicht nichts. Der fokussierte Radio sagt den Namen ohnehin an, die Ansage ist also doppelt. Vorschlag: weglassen, wie beim Wechsel der Ansicht.

13. **„Rechteck“ ändert still die Spannung.** `SupercapAcDiscover.tsx:712–715`. Bei Sinus 19,8 V und Wechsel auf Rechteck springt der Regler auf 14 V ohne Rückmeldung (3.2.2). Vorschlag: Status „Spannung auf 14 V begrenzt (höchstens 7 V Effektivwert).“

14. **Formelzeichen im Badge und im Schaltplan.** `:397`: Badge „U A–B“ ohne Index, im Satz darunter U<sub>A–B</sub>. Sprachausgabe „Messgerät Iges“ (als Wort) im Schaltplan Abb. 5 (`ariaLabel.ts:55`, ID „Iges“). Vorschlag: `symbol={<>U<sub>{pair}</sub></>}`; Messgerät-IDs gesprochen „I ges“ bzw. „Amperemeter I gesamt“.

15. **Einheiten in `aria-valuetext` uneinheitlich.** „Zeitbasis“, „Kanal 1/2“ sagen „Volt je Teil“, dagegen „Spannung“ „3,00 V“, „Cursor t“ „2,00 ms“, „Frequenz f“ „1 kHz“, „Widerstand R“ „4,7 kΩ“. Kurzformen wie „ms“ werden nicht von jeder Sprachausgabe aufgelöst. Vorschlag: `formatSpoken` mit ausgeschriebener Einheit („3,00 Volt“, „2 Millisekunden“, „1 Kilohertz“).

16. **Schaltplantext bei 320 px klein.** Die Szene skaliert mit: Messpunkte A–E etwa 8 px, Bauteilwerte etwa 9 px Schriftgröße. Beim Zoomen bis 200 % wächst sie mit (1.4.4 ✔), auf einem kleinen Telefon ist sie knapp. Vorschlag: Mindestbreite des Schaltplans wie im Gleichstrom-Teil, darunter seitlich verschieben.

17. **Zeitspalte der Oszilloskop-Tabelle immer in ms mit 3 Nachkommastellen.** `:550`, `:562`. Bei 10 µs/Teil steht „0,005“, bei 50 ms/Teil „−50,000“. Vorschlag: Einheit wie die Zeitbasis wählen (`fmtTime`), Kopf „t in µs“ bzw. „t in ms“.

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build `8f76ded`)

`requestAnimationFrame`-Abstände, je Szenario 3 Durchgänge in getrennten Kontexten. 16,7 ms bedeutet, der Frame wurde gehalten. Regler: echte Maus-Ziehbewegung (`page.mouse`) über den ganzen Bereich hin und zurück, 2 s.

| Szenario                           | Frames (3 Läufe) | p50     | p95                       | max                 | > 20 ms        | Eingaben | Long Tasks / Lauf     |
| ---------------------------------- | ---------------- | ------- | ------------------------- | ------------------- | -------------- | -------- | --------------------- |
| Leerlauf Abb. 8                    | 120 / 120 / 120  | 16,7 ms | 16,7–16,8 ms              | 16,8 ms             | 0 %            | –        | 0                     |
| **(a) Abb. 8 „Cursor t“ ziehen**   | 91 / 95 / 89     | 16,7 ms | **50,1 / 33,3 / 50,0**    | 50,1 / 66,6 / 66,6  | 26 / 25 / 31 % | 36–41    | 8 / 1 / 4 (max 68 ms) |
| **(b) Abb. 8 „Frequenz f“ ziehen** | 54 / 53 / 60     | 16,7 ms | **100,1 / 166,6 / 100,1** | 133,4 / 200 / 116,7 | 46 / 32 / 33 % | 19–24    | 10–13 (max 213 ms)    |
| **(c) Abb. 4 „Spannung“ ziehen**   | 115 / 107 / 120  | 16,7 ms | **33,3 / 33,3 / 16,8**    | 33,4 / 50,0 / 33,4  | 6 / 11 / 2 %   | 46–55    | 0 / 2 (max 56 ms) / 0 |
| **(d) Abb. 5 „Frequenz f“ ziehen** | 118 / 116 / 116  | 16,7 ms | **16,8 / 33,3 / 16,8**    | 33,4                | 3 / 6 / 5 %    | 49–60    | 0                     |

Zeit je Schritt am Regler „Frequenz f“ (Abb. 8, 4×, Tastatur, bis zum übernächsten Frame): 43–54 ms von 200 Hz bis 5 kHz, 146–207 ms von 10 kHz bis 5 MHz. CPU-Profil (15 Schritte): Der größte Teil ist „(program)“ (Canvas rastern), das eigene JavaScript des Moduls nur etwa 115 ms.

Bewertung:

- **(c) und (d): im Rahmen.** p50 16,7 ms, p95 16,8–33,3 ms, höchstens 11 % der Frames > 20 ms. Das entspricht den anderen Modulen in dieser Sandbox (33 ms). Die Zeigerrechnung kostet fast nichts.
- **(a) Cursor: knapp verfehlt.** p95 33–50 ms, weil jeder Schritt das ganze Bild neu zeichnet → Sollte 4.
- **(b) Frequenz Abb. 8: deutlich verfehlt.** p95 100–167 ms, Long Tasks bis 213 ms, ausgelöst durch die dichten Zickzack-Kurven ab 10 kHz und das Neuanlegen des Canvas → Muss 3.

Skripte und Ausgaben im Scratchpad unter `ac/`:

- `focus.cjs`, `arrows.cjs`: Tab-Folge, Pfeiltasten über die Grenze Gleich-/Wechselstrom, Live-Regionen, Messspitzen
- `axe.cjs`: axe in 20 Zuständen, ARIA-Snapshots (`aria-abb4.txt`, `aria-abb5.txt`, `aria-abb8.txt`)
- `shots.cjs`, `zoom.cjs`: Screenshots L/D/forced-colors, Wechsel des Farbschemas, Schaltplan vergrößert
- `reflow.cjs`, `reflow2.cjs`: 320 px, überstehende Elemente
- `practice.cjs`: Erklären/Üben, Formelnamen, reduzierte Bewegung
- `frames.cjs` (`frames.txt`, `frames.json`), `prof.cjs`: Frame-Messung, Zeit je Schritt, CPU-Profil

## Was gut gelöst ist

| Thema                      | Umsetzung                                                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wechsel der Ansicht        | Eine Auswahl „Aufbau“ für Abb. 1–8; beim Wechsel Gleich-/Wechselstrom wird das gewählte Radio wieder fokussiert, Rechenmodell und Messwerte aus Stufe 1 bleiben ✔ |
| Messspitzen                | Segmente „A–B“ mit Namen „A–B: Messspitzen an A und B“, Messpunkte im Schaltplan hervorgehoben (fett, größer, Farbe) ✔                                            |
| Messtabelle                | Echte Indizes in der Anzeige, „X_C“ nur in der kopierten TSV; leere Zellen mit Grund („noch leer“, „entfällt“, „selbst rechnen“) ✔                                |
| Live-Region                | Nur Handlungen werden angesagt (übernommen, geleert, kopiert, PNG), nicht die Reglerschritte; Callouts mit laufenden Werten sind `role="note"` ✔                  |
| Oszilloskop                | `role="img"` mit Einstellungen im Namen, Kanal 2 gestrichelt, Legende als Text, Tabelle als Alternative, PNG mit Hintergrund ✔                                    |
| Kontrast und Kontrastmodus | Kurven, Cursor und Marken ≥ 4,9 : 1 in L und D; Rahmen in `forced-colors` sichtbar ✔                                                                              |
| Erklären                   | Neue Formeln mit eigener Sprechfassung (`spoken`) ✔                                                                                                               |

## Umsetzung

| Nr. | Befund                                   | Umsetzung                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Messwerttabelle bei 320 px               | Tabelle in eigener Scroll-Region (`role="region"`, „Messwerttabelle“, per Tastatur fokussierbar); E2E-Reflow für Abb. 4 und 8                                                                                                                                                                                                                                                                                                                                                       |
| M2  | Kondensatorwerte gesprochen              | `spokenLabel` je Bauteil: „Kondensator C₁, 0,22 Mikrofarad“; Generator mit Kurvenform und Spannung                                                                                                                                                                                                                                                                                                                                                                                  |
| M3  | Frame-Zeit Frequenzregler                | Ab 60 Perioden auf dem Schirm wird nur die Hüllkurve gezeichnet, Puffer werden wiederverwendet; ab 150 Perioden Hinweis „Zeitbasis zu langsam“; Schaltplan, Rechnung und Kurven folgen dem Regler über `useDeferredValue`. Nachmessung (4×, je 3 Läufe, 2 s Ziehen): Frequenz Abb. 8 p95 16,8–33,3 ms, 4–6 % > 20 ms, keine Long Tasks (vorher p95 100–167 ms, 32–46 %); Frequenz Abb. 5 p95 16,7–16,8 ms; Spannung Abb. 4 p95 16,8–33,3 ms; Cursor p95 16,7–33,3 ms, 2–7 % > 20 ms |
| S4  | Cursor zeichnet das ganze Bild neu       | Cursor als CSS-Overlay über dem Canvas                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| S5  | Kein Neuzeichnen beim Farbschema-Wechsel | `subscribeThemeChange` im Oszilloskop                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| S6  | Cursor sagt nur die Zeit                 | `formatSpoken` mit u₁ und u_C                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| S7  | „Zeit f“ im Üben                         | neue Größe `frequency` (f, Hertz)                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| S8  | Sprachausgabe der Lösungsformeln         | `speech.ts`: „pi“, µ ohne Leerzeichen, „/“ als „durch“, `^2` schluckt keine Klammer mehr (Bruch mit Wurzel im Nenner); Test ergänzt                                                                                                                                                                                                                                                                                                                                                 |
| H9  | Beschriftungen überdecken sich           | offen, kosmetisch; mit dem Lehrermodus (Phase 6)                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| H10 | Name des Oszilloskops                    | Satz angehängt: „Kanal 2 bewegt sich zwischen … und …“ bzw. „Die Kurven sind zu dicht und nicht lesbar.“                                                                                                                                                                                                                                                                                                                                                                            |
| H11 | Rasterkontrast                           | offen; Werte sind über Cursor und Tabelle exakt ablesbar                                                                                                                                                                                                                                                                                                                                                                                                                            |
| H12 | Doppelte Ansage beim Aufbauwechsel       | Status-Ansage entfernt                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| H13 | „Rechteck“ ändert still die Spannung     | Status „Spannung auf 14 V begrenzt (höchstens 7 V Effektivwert).“                                                                                                                                                                                                                                                                                                                                                                                                                   |
| H14 | Badge und „Iges“                         | Badge mit Index U<sub>A–B</sub>; Messgerät gesprochen „I gesamt“                                                                                                                                                                                                                                                                                                                                                                                                                    |
| H15 | Einheiten in `aria-valuetext`            | offen; Kurzformen wie im übrigen Projekt, eigener Durchgang für alle Module                                                                                                                                                                                                                                                                                                                                                                                                         |
| H16 | Schaltplantext bei 320 px                | offen; Zoom bis 200 % funktioniert                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| H17 | Zeitspalte der Tabelle                   | Einheit folgt der Zeitbasis (ms bzw. µs)                                                                                                                                                                                                                                                                                                                                                                                                                                            |
