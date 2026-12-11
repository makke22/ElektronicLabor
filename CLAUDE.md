# ElektroLab – Projektregeln

Interaktiver Elektronik-Simulator als Offline-PWA für Elektro-Lehrlinge (1./2. Klasse) am BBZ Bruneck (Südtirol). Schüler simulieren, messen und üben Grundlagen der Elektronik – auf Deutsch, mit Normen nach CEI / CEI EN.

- **Sprache:** Antworten an den Nutzer immer auf Deutsch.
- **Wo wir stehen und was als Nächstes kommt:** `docs/PLAN.md` § 15 (Projektstand). Bitte zu Beginn jeder Sitzung lesen.
- Vollständiger Plan: `docs/PLAN.md`, Entscheidungen: `docs/adr/`, Engine-Vertrag: `docs/engine-api.md`, Reviews: `docs/reviews/`, Gerätetest: `docs/testing/geraetetest.md`.
- Live: https://makke22.github.io/ElektronicLabor/ · Repo: https://github.com/makke22/ElektronicLabor

## Technik

Vite 8 · React 19 · TypeScript 6 (strict) · Zustand · Framer Motion · KaTeX · SVG (Schaltplan) · uPlot (Diagramme) · vite-plugin-pwa (Workbox) · Lightning CSS. Hash-Router (GitHub Pages kennt keine Rewrites), Base-Pfad `/ElektronicLabor/`. Tests: Vitest + Testing Library (jsdom), Playwright 1.63 + `@axe-core/playwright`.

## Befehle

```bash
npm run dev          # Entwicklungsserver
npm run build        # Produktions-Build (base: /ElektronicLabor/)
npm run lint         # ESLint + Prettier --check
npm run format       # Prettier --write
npm run typecheck    # tsc -b (noEmit)
npm test             # Vitest (Unit + Komponenten)
npm run coverage     # Vitest mit Coverage, Schwelle 90 % für src/engine
npm run e2e          # Playwright – Projekte: chromium-desktop, windows11, chromebook, webkit-desktop, ipad
```

Vor jedem Commit: `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e`. Alles muss grün sein. Playwright startet selbst `vite preview` auf Port 4173 (vorher bauen). In der Cloud-Sandbox sind nur die Chromium-Projekte lauffähig; WebKit/iPad laufen in der CI.

Lehrercode: Ist beim Build `LEHRERCODE` gesetzt (Deploy: Repository-Secret, CI-E2E: öffentlicher Testcode `e2e-lehrercode`), braucht der Lehrermodus diesen Code. Ins Bundle kommt nur der PBKDF2-Prüfwert (`vite.config.ts`, `src/store/teacher.ts`). Den Code nie ins Repo schreiben. Lokal ohne Variable: Lehrermodus frei schaltbar.

Frame-Budget messen: Build + `vite preview`, dann Playwright mit CDP `Emulation.setCPUThrottlingRate {rate: 4}`, Regler 2 s lang ziehen, `requestAnimationFrame`-Abstände auswerten. Ziel: p95 ≤ 16,7 ms (Vorgehen in `docs/reviews/phase4-ohm-a11y.md`).

## Ordnerstruktur

```
src/
├─ engine/         UI-frei: Netzliste (model), Validierung, MNA-Solver (mna), Multimeter (meter),
│                  Einheiten/Formatierung (units), analytische Referenzen (analytic), __review__-Tests
├─ ui/             tokens.css, components/ (Slider, Stepper, SegmentedControl, Toggle, Card, Callout,
│                  QuantityBadge, Legend, Formula, Button, IconButton, Sheet, GapInput), motion.ts, icons
├─ circuit-view/   Schaltplan (CEI EN 60617), Szenen, Stromfluss-Animation, Farbcode (CEI EN 60062)
├─ charts/         Chart (uPlot-Wrapper mit Tabelle, Tastatur, Live-Region, Overlay-Markierungen), UIChart
├─ content/        Lerninhalte je Modul (modules/*.ts), Glossar DE↔IT, Fehlertexte, Aufgabenprüfung, Seeded RNG
├─ modules/        ein Ordner je Modul (ohm/, series/, …) + shared/ (ModuleLayout, ExplainView,
│                  ExerciseView, DiscoverTasks, RichText, speech)
├─ store/          Zustand: Einstellungen, gewählte Ansicht
└─ app/            AppShell, Sidebar, Toolbar, SettingsSheet, Router (mit ?seed= und ?t=), dev/DevGallery
e2e/               Playwright (shell.spec.ts, ohm.spec.ts, series.spec.ts)
docs/              PLAN.md, adr/, reviews/, screenshots/, testing/
.claude/agents/    10 Subagenten-Rollen
.claude/skills/    Skill modul-abschluss (/modul-abschluss <modul>)
.claude/hooks/     after-edit.mjs: Prettier + Regelprüfung nach jeder Dateiänderung
.github/           ci.yml, deploy.yml, bootstrap.yml, PR-Vorlage
```

