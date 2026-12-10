# Review Phase 6 – Lehrermodus, Aufgaben teilen, Glossar: Barrierefreiheit und Frame-Budget (accessibility)

Stand: 10. Dezember 2026, Branch `feat/lehrermodus` (Issue #17), Commits `3024c07`, `083a665`. Die Laufzeitmessungen liefen am aktuellen `dist/` (gebaut vor `3024c07`, keine Quelldatei jünger als der Build), ausgeliefert mit `vite preview --port 4174`. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/app/SettingsSheet.tsx`, `src/store/settings.ts`, `src/app/Toolbar.tsx`, `src/app/usePresentation.ts`, `src/app/fullscreen.ts`, `src/modules/shared/ShareSheet.tsx` (+ `.module.css`), `shareLink.ts`, `src/ui/components/QrCode.tsx` (+ `.module.css`), `src/modules/shared/ExerciseView.tsx` (+ `.module.css`), `src/app/GlossaryPage.tsx` (+ `.module.css`), `glossaryFilter.ts`, `src/app/Sidebar.tsx`, `src/ui/tokens.css` (`--qr-fg/--qr-bg`), `e2e/teacher.spec.ts`. Mitbetroffen: `src/ui/components/Sheet.tsx`, `SegmentedControl.tsx`, `Toggle.tsx`, `Button.module.css`, `Formula.tsx`, `src/modules/shared/speech.ts`. Routen `#/glossar`, `#/ohm?t=ohm-strom&seed=123[&loesung=aus]`.

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Einstellungen öffnen/schließen (Enter, Escape), Fokus beim Öffnen und zurück, Tab-Folge in beiden Sheets, Präsentationsknopf mit Enter/Leertaste, Teilen-Fenster über Escape, „Fertig“ und Klick auf den Hintergrund
- Gesperrter Link als Schüler (eigener Kontext ohne Lehrermodus): falsche und richtige Antwort, Lösungsweg, „Neue Werte“
- MutationObserver auf allen Live-Regionen (Kopieren, Glossar-Suche beim Tippen und Löschen)
- Kontrast an den gerenderten Farben (Light/Dark), `forced-colors: active` (L und D)
- Reflow 320 px, 640 × 450 (≈ 200 % Zoom bei 1280 × 900), Präsentationsmodus bei 1280 × 720, 1024 × 768, iPad 1180 × 820 und 820 × 1180 (DPR 2, Touch), 320 px
- QR-Code: Bildschirmfoto des SVG in allen Zuständen, dekodiert mit **jsQR** und **ZXing** (`@zxing/library`, TRY_HARDER), Vergleich mit dem Link im Feld; Verkleinerungstest (Box-Filter); Version und Modulzahl für Produktions-Links mit `uqr`
- Frame-Messung mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, je 3 Läufe; Event Timing (`PerformanceObserver type: 'event'`) für die Zeit Taste → Bild

## Ergebnis: **bedingt freigegeben – 0 × blocker, 3 × major, 5 × minor, 3 × nit**

Die Grundlage ist gut:

- axe meldet in 9 Scans (Glossar ungefiltert/gefiltert/leer je L/D, Teilen-Fenster offen, Schüleransicht gelöst) **keinen Verstoß**. „incomplete“: `color-contrast` (Hintergrundbild/Verlauf, von Hand geprüft) und **`label-content-name-mismatch`** auf der Glossar-Sortierung → major 2.
- Sheets: Fokus beim Öffnen auf „Fertig“, Fokusfalle, Escape, „Fertig“ und Hintergrund-Klick schließen, der Fokus kehrt jedes Mal auf den Auslöser zurück („Einstellungen“ bzw. „Teilen“) ✔. Teilen hat `aria-haspopup="dialog"` ✔.
- Präsentationsknopf: Name „Präsentationsmodus“, `aria-pressed` false/true, Fokus bleibt nach Enter und Leertaste auf dem Knopf, obwohl Seitenleiste und Werkzeugleiste umbauen ✔. 44 × 44 px, im Präsentationsmodus 66 × 66 px ✔.
- Gesperrter Link: kein „Lösung zeigen“, Hinweis „Den Lösungsweg siehst du, sobald alles richtig ist.“ (6,65 / 7,69 : 1) ✔. Nach richtiger Antwort Ansage „Richtig! Unten siehst du den Lösungsweg.“, Lösungsweg offen, Knopf „Lösung ausblenden“ mit `aria-expanded` ✔. Die Sperre bleibt bei „Neue Werte“ in der URL ✔. Lehrkraft sieht die Lösung auch im gesperrten Link, der Schalter im Teilen-Fenster ist dann vorbelegt ✔.
- QR-Code: **in allen 12 Zuständen von beiden Decodern fehlerfrei gelesen** (Light, Dark, Kontrastdesign hell/dunkel, Präsentation, iPad, 320 px, 200 %), Fehlerkorrektur M, Version 5 (45 Module mit Ruhezone). Im Kontrastdesign bleibt er schwarz auf weiß (`forced-color-adjust: none`) ✔. Name „QR-Code zur Aufgabe Strom berechnen, Aufgabe 123“ ✔.
- Glossar: Suchfeld `type=search` mit sichtbarem Label in `role=search`, Überschriften h1 → h2 (Buchstabe) → h3 (Begriff), Begriff und Übersetzung mit `lang="de"`/`lang="it"` (86 / 86, beim Umsortieren getauscht) ✔. Navigation über „Glossar DE/IT“ setzt `aria-current="page"`, Titel „Glossar – ElektroLab“, Fokus auf `main` ✔.
- Reflow 320 px und 200 % auf allen neuen Seiten 0 px ✔. Touch-Ziele ✔.
- Frame-Budget beim Tippen im Glossar: p95 16,7–16,8 ms in allen Läufen ✔ (Tabelle unten).

Offen sind drei major-Befunde: die Kopier-Meldung erreicht Screenreader wahrscheinlich nicht, die Sortierknöpfe im Glossar haben einen anderen Namen als ihre Beschriftung, und der QR-Code ist am Beamer erst nach Scrollen ganz zu sehen.

| Prüfung                 | Ergebnis                                                                                                                                                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                     | 9 Scans L/D, **0 Verstöße**; incomplete `label-content-name-mismatch` (Glossar-Sortierung) → major 2.                                                                                                                                                                       |
| Tastatur Einstellungen  | Enter auf Zahnrad → Fokus „Fertig“; Tab: Erscheinungsbild → 4 Schalter → „Fertig“ (Falle) ✔; Leertaste auf „Lehrermodus“ schaltet ✔; Escape → Fokus „Einstellungen“ ✔. Shift+Tab vom Zahnrad → „Präsentationsmodus“ ✔.                                                      |
| Tastatur Teilen         | Enter auf „Teilen“ → Fokus „Fertig“; Tab: Schalter → Link-Feld (markiert beim Fokus) → „Link kopieren“ → „Fertig“ ✔. Escape/„Fertig“/Hintergrund → Fokus „Teilen“ ✔. QR unterhalb des letzten Bedienelements, per Pfeiltaste im Inhalt erreichbar ✔.                        |
| Präsentationsknopf      | `aria-pressed` ✔, Fokus bleibt ✔, Fokusring 3 px ✔. **Gedrückter Zustand optisch nicht erkennbar** → minor 5. Vollbild mit Esc verlassen: Knopf bleibt `pressed=true` → minor 8.                                                                                            |
| Namen/Rollen            | Schalter „Lehrermodus“, „Lösungsweg sperren“ mit Beschreibung ✔; Textfeld „Link“ (readonly) ✔; QR `role=img` mit Namen ✔; Suchfeld „Begriff suchen“ ✔; **Radios „Deutsch“/„Italiano“ heißen „nach dem deutschen/italienischen Begriff“** → major 2.                         |
| Live-Regionen           | Teilen: `role=status` ist leer `display: none` → major 1; zweimal Kopieren = 1 Änderung. Üben: Ansage bei Prüfen ✔. Glossar: **3–4 Ansagen pro getipptem Wort** („30 Begriffe“, „5 Begriffe“, „4 Begriffe“, „3 Begriffe“) → minor 4.                                        |
| Sprache                 | `<html lang="de">`; Glossar h3/p mit `lang` je Sprache ✔. Knopfbeschriftung „Italiano“ ohne `lang="it"` → nit 9. Formelzeichen φ wird „\varphi“ vorgelesen → minor 7.                                                                                                       |
| Kontrast L / D          | Teilen-Text, Bildunterschrift 5,96 / 7,69 ✔; Status 18,8 / 17,0 ✔; Link-Text 16,4 / 12,8 ✔; Glossar: Einleitung 5,96 / 9,50, Buchstabe 4,99 / 7,42, Begriff 21 / 17, Notiz, Platzhalter 6,65 / 7,69 ✔. **Rand Such- und Link-Feld 1,70 / 1,66 bzw. 1,64 / 1,41** → minor 6. |
| `forced-colors: active` | QR weiß/schwarz, `forced-color-adjust: none`, dekodierbar ✔; Glossar-Karten mit `CanvasText`-Rahmen ✔; Toolbar-Knöpfe mit Rahmen, aber ohne Zustand → minor 5.                                                                                                              |
| Reflow 320 px / 200 %   | Glossar 0 px (1 Spalte, keine Karte abgeschnitten), Üben 0 px, Teilen-Fenster 0 px (von unten, QR 74 % sichtbar, scrollbar) ✔. 640 × 450: alles 0 px ✔.                                                                                                                     |
| Präsentationsmodus      | Glossar 1280 × 720 / 1024 × 768 / iPad: 0 px, 2 bzw. 1 Spalte ✔. **Teilen-Fenster 1280 × 720: QR 360 px, nur 33 % ohne Scrollen sichtbar** (1024 × 768: 44 %, iPad quer 56 %, iPad hoch ganz) → major 3.                                                                    |
| QR-Code                 | jsQR + ZXing in 12/12 Zuständen ✔. Version 5-M, 45 Module (Produktions-Link bis 105 Zeichen: Version 6, 49 Module). 240 px = 5,3 px/Modul, Präsentation 360 px = 8 px/Modul. Verkleinerung der 360-px-Aufnahme auf 90 px (2 px/Modul) noch lesbar ✔.                        |
| Touch-Ziele             | Präsentation 44/66, Teilen 111 × 44, Link kopieren 144 × 44, Link-Feld 44 hoch, Schalter 51 × 44, Suchfeld 44 hoch, Sortierung 36 + `::after` = 44, Seitenleisten-Link 271 × 44 ✔.                                                                                          |
| Frame-Budget            | Tippen 8 bzw. 20 Tasten/s: p95 16,7–16,8 ms, Taste → Bild 16–56 ms ✔. Löschen bis zur vollen Liste: p95 16,8, 1 Long Task (56–75 ms). Sortierung umschalten: 144–184 ms je Wechsel, 7–8 Long Tasks bis 122 ms → nit 10.                                                     |

## Major

1. **„Link kopiert.“ wird von Screenreadern wahrscheinlich nicht angesagt (WCAG 4.1.3 Statusmeldungen).**
   `src/modules/shared/ShareSheet.module.css:51–53` (`.status:empty { display: none; }`), `ShareSheet.tsx:69–71`, `:27–38`.
   Die Live-Region ist leer mit `display: none` und damit nicht im Barrierefreiheitsbaum. Beim Kopieren erscheinen Region und Text im selben Moment. NVDA und JAWS (Chrome/Edge unter Windows 11) sagen eine Region, die erst mit ihrem Inhalt entsteht, meist nicht an; VoiceOver macht das nur unzuverlässig. Gemessen: Die Region ist vor dem Klick `display: none`. Ein zweiter Klick auf „Link kopieren“ ändert nichts mehr (1 Mutation bei 2 Klicks), also auch keine zweite Ansage. Bei blinden Nutzern und Tastaturnutzern ist die Meldung die einzige Rückmeldung, ob das Kopieren geklappt hat; der Ersatztext („Der Link ist markiert: Kopier ihn mit Strg + C …“) ist wichtig.
   _Vorschlag:_ Die Region immer im Baum lassen und leer nur visuell verstecken, wie in `ExerciseView.module.css:209–215` (`.statusEmpty`: `position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)`). Für wiederholtes Kopieren erst leeren und im nächsten Frame setzen (`setStatus(''); requestAnimationFrame(() => setStatus('Link kopiert.'))`) oder einen Zähler anhängen. E2E: `dialog.getByRole('status')` vor dem Klick `toBeAttached()` und nicht `display: none`.

2. **Glossar-Sortierung: Name passt nicht zur Beschriftung (WCAG 2.5.3 Beschriftung im Namen).**
   `src/app/GlossaryPage.tsx:12–15` (`ariaLabel: 'nach dem deutschen Begriff'`, `'nach dem italienischen Begriff'`), `:51`.
   Sichtbar steht „Deutsch“ und „Italiano“, der zugängliche Name ist „nach dem deutschen Begriff“ bzw. „nach dem italienischen Begriff“. „Italiano“ kommt im Namen gar nicht vor. Wer mit Sprachsteuerung arbeitet (Windows-Sprachzugriff, Sprachsteuerung auf dem iPad), sagt „Italiano klicken“ und es passiert nichts. axe meldet das als `label-content-name-mismatch` (incomplete). `SegmentedControl` verlangt selbst, dass `ariaLabel` „mit der sichtbaren Beschriftung beginnt“ (`SegmentedControl.tsx:9`).
   _Vorschlag:_ `ariaLabel` weglassen und den Zusammenhang in den Gruppennamen legen: `label="Sortieren nach"`, Optionen „Deutsch“ / „Italiano“. Gehört wird „Sortieren nach, Gruppe, Italiano, Optionsfeld, 2 von 2“. Das E2E `getByRole('radio', { name: /italienischen/ })` (`e2e/teacher.spec.ts:69`) auf `{ name: 'Italiano' }` umstellen.

3. **Präsentationsmodus: Der QR-Code ist am Beamer nur zu einem Drittel sichtbar.**
   `src/modules/shared/ShareSheet.module.css:70–72` (`.qr { inline-size: min(100%, calc(240px * var(--font-scale))) }`), `src/ui/components/Sheet.module.css:2–4` (Breite `--sheet-max-width` = 560 px, Höhe `85vh`), `ShareSheet.tsx:43–81` (Reihenfolge Text → Schalter → Link → Knopf → QR).
   Gemessen (Teilen-Fenster offen, ohne Scrollen):

   | Fenster                 | Sheet     | Inhalt (scroll/sichtbar) | QR     | QR sichtbar |
   | ----------------------- | --------- | ------------------------ | ------ | ----------- |
   | 1440 × 900              | 560 × 616 | 558 / 558                | 240 px | ganz ✔      |
   | **1280 × 720, Präs.**   | 560 × 612 | 919 / 554                | 360 px | **33 %**    |
   | 1024 × 768, Präs.       | 560 × 653 | 919 / 595                | 360 px | 44 %        |
   | iPad quer 1180 × 820, P | 560 × 697 | 919 / 639                | 360 px | 56 %        |
   | iPad hoch 820 × 1180, P | 560 × 977 | 919 / 919                | 360 px | ganz ✔      |
   | 640 × 450 (200 %)       | 560 × 383 | 558 / 325                | 240 px | 33 % (ok)   |

   Genau dafür ist die Funktion aber da: Die Lehrkraft zeigt den Code am Beamer (meist 1280 × 720 oder 1024 × 768) und die Klasse scannt ihn. Die Bildunterschrift verspricht „Im Präsentationsmodus wird der Code größer.“, er rutscht dabei aber unter den Rand. Die Lehrkraft muss im Fenster scrollen, mit der Tastatur geht das per Pfeiltaste. Lesbar ist er dann gut: 360 px bei 8 px/Modul sind bei 2,5 m Bildbreite etwa 70 cm (Modul 1,6 cm). Das reicht für die letzte Reihe, zumal die 360-px-Aufnahme selbst auf 90 px verkleinert noch dekodiert wird. Das 560 px breite Fenster nutzt auf dem Beamer aber nur 44 % der Breite.
   _Vorschlag:_ Im Präsentationsmodus oder ab einer Breite von etwa 900 px zweispaltig: QR links (`inline-size: min(100%, 50vh)`), rechts Schalter, Link und „Link kopieren“. Dafür `Sheet` eine Klasse für ein breiteres Fenster geben (`width: min(calc(var(--sheet-max-width) * var(--font-scale)), 100vw - 32px)`). Alternativ den QR als Erstes zeigen und Link/Schalter darunter. Optional ein Knopf „Code groß zeigen“, der nur den QR (z. B. `min(80vh, 80vw)`) mit Aufgabentitel zeigt. E2E: 1280 × 720 mit Präsentationsmodus, die QR-`boundingBox` liegt ganz im Inhalt des Sheets.

## Minor

4. **Glossar-Suche: Die Anzahl wird bei fast jedem Tastendruck angesagt.**
   `src/app/GlossaryPage.tsx:53–58`.
   Gemessen beim Tippen von „kondensator“ (150 ms/Taste): 4 Ansagen („30 Begriffe“, „5 Begriffe“, „4 Begriffe“, „3 Begriffe“), beim Löschen 4 und bei „wid“ 3. Die Ansagen kommen gleichzeitig mit dem Tastaturecho und unterbrechen es. Die Projektregel sagt: „Live-Regionen sparsam“. Dass nur die Anzahl und nicht die Liste angesagt wird, ist richtig.
   _Vorschlag:_ Den Text der Status-Region entprellen. Er wird erst gesetzt, wenn 600–800 ms keine Eingabe kam (`useEffect` mit `setTimeout` auf `count`/`q`). Die sichtbare Anzahl darf sofort stimmen: Dafür zwei Elemente nehmen, sichtbar mit `aria-hidden` und die entprellte Region visuell versteckt, oder nur eins, das entprellt wird.

5. **Präsentationsknopf: Der Zustand „ein“ ist nicht zu sehen.**
   `src/app/Toolbar.tsx:39–46`, `src/ui/components/Button.module.css:54–61` (keine Regel für `[aria-pressed='true']`).
   Gemessen: Hintergrund und Farbe sind bei `aria-pressed=false` und `true` gleich (`transparent`, `rgb(0, 102, 204)`), das Symbol ändert sich auch nicht. Auch im Kontrastdesign ist kein Unterschied zu sehen. Man erkennt den Zustand nur an der großen Schrift. Am iPad mit ohnehin großer Darstellung ist das unklar, und Sprachsteuerungs-Nutzer sehen kein Feedback.
   _Vorschlag:_ `.plain[aria-pressed='true'] { background: var(--color-accent-tint); }` (oder `filled`-Variante) und `@media (forced-colors: active) { [aria-pressed='true'] { background: Highlight; color: HighlightText; } }`. Alternativ den Namen wechseln lassen ist hier nicht nötig, `aria-pressed` reicht für Screenreader.

6. **Such- und Link-Feld: Der Rand ist zu schwach (WCAG 1.4.11 Nicht-Text-Kontrast).**
   `src/app/GlossaryPage.module.css:43` und `src/modules/shared/ShareSheet.module.css:38` (`border: 1px solid var(--color-separator)`).
   Gemessen: Rand gegen Feld 1,70 / 1,66 (Glossar L/D) und 1,64 / 1,41 (Link-Feld). Die Feldfläche hebt sich vom Grund kaum ab (weiß auf `#f2f2f7` bzw. `#1c1c1e` auf Schwarz, etwa 1,1–1,2 : 1). Das Glossar-Feld ist nur über Label und Platzhalter als Eingabefeld zu erkennen. Die Lückenfelder benutzen dafür bereits `--color-control-border` (`GapInput.module.css:2`).
   _Vorschlag:_ In beiden Feldern `border: var(--border-width) solid var(--color-control-border)`, im Kontrastdesign `CanvasText` (wie `GapInput.module.css:127`).

7. **Glossar „Potential“: Das Formelzeichen wird als „\varphi“ vorgelesen.**
   `src/modules/shared/speech.ts:17–44` (Regeln für `\tau`, `\eta`, aber nicht für `\varphi`/`\phi`), `src/content/glossary.ts:76`.
   Gemessen: `aria-label="\varphi"` am Formelzeichen. Alle anderen 23 Glossar-Symbole werden verständlich gesprochen („u L“, „f 0“, „R ESR“, „tau“, „eta“, „ü“).
   _Vorschlag:_ In `SYMBOLS` `[/\\varphi|\\phi/g, 'phi']` (vor den allgemeinen Backslash-Regeln). Dazu ein Test in `speech.test.ts`. Gut wäre auch ein Test, der alle `glossary[].symbol` durch `texToSpeech` schickt und prüft, dass kein `\` übrig bleibt.

8. **Präsentationsmodus und Vollbild laufen auseinander; ein Fehler beim Vollbild bleibt in der Werkzeugleiste stumm.**
   `src/app/usePresentation.ts:9–25`, `src/app/fullscreen.ts`.
   Gemessen: Knopf → Vollbild an, `aria-pressed=true`. Vollbild mit Esc verlassen (`document.exitFullscreen()`): Vollbild aus, Knopf weiter `pressed=true`, große Schrift bleibt. Wer das Vollbild zurück will, muss den Knopf zweimal drücken. `fullscreenFailed` ist ein lokaler Zustand je Hook-Instanz: Klappt das Vollbild beim Knopf in der Werkzeugleiste nicht (z. B. iPhone), sieht und hört man nichts. Die Meldung erscheint nur beim Schalter in den Einstellungen.
   _Vorschlag:_ Auf `fullscreenchange`/`webkitfullscreenchange` hören. Endet das Vollbild, entweder den Präsentationsmodus ganz ausschalten oder den Knopf beim nächsten Druck das Vollbild neu anfordern lassen. `fullscreenFailed` in den Store legen und bei einem Fehler eine kurze Meldung in einer Status-Region der Werkzeugleiste ausgeben („Große Schrift ist an. Vollbild klappt hier nicht.“).

## Nit

9. **„Italiano“ ohne `lang="it"`.** `src/app/GlossaryPage.tsx:14`. Die deutsche Stimme liest „Italiano“ mit deutscher Aussprache. Als Einzelwort zulässig (3.1.2), aber leicht zu beheben, z. B. mit einem optionalen `lang` an `SegmentOption`, das auf das `<span>` der Beschriftung gesetzt wird.

10. **Sortierung umschalten: 144–184 ms je Wechsel bei 4× Drosselung.** `src/app/GlossaryPage.tsx:59–60` (Abschnitte mit `key={g.letter}`), `src/ui/components/Formula.tsx:19–23`. Beim Umschalten ändern sich die Buchstaben-Gruppen, alle Abschnitte werden neu eingehängt und jedes Formelzeichen läuft erneut durch `katex.renderToString` (7–8 Long Tasks bis 122 ms). Das passiert selten und wird vom Nutzer ausgelöst, deshalb nur nit. _Vorschlag:_ Einen Cache auf Modulebene in `Formula` (`Map<tex+display, html>`) einführen; das hilft allen Seiten. Oder die Einträge als `memo`-Komponente rendern.

11. **E2E-Abdeckung.** `e2e/teacher.spec.ts`: Fokus zurück auf „Teilen“ nach Escape; Status-Region vor dem Kopieren im Baum (Befund 1); Sortierknopf über seine Beschriftung „Italiano“ ansprechen (Befund 2, Zeile 69 muss dann angepasst werden); QR bei 1280 × 720 im Präsentationsmodus vollständig sichtbar (Befund 3); richtige Antwort im gesperrten Link schaltet den Lösungsweg frei (bisher nur im Unit-Test). Das E2E habe ich nicht selbst ausgeführt: Playwright startet `vite preview` auf 4173, und Vite verweigert eine zweite Vorschau desselben Projekts, solange meine auf 4174 läuft.

## Frame-Zeiten (4× CPU-Drosselung, Chromium headless, 1440 × 900, Build vor `3024c07`)

`requestAnimationFrame`-Abstände während der Eingabe plus 300–800 ms Nachlauf, je Szenario 3 Durchgänge in getrennten Kontexten. 16,7 ms heißt, der Frame wurde gehalten. Eingaben mit echten Tastenereignissen (`keyboard.type`).

| Szenario                                   | Frames (je Lauf) | p50     | p95                    | max             | > 20 ms | Long Tasks / Lauf   |
| ------------------------------------------ | ---------------- | ------- | ---------------------- | --------------- | ------- | ------------------- |
| Leerlauf Glossar (86 Einträge)             | 137 / 137 / 137  | 16,7 ms | 16,8 / 16,8 / 16,7     | 16,8            | 0 %     | 0                   |
| **Tippen „kondensator“ (8 Tasten/s)**      | 147 / 143 / 144  | 16,7 ms | **16,8 / 16,8 / 16,8** | 33,4–66,7       | 1–2 %   | 0 / 0 / 1 (58 ms)   |
| **Tippen „spannungsquelle“ (20 Tasten/s)** | 126 / 126 / 125  | 16,7 ms | **16,7 / 16,7 / 16,8** | 33,3–50,0       | 1–5 %   | 0                   |
| 11 × Backspace (Liste wächst von 3 auf 86) | 120 / 119 / 118  | 16,7 ms | 16,8 / 16,8 / 16,8     | 50,0–66,7       | 2–3 %   | 1 (56–75 ms)        |
| Sortierung Deutsch ↔ Italiano, 4 ×         | 127 / 125 / 126  | 16,7 ms | 16,8 / 16,8 / 16,8     | **150,0–166,7** | 3–5 %   | 7–8 (max 88–122 ms) |

Event Timing (Dauer Taste → nächstes Bild, nur Interaktionen ≥ 16 ms erfasst, 3 Läufe): Tippen und Löschen 16–56 ms (erste Taste 40–56 ms, danach meist 16 ms), Sortieren per Pfeiltaste 144–184 ms.

Bewertung:

- **Glossar-Suche: erfüllt.** p95 16,7–16,8 ms auch bei 20 Tasten/s. `useDeferredValue` hält das Eingabefeld flüssig; die Liste folgt ohne Long Tasks.
- **Sortieren: knapp darüber** (nit 10): seltene, einmalige Neuberechnung mit KaTeX, kein Dauerbetrieb.

Skripte und Ausgaben im Scratchpad unter `lm/`:

- `common.cjs` (Hilfen), `focus.cjs` (`focus.txt`): Sheets per Tastatur, Fokus zurück, Präsentationsknopf, Teilen-Status, Lehrkraft vs. Schüler im gesperrten Link
- `solve.cjs` (`solve.txt`): gesperrter Link mit richtiger Antwort, Lösungsweg, axe
- `gloss.cjs` (`gloss.txt`): Glossar axe L/D, Radios, `lang`, Überschriften, Live-Region beim Tippen, Formel-Sprechtexte
- `contrast.cjs` (`contrast.txt`): Kontraste L/D, Zustand Präsentationsknopf
- `visual.cjs`, `qrdec.cjs` (`visual.txt`, `gloss-*.png`, `ueben-*.png`, `share-*.png`, `qr-*.png`): Reflow, 200 %, Präsentation 1280/1024/iPad, Kontrastdesign, QR-Dekodierung (jsQR + ZXing) und Verkleinerung
- `misc.cjs` (`misc.txt`): QR-Version für Produktions-Links, Vollbild verlassen, Scrollen im Teilen-Fenster per Pfeiltaste
- `frames.cjs` (`frames.txt`, `frames.json`), `inp.cjs` (`inp.txt`): Frame-Messung und Event Timing

## Was gut gelöst ist

| Thema        | Umsetzung                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Sheets       | `<dialog>` mit Fokusfalle, Escape, Hintergrund-Klick; Fokus kehrt zum Auslöser zurück; `aria-haspopup="dialog"` an „Teilen“ ✔               |
| Präsentation | Knopf mit festem Namen und `aria-pressed`, Fokus bleibt beim Umbau der Leiste; nur bei aktivem Lehrermodus sichtbar, Beschreibung sagt es ✔ |
| Sperre       | Kein toter Knopf, sondern Hinweistext; Ansage und Lösungsweg nach richtiger Antwort; Lehrkraft sieht immer alles ✔                          |
| QR-Code      | SVG mit festen Tokens schwarz/weiß, Ruhezone 4 Module, `forced-color-adjust: none`; in allen Zuständen von zwei Decodern gelesen ✔          |
| Link         | Readonly-Feld mit Label, markiert sich beim Fokus; Ersatzweg ohne Zwischenablage mit Anleitung ✔                                            |
| Glossar      | Suche akzent- und ß-tolerant in beiden Sprachen, `lang` je Begriff, saubere Überschriften, Anzahl statt Liste angesagt ✔                    |
| Reflow       | 320 px und 200 % ohne seitliches Scrollen auf allen neuen Seiten ✔                                                                          |
| Frame-Budget | Tippen im Glossar im Budget dank `useDeferredValue` ✔                                                                                       |

## Umsetzung

| Nr. | Schwere | Umsetzung                                                                                                                                                                                                                                                                                  |
| --- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | major   | Status-Region bleibt immer im DOM (leer nur `visually-hidden`); `announce()` leert erst und setzt nach 100 ms, so wird auch ein zweites „Link kopiert.“ angesagt.                                                                                                                          |
| 2   | major   | `ariaLabel` entfernt, Gruppe heißt „Sortieren nach“; Knöpfe „Deutsch“/„Italiano“. Tests angepasst.                                                                                                                                                                                         |
| 3   | major   | QR-Code steht oben im Fenster, Breite `min(100 %, 240 px · Schriftskala, 52 vh)`. Bei 1280 × 720 im Präsentationsmodus 360 px und ganz sichtbar (E2E „Beamer 1280 × 720 …“, `toBeInViewport({ ratio: 1 })`). Dekodiert mit jsQR und ZXing in Light, Dark, Beamer und auf 30 % verkleinert. |
| 4   | minor   | Sichtbare Anzahl sofort, Live-Region erst nach 700 ms Tipp-Pause (Unit-Test mit Fake-Timern).                                                                                                                                                                                              |
| 5   | minor   | Präsentationsknopf `filled`, wenn an; im Kontrastdesign `[aria-pressed='true']` mit Highlight (`Button.module.css`).                                                                                                                                                                       |
| 6   | minor   | Such- und Link-Feld mit `--color-control-border`.                                                                                                                                                                                                                                          |
| 7   | minor   | `speech.ts`: φ/ϕ, ω, ρ, α, λ als „phi“, „omega“ … (Test).                                                                                                                                                                                                                                  |
| 8   | minor   | `useApplySettings` hört auf `fullscreenchange`: Vollbild verlassen beendet den Präsentationsmodus. Klappt Vollbild über den Toolbar-Knopf nicht, sagt eine Status-Region „Große Schrift ist an. Vollbild klappt in diesem Browser nicht.“                                                  |
| 9   | nit     | nicht umgesetzt: `SegmentedControl` kennt kein `lang` je Option; „Italiano“ wird deutsch vorgelesen, bleibt verständlich. Offener Punkt.                                                                                                                                                   |
| 10  | nit     | `Formula` speichert gesetzte Formeln zwischen (bis 500 Einträge): Umsortieren rechnet KaTeX nicht neu.                                                                                                                                                                                     |
| 11  | nit     | E2E ergänzt: Beamer-Test (Befund 3); Befund 2 über die neuen Namen; Lösungsweg nach richtiger Antwort im Unit-Test. Fokus nach Escape deckt der bestehende Sheet-Test ab.                                                                                                                  |
