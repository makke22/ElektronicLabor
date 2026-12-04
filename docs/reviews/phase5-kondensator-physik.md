# Physik-Review Phase 5 – Modul „Kondensator“ (Issue #12)

- **Branch:** `feat/kondensator` · **Diff:** `aa2536f..6273a05` (Commits `f5440de` Engine, `d729c12` Szene/Inhalte, `ac13e37` Entdecken, `6273a05` Tests/Glossar; 29 Dateien, +1806/−15)
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-04
- **Ergebnis:** **Freigabe nach Behebung von B1.** Die Zeitrechnung (Halten bei t = 0, zwei Schritte Euler rückwärts, danach Trapezregel) ist richtig hergeleitet. Laden, Entladen, Parallel- und Reihenschaltung stimmen mit meinen analytischen Lösungen überein. Bei h = τ/400 liegt die größte Abweichung bei 6,2 · 10⁻⁶ (bezogen auf U bzw. U/R), bei der Schrittweite der Entdecken-Ansicht (τ/80) bei 1,5 · 10⁻⁴. Der Entladestrom ist negativ, der Startwert bei t = 0 stimmt, und die Reihenschaltung mit Anfangsspannungen rechnet richtig. Es gibt einen Fehler in der Übung „Entladen“: Mit dem Tabellenwert aus dem Hinweis (14 % nach 2 τ) wird jede Aufgabe mit n = 2 als falsch gewertet (B1). Die übrigen Punkte betreffen Formelzeichen, das Vorzeichen des Entladestroms in der Übung und die Dokumentation.
- **Tests:** `npx vitest run --maxWorkers=2 src/engine/transient src/circuit-view/scene.test.ts src/modules/capacitor src/content/modules/exercises.test.ts src/content/__review__ src/engine/__review__` → 9 Dateien, 442 Tests grün. `git diff aa2536f..HEAD | grep -niE "\bDIN\b|\bVDE\b"`: kein Treffer. Im ganzen Repo stehen DIN/VDE nur in den Prüflisten „keine DIN/VDE-Verweise“ (`.github/`). Das war schon vorher so und ist kein Befund.

## 1 Referenzwerte (nachgerechnet)

Ich habe unabhängig gerechnet, mit Vitest-Wegwerftests im Scratchpad (eigene Konfiguration, `--maxWorkers=2`). Die Sollwerte habe ich selbst hergeleitet, ohne `analytic/rc.ts` zu verwenden:

- Laden von u₀ auf U: u_C(t) = U + (u₀ − U)·e^(−t/τ), i(t) = (U − u₀)/R · e^(−t/τ)
- Entladen von U₀: u_C(t) = U₀·e^(−t/τ), i(t) = −U₀/R · e^(−t/τ) (Zählrichtung von R1: k → c, also Ladestrom positiv)
- Reihe mit Anfangsspannungen u₀₁, u₀₂: ΔQ(t) = (U − u₀₁ − u₀₂)·C_ges·(1 − e^(−t/τ)), u_C1 = u₀₁ + ΔQ/C₁, u_C2 = u₀₂ + ΔQ/C₂

Toleranz 0,1 %.

### 1.1 Genauigkeit gegen die Schrittweite (9 V, 1 kΩ, 100 µF, tEnd = 5 τ)

| Schritte | h     | max. Fehler u/U | max. Fehler i/I₀ | u(1 τ)/U  | u(5 τ)/U  | Bewertung                      |
| -------- | ----- | --------------- | ---------------- | --------- | --------- | ------------------------------ |
| 2000     | τ/400 | 6,2 · 10⁻⁶      | 6,2 · 10⁻⁶       | 63,2118 % | 99,3262 % | ✔ (Soll 63,2121 / 99,3262 %)   |
| 400      | τ/80  | 1,5 · 10⁻⁴      | 1,5 · 10⁻⁴       | 63,2068 % | 99,3261 % | ✔ (Entdecken-Ansicht)          |
| 100      | τ/20  | 2,2 · 10⁻³      | 2,2 · 10⁻³       | 63,1298 % | 99,3253 % | ✘ > 0,1 %                      |
| 50       | τ/10  | 7,7 · 10⁻³      | 7,7 · 10⁻³       | 62,8902 % | 99,3226 % | ✘                              |
| 5        | τ     | 0,13            | 0,85 (relativ)   | 50,0 %    | 99,07 %   | ✘, aber stabil, kein Schwingen |