## Architekturregeln

- `src/engine` ist UI-frei: keine Imports aus React, DOM, `src/ui`, `src/modules` usw. ESLint erzwingt das.
- Abhängigkeitsrichtung: `app → modules → (circuit-view | charts | ui | content | store) → engine`.
- Eine `Circuit`-Netzliste ist die einzige Wahrheit. Schaltplan und Breadboard sind nur Ansichten davon.
- Alle physikalischen Größen werden intern in SI-Grundeinheiten (V, A, Ω, F, H, s, Hz) als `number` gespeichert. Präfixe gibt es nur bei der Ein- und Ausgabe (`engine/units`).
- Jede neue Engine-Funktion braucht einen Test gegen eine analytische Lösung (Toleranz 0,1 %).
- Module bestehen aus parametrierbaren Szenen, kein freier Editor (Sandkasten erst v1.2, ADR 0003).
- Jedes Modul hat drei Ansichten: **Entdecken / Erklären / Üben**. Üben: Lückenaufgaben, Toleranz ±2 %, eigener Hinweis bei falscher Einheit, Aufgaben mit Seed in der URL.

## Fachliche Regeln (nicht verhandelbar)

- Normen: nur **CEI / CEI EN / IEC**. Niemals DIN- oder VDE-Bezeichnungen, auch nicht in Kommentaren.
  Schaltzeichen CEI EN 60617 (Widerstand = Rechteck), Formelzeichen CEI EN 60027, Farbcode CEI EN 60062, E-Reihen CEI EN 60063, Messgeräte CEI EN 61010, Leiterfarben CEI EN 60445 (N blau, PE gelb-grün, L braun/schwarz/grau).
- Formelzeichen: U (Spannung), I (Strom), R, P, C, L, τ, f₀, ü. Indizes als echte tiefgestellte Zeichen bzw. in KaTeX.
- Zahlen deutsch formatieren: Dezimalkomma, schmales Leerzeichen vor der Einheit (`4,7 kΩ`).
- Physikfarben überall gleich: **Spannung = Blau, Strom = Rot/Orange, Widerstand = Grau, Leistung = Gelb.** Information nie nur über Farbe: immer auch Formelzeichen oder Beschriftung.
- Schülertexte: Deutsch, **du**-Form, kurze Sätze, freundlich, erklären die Ursache von Fehlern. Im Glossar zusätzlich der italienische Fachbegriff.

## UI-Regeln

- Apple HIG pur (kein BBZ-Hausdesign, ADR 0005): Clarity, Deference, Depth. Nur Tokens aus `src/ui/tokens.css`, keine hartkodierten Farben oder Abstände.
- 8-pt-Raster, Touch-Ziele ≥ 44 × 44 px, Light/Dark über `prefers-color-scheme`.
- Animationen mit Framer-Motion-Springs, immer mit `prefers-reduced-motion`-Fallback (statische Darstellung, nicht nur langsamer).
- WCAG 2.1 AA: Kontrast ≥ 4,5:1 (Text) bzw. 3:1 (Grafik), alles per Tastatur bedienbar, ARIA-Labels für SVG-Bauteile, Diagramme mit Tabellen-Alternative. Live-Regionen sparsam: nicht bei jedem Reglerschritt ansagen.
- Modul-Layout: `ModuleLayout` – ab 820 px Containerbreite zwei Spalten (Simulation links, Regler rechts).

## Zielplattformen und Performance (ADR 0006)

