# Review Phase 6 – „Versuch teilen“ im Entdecken: Barrierefreiheit (accessibility)

Stand: 10. Dezember 2026, Branch `feat/lehrermodus-entdecken`, Commits `b196456`, `a3446cb` (Diff gegen `main`). Gemessen am frisch gebauten `dist/` (`npm run build` auf `a3446cb`), ausgeliefert mit `vite preview --port 4173`. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/modules/shared/DiscoverShare.tsx`, `ShareSheet.tsx` (+ `.module.css`), `presets.ts`, `shareLink.ts`, `ExerciseView.tsx` (+ `.module.css`, neuer Knopf „Sperre aufheben“), `src/app/Toolbar.tsx` (+ `.module.css`), `src/app/ModulePage.tsx`, die Anbindung in allen Discover-Komponenten (`ohm`, `series`, `parallel`, `mixed`, `meter`, `breadboard`, `led`, `capacitor`, `inductor`, `supercap`, `resonance`, `transformer`), Tests `e2e/teacher.spec.ts`, `src/modules/presetRoundtrip.test.tsx`, `src/modules/shared/DiscoverShare.test.tsx`. Mitbetroffen: `src/ui/components/Sheet.tsx`, `IconButton.tsx`, `Button.module.css`.

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Tab-Folge in der Werkzeugleiste, Öffnen mit Enter, Tab/Shift+Tab im Fenster, Schließen mit Escape, „Fertig“ und Klick auf den Hintergrund, Fokus danach
- MutationObserver auf der Statusregion des Fensters (zweimal „Link kopieren“)
- Werkzeugleiste in **allen 12 Modulen** bei 320 × 640, 375 × 667, 768 × 1024, 1024 × 768, 1280 × 720, je normal und im Präsentationsmodus; Vergleich mit „Erklären“ derselben Seite (gleicher Build, aber ohne den neuen Knopf)
- Geteilter Link als Schüler (eigener Kontext ohne Lehrermodus) und als Lehrkraft in derselben Registerkarte (nur der Hash ändert sich)
- `forced-colors: active` (hell/dunkel), Präsentationsmodus 1280 × 720 und 1024 × 768 mit offenem Fenster, 320 px mit offenem Fenster

## Ergebnis: **bedingt freigegeben – 0 × blocker, 2 × major, 3 × minor, 4 × nit**

Das Fenster selbst ist sauber gebaut, weil es das bewährte `ShareSheet` wiederverwendet:

- **Name und Rolle:** Knopf „Versuch teilen“ (`aria-label` = Tooltip), `aria-haspopup="dialog"`; Fenster `dialog` mit Namen „Versuch teilen“; QR `role=img` „QR-Code zum Versuch Ohmsches Gesetz“; Textfeld „Link“ ✔. Im Üben heißt der Knopf weiter „Teilen“ (sichtbarer Text, Fenster „Aufgabe teilen“), im Entdecken gibt es ihn nur in der Werkzeugleiste. Die beiden Namen sind eindeutig und passen jeweils zur Beschriftung (WCAG 2.5.3) ✔.
- **Tastatur und Fokus:** Tab-Folge Reiter „Entdecken“ → „Versuch teilen“ → „Präsentationsmodus“ → „Einstellungen“ → Inhalt ✔. Enter öffnet, Fokus auf „Fertig“; Tab: Link-Feld → „Link kopieren“ → „Fertig“ → Link-Feld (Falle), Shift+Tab zurück ✔. Escape, „Fertig“ und Klick auf den Hintergrund schließen, der Fokus kehrt jedes Mal auf „Versuch teilen“ zurück (Light und Dark) ✔.
- **Statusmeldung:** Die Region `role=status` ist vor dem Kopieren im Baum (`visually-hidden`, `display: block`). Zweimal „Link kopieren“ ergibt die Mutationen „Link kopiert.“ → „“ → „Link kopiert.“, also zwei Ansagen ✔. Damit ist Befund major 1 aus `phase6-lehrermodus-a11y.md` erledigt. Die Meldung verfällt, wenn sich der Link ändert ✔.
- **axe:** 4 Scans (Fenster offen, Entdecken im Lehrermodus, je L/D) **0 Verstöße**; „incomplete“ nur `color-contrast` auf der Seite (Verlauf/Hintergrund, aus früheren Reviews bekannt).
- **Präsentationsmodus, Fenster:** QR 360 px, unterer Rand bei 495 px (1280 × 720) bzw. 499 px (1024 × 768), also ohne Scrollen ganz sichtbar ✔ (Befund major 3 aus dem letzten Review erledigt: QR steht jetzt oben).
- **`forced-colors`:** Der neue Knopf hat wie die anderen Werkzeugknöpfe einen `CanvasText`-Rahmen, der Fokusring ist in beiden Kontrastdesigns deutlich sichtbar; QR bleibt schwarz auf weiß ✔.
- **Reflow im Fenster:** 320 × 640 ohne seitliches Scrollen, QR 240 px ganz sichtbar ✔.

Offen sind zwei major-Befunde: Die Werkzeugleiste wird bei schmalem Fenster durch den vierten Knopf zu eng (im Präsentationsmodus steht der Titel Buchstabe für Buchstabe untereinander), und „Sperre aufheben“ im Üben lässt den Fokus ins Leere fallen.

| Prüfung                  | Ergebnis                                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe                      | 4 Scans L/D, **0 Verstöße**.                                                                                                                                                                 |
| Namen/Rollen             | „Versuch teilen“ (IconButton, Tooltip gleich), `aria-haspopup="dialog"`, Dialogname, QR-Name, Feld „Link“ ✔. Üben: „Teilen“ ✔. Gleiches Symbol für beide → nit 8.                            |
| Tastatur/Fokus           | Öffnen → „Fertig“, Falle, Escape/„Fertig“/Hintergrund → zurück auf „Versuch teilen“ ✔. **„Sperre aufheben“ → Fokus auf `body`** → major 2.                                                   |
| Live-Regionen            | „Link kopiert.“ zweimal angesagt ✔. „Sperre aufheben“ ohne Ansage → major 2.                                                                                                                 |
| Kontrast L / D           | Dialogtext `#5C5C61` / `#AEAEB2` auf Sheet-Hintergrund wie in `phase6-lehrermodus-a11y.md` gemessen (5,96 / 7,69 : 1) ✔; Status 18,8 / 17,0 ✔.                                               |
| `forced-colors: active`  | Knopf mit Rahmen, Fokusring sichtbar, QR schwarz/weiß ✔.                                                                                                                                     |
| Werkzeugleiste 1024/1280 | Normal 63 px, Präsentation 137 px hoch, Titel einzeilig (außer „Gemischte Schaltungen“/„Messtechnik / Multimeter“ bei 1024 normal: 2 Zeilen wie vorher) ✔. Kein seitliches Scrollen ✔.       |
| Werkzeugleiste 320/375   | Kein seitliches Scrollen ✔, aber **Titel 72 px breit, 3–4 Zeilen, Leiste bis 159 px**; **Präsentation 320 px: Titel 6 px breit, 10–22 Zeilen, Leiste 533–797 px hoch** → major 1.            |
| Touch-Ziele              | Neuer Knopf 44 × 44, Präsentation 66 × 66 ✔. Seitenleisten-Knopf wird in der Präsentation ≤ 375 px auf 44 × 66 gestaucht (noch ≥ 44) → Teil von major 1.                                     |
| Fenster Präsentation     | QR 360 px ganz sichtbar bei 1280 × 720 und 1024 × 768 ✔.                                                                                                                                     |
| Geteilter Link (Schüler) | Neue Registerkarte: Reiter „Entdecken“ `aria-selected=true`, Regler mit Werten aus dem Link, Titel „Ohmsches Gesetz – ElektroLab“ ✔. Kein Hinweis, dass die Werte vorgegeben sind → minor 5. |
| Link in derselben Karte  | **Ansicht wechselt nicht, Werte werden nicht übernommen**, Üben hängt `t`/`seed` an den Entdecken-Link → minor 4.                                                                            |
| Momentaufnahme           | **Vor dem Laden des Moduls** ergibt „Versuch teilen“ einen Link ohne Werte → minor 3.                                                                                                        |

