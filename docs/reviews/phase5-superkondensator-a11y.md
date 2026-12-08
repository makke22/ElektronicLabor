# Review Phase 5 – Modul „Superkondensator“: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 2026-12-08, Branch `feat/superkondensator`, Commit `387dae8`. Die Laufzeitmessungen liefen an einem frischen `npm run build`, ausgeliefert mit `vite preview --port 4173`. Der Server ist danach beendet. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/supercap/SupercapDiscover.tsx` (+ `.module.css`), `index.tsx`, Route `#/supercap` mit allen 5 Aufbauten (Abb. 1, 2, 3, 6, 7), Erklären/Üben (`src/content/modules/supercap.ts` über `ExplainView`/`ExerciseView`, alle 5 Vorlagen), `e2e/supercap.spec.ts`. Fachlicher Hintergrund: `docs/aufgaben/superkondensator-anweisung.md` (Gleichstrom-Teil).

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Reihenfolge, Größe, `document.activeElement` nach Fehlern, nach der Entladestation und nach dem Aufbauwechsel
- MutationObserver auf allen Live-Regionen während der Wiedergabe
- ARIA-Snapshot aller Namen, Kontrast an berechneten Farben (Light/Dark)
- `forced-colors: active` und `prefers-reduced-motion`
- Reflow bei 320 px in allen 5 Aufbauten, mit gefüllter Tabelle und offenen Diagrammtabellen
- Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, CPU-Profil je Reglerschritt, Heap-Messung

E2E `e2e/supercap.spec.ts` (chromium-desktop): 10/10 grün. `test-results/` ist danach gelöscht.

## Ergebnis: **nicht freigegeben – 4 × „Muss“, 6 × „Sollte“, 8 × „Hinweise“**

Die Grundlage ist gut:

- axe meldet in 22 Scans nur einen Verstoß. Er betrifft den Zustand „beschädigt“, siehe Sollte 8.
- Die Stoppuhr tickt alle 100 ms, wird aber **nicht** angesagt: Badge und große Uhr liegen außerhalb jeder Live-Region, die große Uhr ist `aria-hidden` ✔.
- Fehler erscheinen als `role="alert"` mit Ursache und Abhilfe ✔.
- Die LED-Lampe ist `aria-hidden`, der Zustand steht als Text daneben („LED leuchtet schwach“) ✔.
- Bei 320 px scrollt die Seite in keinem Aufbau seitlich ✔.
- Alle Touch-Ziele sind ≥ 44 px ✔.

Offen sind vier Muss-Befunde:

1. Der Fokus geht an drei Stellen verloren: wenn der Supercap während der Wiedergabe beschädigt wird, bei „10 min überspringen“ und bei der Entladestation.
2. Die Warnung „Nennspannung überschritten“ steht in einer Live-Region, deren Text sich alle 100 ms ändert.
3. Nach einem Fehler beim Einschalten sagt die Status-Region „Netzgerät eingeschaltet.“ an, obwohl der Schalter aus ist, und die Stoppuhr läuft weiter.
4. Jeder Reglerschritt rechnet die ganze 4-h-Simulation neu. Das kostet 150–300 ms je Schritt bei 4× Drosselung, und der Speicher wächst mit jedem Schritt.

