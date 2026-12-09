# Review Phase 6 – Modul „Schwingkreis“: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 9. Dezember 2026, Branch `feat/schwingkreis`, Commits `af02ccf`, `91e2432`, `6902602`, `ad26a43`. Die Laufzeitmessungen liefen am aktuellen `dist/` (gebaut nach `ad26a43`, keine Quelldatei jünger als der Build), ausgeliefert mit `vite preview --port 4174`. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/resonance/ResonanceDiscover.tsx` (+ `.module.css`), `FreeOscillation.tsx`, `ResonanceCurve.tsx`, `EnergyBars.tsx` (+ `.module.css`), `experiment.ts`, `src/circuit-view/resonanceScene.ts`, `src/content/modules/resonance.ts` (Erklären, Forscheraufträge, fünf Üben-Vorlagen), `e2e/resonance.spec.ts`. Mitbetroffen: `src/modules/shared/speech.ts`, `src/charts/Chart.tsx`, `src/ui/components/Slider.tsx`. Route `#/resonance`.

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Tab-Folge mit Rollen, Namen, `aria-valuetext`, Größe und Fokusstil; Pfeiltasten in allen Auswahlen; Fokus nach jedem Umschalten
- MutationObserver auf allen Live-Regionen bei Reglerschritten, Wiedergabe, Anhalten, Umschalten
- ARIA-Snapshots in fünf Zuständen (Laden, Ende der Wiedergabe, Kriechfall, Reihe bei f₀, Parallel bei f₀)
- Kontrast an den gerenderten Farben (Light/Dark), `forced-colors: active` (L und D), `prefers-reduced-motion`
- Reflow 320 px in drei Zuständen, 640 px mit Schrift 1 und 1,5 (≈ 200 % Zoom), Präsentationsmodus bei 1024/1180/1280/1366/1440 px, `--font-scale: 2` bei 1280 px; Breiten der Energiebalken je Zeile
- Formelnamen in Erklären und allen fünf Üben-Vorlagen (Tipps und Lösung aufgeklappt), Lückennamen
- Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}` (zwei Serien), Zeit je Tastenschritt, CPU-Profil

## Ergebnis: **nicht freigegeben – 1 × blocker, 3 × major, 3 × minor, 6 × nit**

Die Grundlage ist gut:

- axe meldet in 13 Scans (Freie Schwingung während der Wiedergabe mit offenen Tabellen, Reihe, Parallel mit offenen Tabellen, je L/D; Erklären; fünf Üben-Vorlagen mit Tipps und Lösung) **keinen Verstoß**. „incomplete“ nur `color-contrast` (SVG, Canvas), von Hand geprüft.
- Alle Bedienelemente sind per Tastatur erreichbar, Fokusring überall 3 px. Reihenfolge: Versuch → Schalter → Abspielen → Zeit → U₀ → R → C → L → Diagramm 1 → Tabelle → Diagramm 2 → Tabelle → 5 × „Was beobachtest du?“ ✔.
- Regler sprechen Einheiten aus: „10 Volt“, „kein Widerstand“, „100 Mikrofarad“, „1 Henry“, „1 Kiloohm“; Zeitregler „22 Millisekunden, u C minus 5,88 Volt, i 80,9 Milliampere“; Frequenzregler „50,3 Hertz, 1,00 mal f 0, I 20 Milliampere“ ✔.
- Live-Regionen sparsam: eine Status-Region mit festen Sätzen; 0 Ansagen bei Regler- und Frequenzschritten ✔. Ansagen nur bei Schalter, Anhalten („Angehalten bei 9,42 Millisekunden.“), Aufbau geändert und am Ende („Nach 4 Perioden: Noch 100 Prozent der Energie sind im Schwingkreis.“) ✔.
- Wiedergabe: Abspielen/Anhalten als Knopf mit Text, Dauer 8 s mit Pause daneben (WCAG 2.2.2) ✔. Bei reduzierter Bewegung startet die Wiedergabe nicht von selbst, die Stromfluss-Ebene wird durch statische Pfeile ersetzt ✔.
- Schaltplan: Gruppenname mit allen Werten und Schalterstellung, Generator „Funktionsgenerator G, 1 Volt, 50,3 Hertz“, `R_V`/`R_p` als „R V“/„R p“ ✔.
- Diagramme: Tabellen-Alternative mit 17 (Zeit) bzw. 29 Zeilen (Frequenz), Raute und Kreuze als Overlay, U_L gestrichelt ✔. Kennwert Güte heißt „Güte Q = 6,32“ (nicht „Zahl“) ✔.
- Reflow 320 px in allen Zuständen 0 px, Erklären und Üben 0 px ✔. Touch-Ziele ✔.
- Frame-Budget: Frequenzregler, Wiedergabe und alle C/L/R-Regler p95 16,7–16,8 ms ✔ (Tabelle unten).

Offen ist ein blockierender Befund: Beim Wechsel zwischen „Freie Schwingung“ und „Resonanz“ geht der Tastaturfokus verloren.

| Prüfung                   | Ergebnis                                                                                                                                                                                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                       | 13 Scans L/D, **0 Verstöße**.                                                                                                                                                                                                                                              |
| Tastatur                  | Alle Elemente erreichbar ✔. **Pfeiltaste/Leertaste in „Versuch wählen“ → Fokus auf `BODY`** → blocker 1. Zeitregler im Zustand „Laden“ `disabled` (übersprungen) ✔.                                                                                                        |
| Namen/Rollen              | Gruppen „Versuch wählen“, „Schalter“, „Schaltung“ ✔; Listen „Kennwerte“, „Werte zum Zeitpunkt t“, „Werte bei der eingestellten Frequenz“, „Energie“ ✔; Badges „Resonanzfrequenz f₀“, „Periodendauer T₀“, „Güte Q“ ✔. Lücke „\hati in Milliampere“ → major 3.               |
| Live-Region               | 1 Status-Region + je Diagramm eine (nur bei Diagramm-Navigation). Regler C/R/L/U₀/f/t: 0 Ansagen ✔. Wiedergabe: Start-, Ende-, Anhalten-Satz ✔. Halt durch Fokus auf dem Zeitregler: still → minor 7.                                                                      |
| Sprechtexte Werte         | Volt, Ampere, Mikrofarad, Henry, Kiloohm, Millisekunden, Hertz ausgeschrieben, „minus“ ✔.                                                                                                                                                                                  |
| Sprechtexte Formeln       | `\hat{i}` → „\hati“ (major 3); „2Wurzel aus …“, „R i plus RWurzel aus L durch C“, Einheiten „1 H“, „10 µF“ in Formeln (minor 5).                                                                                                                                           |
| Kontrast L / D            | Badges f/T/t 4,51 / 4,54, u_C 5,98 / 5,49, i 4,78 / 5,83 ✔; Notizen, Hinweis 6,65 / 7,69 ✔; Legende u_C 7,04 / 6,52, i 5,62 / 6,60 ✔; Marker 21 / 17 ✔; Schaltplan 21 / 17 ✔. Energiebalken gegen Karte: W_C 3,89 / 4,66, W_L 3,12 / 5,46, **W_R 1,51** / 12,05 → minor 6. |
| Info nicht nur über Farbe | Balken mit Name, Wert und Prozent als Text ✔; U_C/U_L durch Strichart ✔; Kreuz/Raute als Form ✔.                                                                                                                                                                           |
| Formelzeichen sichtbar    | „u_C“, „U_C am Kondensator“, „U_L an der Spule“, „U_p am Kreis“ mit Unterstrich in Legende, Achsentitel, Tabellenkopf und Kartentext → major 4.                                                                                                                            |
| `forced-colors: active`   | Schaltplan, Fokus, Regler, Segmente sichtbar ✔; Energiebalken `CanvasText` mit Rahmen, alle drei gleich, durch Text unterschieden ✔.                                                                                                                                       |
| `prefers-reduced-motion`  | Kein Autostart beim Schalter „Schwingen“ ✔, statische Pfeile statt Fluss ✔, `getAnimations()` nur 0,01-ms-`CSSTransition` ✔. Abspielen auf Knopfdruck läuft (vom Nutzer ausgelöst, zulässig). Statustext passt dann nicht → nit 8.                                         |
| Reflow 320 px             | Laden/Schwingen/Kriechfall, Reihe, Parallel: **0 px** ✔; Energiebalken einspaltig (Spur 238 px) ✔; Schaltplan in verschiebbarer Region.                                                                                                                                    |
| Schrift 150 % / 200 %     | 640 px mit Schrift 1 und 1,5: 0 px, nichts abgeschnitten ✔. **Präsentationsmodus 1180/1280 px: Energiebalken 0 px breit, Werte ragen 172/72 px aus der Karte**; `--font-scale: 2` bei 1280 px: 382 px → major 2.                                                           |
| Touch-Ziele               | Regler 310 × 44, Abspielen 144 × 44, Segmente 36 px + `::after` 4 px = 44 ✔, Tabellen-`summary` 108 × 44 ✔, Aufträge 191 × 44 ✔.                                                                                                                                           |
| Frame-Budget              | Frequenzregler Reihe/Parallel p95 16,7–16,8 ms (51–57 Eingaben in 2 s), Wiedergabe 16,7–16,8, C/L/R frei und Resonanz 16,7–16,8 (einzelne Läufe 33,3); Zeitregler p95 16,7–33,4 (4 von 6 Läufen 33,3) → nit 12. Tabelle unten.                                             |

## Blocker

1. **Beim Wechsel des Versuchs geht der Tastaturfokus verloren (WCAG 2.4.3 Fokusreihenfolge, 2.1.1).**
   `src/modules/resonance/ResonanceDiscover.tsx:15–28`.
   Die Auswahl „Versuch wählen“ wird als Element an `FreeOscillation` bzw. `ResonanceCurve` übergeben. Beim Wechsel tauscht React die ganze Komponente aus, die Radio-Knöpfe werden neu eingehängt und der fokussierte Knopf verschwindet aus dem DOM.
   Gemessen: Fokus auf „Freie Schwingung“, Pfeil rechts → „Resonanz“ ist ausgewählt, `document.activeElement` ist **`BODY`**. Pfeil links zurück und Leertaste auf „Resonanz“ verhalten sich genauso. Erst ein weiteres Tab landet (in Chromium) wieder auf „Resonanz“. Screenreader melden in diesem Moment nichts oder springen an den Seitenanfang, VoiceOver auf dem iPad verliert die Stelle. Wer mit Pfeiltasten durch die Gruppe geht, kann nicht zurückwechseln, ohne neu zu suchen. Dazu gehen beim Hin- und Rückweg alle Einstellungen verloren (Parallel, Frequenz, R/C/L zurück auf Start).
   _Vorschlag:_
   - Den Fokus nach dem Wechsel zurücksetzen: in `ResonanceDiscover` eine Ref auf einen Wrapper um die Auswahl (oder `id` auf der Radiogroup) und in einem `useEffect([experiment])` – nur wenn der Fokus vorher in der Gruppe lag – `querySelector('[role=radio][aria-checked=true]')?.focus()`. Oder:
   - Besser: beide Versuche eingehängt lassen und den nicht gewählten mit `hidden` ausblenden (der Zustand bleibt erhalten), dann bleibt auch die Auswahl ein einziges, stabiles Element; dafür das gemeinsame `ModuleLayout` mit dem `selector` in `ResonanceDiscover` rendern und nur Simulation/Diagramme/Regler je Versuch tauschen. Beim Ausblenden die Wiedergabe stoppen.
   - E2E: `radio "Freie Schwingung"` fokussieren, `ArrowRight`, dann `expect(page.getByRole('radio', { name: 'Resonanz' })).toBeFocused()`.

## Major

2. **Energiebalken: Im Präsentationsmodus verschwinden die Balken und die Werte ragen aus der Karte; die Spuren sind je Zeile unterschiedlich lang (WCAG 1.4.4, 1.4.10).**
   `src/modules/resonance/EnergyBars.module.css:13–18` (`grid-template-columns: minmax(calc(150px * var(--font-scale)), max-content) 1fr max-content` je `li`), `:65–74` (`@container (max-width: 420px)`), `ResonanceDiscover.module.css:104` (`.energyCard` ohne `container-type`).
   Die Container-Abfrage misst nicht die Energie-Karte, sondern den nächsten Container `ModuleLayout` (ganze Modulbreite). Sie greift deshalb nur am Telefon, nicht in der schmalen Simulationsspalte.
   Gemessen (Breite der Balkenspur je Zeile, Überstand des Werts über den Innenrand der Karte):

   | Fenster                    | Karte  | Spuren W_C / W_L / W_R | Überstand Wert      |
   | -------------------------- | ------ | ---------------------- | ------------------- |
   | 320 px                     | 288 px | 238 / 238 / 238        | – ✔                 |
   | 1180 px, Schrift 1         | 460 px | 136 / 183 / 150        | –                   |
   | 1440 px, Schrift 1         | 688 px | 364 / 411 / 378        | –                   |
   | 1180 px, Präsentation      | 280 px | **0 / 0 / 0**          | **172 / 101 / 101** |
   | 1280 px, Präsentation      | 380 px | **0 / 0 / 0**          | 72 / 1 / 1          |
   | 1366 px, Präsentation      | 466 px | 13 / 84 / 34           | –                   |
   | 1280 px, `--font-scale: 2` | 200 px | 0 / 0 / 0              | 382 / 286 / 286     |

   Bei 1180 px (iPad quer, Beamer) ist im Präsentationsmodus kein Balken mehr zu sehen, „500 µJ · 100 %“ steht neben der Karte. Auch ohne Präsentationsmodus sind die Spuren ungleich lang (W_R beginnt 33 px weiter rechts, weil „Wärme im Widerstand“ breiter ist): 50 % von W_L ist 92 px lang, 50 % von W_C nur 68 px. Der Vergleich der Energien, um den es im Forscherauftrag 1 geht, wird verzerrt.
   _Vorschlag:_ `.energyCard { container-type: inline-size; }` (oder auf einem Wrapper um `EnergyBars`), die Abfrage in `em` (`@container (max-width: 28em)`), damit sie mit der Schrift mitwächst. Eine gemeinsame Namensspalte für alle Zeilen: feste Breite `inline-size: calc(176px * var(--font-scale))` für `.label` statt `minmax(…, max-content)` (Subgrid gibt es erst ab Chrome 117, nicht im Build-Target). E2E: Präsentationsmodus 1180 × 820, alle `.track` ≥ 80 px, `scrollWidth ≤ clientWidth` der Energie-Karte.

3. **Der Scheitelwert î wird als „\hati“ vorgelesen – auch als Name der Lücke.**
   `src/modules/shared/speech.ts:17–44` (keine Regel für `\hat`), `src/content/modules/resonance.ts:44`, `:312` (`gap('imax', '\\hat{i}', …)`), `:315`, `:319`.
   Gemessen: Erklären „\hati gleich U 0 Wurzel aus C durch L“; Üben `resonance-energie`: Lücke **„\hati in Milliampere“**, Angabe und Lösung „\hati gleich Wurzel aus 2W durch L …“, „hati hoch 2“. Die Sprachausgabe liest „Backslash h a t i“ oder „hati“; das Eingabefeld hat damit keinen verständlichen Namen (WCAG 4.1.2, 1.3.1).
   _Vorschlag:_ In `SYMBOLS` vor den Klammerregeln `[/\\hat\{(\w)\}/g, '$1 Dach']` (gesprochen „i Dach“, wie im Unterricht) bzw. „Scheitelwert $1“. Test in `speech.test.ts`: `texToSpeech('\\hat{i} = U_0 \\sqrt{C/L}')` → „i Dach gleich U 0 Wurzel aus C durch L“.

4. **Formelzeichen mit sichtbarem Unterstrich: „u_C“, „U_C“, „U_L“, „U_p“.**
   `src/modules/resonance/FreeOscillation.tsx:48` (Achse `symbol: 'u_C'`), `:78` (Legende „Kondensatorspannung u_C“), `ResonanceCurve.tsx:87`, `:93`, `:102` („U_C am Kondensator“, „U_L an der Spule“, „U_p am Kreis“), `:206` (Kartentext „Gestrichelt: U_L an der Spule.“).
   Der Chart setzt `label` und `symbol` als reinen Text (Legende, Achsentitel auf dem Canvas, Tabellenkopf „U_p am Kreis: U in mV“, „Kondensatorspannung u_C: u_C in V“), nur der Schaltplan wandelt `_` in einen Index. Sichtbar steht „u_C in V“ an der y-Achse; die Projektregel verlangt echte Indizes. Je nach Satzzeichenstufe liest die Sprachausgabe „u Unterstrich C“.
   _Vorschlag:_ Kurzfristig ohne Index: Achse `symbol: 'u'` (wie im Modul Kondensator), Legenden „Spannung am Kondensator“, „Spannung an der Spule (gestrichelt)“, „Spannung am Kreis“, Kartentext „Gestrichelt: Spannung an der Spule.“. Dauerhaft: `Chart` um eine Index-Darstellung erweitern (Legende/Tabellenkopf `X<sub>Y</sub>` aus `X_Y`, auf dem Canvas Index kleiner und tiefer zeichnen, `spokenLabel` „U C“), dann gilt es für alle Module.

## Minor

5. **Formel-Sprechtexte: zusammengeklebte Wörter, mehrdeutige Brüche, Einheiten als Buchstaben.**
   `src/modules/shared/speech.ts:6–7` (`frac`/`sqrt` ohne führendes Leerzeichen), `src/content/modules/resonance.ts:73`, `:89`, `:120`, `:161`, `:353`.
   Gemessen: „R gleich **2Wurzel** aus L durch C“, „Q gleich 1 durch R i plus **RWurzel** aus L durch C gleich U C durch U“ (gemeint ist 1/(R_i + R) · √(L/C); gehört wird „1 durch R i, plus R mal Wurzel …“), „2 pi f 0 L gleich 1 durch 2 pi f 0 C“, „f 0 gleich 1 durch 2 pi Wurzel aus **1 H** mal **10 µF** ungefähr gleich“.
   _Vorschlag:_ Regeln `'$1 durch $2'` → `' $1 durch $2 '` und `'Wurzel aus $1'` → `' Wurzel aus $1 '`; zusammengesetzte Nenner sprechen als „1 durch Klammer R i plus R Klammer zu“ (Regel: Nenner mit `+`/Leerzeichen → „Klammer … Klammer zu“) oder für Zeile 120 ein eigenes `spoken` („Q gleich Wurzel aus L durch C, geteilt durch R i plus R“). In Formeln `\mathrm{H}` → „Henry“, `\mu\mathrm{F}` → „Mikrofarad“ (eine kleine Einheitentabelle für `\,\mathrm{…}` nach Zahlen).

6. **Der gelbe Balken „Wärme im Widerstand“ ist im hellen Schema kaum sichtbar.**
   `src/modules/resonance/EnergyBars.module.css:55–57` (`--q-power-vivid`).
   Gemessen: Füllung `rgb(255, 204, 0)` gegen Karte **1,51 : 1**, gegen die graue Spur etwa 1,5 : 1 (Dark 12,05 : 1 ✔). W_C 3,89, W_L 3,12 : 1 ✔. Wert und Prozent stehen als Text daneben, daher kein harter Verstoß gegen 1.4.11, aber der Balken ist der Kern des Forscherauftrags 1.
   _Vorschlag:_ Für Flächen auf hellem Grund die Leistungsfarbe mit Kontur zeichnen (`box-shadow: inset 0 0 0 1px var(--q-power)` mit der Textfarbe der Leistung, die ≥ 3 : 1 hat) oder den Balken `--q-power` statt `--q-power-vivid` füllen.

7. **Fokus auf dem Zeitregler hält die Wiedergabe still an; Tab aus „Anhalten“ stoppt sofort.**
   `src/modules/resonance/FreeOscillation.tsx:328` (`onFocusCapture={() => setPlaying(false)}`).
   Gemessen: Enter auf „Abspielen“, dann Tab → Wiedergabe steht, Knopf heißt wieder „Abspielen“, keine Ansage (beim Knopf „Anhalten“ kommt „Angehalten bei …“). Wer per Tastatur zum Diagramm oder zu den Reglern weiter will, kann die laufende Schwingung nicht verfolgen. Dass der Regler beim Fokus nicht 20-mal pro Sekunde seinen Wert ändert, ist richtig.
   _Vorschlag:_ Anhalten erst bei `onKeyDown`/`onPointerDown` auf dem Regler, nicht beim Fokus; den Regler bis dahin mit `aria-valuetext` des Startzeitpunkts einfrieren oder beim Fokus `setPlaying(false)` beibehalten, dann aber denselben Statussatz „Angehalten bei …“ setzen, damit das Anhalten hörbar ist.

## Nit

8. **Statussatz bei reduzierter Bewegung.** `FreeOscillation.tsx:149–160`. Bei `reduced` startet nichts, die Region sagt trotzdem „Der Kondensator entlädt sich über die Spule.“ Vorschlag: „Schalter auf Schwingen. Drück Abspielen, um die Schwingung zu sehen.“

9. **Lücke „T 0 in Millisekunde“.** `src/ui/components/GapInput.tsx:90`, Pluralregel in `src/engine/units/format.ts:33` (nur „Sekunde“). Vorschlag: Plural für alle Zeiteinheiten mit Präfix („Millisekunden“, „Mikrosekunden“) in `displayUnitSpoken` (modulübergreifend).

10. **Sprechtexte kleiner Elemente.** `ResonanceCurve.tsx:260–262`: „…, I 20 Milliampere“ → „Strom 20 Milliampere“ (das einzelne „I“ klingt wie „i“). `FreeOscillation.tsx:229`: „2√(L/C)“ wird je nach Sprachausgabe „2 Quadratwurzel L Schrägstrich C“ gelesen; Vorschlag `aria-label` „2 mal Wurzel aus L durch C“ auf einem `span` um den Ausdruck.

11. **Raute nur auf U_C.** `ResonanceCurve.tsx:115–118`. Im Spannungsdiagramm der Reihe zeigt die Raute nur U_C; U_L steht nur im Badge. Vorschlag: zweiter Marker auf U_L (Raute hohl), oder im Kartentext „Die Raute zeigt U_C“.

12. **Zeitregler: Frame-Budget knapp.** `FreeOscillation.tsx:71–72` (`kk`, `snapshot`). p95 33,3 ms in 4 von 6 Läufen (höchstens 17 % der Frames > 20 ms), weil jeder Schritt Schaltplan mit Beschriftungen, Energiebalken und Badges synchron neu rendert. Vorschlag: `const kd = useDeferredValue(kk)` für `snapshot`, `EnergyBars` und Badges; Marker und Regler bleiben an `kk`.

13. **E2E-Abdeckung.** `e2e/resonance.spec.ts`: Fokus nach Versuchswechsel (Befund 1), Präsentationsmodus 1180 px mit Energiebalken (Befund 2), Lückenname ohne Backslash (Befund 3), Statussatz am Ende der Wiedergabe.

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build nach `ad26a43`)

`requestAnimationFrame`-Abstände über 2 s, je Szenario 3 Durchgänge in getrennten Kontexten; 16,7 ms heißt, der Frame wurde gehalten. Regler: echte Maus-Ziehbewegung über den ganzen Bereich hin und zurück (eine Periode je Sekunde). Zeitregler, Wiedergabe, Frequenzregler und R frei wurden in einer zweiten Serie wiederholt (nach dem Punkt).

| Szenario                                | Frames (je Lauf)          | p50     | p95                                 | max       | > 20 ms | Eingaben | Long Tasks / Lauf |
| --------------------------------------- | ------------------------- | ------- | ----------------------------------- | --------- | ------- | -------- | ----------------- |
| Leerlauf (Freie Schwingung, Laden)      | 119 / 119 / 119           | 16,7 ms | 16,7 / 16,8 / 16,8                  | 16,8      | 0 %     | –        | 0                 |
| Wiedergabe läuft (R = 22 Ω)             | 118/118/116 · 117/114/114 | 16,7 ms | 16,7/16,8/16,8 · 16,8/16,7/16,8     | 16,8–33,4 | 0–4 %   | –        | 0–1 (max 59 ms)   |
| **Zeitregler ziehen** (Schwingen, 22 Ω) | 113/102/112 · 112/118/108 | 16,7 ms | **33,3/33,4/33,3 · 33,3/16,7/33,3** | 33,4–66,7 | 2–17 %  | 44–53    | 0–1 (max 73 ms)   |
| C-Regler ziehen (Freie Schwingung)      | 116 / 115 / 115           | 16,7 ms | 16,8 / 16,8 / 16,8                  | 50,0      | 3–4 %   | 24       | 0–1 (max 62 ms)   |
| R-Regler ziehen (Freie Schwingung)      | 114/119/113 · 120/116/116 | 16,7 ms | 33,2/16,8/33,2 · 16,8/16,8/33,3     | 33,4–50,1 | 2–6 %   | 27–29    | 0–1 (max 55 ms)   |
| L-Regler ziehen (Freie Schwingung)      | 119 / 116 / 116           | 16,7 ms | 16,7 / 16,8 / 16,8                  | 33,3–50,0 | 1–3 %   | 13       | 0                 |
| **Frequenzregler ziehen (Reihe)**       | 120/119/116 · 118/117/117 | 16,7 ms | **16,7/16,8/16,7 · 16,8/16,8/16,8** | 16,8–50,1 | 0–3 %   | 51–57    | 0                 |
| Frequenzregler ziehen (Parallel, 1 kΩ)  | 116 / 121 / 120           | 16,7 ms | 16,8 / 16,7 / 16,8                  | 33,3–50,0 | 1–3 %   | 55–57    | 0                 |
| C-Regler ziehen (Resonanz, Reihe)       | 120 / 121 / 115           | 16,7 ms | 16,7 / 16,7 / 16,8                  | 33,3–33,4 | 1–4 %   | 24       | 0                 |
| R-Regler ziehen (Resonanz, Reihe)       | 111 / 119 / 121           | 16,7 ms | 33,3 / 16,8 / 16,7                  | 33,4–50,1 | 1–10 %  | 28–29    | 0–1 (max 57 ms)   |
| L-Regler ziehen (Resonanz, Reihe)       | 115 / 121 / 117           | 16,7 ms | 16,8 / 16,7 / 16,8                  | 16,8–50,1 | 0–3 %   | 13–14    | 0                 |

Zeit je Tastenschritt bis zum übernächsten Frame (4×, inklusive etwa 30 ms Playwright-Umlauf): Zeit t 48 ms (max 63), Frequenz f 48 ms (max 62), R frei 47 ms (max 83), C in Resonanz 65 ms (max 73; 281 × `solveAC` und zwei Diagramme neu). CPU-Profil 20 Frequenzschritte: „(program)“ (Rastern/Style) 475 ms, React/App 90 ms, `ModuleLayout`-ResizeObserver 30 ms, Chart 10 ms, Modulcode 2 ms.

Bewertung:

- **Frequenzregler: erfüllt.** p95 16,7–16,8 ms in allen sechs Läufen bei 51–57 Eingaben in 2 s, keine Long Tasks. Die Raute als Overlay und `useDeferredValue` für die Kurven wirken.
- **Wiedergabe: erfüllt.** 20 Anzeigeschritte pro Sekunde halten 60 fps.
- **C/L/R-Regler: erfüllt**, einzelne Läufe mit p95 33,3 ms (einmalige Neuberechnung der Kurven, unterbrechbar).
- **Zeitregler: knapp** (nit 12): p95 meist 33,3 ms, im Rahmen der übrigen Module in dieser Sandbox, aber der einfachste Hebel ist `useDeferredValue` für die Momentaufnahme.

Skripte und Ausgaben im Scratchpad unter `rs/`:

- `focus.cjs` (`focus.txt`): Tab-Folgen, Regler-Sprechtexte, Live-Regionen, ARIA-Snapshots, Tabellen, axe in 6 Zuständen
- `kbd.cjs` (`kbd.txt`): Fokus beim Versuchswechsel, Zustand nach Hin- und Rückweg, Formelnamen Erklären
- `prac.cjs` (`prac.txt`): Lückennamen, Angaben und Formelnamen in fünf Üben-Vorlagen, axe
- `visual.cjs` (`visual.txt`, `*.png`): Screenshots L/D/forced-colors, Kontraste, Reflow 320 px, Schriftgrößen, Touch-Ziele, reduzierte Bewegung
- `bars.cjs` (`bars.txt`, `energy-pres-1180.png`): Spurbreiten und Überstand der Energiebalken
- `frames.cjs` (`frames.txt`, `frames2.txt`, `*.json`), `prof.cjs` (`prof.txt`): Frame-Messung, Zeit je Schritt, CPU-Profil

## Was gut gelöst ist

| Thema        | Umsetzung                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Regler       | `aria-valuetext` mit ausgeschriebenen Einheiten; Zeitregler nennt t, u_C und i; Frequenzregler nennt f, Vielfaches von f₀ und I ✔ |
| Wiedergabe   | Knopf mit Text, Pause jederzeit, Ende hörbar mit Restenergie; kein Autostart bei reduzierter Bewegung, statische Strompfeile ✔    |
| Live-Region  | Eine Region, feste Sätze, keine Ansage bei Reglerschritten ✔                                                                      |
| Energie      | Balken nur Bild, Name/Wert/Prozent als Text; im Kontrastmodus `CanvasText` mit Rahmen ✔                                           |
| Diagramme    | Raute und Kreuze als Overlay, U_L gestrichelt, Tabellen in sinnvoller Dichte (Viertelperiode bzw. 0,1 f₀) ✔                       |
| Schaltplan   | Gruppenname mit allen Werten und Schalterstellung; Generator mit Frequenz gesprochen ✔                                            |
| Frame-Budget | Frequenzregler, Wiedergabe und Bauteilregler im Budget ✔                                                                          |
| Reflow       | 320 px in allen Zuständen ohne seitliches Scrollen ✔                                                                              |

## Umsetzung

| Nr. | Schwere | Umsetzung                                                                                                                                                                                                                                                                                                          |
| --- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | blocker | Beide Versuche bleiben eingehängt, der andere ist mit `hidden` ausgeblendet (Einstellungen bleiben erhalten, Wiedergabe hält beim Ausblenden an). Lag der Fokus in der ausgeblendeten Auswahl, wandert er auf die gewählte Option der sichtbaren (`ResonanceDiscover.tsx`). E2E „Versuch wechseln per Tastatur …“. |
| 2   | major   | Energiebalken neu: Name und Wert in einer Zeile, Balken darunter über die volle Breite. Keine Container-Abfrage mehr, alle Spuren gleich lang. E2E bei 1280, 1180 und 390 px (gleich lange Spuren, kein Überlauf).                                                                                                 |
| 3   | major   | `speech.ts`: `\hat{x}` → „x Dach“ (Lücke heißt „i Dach in Milliampere“). Unit-Test und E2E.                                                                                                                                                                                                                        |
| 4   | major   | Keine Unterstriche mehr: Achse `u`, Reihen „Spannung am Kondensator“, „am Kondensator“, „an der Spule (gestrichelt)“, „am Schwingkreis“; Kartentext mit echtem tiefgestellten L.                                                                                                                                   |
| 5   | minor   | Teilweise: „Wurzel aus …“ mit Leerzeichen davor und danach (kein „2Wurzel“ mehr, Test). Mehrdeutige Brüche und Einheiten in Formeln betreffen `texToSpeech` in allen Modulen → offener Punkt in PLAN § 15.                                                                                                         |
| 6   | minor   | Balken W_R mit `--q-power` (dunkles Gelb im hellen Schema) statt `--q-power-vivid`.                                                                                                                                                                                                                                |
| 7   | minor   | Fokus auf den Zeitregler hält die Wiedergabe weiter an (sonst ändert sich der Wert 20-mal pro Sekunde), sagt das jetzt aber an: „Wiedergabe angehalten bei …“.                                                                                                                                                     |
| 8a  | nit     | Bei reduzierter Bewegung: „Schalter auf Schwingen. Starte die Wiedergabe mit Abspielen oder stell die Zeit mit dem Regler ein.“                                                                                                                                                                                    |
| 8b  | nit     | „Millisekunde“ in Lücken betrifft alle Module → offener Punkt.                                                                                                                                                                                                                                                     |
| 8c  | nit     | Frequenzregler sagt „Strom …“ statt „I …“. Text „2√(L/C)“ bleibt (sichtbar wie in der Formel).                                                                                                                                                                                                                     |
| 8d  | nit     | nicht umgesetzt: Die Raute sitzt auf U_C; U_L ist bei der Frequenz in den Badges abzulesen.                                                                                                                                                                                                                        |
| 8e  | nit     | Zeitregler: Schaltplan über `useDeferredValue(k)`, Raute und Werte sofort.                                                                                                                                                                                                                                         |
| 8f  | nit     | E2E zu Befund 1–3 ergänzt.                                                                                                                                                                                                                                                                                         |
