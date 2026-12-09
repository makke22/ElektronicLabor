# Review Phase 6 – Modul „Transformator“: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 9. Dezember 2026, Branch `feat/transformator`, Commits `65a8d09`, `a19471c`, `05e65a3`. Die Laufzeitmessungen liefen am aktuellen `npm run build` (`dist/` vom Stand `05e65a3`), ausgeliefert mit `vite preview --port 4173`. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/transformer/TransformerDiscover.tsx` (+ `.module.css`), `experiment.ts`, `src/circuit-view/transformerScene.ts`, `symbols/Symbols.tsx` (`TransformerSymbol`), `symbols/ariaLabel.ts`, `SchematicView.tsx` (Transformator-Zweige), `src/charts/Oscilloscope.tsx` (neue Props `zeroDiv`, Cursor-Overlay), `src/content/modules/transformer.ts` (Erklären und fünf Üben-Vorlagen), `src/modules/shared/speech.ts` (neue Regeln für `\eta`, `\ddot{u}`, `\%`), `src/modules/shared/ExerciseView.tsx` (Angaben ohne Einheit, Größe `count`), `src/ui/quantities.ts`, `e2e/transformer.spec.ts`. Route `#/transformer` (aus `src/app/modules.ts`).

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Tab-Folge mit Rollen, Namen, `aria-valuetext`, Größe und Fokusstil; Pfeiltasten in allen fünf Auswahlen
- MutationObserver auf allen Live-Regionen beim Ziehen und Umschalten
- ARIA-Snapshots in vier Zuständen (Wechsel/Gleich × Ideal/Realistisch, offen/10 Ω)
- Kontrast an den gerenderten Farben (Light/Dark), Pixelprobe im Canvas
- `forced-colors: active` (Emulation, L und D), `prefers-reduced-motion`, Wechsel des Farbschemas bei offenem Oszilloskop
- Reflow 320 px in drei Zuständen, `--font-scale` 1,5 (Präsentationsmodus) und 2 bei 1024/1180/1280/1440 px, 640 px (≈ 200 % Zoom)
- Formelnamen in Erklären und allen fünf Üben-Vorlagen (Tipps und Lösung aufgeklappt)
- Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, Zeit je Schritt, CPU-Profil, Zählung der Canvas-Zeichnungen

## Ergebnis: **nicht freigegeben – 1 × „blockierend“, 5 × „sollte“, 8 × „kann“**

Die Grundlage ist gut:

- axe meldet in 17 Scans (Entdecken in drei Zuständen je L/D, Erklären, fünf Üben-Vorlagen, E2E-Fälle) **keinen Verstoß**. „incomplete“ nur `color-contrast` (SVG, Canvas), von Hand geprüft.
- Alle Bedienelemente sind per Tastatur erreichbar, Reihenfolge Spannungsart → Rechenmodell → Spannung → N₁ → N₂ → Last → Forscheraufträge, Fokusring überall 3 px ✔.
- Die vier Auswahlen sind echte `radiogroup`s mit Roving-Tabindex; Pfeiltasten laufen auch in der umbrechenden Last-Auswahl richtig rund („10 Ohm → … → 470 Ohm → offen (Leerlauf)“) ✔. Die Last-Optionen heißen „offen (Leerlauf)“, „10 Ohm“ usw., beginnen also mit der sichtbaren Beschriftung ✔.
- Der Spannungsregler meldet „12,0 Volt“, Name „Spannung U (Effektivwert)“ bzw. bei Gleichspannung „Spannung U“ ✔. 20 Reglerschritte: **0** Ansagen ✔.
- Schaltplan: Quelle „Stelltransformator, Wechselspannung 12 Volt, 50 Hertz“ bzw. „Netzgerät, Gleichspannung 12 Volt“, Transformator „Transformator T, Primärwicklung 500 Windungen, Sekundärwicklung 1000 Windungen“ ✔. Punkte an den Wicklungsanfängen und Kernstrich in `currentColor`, im Kontrastmodus `CanvasText` ✔.
- Oszilloskop: `role="img"` mit Name aus Strichart, Zeitbasis, Scheitelwerten, V/Teil und Phasenlage („u 2 eilt u 1 um etwa 45 Grad nach.“) ✔. Kanal 2 gestrichelt, Legende als Text ✔. Neu gezeichnet beim Wechsel des Farbschemas ✔ (Light → Dark: Pixel `#2c2c2e`).
- Reflow 320 px in allen Zuständen 0 px, Erklären und Üben 0 px ✔. Schaltplan in seitlich verschiebbarer Region ✔.
- Touch-Ziele: Regler 310 × 44, Segmente 36 px + `::after` = 44 px, auch in der zweizeiligen Last-Auswahl (Zeilenabstand 8 px) ✔.
- `prefers-reduced-motion`: Das Modul hat keine Animation (keine Stromfluss-Ebene im Wechselstromkreis), übrig sind nur die 0,01-ms-Übergänge der Segmente ✔.

