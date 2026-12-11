# Review Phase 6 – Lehrercode und verpackte Aufgaben-Links: Barrierefreiheit (accessibility)

Stand: 11. Dezember 2026, Branch `feat/lehrercode`, Commit `b683aad` (Diff gegen `main`). Gemessen am frisch gebauten `dist/` (`LEHRERCODE=e2e-lehrercode npm run build`), ausgeliefert mit `vite preview --port 4174`. Ich habe nur geprüft und keinen Produktcode geändert.

Geprüft: `src/app/TeacherSettings.tsx` (neu), `src/app/SettingsSheet.tsx` / `.module.css` (Styles `codeForm`, `codeTitle`, `codeInput`, `codeActions`, `codeMessage`), `src/modules/shared/ExerciseView.tsx` (+ `.module.css`, Callout „Link unvollständig“), `src/store/teacher.ts`, `src/store/settings.ts`, Tests `src/app/TeacherSettings.test.tsx`, `e2e/teacher.spec.ts`. Mitbetroffen: `src/ui/components/Sheet.tsx`, `Toggle.tsx`, `Button.module.css`, `Callout.tsx`, `src/ui/tokens.css`.

Werkzeuge:

- Playwright/Chromium headless, `@axe-core/playwright` (wcag2a/aa, wcag21a/aa)
- Tastaturdurchlauf per Skript: Schalter „Lehrermodus“ mit Leertaste, Fokus danach, Tab-Folge im Formular, Absenden mit Enter, „Abbrechen“ und „Lehrermodus auf diesem Gerät abmelden“ mit Enter, Escape im Codefeld, jeweils `document.activeElement` danach
- MutationObserver auf der Statusregion (zwei falsche Codes hintereinander, Sperre nach fünf Versuchen)
- Light/Dark, `forced-colors: active` (hell/dunkel), 320 × 640 und 1024 × 768
- Aufgaben-Link mit verändertem Token (`#/ohm?a=AAAAkaputt`) als Schüler, Light/Dark

## Ergebnis: **nicht freigegeben – 1 × blockierend, 4 × sollte, 6 × kann**

Was gut ist:

- **Name und Rolle:** Formular `form` mit Namen „Lehrercode eingeben“ (`aria-labelledby`), Feld `textbox "Lehrercode"` über echtes `<label>`, Statusregion `role=status` ist von Anfang an im Baum (`visually-hidden`) ✔.
- **Fokus beim Öffnen:** Leertaste auf dem Schalter → Fokus im Codefeld ✔. Tab-Folge Feld → „Freischalten“ (wenn aktiv) → „Abbrechen“ → nächster Schalter ✔.
- **Enter sendet ab:** echtes `<form onSubmit>`, `type="submit"` am Knopf ✔. Nach falschem Code bleibt der Fokus im Feld, das Feld wird geleert ✔.
- **Touch-Ziele:** Feld 44 px hoch, „Freischalten“ 135 × 44, „Abbrechen“ 125 × 44, „Abmelden“ 374 × 44 ✔. 320 px: kein seitliches Scrollen im Fenster ✔.
- **Schrift im Feld:** 17 px (`font: inherit`), also kein Auto-Zoom auf dem iPad ✔.
- **Kontrast:** nur Tokens; Feldrahmen `--color-control-border` (`#7C7C80` / `#8E8E93`) erfüllt 3 : 1 gegen die Gruppenfläche; Meldung in `--color-label` ✔.
- **`forced-colors`:** Feldrahmen `ButtonText`, Fokusring `Highlight`, gesperrter Knopf in `GrayText` ✔ (Bildschirmfotos im Scratchpad).
- **axe:** 6 Scans (Formular offen, nach Fehler, nach Freischalten, je L/D) und 2 Scans kaputter Link (L/D): **0 Verstöße**.
- **Callout „Link unvollständig“:** `role=note`, Name „Link unvollständig (Achtung)“, Icon + Text, wird beim Laden nicht angesagt (richtig: statischer Hinweis, steht oben im Lesefluss), verschwindet nach „Neue Werte“ ✔. Text in du-Form, kurz, nennt Ursache und nächsten Schritt ✔.

