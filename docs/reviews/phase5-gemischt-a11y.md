# Review Phase 5 – Modul „Gemischte Schaltungen“: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 2026-12-08, Branch `feat/gemischt`. Laufzeitmessungen an einem frischen `npm run build` von `bd5a515`, ausgeliefert mit `vite preview --port 4173`. Der Server ist danach beendet. Während des Reviews kam `7b71a2c` (nur `CHANGELOG.md`) hinzu. Alle Befunde und Zeilenangaben gelten auch für diesen Stand. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/mixed/MixedDiscover.tsx` (+ `.module.css`, `.test.tsx`), Route `#/mixed`, Erklären/Üben (`src/content/modules/mixed.ts` über `ExplainView`/`ExerciseView`, alle 5 Vorlagen, Szene `'mixed'` in `ExerciseView.tsx:82`), `mixedScene` (`src/circuit-view/scene.ts:704–812`), `componentAriaLabel` (`src/circuit-view/symbols/ariaLabel.ts:22–26`, R<sub>ges</sub>, R₂₃), Spannungs-Zählpfeile (`SchematicView.tsx:466–520`), `e2e/mixed.spec.ts`.

Werkzeuge: Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa), Tastaturdurchlauf per Skript (Reihenfolge, Fokusstil, Größe, `document.activeElement` nach jedem Knopfdruck mit Tastatur und Maus), MutationObserver auf allen Live-Regionen, Auslesen aller Namen im Schaltplan für alle 3 Grundschaltungen × alle Schritte (10 Zustände), Kontrast an berechneten Farben, `forced-colors: active` + `prefers-reduced-motion` (Light/Dark), Breiten 320 und 1440 px, Überdeckungsprüfung der Overlay-Rahmen mit den Schaltplantexten in allen 10 Zuständen, Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, Long Tasks, Trace und CPU-Profil je Klick.

## Ergebnis: **nicht freigegeben – 2 × „Muss“, 7 × „Sollte“, 8 × „Hinweise“**

Die Grundlage ist gut. axe meldet in 23 Scans **0 Verstöße**. Die Ansagen sind sparsam: genau eine pro Schritt, mit Inhalt („Schritt 1 von 2: R 2 und R 3 parallel zusammengefasst zu R 2 3 gleich 132 Ohm. Der Strom I bleibt 51,7 Milliampere.“). Der Spannungsregler bleibt stumm. Die Ersatzwiderstände heißen im Schaltplan „Ersatzwiderstand R 2 3, 132 Ohm“ bzw. „Ersatzwiderstand R gesamt, 232 Ohm“. Die Overlay-Animation wird bei reduzierter Bewegung durch einen statischen Rahmen ersetzt. Im Kontrastdesign sind beide Rahmen `Highlight`, sie unterscheiden sich durch die Strichelung.

Zwei Muss-Befunde sind offen. Erstens geht der Tastaturfokus verloren, wenn „Zusammenfassen“, „Zurück“ oder „Von vorn“ sich selbst deaktiviert. Danach springt Tab an „Zusammenfassen“ vorbei. Zweitens scrollt die Seite bei 320 px seitlich, weil die Wertetabelle 9–13 px zu breit ist. Der E2E-Test zum Reflow misst, bevor das Modul geladen ist, und bleibt deshalb grün.

