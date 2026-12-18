# ElektroLab – Projektplan

> Erstellt in Phase 1, laufend fortgeschrieben. **Aktueller Stand: § 15.**

Stand: 2026-12-02 · Status: **Entwurf, Richtungsentscheidungen getroffen, wartet auf Freigabe**

## 1. Ziel in einem Satz

Eine offline-fähige PWA, in der Elektro-Lehrlinge (BBZ Bruneck, 1./2. Klasse) Grundschaltungen nach dem Prinzip _Sehen → Verändern → Messen → Verstehen → Üben_ live simulieren, mit einem virtuellen Multimeter messen und Aufgaben mit automatischer Kontrolle (±2 %) lösen.

## 2. Architektur im Überblick

```
┌──────────────────────────────────────────────────────────────────┐
│  app/        Shell, Routing, Sidebar, Lehrer-/Präsentationsmodus  │
│  modules/    je Lernmodul: Entdecken · Erklären · Üben            │
├──────────────────────────────────────────────────────────────────┤
│  circuit-view/  Schaltplan (CEI EN 60617) + Breadboard + Multimeter│
│  charts/        uPlot-Wrapper: Kennlinien, u(t)/i(t), Resonanz     │
│  ui/            Design System (Tokens, Komponenten, Motion)        │
│  content/       Lerntexte, Aufgaben, Glossar DE/IT (typisierte Daten)│
│  store/         Zustand-Stores (Einstellungen, Modulzustand)       │
├──────────────────────────────────────────────────────────────────┤
│  engine/   UI-frei, reines TypeScript, keine DOM-/React-Imports    │
│    model/      Netzliste, Bauteiltypen, Validierung                │
│    mna/        DC-Solver (MNA, LU mit Pivotisierung)               │
│    nonlinear/  LED (Newton-Raphson mit Dämpfung)                   │
│    transient/  Begleitmodelle Trapez/Euler-rückwärts, Schalter     │
│    ac/         komplexe MNA für Resonanzkurven                     │
│    meter/      Multimeter-Logik (Modi, Bereiche, OL, Fehlerfälle)  │
│    units/      SI-Präfixe, deutsche Zahlenformatierung, Parser     │
│    analytic/   analytische Referenzlösungen (nur für Tests/Üben)   │
└──────────────────────────────────────────────────────────────────┘
```

Abhängigkeitsrichtung strikt von oben nach unten. `engine` wird per ESLint-Regel (`no-restricted-imports`) gegen UI-Imports abgesichert.

## 3. Datenmodell der Schaltung

```ts
type NodeId = string; // "0" = Masse
type ComponentId = string;

type Component =
  | { kind: 'resistor'; id; a: NodeId; b: NodeId; R: number }
  | { kind: 'vsource'; id; pos; neg; U: number; Ri?: number } // 9-V-Batterie mit Innenwiderstand
  | { kind: 'isource'; id; from; to; I: number }
  | { kind: 'capacitor'; id; a; b; C: number; u0?: number }
  | { kind: 'inductor'; id; a; b; L: number; i0?: number } // ideal; Wicklungswiderstand R_w offen (zählt bisher zu R)
  | { kind: 'led'; id; a: NodeId; b: NodeId; color: LedColor; burnt?: boolean } // a = Anode, b = Katode; Höchststrom 30 mA fest (engine/led/spec)
  | { kind: 'switch'; id; a; b; closed: boolean }
  | { kind: 'fuse'; id; a; b; Irated: number; blown: boolean }
  | { kind: 'transformer'; id; p1; p2; s1; s2; N1: number; N2: number; eta?: number }
  | { kind: 'wire'; id; a; b } // Drahtbrücke, auftrennbar für Amperemeter
  | { kind: 'meter'; id; plus: NodeId; com: NodeId; mode: MeterMode; range: Range };

interface Circuit {
  id: string;
  components: Component[];
}
```

- **Ein Modell, zwei Ansichten:** Schaltplan und Breadboard rendern dieselbe `Circuit`. Jede Szene liefert zusätzlich zwei Layout-Beschreibungen (`SchematicLayout`, `BreadboardLayout`), die Bauteil-IDs auf Koordinaten bzw. Steckbrett-Löcher abbilden. Breadboard-Löcher werden über die Kontaktreihen automatisch zu Knoten zusammengefasst.
- **Ergebnis:** `Solution { nodeVoltages: Map<NodeId, number>; branchCurrents: Map<ComponentId, number>; power: Map<ComponentId, number>; events: SimEvent[] }`. `events` meldet z. B. `fuse-blown`, `led-burnt`, `short-circuit`, `ohm-under-voltage`.
- **Multimeter:** Voltmeter = 10 MΩ zwischen Prüfspitzen; Amperemeter = 0,1 Ω Shunt + Sicherung (200 mA / 10 A). Amperemeter in Reihe heißt: Drahtbrücke ziehen, Messgerät überbrückt die Lücke. Wird es parallel gesetzt, fließt über den Shunt ein riesiger Strom, die Sicherung brennt durch und die App erklärt den Fehler. Ohmmeter speist 1 mA ein und erkennt Fremdspannung → Warnung.

## 4. Numerik