Offen ist ein blockierender Befund: Die Sicherheitswarnung „Hohe Spannung“ erscheint still (WCAG 4.1.3).

| Prüfung                   | Ergebnis                                                                                                                                                                                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                       | 17 Scans in L und D: Wechsel/Realistisch/10 Ω mit N₂ = 1000; Wechsel/Ideal/offen mit „Hohe Spannung“; Gleich/Realistisch/10 Ω; Erklären; Üben `transformer-spannung`, `-strom`, `-last`, `-typenschild`, `-wirkungsgrad` mit Tipps und Lösung. **0 Verstöße.**                                                                                    |
| Tastatur                  | Tab: Einstellungen → Tabpanel → „Wechsel ~“ → „Ideal“ → Spannung → N₁ „500“ → N₂ „250“ → Last „offen (Leerlauf)“ → 5 × „Was beobachtest du?“. Logisch ✔. Oszilloskop ist (richtig) nicht fokussierbar.                                                                                                                                            |
| Namen/Rollen              | Gruppen „Spannungsart“, „Rechenmodell“, „Primärspule N 1, Windungen“, „Sekundärspule N 2, Windungen“, „Last R L“ ✔. Badges ü und η heißen versteckt „Zahl“ → Sollte 2. „Wechsel ~“ → Kann 14.                                                                                                                                                     |
| Live-Region               | Eine `role="status"`-Region. Regler: 0 Ansagen ✔. Spulen, Last, Modell: 0 Ansagen ✔. Spannungsart: „Gleichspannung: Sekundärspannung 0 Volt“ bzw. „Wechselspannung“ (doppelt zum Radio → Kann 7). „Hohe Spannung“ und „Kurzschluss“/Strombegrenzung werden nicht angesagt → Blockierend 1.                                                        |
| Sprechtexte Messwerte     | „Spannung U₁ = 11,98 V“, „Strom I₁ = 1,15 A“, „Leistung P₁ = 9,50 W“ ✔. „Zahl ü = 0,50“, „Zahl η = 32,7 %“ → Sollte 2. ü und η sind echte Zeichen, „%“ wird gesprochen ✔.                                                                                                                                                                         |
| Sprechtexte Formeln       | `\ddot{u}` → „ü“, `\eta` → „eta“, `\%` → „Prozent“ ✔ („eta gleich P 2 durch P 1 gleich 80,1 Prozent“). Nicht übersetzt: „N 2 < N 1“, „ü > 1“, „P V gleich P 1 - P 2“ → Sollte 3.                                                                                                                                                                  |
| Kontrast L / D            | Canvas auf `--color-grouped-bg-tertiary`: Kanal 1 18,8 / 13,9 : 1, Kanal 2 6,31 / 5,34 : 1 ✔; Raster 1,68 / 1,48 : 1 (Kann 11). Legende Kanal 2 7,04 / 6,52 : 1 ✔. Badges: Spannung 5,98 / 5,49, Strom 4,78 / 5,83, Leistung 4,74 / 8,83, ü/η 18,3 / 12,8 : 1 ✔. Callouts 18,8 / 14,1 : 1 ✔. Schaltzeichen 21 / 17 : 1 ✔.                         |
| Info nicht nur über Farbe | Kanal 1 durchgezogen, Kanal 2 gestrichelt, Legende „— Kanal 1“ / „- - Kanal 2“ ✔. Badges mit Formelzeichen ✔. Im Idealmodus liegen beide Kurven genau übereinander → Kann 8.                                                                                                                                                                      |
| `forced-colors: active`   | Schaltplan mit Transformator, Punkten und Kern in `CanvasText` ✔, Segmente, Regler, Fokus sichtbar ✔. Oszilloskop: Rahmen `CanvasText`, Raster `CanvasText` (L) ✔; bei Kontrastmodus **und** dunklem Farbschema bleibt das Raster dunkelgrau → Kann 11 (Token-Spezifität, modulübergreifend).                                                     |
| `prefers-reduced-motion`  | `document.getAnimations()` nach Umschalten: nur `CSSTransition` mit 0,01 ms, keine Stromfluss-Ebene ✔.                                                                                                                                                                                                                                            |
| Reflow 320 px             | Realistisch/10 Ω, Ideal/offen mit „Hohe Spannung“, Gleich: **0 px** ✔. Canvas 238 px breit, Schaltplan 403 px in verschiebbarer Region, Text darin 11 px.                                                                                                                                                                                         |
| Schrift 150 % / 200 %     | Präsentationsmodus (1,5): 1024 und 1440 px ✔, **1180 px: Überschrift „Versuchstransformator“ abgeschnitten** → Sollte 6. `--font-scale: 2` bei 1280 px: Simulationsspalte 200 px, Badges abgeschnitten → Kann 12 (modulübergreifend, Ohm und Superkondensator gleich). 640 px (≈ 200 % Browser-Zoom) mit 1 und 1,5: 0 px, nichts abgeschnitten ✔. |
| Touch-Ziele               | Regler 310 × 44, Segmente 97–354 × 36 + `::after` 4 px = 44 ✔, Aufträge 191 × 44 ✔.                                                                                                                                                                                                                                                               |
| Frame-Budget              | Spannungsregler (Realistisch, 10 Ω): p95 Median 33,3 ms, ein Ausreißer-Durchgang bis 83 ms. Schnelles Umschalten Spulen/Last: p95 83–150 ms, 50–90 ms je Klick → Sollte 4 und 5. Tabelle unten.                                                                                                                                                   |