| Prüfung                     | Ergebnis                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| axe Entdecken/Erklären/Üben | 23 Scans (L + D: Start, Schritt „Fertig vereinfacht“, (R₁ ∥ R₂) + (R₃ ∥ R₄), Erklären, Üben alle 5 Vorlagen, in Light zusätzlich jeweils mit falscher Antwort): **0 Verstöße**. Bei „incomplete“ meldet axe nur `color-contrast` (SVG/KaTeX). Das habe ich von Hand geprüft.                                                                                                                                                                                 |
| Tastatur                    | Reihenfolge: Einstellungen → Panel → Schaltung (Radiogruppe, Pfeile) → Spannung U → R₁ … R₄ (− / +) → Zusammenfassen → Zurück → Von vorn → Forscheraufträge. Logisch, Fokusring überall 3 px ✔. Deaktivierte Knöpfe sind nicht in der Tab-Folge ✔                                                                                                                                                                                                            |
| Fokus beim Deaktivieren     | **Letztes „Zusammenfassen“ → `body`**, **„Zurück“ auf Schritt 0 → `body`**, **„Von vorn“ → `body`** (Tastatur und Maus gleich). Nach „Zurück“ und „Von vorn“ führt Tab danach zu „Was beobachtest du?“, also an „Zusammenfassen“ vorbei → Muss 1                                                                                                                                                                                                             |
| Namen/Rollen                | Schaltplan `group` „Gemischte Schaltung, Schritt 1 von 2“ ✔. „Ersatzwiderstand R 2 3, 132 Ohm“, „R 1 2“, „R 3 4“, „R gesamt“ ✔. Spannungspfeile „Spannung U 2 3 an R23: 6,83 Volt, Pfeil nach rechts“: Die Größe wird richtig gesprochen, die Bauteilkennung aber nicht („an R23“, „an Rges“) → Sollte 5. Radios beginnen mit dem sichtbaren Text ✔, der gesprochene Teil ist aber mehrdeutig → Sollte 6. Formel im Schritt mit handgeschriebenem Klartext ✔ |
| Live-Region                 | eine `role="status"` je Karte. Zusammenfassen: 1 Ansage je Schritt ✔. Zurück/Von vorn: 1 ✔ (inhaltsarm → Hinweis 10). U-Regler 10 Schritte: **0** ✔. Grundschaltung wechseln: 0 (→ Hinweis 11). Stepper: 1 je Klick über die eigene `output` des Steppers („270 Ω“) → Hinweis 12                                                                                                                                                                             |
| Kontrast Light / Dark       | Gruppenrahmen (Akzent) 4,02 / 4,66 : 1 (Grafik ≥ 3 ✔). Schaltplan: Spannung 7,04 / 6,52, Strom 5,62 / 6,60, Text 21 / 17 : 1 ✔. Sekundärtext (Kartentext, Tabellenkopf, Fußnote) 6,65 / 7,69 ✔. Knöpfe: gefüllt 5,57 / 5,59, getönt 4,83 / 5,14, „Von vorn“ 5,57 / 6,01 ✔. Deaktiviert 45 % Deckkraft (ausgenommen nach 1.4.3)                                                                                                                               |
| Info nicht nur über Farbe   | Gruppe und Ersatzwiderstand: gestrichelt bzw. durchgezogen, dazu der Text „Als Nächstes: R₂ und R₃ sind parallel geschaltet …“ ✔. Badges und Tabelle mit Formelzeichen ✔                                                                                                                                                                                                                                                                                     |
| `forced-colors: active`     | Rahmen `Highlight` (L: dunkelblau, D: cyan), Strichelung bleibt, Schaltplan, Badges, Regler, Segmente, Knöpfe (deaktiviert `GrayText`) und Fokus sichtbar ✔                                                                                                                                                                                                                                                                                                  |
| `prefers-reduced-motion`    | Strompunkte → statische Pfeile ✔. Ersatzrahmen ohne Ein-Animation (`initial={false}`, Deckkraft sofort 1, kein `scale`) ✔. Ohne Einstellung: Einblenden plus Skalierung 1,25 → 1, etwa 0,5 s, einmalig ✔                                                                                                                                                                                                                                                     |
| Reflow 320 px               | **Seite 9 px breiter als das Fenster** (bei (R₁ ∥ R₂) + (R₃ ∥ R₄) Schritt 1–2: 13 px). Ursache ist die Wertetabelle (287 px Tabelle in 240 px Inhaltsbreite) → Muss 2. Schaltplan 269 px in 238 px → Region „… – seitlich verschiebbar“, fokussierbar ✔. Formel 352 px in 238 px, abgeschnitten → Sollte 7                                                                                                                                                   |
| Touch-Ziele (320 px)        | Regler 238 × 44, Stepper ± 44 × 44, Zusammenfassen 181 × 44, Zurück 92 × 44, Von vorn 108 × 44 ✔. SegmentedControl „Schaltung“ (`size="small"`, `wrap`): 228 × 36 + `::after` 4 px oben/unten = 44 ✔, je Option eine Zeile ✔                                                                                                                                                                                                                                 |
| Overlay im Schaltplan       | Rahmen schneiden in 10 von 10 Zuständen Beschriftungen (z. B. „I = 51,7 mA“, „U₁ = 5,17 V“, „R<sub>ges</sub> 232 Ω“). In Schritt 1 verdeckt der Ersatzrahmen die rechte Hälfte der gestrichelten Gruppe → Sollte 3                                                                                                                                                                                                                                           |
| Erklären/Üben               | Formel-Namen aus `texToSpeech`: „(R 1 \parallel R 2)“, „… plus \dots“, „R 23“, „R ges“ → Sollte 4. Üben: Lücken heißen „R 23 in Kiloohm“, „U 12 in Volt“ (gleiche Ursache). Schaltplan zur Aufgabe mit allen Bauteilnamen ✔                                                                                                                                                                                                                                  |

## Muss

1. **Fokus geht verloren, wenn ein Knopf sich selbst deaktiviert (WCAG 2.4.3, 2.1.1).** `src/modules/mixed/MixedDiscover.tsx:311` (`disabled={!next}`), `:314` und `:317` (`disabled={k === 0}`), dazu `go()` `:201–213`.
   Gemessen mit Tastatur (Enter) und Maus, jeweils 150 ms danach:
   - Das letzte „Zusammenfassen“ führt zu `document.activeElement === body`.
   - „Zurück“ von Schritt 1 auf 0 führt zu `body`.
   - „Von vorn“ führt zu `body`.

   Danach springt Tab in zwei der drei Fälle zu „Was beobachtest du?“, also über „Zusammenfassen“ hinweg. Wer mit Tastatur oder Screenreader arbeitet, muss zurücksuchen. VoiceOver und NVDA springen dabei oft an den Seitenanfang. Gerade „Von vorn“ und „Zurück“ sind die Knöpfe, mit denen man den Ablauf erneut durchgeht. Der Komponententest `MixedDiscover.test.tsx:41` prüft sogar `toBeDisabled()`, aber nicht den Fokus.
   _Vorschlag:_ Den Fokus nach dem Schritt gezielt setzen, nicht an `disabled` hängen lassen:
   - Wird „Zusammenfassen“ deaktiviert (`t === steps.length`), den Fokus auf „Zurück“ setzen. Alternativ auf die Überschrift „Fertig vereinfacht“ des Callouts mit `tabIndex={-1}`.
   - Wird „Zurück“ oder „Von vorn“ deaktiviert (`t === 0`), den Fokus auf „Zusammenfassen“ setzen.

   Umsetzung mit `useRef` an den drei Knöpfen und `requestAnimationFrame(() => ref.current?.focus())` in `go()`. Die Ansage in der Status-Region bleibt dabei erhalten. Die andere Möglichkeit ist `aria-disabled="true"` statt `disabled` und `onClick` mit Prüfung. Dann bleibt der Knopf fokussierbar, braucht aber einen eigenen Stil und eine Erklärung („Schon ganz vereinfacht“). Die erste Lösung passt besser zur HIG. Komponententest: Nach dem letzten Klick ist `document.activeElement` „Zurück“, nach „Von vorn“ ist es „Zusammenfassen“. Zusätzlich ein E2E-Test mit `page.keyboard.press('Enter')`.