| Thema     | Verfahren                                                                                                                           | Begründung                                                                                                                                            |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| DC        | MNA, dichte LU-Zerlegung mit Teilpivotisierung                                                                                      | Schulschaltungen < 50 Knoten, dicht ist schneller als Sparse-Overhead                                                                                 |
| Transient | Trapezregel; nach Schaltereignissen 2 Schritte Euler rückwärts                                                                      | Trapezregel ist genau (2. Ordnung), neigt aber nach Sprüngen zum Schwingen – die Euler-Schritte dämpfen das, wichtig für die Abschaltspitze der Spule |
| LED       | Shockley-Modell mit Newton-Raphson, Spannungsbegrenzung pro Iteration; Parameter so gewählt, dass U_F bei 20 mA = 1,8 / 2,1 / 3,0 V | realistische Kennlinie statt Knick                                                                                                                    |
| Resonanz  | komplexe MNA (Phasoren), logarithmischer Frequenz-Sweep                                                                             | exakt, kein Zeitschritt nötig                                                                                                                         |
| Trafo     | idealer Trafo als MNA-Stempel (U₁ = ü·U₂, I₂ = ü·I₁), Wirkungsgrad optional als Verlustwiderstand                                   | einfach und exakt                                                                                                                                     |

**Genauigkeitsziel:** Abweichung < 0,1 % gegenüber den analytischen Lösungen (DoD). Die Tests vergleichen jede Engine-Funktion mit `engine/analytic`, und der `physics-reviewer` schreibt zusätzlich eigene Referenztests mit Lehrbuchwerten.

**Performance:** Die Engine läuft im Hauptthread (Schaltungen sind klein, DC-Lösung im Mikrosekundenbereich). Transientenkurven werden einmal pro Parameteränderung vorberechnet (≈ 2 000 Punkte) und dann nur noch animiert. Ziel < 16 ms pro Frame, **gemessen mit 4-facher CPU-Drosselung** (≈ iMac 2015 / Chromebook). Falls das nicht reicht, kommt ein Web Worker dazu (ADR).

## 5. Ordnerstruktur

```
elektrolab/
├─ .claude/agents/           10 Subagenten
├─ .github/workflows/        ci.yml, deploy.yml
├─ docs/  PLAN.md · adr/ · didaktik/ · screenshots/
├─ public/                   Icons, Manifest-Assets
├─ src/
│  ├─ engine/                (siehe oben) + __tests__
│  ├─ ui/                    tokens.css, components/, motion.ts
│  ├─ circuit-view/          symbols/, schematic/, breadboard/, multimeter/, flow/
│  ├─ charts/
│  ├─ content/               modules/*.ts, glossary.ts, exercises/
│  ├─ modules/               ohm/, series/, parallel/, mixed/, meter/, led/,
│  │                         capacitor/, inductor/, transformer/, resonance/
│  ├─ store/
│  └─ app/                   App.tsx, routes.tsx, Sidebar, TeacherMode
├─ e2e/                      Playwright (Chromium, WebKit, iPad, Chromebook, Windows-Viewport)
├─ CLAUDE.md · CHANGELOG.md · README.md · LICENSE
```

## 6. Komponentenliste (Design System, Phase 2)

Grundlage: Tokens als CSS Custom Properties (Farben Light/Dark, Typoskala Large Title … Caption, 8-pt-Abstände, Radien, Schatten, Materialien mit `backdrop-filter`, Spring-Parameter).

- Layout: `AppShell`, `Sidebar` (Material, einklappbar auf iPad hochkant), `Toolbar`, `Card`, `Inspector`-Panel
- Eingabe: `Slider` (mit Wert und Einheit, Tastatur ±, Shift = größere Schritte), `Stepper`, `SegmentedControl`, `Toggle`, `ValueField` (deutsches Komma, SI-Präfixe: „4,7k“), `E-Reihen-Picker`
- Anzeige: `Formula` (KaTeX), `QuantityBadge` (U/I/R/P mit semantischer Farbe **und** Formelzeichen), `Legend`, `Callout` (Info/Hinweis/Warnung), `Sheet`/`Popover`
- Üben: `GapInput` („I = ___ mA“), `ExerciseCard`, `FeedbackBanner`
- Domäne: `SchematicView`, `BreadboardView`, `Multimeter`, `ProbeLead`, `CurrentFlow`, `ColorBands`, `Oscilloscope`

## 7. Didaktik-Konzept

- Jedes Modul hat die drei Ansichten **Entdecken / Erklären / Üben** als Segmented Control oben.
- Aufgaben werden aus Vorlagen mit Zufallswerten aus der E12-Reihe erzeugt (Seed in der URL, damit Lehrer und Klasse dieselben Werte sehen).
- Kontrolle: relativer Fehler ≤ 2 %, Eingabe mit oder ohne Präfix („0,025 A“ = „25 mA“). Ist die Einheit falsch, gibt es einen eigenen Hinweis.
- Fehlertexte sind freundlich, sprechen die Schüler mit **du** an und erklären die Ursache (z. B. „Das Amperemeter hat fast keinen Widerstand. Parallel geschaltet entsteht ein Kurzschluss – darum ist die Sicherung durchgebrannt. Setz es in Reihe: Drahtbrücke ziehen, Messgerät in die Lücke.“).
- Glossar DE ↔ IT für alle Fachbegriffe.

## 8. Lehrer- und Präsentationsmodus (ohne Anmeldung)

- Umschalter in den Einstellungen, optional mit einer 4-stelligen PIN in `localStorage` gesichert (kein Sicherheitsfeature, nur gegen versehentliches Umschalten).
- Lehrer legt Werte/Aufgaben fest, die App erzeugt **Link + QR-Code** (alle Parameter stecken in der URL, kein Server).
- Präsentationsmodus: Vollbild-API, Schriftskala × 1,5, Sidebar aus, hoher Kontrast.

## 9. Datenschutz

Kein Backend, keine Cookies, keine Analytics, keine externen Fonts/CDNs zur Laufzeit (alles gebündelt, auch KaTeX-Fonts). In `localStorage` liegen nur Einstellungen und der Übungsfortschritt des Geräts.

## 10. Qualitätssicherung