Der Fehler ist unabhängig von U, R und C (geprüft: 12 V/4,7 kΩ/47 µF, 9 V/10 kΩ/100 µF, 4,5 V/100 kΩ/1000 µF, 1 V/1 kΩ/1 µF, 12 V/100 kΩ/1 µF, alle mit 1,51 · 10⁻⁴ bei 400 Schritten). Auch bei groben Schritten gibt es kein Überschwingen. Der Euler-Start dämpft wie beabsichtigt.

### 1.2 Startwert, Vorzeichen, Szene `rcScene` (je 2000 und 400 Schritte)

| Fall                                    | Soll                                | Engine                                                          |     |
| --------------------------------------- | ----------------------------------- | --------------------------------------------------------------- | --- |
| Laden, t = 0                            | u_C = 0, i = U/R = 9 mA             | u_C = 2,2 · 10⁻⁸ V (Haltefehler i·h/(10⁶·C)), i = 8,99999998 mA | ✔   |
| Nachladen von 4 V auf 9 V               | u(0) = 4 V, i(0) = 5 mA             | 4,00000006 V, 4,9999999 mA; max. Fehler 1,5 · 10⁻⁴ (400)        | ✔   |
| Entladen (Szene, single, 10 kΩ, 100 µF) | i_R1(0) = −U₀/R = −893,936 µA       | −893,936 µA, i_C1 negativ, i_S2 positiv (k → 0), i_U1 = 0       | ✔   |
| Entladen (Szene, parallel 22 + 47 µF)   | i_C1 : i_C2 = 22 : 47, Summe = i_R1 | i_C1(0) = −285,02 µA = 22/69 · i_R1                             | ✔   |
| Entladen (Szene, Reihe 22 + 47 µF)      | i_C1 = i_C2 = i_R1                  | −893,936 µA                                                     | ✔   |
| Laden/Entladen alle drei Anordnungen    | max. Fehler u und i                 | 6,2 · 10⁻⁶ (2000) bzw. 1,5 · 10⁻⁴ (400), keine Events, ok       | ✔   |
| Reihe 22 + 47 µF nach 5 τ               | u_C1 : u_C2 = 47 : 22 = 2,136       | 6,0891 V : 2,8502 V = 2,136                                     | ✔   |

### 1.3 Reihenschaltung mit Anfangsspannungen (12 V, 1 kΩ, 10 µF + 40 µF, 2000 Schritte)

| u₀₁ / u₀₂  | Soll i(0) | Engine i(0)   | Endwerte nach 5 τ (Soll bei t → ∞) | max. Fehler u_C1 / u_C2 / i          |     |
| ---------- | --------- | ------------- | ---------------------------------- | ------------------------------------ | --- |
| 3 V / 1 V  | 8,000 mA  | 7,99999998 mA | 9,3569 / 2,5892 V (9,40 / 2,60 V)  | 3,3 · 10⁻⁶ / 8,3 · 10⁻⁷ / 4,1 · 10⁻⁶ | ✔   |
| −2 V / 5 V | 9,000 mA  | 8,99999998 mA | 5,1515 / 6,7879 V (5,20 / 6,80 V)  | 3,7 · 10⁻⁶ / 9,3 · 10⁻⁷ / 4,7 · 10⁻⁶ | ✔   |
| 6 V / 6 V  | 0         | 0             | 6 / 6 V                            | 10⁻¹⁶                                | ✔   |