## Blockierend

1. **Die Sicherheitswarnung „Hohe Spannung“ und der Kurzschluss bei Gleichspannung erscheinen still (WCAG 4.1.3 Statusmeldungen).**
   `TransformerDiscover.tsx:263–268` (Callout „Hohe Spannung“, `role="note"`), `:146–152` (Callout „Kurzschluss“ / „Gleichspannung am Trafo“), `:193–196` (Statustext).
   Gemessen: Ideal, N₁ = 500, N₂ = 1000, Regler mit „Ende“ auf 12 V → U₂ = 24 V, die Warnung erscheint, Mutationen in Live-Regionen: **0**. Der Fokus steht dabei auf dem Regler; wer mit Screenreader arbeitet, hört nur „12,0 Volt“. Gerade diese Warnung („über 25 V~ … nicht mehr sicher“) ist der Lerninhalt zur Sicherheit. Beim Wechsel auf Gleichspannung kommt „Gleichspannung: Sekundärspannung 0 Volt“, aber nicht, dass die ideale Wicklung ein Kurzschluss ist und das Netzgerät in die Strombegrenzung geht. Im Modul „Ohmsches Gesetz“ ist derselbe Fall (Überlast) so gelöst, dass eine Status-Region nur beim Überschreiten und Unterschreiten der Schwelle meldet (`phase4-ohm-a11y.md`, Befund 3).
   _Vorschlag:_
   - Eine zweite `role="status"`-Region mit festem Text, abgeleitet aus einem booleschen `highVoltage = ac && U2 > U1 && U2 >= 23.95`: „Achtung: Auf der Sekundärseite liegen 24 Volt oder mehr.“ Der Text ändert sich nur beim Umschlagen von `highVoltage`, nicht bei jedem Reglerschritt (den Wert über `useDeferredValue` bzw. den Callout-Zustand ableiten, nicht aus `U`).
   - Statustext bei Gleichspannung abhängig vom Ergebnis: `r.short` → „Gleichspannung: Kurzschluss. Das Netzgerät begrenzt auf 5 Ampere, die Sekundärspannung ist 0 Volt.“; sonst „Gleichspannung: Sekundärspannung 0 Volt, die Wicklung wird heiß.“
   - Komponententest in `TransformerDiscover.test.tsx`: N₂ = 1000, Regler auf Maximum → genau eine Ansage; weitere Schritte über 24 V → keine weitere.

## Sollte

