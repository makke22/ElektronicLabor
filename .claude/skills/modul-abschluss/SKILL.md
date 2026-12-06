---
name: modul-abschluss
description: Schließt ein fertig gebautes ElektroLab-Modul ab – alle Prüfungen, Reviews durch physics-reviewer und accessibility, Screenshots, CHANGELOG, PLAN § 15, Push und PR-Text, danach CI verfolgen. Nur auf ausdrücklichen Aufruf mit /modul-abschluss.
argument-hint: <modul> (z. B. spule)
disable-model-invocation: true
---

# Modul abschließen: $ARGUMENTS

Diese Checkliste bringt ein Modul vom fertig gebauten Branch bis zum PR. Arbeite die Schritte **der Reihe nach** ab und führe sie mit TaskCreate als Aufgabenliste. Kein Schritt wird übersprungen. Wenn ein Schritt scheitert: beheben und ab Schritt 2 wiederholen.

Das Modul heißt `$ARGUMENTS`. Fehlt der Name, nimm ihn aus dem Branch-Namen `feat/<modul>`.

## 1. Stand prüfen

- `git status` und `git branch --show-current`: Du musst auf `feat/$ARGUMENTS` sein, sonst abbrechen und nachfragen.
- `docs/PLAN.md` § 15 lesen.
- **Vorheriges Modul nachziehen:** `git fetch --depth=50 origin main` und `git log origin/main --oneline -10` ansehen. Steht in § 15 bei einem Modul noch „PR offen“, obwohl es in `main` gemergt ist, die Zeile auf „gemergt (PR n)“ setzen und den Punkt unter „Als Nächstes“ entfernen.
- Phase (`phase5`, `phase6` …) und Issue-Nummer des Moduls aus PLAN § 11 heraussuchen.

## 2. Alle Prüfungen lokal (wie die CI)

Nacheinander, jede muss grün sein:

```bash
npm run lint
npm run typecheck
node scripts/contrast-check.mjs
node scripts/check-rules.mjs
npm run coverage        # Schwelle 90 % für src/engine
npm run build
npm run e2e             # in der Cloud-Sandbox nur die Chromium-Projekte
```

Anzahl der Unit- und E2E-Tests notieren, sie kommen in § 15 und in den PR.

## 3. Reviews (nacheinander als Subagenten)

- **`physics-reviewer`**, wenn Engine, Formeln, Lerntexte, Aufgaben oder Normbezüge geändert wurden (beim neuen Modul praktisch immer). Ergebnis: `docs/reviews/<phase>-$ARGUMENTS-physik.md`.
- **`accessibility`** inklusive Frame-Messung bei 4-facher CPU-Drosselung nach dem Verfahren aus `docs/reviews/phase4-ohm-a11y.md`. Ergebnis: `docs/reviews/<phase>-$ARGUMENTS-a11y.md`.

Befunde, die das Review als Muss einstuft, jetzt beheben und zurück zu Schritt 2. Alles, was bewusst offen bleibt, kommt in § 15 unter „Offene Punkte“ (mit Verweis auf Review und Befundnummer).

## 4. Screenshots

Mit einem kurzen Playwright-Skript gegen `vite preview` (Port 4173). Das Skript nicht committen. Je Ansicht **Entdecken / Erklären / Üben** in Light und Dark, dazu Entdecken auf dem iPad-Viewport:

```
docs/screenshots/<phase>-$ARGUMENTS-entdecken-light.png
docs/screenshots/<phase>-$ARGUMENTS-entdecken-dark.png
docs/screenshots/<phase>-$ARGUMENTS-erklaeren-light.png
…
docs/screenshots/<phase>-$ARGUMENTS-ipad.png
```

Screenshots selbst mit Read ansehen: Nichts abgeschnitten, nichts überlappt, Dark Mode lesbar.

## 5. CHANGELOG

In `CHANGELOG.md` unter `## [Unreleased]` → `### Hinzugefügt` einen Eintrag im Stil der bisherigen Einträge (Deutsch, ein Satz pro Punkt, was Schüler jetzt tun können).

## 6. PLAN § 15

- In der Tabelle „Fertig“ eine Zeile für das Modul, Stand: „`feat/$ARGUMENTS`, PR offen“.
- Einen Absatz „Prüfstand `feat/$ARGUMENTS`“: Anzahl Unit-/E2E-Tests, Frame-Budget (p95 bei 4× Drosselung), Links zu beiden Reviews.
- „Als Nächstes“ und „Offene Punkte“ aktualisieren, Datum in der Überschrift auf heute setzen.

## 7. Commit und Push

- Conventional Commit, z. B. `feat: Modul <Name> – <Kurzbeschreibung> (#<issue>)`, mit den Attributionszeilen der Sitzung.
- `git push -u origin feat/$ARGUMENTS`

## 8. PR-Text liefern

Der GitHub-Konnektor kann keine PRs anlegen (siehe CLAUDE.md). Gib dem Nutzer per SendUserMessage:

- den Link `https://github.com/makke22/ElektronicLabor/compare/main...feat/$ARGUMENTS?expand=1`
- den **Titel**
- den **Text** nach `.github/pull_request_template.md`: „Was ändert sich?“ mit `Closes #<issue>`, Screenshot-Tabelle (Light | Dark) mit Pfaden aus Schritt 4, Definition of Done mit ehrlich gesetzten Häkchen. Was nicht geprüft werden konnte (z. B. WebKit/iPad nur in der CI, Gerätetest), bleibt offen und wird genannt.

## 9. CI verfolgen

Sobald der Nutzer den PR geöffnet hat:

```bash
curl -s "https://api.github.com/repos/makke22/ElektronicLabor/actions/runs?branch=feat/$ARGUMENTS&per_page=3"
curl -s "https://api.github.com/repos/makke22/ElektronicLabor/actions/runs/<run_id>/jobs"
```

Bei einem roten Job den fehlgeschlagenen Schritt nennen, lokal nachstellen, beheben, pushen. Wenn alles grün ist, dem Nutzer sagen, dass er mergen kann. Die Zeile in § 15 wird beim nächsten Aufruf in Schritt 1 auf „gemergt“ gesetzt.