- iPad (Safari), Chromebook (Chrome), **Windows 11** (Edge/Chrome). iMac Late 2015 (macOS 12 + Safari 17) nur best effort – darf keine Qualität kosten.
- Build-Target/Browserslist: Safari 16.4, Chrome/Edge 109, Firefox 115. Keine CSS/JS-Features neuer als das ohne Fallback.
- Immer `-webkit-backdrop-filter` mitliefern; Blur nur auf kleinen Flächen; Canvas-DPR ≤ 2; keine SVG-Filter in Animationen.
- `forced-colors: active` (Windows-Kontrastdesigns) muss lesbar bleiben.
- **Frame-Budget < 16 ms bei 4-facher CPU-Drosselung.** Häufige Änderungen (Regler ziehen) dürfen kein komplettes Neuzeichnen auslösen: bewegliche Punkte als Overlay (`ChartMarker`), teures KaTeX per `useDeferredValue`.

## Datenschutz

Kein Login, kein Backend, kein Tracking, keine externen Ressourcen zur Laufzeit (Fonts und KaTeX gebündelt). `localStorage` nur für Einstellungen und Übungsfortschritt. Keine personenbezogenen Daten.

## Git-Workflow

- `main` ist geschützt und immer deploybar. **Pro Modul ein Branch** (`feat/<modul>`), sonst `fix/<thema>`, `chore/<thema>`.
- Conventional Commits (`feat(engine): …`, `fix(ui): …`, `perf(charts): …`, `docs: …`, `test: …`). Commit-Nachrichten enden mit den Attributionszeilen aus der Sitzung.
- Ablauf je Modul: Branch → bauen → alle Prüfungen lokal grün → Review durch die passenden Agenten (Physik → `physics-reviewer`, UI → `accessibility`) → push → **PR öffnen → CI abwarten → mergen**.
- **Einschränkung dieser Umgebung:** Der GitHub-Konnektor kann keine PRs anlegen oder mergen (403), die gh-CLI hat kein Token. `git push` funktioniert. Deshalb öffnet und merged der Nutzer den PR selbst über `https://github.com/makke22/ElektronicLabor/compare/main...feat/<modul>?expand=1`; Claude liefert Titel und Text und verfolgt die CI über die öffentliche API (`curl https://api.github.com/repos/makke22/ElektronicLabor/actions/runs?branch=…`). Die CI läuft bei `pull_request` und bei Push auf `main`; Deploy auf Pages folgt automatisch nach grüner CI auf `main`.
- PR mit Beschreibung, Screenshots (Light + Dark, `docs/screenshots/`) und Verweis auf das Issue. `CHANGELOG.md` im Format „Keep a Changelog“ pflegen.

## Subagenten

Definitionen in `.claude/agents/`. Der `physics-reviewer` schreibt nie Engine-Code, er prüft nur. Die Zuständigkeiten stehen in `docs/PLAN.md` § 12.

- **Subagenten nacheinander einsetzen, nie mehrere gleichzeitig** – außer der Nutzer wünscht es ausdrücklich. Grund: Jeder Subagent liest Projekt und Code neu ein, parallele Agenten verbrauchen das Nutzungslimit sehr schnell.
- Kleine Änderungen (wenige Dateien, klarer Auftrag) direkt erledigen, ohne Subagent.
- Reviews (`physics-reviewer`, `accessibility`) nur einmal am Ende des Moduls, nicht nach jedem Zwischenschritt.

## Skills und Hooks

- **`/modul-abschluss <modul>`** (`.claude/skills/modul-abschluss/SKILL.md`): Checkliste vom fertigen Modul-Branch bis zum PR – Prüfungen, Reviews, Screenshots, CHANGELOG, § 15, Push, PR-Text, CI. Immer benutzen, wenn ein Modul fertig ist.
- **Hook nach jeder Dateiänderung** (`.claude/settings.json` → `.claude/hooks/after-edit.mjs`): formatiert mit Prettier und ruft `scripts/check-rules.mjs` auf (keine DIN/VDE in `src/`/`e2e/`, keine Farbwerte in CSS außerhalb von `tokens.css` außer als lokale Custom Property). Meldet der Hook einen Verstoß, die Datei sofort korrigieren. Dieselbe Prüfung läuft in der CI.