2. **Übersetzungsverhältnis, Wirkungsgrad und Windungszahlen heißen für den Screenreader „Zahl“.**
   `src/ui/quantities.ts:34` (`count: { name: 'Zahl' }`), `TransformerDiscover.tsx:122–142`, `ExerciseView.tsx:267` (`g.unit === '' ? 'count'`), `ExerciseView.tsx:58` (`VA: 'power'`).
   Gemessen: Entdecken „Zahl ü = 0,50“, „Zahl η = 32,7 %“; Üben `transformer-spannung` „Zahl N1 = 2300“, „Zahl N2 = 240“; `transformer-typenschild` „Leistung S = 63 VA“. Der versteckte Name soll erklären, was das Formelzeichen bedeutet; „Zahl“ sagt nichts, und S ist keine Wirkleistung.
   _Vorschlag:_ `QuantityBadge` eine optionale Prop `name` geben, die `info.name` ersetzt. Entdecken: „Übersetzungsverhältnis“, „Wirkungsgrad“. Üben: `GivenValue` um ein optionales `name` erweitern („Windungszahl“, „Scheinleistung“) und an die Badge weiterreichen. Den Standardnamen von `count` neutral lassen, aber nie ohne `name` verwenden.

3. **Vergleichszeichen und Minus werden in Formeln nicht gesprochen.**
   `src/modules/shared/speech.ts:17–38` (keine Regel für `<`, `>`, `-`). Betroffen `src/content/modules/transformer.ts:81–82` („N 2 < N 1“, „ü > 1“, „N 2 > N 1“, „ü < 1“), `:379`, `:383` („P V gleich P 1 - P 2 gleich 32,7 W - 26,2 W“).
   Viele Sprachausgaben lassen „<“, „>“ und „-“ bei der Standard-Satzzeichenstufe weg. Dann hört man „N 2 N 1: Die Spannung wird heruntergesetzt“ und „P 1 P 2“, genau die Aussage fehlt.
   _Vorschlag:_ In `SYMBOLS` ergänzen: `[/\\le\b|≤/g, ' kleiner gleich ']`, `[/\\ge\b|≥/g, ' größer gleich ']`, `[/</g, ' kleiner als ']`, `[/>/g, ' größer als ']`, `[/\s-\s/g, ' minus ']` (nur zwischen Leerzeichen, damit negative Zahlen „−5“ und Bindestriche in `\text{}` unberührt bleiben). Test mit genau diesen Ausdrücken in `speech.test.ts`.

4. **Das Oszilloskop zeichnet jede Änderung zweimal und liest dabei jedes Mal die Styles neu.**
   `src/charts/Oscilloscope.tsx:64–182`: Im selben Effekt wird `draw()` aufgerufen **und** ein neuer `ResizeObserver` angelegt (`:175`); der meldet sich beim `observe` sofort und zeichnet ein zweites Mal. `:78–79` `readChartTheme(canvas)` und `getComputedStyle(canvas)` erzwingen bei jeder Zeichnung eine Style-Berechnung der Seite.
   Gemessen (Zählung der `clip()`-Aufrufe): 10 Spannungsschritte → **20** Zeichnungen, 5 Lastschritte → **10**. Im CPU-Profil (4×, 24 Schritte) ist die Zeichenfunktion mit 84 ms Selbstzeit der größte eigene JavaScript-Block, dazu kommt das Rastern in „(program)“.
   _Vorschlag:_ `ResizeObserver` und `subscribeThemeChange` in einen eigenen Effekt nur beim Einhängen legen, der über eine Ref die jeweils aktuelle `draw`-Funktion aufruft. Theme-Farben in einer Ref zwischenspeichern und nur bei Theme-Wechsel neu lesen. Zeichnen per `requestAnimationFrame` bündeln (mehrere Änderungen im selben Frame → eine Zeichnung). Das nützt auch dem Superkondensator (Abb. 8).

