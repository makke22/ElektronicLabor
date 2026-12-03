# ElektroLab – Projektregeln

Interaktiver Elektronik-Simulator (PWA) für Elektro-Lehrlinge am BBZ Bruneck (Südtirol). Vollständiger Plan: `docs/PLAN.md`, Entscheidungen: `docs/adr/`.

## Befehle

```bash
npm run dev          # Entwicklungsserver
npm run build        # Produktions-Build (base: /ElektronicLabor/)
npm run lint         # ESLint + Prettier --check
npm run typecheck    # tsc --noEmit
npm test             # Vitest (Unit + Komponenten)
npm run coverage     # Vitest mit Coverage, Schwelle 90 % für src/engine
npm run e2e          # Playwright (Desktop, iPad, Chromebook) – mit --trace off
```

## Architekturregeln

- `src/engine` ist UI-frei: keine Imports aus React, DOM, `src/ui`, `src/modules` usw. ESLint erzwingt das.
- Abhängigkeitsrichtung: `app → modules → (circuit-view | charts | ui | content | store) → engine`.
- Eine `Circuit`-Netzliste ist die einzige Wahrheit. Schaltplan und Breadboard sind nur Ansichten davon.
- Alle physikalischen Größen werden intern in SI-Grundeinheiten (V, A, Ω, F, H, s, Hz) als `number` gespeichert. Präfixe gibt es nur bei der Ein- und Ausgabe (`engine/units`).
- Jede neue Engine-Funktion braucht einen Test gegen eine analytische Lösung (Toleranz 0,1 %).

## Fachliche Regeln (nicht verhandelbar)

- Normen: nur **CEI / CEI EN / IEC**. Niemals DIN- oder VDE-Bezeichnungen, auch nicht in Kommentaren.
  Schaltzeichen CEI EN 60617 (Widerstand = Rechteck), Formelzeichen CEI EN 60027, Farbcode CEI EN 60062, E-Reihen CEI EN 60063, Messgeräte CEI EN 61010, Leiterfarben CEI EN 60445 (N blau, PE gelb-grün, L braun/schwarz/grau).
- Formelzeichen: U (Spannung), I (Strom), R, P, C, L, τ, f₀, ü. Indizes als echte tiefgestellte Zeichen bzw. in KaTeX.
- Zahlen deutsch formatieren: Dezimalkomma, schmales Leerzeichen vor der Einheit (`4,7 kΩ`).
- Physikfarben überall gleich: **Spannung = Blau, Strom = Rot/Orange, Widerstand = Grau, Leistung = Gelb.** Information nie nur über Farbe: immer auch Formelzeichen oder Beschriftung.
- Schülertexte: Deutsch, **du**-Form, kurze Sätze, freundlich, erklären die Ursache von Fehlern. Im Glossar zusätzlich der italienische Fachbegriff.

## UI-Regeln

- Apple HIG: Clarity, Deference, Depth. Nur Tokens aus `src/ui/tokens.css`, keine hartkodierten Farben oder Abstände.
- 8-pt-Raster, Touch-Ziele ≥ 44 × 44 px, Light/Dark über `prefers-color-scheme`.
- Animationen mit Framer-Motion-Springs, immer mit `prefers-reduced-motion`-Fallback.
- WCAG 2.1 AA: Kontrast ≥ 4,5:1 (Text) bzw. 3:1 (Grafik), alles per Tastatur bedienbar, ARIA-Labels für SVG-Bauteile.

## Zielplattformen (ADR 0006)

- iPad (Safari), Chromebook (Chrome), **Windows 11** (Edge/Chrome), iMac Late 2015 (macOS 12 + Safari 17) nur best effort – darf keine Qualität kosten.
- Build-Target/Browserslist: Safari 16.4, Chrome/Edge 109, Firefox 115. Keine CSS/JS-Features neuer als das ohne Fallback.
- Immer `-webkit-backdrop-filter` mitliefern; Blur nur auf kleinen Flächen; Canvas-DPR ≤ 2; keine SVG-Filter in Animationen.
- `forced-colors: active` (Windows-Kontrastdesigns) muss lesbar bleiben.
- Frame-Budget < 16 ms gilt bei 4-facher CPU-Drosselung.

## Datenschutz

Kein Backend, kein Tracking, keine externen Ressourcen zur Laufzeit (Fonts und KaTeX gebündelt). `localStorage` nur für Einstellungen und Übungsfortschritt.

## Git-Workflow

- `main` ist geschützt und immer deploybar. Pro Feature ein Branch: `feat/<modul>`, `fix/<thema>`, `chore/<thema>`.
- Conventional Commits (`feat(engine): …`, `fix(ui): …`, `docs: …`, `test: …`).
- PR mit Beschreibung, Screenshot (Light + Dark) und Verweis auf das Issue. Merge nur bei grünem CI und Review durch den passenden Agenten (Physik → `physics-reviewer`, UI → `accessibility`).
- `CHANGELOG.md` im Format „Keep a Changelog“ pflegen.

## Subagenten

Definitionen in `.claude/agents/`. Der `physics-reviewer` schreibt nie Engine-Code, er prüft nur. Die Zuständigkeiten stehen in `docs/PLAN.md` § 12.