- Vitest + `@vitest/coverage-v8`, Schwelle **90 %** für `src/engine` (CI bricht ab).
- Komponenten-Tests mit Testing Library.
- Playwright: Chromium-Desktop, Windows-11-Viewport (1920×1080, Skalierung 125 %), WebKit-Desktop (iMac-Annäherung), iPad (WebKit, Touch), Chromebook (1366×768), Frame-Budget mit 4-facher CPU-Drosselung; `@axe-core/playwright` für WCAG-Checks; Screenshot-Tests Light/Dark.
- Lighthouse-Check für PWA/Accessibility im Deploy-Workflow (Warnung, kein Abbruch).
- Vor jedem Milestone ein manueller Gerätetest nach `docs/testing/geraetetest.md` – auf iPad, Chromebook und einem Windows-11-PC (Edge); iMac Late 2015 optional.

## 11. Roadmap, Milestones und Issues

| Milestone               | Issues (Label)                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Fundament** (Phase 2) | Repo/CI/Pages (devops) · Design Tokens + Basiskomponenten (ui) · App-Shell + Sidebar (ui) · PWA/Offline (devops)            |
| **Engine** (Phase 3)    | Netzliste + Validierung · MNA-DC-Solver · Einheiten/Formatierung · Multimeter-Logik (alle `engine`)                         |
| **MVP** (Phase 4)       | #1 Ohmsches Gesetz · #2 Reihenschaltung · #3 Parallelschaltung · #5 Multimeter · #6 Breadboard + Farbcode + Schaltplan-Sync |
| **v1.0** (Phase 5)      | #7 LED · #9 Spule · #4 Gemischte Schaltungen · Übungsmodus allgemein                                                        |
| **v1.1** (Phase 6)      | #10 Trafo · #11 Schwingkreis · Lehrermodus · Präsentationsmodus · Glossar DE/IT                                             |

Labels: `engine`, `ui`, `didactics`, `a11y`, `bug`, zusätzlich `devops`, `physics-review`.
Jedes Modul-Issue bekommt als Akzeptanzkriterien die Definition of Done (Projektauftrag § 8) plus die fachlichen Punkte aus § 2.

## 12. Arbeitsweise mit den Subagenten

| Phase        | parallel                                                                                      | danach                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 2 Fundament  | `devops-github` (Repo, CI, Pages) ‖ `ui-designer` (Tokens, Komponenten)                       | `architect` richtet Ordner und ESLint-Grenzen ein, `accessibility` prüft die Komponenten |
| 3 Engine     | `physics-engine` (Solver) ‖ `physics-reviewer` (unabhängige Referenztests aus Lehrbuchwerten) | `qa-tester` prüft die Testabdeckung                                                      |
| 4–6 je Modul | `physics-engine` → `circuit-visualizer` → `charts` → `didactics` (nacheinander)               | Review: `physics-reviewer` + `accessibility`, danach `qa-tester` (E2E), Merge            |

Pro Feature ein Branch (`feat/<modul>`), Conventional Commits, PR mit Screenshot, Merge erst bei grünem CI und Review.

## 13. Getroffene Richtungsentscheidungen

- Design: **Apple HIG pur**, kein BBZ-Hausdesign (ADR 0005).
- Repository: **makke22/ElektronicLabor, öffentlich**, Pages unter `https://makke22.github.io/ElektronicLabor/` (Quelle: GitHub Actions). Die gh-CLI hat in dieser Umgebung kein gültiges Token, der GitHub-Konnektor kann lesen, aber keine PRs anlegen oder mergen. `git push` funktioniert. **PRs öffnet und merged der Nutzer**, Claude liefert Titel/Text und beobachtet die CI über die öffentliche API.
- Zielplattformen: **iPad, Chromebook, Windows 11 (Edge/Chrome), iMac Late 2015 (macOS 12 Monterey, Safari 17)**. Der iMac ist nur „best effort“ (privates Gerät); verbindlich sind die Schulgeräte. Technische Untergrenze trotzdem: Build-Target Safari 16.4 / Chrome 109 / Firefox 115, `-webkit-backdrop-filter`, sparsame Blur-Effekte, Canvas-DPR ≤ 2, Leistungstest mit 4-facher CPU-Drosselung. Auf dem iMac ist keine Installation über Safari möglich („Zum Dock“ erst ab macOS 14), Offline im Browser-Tab funktioniert (ADR 0006).
- Schaltungen: **parametrierbare Szenen**, freier Sandkasten erst in v1.2 (ADR 0003).
- Normen: ausschließlich **CEI / CEI EN / IEC**, keine DIN/VDE-Bezüge – auch nicht in Kommentaren.
- Barrierefreiheit: **WCAG 2.1 AA** ist Abnahmekriterium jedes Moduls (axe ohne Befund, Tastatur, Screenreader-Texte, `forced-colors`, reduzierte Bewegung).
- Performance: **< 16 ms pro Frame bei 4-facher CPU-Drosselung** ist Abnahmekriterium (gemessen beim Regler-Ziehen, p95).
- Sprache: Deutsch in du-Form, Glossar DE ↔ IT.
- Datenschutz: kein Login, kein Tracking, keine personenbezogenen Daten.

## 14. Annahmen (bitte bei Bedarf korrigieren)