## Major

1. **Werkzeugleiste: Der vierte Knopf drückt den Seitentitel zusammen, im Präsentationsmodus bei schmalem Fenster bis zur Unlesbarkeit (WCAG 1.4.10 Reflow, 1.4.4).**
   `src/app/Toolbar.module.css:6–7` (`grid-template-columns: minmax(0, 1fr) auto`), `:42–48` (`.trailing` ohne Umbruch), `:57–78` (schmale Breite/Präsentation: nur der Mittelteil bekommt eine eigene Zeile), `src/app/Toolbar.tsx:41`, `src/app/ModulePage.tsx:46–50`.
   Die rechte Spalte ist `auto` und bricht nicht um; die Titelspalte darf bis 0 schrumpfen. Mit „Versuch teilen“ hat die rechte Spalte im Lehrermodus drei Knöpfe (normal 3 × 44 + 2 × 8 = 148 px, Präsentation 3 × 66 + 2 × 12 ≈ 214 px). Gemessen in allen 12 Modulen, Vergleich mit „Erklären“ derselben Seite (ohne den neuen Knopf):

   | Fenster              | Leiste Entdecken | Leiste Erklären | Titelbreite Entdecken / Erklären | Zeilen Titel (Entdecken)     |
   | -------------------- | ---------------- | --------------- | -------------------------------- | ---------------------------- |
   | 320 × 640            | 115–159 px       | 115 px          | 72 / 124 px                      | 2–4                          |
   | 375 × 667            | 115 px           | 115 px          | 127 / 150–179 px                 | 1–2                          |
   | **320 × 640, Präs.** | **170–797 px**   | 137–236 px      | **6 / 48–80 px**                 | **3–22 (1 Buchstabe/Zeile)** |
   | 375 × 667, Präs.     | 137–302 px       | 137–170 px      | 44–61 / 48–135 px                | 2–7                          |
   | 768 bis 1280, beide  | 63 / 137 px      | gleich          | gleich                           | 1–2 (wie vorher)             |

   Im Präsentationsmodus bei 320 px steht „Ohmsches Gesetz“ als 14 Zeilen zu je einem Buchstaben untereinander, „Messtechnik / Multimeter“ als 22 Zeilen; die Leiste ist dann 797 px hoch, also höher als das Fenster (640 px). Weil sie `position: sticky` ist, bleiben ihr unterer Teil mit dem Ansicht-Umschalter und der Seiteninhalt darunter beim Scrollen verdeckt. Auch ohne Präsentationsmodus belegt die Leiste bei 320 px bis zu einem Viertel der Höhe, und sie springt beim Wechsel Entdecken ↔ Erklären um 22–44 px, weil der Knopf kommt und geht. 320 CSS-px entsprechen 400 % Zoom bei 1280 px; der Präsentationsmodus selbst ist für den Beamer gedacht, aber auch eine Lehrkraft mit Sehbehinderung kann ihn zusammen mit Zoom benutzen. Bei 768–1280 px ist alles in Ordnung.
   _Vorschlag:_ Dem Titel eine Mindestbreite geben und die Knöpfe bei Bedarf umbrechen lassen, z. B. `grid-template-columns: minmax(min(10ch, 100%), 1fr) auto` und `.trailing { flex-wrap: wrap; }`. Robuster: unter etwa 480 px (im Präsentationsmodus unter 720 px, analog zu `:root[data-presentation] .hasCenter`) die Knöpfe in eine eigene Zeile legen, z. B. `grid-template-areas: 'leading leading' 'center trailing'` oder `'leading' 'trailing' 'center'`. Zusätzlich die Leiste bei sehr niedrigen Fenstern nicht kleben lassen (`@media (max-height: 500px) { .toolbar { position: static; } }`). Alternativ „Versuch teilen“ bei schmaler Breite in den Inhalt verlegen (z. B. neben die Versuchsaufgaben). E2E: in `teacher.spec.ts` bei 320 × 640 mit Präsentationsmodus die Höhe der Leiste (< 50 % der Fensterhöhe) und die Breite der `h1` (≥ 8 ch) prüfen.