| Prüfung                   | Ergebnis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                       | 22 Scans in L und D: Start, Lauf bis zur Beschädigung, Strombegrenzung, „Geladen“ mit Entladestation, realistisch, Kurzschluss, LED läuft, LED durchgebrannt, Abb. 7 falsch herum, Erklären, Üben. Diagrammtabellen dabei offen. **1 Verstoß**, und zwar in beiden Schemata: `color-contrast` an der Beschreibung des deaktivierten Toggles („Minus am Pluspol …“) im Zustand „beschädigt“, 2,02 : 1 (L) bzw. 2,63 : 1 (D) → Sollte 8. Bei „incomplete“ meldet axe nur `color-contrast` (SVG). Das habe ich von Hand geprüft.            |
| Tastatur                  | Reihenfolge (Abb. 7): Aufbau (Radiogruppe, Pfeile) → Rechenmodell → Netzgerät U → R<sub>V</sub> → Startzustand → C₁ falsch herum → Netzgerät ein → Zeitraffer → Start → 10 min überspringen → Zurücksetzen → Tabelle kopieren → Diagramm U (Pfeiltasten) → „Werte als Tabelle“ → Diagramm I → „Werte als Tabelle“ → PNG U → PNG I → Forscheraufträge. Logisch, Fokusring sichtbar ✔. Regler U: Pfeil 0,01 V, Bild ↑/↓ und Umschalt+Pfeil 0,5 V, Pos1/Ende ✔. Widerstand: Index-Regler, `aria-valuetext` „ohne (Drahtbrücke)“ / „22 Ω“ ✔. |
| Fokus                     | Beschädigung während der Wiedergabe: Fokus auf „Netzgerät ein“, „Pause“ oder Regler U → **`body`**. „10 min überspringen“ führt zur Beschädigung → **`body`**. „Entladestation“ → **`body`**, der Knopf verschwindet mitsamt Callout → Muss 1. Ein Diagramm oder seine Tabelle ist fokussiert und das Zeitfenster wächst → **`body`**, die Tabelle klappt zu → Sollte 7. Aufbauwechsel per Pfeil, Rechenmodell und Kurzschluss: Fokus bleibt ✔.                                                                                          |
| Namen/Rollen              | Aufbau-Radios „Abb. 1: Stufe 1, Laden über Vorwiderstand“: Der Name beginnt mit der sichtbaren Beschriftung ✔ (2.5.3). Zeitraffer „×600: 600-fach“ ✔. „Geladen 2,5 V: vorgeladen auf 2,5 Volt“ ✔. Schaltplan-`group` mit Messpunkten 1–3 im Namen ✔, Bauteile „Superkondensator C1, 100 Farad, gepolt“ ✔. Rohe Unterstriche in Reglernamen, Tabellenköpfen und Legende („Vorwiderstand R_V“, „U_C in V“, „U_C2 (2–3, V2)“) → Sollte 5. Vier Radiogruppen ohne sichtbare Beschriftung → Sollte 6.                                         |
| Live-Regionen             | Wiedergabe ×600, 3 s, Abb. 1/3/7: **1 Ansage** („Netzgerät eingeschaltet.“), Stoppuhr stumm ✔. Regler U, 10 Schritte: 0 ✔. Kurz vor der Beschädigung bei U = 3 V: **18 Ansagen in 2 s** („Nennspannung überschritten … 2,517 V … 2,530 V …“) → Muss 2. Kurzschluss, Verpolung, LED: Die Status-Region meldet „Schalter S geschlossen.“ bzw. „Netzgerät eingeschaltet.“, `aria-checked` ist aber `false` → Muss 3.                                                                                                                        |
| Callouts                  | Fehler `role="alert"` ✔. „Nennspannung überschritten“ `role="status"` (Problem: der Text läuft mit, siehe Muss 2). „Strombegrenzung aktiv“ und „Supercap entladen?“ `role="note"` ✔. Titel mit verstecktem Variantennamen „(Fehler)“, „(Achtung)“ ✔.                                                                                                                                                                                                                                                                                     |
| Kontrast L / D            | Stufenstreifen: Stufe 1 3,47 / 6,64, Stufe 2 **2,69** / 7,62, Stufe 3 5,01 / 4,66 : 1. Die Stufe steht immer auch als Text daneben („STUFE 2B“, 6,65 / 7,69 : 1), der Streifen ist also Schmuck → Hinweis 15. LED-Lampe: Rand 4,16 / 5,22 : 1 ✔, Leuchten voll 4,02 / 4,66 : 1, schwach 2,8 / 3,2 : 1 (Schmuck, Text trägt) ✔. Tabellenkopf und Reglerhinweis 6,65 / 7,69 ✔, Messpunkte 1–3 21 / 17 : 1 ✔.                                                                                                                               |
| Info nicht nur über Farbe | Stufe als Text ✔. LED-Zustand als Text ✔. U und U<sub>C2</sub> im Diagramm durchgezogen bzw. gestrichelt ✔. Messpunkte als Kreuz, „Jetzt“ als Raute ✔.                                                                                                                                                                                                                                                                                                                                                                                   |
| `forced-colors: active`   | Schaltplan, Badges mit Rahmen, Regler, Segmente, Schalter und Fokus sichtbar ✔. LED-Lampe: `Canvas` mit `CanvasText`-Leuchten über die Deckkraft, Rand sichtbar ✔. Stufenstreifen wird `CanvasText` ✔.                                                                                                                                                                                                                                                                                                                                   |
| `prefers-reduced-motion`  | Das Modul hat keine eigene Animation. Der Schaltplan zeigt keine Strompunkte. Die LED ändert die Deckkraft ohne Übergang (global 1e-5 s). Die Wiedergabe startet beim Einschalten von selbst. Das ist zulässig: Sie folgt auf eine Handlung der Person, „Pause“ ist eine Tab-Stelle weiter erreichbar (2.2.2 ✔), und es ist eine Zeitanzeige, keine Bewegungsanimation. Hinweis 12 nennt eine kleine Verbesserung.                                                                                                                       |
| Reflow 320 px             | Alle 5 Aufbauten, Start und nach dem Lauf mit offenen Diagrammtabellen: `scrollWidth − clientWidth` = 0 ✔. Schaltplan und Diagrammtabelle liegen in fokussierbaren, seitlich verschiebbaren Regionen ✔. Die Messtabelle mit 5 Spalten (Abb. 2) passt, umbricht die Köpfe aber auf bis zu 5 Zeilen („U_C Laden (Stufe 1) in V“) → in Sollte 5 enthalten.                                                                                                                                                                                  |
| Touch-Ziele               | Regler 238–310 × 44, Schalter 51 × 44, Knöpfe ≥ 102 × 44, „Werte als Tabelle“ 108 × 44 ✔. Segmente 36 px + `::after` je 4 px = 44 ✔.                                                                                                                                                                                                                                                                                                                                                                                                     |
| Tabellen                  | Messtabelle: `caption` „Ablesung alle 2 min“ / „nach 5 min“, `th scope="col"`, Zeit als `th scope="row"` ✔. LED-Tabelle: `caption` „Leuchtdauer der LED“, `th scope="col"` ✔ (eine Zeile, kein Zeilenkopf nötig). Leere Zellen „–“ → Hinweis 17.                                                                                                                                                                                                                                                                                         |
| Diagramme                 | `figure` mit Legende, `application` mit Pfeiltasten und eigener Live-Region (nur bei Tastaturbedienung), „Werte als Tabelle“ mit `caption` und Region ✔. Erste Zeile der Spannungstabelle „0,0000000068“ → Hinweis 16. Neuaufbau beim Wachsen des Zeitfensters → Sollte 7.                                                                                                                                                                                                                                                               |
| Schaltplan-Overlay        | Messpunkte 1–3 als `aria-hidden`-Text. Ihre Bedeutung steht im Namen der Schaltplan-Gruppe („Messpunkte 1 oben an C1, 2 zwischen C1 und C2, 3 unten an C2“) ✔. Keine Überdeckung mit Bauteiltexten. Das „+“ der gepolten Supercaps überdeckt aber die Bauteilkennung „C₁“/„C₂“ → Hinweis 14.                                                                                                                                                                                                                                             |
| Erklären/Üben             | axe 0 ✔. Formel-Namen: „tau gleich -t durch \ln(U C / U 0)“, „\Delta U“, „t durch tau gleich 145 m“ → Sollte 9. Lücken „tau in Kilosekunde“, „U C in Millivolt“ ✔ (verständlich).                                                                                                                                                                                                                                                                                                                                                        |