2. **Seitliches Scrollen bei 320 px: Die Wertetabelle ist zu breit (WCAG 1.4.10). Der E2E-Test erkennt das nicht.** `src/modules/mixed/MixedDiscover.module.css:75–93` (`.table`, Zellen-Padding `var(--space-8)` rechts), `MixedDiscover.tsx:251–281`, `e2e/mixed.spec.ts:46–52`.
   Die Karte hat bei 320 px 240 px Inhaltsbreite. Die Tabelle braucht 287 px: „Widerstand“ 89, „Wert“ 51, „Spannung“ 80, „Strom“ 67 px, jeweils inklusive 8 px Abstand. `scrollWidth − clientWidth` der Seite beträgt in allen 10 Zuständen 9 px, bei (R₁ ∥ R₂) + (R₃ ∥ R₄) in Schritt 1 und 2 sogar 13 px („68,8 Ω“, „45,7 mA“). Der E2E-Test liest den Wert direkt nach `goto` und `fonts.ready`. Zu diesem Zeitpunkt ist das Modul (Lazy-Route) noch nicht gerendert. Gemessen: sofort 0 px und keine Tabelle im DOM, nach 1,5 s 9 px. Der Test ist also immer grün.
   _Vorschlag:_ Die Tabelle schmaler machen, ohne Information zu verlieren:
   - Kopfzeile mit Formelzeichen: „R“, „Wert“, „U“, „I“. Für Screenreader `<abbr title="Spannung">U</abbr>` oder ein versteckter Text.
   - Alternativ bei schmalem Container (`@container (max-width: 300px)`) das rechte Padding auf `var(--space-4)` und die Schrift auf `--text-footnote` setzen.

   Als Rückfallebene einen Wrapper `div` mit `overflow-x: auto`, `tabIndex={0}`, `role="region"` und `aria-labelledby` auf die Caption, wie beim Schaltplan. Den E2E-Test reparieren: vor dem Messen `await expect(page.getByRole('heading', { name: 'Schritt für Schritt' })).toBeVisible()`, dann in jedem Schritt von (R₁ ∥ R₂) + (R₃ ∥ R₄) messen. Dieselbe Lücke haben vermutlich die Reflow-Tests der anderen Module. Bitte dort prüfen.

## Sollte

3. **Overlay-Rahmen schneiden Beschriftungen und verdecken sich gegenseitig.** `MixedDiscover.tsx:145–156` (`box()`: ±(PART_SPAN/2 + 3·GRID) waagrecht, ±6·GRID senkrecht), `:158–178`, `MixedDiscover.module.css:43–56`.
   Die Prüfung der Rahmenkanten gegen alle Textrahmen ergibt in allen 10 Zuständen Treffer (1440 und 320 px). Sichtbar ist das vor allem so:
   - Die linke Kante der gestrichelten Gruppe (Schritt 1) und die des Ersatzrahmens R<sub>ges</sub> laufen durch „mA“ von „I = 51,7 mA“.
   - Die Ersatzrahmen berühren „U₁ = 5,17 V“ bzw. „U₁₂ = 3,14 V“.

   Außerdem liegt in Schritt 1 von R₁ + (R₂ ∥ R₃) die nächste Gruppe (R₁ + R₂₃) zur Hälfte unter dem durchgezogenen Rahmen von R₂₃. Man sieht dann nur noch R₁ gestrichelt umrandet. Das wirkt, als bestünde die Gruppe nur aus R₁. Gleiches gilt bei (R₁ ∥ R₂) + (R₃ ∥ R₄) in Schritt 2 (R₁₂ + R₃₄, Ersatzrahmen R₃₄). Der Text sagt nur „Die Gruppe ist im Schaltplan umrandet“ und nennt nicht, welcher der beiden Rahmen gemeint ist.
   _Vorschlag:_
   - Den Ersatzrahmen nur zeigen, solange er nicht Teil der nächsten Gruppe ist. Oder ihn nach der Animation ausblenden. Oder ihn als Füllung (`fill: var(--color-accent)` mit geringer Deckkraft über einen Token) statt als zweiten Rahmen zeichnen.
   - Die Rahmengrenzen aus den tatsächlichen Textrahmen ableiten (`getBBox()` der Bauteil- und Spannungstexte) oder die Ränder so wählen, dass sie zwischen den Beschriftungen liegen. Der Strom-Zählpfeil I braucht links Abstand.
   - Den Hinweistext ergänzen: „Die Gruppe ist im Schaltplan **gestrichelt** umrandet.“ Nach einem Schritt zusätzlich: „Der neue Ersatzwiderstand ist durchgezogen umrandet.“

   Danach die Überdeckungsprüfung (Skript `measure.cjs`) wiederholen.