1. ~~Szenen statt freiem Editor~~ → entschieden, siehe § 13. Jedes Modul bringt vorgefertigte, parametrierbare Schaltungen mit (z. B. Reihenschaltung mit 2–6 Widerständen). Auf dem Breadboard kann man Messleitungen setzen und Drahtbrücken ziehen/stecken, aber keine beliebigen Schaltungen bauen. Ein freier „Sandkasten“ wäre ein Kandidat für v1.2.
2. Die 9-V-Batterie hat standardmäßig einen Innenwiderstand von 0 Ω (ideal). Ein „realer“ Wert (≈ 1–2 Ω) lässt sich zuschalten.
3. Das Multimeter hat feste Messbereiche (200 mV … 600 V, 200 µA … 10 A, 200 Ω … 20 MΩ), eine 3½-stellige Anzeige (±1999 Digits) und Messkategorie CAT III 600 V (nur als Beschriftung).
4. ~~Zielgeräte~~ → festgelegt in § 13 und ADR 0006.
5. Hosting: siehe § 13.

## 15. Projektstand (zuletzt aktualisiert: 11. Dezember 2026)

### Fertig

| Phase                               | Inhalt                                                                                                                                                                                                                                                                                                                                       | Stand                 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| 1 Plan                              | PLAN.md, ADR 0001–0006, CLAUDE.md, 10 Subagenten                                                                                                                                                                                                                                                                                             | erledigt              |
| 2 Fundament                         | Repo, CI (Lint, Typecheck, Kontrast, Coverage, Build, E2E), Deploy auf Pages, PWA, Design Tokens, Basiskomponenten, App-Shell                                                                                                                                                                                                                | gemergt (PR 1), live  |
| 3 Engine                            | MNA-DC-Solver, Sicherungen, Kurzschluss/Floating-Node, Multimeter-Modell, Einheiten, E12/E24; Physik-Review freigegeben, Coverage 99 %                                                                                                                                                                                                       | gemergt (PR 18)       |
| 4 MVP – Bausteine                   | Schaltplan CEI EN 60617 mit Zählpfeilen und Stromfluss, Farbcode CEI EN 60062, Diagramme (uPlot) mit Tabelle/Tastatur/Overlay-Markierungen, Aufgabenprüfung ±2 %, Glossar DE↔IT, gemeinsame Modul-Ansichten                                                                                                                                  | gemergt (PR 19)       |
| 4 MVP – Modul **Ohmsches Gesetz**   | Entdecken (Stromkreis, Regler U/R mit E12-Werten, Formeldreieck, U-I-Kennlinie mit Messpunkten und Vergleichsgerade, Überlast-Warnung > 0,25 W, Forscheraufträge), Erklären, Üben (3 Stufen, Neue Werte, Tipp, Lösung, Seed-Links)                                                                                                           | gemergt (PR 19), live |
| 4 MVP – Modul **Reihenschaltung**   | Entdecken (2–6 Widerstände E12, Amperemeter mit Autorange an jeder Messstelle I, I₂ …, Messwerte eintragen und prüfen, Shunt-Abweichung erklärt, Sicherungswarnung > 200 mA, Spannungsbalken U₁ + U₂ + … = U, Arbeitsblatt-Beispiel 9 V / 100–470 Ω), Erklären, Üben                                                                         | gemergt (PR 20)       |
| 4 MVP – Modul **Parallelschaltung** | Entdecken (2–6 Zweige E12, Amperemeter mit Autorange in Hauptleitung I und jedem Zweig I₁ …, Messwerte prüfen, Knotenregel mit Messgeräte-Abweichung, Sicherungswarnung, Balken I₁ + … = I, Beispiel 12 V / 1–2,2–4,7 kΩ), Erklären, Üben                                                                                                    | gemergt (PR 21)       |
| 4 MVP – Modul **Multimeter**        | Entdecken (Messplatz Quelle/S₁/R₁/Drahtbrücke/R₂, Messspitzen ziehen oder per Auswahl an A–D, Drehschalter Aus/V/Ω/mA/10 A mit Messbereich, Gerätesicherung bleibt durchgebrannt bis „ersetzen“, Hinweise OL/Err/Amperemeter parallel/Voltmeter in Reihe/vertauschte Leitungen/Bereich zu groß, 4 Messaufträge), Erklären, Üben (3 Vorlagen) | gemergt (PR 22)       |
| 4 MVP – Modul **Breadboard**        | Entdecken (Steckbrett 9 V mit R₁/R₂ in Reihe oder parallel, synchron mit dem Schaltplan, Kontaktreihen hervorheben, Farbcode-Karte, Fehlersuche mit drei Aufbauten und Diagnose), Erklären, Üben (3 Vorlagen)                                                                                                                                | gemergt (PR 23)       |
| 5 Modul **LED**                     | Engine: Shockley-LED mit Newton-Raphson, Durchbrennen > 30 mA. Entdecken (U, Vorwiderstand E12, Farbe, Umdrehen, Kennlinien rot/grün/blau mit Arbeitspunkt, LED bleibt durchgebrannt bis „ersetzen“, Warnungen Sperrspannung/Überlast), Erklären, Üben (5 Vorlagen)                                                                          | gemergt (PR 25), live |
| 5 Modul **Kondensator**             | Engine: Kondensator + `solveTransient`. Entdecken (RC-Glied, Schalter Laden/Entladen, Wiedergabe 1 τ/s und Zeitregler, einzeln/parallel/Reihe, u(t) und i(t) mit 1 τ … 5 τ, τ-Tabelle), Erklären, Üben (6 Vorlagen)                                                                                                                          | gemergt (PR 26), live |
| 5 Modul **Spule**                   | Engine: Spule (DC-Kurzschluss, Begleitmodell in `solveTransient`), `analytic/rl.ts`. Entdecken (RL-Glied mit Umschalter Ein/Aus, Entladewiderstand R_E 100 Ω/1 kΩ/10 kΩ, Spannungsspitze −I·(R + R_E), Wiedergabe und Zeitregler, i(t) und u_L(t), τ-Tabelle), Erklären, Üben (5 Vorlagen)                                                   | gemergt (PR 29), live |
| 5 Modul **Gemischte Schaltungen**   | Engine: Reihen-Parallel-Netze (`Network`, `reduceNetwork`, `mixedNetwork`). Entdecken (drei Grundschaltungen, U und E12-Widerstände, „Zusammenfassen“ Schritt für Schritt bis R_ges mit markierter Gruppe, Formel und Ansage, Wertetabelle), Erklären, Üben (5 Vorlagen mit Schaltplan)                                                      | gemergt (PR 30), live |