2. **„Sperre aufheben“: Der Fokus fällt auf `body`, und es gibt keine Rückmeldung (WCAG 2.4.3 Fokusreihenfolge, 4.1.3 Statusmeldungen).**
   `src/modules/shared/ExerciseView.tsx:392–401` (Knopf nur bei `!canShowSolution && teacher`), `:190` (`onUnlock` entfernt `loesung` aus der Adresse), `:378–387` („Lösung zeigen“ erscheint erst danach).
   Gemessen an `#/ohm?t=ohm-strom&seed=123&loesung=aus` im Lehrermodus: Fokus auf „Sperre aufheben“, Enter → der Knopf verschwindet, `document.activeElement` ist `body`; keine Live-Region ändert sich. Wer mit Tastatur oder Screenreader arbeitet, steht danach am Seitenanfang und erfährt nicht, dass die Sperre weg ist und „Lösung zeigen“ jetzt da ist. Der neue Knopf liegt im Diff dieses Branches, deshalb gehört er in dieses Review.
   _Vorschlag:_ Nach dem Aufheben den Fokus auf „Lösung zeigen“ setzen (Ref am Knopf, `useEffect` beim Wechsel `locked: true → false`) und über die vorhandene Statusregion (`announcement`, `:404–406`) kurz ansagen: „Sperre aufgehoben. Der Lösungsweg ist jetzt frei.“ E2E: nach Enter auf „Sperre aufheben“ `expect(page.getByRole('button', { name: 'Lösung zeigen' })).toBeFocused()`.