4. **Sprachausgabe der Formeln in Erklären und Üben: rohes TeX und uneinheitliche Indizes.** `src/modules/shared/speech.ts:3–26` (`RULES`/`SYMBOLS`), Inhalte `src/content/modules/mixed.ts:59` (`\dots`), `:99`, `:108`, `:113` (`\parallel`), `:54`, `:64`, `:84`, `:183–192`, `:244–282` (`R_{23}`, `R_\text{ges}`).
   Gemessene Namen (`role="img"`):
   - „(R 1 \parallel R 2)“, „(R 1 plus R 2) \parallel R 3“: Der Backslash wird je nach Sprachausgabe vorgelesen.
   - „1 durch R … plus \dots“.
   - Indizes: „R 23“, „U 23“, „R 12“ werden als „dreiundzwanzig“ bzw. „zwölf“ gelesen.
   - „R ges“: In Entdecken und im Schaltplan heißt es dagegen „R 2 3“ und „R gesamt“.

   Die Lücken im Üben heißen ebenfalls „R 23 in Kiloohm“ und „R ges in Kiloohm“. Für Lernende mit Screenreader ist „R dreiundzwanzig“ ein anderer Widerstand als „R 2 3“.
   _Vorschlag:_ In `speech.ts` ergänzen:
   - `[/\\parallel/g, ' parallel zu ']`
   - `[/\\(?:l|c)?dots/g, ' und so weiter']`
   - Mehrstellige Ziffernindizes ziffernweise sprechen: `[/_\{(\d{2,})\}/g, (_, d) => ' ' + d.split('').join(' ')]` vor der allgemeinen Index-Regel.
   - `\text{ges}` als „gesamt“ sprechen (`[/_\\text\{ges\}/g, ' gesamt']`).

   Das wirkt auch im Modul Messtechnik (`meter.ts:293–298`, `R_{2\parallel}`). Unit-Tests in `speech.test.ts` für alle vier Fälle.

5. **Spannungspfeile nennen die Ersatzwiderstände mit roher Kennung: „an R23“, „an Rges“.** `src/circuit-view/SchematicView.tsx:505` (`` `… an ${c.id}: …` ``).
   Die Größe wird richtig gesprochen („Spannung U 2 3“). Das Bauteil heißt aber „R23“ (wird als „R dreiundzwanzig“ gelesen) bzw. „Rges“ (als Silbe). Am selben Bauteil sagt der Name „Ersatzwiderstand R 2 3“. Bei R<sub>ges</sub> heißt der Pfeil „Spannung U an Rges: 12 Volt“.
   _Vorschlag:_ Die gesprochene Kennung aus `componentAriaLabel` wiederverwenden. Dafür eine kleine Funktion `spokenId(c)` in `ariaLabel.ts` anlegen (R23 → „R 2 3“, Rges → „R gesamt“, RE → „R E“, sonst `c.id`) und in `SchematicView.tsx:505` statt `c.id` einsetzen. Den Komponententest `MixedDiscover.test.tsx:37` anpassen: `/^Spannung U 2 3 an R 2 3: 6,83 Volt/`.

6. **Gesprochene Namen der Grundschaltungen sind mehrdeutig.** `MixedDiscover.tsx:47`, `:52`, `:57`.
   „R 1 in Reihe mit R 2 parallel R 3“ lässt sich auch als (R₁ + R₂) ∥ R₃ verstehen, also wie die zweite Option. Die Klammern des sichtbaren Teils („R₁ + (R₂ ∥ R₃)“) liest kaum eine Sprachausgabe sinnvoll vor, „∥“ oft gar nicht.
   _Vorschlag:_ Den Wortlaut aus den Aufgaben übernehmen (`mixed.ts:183`):
   - „R₁ + (R₂ ∥ R₃): R 1 in Reihe mit der Parallelschaltung aus R 2 und R 3“
   - „(R₁ + R₂) ∥ R₃: Reihenschaltung aus R 1 und R 2, parallel zu R 3“
   - „(R₁ ∥ R₂) + (R₃ ∥ R₄): Parallelschaltung aus R 1 und R 2 in Reihe mit der Parallelschaltung aus R 3 und R 4“

   Der Name beginnt weiter mit der sichtbaren Beschriftung (2.5.3) ✔.