| 5 Modul **Superkondensator** (Arbeitsblatt, Teil 1: Gleichstrom) | Engine: LED mit `uf`, Amperemeter mit `shunt`/`fuse: null`, gepolter Kondensator, `devices/supercap.ts`. Entdecken (vorgebaute Versuche Abb. 1/2/3/6/7, Ideal/Realistisch, Netzgerät mit Strombegrenzung 0,3 A, Stoppuhr und Zeitraffer, Entladestation, Messtabelle als TSV, Diagramme im Arbeitsblatt-Raster mit PNG-Export, Fehler Nennspannung/Stoßspannung/Kurzschluss/Polung/LED), Erklären, Üben (5 Vorlagen) | gemergt (PR 31), live |
| 5 Modul **Superkondensator** (Teil 2: Wechselstrom und Oszilloskop) | Engine: komplexe MNA `solveAC` (Effektivwert-Zeiger), `rcWave` (eingeschwungenes RC-Glied, Rechteck/Sinus), `capacitiveReactance`. Entdecken: Stufe 3a Abb. 4 (Reihe mit Messwiderstand, Messspitzen A–E) und Abb. 5 (parallel, vier Amperemeter), Messtabellen mit „selbst rechnen“, Bonus Abb. 8 (Funktionsgenerator, RC-Glied, Zweikanal-Oszilloskop mit Zeitbasis, V/Teil, Cursor, Hüllkurve, PNG-Export). Erklären (+2 Abschnitte), Üben (+3 Vorlagen), Glossar (Blindwiderstand, Effektivwert, Funktionsgenerator, Oszilloskop) | gemergt (PR 32), live |
| 6 Modul **Transformator** | Engine: `transformer` in `solveAC` (ideal: ü und Durchflutung; realistisch: R₁/R₂, L₁, k, R_Fe), DC/Transient als Widerstände, `transformerAC`, `LAB_TRANSFORMER`. Entdecken (Versuchstrafo 250/500/1000 Wdg, Wechsel/Gleich, Ideal/Realistisch, Last offen bis 470 Ω, A₁/V₁/A₂/V₂, ü/P₁/P₂/η, Oszilloskop u₁/u₂ mit Phasenlage, Warnung ab 24 V~, Strombegrenzung 5 A bei Gleichspannung), Erklären (6 Abschnitte inkl. Sicherheitstransformator CEI EN 61558-2-6, SELV), Üben (5 Vorlagen), Glossar | gemergt (PR 34), live |
| 6 Modul **Schwingkreis** | Engine: `analytic/rlc.ts` (f₀, Grenzwiderstand, Güte, Dämpfungsfall, freie Schwingung in allen drei Fällen, Reihen- und Parallelresonanz), gegen `solveTransient`/`solveAC` getestet. Entdecken: Freie Schwingung (Laden/Schwingen, Wiedergabe und Zeitregler, Energiebalken W_C/W_L/W_R, u_C und i mit 1 T₀ … 4 T₀, Dämpfungsfall mit 2√(L/C)) und Resonanz (Reihe oder Parallel mit R_p am Generator 1 V / 50 Ω, Kurven I(f) und U_C/U_L bzw. U_p von 0,2 f₀ bis 3 f₀, Güte Q). Erklären (6 Abschnitte), Üben (5 Vorlagen), Glossar | gemergt (PR 35), live |
| 6 **Lehrer- und Präsentationsmodus** | Lehrermodus (Einstellung): Aufgabe teilen als Link + QR-Code (`uqr`, Fehlerkorrektur M), Lösungsweg sperren (`?loesung=aus`), Präsentationsmodus in der Werkzeugleiste (Schrift × 1,5, Seitenleiste eingeklappt, Vollbild; Esc beendet). Seite Glossar DE/IT mit Suche und Sortierung. Werte im Entdecken per Link: eigener PR | gemergt (PR 36), live |
| 6 **Lehrermodus, Teil 2: Versuch teilen** | Knopf „Versuch teilen“ in der Werkzeugleiste (Entdecken, Lehrermodus): Link + QR-Code mit den aktuellen Reglerstellungen (`#/ohm?ansicht=entdecken&r=470&u=9`, Werte lesbar statt Indizes). `usePreset`-Hook mit Codecs in allen zwölf Modulen; Link öffnet Entdecken (auch im selben Tab), Adresse wird danach aufgeräumt, Hinweis „Von deiner Lehrkraft eingestellt“. Werkzeugleiste bricht bei schmalen Fenstern um. Dazu Fix `fix/loesung-sperre`: gesperrter Lösungsweg gilt auch im Lehrermodus, „Sperre aufheben“ | gemergt (PR 37, 38), live |
| 6 **Lehrermodus, Teil 3: Lehrercode** | Lehrermodus nur mit Code (Secret `LEHRERCODE`, im Build nur PBKDF2-SHA-256-Prüfwert, Prüfung per WebCrypto, pro Gerät freischalten/abmelden, 5 Versuche dann 30 s Pause). Gesperrte Aufgaben-Links verpackt (`?a=`, Prüfsumme), veränderte Links zeigen „Link unvollständig“. CI baut für die E2E-Tests mit einem öffentlichen Testcode, Deploy mit dem Secret | `feat/lehrercode`, PR offen |
| 6 Modul **Magnetfeld & Induktion** + hps-Versuchsplätze | Engine: `devices/magnetics.ts` (Kennlinie Elektroblech, magnetischer Kreis mit Luftspalt, Haltekraft, F = B·I·l, Magnet in Spule, Faraday-Versuch, `hpsTransformer`). Entdecken: Elektromagnet, Leiter im Magnetfeld, Induktion (Magnet/Faraday mit Oszilloskop). Transformator: Versuchsplatz hps-Koffer; Spule: Werte vom hps-Koffer. Erklären (8), Üben (5), Glossar (+9) | `feat/magnetfeld`, PR offen, Reviews (Physik, A11y) noch offen |