| Prüfung                 | Ergebnis                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| axe                     | 8 Scans L/D, **0 Verstöße**.                                                                                                         |
| Fokus beim Öffnen       | Codefeld ✔.                                                                                                                          |
| Fokus danach            | **Freischalten, Abbrechen, Abmelden → jeweils `body`** → blockierend 1.                                                              |
| Live-Region             | Erste Meldung ✔; **zweiter falscher Code und wiederholte Sperr-Meldung werden nicht angesagt** (1 Mutation für 2 Fehler) → sollte 2. |
| Fehlerkennzeichnung     | `aria-describedby` ✔, **kein `aria-invalid`**, Meldung veraltet beim nächsten Öffnen → sollte 3.                                     |
| Touch-Ziele             | alle ≥ 44 px ✔.                                                                                                                      |
| `forced-colors`         | ✔. Trennlinie unter „Lehrermodus“ fehlt teilweise → sollte 4.                                                                        |
| Escape im Codefeld      | **schließt das ganze Einstellungsfenster** → kann 6.                                                                                 |
| Kaputter Link (Schüler) | Callout ✔, aber **„Lösung zeigen“ ist frei** → sollte 5.                                                                             |

## Blockierend

1. **Fokus fällt nach „Freischalten“, „Abbrechen“ und „Abmelden“ auf `body` (WCAG 2.4.3 Fokusreihenfolge).**
   `src/app/TeacherSettings.tsx:60–66` (Erfolg: `setAsking(false)` entfernt das Formular samt fokussiertem Feld), `:118–127` („Abbrechen“ entfernt sich selbst), `:135–150` („Abmelden“: `lockTeacher()` macht `unlocked` falsch, der Knopf verschwindet).
   Gemessen (Light und Dark, jeweils mit Tastatur ausgelöst): nach Enter mit richtigem Code, nach Enter auf „Abbrechen“ und nach Enter auf „Lehrermodus auf diesem Gerät abmelden“ ist `document.activeElement` jedes Mal `body`, obwohl das modale Einstellungsfenster offen bleibt. Ein Screenreader steht danach außerhalb des Kontexts; der nächste Tab landet zufällig auf dem ersten Element im Fenster. Gleiches Muster wie major 2 in `phase6-versuch-teilen-a11y.md` („Sperre aufheben“), dort schon behoben.
   _Vorschlag:_ In allen drei Fällen den Fokus auf den Schalter „Lehrermodus“ zurücksetzen. `Toggle` bekommt dafür eine `ref` für den `<button role="switch">` (oder eine `id`-Prop), dann z. B. `requestAnimationFrame(() => switchRef.current?.focus())` nach `setAsking(false)` bzw. nach `lockTeacher()`. Der Schalter sagt dann von selbst „Lehrermodus, Schalter, an/aus“, zusammen mit der Statusmeldung ist der Zustand klar. Unit-Test: `expect(screen.getByRole('switch', { name: 'Lehrermodus' })).toHaveFocus()` nach Freischalten, Abbrechen und Abmelden; E2E in `enableTeacher` ebenso.

## Sollte

2. **Gleicher Meldungstext wird kein zweites Mal angesagt (WCAG 4.1.3 Statusmeldungen).**
   `src/app/TeacherSettings.tsx:53–56`, `:72–78`.
   Zwei falsche Codes hintereinander: Der MutationObserver sieht nur **eine** Änderung („Der Code stimmt nicht. Versuch es noch einmal.“), weil React denselben Text nicht neu schreibt. Wer nicht sieht, drückt Enter und hört beim zweiten Mal nichts – war die Eingabe überhaupt abgeschickt? Dasselbe gilt in der Sperrzeit: Jedes weitere Absenden setzt den identischen Text „Zu viele Versuche …“, es kommt keine Ansage. Nach 30 s erfährt man nicht, dass es wieder geht.
   _Vorschlag:_ Die Meldung jedes Mal unterscheidbar machen, das hilft auch Sehenden: „Der Code stimmt nicht. Du hast noch 3 Versuche.“ bzw. in der Sperre „Zu viele Versuche. Warte noch 24 Sekunden.“ (Restzeit aus `pausedUntil` beim Absenden berechnen, **nicht** jede Sekunde ansagen). Alternativ vor dem Setzen kurz leeren (`setMessage('')`, dann im nächsten Frame der Text), wie bei „Link kopiert.“ im `ShareSheet`. Den Knopf „Freischalten“ in der Sperrzeit nicht deaktivieren, sonst geht der Fokus verloren.