7. **Schrittformel bei 320 px abgeschnitten und nicht überall per Tastatur scrollbar.** `MixedDiscover.tsx:305–309`, `MixedDiscover.module.css:100–102`, `src/ui/components/Formula.module.css:10–15`.
   Die Formel „R₂₃ = R₂·R₃ / (R₂ + R₃) = 220 Ω · 330 Ω / (220 Ω + 330 Ω) = 132 Ω“ ist 352 px breit, sichtbar sind 238 px. Der Container scrollt (`overflow-x: auto`), ist aber nicht fokussierbar (`tabIndex -1`, `role="img"`). Chrome ab 130 macht solche Container selbst fokussierbar, Safari (iPad mit Tastatur) nicht. Der Screenreader erhält über das `aria-label` die ganze Formel ✔. Sehende Tastaturnutzer sehen das Ergebnis „= 132 Ω“ aber nicht. Gerade das Ergebnis ist die wichtigste Information.
   _Vorschlag:_ Die Formel in zwei Zeilen setzen (`\begin{aligned} R_{23} &= \frac{R_2 R_3}{R_2+R_3} \\ &= \frac{…}{…} = 132\,\Omega \end{aligned}`). Das geht immer oder nur bei schmalem Container (`useContainerWidth` bzw. eine zweite TeX-Variante). Alternativ den Wrapper `.formula` als `role="region"` mit `tabIndex={0}` und Namen „Formel – seitlich verschiebbar“ auszeichnen, analog zum Schaltplan.

8. **Frame-Budget: Jeder Schritt kostet bei 4× Drosselung einen Long Task von 50–100 ms. Der U-Regler baut die ganze Szene neu.** `MixedDiscover.tsx:140` (`mixedScene({ U: source, network })`), `:141–142`, `:180–192`, `:195–199`.
   Messwerte stehen unten. „Zusammenfassen/Von vorn“: p95 50–67 ms, max 100–150 ms, je Klick ein Long Task von 51–102 ms. Laut CPU-Profil sind es etwa 25 ms Modulcode (Szene, Layout, `solveDC`), etwa 25 ms React-Render und 15 ms im Schaltplan/KaTeX-Chunk je Klick, dazu etwa 18 ms Layout. Bei reduzierter Bewegung ist das Bild gleich, die Overlay-Animation ist also nicht die Ursache. Der U-Regler (p95 33,4 ms, 10–27 % Frames > 20 ms) liegt im selben Lauf auf dem Niveau der Reihenschaltung (p95 33,4–50 ms, 30–61 %). Er baut aber bei jedem Schritt das Layout `mixedScene` neu, obwohl sich nur der Wert der Quelle ändert.
   _Vorschlag:_
   - Das Layout nur von `network` abhängig machen (`useMemo(() => mixedScene({ U: 1, network }), [network])`) und für die Lösung nur die Quelle austauschen. Alternativ die Lösung linear skalieren: Alle Größen sind proportional zu U, also `solveDC` einmal bei 1 V rechnen.
   - Die Schrittformel ist schon zurückgestellt ✔. Beim Klick zusätzlich den Schaltplan per `useDeferredValue(network)` nachziehen, damit die Ansage und die Knöpfe sofort reagieren.
   - Einen Performance-Trace eines Klicks (DevTools, 4×) aufschlüsseln, um den React-Anteil (Neuaufbau aller Bauteilgruppen, `key`s) zu sehen.

   Ziel: Ein Klick bleibt unter 50 ms, der Regler auf dem Niveau der anderen Module.

9. **Test-Lücken.** `MixedDiscover.test.tsx`, `e2e/mixed.spec.ts`.
   Es fehlen:
   - Fokus nach dem Deaktivieren (Muss 1).
   - Ein Reflow-Test, der nach dem Laden misst, in allen Schritten (Muss 2).
   - axe im Zustand „Fertig vereinfacht“ und bei (R₁ ∥ R₂) + (R₃ ∥ R₄) in E2E. Ich habe beides geprüft, beides ist ohne Verstoß.
   - Kein Rahmen-Scale bei `prefers-reduced-motion`.
   - Ansage nur bei Schritten, nicht beim Regler (0 Ansagen bei 10 Reglerschritten).
   - `texToSpeech` für `\parallel`, `\dots` und mehrstellige Indizes (Sollte 4).
   - Name der Spannungspfeile an Ersatzwiderständen (Sollte 5).

## Hinweise

10. **Ansage bei „Zurück“ ist inhaltsarm.** `MixedDiscover.tsx:211`: „Schritt 1 von 2. “ (mit Leerzeichen am Ende). Besser ist, wie beim Zusammenfassen, zu sagen, was jetzt zu sehen ist: „Schritt 1 von 2: R 2 3 wieder aufgeteilt in R 2 und R 3.“ Bei Schritt 0 bleibt „Ausgangsschaltung.“

11. **Grundschaltung wechseln setzt den Schritt still auf 0.** `MixedDiscover.tsx:339–342`. Die Radiogruppe meldet die neue Auswahl, aber nicht, dass der Fortschritt verloren ist und die Schaltung jetzt n Schritte hat. Vorschlag: nur wenn vorher `k > 0` war, einmal ansagen: „Neue Schaltung: Schritt 0 von 3.“ Bei Pfeiltasten in der Radiogruppe passiert das bei jedem Wechsel, deshalb kurz halten.

12. **Stepper sagt den Wert mit Symbol an („270 Ω“).** `src/ui/components/Stepper.tsx:64` (`<output aria-live="polite">{format(value)}</output>`, kein `formatSpoken`). Manche Sprachausgaben lesen „Ω“ als „Omega“. Das betrifft alle Module mit Stepper (Reihe, Parallel). Vorschlag: eine Prop `formatSpoken` wie beim `Slider`, Ausgabe dann „270 Ohm“. Gleiches gilt für `texToSpeech` (`speech.ts:19`, `\Omega` → „Ω“).