5. **Umschalten von Spulen, Last und Rechenmodell kostet 50–90 ms je Klick (4×).**
   `TransformerDiscover.tsx:62–65` (nur `U` läuft über `useDeferredValue`), `:207`, `:236`, `:247`, `:260` (`setRealistic`, `setN1`, `setN2`, `setRL` synchron).
   Gemessen: Zeit bis zum übernächsten Frame je Pfeiltaste in der Last-Auswahl 86 ms (Realistisch) bzw. 50 ms (Ideal), Primärspule 84 / 46 ms. Schnelles Anklicken über 2 s: p95 **83–150 ms**, 45–52 % der Frames > 20 ms, Long Tasks bis 89 ms (Tabelle unten). Im Profil: „(program)“ (Rastern von Canvas und SVG) 972 ms, `setAttribute` 101 ms, `focus` 87 ms (Style-Berechnung beim Fokuswechsel), React 220 ms. Die Auswahlmarke im Segment folgt dem Klick deshalb sichtbar verzögert. INP liegt mit ≈ 90 ms noch im grünen Bereich, deshalb kein Blocker; für die Plattformregel (ADR 0006) und Chromebooks ist es aber knapp.
   _Vorschlag:_ Die Szenen-Parameter gesammelt über `useDeferredValue` führen (`const pd = useDeferredValue({ U, ac, N1, N2, RL, realistic })` mit stabiler Identität) oder die Setter in `startTransition` legen. So wechselt das Segment sofort, Schaltplan, Rechnung und Oszilloskop folgen unterbrechbar. Zusammen mit Befund 4 nachmessen.

6. **Die Überschrift „Versuchstransformator“ wird im Präsentationsmodus abgeschnitten (WCAG 1.4.4).**
   `TransformerDiscover.tsx:102–104`, `TransformerDiscover.module.css:1–5` (`.cardTitle` ohne Umbruchregel).
   Gemessen mit `data-presentation` (Schrift × 1,5): bei 1180 px Breite (iPad quer) ist die Simulationsspalte 280 px breit, das Wort braucht 337 px in 230 px Platz, sichtbar ist „Versuchstransform“. Bei 1280 px ragt es 7 px in den Innenabstand. Ein deutsches Kompositum ohne Trennstelle bricht nicht um. Die anderen Module haben kürzere Kartentitel.
   _Vorschlag:_ `.cardTitle { overflow-wrap: anywhere; hyphens: auto; }` (die Seite hat `lang="de"`, Safari 16.4 und Chrome 109 trennen damit) oder ein weiches Trennzeichen „Versuchs&shy;transformator“. E2E: Präsentationsmodus, 1180 × 820, `scrollWidth ≤ clientWidth` für alle `h2`.

## Kann

7. **Doppelte Ansage beim Wechsel der Spannungsart.** `TransformerDiscover.tsx:195`. „Wechselspannung“ kommt in die Status-Region, das fokussierte Radio sagt „Wechsel ~, ausgewählt“ ohnehin. Vorschlag: bei Wechselspannung nichts ansagen (wie in `phase5-superkondensator-ac-a11y.md`, H12), bei Gleichspannung den Text aus Befund 1.

8. **Oszilloskop: Name und Legende.** `TransformerDiscover.tsx:96`, `:169–173`.
   - Der Name kürzt Einheiten ab („16,9 V bei 5,0 V je Teil“) und nennt die Frequenz nicht. Vorschlag: „16,9 Volt“, „5 Volt je Teil“ und „50 Hertz, zweieinhalb Perioden auf dem Schirm“.
   - Bei U = 0 V heißt es „Beide Kurven sind in Phase.“ Vorschlag: bei U₁ = 0 „Beide Kanäle zeigen eine Nulllinie.“
   - Die Strichsymbole „—“ und „- -“ in der Legende werden als „Gedankenstrich“ bzw. „Bindestrich Bindestrich“ gelesen. Vorschlag: in `<span aria-hidden="true">` legen, die Strichart steht schon im Namen des Bildes.
   - Im Idealmodus wählt die Automatik V/Teil so, dass beide Kurven gleich hoch sind; dann liegt Kanal 2 genau auf Kanal 1 und ist kaum zu erkennen. Vorschlag: im Namen ergänzen „Die Kurven liegen übereinander.“ oder Kanal 2 mit eigener V/Teil-Stufe zeichnen, wenn die Pixelhöhen gleich wären.

9. **Schaltplan: gesprochene Kennungen.** `TransformerDiscover.tsx:86`, `symbols/ariaLabel.ts:17–22`, `:55`. Der Gruppenname sagt „12,0 V“ und „10 Ω“ (Kurzformen), „Amperemeter A 1“, das Bauteil darin „Messgerät A1, Strommessung 10 Ampere“. Der Lastwiderstand heißt „Widerstand RL“ – manche Sprachausgaben lesen das als Silbe. Vorschlag: `spokenId` um `RL` → „R L“ erweitern, Gruppenname mit `formatWithUnit(…, 'Volt')`/„Ohm“, für die Messgeräte `spokenLabel` „Amperemeter A 1“ / „Voltmeter V 1“ wie im Gruppennamen.