3. **Fehlerzustand fehlt am Feld, Beschreibung kann veraltet sein (WCAG 3.3.1, 4.1.2).**
   `src/app/TeacherSettings.tsx:102–113`, `:42–46`, `:131–134`.
   - Das Feld bekommt nach falschem Code kein `aria-invalid="true"` (gemessen: Attribut fehlt). Screenreader sagen beim erneuten Betreten nicht „ungültig“.
   - `aria-describedby` zeigt immer auf die Statusregion, auch wenn dort eine **alte** Meldung steht: Nach „Abmelden“ bleibt „Lehrermodus auf diesem Gerät abgemeldet. Beim nächsten Einschalten …“ stehen; schaltet man wieder ein, liest der Screenreader diesen Text als Beschreibung des Codefelds vor. `toggle()` leert die Meldung beim Öffnen nicht.
   - Die Meldung steht optisch unter den Knöpfen und außerhalb des Formulars, also nicht beim Feld.
     _Vorschlag:_ Einen Zustand `error` (boolean) führen: `aria-invalid={error || undefined}`, `aria-describedby` nur setzen, wenn eine Fehlermeldung steht. Beim Öffnen (`setAsking(true)`) `setMessage('')` und `error=false`; beim Tippen `error` zurücksetzen. Die Meldung optisch direkt unter das Feld legen (die Statusregion kann bleiben, wo sie ist, oder ins Formular wandern – dann aber nur, wenn sie vor dem ersten Fehler schon im DOM ist).

4. **Trennlinie zwischen „Lehrermodus“ und „Sparmodus“ fehlt (WCAG 1.3.1, Optik; in `forced-colors` besonders auffällig).**
   `src/app/TeacherSettings.tsx:131–134`, `src/app/SettingsSheet.module.css:48` (`.row + .row`).
   Die Statusregion `<p>` steht immer zwischen dem Lehrermodus-Schalter und dem nächsten `.row`. Dadurch greift `.row + .row` für „Sparmodus“ nicht mehr: gemessen `border-top: 0px` bei „Sparmodus“, solange „Abmelden“ nicht sichtbar ist (also im Normalfall und immer bei Schülern). Auf `main` hatte jede Zeile ihre Linie. Die Gruppe wirkt dadurch, als gehöre „Sparmodus“ noch zum Lehrermodus.
   _Vorschlag:_ `TeacherSettings` in einen eigenen Container mit `className={styles.row}` packen (Schalter, Formular, Status und Abmelden darin) und innen mit `gap` arbeiten; oder die Regel auf `.row + :not(.row) + .row` erweitern. Die doppelte Linie (`.codeForm` hat selbst `border-top`) dabei prüfen.

5. **Veränderter, gesperrter Link gibt die Lösung frei (Nebenbefund, betrifft den Zweck des Callouts).**
   `src/modules/shared/ExerciseView.tsx:116–123`, `:170–175`.
   Gemessen an `#/ohm?a=AAAAkaputt` ohne Lehrermodus: Callout „Link unvollständig“ erscheint ✔, aber „Lösung zeigen“ ist da (Text „sobald alles richtig ist“ fehlt). Ein Schüler kann also die Sperre umgehen, indem er ein Zeichen im Link ändert. Der Kommentar im E2E („Hinweis statt freier Lösung“, `e2e/teacher.spec.ts:58`) erwartet das Gegenteil, prüft es aber nicht. Kein Barrierefreiheitsfehler, aber der Callout-Text verspricht implizit eine Ersatzaufgabe „wie gehabt“.
   _Vorschlag:_ Bei `brokenLink` die Lösung sperren (`locked = … || brokenLink`), so wie die Lehrkraft es vermutlich wollte. Dann im Callout ergänzen: „Den Lösungsweg siehst du, sobald alles richtig ist.“ E2E: `await expect(student.getByRole('button', { name: 'Lösung zeigen' })).toHaveCount(0)` nach dem veränderten Link. Bitte vom Fachreviewer bestätigen lassen.