## Muss

1. **Fokus geht verloren, wenn Bedienelemente deaktiviert werden oder verschwinden (WCAG 2.4.3, 2.1.1).**
   `SupercapDiscover.tsx:286` (`locked = damaged`), betroffen sind `:888`, `:907`, `:923` (Regler), `:963` (Toggle C₁), `:983` (Toggle Ein, zusätzlich `|| station`), `:998` (Start/Pause), `:1013` (10 min überspringen), Beschädigung in `advance()` `:373–386`. Entladestation `:970–979`.
   Gemessen mit Tastatur, jeweils 200 ms danach:
   - U = 3 V, „Netzgerät ein“ mit Leertaste, Wiedergabe läuft automatisch. Nach der Beschädigung ist der Schalter deaktiviert und `document.activeElement === body`.
   - Fokus auf „Pause“ oder auf dem Regler „Netzgerät U“ (mit Bild ↑ über 2,7 V): ebenfalls `body`.
   - „10 min überspringen“ mehrfach mit Enter, bis zur Beschädigung (9. Druck bei 3 V): `body`.
   - „Geladen 2,5 V“ → „Entladestation“ mit Enter: Das Callout samt Knopf verschwindet (`!station`), der Fokus geht an `body`. „Netzgerät ein“ ist während der Station deaktiviert. Tab führt danach zum Zeitraffer.

   Gerade die Beschädigung ist ein gewollter Lernmoment („Was passiert über 2,7 V?“). Mit Screenreader landet man danach am Seitenanfang und muss „Zurücksetzen“ suchen. Das ist der einzige Knopf, der dann noch hilft.
   _Vorschlag:_ Wie in Gemischt (Muss 1) den Fokus gezielt setzen:
   - Beim Übergang zu `damaged` den Fokus auf „Zurücksetzen“ setzen, wenn er vorher auf einem jetzt gesperrten Element lag (`document.activeElement` vor dem Zustandswechsel merken, `ref` am Zurücksetzen-Knopf, `requestAnimationFrame(() => ref.current?.focus())`). Den Fehlertext im Alert ergänzen: „… und setze den Versuch zurück.“ steht schon da ✔.
   - Entladestation: den Fokus auf „Pause“ setzen, das ist das nächste sinnvolle Element. Alternativ das Callout während der Station stehen lassen, mit dem Text „Entladestation läuft …“ und dem Knopf `disabled`. Nach dem Ende („Entladen. Anzeige 0,05 V …“) den Fokus auf „Netzgerät ein“ setzen.

   Komponententest: Nach der Beschädigung ist `document.activeElement` „Zurücksetzen“. E2E: Enter auf „Entladestation“, danach ist der Fokus nicht auf `body`.

2. **Die Warnung „Nennspannung überschritten“ wird bei laufender Wiedergabe ständig neu angesagt (WCAG 4.1.3, Projektregel „Live-Regionen sparsam“).**
   `SupercapDiscover.tsx:695–700`: `<Callout … live="polite">Am Supercap liegen {fmtU(uMax)}. …`. Der Text enthält den aktuellen Messwert. `uMax` ändert sich mit jedem Takt (100 ms).
   Gemessen bei U = 3 V und ×600: **18 Ansagen in 2 s** („… 2,517 V …“, „… 2,530 V …“, „… 2,543 V …“), danach das Alert „Supercap beschädigt“. Bei ×1 oder ×10 läuft die Warnung minutenlang, und jede Änderung der dritten Nachkommastelle wird wieder angesagt. Die Sprachausgabe ist damit besetzt, und andere Ansagen gehen unter. Das ist dieselbe Situation, vor der der Auftrag für die Stoppuhr warnt.
   _Vorschlag:_ Den Messwert aus der Live-Region nehmen:
   - Titel und fester Text in `role="status"`, z. B. „Am Supercap liegen mehr als 2,5 V. Ab 2,7 V wird er beschädigt. Schalte das Netzgerät aus.“
   - Den laufenden Wert ohne Live-Region daneben (`<span aria-live="off">` außerhalb des Callouts) oder nur sichtbar. Er steht ohnehin im Badge U<sub>C</sub>.

   So wird die Warnung genau einmal angesagt, wenn sie erscheint. Test: MutationObserver bzw. Komponententest mit zwei Takten → Text der Status-Region unverändert.