## Minor

3. **„Versuch teilen“ ist schon bedienbar, bevor das Modul geladen ist; dann fehlen alle Werte im Link.**
   `src/modules/shared/DiscoverShare.tsx:27` (`Object.fromEntries(registry)` beim Klick), `src/app/ModulePage.tsx:46–50` (Knopf außerhalb von `Suspense`), `:70–72`.
   Gemessen: Seite `#/ohm` aufrufen und sofort „Versuch teilen“ wählen → Link `…#/ohm?ansicht=entdecken` ohne `u`/`r`, Text „Die Regler starten bei den Grundwerten.“ Das trifft vor allem Tastatur- und Screenreader-Nutzer, die direkt nach dem Seitenwechsel zur Werkzeugleiste springen, und langsame Geräte (Chromebook). Der Text ist zwar ehrlich, aber die Lehrkraft erwartet ihre Werte und merkt den Unterschied nur, wenn sie den Text genau liest.
   _Vorschlag:_ Den Knopf erst anzeigen (oder `disabled` mit Hinweis „Modul wird geladen …“), wenn sich mindestens ein Regler angemeldet hat, z. B. mit einem kleinen Zähler-State im Register, oder `DiscoverShare` innerhalb der `Suspense`-Grenze über ein Portal in die Leiste rendern. Der Fall „0 Werte“ kommt in den 12 Modulen sonst nie vor.

4. **Link in derselben Registerkarte geöffnet: Ansicht und Reglerwerte ändern sich nicht (WCAG 3.2 Vorhersehbarkeit).**
   `src/app/ModulePage.tsx:35–40` (Effekt hängt nur an `module.id`), `src/modules/shared/presets.ts:107–116` (Startwert nur beim ersten Rendern), `src/modules/shared/shareLink.ts:30–31`.
   Gemessen auf `#/ohm` (Lehrkraft prüft ihren Link, indem sie ihn in die Adresszeile derselben Karte einfügt):
   - aus „Üben“: die Ansicht bleibt „Üben“, und das Üben hängt `t`/`seed` an → `#/ohm?ansicht=entdecken&r=470&u=5&t=ohm-strom&seed=3016`;
   - aus „Entdecken“: der Regler bleibt auf dem alten Wert (U = 5 statt 3 V), obwohl die Adresse `u=3` enthält.
     Es passiert also sichtbar nichts, und es gibt keine Meldung. Zwei Folgefehler: `ansicht=entdecken` bleibt in der Adresse stehen. Wechselt ein Schüler danach ins Üben und lädt neu, landet er wieder im Entdecken (Vorrang von `VIEW_PARAM` vor `t`/`seed`). Und wer Regler verstellt und kurz nach „Erklären“ und zurück wechselt, bekommt wieder die Link-Werte statt der eigenen (gemessen: Home auf U, Erklären, Entdecken → U = 3 statt 0).
     _Vorschlag:_ Den Effekt auch auf `query[VIEW_PARAM]` reagieren lassen und die Discover-Komponente bei neuem Link neu aufbauen (z. B. `key` aus den Preset-Parametern). Nach dem Übernehmen `ansicht` (und die Reglerwerte) per `replaceState` aus der Adresse entfernen, damit späteres Neuladen und der Wechsel der Ansichten vorhersehbar bleiben.