Prüfstand `feat/magnetfeld`: 1457 Unit-Tests, 175 E2E-Tests (chromium-desktop) grün. Werte abgestimmt auf das hps-Lösungsheft (16.2/16.3, 14.2) und den Lernpfad Magnetismus (Arbeitsblätter 2AEL). Reviews `physics-reviewer` und `accessibility` stehen noch aus (`/modul-abschluss magnetfeld`).

Prüfstand `feat/lehrercode`: 1392 Unit-Tests, 501 E2E-Tests (Chromium-Projekte, Build mit Testcode) grün. Klartext-Code nicht im Bundle (geprüft). Review: `docs/reviews/phase6-lehrercode-a11y.md` (keine Physik-Änderung).

Prüfstand `feat/lehrermodus-entdecken`: 1376 Unit-Tests (u. a. Rundlauf aller zwölf Module: eigener Link ergibt denselben Stand), 498 E2E-Tests (Chromium-Projekte) grün, Coverage gesamt 98,3 %. Review: `docs/reviews/phase6-versuch-teilen-a11y.md` (keine Physik-Änderung, daher kein Physik-Review).

Prüfstand `feat/lehrermodus`: 1348 Unit-Tests, 486 E2E-Tests (Chromium-Projekte) grün, Coverage gesamt 98,3 %. QR-Code mit jsQR und ZXing in Light, Dark, Kontrastdesign, Beamer 1280 × 720 und auf 30 % verkleinert fehlerfrei gelesen. Frame-Budget (4×) Tippen im Glossar p95 16,7–16,8 ms. Review: `docs/reviews/phase6-lehrermodus-a11y.md` (keine Physik-Änderung, daher kein Physik-Review).

Prüfstand `feat/schwingkreis`: 1336 Unit-Tests, 459 E2E-Tests (Chromium-Projekte) grün, Coverage gesamt 98,3 %. Frame-Budget (4×): Frequenzregler Reihe/Parallel p95 16,7–16,8 ms, Wiedergabe p95 16,7–16,8 ms, C/L/R meist 16,7 ms (einzelne Läufe 33 ms), Zeitregler vor der Korrektur p95 33 ms in 4 von 6 Läufen (jetzt Schaltplan über `useDeferredValue`). Beide Versuche bleiben eingehängt (Fokus und Einstellungen beim Wechsel erhalten). Reviews: `docs/reviews/phase6-schwingkreis-physik.md`, `docs/reviews/phase6-schwingkreis-a11y.md`.

Prüfstand `feat/transformator`: 1267 Unit-Tests, 417 E2E-Tests (Chromium-Projekte) grün, Coverage gesamt 98,3 %. Frame-Budget (4×, alle Regler über `useDeferredValue`, Oszilloskop zeichnet einmal je Änderung): Spannungsregler p95 33,3 ms, keine Long Tasks; Spulen/Lasten schnell anklicken p50 16,7 ms, p95 50–67 ms (vorher 83–150 ms). Reviews: `docs/reviews/phase6-transformator-physik.md`, `docs/reviews/phase6-transformator-a11y.md`.

Prüfstand `feat/superkondensator-ac`: 1194 Unit-Tests, 387 E2E-Tests (Chromium-Projekte) grün, Coverage gesamt 98,4 %. Frame-Budget (4×, `useDeferredValue` für Schaltplan und Kurven): Frequenz Abb. 8 p95 16,8–33 ms, 4–6 % Frames > 20 ms, keine Long Tasks (vorher p95 100–167 ms); Frequenz Abb. 5 p95 16,7 ms; Cursor als Overlay p95 16,7–33 ms. Reviews: `docs/reviews/phase5-superkondensator-ac-physik.md`, `docs/reviews/phase5-superkondensator-ac-a11y.md`.

Prüfstand `feat/superkondensator`: 1147 Unit-Tests, 360 E2E-Tests (Chromium-Projekte) grün. Alle Referenzwerte aus Abschnitt 6 der Anweisung als Tests (≤ 2 mV / 0,1 mA). Frame-Budget (4×): Wiedergabe ×600 p95 16,7–16,8 ms; Regler ziehen (aus) p95 16,7–33 ms, während der Wiedergabe 33 ms; einmalige Rechnung nach Stillstand des Reglers bis ≈ 200 ms. Reviews: `docs/reviews/phase5-superkondensator-physik.md`, `docs/reviews/phase5-superkondensator-a11y.md`.

Prüfstand `feat/gemischt`: 1048 Unit-Tests, 330 E2E-Tests (Chromium-Projekte) grün. Frame-Budget (4×): Klicks „Zusammenfassen“ p95 33–50 ms (vorher 50–67 ms), Regler U p95 33–50 ms wie die Reihenschaltung im selben Lauf; Rest ist React-Rendering des Schaltplans. Modul-Chunk 9,7 kB (ohne framer-motion). Reviews: `docs/reviews/phase5-gemischt-physik.md`, `docs/reviews/phase5-gemischt-a11y.md`.