10. **Beschriftungen berühren Symbole.** `transformerScene.ts:78`, `:91` (A₁, A₂ `labelSide: 'above'`), `:80`, `:93` (V₁, V₂ rechts), `SchematicView.tsx:462` (Abstand 48 für T). Der Index von A₁/A₂ wird vom Kreis überdeckt, V₁/V₂ berühren den Kreis. In schmaler Darstellung (Präsentationsmodus 1180 px) überlappen „T“ und „500 : 250“. Vorschlag: Messgerät-Beschriftungen mit Abstand ≥ Kreisradius + 4; „T“ und Übersetzung in eine Zeile („T 500 : 250“).

11. **Raster- und Kanalkontrast, Kontrastmodus mit dunklem Schema.** `Oscilloscope.tsx` (Raster `theme.grid` = `--color-separator`), `src/ui/tokens.css:101` gegen `:391–397`. Raster 1,68 / 1,48 : 1, Kanal 1 gegen Kanal 2 2,98 / 2,61 : 1 (durch Strichart getrennt ✔). Im Kontrastmodus mit dunklem Farbschema gewinnt `:root:not([data-theme='light'])` (Spezifität 0,2,0) gegen `:root` im `forced-colors`-Block (0,1,0); `--color-separator` bleibt dann dunkelgrau statt `CanvasText`. Modulübergreifend; Vorschlag: im `forced-colors`-Block `:root:not([data-theme='light']), :root, [data-theme]` als Selektor. Für das Raster wie in H11 des Superkondensator-Reviews `--color-separator-opaque` für die Hauptteilung.

12. **`--font-scale: 2` bei breiten Fenstern: Spalten zu schmal.** `ModuleLayout` (modulübergreifend). Bei 1280 px und Faktor 2 bekommt die Simulationsspalte 200 px, die Badges werden abgeschnitten (I₁ „143,8 m…“), bei Ohm und Superkondensator genauso. Bei Browser-Zoom 200 % (640 px) passt alles, WCAG 1.4.4 ist also erfüllt. Vorschlag für eine spätere Runde: einspaltig, sobald die Simulationsspalte unter etwa `360px * var(--font-scale)` fällt.

13. **E2E-Abdeckung.** `e2e/transformer.spec.ts:33–39` prüft Reflow nur im Startzustand. Vorschlag: zusätzlich 320 px mit „Hohe Spannung“ und Gleichspannung (heute grün), Präsentationsmodus 1180 px (Befund 6) und die Ansage aus Befund 1.

14. **„Wechsel ~“ wird mit „Tilde“ vorgelesen.** `TransformerDiscover.tsx:26–29`. Vorschlag: `ariaLabel: 'Wechsel ~, Wechselspannung'` bzw. `'Gleich, Gleichspannung'`; der Name beginnt weiter mit der sichtbaren Beschriftung (2.5.3).

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build `05e65a3`)

`requestAnimationFrame`-Abstände über 2 s, je Szenario 3 Durchgänge in getrennten Kontexten; 16,7 ms bedeutet, der Frame wurde gehalten. Regler: echte Maus-Ziehbewegung (`page.mouse`) über den ganzen Bereich hin und zurück (eine Periode je Sekunde). Umschalten: Mausklicks reihum auf die neun Segmente N₁, N₂ und Last, so schnell Playwright klickt (≈ alle 45 ms). Der Regler wurde wegen der Streuung in drei Serien gemessen.