5. **Schüler erfahren nicht, dass die Reglerstellungen vorgegeben sind.**
   `src/app/ModulePage.tsx:35–40`, Discover-Komponenten (z. B. `src/modules/ohm/OhmDiscover.tsx:34–35`).
   Beim Öffnen in einer neuen Karte ist „Entdecken“ ohnehin die Standardansicht. Für Screenreader gibt es also keinen verwirrenden Wechsel, das ist gut. Der Fokus liegt wie auf jeder Seite auf `body`. Es fehlt aber jeder Hinweis, dass die Lehrkraft die Werte eingestellt hat. Dazu kommt: Startet der Link in einem Warnzustand (gemessen: `u=24&r=470` → „Achtung: zu viel Leistung …“), steht die Warnung schon beim Laden in der Live-Region und wird deshalb nicht angesagt. Blinde Schüler hören sie erst, wenn sie die Seite durchlesen.
   _Vorschlag:_ Bei `ansicht=entdecken` mit Werten einmal oben im Entdecken einen kurzen Hinweis zeigen (Callout, kein Live), z. B. „Deine Lehrkraft hat die Regler eingestellt. Du kannst sie verändern.“ Warnungen, die beim Laden schon gelten, sind dann im Lesefluss direkt darunter gut zu finden. Ansagen beim Laden würde ich nicht einbauen.

## Nit

6. **Das Fenster zeigt nicht, welche Werte geteilt werden.**
   `src/modules/shared/DiscoverShare.tsx:36–48`, `:34`.
   „… mit denselben Reglerstellungen wie bei dir gerade.“ Die Werte selbst stehen nur im Link-Feld, und das ist bei 1280 px nach `…#/ohm?ansicht=en` abgeschnitten. Wer mit Screenreader prüft, was geteilt wird, muss den ganzen Link vorlesen lassen. Der QR-Name im Üben nennt die Aufgabennummer, hier nur das Modul.
   _Vorschlag:_ Die Werte mit Formelzeichen aufzählen, wo es billig geht (z. B. „U = 24 V, R = 10 Ω“), oder wenigstens die Anzahl („2 Regler“). „wie bei dir gerade“ → „wie bei dir jetzt“. Die Texte richten sich an die Lehrkraft, du-Form und Länge passen.

7. **Testlücken.**
   `e2e/teacher.spec.ts:51–80`, `src/modules/shared/DiscoverShare.test.tsx`.
   Der neue E2E prüft Link und Werte, aber nicht: axe mit offenem „Versuch teilen“-Fenster, Fokus zurück auf den Knopf nach Escape, Fokus nach „Sperre aufheben“ (major 2), Höhe der Werkzeugleiste bei 320 px im Präsentationsmodus (major 1).
   _Vorschlag:_ Je eine Zeile ergänzen; der `axe()`-Helfer steht in der Datei schon bereit.

8. **Gleiches Symbol, verschiedene Orte.**
   `src/modules/shared/DiscoverShare.tsx:23–28`, `src/modules/shared/ExerciseView.tsx:285–292`.
   Beide Knöpfe nutzen `ShareIcon`. Im Üben sitzt „Teilen“ als Textknopf in der Aufgabenkarte, im Entdecken „Versuch teilen“ nur als Symbol in der Werkzeugleiste. Die Namen sind eindeutig und richtig, das passt. Auf dem iPad gibt es aber keinen Tooltip; wer mit Sprachsteuerung arbeitet, muss den Namen „Versuch teilen“ erraten (iOS-Sprachsteuerung blendet ihn bei „Namen anzeigen“ ein, Windows-Sprachzugriff nicht ohne Weiteres). Wer im Üben oben in der Leiste nach „Teilen“ sucht, findet dort nichts.
   _Vorschlag:_ Kein Muss. Für die Symmetrie könnte der Üben-Knopf sichtbar „Aufgabe teilen“ heißen (dann passt er zum Fenstertitel), und in der Leiste darf „Versuch teilen“ ab 1024 px gern sichtbaren Text bekommen.