3. **Nach einem Fehler beim Einschalten meldet die Status-Region das Gegenteil, und die Wiedergabe läuft weiter (WCAG 4.1.3, 1.3.1).**
   `SupercapDiscover.tsx:327–334` (`switchOn`) und `:289–306` (`restart`).
   `restart()` setzt bei einem Fehler `setStatus(FAULT_TITLE…)`, `setOn(false)` und `setPlaying(false)`. Direkt danach überschreibt `switchOn` beides:
   - `if (next && !playing) setPlaying(true)`
   - `setStatus('Netzgerät eingeschaltet.' | 'Schalter S geschlossen.')`

   Gemessen bei Kurzschluss (Abb. 2, R = 0), Verpolung (Abb. 1) und LED ohne Vorwiderstand (Abb. 3), jeweils 1,2 s nach dem Klick:
   - Status: „Schalter S geschlossen.“ bzw. „Netzgerät eingeschaltet.“
   - Schalter `aria-checked="false"`
   - Knopf zeigt „Pause“, die Stoppuhr steht auf 0:12 und läuft weiter. Die Messtabelle ist gestartet (`tOn` gesetzt).

   Screenreader-Nutzer hören also, dass eingeschaltet wurde, und sofort danach den Alert „Kurzschluss“. Der Schalter meldet „aus“, die Uhr läuft. Das ist widersprüchlich, auch für Sehende.
   _Vorschlag:_ `restart()` soll zurückgeben, ob ein Fehler auftrat (`const f = restart(...)`). In `switchOn` dann bei `f` weder `setTOn`, `setPlaying(true)` noch die Ein-Ansage ausführen. Die Status-Region bleibt bei Fehlern leer, der Alert reicht (siehe Hinweis 11). Komponententest: Kurzschluss → Knopf „Start“, Stoppuhr 0:00, Status ohne „geschlossen“.

4. **Frame-Budget: Jeder Reglerschritt rechnet die ganze 4-h-Simulation synchron neu und legt einen neuen Abschnitt an (ADR 0006, INP).**
   `SupercapDiscover.tsx:908–911`, `:924–928`, `:889–893`, `:941–944` (`onChange` → `restart`), `:289–294` (`setHist([...hist, entry])`), `experiment.ts:187–199` (`computeRun` → `solveTransient` mit `HORIZON / STEP` = 4800 Schritten).
   - Gemessen bei 4× Drosselung: Regler U mit der Maus ziehen, p95 **133–183 ms**, max 200 ms, 38–44 % der Frames > 20 ms, ein Long Task je Eingabe (bis 211 ms). Mit Tastatur p50 **100–117 ms**, p95 167–283 ms.
   - Im CPU-Profil (10 Tastendrücke, 1,33 s) entfallen 840 ms auf `onChange → restart → computeRun` (Solver im Engine-Chunk). Das sind etwa 84 ms je Schritt, der Rest ist React-Rendering.
   - Das gilt auch bei **ausgeschaltetem** Netzgerät, obwohl sich dann nichts bewegt.
   - Speicher: Jeder Schritt hängt einen Abschnitt mit mehreren 4801er-Arrays an `hist`. Gemessen nach `gc()`: 6 → 21 → 34 → 43 MB nach 100/200/300 Schritten, also etwa 130 kB je Schritt. Einmal 0 → 30 V mit der Tastatur (3000 Schritte) wären rund 400 MB. Auf dem iPad droht damit ein Neuladen des Tabs.

   Für Tastatur- und Schalterbedienung (Chromebook, Windows) ist das spürbar träge. Der Regler hinkt hinter dem Finger her, und der Wert in `aria-valuetext` kommt verspätet.
   _Vorschlag:_
   - Bei ausgeschalteter Schaltung (`!on`) und vor `tOn` keinen neuen Abschnitt anlegen, nur `params` ändern. Den ersten Abschnitt ersetzen statt anhängen (`setHist([...hist.slice(0, -1), entry])`, wenn `entry.seg.t0 === current.seg.t0`). Dann wächst `hist` nur bei echten Zeitabschnitten.
   - Den Lauf nicht über 4 h im Voraus rechnen, sondern nur bis zum sichtbaren Zeitfenster plus Puffer, und bei Bedarf nachrechnen. Für die linearen Fälle (Laden/Entladen über R ohne Strombegrenzung) gibt es die geschlossene Lösung U·(1 − e^(−t/τ)) bzw. U₀·e^(−t/τ) (`engine/analytic`). Der Solver bleibt dann LED und Strombegrenzung vorbehalten.
   - Beim Ziehen `useDeferredValue` bzw. die Rechnung erst nach `pointerup`/`keyup` (oder nach 100 ms Ruhe) ausführen und solange nur den Reglerwert zeigen.

   Danach nachmessen. Ziel: Regler p95 auf dem Niveau der anderen Module (33 ms in dieser Sandbox), Heap konstant.

## Sollte