13. **Gestrichelte Gruppe schließt bei Parallelgruppen die Knotenpunkte nicht ein.** `MixedDiscover.tsx:145–156`. Der Rahmen um R₁ ∥ R₂ endet zwischen Schiene und Widerstand, die Knotenpunkte liegen außerhalb bzw. auf der Kante. Fachlich gehört die Parallelschaltung von Knoten zu Knoten. Vorschlag: Die Rahmenbreite aus der Ausdehnung des Teilnetzes nehmen (`mixedExtent`, liegt in `scene.ts:662`), nicht aus den Bauteilmitten. Dann kann die Szene die Rahmen gleich mitliefern (`scene.groups`). Das hilft auch Sollte 3.

14. **Ersatzwiderstand nennt nicht, was er ersetzt.** `ariaLabel.ts:23–26`. „Ersatzwiderstand R 2 3, 132 Ohm“ ✔. Hilfreich wäre „…, ersetzt R 2 parallel R 3“. Die Zusammensetzung kennt nur das Modul. Deshalb über eine optionale Beschreibung in der Bauteil-Platzierung lösen (wie bei Sollte 6 der Spule vorgeschlagen, `spokenName`).

15. **framer-motion nur für einen Rahmen: Das Modul-Chunk wächst auf 147 kB.** `MixedDiscover.tsx:1`, `:165–174`. `mixed-*.js` ist 146 814 B groß, die anderen Modul-Chunks 7–19 kB. Die Gemischte Schaltung ist das einzige Modul, das `motion` direkt importiert. Für ein einmaliges Einblenden mit Skalierung reicht eine CSS-Animation (`@keyframes` mit `opacity`/`transform`) in `@media (prefers-reduced-motion: no-preference)`. Alternativ `LazyMotion` + `m` mit `domAnimation`. Für die Barrierefreiheit ist das unkritisch (Reduced Motion wirkt ✔). Es betrifft die Ladezeit offline auf dem Chromebook.

16. **Schaltplantexte bei 320 px etwa 9 px groß** (Skalierung 0,6, `MIN_SCALE`, `SchematicView.tsx:83`). Bekannt aus LED, Kondensator und Spule, modulübergreifend. Der Schaltplan ist als verschiebbare Region erreichbar ✔.

17. **Deaktivierte Knöpfe nur über Deckkraft (0,45).** `Button.module.css:29–32`. Das ist zulässig (1.4.3 nimmt deaktivierte Elemente aus), und im Kontrastdesign `GrayText` ✔. Hinweis nur für Muss 1: Wer `aria-disabled` statt `disabled` wählt, braucht denselben Stil für `[aria-disabled='true']`.

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build `bd5a515`)

`requestAnimationFrame`-Abstände, je Szenario 3 Durchgänge in getrennten Kontexten. 16,7 ms bedeutet, der Frame wurde gehalten. Regler: echte Maus-Ziehbewegung über CDP `Input.dispatchMouseEvent` (5–95 % des Wegs, hin und zurück, 2 s) bzw. Tastatur (`ArrowRight`/`ArrowLeft` so schnell wie möglich). Klicks: Playwright-Klick bzw. Enter auf „Zusammenfassen“, am Ende „Von vorn“, im Wechsel 2 s lang. Zusätzlich gab es einen Lauf mit 10 Klicks im Abstand von 200 ms aus der Seite heraus, ohne den Overhead der Automatisierung. Die Werte schwanken in dieser Sandbox stark. Maßgeblich ist der Vergleich im selben Lauf (Reihenschaltung als Referenz).

| Szenario                                       | Frames (3 Läufe) | p50          | p95                    | max                  | > 20 ms            | Eingaben     | Long Tasks / Lauf   |
| ---------------------------------------------- | ---------------- | ------------ | ---------------------- | -------------------- | ------------------ | ------------ | ------------------- |
| Leerlauf (Strompunkte laufen)                  | 126 / 126 / 126  | 16,7 ms      | 16,7–16,8 ms           | 16,8 ms              | 0 %                | –            | 0                   |
| Spannung U, Maus ziehen                        | 98 / 112 / 111   | 16,7 ms      | 50,0 / 33,4 / 33,4     | 50,0 / 50,0 / 66,6   | 27 % / 17 % / 21 % | 88–102       | 1–2                 |
| Spannung U, Tastatur                           | 121 / 111 / 120  | 16,7 ms      | 33,3 ms                | 33,4 / 66,7 / 33,4   | 7 % / 13 % / 7 %   | 76–96        | 0–1                 |
| Spannung U, Maus, reduzierte Bewegung          | 120 / 113 / 109  | 16,7 ms      | 33,4 ms                | 33,4 / 50,0 / 50,1   | 12 % / 16 % / 21 % | 99–109       | 1                   |
| Spannung U, Maus, (R₁∥R₂)+(R₃∥R₄), Schritt 1   | 94 / 94 / 105    | 16,7 ms      | 33,4 / 49,9 / 33,4     | 50 ms                | 37 % / 35 % / 22 % | 82–96        | 0–2                 |
| **Zusammenfassen/Von vorn schnell (Klick)**    | 89 / 86 / 91     | 16,7 ms      | **66,7 / 50,0 / 50,1** | **100 / 83,3 / 100** | 29 % / 33 % / 24 % | 10–11 Klicks | 4–6                 |
| **dto., (R₁∥R₂)+(R₃∥R₄)**                      | 90 / 85 / 87     | 16,7 ms      | **66,7 ms**            | 83,3 / 149,9 / 83,3  | 26 % / 29 % / 32 % | 10–12 Klicks | 5–6                 |
| U ziehen + Zusammenfassen im Wechsel           | 118 / 117 / 123  | 16,7 ms      | 50 / 50 / 33,4         | 83,3 / 100 / 116,7   | 26 % / 32 % / 24 % | 63–73        | 2–4                 |
| 10 Klicks im 200-ms-Takt (aus der Seite)       | 109 / 103 / 113  | 16,7 ms      | 50,0 ms                | 133,3 / 100,1 / 66,7 | 18 % / 18 % / 16 % | 10           | 102 · 82+51 · 64 ms |
| dto., reduzierte Bewegung                      | 109 / 104 / 117  | 16,7 ms      | 50,0 / 50,0 / 33,4     | 83,4 / 116,7 / 66,7  | 17 % / 23 % / 15 % | 10           | 58+52 · 74+54 · –   |
| Referenz Reihenschaltung, U Maus (selber Lauf) | 98 / 90 / 72     | 16,7–33,3 ms | 50,0 / 33,4 / 50,1     | 66,7 / 50,1 / 100,1  | 30 % / 37 % / 61 % | –            | –                   |
| Referenz Gemischt, U Maus (selber Lauf)        | 81 / 116 / 110   | 16,7–33,3 ms | 33,4 / 33,3 / 33,4     | 50,0 / 33,4 / 33,4   | 59 % / 10 % / 15 % | –            | –                   |