Die Spannungsteilung U_C1 : U_C2 = C₂ : C₁ gilt nur bei gleicher Ladung, also wenn beide vorher leer waren. In der Entdecken-Ansicht bleibt sie erhalten, weil die beiden Kondensatoren immer gemeinsam geladen und entladen werden und das Ändern einer Kapazität beide leert (`CapacitorDiscover.tsx:439–457`). ✔

### 1.4 Sonderfall (in der UI nicht erreichbar)

Zwei parallele Kondensatoren mit verschiedenen Anfangsspannungen (10 V / 0 V, je 10 µF, 1 kΩ): Bei t = 0 gleichen sie sich sofort auf 5 V aus, ab dann rechnet die Engine richtig (u(5 τ) = 33,74 mV, Soll 33,69 mV). Im Schritt t = 0 meldet sie aber i_C1 = −50 000 A. Das ist ein Artefakt des Halteleitwerts (siehe H5).

### 1.5 Begleitmodell und Code

- `transient/solve.ts:92–97`: Halten bei t = 0 mit g = 10⁶·C/h, U = u₀. Euler rückwärts: g = C/h, U = uₙ ✔. Trapezregel: iₙ₊₁ = 2C/h·(uₙ₊₁ − uₙ) − iₙ ⇔ i = g·(u − (uₙ + iₙ/g)) mit g = 2C/h ✔.
- Bei k = 0 wird u₀ exakt übernommen, nicht der leicht abweichende berechnete Wert (`:122–123`) ✔. i(0) ist der Strom direkt nach dem Schalten (rechtsseitiger Grenzwert) ✔.
- `mna/solve.ts`: Der Kondensator ist im Gleichstromfall offen, in der Zeitrechnung ein Norton-Element `{ t: 'N', g, U }` ✔. Vorzeichen a → b wie beim Widerstand ✔.
- `analytic/rc.ts`: `seriesCapacitance`, `parallelCapacitance`, `rcChargeVoltage`/`rcChargeCurrent` stimmen mit meinen Formeln überein (u₀-Variante als Entladen mit U = 0) ✔.
- `validate.ts`: C > 0 und u₀ endlich ✔.
- Schaltzeichen `CapacitorSymbol` (`Symbols.tsx:109–116`): zwei gleich lange parallele Beläge mit Abstand, CEI EN 60617 (S00567) ✔. Umschalter aus S1/S2, nie beide zu (`scene.ts:445–446`) ✔. Beim Entladen liegt derselbe R1 im Entladekreis, also gleiches τ ✔.

### 1.6 Übungsvorlagen (je 2000 Seeds, Schülerweg mit angezeigten, gerundeten Werten)

| Vorlage               | Sollwerte | Schülerweg                                                            | Besonderheiten                                                    |     |
| --------------------- | --------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- | --- |
| `capacitor-tau`       | Abw. 0    | –                                                                     | τ = 1 ms … 100 s, Median 0,33 s, 10 % über 10 s (H7)              | ✔   |
| `capacitor-ladestrom` | Abw. 0    | i(τ) mit 0,37 statt e⁻¹: Abweichung 0,57 %, immer richtig             | i(0) = 45 µA … 12 mA                                              | ✔   |
| `capacitor-spannung`  | Abw. 0    | Tabellenwerte 63/86/95/98 %: alle 2000 richtig (Abw. ≤ 0,54 %)        | angezeigtes t gerundet: ≤ 0,23 % Abweichung                       | ✔   |
| `capacitor-entladen`  | Abw. 0    | **Tabellenwert 14 % bei n = 2: 692/2000 Aufgaben falsch** (u_C und i) | angezeigtes t gerundet: ≤ 0,98 % (H4); negatives i → „wrong“ (S2) | ✘   |
| `capacitor-parallel`  | Abw. 0    | –                                                                     | τ = 2,4 ms … 44 s; 230/2000 mit C₁ = C₂                           | ✔   |
| `capacitor-reihe`     | Abw. 0    | –                                                                     | Verhältnis ≤ 10 : 1, U₁ = 0,41 … 10,9 V                           | ✔   |