5. **Rohe Unterstriche statt tiefgestellter Indizes in Reglernamen, Tabellen und Legende (CLAUDE.md „Indizes als echte tiefgestellte Zeichen“, WCAG 1.3.1).**
   `SupercapDiscover.tsx:600` („Entladewiderstand R_E“, „Vorwiderstand R_V“), `:934` („Flussspannung der LED U_F“), `:536–541` und `:558` (Tabellenköpfe „U_C in V“, „U_C1 in V“, „U_C Laden (Stufe 1) in V“, „U_C Start in V“), `:472`, `:480` (Legende „U_C“, „U_C2 (2–3, V2)“).
   Sichtbar steht „R_V“, „U_C2“. Die Sprachausgabe liest „R Unterstrich V“. Der Schaltplan nennt denselben Widerstand dagegen „Widerstand RV, 22 Ohm“ mit tiefgestelltem V, die Badges zeigen U<sub>C</sub>. Die Unterstriche stammen aus dem TSV-Format für OneNote (`toTsv`). Dort sind sie in Ordnung, in der Oberfläche nicht. Die Spaltentitel „U_C Laden (Stufe 1) in V“ umbrechen bei 320 px auf 5 Zeilen.
   _Vorschlag:_ Anzeige und Export trennen:
   - `tableHead` als `{ tsv: 'U_C in V', node: <>U<sub>C</sub> in V</> }`.
   - Kürzere Köpfe in der Anzeige: „U<sub>C</sub> Laden“, „Summe“ mit der Einheit in der `caption` oder als zweite Zeile.
   - Reglerlabels als Unicode-Index, soweit vorhanden. Sonst `label` im `Slider` als `ReactNode` zulassen (für `aria-labelledby` reicht der Text). Oder ausgeschrieben: „Vorwiderstand R<sub>V</sub>“ sichtbar, Name „Vorwiderstand R V“.
   - Für die Legende kann die `ChartSeries` ein `label` als ReactNode oder die Index-Syntax des Chart-Formatters nutzen (Wert prüfen). Für die Diagrammtabelle `spokenLabel` als Spaltenkopf verwenden (heute „U_C2 (2–3, V2): U in V“).

6. **Vier Radiogruppen ohne sichtbare Beschriftung (WCAG 3.3.2, 2.4.6).**
   `SupercapDiscover.tsx:853` (Aufbau), `:867` (Rechenmodell), `:949` (Startzustand), `:990` (Zeitraffer).
   `label` setzt nur `aria-label` an der Radiogruppe. Sichtbar stehen „Ideal | Realistisch“ und „Entladen | Geladen 2,5 V“ ohne Überschrift. „Entladen“ kann man als Befehl lesen („jetzt entladen“), es ist aber der Startzustand. Den Unterschied zur Entladestation sieht man nur, wenn man beide kennt. Beim Zeitraffer hilft die Überschrift „Stoppuhr und Zeitraffer“, bei den anderen drei fehlt so etwas. Gemischt löst das mit `<p className={styles.fieldLabel} aria-hidden="true">Schaltung</p>` über der Gruppe.
   _Vorschlag:_ Dasselbe Muster für „Aufbau“, „Rechenmodell“ und „Startzustand“ (und optional „Zeitraffer“). Der sichtbare Text muss dem `label` entsprechen (2.5.3).

7. **Diagramme werden während der Wiedergabe neu aufgebaut: Tabelle klappt zu, Fokus geht verloren (WCAG 2.4.3, 3.2.2).**
   `SupercapDiscover.tsx:807` und `:823`: `key={\`u-${setup}-${xWindow}-${AXIS_U.step ?? 'auto'}\`}`.
`xWindow`wächst alle 10 min Simulationszeit (bei ×600 jede Sekunde, bei ×10 jede Minute).`AXIS_U.step`wechselt, sobald U über 0,8 V steigt. Jedes Mal wird`Chart`neu eingehängt.
Gemessen: „Werte als Tabelle“ offen und das Diagramm mit Pfeiltasten fokussiert, dann 10 min weiter. Danach ist`details.open === false`und der Fokus auf`body`. Wer die Werte mit Screenreader oder Lupe liest, verliert dabei jedes Mal Ort und Tabelle.
_Vorschlag:_ Achsen über `setScale`/Props aktualisieren statt über `key`. Falls der Chart-Wrapper das nicht kann, den Neuaufbau nur beim Aufbauwechsel (`key={setup}`) erlauben und das Fenster in feste Stufen legen, ohne Neuaufbau. Mindestens den Zustand von `details` aus dem Modul steuern (`open` als Prop) und den Fokus nach dem Neuaufbau auf das Diagramm zurücksetzen, wenn er vorher darin lag.

8. **axe-Verstoß im Zustand „beschädigt“: Beschreibung des deaktivierten Toggles (Definition of Done, WCAG 1.4.3 als Prüfregel).**
   `src/ui/components/Toggle.module.css:93–95` (`.disabled { opacity: 0.45 }` auf dem ganzen Block), ausgelöst durch `SupercapDiscover.tsx:963`.
   Die Beschreibung „Minus am Pluspol – nur zum Ausprobieren.“ hat dann 2,02 : 1 (L) bzw. 2,63 : 1 (D). WCAG nimmt deaktivierte Bedienelemente aus, axe erkennt die Beschreibung aber nicht als Teil davon und meldet `serious`. Das Modul ist das erste, das einen Toggle mit Beschreibung sperrt. Der E2E-Test prüft den Zustand nicht und bleibt deshalb grün.
   _Vorschlag:_ In `Toggle.module.css` nur `.switch` und `.label` abblenden, die Beschreibung in `--color-label-secondary` lassen. Alternativ den Toggle bei `damaged` ausblenden statt sperren. Im E2E-Test den Zustand „beschädigt“ mit axe prüfen.