Bewertung:

- **Das Ziel p95 ≤ 16,7 ms wird in keinem Interaktions-Szenario erreicht**, nur im Leerlauf. Das entspricht dem Stand der Spule und des Kondensators in dieser Umgebung.
- **Spannungsregler:** p95 33,4 ms (einzelne Läufe 50 ms), gleiches oder etwas besseres Niveau als die Reihenschaltung im selben Lauf. Keine Ansage, kein KaTeX-Neusatz (die Formel hängt nicht an U) ✔. Das Layout wird trotzdem bei jedem Schritt neu gebaut → Sollte 8.
- **Zusammenfassen/Von vorn:** Jeder Klick erzeugt einen Long Task von 51–102 ms, das sind 2–5 verlorene Frames. Im Trace (6 Klicks): JS 32–68 ms je Klick, Layout etwa 18 ms. Das Overlay ist nicht die Ursache: Mit reduzierter Bewegung sieht es gleich aus. Für eine einzelne Klickreaktion (INP < 200 ms) ist das noch akzeptabel. Das Frame-Budget aus ADR 0006 wird aber deutlich verfehlt → Sollte 8.

Skripte im Scratchpad unter `gemischt/`:

- `audit.cjs`: axe, Fokus, Live-Regionen, Tab-Folge, Schaltplan-Namen, Farben
- `focus.cjs`: Fokus nach Deaktivieren, Tastatur und Maus
- `measure.cjs`: Overlay-Überdeckung, Reflow, Griffziele, forced-colors, reduzierte Bewegung
- `shots.cjs`, `reflow.cjs`: Schaltplan-Screenshots aller Schritte, Ursache des Überlaufs
- `explain.cjs`: Erklären/Üben mit axe und Namen
- `contrast.cjs`, `colors2.cjs`
- `frames.cjs`, `frames2.cjs`, `frames3.cjs`: Frame-Messung
- `prof.cjs`, `jsprof.cjs`: Trace und CPU-Profil je Klick

Der Preview-Server ist danach beendet.

## Was gut gelöst ist

| Thema                        | Umsetzung                                                                                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live-Region sparsam          | Ansage nur bei Schritten, mit Inhalt und dem Hinweis „Der Strom I bleibt …“. Regler stumm. `useAnnounce` sorgt dafür, dass derselbe Text erneut angesagt wird ✔ |
| Ersatzwiderstände benannt    | `ariaLabel.ts:22–26`: „Ersatzwiderstand R 2 3“, „R gesamt“ statt „Widerstand R23“ ✔ (Lehre aus Spule Sollte 6)                                                  |
| Spannungspfeile mit Richtung | „…, Pfeil nach rechts“ (Lösung aus dem Spulen-Review wirkt hier mit) ✔                                                                                          |
| Schrittformel                | KaTeX per `useDeferredValue`, Klartext-Label von Hand (`stepFormula`), z. B. „R 2 3 gleich R 2 mal R 3 durch R 2 plus R 3 gleich 132 Ohm“ ✔                     |
| Info nicht nur über Farbe    | gestrichelt / durchgezogen und Text „Als Nächstes: …“ ✔                                                                                                         |
| Reduced Motion / Kontrast    | Rahmen statisch, Strompunkte als Pfeile. `forced-colors` mit `Highlight` ✔                                                                                      |
| Tabelle                      | echte `<table>` mit `caption` „Werte im Schritt k von n“, `th scope="col"/"row"`, Beträge mit Einheit ✔ (nur zu breit → Muss 2)                                 |
| SegmentedControl „Schaltung“ | Radiogruppe mit Roving-Tabindex, Name „Schaltung“ deckt sich mit der sichtbaren Beschriftung, Optionen untereinander, Trefferfläche 44 px ✔                     |