## 2 Blocker

**B1 – Übung „Entladen“: Der Tabellenwert im Hinweis führt bei 2 τ zu einer falschen Wertung.**
`src/content/modules/capacitor.ts:310`. Der Hinweis nennt „nach 2 τ 14 %“. Richtig ist e⁻² = 13,53 %. Wer mit 14 % rechnet, liegt 3,5 % daneben, also außerhalb von ±2 %. Das betrifft u_C und damit auch i = u_C/R in allen Aufgaben mit n = 2 (692 von 2000 Seeds, 34,6 %). Die Schülerin bzw. der Schüler hat genau so gerechnet, wie es der Hinweis sagt, und bekommt trotzdem „falsch“. Bei 1 τ (37 % statt 36,79 %, Abw. 0,57 %) und 3 τ (5 % statt 4,98 %, Abw. 0,4 %) passiert das nicht.
_Vorschlag:_ Im Hinweis genauere Werte angeben: „nach 1 τ 36,8 %, nach 2 τ 13,5 %, nach 3 τ 5,0 %“. Gleich in `explain` (`:126`) „noch 37 %“ belassen, aber in der Übung auf die genaue Formel verweisen. Alternativ n auf {1, 3} beschränken. Einen Referenztest ergänzen, der den Schülerweg mit Tabellenwerten für alle n prüft (wie `src/content/__review__/aufgaben.test.ts`).

## 3 Sollte

**S1 – Formelzeichen für Augenblickswerte: im Schaltplan und im Hinweis zur Reihenschaltung groß statt klein.**
Der Erklärtext legt richtig fest (`capacitor.ts:76`, CEI EN 60027-1): Zeitabhängige Größen schreibt man klein. Die Schaltplan-Beschriftung der Szene zeigt aber Momentwerte mit Großbuchstaben: `scene.ts:475` `U_R`, `:483` `I`, `:492/:498` `U_C1`/`U_C2`, `:509/:522` `U_C`. Der Text unter dem Schaltplan schreibt ebenfalls `U<sub>C1</sub>`/`U<sub>C2</sub>` (`CapacitorDiscover.tsx:275`), während die Anzeige darüber `u_C` und `i` zeigt.
_Vorschlag:_ `u_R`, `i`, `u_C`, `u_C1`, `u_C2` verwenden (Index aufrecht). Prüfen, ob `spokenSymbol` in `SchematicView.tsx:496` kleine Formelzeichen richtig vorliest. Die Quellenspannung `U` bleibt groß, weil sie konstant ist.

**S2 – Vorzeichen des Entladestroms: Die Übung widerspricht der Entdecken-Ansicht.**
In der Entdecken-Ansicht und in der Diagrammbeschriftung ist der Entladestrom negativ („negativ: Entladestrom fließt zurück“, `CapacitorDiscover.tsx:311`), und der Erklärtext betont die Gegenrichtung (`capacitor.ts:117`). Die Übung `capacitor-entladen` erwartet dagegen einen positiven Wert (`:307`, `uc / R`). Eine negative Eingabe wird in 2000 von 2000 Fällen als „wrong“ gewertet, mit dem Text „Hier ist ein positiver Wert gesucht“. Die Erklärung kennt außerdem keine Formel für den Entladestrom.
_Vorschlag:_ In der Frage den Betrag verlangen („Wie groß ist dann der Betrag des Entladestroms?“) oder die Lücke `|i|` beschriften. Im Abschnitt `entladen` (`:119–123`) die Formel ergänzen: $i(t) = -\frac{U_0}{R}\cdot \mathrm{e}^{-t/\tau}$, mit dem Satz „Das Minus heißt: Der Strom fließt aus dem Kondensator heraus.“