## Kann

6. **Escape im Codefeld schließt das ganze Einstellungsfenster.**
   `src/app/TeacherSettings.tsx:91`, `src/ui/components/Sheet.tsx:49–55`.
   Gemessen: Escape im Feld → Fenster zu. Erwartet wird bei einem eingebetteten Formular eher „Abbrechen“.
   _Vorschlag:_ `onKeyDown` am Formular: bei `Escape` `e.stopPropagation()`, Formular schließen, Fokus auf den Schalter (wie Befund 1). Zweites Escape schließt dann das Fenster.

7. **`autocomplete="off"` – vertretbar, aber bewusst entscheiden.**
   `src/app/TeacherSettings.tsx:107`.
   Chromium und Safari ignorieren `off` bei `type="password"` für das Speichern-Angebot teilweise. Für Lehrkräfte mit Lese-/Merkschwierigkeiten ist ein Passwort-Manager hilfreich (WCAG 2.2 SC 3.3.8, nicht AA-Pflicht in 2.1); auf geteilten Klassenzimmer-PCs mit einem gemeinsamen Windows-Konto wäre ein gespeicherter Code aber für Schüler abrufbar. Einfügen ist erlaubt ✔ (kein `onPaste`-Block), damit ist das Wichtigste erfüllt.
   _Vorschlag:_ `off` behalten und in einem Kommentar begründen (geteilte Geräte). Wer den Passwort-Manager erlauben will: `autoComplete="current-password"` plus verstecktes Feld `<input type="text" autoComplete="username" value="ElektroLab Lehrkraft" hidden readOnly>`, damit der Eintrag einen sinnvollen Namen bekommt. Ich würde bei `off` bleiben.

8. **Sichtbare Beschriftung und Feldname fallen auseinander (WCAG 2.5.3, knapp erfüllt).**
   `src/app/TeacherSettings.tsx:92–101`.
   Sichtbar steht „Lehrercode eingeben“ als `<p>`, das eigentliche `<label>` „Lehrercode“ ist versteckt. Der Name ist im sichtbaren Text enthalten, Sprachsteuerung funktioniert also. Trotzdem doppelt: Screenreader lesen „Lehrercode eingeben“ (Formular), „Lehrercode eingeben“ (Absatz), „Lehrercode“ (Label), „Lehrercode, Passwort“ (Feld).
   _Vorschlag:_ Die Überschrift zum sichtbaren `<label htmlFor>` machen („Lehrercode“) und das versteckte Label streichen; die Erklärung per `aria-describedby` ans Feld hängen. Das Formular braucht dann keinen eigenen Namen (`aria-labelledby` weg), oder es heißt kurz „Lehrermodus freischalten“.

9. **Hinweis zum Abmelden ist nicht mit dem Knopf verbunden.**
   `src/app/TeacherSettings.tsx:137–148`.
   „Für fremde Geräte, zum Beispiel im Klassenzimmer.“ steht nach dem Knopf und wird beim Tabben nicht vorgelesen.
   _Vorschlag:_ `aria-describedby` auf die Notiz (`id={`${id}-logout-note`}`). Text der Meldung präzisieren: „Beim nächsten Einschalten fragt **es** wieder …“ → „… fragt ElektroLab wieder nach dem Code.“

10. **Schalter verrät nicht, dass er ein Formular öffnet.**
    `src/app/TeacherSettings.tsx:83–89`, `src/ui/components/Toggle.tsx`.
    Leertaste auf „Lehrermodus“ schaltet ihn **nicht** ein (bleibt `aria-checked=false`), sondern öffnet das Formular. Durch den Fokussprung ins Feld ist das für Screenreader verständlich; ein Sehender mit Tastatur sieht den Schalter aus bleiben.
    _Vorschlag:_ Kein Muss. Wenn `withCode && !unlocked`, die Beschreibung des Schalters um „Beim ersten Mal fragt ElektroLab nach dem Lehrercode.“ ergänzen.