9. **Sprachausgabe der Formeln: `\ln`, `\Delta`, „145 m“ (Erklären/Üben).**
   `src/modules/shared/speech.ts` (`SYMBOLS`), Inhalte `src/content/modules/supercap.ts:100`, `:289`, `:293` (`\ln`), `:348`, `:353` (`\Delta U`), `:255–256` (`tex(t / tau, '')`).
   Gemessene Namen (`role="img"`):
   - „tau gleich -t durch \ln(U C / U 0)“
   - „\Delta U“
   - „t durch tau gleich 145 m“, „U C gleich 2,5 V mal (1 - e hoch -145 m)“

   Den Backslash lesen manche Sprachausgaben vor. „145 m“ wird als „145 Meter“ gelesen. Es ist aber das dimensionslose Verhältnis 0,145. `tex(…, '')` setzt einen SI-Präfix ohne Einheit, sichtbar steht ebenfalls „145 m“. Das verwirrt auch Sehende.
   _Vorschlag:_
   - In `speech.ts`: `[/\\ln/g, ' ln ']` (oder „natürlicher Logarithmus von“), `[/\\Delta\s*/g, ' Delta ']`, `[/-/g, ' minus ']` (nur im Formelkontext).
   - In den Vorlagen dimensionslose Werte ohne Präfix ausgeben (`formatNumber(t / tau, 3)` statt `tex(…, '')`).
   - Nebenbefund: `\Omega` wird zu „Ω“, im selben Satz steht aber „22 Ohm“ (`texToSpeech` vs. `\mathrm{Ω}`). Das ist bekannt aus Gemischt, Hinweis 12.

10. **Startzustand springt von selbst auf „Entladen“ (WCAG 3.2.2, 4.1.2).**
    `SupercapDiscover.tsx:952`: `value={… > EMPTY_U && tOn === null && !station ? 'full' : 'empty'}`.
    Nach „Geladen 2,5 V“ und dem Einschalten (Abb. 2, Abb. 3 starten sogar so) meldet die Radiogruppe „Entladen, ausgewählt“, ohne dass jemand etwas gewählt hat. Der Supercap ist dabei voll. Der Zustand der Radiogruppe passt dann weder zur Wahl noch zur Physik.
    _Vorschlag:_ Den Startzustand als eigenen Zustand speichern (`startFull`), der nur durch Wahl, Aufbauwechsel und Zurücksetzen geändert wird. Wenn er nach dem Start keinen Sinn mehr hat, die Gruppe während des Laufs `disabled` setzen. Die Fokusregel aus Muss 1 gilt dann auch hier.

## Hinweise

11. **Doppelte Ansage bei Fehlern.** `SupercapDiscover.tsx:300`, `:383–384`: Die Status-Region bekommt den Fehlertitel („Supercap beschädigt bei 2,7 V.“), gleichzeitig erscheint der Alert mit demselben Titel. Das wird zweimal angesagt. Der Alert reicht, die Status-Region kann bei Fehlern leer bleiben.

12. **Wiedergabe startet automatisch: Das ist in Ordnung, „Pause“ könnte näher liegen.** `:330`. Die Wiedergabe folgt aus dem Einschalten, und „Pause“ ist erreichbar. Bei reduzierter Bewegung gibt es nichts zu ersetzen (keine Animation). Vorschlag: Die Ansage beim Einschalten ergänzen um „Die Stoppuhr läuft.“, damit Screenreader-Nutzer wissen, dass die Zeit läuft. Optional die Leertaste als Kürzel für Start/Pause, wenn der Fokus im Versuchspanel liegt.

13. **Gleicher Statustext wird nicht wiederholt, und „10 min überspringen“ sagt nichts.** `:277`, `:733`, `:1013`. Zweimal „Zurücksetzen“ ergibt nur eine Ansage, weil der Text gleich bleibt. Gemischt nutzt dafür `useAnnounce`. Nach „10 min überspringen“ bleibt die alte Ansage stehen (z. B. „Angehalten bei 0:00.“). Vorschlag: „10 min übersprungen. Stoppuhr 10:00, U C 0,597 Volt.“ Die Badges sind nicht live, das wäre also die einzige Rückmeldung.

14. **„+“ der gepolten Supercaps überdeckt „C₁“/„C₂“.** `src/circuit-view/symbols/Symbols.tsx:117–118` (`M-18 -18H-10M-14 -22V-14`). In Abb. 3, 6 und 7 schneidet das Pluszeichen den Buchstaben „C“ der Kennung (Screenshots `c7-light.png`, `c3-dark.png`). Vorschlag: Das Pluszeichen auf die andere Seite der Platte setzen oder die Kennung weiter nach außen rücken.

15. **Stufenstreifen Stufe 2 in Light 2,69 : 1.** `--color-level-2` (#e08a00) auf Weiß. Das ist zulässig, weil die Stufe als Text danebensteht. Wenn der Streifen später allein (z. B. in der Seitenleiste) die Stufe tragen soll, braucht er ≥ 3 : 1.

16. **Diagrammtabelle zeigt „0,0000000068“.** Erste Zeile der Spannungstabelle in Abb. 7 (Rest aus dem Solver). Vorschlag: Werte unter 1e-6 als 0 ausgeben (im Modul `Math.abs(v) < 1e-6 ? 0 : v` oder im Chart-Formatter).

17. **Leere Tabellenzellen „–“.** `:758`, `:782`. Der Strich wird als „Strich“ oder gar nicht gelesen. Vorschlag: `<td><span aria-hidden="true">–</span><span className="visually-hidden">noch nicht gemessen</span></td>`.

18. **„Stoppuhr“ kursiv als Formelzeichen, „RESR“ im Kurzschluss-Text.** `:622`: Das Badge setzt „Stoppuhr“ in die Formelzeichen-Schrift (kursiv) und liest „Zeit Stoppuhr gleich 0:12“. Vorschlag: `symbol="t"` mit Text „Stoppuhr“ davor oder nur „Stoppuhr 0:12“. `:711–712`: R<sub>ESR</sub> wird als „RESR“ gelesen. Besser „R E S R“ oder ein verstecktes „Innenwiderstand“.

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build `387dae8`)