## Umsetzung

| Nr. | Befund                                          | Umsetzung                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Fokus geht verloren                             | `Button` reicht `ref` durch. `go()` merkt sich das Ziel, ein Effekt setzt nach dem Schritt den Fokus: letzter Schritt → „Zurück“, Schritt 0 → „Zusammenfassen“. Komponententest und E2E-Test mit Enter/Tab.                                                                                                                                                                                                    |
| 2   | 320 px: Tabelle zu breit, Test immer grün       | Spaltenköpfe „U“ und „I“ (sichtbar), für Screenreader „Spannung“/„Strom“. Der Reflow-Test wartet auf das Modul und misst in allen vier Schritten von (R₁ ∥ R₂) + (R₃ ∥ R₄) – grün.                                                                                                                                                                                                                             |
| 3   | Rahmen schneiden Beschriftungen, verdecken sich | Je Widerstand ein eigener, enger Rahmen (zwischen Körper und Beschriftung). Der Ersatzrahmen erscheint nur, wenn er nicht Teil der nächsten Gruppe ist. Text: „gestrichelt umrandet“ / „Der neue Ersatzwiderstand ist durchgezogen umrandet.“ Überdeckungsprüfung (Skript wie `measure.cjs`) bei 1440 und 320 px in allen 10 Zuständen: 0 Treffer.                                                             |
| 4   | `texToSpeech`: `\parallel`, `\dots`, Indizes    | Regeln für „parallel zu“, „und so weiter“, `_\text{ges}` → „gesamt“ und ziffernweise Indizes (R_{23} → „R 2 3“). Unit-Tests in `speech.test.ts`.                                                                                                                                                                                                                                                               |
| 5   | Pfeile „an R23“/„an Rges“                       | `spokenId()` in `ariaLabel.ts` (RE, R23, Rges), genutzt in `componentAriaLabel` und `SchematicView`. Test: „Spannung U 2 3 an R 2 3: 6,83 Volt“.                                                                                                                                                                                                                                                               |
| 6   | Gesprochene Namen mehrdeutig                    | Wortlaut wie vorgeschlagen („R 1 in Reihe mit der Parallelschaltung aus R 2 und R 3“ …).                                                                                                                                                                                                                                                                                                                       |
| 7   | Schrittformel bei 320 px abgeschnitten          | Formel zweizeilig (`aligned`): Formelzeichen oben, Zahlen und Ergebnis darunter.                                                                                                                                                                                                                                                                                                                               |
| 8   | Frame-Budget                                    | Layout hängt nur noch vom Netz ab (`mixedScene` mit U = 1, beim Regler wird nur die Quelle getauscht). framer-motion entfernt (siehe 15). Nachmessung (4×, je 3 Läufe): Klicks p95 33–50 ms, 17–22 % Frames > 20 ms (vorher 50–67 ms, 24–33 %); Regler U p95 33–50 ms wie vorher und wie die Reihenschaltung. Der Rest ist React-Rendering des Schaltplans; bleibt als offener Punkt modulübergreifend (§ 15). |
| 9   | Test-Lücken                                     | Ergänzt: Fokus (Unit + E2E), Reflow nach dem Laden in allen Schritten, axe „Fertig vereinfacht“ bei (R₁ ∥ R₂) + (R₃ ∥ R₄), keine Animation bei reduzierter Bewegung, keine Ansage beim Regler, Ansage beim Wechsel der Grundschaltung, `texToSpeech`, Pfeilnamen.                                                                                                                                              |
| 10  | Ansage bei „Zurück“ inhaltsarm                  | „Schritt 1 von 2: R gesamt wieder aufgeteilt in R 1 und R 2 3.“                                                                                                                                                                                                                                                                                                                                                |
| 11  | Wechsel setzt still auf 0                       | Nach einem Schritt: „Neue Schaltung: Schritt 0 von n.“                                                                                                                                                                                                                                                                                                                                                         |
| 12  | Stepper sagt „Ω“                                | Nicht umgesetzt – betrifft alle Module, offen in § 15 (`formatSpoken` für `Stepper`).                                                                                                                                                                                                                                                                                                                          |
| 13  | Knotenpunkte außerhalb der Gruppe               | Mit 3 entfallen (Rahmen je Widerstand).                                                                                                                                                                                                                                                                                                                                                                        |
| 14  | Ersatzwiderstand nennt Zusammensetzung nicht    | Nicht umgesetzt; die Ansage beim Zusammenfassen nennt sie. Offen mit `spokenName` (Spule, Sollte 6).                                                                                                                                                                                                                                                                                                           |
| 15  | framer-motion nur für einen Rahmen              | CSS-Animation `merged-in` in `@media (prefers-reduced-motion: no-preference)`. Modul-Chunk 9,7 kB statt 147 kB.                                                                                                                                                                                                                                                                                                |
| 16  | Schaltplantext bei 320 px                       | Bekannt, modulübergreifend.                                                                                                                                                                                                                                                                                                                                                                                    |
| 17  | Deaktivierte Knöpfe nur über Deckkraft          | Keine Änderung nötig (Lösung 1 mit `disabled` und Fokus-Umsetzung).                                                                                                                                                                                                                                                                                                                                            |