9. **Nebenbefund (nicht aus diesem Branch): Ansicht-Reiter im Präsentationsmodus abgeschnitten.**
   `src/ui/components/SegmentedControl` (Variante `tabs`), `src/app/Toolbar.module.css:57–78`.
   Bei 320 und 375 px im Präsentationsmodus steht „tdeck“, „rkläre“ bzw. „ntdecke“, „Erklärer“ (auch in „Erklären“, also unabhängig vom neuen Knopf). Bildschirmfotos im Scratchpad.
   _Vorschlag:_ Separat als `fix/` aufnehmen: Reiter dürfen umbrechen oder die Schrift im Reiter wird bei schmaler Breite nicht mitskaliert.

## Umsetzung

| Nr. | Schwere | Umsetzung                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | major   | `Toolbar.module.css`: Titelspalte mit Mindestbreite `min(8em, 45 %)`, Knöpfe rechts brechen um (`flex-wrap`). Im Präsentationsmodus klebt die Leiste unter 600 px Breite oder 500 px Höhe nicht mehr. Messtechnik bei 320 px im Präsentationsmodus: Titel nach Wörtern umbrochen, Leiste 165 px statt 533–797 px. E2E „Präsentationsmodus bei 320 px …“ (Titelbreite, kein seitliches Scrollen, Touch-Ziele ≥ 44 px, Leiste scrollt mit). |
| 2   | major   | Nach „Sperre aufheben“ Fokus auf „Lösung zeigen“, Ansage „Sperre aufgehoben. …“ über die Status-Region. Unit-Test und E2E (`toBeFocused`). Auch im eigenen Fix-PR `fix/loesung-sperre`.                                                                                                                                                                                                                                                   |
| 3   | minor   | nicht geändert: Vor dem Laden ist das Register leer, das Fenster sagt dann ehrlich „Die Regler starten bei den Grundwerten“. Das Laden dauert Sekundenbruchteile (Modul im Cache der PWA).                                                                                                                                                                                                                                                |
| 4   | minor   | `ModulePage` übernimmt die Link-Werte beim Rendern (auch bei reiner Hash-Änderung im selben Tab), hängt das Modul neu ein (`key`), zeigt Entdecken und räumt die Adresse auf (`#/ohm`). Üben hängt so nichts mehr an den Link, Neuladen startet normal. Beim Verlassen von Entdecken verfallen die Link-Werte. E2E deckt alle drei Fälle ab.                                                                                              |
| 5   | minor   | Hinweis „Von deiner Lehrkraft eingestellt“ (Callout) über dem Versuch, solange die Link-Werte gelten. Eine schon beim Laden sichtbare Warnung steht weiter im Text (Callout), wird aber wie bisher nicht zusätzlich angesagt.                                                                                                                                                                                                             |
| 6   | nit     | „gerade“ → „jetzt“. Werte-Liste im Fenster nicht umgesetzt: Der Link ist vollständig im Feld lesbar (markiert sich beim Fokus).                                                                                                                                                                                                                                                                                                           |
| 7   | nit     | E2E ergänzt: axe mit offenem Fenster „Versuch teilen“ und Schüleransicht mit Hinweis (Light/Dark), Fokus-Rückgabe, „Sperre aufheben“, Leiste bei 320 px im Präsentationsmodus.                                                                                                                                                                                                                                                            |
| 8   | nit     | nicht geändert: Name steht als `title` (Tooltip) und `aria-label` am Knopf; Sprachsteuerung „Versuch teilen“ bzw. „Teilen“ funktioniert mit dem sichtbaren bzw. gesprochenen Namen.                                                                                                                                                                                                                                                       |
| 9   | nit     | nicht aus diesem Branch, offen im PLAN: Ansicht-Reiter im Präsentationsmodus bei 320/375 px abgeschnitten.                                                                                                                                                                                                                                                                                                                                |