`requestAnimationFrame`-Abstände, je Szenario 3 Durchgänge in getrennten Kontexten. 16,7 ms bedeutet, der Frame wurde gehalten. Regler: echte Maus-Ziehbewegung über CDP `Input.dispatchMouseEvent` im Bereich 0–4,5 V, hin und zurück, 2 s. Tastatur: `ArrowRight`/`ArrowLeft`, so schnell wie möglich. Wiedergabe: einschalten, ×600, 3 s laufen lassen (Stoppuhr, Badges, Tabelle und beide Diagramme alle 100 ms).

| Szenario                                    | Frames (3 Läufe) | p50            | p95                       | max                   | > 20 ms        | Eingaben | Long Tasks / Lauf     |
| ------------------------------------------- | ---------------- | -------------- | ------------------------- | --------------------- | -------------- | -------- | --------------------- |
| Leerlauf (aus)                              | 126 / 126 / 127  | 16,7 ms        | 16,7–16,8 ms              | 16,8 ms               | 0 %            | –        | 0                     |
| **(a) Netzgerät U, Maus ziehen 2 s (aus)**  | 40 / 43 / 42     | 16,7 ms        | **183,3 / 133,4 / 133,4** | 200,1 / 166,8 / 166,5 | 38 / 40 / 40 % | 25–30    | 15–17 (max 202 ms)    |
| Netzgerät U, Maus ziehen 2 s (ein, ×10)     | 42 / 41 / 41     | 16,7 ms        | **150 ms**                | 200 / 150 / 150       | 41–44 %        | 27       | 16–17 (max 211 ms)    |
| Netzgerät U, Tastatur 2 s (aus)             | 23 / 26 / 26     | **100–117 ms** | **283 / 167 / 167**       | 317 / 167 / 183       | 57–62 %        | 13–16    | 13–16 (max 297 ms)    |
| **(b) Wiedergabe ×600, 3 s, Abb. 1**        | 160 / 170 / 169  | 16,7 ms        | 33,4 / 33,3 / 33,3        | 100 / 66,7 / 83,3     | 9 / 6 / 5 %    | –        | 2 (max 62 ms) / 0 / 0 |
| Wiedergabe ×600, 3 s, Abb. 7 (zwei Kurven)  | 176 / 154 / 170  | 16,7 ms        | 16,8 / 33,4 / 33,3        | 50 / 100 / 83,3       | 4 / 11 / 5 %   | –        | 0 / 2 (max 60) / 0    |
| Wiedergabe ×600, 3 s, Abb. 3 (LED, 240 min) | 185 / 185 / 185  | 16,7 ms        | 16,7–16,8 ms              | 33,3 / 16,8 / 16,8    | 0–1 %          | –        | 0                     |

CPU-Profil, 10 Tastendrücke am Regler U (4×): 1331 ms, davon 840 ms in `onChange → restart → computeRun` (Solver), etwa 84 ms je Schritt. Heap nach `gc()`: 6 / 21 / 34 / 43 MB nach 0 / 100 / 200 / 300 Reglerschritten.

Bewertung:

- **(a) Regler „Netzgerät U“: Ziel deutlich verfehlt** (p95 133–183 ms mit der Maus, 167–283 ms mit der Tastatur). Das ist 4- bis 8-mal schlechter als in den anderen Modulen in dieser Sandbox (Gemischt, Reihe: 33–50 ms). Die Ursache ist eindeutig die Neuberechnung je Schritt → Muss 4.
- **(b) Wiedergabe ×600: knapp verfehlt, aber gut.** p50 16,7 ms, p95 16,8–33,4 ms, 0–11 % der Frames > 20 ms, selten Long Tasks um 60 ms. Die gelegentlichen Spitzen fallen mit dem Neuaufbau der Diagramme zusammen, wenn das Zeitfenster wächst (jede Sekunde bei ×600, siehe Sollte 7). Mit LED (Fenster 240 min, kein Neuaufbau in 3 s) wird das Budget gehalten. Die 100-ms-Takte selbst sind also unkritisch.

Skripte und Ausgaben im Scratchpad unter `sc/`:

- `focus.cjs`, `focus2.cjs`: Fokus nach Beschädigung, Überspringen, Entladestation, Aufbauwechsel
- `live.cjs`, `fault.cjs`: Live-Regionen, Status nach Fehlern
- `tab.cjs`, `names.cjs`: Tab-Folge, Größen, ARIA-Snapshot (`aria-abb7.txt`, `aria-abb3.txt`)
- `axe.cjs`, `axe2.cjs`: axe in 22 Zuständen
- `contrast.cjs`, `shots.cjs`, `rm.cjs`: Kontrast, Screenshots L/D/forced-colors, reduzierte Bewegung
- `reflow.cjs`, `crop.cjs`: 320 px
- `remount.cjs`: Neuaufbau der Diagramme
- `explain.cjs`, `practice.cjs`: Erklären/Üben
- `frames.cjs` (`frames.txt`, `frames.json`), `prof.cjs`, `mem.cjs`: Frame-Messung, CPU-Profil, Heap

## Was gut gelöst ist