**S3 – Übung „Kondensatoren in Reihe“: Formelzeichen und Voraussetzung.**
`capacitor.ts:371–373`. (a) Die Lücke heißt `U_1`. In der Szene heißt die Quelle aber `U1`, das kann man verwechseln. Gemeint ist die Spannung an C₁. (b) „sind in Reihe an … geladen“ ist sprachlich holprig. Die Spannungsteilung gilt außerdem nur, wenn beide Kondensatoren vorher leer waren (siehe 1.3). Dasselbe gilt für den Merksatz in `:156`.
_Vorschlag:_ Lücke `U_\text{C1}`. Frage: „Zwei leere Kondensatoren mit … und … werden in Reihe an … geladen. Wie groß ist die Gesamtkapazität? Welche Spannung liegt am Ende an $C_1$?“ In `:156` ergänzen: „… wenn beide vorher leer waren.“

**S4 – `docs/engine-api.md:80`: Die Genauigkeitsangabe ist unvollständig.**
Dort steht „bei h = τ/400 an jeder Stützstelle < 0,1 %“. (a) Die Entdecken-Ansicht rechnet aber mit 400 Schritten über 5 τ, also h = τ/80 (`CapacitorDiscover.tsx:18`). Gemessen: 1,5 · 10⁻⁴, also ebenfalls unter 0,1 %. Dieser Wert steht aber nirgends. (b) Die 0,1 % beziehen sich auf U bzw. U/R. Relativ zum jeweiligen Augenblickswert ist der Fehler im ersten Schritt größer (h = τ/400: 0,125 %, h = τ/80: 0,6 %, jeweils bei u_C ≈ 0).
_Vorschlag:_ „Fehler bezogen auf U bzw. U/R: h = τ/400 → 6 · 10⁻⁶, h = τ/80 → 1,5 · 10⁻⁴ (Entdecken), ab h ≥ τ/20 über 0,1 %.“ Außerdem eine Mindestschrittzahl empfehlen (≥ 80 je τ).

## 4 Hinweise

**H1 – Eulersche Zahl aufrecht.** Nach CEI EN 60027-1 bzw. ISO 80000-2 wird e als mathematische Konstante aufrecht gesetzt. In KaTeX erscheint `e^{…}` aber kursiv: `capacitor.ts:66, 71, 121, 247, 251, 279, 284, 310, 315`. _Vorschlag:_ `\mathrm{e}`.

**H2 – Kommentar E-Reihe.** `capacitor.ts:9` nennt „E6“, die Werte 1 – 2,2 – 4,7 sind aber die E3-Reihe (eine Teilmenge von E6, CEI EN 60063). _Vorschlag:_ Kommentar auf „E3“ ändern.

**H3 – „1 mF“.** C = 1000 µF wird als „1 mF“ angezeigt (191/2000 `capacitor-spannung`, 205/2000 `capacitor-entladen`, ebenso im Regler). Auf Elkos steht „1000 µF“, und Lehrlinge kennen mF kaum. _Vorschlag:_ Kapazitäten in µF formatieren (z. B. Option `prefix: 'µ'` bei `fmt`/`formatQuantity` für F) oder einmal erklären, dass 1 mF = 1000 µF ist.

**H4 – Gerundete Zeit im Aufgabentext.** t = n·τ wird mit 3 Stellen angezeigt. Beispiel: 3 · 8,2 kΩ · 4,7 µF = 115,62 ms erscheint als „116 ms“, dann ist t/τ = 3,0099 statt 3. Die Musterlösung sagt „t/τ = 3“. Der Fehler bleibt unter 1 % und damit innerhalb der Toleranz. _Vorschlag:_ t mit 4 Stellen anzeigen oder in der Lösung „t/τ ≈ 3“ schreiben.