Prüfstand `feat/spule`: 978 Unit-Tests, 288 E2E-Tests (Chromium-Projekte) grün. Frame-Budget (4×): Wiedergabe 15 % Frames > 20 ms (Kondensator im selben Lauf 16 %), p95 33 ms wie beim Kondensator. Reviews: `docs/reviews/phase5-spule-physik.md`, `docs/reviews/phase5-spule-a11y.md`.

Prüfstand `feat/kondensator`: 909 Unit-Tests, 258 E2E-Tests (Chromium-Projekte) grün. Frame-Budget (4×): Zeitregler und Wiedergabe p95 16,8–33 ms (Raute als Overlay, keine Canvas-Neuzeichnung), Spannungsregler nach `useDeferredValue` 8 % verlorene Frames (vorher 81 %). Reviews: `docs/reviews/phase5-kondensator-physik.md`, `docs/reviews/phase5-kondensator-a11y.md`.

Prüfstand `feat/led`: 827 Unit-Tests, 228 E2E-Tests (Chromium-Projekte) grün. Kennlinie wird beim Regeln nicht mehr neu gezeichnet (`Chart`-Präfixe hängen nur an Zahlen); Frame-Zeiten im Bereich des Ohm-Moduls. Reviews: `docs/reviews/phase5-led-physik.md`, `docs/reviews/phase5-led-a11y.md`.

Prüfstand `feat/breadboard`: 751 Unit-Tests, 198 E2E-Tests (Chromium-Projekte) grün. Frame-Budget (4× Drosselung, 15 Eingaben/s): Bauteile wählen und Aufbau wechseln p95 16,8 ms, R-Stepper und Reihe/Parallel p95 33,3 ms (Rest: Framer-Thumbs im `SegmentedControl`, siehe offene Punkte). Reviews: `docs/reviews/phase4-breadboard-physik.md`, `docs/reviews/phase4-breadboard-a11y.md`.

Prüfstand `feat/meter`: 710 Unit-Tests, 156 E2E-Tests (Chromium-Projekte) grün. Frame-Budget Regler U p95 16,8 ms, Messspitze ziehen p95 16,7 ms (4× Drosselung). Reviews: `docs/reviews/phase4-meter-physik.md`, `docs/reviews/phase4-meter-a11y.md`.

Parallelschaltung: Reviews `docs/reviews/phase4-parallel-physik.md`, `docs/reviews/phase4-parallel-a11y.md`.

Reihenschaltung: Frame-Budget Reihenschaltung p95 16,8 ms bei 4× Drosselung (vorher 33 ms). Reviews: `docs/reviews/phase4-series-physik.md`, `docs/reviews/phase4-series-a11y.md`.

Ohm-Modul: Physik-Review bestanden (`docs/reviews/phase4-mvp-inhalte.md`); Accessibility-Review bestanden mit Hinweisen (`docs/reviews/phase4-ohm-a11y.md`); Frame-Budget eingehalten (p95 16,8 ms bei 4× Drosselung, vorher 33,4 ms).

Wiederverwendbar: `seriesScene`/`parallelScene` mit Amperemeter (`ammeter`), `meterBenchScene` mit Messpunkten, `MeterDisplay` (+ `status`) und `meterSpoken`, `autorange` (Bereichswahl), `SumBar` (Maschen-/Knotenregel), `SchematicView` mit `selectable`, `extend` und `overlay`, `SegmentedControl` mit `wrap`, `activation="manual"` und `ariaLabel` je Option.

### Als Nächstes (je Modul ein Branch und ein PR)

1. **Fix Lösungs-Sperre** (`fix/loesung-sperre`) und **Versuch teilen** (`feat/lehrermodus-entdecken`) – CI abwarten, mergen.
2. Danach v1.1 abschließen (Gerätetest nach `docs/testing/geraetetest.md`).
3. Jedes Modul mit `/modul-abschluss <modul>` abschließen (Skill in `.claude/skills/modul-abschluss/`).

### Offene Punkte

- `Stepper`: Wert wird mit Symbol angesagt („270 Ω“); Prop `formatSpoken` wie beim `Slider` ergänzen (alle Module, `docs/reviews/phase5-gemischt-a11y.md`, Befund 12).
- Superkondensator: Lehrer-Modus (Referenzkurven/-tabellen, Soll-Kurve) kommt mit Phase 6; „Hilfe: Schaltung vorgebaut“ entfällt, weil die Versuche vorgebaut sind (ADR 0003); Fehler „Voltmeter in Reihe / Amperemeter parallel“ sind im Modul Multimeter abgedeckt, nicht im Versuch. Vorgabe widerspricht sich bei „LED aus“ (< 0,5 mA vs. Ende ≈ 3 h bei 2,2 V, das ist 1 mA) – Lehrkraft fragen. Offene Hinweise: Minuten in Sekunden-Lücken (Physik H6), Symbol im `QuantityBadge` immer kursiv (a11y 18), Regler bei laufender Wiedergabe p95 33 ms. Teil 2 (Kondensatortoleranz ±10 % bestätigt): Schaltplanbeschriftungen berühren sich in Abb. 4/5, Rasterkontrast im Oszilloskop, Einheiten in `aria-valuetext` ausschreiben (alle Module), Schaltplantext bei 320 px (a11y-Hinweise 9, 11, 15, 16).
- Transformator: Schaltzeichen mit einem Kernstrich – gegen das an der Schule verwendete Normblatt CEI EN 60617 prüfen (Physik 15). `--font-scale: 2` bei breiten Fenstern macht die Simulationsspalte zu schmal (alle Module, a11y 12); Rasterkontrast im Oszilloskop (a11y 11); Frame-Budget beim Umschalten p95 50–67 ms (Rastern/Style).
- Versuch teilen: geteilt werden die Regler, nicht Wiedergabe/Zeit, Messpunkte oder Messspitzen; Superkondensator nur Aufbau und Rechenmodell (Regler je Aufbau folgen bei Bedarf). Ansicht-Reiter im Präsentationsmodus bei 320/375 px abgeschnitten (alle Module, a11y 9).
- Lehrermodus: `SegmentedControl` ohne `lang` je Option („Italiano“ wird deutsch vorgelesen, a11y 9). Präsentationsmodus ohne eigenes Kontrastschema für Beamer (PLAN § 8 „hoher Kontrast“) – an echtem Beamer prüfen.
- Schwingkreis: `texToSpeech` liest Brüche mit Summen mehrdeutig und Einheiten in Formeln als Buchstaben („1 H“), Lücken sagen „in Millisekunde“ (alle Module, a11y 5, 8b). Kreisstrom im Parallelkreis nicht sichtbar (Physik 11).
- Gemischte Schaltungen: Ersatzwiderstand im Schaltplan nennt seine Zusammensetzung nicht (`spokenName`, Befund 14); Glossar ohne R_eq/R_tot (Physik H7); Leistungsspalte in Entdecken (Physik H2).