| Szenario                                        | Frames (je Lauf)                     | p50       | p95                                                  | max         | > 20 ms                  | Eingaben | Long Tasks / Lauf          |
| ----------------------------------------------- | ------------------------------------ | --------- | ---------------------------------------------------- | ----------- | ------------------------ | -------- | -------------------------- |
| Leerlauf (Wechsel, Realistisch, 10 Ω)           | 120 / 120 / 120                      | 16,7 ms   | 16,7 ms                                              | 16,8 ms     | 0 %                      | –        | 0                          |
| **Spannung ziehen, Wechsel, Realistisch, 10 Ω** | 93/93/77 · 114/113/113 · 104/116/115 | 16,7 ms   | **49,9/33,4/83,3 · 33,3/33,4/33,3 · 33,4/33,3/33,3** | 33,4–83,4   | 28–30 % · 7–8 % · 6–14 % | 22–35    | 1/1/10 (max 90 ms) · 0 · 0 |
| Spannung ziehen, Wechsel, Ideal, offen          | 109 / 114 / 112                      | 16,7 ms   | 33,3 / 33,3 / 33,3                                   | 50,0–66,6   | 7–12 %                   | 31–35    | 0–1 (max 62 ms)            |
| **Spulen/Last schnell anklicken, Realistisch**  | 48/44/42 · 48/48/47                  | 16,7–49,9 | **83,4/150,0/100,0 · 83,3/100,0/83,3**               | 83,4–150,1  | 27–52 %                  | 22–49    | 1–14 (max 89 ms)           |
| Spulen/Last schnell anklicken, Ideal            | 42 / 49 / 43                         | 16,7–33,4 | 100,0 / 100,0 / 100,0                                | 100,0–116,7 | 45–50 %                  | 38–41    | 6–8 (max 80 ms)            |
| Last per Pfeiltaste durchschalten, Realistisch  | 47 / 44 / 45                         | 50,0 ms   | 50,1 / 66,7 / 66,7                                   | 66,7–83,3   | 95–96 %                  | –        | 0                          |

Zeit je Schritt bis zum übernächsten Frame (4×, Tastatur): Spannung 43 ms (Realistisch) / 39 ms (Ideal), Last 86 / 50 ms, Primärspule 84 / 46 ms. CPU-Profil (12 Last- und 12 Spannungsschritte, Realistisch): „(program)“ 972 ms, React (`index`) 220 ms, Oszilloskop-Zeichnen (`charts`) 116 ms, `setAttribute` 101 ms, `focus` 87 ms, Modulcode 18 ms. Die Netzwerkrechnung (`solveAC`) fällt nicht ins Gewicht.

Bewertung:

- **Spannungsregler: im Rahmen der Sandbox.** In 7 von 9 Läufen p95 33,3 ms, höchstens 14 % der Frames > 20 ms, keine Long Tasks; ein Durchgang der ersten Serie lag bei 83 ms. Das entspricht den anderen Modulen in dieser Sandbox (33 ms). Das Ziel 16,7 ms aus CLAUDE.md wird wie überall nicht erreicht; die doppelte Zeichnung (Befund 4) ist der einfachste Hebel.
- **Umschalten: verfehlt.** p95 83–150 ms, weil jeder Klick synchron Szene, Rechnung, Schaltplan und zweimal das Oszilloskop neu aufbaut (Befunde 4 und 5). Auch im Idealmodus, die realistische Rechnung ist also nicht die Ursache.

Skripte und Ausgaben im Scratchpad unter `tr/`:

- `focus.cjs` (`focus.txt`): Tab-Folge, Pfeiltasten, Live-Regionen, ARIA-Snapshots, axe in 6 Zuständen
- `visual.cjs` (`visual.txt`): Screenshots L/D/forced-colors, Pixelprobe, Farbschema-Wechsel, Reflow 320 px, Schriftgrößen, Touch-Ziele, reduzierte Bewegung
- `scale.cjs`, `h2.cjs`: Abschneiden bei `--font-scale` 1,5/2 in drei Modulen, Präsentationsmodus 1180/1280/1366 px
- `practice.cjs` (`practice.txt`): Formelnamen in Erklären und Üben, axe
- `frames.cjs`, `frames2.cjs`, `frames3.cjs` (`frames*.txt`, `frames*.json`), `prof.cjs` (`prof.txt`), `draws.cjs`: Frame-Messung, Zeit je Schritt, CPU-Profil, Zählung der Zeichnungen

## Was gut gelöst ist

| Thema       | Umsetzung                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auswahlen   | Fünf `radiogroup`s mit Roving-Tabindex und sprechenden Gruppennamen; Last mit „offen (Leerlauf)“ und „10 Ohm“, umbrechend mit 44-px-Trefferflächen ✔ |
| Regler      | `aria-valuetext` mit ausgeschriebener Einheit („12,0 Volt“), Name nennt Effektivwert nur bei Wechselspannung ✔                                       |
| Live-Region | Keine Ansage bei Regler-, Spulen- und Lastschritten ✔                                                                                                |
| Schaltplan  | Quelle mit Spannungsart und Frequenz, Transformator mit beiden Windungszahlen gesprochen; Symbol in `currentColor`, im Kontrastmodus sichtbar ✔      |
| Oszilloskop | `role="img"` mit Scheitelwerten, V/Teil und Phasenlage im Namen; Kanal 2 gestrichelt; zeichnet beim Farbschema-Wechsel neu ✔                         |
| Formeln     | `\ddot{u}`, `\eta`, `\%` werden gesprochen; Erklären-Formeln mit eigener Sprechfassung ✔                                                             |
| Üben        | Windungszahlen ohne Präfix („2300“, nicht „2,3 k“), Lücken „U 2 in Volt“, „I 1 in Milliampere“ ✔                                                     |
| Reflow      | 320 px in allen Zuständen ohne seitliches Scrollen ✔                                                                                                 |