**H5 – Parallele Kondensatoren mit verschiedenen u₀.** Im Schritt t = 0 entsteht ein Stromstoß von i ≈ −50 kA (`transient/solve.ts:92`, HOLD_FACTOR). In der UI kommt das nicht vor. _Vorschlag:_ In `docs/engine-api.md` dokumentieren („Ladungsausgleich bei t = 0 wird nicht aufgelöst, i(0) ist dann bedeutungslos“) oder per `validateCircuit` warnen.

**H6 – Elko im Schaltbild.** Kapazitäten ab 1 µF bis 1000 µF sind in der Praxis fast immer Elkos. Der Text betont die Polung (`capacitor.ts:42`), das Schaltzeichen ist aber das ungepolte (S00567). _Vorschlag:_ Ab etwa 1 µF das gepolte Schaltzeichen nach CEI EN 60617 (S00571, mit „+“ am Knoten c) zeigen oder im Text erwähnen. Die Spannung bleibt in der Szene immer positiv, die Polung ist also nie verkehrt. Ergänzung für `:42` und das Glossar `glossary.ts:297`: „Das längere Bein ist Plus, der Streifen auf dem Gehäuse zeigt Minus.“

**H7 – Sehr große τ in den Aufgaben.** 10 % der Aufgaben `capacitor-tau` haben τ > 10 s (bis 100 kΩ · 1000 µF = 100 s, t_voll = 500 s). Bei 100 kΩ liegt der Ladestrom am Ende im Bereich des Leckstroms eines Elkos (µA). „Nach 5 τ voll“ stimmt dann in echt nicht mehr. _Vorschlag:_ In `drawRC` (`capacitor.ts:195–201`) τ ≤ 10 s oder bei C ≥ 470 µF höchstens R ≤ 10 kΩ zulassen.

**H8 – Entdecken-Auftrag „tau“.** `capacitor.ts:171` fragt nach „% von U“. Angezeigt wird aber „% des Wegs zur Endspannung“ (`CapacitorDiscover.tsx:282`), und das ist nur bei leerem Kondensator dasselbe. _Vorschlag:_ „Leere den Kondensator, stell dann die Zeit auf 1 τ …“.

**H9 – Formelzeichen-Typografie in der Entdecken-Ansicht.** Kopf der Tabelle `u<sub>C</sub>` (`CapacitorDiscover.tsx:326`) und der Hinweis zur Reihenschaltung (`:275`): Das Formelzeichen ist dort nicht kursiv. Die Legende heißt „Kondensatorspannung u“ (`:97`) statt u_C. Issue #12 nennt i_C(t), Text und Anzeige verwenden i. Physikalisch ist das gleich (Reihenkreis), es sollte aber einheitlich sein. _Vorschlag:_ überall u_C (u kursiv, C aufrecht) und entweder überall i oder überall i_C.

**H10 – Glossar „RC-Glied“.** „Der Widerstand bremst das Laden und Entladen“ (`glossary.ts:303`) ist sehr umgangssprachlich. _Vorschlag:_ „Der Widerstand begrenzt den Lade- und Entladestrom und bestimmt mit C die Zeitkonstante τ = R · C.“

**H11 – Fehlende Tests.** `transient/solve.test.ts` prüft keine Reihenschaltung mit u₀ ≠ 0 und kein Entladen über `rcScene` (Vorzeichen von i_R1). Meine Prüfungen in 1.2 und 1.3 bestätigen beides. _Vorschlag:_ die Fälle 3 V/1 V und −2 V/5 V aus 1.3 und das Entladen der Szene als Referenztests in `src/engine/__review__/` aufnehmen. Ich habe sie hier nicht angelegt, weil der Auftrag nur die Review-Datei erlaubt.

## 5 Fachtexte (ohne Befund)