- ~~`SegmentedControl`: Auswahlmarke per CSS-Transition statt Framer-`layoutId`~~ – erledigt auf `fix/segmented-control`. Rest beim schnellen Klicken (≈ 15/s, 4× Drosselung): Stepper p95 33 ms durch React-Rendering selbst, kein erzwungenes Layout mehr.
- Breadboard bei 320 px: Batterie über das Brett setzen; ~~Leerzeichen vor Einheit/% einheitlich U+202F~~ – erledigt auf `fix/segmented-control`.

- ~~GapInput: Antippen der Einheit setzt den Fokus nicht ins Feld~~ – behoben auf `feat/series`.
- **Frame-Budget Reihen- und Parallelschaltung bei schnellen Eingaben** (Parallel: 6 Zweige, eine Eingabe pro Frame → 33 % Frames > 20 ms, `docs/reviews/phase4-parallel-a11y.md`). Reihenschaltung: p95 16,8 ms mit dem Messverfahren des Ohm-Reviews, aber 33 ms bei 60 Eingaben/s (`docs/reviews/phase4-series-a11y.md`, Befund 5). Auf echtem Chromebook nachmessen; ggf. Schaltplan-Szene nur bei Änderung von Widerständen/Messstelle neu bauen.
- **Multimeter bei 320 px:** Ablage der Messspitzen sowie B und C liegen außerhalb des sichtbaren Schaltplan-Ausschnitts (eigener Scrollbereich); Bedienung über die Auswahl bleibt vollständig (`docs/reviews/phase4-meter-a11y.md`, Befund 5).
- **Kennlinien-Tabelle (`Chart`)**: „–“ steht sowohl für „kein Wert“ als auch für „außerhalb des Bereichs“; Markierungen wie „Arbeitspunkt“ erscheinen als leere Spalte (`docs/reviews/phase5-led-a11y.md`, Befund 6 b/c).
- **Gerätetest** nach `docs/testing/geraetetest.md` steht aus: VoiceOver auf dem iPad, NVDA unter Windows 11, echtes Windows-Kontrastdesign, Frame-Messung auf einem echten Chromebook.
- **Engine `solveTransient`:** Bei linearen Schaltungen mit festem Δt ist die Matrix in allen Schritten gleich; LU-Zerlegung einmal rechnen (≈ 5,7 ms je Neuberechnung bei 4× Drosselung, `docs/reviews/phase5-kondensator-a11y.md`, Befund 5b).
- **Kondensator:** gepoltes Elko-Schaltzeichen (CEI EN 60617) ab 1 µF; Kapazitäten wahlweise in µF statt „1 mF“; Strombeschriftung i berührt „10 kΩ“ (Befund 16); Schaltplantexte bei 320 px 9 px groß (alle Module).
- **Spule:** Wicklungswiderstand `R_w` offen (zählt bisher zu R); Trapezregel schwingt bei h > 2 τ und Spule ohne Strompfad meldet kein Ereignis (für den Schwingkreis wichtig, `docs/engine-api.md`); Wiedergabe mit offenen Tabellen verliert mehr Frames als beim Kondensator (Performance-Trace); Minuszeichen U+2212 in `engine/units`; Badge τ heißt für Screenreader „Zeit“ (auch Kondensator); Hinweis zur Spitze nach Regleränderung im Zustand Aus (`docs/reviews/phase5-spule-a11y.md`, Befunde 8–14).
- Optional: I einmal ansagen, kurz nachdem der Regler losgelassen wurde.
- **Glossar – Bestätigung durch den Lehrer ausstehend:** resistenza di limitazione, potenza nominale (potenza dissipabile), funzionamento a vuoto, serie normalizzata.

### Arbeitsweise

Branch pro Modul → Subagenten **nacheinander** bauen (`physics-engine` → `circuit-visualizer` → `charts` → `didactics`; parallel nur, wenn der Nutzer es ausdrücklich wünscht; kleine Änderungen ohne Subagent) → alle Prüfungen lokal grün → Reviews (`physics-reviewer`, `accessibility` inkl. Frame-Messung) → Screenshots Light/Dark/iPad in `docs/screenshots/` → CHANGELOG → push → Nutzer öffnet PR → CI abwarten → Nutzer merged → Pages-Deploy läuft automatisch. Diesen Abschnitt nach jedem Merge aktualisieren.