## Umsetzung

| Nr. | Schwere     | Umsetzung                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | blockierend | Zwei `role="status"`-Regionen mit festem Text: „Achtung: Auf der Sekundärseite liegen 24 Volt Wechselspannung oder mehr.“ und „Achtung: Kurzschluss. Das Netzgerät ist in der Strombegrenzung.“ bzw. „… in der Strombegrenzung.“ Sie melden nur beim Überschreiten. Komponententest ergänzt.                                                                                  |
| 2   | sollte      | Neue Prop `name` an `QuantityBadge`: „Übersetzungsverhältnis“, „Wirkungsgrad“; im Üben „Windungszahl“ (Angaben `N…` ohne Einheit) und „Scheinleistung“ (VA).                                                                                                                                                                                                                  |
| 3   | sollte      | `speech.ts`: „kleiner als“, „größer als“, „kleiner/größer oder gleich“, „minus“ nur zwischen Leerzeichen. Test ergänzt.                                                                                                                                                                                                                                                       |
| 4   | sollte      | Oszilloskop: `ResizeObserver` und Theme-Abo in einem Effekt nur beim Einhängen, Farben zwischengespeichert (neu gelesen nur beim Themewechsel). Gezählt: 10 Spannungsschritte → 10 Zeichnungen, 5 Lastschritte → 5.                                                                                                                                                           |
| 5   | sollte      | Alle Szenen-Parameter laufen gemeinsam über `useDeferredValue`. Nachmessung „Spulen/Lasten schnell anklicken“: p50 16,7 ms (vorher bis 49,9), p95 50–67 ms (vorher 83–150), keine Long Tasks mehr (vorher 2–4 je Lauf). Der Rest ist Rastern/Style (siehe CPU-Profil), wie in den übrigen Modulen; Spannungsregler unverändert p95 33,3 ms (Sandbox-Wert der anderen Module). |
| 6   | sollte      | `.cardTitle` mit `overflow-wrap: anywhere; hyphens: auto`.                                                                                                                                                                                                                                                                                                                    |
| 7   | kann        | Bei Wechselspannung keine Ansage mehr.                                                                                                                                                                                                                                                                                                                                        |
| 8   | kann        | Name mit „Volt“, „50 Hertz“; bei U₂ = 0 „u 2 ist eine Nulllinie.“; bei deckungsgleichen Kurven „Die Kurven liegen übereinander.“; Strichzeichen der Legende `aria-hidden`.                                                                                                                                                                                                    |
| 9   | kann        | `spokenId`: „RL“ → „R L“, „A1“ → „A 1“; Messgeräte heißen „Amperemeter“/„Voltmeter“; Gruppenname mit „Volt“ und „Ohm“.                                                                                                                                                                                                                                                        |
| 10  | kann        | offen, für eine spätere Runde (Beschriftungsabstände in `SchematicView`, modulübergreifend).                                                                                                                                                                                                                                                                                  |
| 11  | kann        | `forced-colors`-Block in `tokens.css` mit `:root:not([data-theme='light'])` als Selektor (modulübergreifend). Rasterkontrast unverändert (wie Superkondensator, offen).                                                                                                                                                                                                       |
| 12  | kann        | offen, modulübergreifend (`ModuleLayout` bei großer Schrift), spätere Runde.                                                                                                                                                                                                                                                                                                  |
| 13  | kann        | Reflow-Test bei 320 px zusätzlich mit Hochsetzen, Realistisch und Gleichspannung.                                                                                                                                                                                                                                                                                             |
| 14  | kann        | `ariaLabel: 'Wechsel'` für die Option „Wechsel ~“.                                                                                                                                                                                                                                                                                                                            |