✔ Aufbau (Beläge, Isolierstoff, Q = C · U, Farad), ✔ Elko-Polung und Gefahr beim Verpolen, ✔ Glätten im Netzteil, ✔ Laden: i(0) = U/R, u_C(0) = 0, ✔ Tabelle 63/86/95/98/99 % (Soll 63,2/86,5/95,0/98,2/99,3 %), ✔ Beispiel 10 kΩ · 100 µF = 1 s, ✔ Ω · F = s, ✔ Entladen: 37 % nach 1 τ, unter 1 % nach 5 τ (0,67 %), ✔ Warnhinweis „große Kondensatoren entladen“, ✔ C_ges parallel/in Reihe, ✔ „Reihe kleiner als der kleinste Einzelwert“, ✔ Entdecken-Beobachtungen (R verdoppeln → τ doppelt, i(0) halb). Die Texte sind in du-Form und kurzen Sätzen geschrieben. Die Glossar-Begriffe auf Italienisch (condensatore, capacità, condensatore elettrolitico, circuito RC, carica / scarica, costante di tempo) stimmen. Normbezüge: nur CEI EN 60617 / 60027 / 60063.

## Umsetzung

| Nr. | Befund                                       | Umsetzung                                                                                                                                                |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Hinweis „nach 2 τ 14 %“                      | Hinweis nennt 36,8 / 13,5 / 5,0 %. Referenztest: Schülerweg mit diesen Werten für 2000 Seeds innerhalb ±2 % (`src/content/__review__/aufgaben.test.ts`). |
| S1  | Augenblickswerte groß im Schaltplan          | `rcScene`: u_R, u_C, u_C1, u_C2, i. Hinweis zur Reihe und Tabellenkopf: _u_ kursiv, Index aufrecht. Quelle U bleibt groß.                                |
| S2  | Vorzeichen Entladestrom in der Übung         | Frage nach dem **Betrag**, Lücke `                                                                                                                       | i   | `; Erklärung „Entladen“ mit i(t) = −U₀/R · e^(−t/τ) und dem Satz zum Minus. |
| S3  | Übung Reihe: `U_1`, Voraussetzung            | Lücke U_C1, Frage „Zwei leere Kondensatoren … werden … geladen … am Ende“; Merksatz „– wenn beide vorher leer waren“.                                    |
| S4  | Genauigkeitsangabe                           | `docs/engine-api.md`: Fehler bezogen auf U bzw. U/R für τ/400, τ/80, ab τ/20; Empfehlung ≥ 80 Schritte je τ; Haltefehler bei t = 0.                      |
| H1  | e kursiv                                     | überall `\mathrm{e}`.                                                                                                                                    |
| H2  | Kommentar E6                                 | „E3-Reihe, CEI EN 60063“.                                                                                                                                |
| H3  | „1 mF“                                       | Erklärtext: „1000 µF sind 1 mF (Millifarad)“. Eigene µF-Formatierung offen (betrifft `formatQuantity` allgemein).                                        |
| H4  | gerundete Zeit im Aufgabentext               | t mit 4 Stellen.                                                                                                                                         |
| H5  | parallele Kondensatoren mit verschiedenem u₀ | in `docs/engine-api.md` als Sonderfall dokumentiert.                                                                                                     |
| H6  | Elko-Schaltzeichen                           | Text: längeres Bein Plus, Streifen Minus (Erklären und Glossar). Gepoltes Schaltzeichen offen (PLAN § 15).                                               |
| H7  | sehr große τ                                 | Aufgaben: τ ≤ 10 s.                                                                                                                                      |
| H8  | Auftrag „tau“                                | „Leere den Kondensator, lade ihn und stell die Zeit auf 1 τ …“.                                                                                          |
| H9  | Formelzeichen-Typografie                     | wie S1; Legende „Kondensatorspannung u“ bleibt (uPlot kann keine Indizes), Text und Anzeige einheitlich i.                                               |
| H10 | Glossar RC-Glied                             | Text übernommen.                                                                                                                                         |
| H11 | fehlende Referenztests                       | `src/engine/__review__/rc-zeitverlauf.test.ts` (Reihe mit u₀ 3 V/1 V und −2 V/5 V), `scene.test.ts` (Entladen über `rcScene`, Reihe 22 + 47 µF).         |