11. **Kleinigkeiten in CSS und Tests.**
    `src/app/SettingsSheet.module.css:76` (`border: 1px solid …` statt `var(--border-width)`), `src/app/TeacherSettings.test.tsx:36–96`, `e2e/teacher.spec.ts:14–26`.
    Feste `1px` statt Token (Projektregel „nur Tokens“). Tests prüfen Fokus nach Freischalten/Abbrechen/Abmelden, `aria-invalid` und die zweite Ansage nicht; axe läuft nicht mit offenem Codeformular.
    _Vorschlag:_ Token verwenden; in `TeacherSettings.test.tsx` je eine Fokus-Erwartung (Befund 1) und `aria-invalid` (Befund 3); in `teacher.spec.ts` einen axe-Scan direkt nach dem Öffnen des Formulars (`enableTeacher` vor `fill`).

Bildschirmfotos und Skripte: `/tmp/claude-0/-home-user/4c52a26a-c1f9-5544-a0ed-ed63d898b189/scratchpad/a11y/` (`fehler-light.png`, `fehler-dark.png`, `erfolg-*.png`, `forced-*.png`, `320.png`, `kaputt-*.png`, `check.mjs`, `broken.mjs`).

## Umsetzung

| Nr. | Schwere     | Umsetzung                                                                                                                                                                                                                                                                                |
| --- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | blockierend | `Toggle` nimmt eine `ref`. Nach Freischalten, Abbrechen, Escape und Abmelden geht der Fokus auf den Schalter „Lehrermodus“. Unit-Tests und E2E (`toBeFocused`).                                                                                                                          |
| 2   | sollte      | Meldungen unterscheiden sich jetzt: „Der Code stimmt nicht. Du hast noch 4 Versuche.“, während der Pause „Zu viele Versuche. Warte noch 24 Sekunden.“ Unit-Test für die Restzeit.                                                                                                        |
| 3   | sollte      | `aria-invalid="true"` bei Fehler, sichtbare Fehlermeldung direkt unter dem Feld, `aria-describedby` zeigt nur auf Fehler + Hinweis im offenen Formular (nicht mehr auf die alte Status-Meldung). Die Status-Region bleibt für die Ansage, ist bei offenem Formular nur für Screenreader. |
| 4   | sollte      | `TeacherSettings` ist eine einzige `.row`; Abmelden mit eigener Trennlinie (`.logout`). Die Linie vor „Sparmodus“ ist wieder da.                                                                                                                                                         |
| 5   | sollte      | Behoben: Ein veränderter Link sperrt den Lösungsweg (`locked                                                                                                                                                                                                                             |     | = brokenLink`), „Neue Werte“ verpackt wieder gesperrt. Unit-Test und E2E („Lösung zeigen“ fehlt). |
| 6   | kann        | Escape im Codefeld bricht nur das Formular ab (`stopPropagation`), das Einstellungsfenster bleibt offen. Unit-Test.                                                                                                                                                                      |
| 7   | kann        | `autocomplete="off"` bleibt, Begründung als Kommentar im Code.                                                                                                                                                                                                                           |
| 8   | kann        | Die Überschrift „Lehrercode eingeben“ ist jetzt das echte `<label>`; das versteckte Label entfällt.                                                                                                                                                                                      |
| 9   | kann        | Abmelden-Knopf per `aria-describedby` mit dem Hinweis verbunden; Text „fragt ElektroLab wieder“.                                                                                                                                                                                         |
| 10  | kann        | Beschreibung des Schalters ergänzt: „Beim ersten Mal fragt ElektroLab nach dem Lehrercode.“ (nur solange nicht freigeschaltet).                                                                                                                                                          |
| 11  | kann        | `var(--border-width)` statt `1px`. axe-Scan mit offenem Formular und Fehlermeldung im E2E.                                                                                                                                                                                               |

Prüfstand nach der Umsetzung: 1392 Unit-Tests, 501 E2E-Tests (Chromium-Projekte, Build mit Testcode) grün.