| Thema             | Umsetzung                                                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stoppuhr stumm    | Badge ohne Live-Region, große Uhr `aria-hidden`, Takt per `setInterval` 100 ms mit Zeitraffer. Die Wiedergabe erzeugt genau eine Ansage ✔                                    |
| Zugängliche Namen | Aufbau „Abb. 1: Stufe 1, Laden über Vorwiderstand“, Zeitraffer „×600: 600-fach“, Startzustand „Geladen 2,5 V: vorgeladen auf 2,5 Volt“ – sichtbarer Text am Anfang ✔ (2.5.3) |
| Messpunkte 1–3    | Sichtbar im Overlay, gesprochen im Namen der Schaltplan-Gruppe mit Lage ✔                                                                                                    |
| LED               | Lampe `aria-hidden`, Zustand als Text in vier Stufen; forced-colors mit `Canvas`/`CanvasText` ✔                                                                              |
| Fehler            | `role="alert"` mit Ursache, Rechnung und Abhilfe in du-Form ✔ (nur Ansage-Reihenfolge, siehe Muss 3)                                                                         |
| Tabellen          | Echte `<table>` mit `caption`, Spalten- und Zeilenköpfen. Diagramme mit „Werte als Tabelle“ und Tastaturbedienung ✔                                                          |
| Kopieren / PNG    | Rückmeldung über die Status-Region, auch wenn die Zwischenablage gesperrt ist („Markiere die Tabelle …“) ✔. PNG mit Hintergrund (Dark lesbar) ✔                              |
| Reflow und Touch  | 320 px ohne seitliches Scrollen in allen Aufbauten, alle Ziele ≥ 44 px ✔                                                                                                     |

## Umsetzung

| Nr. | Befund                                               | Umsetzung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Fokus geht verloren (beschädigt, Entladestation)     | `rescueFocus()`: liegt der Fokus in den Bedienelementen, wandert er bei „beschädigt“ auf „Zurücksetzen“; „Entladestation“ setzt den Fokus auf „Pause“. Komponententest.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2   | Warnung 18-mal in 2 s angesagt                       | Callout „Nennspannung überschritten“ ohne Live-Region; eine einzige Ansage über die Status-Region beim Überschreiten von 2,5 V.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 3   | Status „eingeschaltet“ trotz Fehler                  | `restart` liefert den Fehler zurück, `switchOn` bricht dann ab: keine Ansage, kein Start der Stoppuhr. Die Fehlermeldung (role="alert") sagt allein an (auch Hinweis 11). Komponententest.                                                                                                                                                                                                                                                                                                                                                                                                            |
| 4   | Jeder Reglerschritt rechnet 4 h neu, Speicher wächst | Neuer `SettlingSlider`: zeigt den Wert sofort, gibt ihn erst beim Stillstand (200 ms), Loslassen oder Fokusverlust weiter. Abschnitte zur selben Zeit werden ersetzt statt angehängt. Ausgeschaltet und ideal: keine Rechnung (Spannung bleibt stehen). Diagramme, Schaltplan und Aufträge per `useMemo`. Messung nach der Änderung (4×, je 3 Läufe): Regler ziehen (aus) p95 16,7 / 16,8 / 33,2 ms, Tastatur 16,8 / 16,8 / 33,3 ms, Wiedergabe ×600 p95 16,7–16,8 ms. Offen: Regler ziehen bei laufender Wiedergabe p95 33 ms, und die einmalige Rechnung nach dem Stillstand (bis ≈ 200 ms bei 4×). |
| 5   | Unterstriche statt Indizes                           | Reglernamen „Vorwiderstand“, „Entladewiderstand“, „Flussspannung der LED“; Legenden in Worten; sichtbare Tabellenköpfe mit echtem Index (`HeadText`), die kopierte TSV-Tabelle behält „U_C“.                                                                                                                                                                                                                                                                                                                                                                                                          |
| 6   | Radiogruppen ohne sichtbare Beschriftung             | Sichtbare Gruppenüberschrift über Aufbau, Rechenmodell, Startzustand, Zeitraffer; Startzustand „Leer“ / „Voll (2,5 V)“.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 7   | Diagramme werden per `key` neu eingehängt            | `key` entfernt. Das Chart liest die feste Teilung jetzt bei jedem Zeichnen (`splits` mit `stepSplits`, `src/charts/ticks.ts`, Tests); ist sie zu dicht, gilt eine 1-2-5-Teilung.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 8   | Toggle-Beschreibung gesperrt 2,0 : 1                 | `Toggle.module.css`: nur Schalter und Label werden blass, die Beschreibung bleibt voll lesbar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 9   | `\ln`, `\Delta`, „145 m“                             | `speech.ts`: „natürlicher Logarithmus von“, „Delta“. `tex(x, '')` ohne Präfix (0,145 statt 145 m).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 10  | Startzustand springt um                              | eigener Zustand `startFull`, ändert sich nur durch die Auswahl bzw. den Aufbau.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 11  | Fehler doppelt angesagt                              | mit 3 erledigt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 12  | Autostart der Wiedergabe                             | Ansage „Die Stoppuhr läuft.“ ergänzt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 13  | „10 min überspringen“ ohne Rückmeldung               | Ansage mit Stoppuhrstand (dadurch jedes Mal ein anderer Text).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 14  | „+“ überdeckt C₁                                     | „+“ auf der Seite gegenüber der Beschriftung.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 15  | Stufenstreifen 2,69 : 1                              | unverändert (Stufe steht als Text daneben).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 16  | „0,0000000068“ in der Tabelle                        | Ströme unter 1 µA werden als 0 gezeigt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 17  | „–“ ohne Text                                        | leere Zellen: „–“ für die Augen, „noch leer“ für die Sprachausgabe.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 18  | „Stoppuhr“ kursiv, R_ESR als „RESR“                  | offen (QuantityBadge setzt das Symbol immer kursiv; gemeinsame Komponente, eigenes Thema).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
