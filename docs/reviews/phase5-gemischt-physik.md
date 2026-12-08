# Physik-Review Phase 5 – Modul „Gemischte Schaltungen“ (Issue #10)

- **Branch:** `feat/gemischt` · **Diff:** `e289c5f..cbab9de` (Commits `d373b7c` Netze/Szene/Lerninhalte, `cbab9de` Entdecken/Üben; 20 Dateien, +1574/−17)
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-08
- **Ergebnis:** **Nicht freigegeben – 1 Muss, 4 Sollte, 7 Hinweise.** Die Engine stimmt: Reihen-Parallel-Baum, `networkResistance`, Netzliste und die Schritte der Vereinfachung rechnen in allen geprüften Fällen exakt (Abweichung ≤ 4 · 10⁻¹⁶ gegen meine Handrechnung). Der Gesamtstrom bleibt in jedem Schritt gleich. Zählpfeile, Namen der Ersatzwiderstände und Schaltzeichen sind richtig. Alle Zahlenbeispiele im Erklärtext stimmen. Blocker ist die Übung `mixed-strom`: Der Lösungsweg aus Hinweis und Musterlösung (U₂₃ = U − U₁) liefert bei 3-stelliger Zwischenrundung in **432 von 2000 Seeds** einen Wert außerhalb ±2 %. Die Musterlösung zeigt dann eine sichtbar falsche Rechnung („4,5 V − 4,47 V = 26,8 mV“).
- **Tests:** `npx vitest run --maxWorkers=2 src/engine/model/network.test.ts src/circuit-view/scene.test.ts src/modules/mixed src/content/modules/exercises.test.ts src/content/__review__ src/circuit-view/symbols` → 6 Dateien, 420 Tests grün. Meine Wegwerftests liegen im Scratchpad (`mixrev/ref.test.ts`, `mixrev/u23.test.ts`, eigene Konfiguration): 8 Tests grün. `git diff e289c5f..HEAD | grep -niE "\bDIN\b|\bVDE\b"`: kein Treffer.

## 1 Referenzwerte (nachgerechnet)

Die Sollwerte habe ich von Hand hergeleitet: Reihe R = R₁ + R₂, parallel R = R₁·R₂/(R₁ + R₂), I = U/R_ges, dann zurück mit dem ohmschen Gesetz, der Knotenregel und der Maschenregel. Die Istwerte kommen aus `solveDC(mixedScene(…).circuit)` und `networkResistance`. Toleranz 0,1 %.

### 1.1 Grundschaltungen gegen `solveDC`

| Fall                                                 | Größe                  | Soll                  | Engine    | Abw.        |     |
| ---------------------------------------------------- | ---------------------- | --------------------- | --------- | ----------- | --- |
| A: 12 V, R₁ + (R₂ ∥ R₃), 100/220/330 Ω               | R₂₃                    | 132 Ω                 | 132 Ω     | 0           | ✔   |
|                                                      | R_ges                  | 232 Ω                 | 232 Ω     | 0           | ✔   |
|                                                      | I = I₁                 | 51,724 mA             | 51,724 mA | 0           | ✔   |
|                                                      | U₁ / U₂₃               | 5,1724 V / 6,8276 V   | dto.      | 0           | ✔   |
|                                                      | I₂ / I₃                | 31,034 mA / 20,690 mA | dto.      | 0           | ✔   |
|                                                      | I nach Schritt 1 und 2 | 51,724 mA             | 51,724 mA | 1,3 · 10⁻¹⁶ | ✔   |
| B: 9 V, (R₁ + R₂) ∥ R₃, 470/680/1000 Ω               | R_ges                  | 534,88 Ω              | 534,88 Ω  | 0           | ✔   |
|                                                      | I                      | 16,826 mA             | 16,826 mA | 2 · 10⁻¹⁶   | ✔   |
|                                                      | I₁₂ / I₃               | 7,8261 mA / 9,000 mA  | dto.      | 2 · 10⁻¹⁶   | ✔   |
|                                                      | U₁ / U₂ (U₁ + U₂ = U)  | 3,6783 V / 5,3217 V   | dto.      | 1 · 10⁻¹⁶   | ✔   |
| C: 24 V, (R₁ ∥ R₂) + (R₃ ∥ R₄), 1/2,2/3,3/4,7 kΩ     | R₁₂ / R₃₄              | 687,50 Ω / 1938,75 Ω  | dto.      | 0           | ✔   |
|                                                      | R_ges                  | 2626,25 Ω             | 2626,25 Ω | 0           | ✔   |
|                                                      | I = I₁ + I₂            | 9,1385 mA             | 9,1385 mA | 4 · 10⁻¹⁶   | ✔   |
|                                                      | U₁₂ / U₃₄              | 6,2827 V / 17,717 V   | dto.      | 1 · 10⁻¹⁶   | ✔   |
|                                                      | I₃                     | 5,3689 mA             | 5,3689 mA | 0           | ✔   |
| D: vier gleiche Widerstände, 1 kΩ (Auftrag „gleich“) | R_ges                  | 1 kΩ                  | 1 kΩ      | 0           | ✔   |
| D: 100 Ω ∥ 10 kΩ (Auftrag „gross“)                   | R₂₃                    | 99,01 Ω               | 99,01 Ω   | 0           | ✔   |
| E: `solveExercise`, 12 V, (100 + 220) ∥ 330 Ω        | R_ges = U/I            | 162,46 Ω              | 162,46 Ω  | 1,8 · 10⁻¹⁶ | ✔   |

Vorzeichen: `branchCurrents.get('U1')` ist in allen Szenen positiv (Strom aus dem Pluspol in die Hauptleitung), alle Widerstandsströme sind positiv von a (links) nach b (rechts).

### 1.2 Vereinfachung und Namen

| Grundschaltung        | Schritte (`reduceNetwork`)               | Namen im Schaltplan | Teilspannung  |     |
| --------------------- | ---------------------------------------- | ------------------- | ------------- | --- |
| R₁ + (R₂ ∥ R₃)        | R₂₃ = 132 Ω → R_ges = 232 Ω              | R_23, R_ges         | U_23, U       | ✔   |
| (R₁ + R₂) ∥ R₃        | R₁₂ = 1150 Ω → R_ges = 534,88 Ω (Fall B) | R_12, R_ges         | U_12 (= U), U | ✔   |
| (R₁ ∥ R₂) + (R₃ ∥ R₄) | R₁₂ → R₃₄ → R_ges (Fall C)               | R_12, R_34, R_ges   | U_12, U_34, U | ✔   |

- „Von innen nach außen“: `reduceOnce` fasst immer die erste Gruppe zusammen, deren Teile nur einzelne Widerstände sind ✔. Das passt zu Erklärtext und Hinweisen.
- Der Index „ges“ ist beschreibend und steht aufrecht (`R_\text{ges}`), die Zahlenindizes 23, 12, 34 nennen die zusammengefassten Widerstände. Das entspricht CEI EN 60027-1 ✔. Dass R₁₂ in (R₁ + R₂) ∥ R₃ die Reihe und in (R₁ ∥ R₂) + (R₃ ∥ R₄) die Parallelschaltung bezeichnet, ist üblich und kein Befund.
- Screenreader: „Ersatzwiderstand R 2 3, …“, „Ersatzwiderstand R gesamt, …“ (`ariaLabel.ts:22–26`), Zählpfeil „Spannung U 2 3 an R23“ (`SchematicView.tsx:179–180`) ✔.

### 1.3 Schaltplan `mixedScene` (`scene.ts:642–812`)

- Widerstand als Rechteck (CEI EN 60617), Knotenpunkte an jeder T-Abzweigung automatisch (`SchematicView.tsx:294`) ✔.
- Spannungspfeile von hohem zu niedrigem Potential, am Widerstand in Stromrichtung (Verbraucherzählpfeil); Quelle mit Erzeugerzählpfeil U ✔.
- Genau ein Strompfeil I in der Hauptleitung, in jedem Schritt (Test `scene.test.ts:474`) ✔. Er zeigt vom Pluspol weg ✔.
- Netzliste: Quelle U1 zwischen Knoten 1 und 0, das Netz dazwischen. Der Gesamtstrom bleibt in jedem Schritt gleich (Fall A, und Test `scene.test.ts:465–476`) ✔.

### 1.4 Übungsvorlagen (je 2000 Seeds)

Schülerweg so, wie Hinweise und Musterlösung ihn vorgeben, jeder Zwischenwert auf 3 Stellen gerundet (so zeigt ihn die Musterlösung an).

| Vorlage             | Lücke   | außerhalb ±2 % | größte Abw. | Wertebereich                   |      |
| ------------------- | ------- | -------------- | ----------- | ------------------------------ | ---- |
| `mixed-ersatz-a`    | R₂₃     | 0              | 0,44 %      | I = 0,35 … 49 mA, P ≤ 0,250 W  | ✔    |
|                     | R_ges   | 0              | 0,32 %      |                                | ✔    |
| `mixed-ersatz-b`    | R₁₂     | 0              | 0           | I = 0,70 … 64 mA, P ≤ 0,248 W  | ✔    |
|                     | R_ges   | 0              | 0           |                                | ✔    |
| `mixed-strom`       | I       | 0              | 0,75 %      | I = 0,33 … 49 mA, P ≤ 0,250 W  | ✔    |
|                     | U₁      | 0              | 0,93 %      |                                | ✔    |
|                     | **U₂₃** | **432**        | **49 %**    | 590 Seeds mit U₂₃ < 10 % von U | ✘ M1 |
| `mixed-teilstroeme` | I       | 0              | 0,75 %      | wie `mixed-strom`              | ✔    |
|                     | I₂ / I₃ | 0              | 0,98 %      | (Weg U₂₃ = R₂₃ · I)            | ✔    |
| `mixed-vier`        | R_ges   | 0              | 0,67 %      | I = 0,73 … 75 mA, P ≤ 0,250 W  | ✔    |
|                     | I       | 0              | 0,82 %      |                                | ✔    |
|                     | U₁₂     | 0              | 0,93 %      |                                | ✔    |

- Alle Sollwerte (`expected`) stimmen exakt mit meiner Handrechnung überein (Abw. 0). Widerstände E12 100 Ω … 10 kΩ (CEI EN 60063), U ∈ {4,5; 9; 12; 24} V, Strom ≤ 75 mA, Leistung je Widerstand ≤ 0,25 W ✔.
- `mixed-vier`: Lücke U₁₂ wird aus `s.U(1)` gelesen, also der Spannung an R₁. Wegen R₁ ∥ R₂ ist das U₁₂ ✔.

### 1.5 Zahlenbeispiele in den Texten

| Stelle         | Text                                                               | nachgerechnet                                                        |     |
| -------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- | --- |
| `mixed.ts:60`  | 220 Ω ∥ 330 Ω = 132 Ω, R_ges = 232 Ω                               | 72 600/550 = 132 Ω; 232 Ω                                            | ✔   |
| `mixed.ts:85`  | I = 51,7 mA, U₁ = 5,17 V, U₂₃ = 6,83 V, I₂ = 31,0 mA, I₃ = 20,7 mA | 51,72 mA; 5,172 V; 6,828 V; 31,03 mA; 20,69 mA; Knotenregel 51,72 mA | ✔   |
| `mixed.ts:105` | 1 kΩ ∥ 1 kΩ = 500 Ω                                                | 500 Ω                                                                | ✔   |
| `mixed.ts:134` | 100 Ω ∥ 10 kΩ „fast genau 100 Ω“                                   | 99,0 Ω                                                               | ✔   |
| `mixed.ts:140` | vier gleiche → R_ges = R                                           | R/2 + R/2 = R                                                        | ✔   |
| `mixed.ts:128` | U₂ = U₃, U₁ + U₂ = U                                               | Fall A: 5,172 + 6,828 = 12 V                                         | ✔   |
| `mixed.ts:65`  | parallel < kleinster, Reihe > größter                              | richtig                                                              | ✔   |
| `mixed.ts:40`  | Zuleitung in Reihe zu parallelen Geräten                           | richtig                                                              | ✔   |

## 2 Muss

**M1 – Übung „Strom und Teilspannungen“: Der vorgegebene Weg U₂₃ = U − U₁ ist bei kleinem U₂₃ nicht lösbar, die Musterlösung rechnet sichtbar falsch.**
`src/content/modules/mixed.ts:238` (Hinweis „$U_{23} = U - U_1$“) und `:244` (Musterlösung). Wenn R₁ viel größer als R₂₃ ist, liegt fast die ganze Spannung an R₁. U₂₃ ist dann die Differenz zweier fast gleicher Zahlen, und die Rundung von U₁ auf 3 Stellen macht den Fehler riesig. Beispiel Seed 738: U = 4,5 V, R₁ = 10 kΩ, R₂ = 100 Ω, R₃ = 150 Ω. Die Musterlösung zeigt „$U_{23} = 4{,}5\,\mathrm{V} - 4{,}47\,\mathrm{V} = 26{,}8\,\mathrm{mV}$“. Wer das nachrechnet, bekommt 30 mV und wird mit −49 % als falsch bewertet. Betroffen sind 432 von 2000 Seeds (21,6 %) bei 3 Stellen, 35 von 2000 bei 4 Stellen. Der Weg U₂₃ = R₂₃ · I hat dieses Problem nicht (0 von 2000, größte Abw. 0,98 %, siehe `mixed-teilstroeme`).
_Vorschlag:_ In `mixed-strom` denselben Weg wie in `mixed-teilstroeme` (`:268`) verwenden:

- Hinweis `:238`: „An der parallelen Gruppe liegt $U_{23} = R_{23} \cdot I$. Kontrolle mit der Maschenregel: $U_1 + U_{23} = U$.“
- Musterlösung `:244`: `$U_{23} = R_{23} \cdot I = ${tex(R23,'Ω')} \cdot ${tex(I,'A')} = ${tex(U23,'V')}$`, danach als eigene Zeile die Kontrolle `$U_1 + U_{23} = … = ${tex(U,'V')}$`.
- Im Erklärtext `:80` ebenso: „Für die parallele Gruppe ist $U_{23} = R_{23} \cdot I$. Zur Kontrolle: $U_1 + U_{23} = U$ (Maschenregel).“ Optional einen Satz ergänzen: „Rechne mit $U - U_1$ nur, wenn $U_1$ nicht fast so groß ist wie $U$ – sonst wird das Ergebnis durch das Runden ungenau.“

Alternativ (schlechter): in `drawMixed` für `mixed-strom` nur Werte mit U₂₃ ≥ 0,1 · U zulassen. Das versteckt das Problem nur.

## 3 Sollte

**S1 – Test „Schülerweg“ ohne Zwischenrundung findet M1 nicht.**
`src/content/__review__/aufgaben.test.ts:172–178` rechnet `mixed-strom` und `mixed-teilstroeme` exakt, ohne Rundung. Damit ist U − U₁ immer genau und der Fehler bleibt unsichtbar.
_Vorschlag:_ Einen Block „Schülerweg mit Zwischenrundung“ über 2000 Seeds anlegen: jeden angezeigten Zwischenwert mit `round3` runden (R₂₃, R_ges, I, U₁ bzw. R₁₂, R₃₄), dann gegen `expected` mit ±2 % prüfen. Nach dem Fix von M1 muss er für alle fünf Vorlagen grün sein (meine Werte in 1.4).

**S2 – `docs/engine-api.md`: Reihen-Parallel-Netze fehlen im Engine-Vertrag.**
`network.ts` exportiert sieben neue Funktionen und Typen (`src/engine/index.ts:15–23`), der Engine-Vertrag erwähnt sie nicht.
_Vorschlag:_ Abschnitt „Reihen-Parallel-Netze“: Typ `Network` (Baum aus `R`, `series`, `parallel`), `networkResistance` (0-Ω-Zweig parallel → 0 Ω), `networkComponents` (Widerstände von a nach b, innere Knoten `${prefix}1…`), `reduceOnce`/`reduceNetwork` (erste innerste Gruppe, Namen `R` + Ziffern der Blätter bzw. `Rges` für den letzten Schritt), `mixedNetwork` mit den drei Grundschaltungen. Grenze nennen: Ab 10 Widerständen wären die Namen nicht mehr eindeutig (siehe H6).

**S3 – Forscherauftrag „spannungen“: „im ersten Schritt“ ist mehrdeutig.**
`mixed.ts:126`: „Bleib bei R₁ + (R₂ ∥ R₃) im ersten Schritt. Vergleiche $U_2$ mit $U_3$ …“. Die Anzeige zählt ab „Schritt 0 von 2“ (`MixedDiscover.tsx:253, 291`). Nach dem ersten Zusammenfassen („Schritt 1“) gibt es R₂ und R₃ nicht mehr, Tabelle und Schaltplan zeigen nur noch U₂₃. Wer den Auftrag wörtlich nimmt, findet U₂ und U₃ nicht.
_Vorschlag:_ „Bleib bei R₁ + (R₂ ∥ R₃) in der Ausgangsschaltung (Schritt 0). Vergleiche $U_2$ mit $U_3$ und rechne $U_1 + U_2$.“

**S4 – Erklärtext: Zurückrechnen nur für R₁ + (R₂ ∥ R₃).**
`mixed.ts:69–88` zeigt den Rückweg nur für die Reihe vor einer Gruppe. Bei (R₁ + R₂) ∥ R₃, die in Entdecken wählbar ist und deren Tabelle U₁, U₂, I₁ … anzeigt, geht man anders vor: Die ganze Spannung liegt am Zweig, der Strom teilt sich. Lehrlinge übertragen sonst „Durch R₁ fließt I“ falsch auf diese Schaltung.
_Vorschlag:_ Nach `:86` einen kurzen Absatz: „Bei $(R_1 + R_2) \parallel R_3$ liegt an beiden Zweigen die ganze Spannung $U$. Im Zweig mit $R_1$ und $R_2$ fließt $I_{12} = \frac{U}{R_{12}}$, dann ist $U_1 = R_1 \cdot I_{12}$ und $U_2 = R_2 \cdot I_{12}$. Durch $R_3$ fließt $I_3 = \frac{U}{R_3}$. Kontrolle: $I_{12} + I_3 = I$.“

## 4 Hinweise

**H1 – Forscherauftrag „gross“: Schaltung nicht genannt.** `mixed.ts:132`: „Stell $R_3$ auf 10 kΩ und $R_2$ auf 100 Ω. Wie groß ist $R_{23}$?“ Einen R₂₃ gibt es nur bei R₁ + (R₂ ∥ R₃). _Vorschlag:_ „Wähl R₁ + (R₂ ∥ R₃). Stell …“ und in der Beobachtung den Wert nennen: „Etwa 99 Ω, also fast genau 100 Ω.“

**H2 – Entdecken: Leistung der Widerstände bis 24 V ohne Hinweis.** Der Regler geht bis 24 V (`MixedDiscover.tsx:33`), alle Widerstände ab 100 Ω. Bei (R₁ + R₂) ∥ R₃ mit R₃ = 100 Ω setzt R₃ 5,76 W um, ein Schülerwiderstand verträgt 0,25 W (`helpers.ts:13`). In den Übungen ist das begrenzt, in Entdecken nicht. Reihen- und Parallelschaltung verhalten sich gleich, daher kein neuer Befund. _Vorschlag (optional):_ Spalte „Leistung“ in der Wertetabelle oder ein Callout „R₃ würde heiß – mehr als 0,25 W“.

**H3 – Kommentar `buildCircuit` unvollständig.** `src/content/exercise/helpers.ts:17–23` beschreibt nur ohm/parallel/series. _Vorschlag:_ Zeile ergänzen: „mixed: Netz aus `mixedNetwork(topology, R)` zwischen `n1` und Masse, innere Knoten `k1`, `k2` …“.

**H4 – Parallelformel nur für zwei Widerstände.** `mixed.ts:54` zeigt R₂₃ = R₂·R₃/(R₂ + R₃) ohne Hinweis, dass sie nur für zwei Widerstände gilt. In den Grundschaltungen gibt es nur Zweiergruppen, im Parallel-Modul aber bis zu sechs Zweige. _Vorschlag:_ Satz darunter: „Diese Formel gilt für genau zwei Widerstände. Bei mehr Zweigen rechnest du mit $\frac{1}{R} = \frac{1}{R_1} + \frac{1}{R_2} + \dots$“.

**H5 – Typografie im Beispiel.** `mixed.ts:85`: Die Kontrolle „31,0 mA + 20,7 mA = 51,7 mA“ steht als Fließtext, die Werte davor in KaTeX mit schmalem Leerzeichen. _Vorschlag:_ auch die Kontrolle in KaTeX: `$31{,}0\,\mathrm{mA} + 20{,}7\,\mathrm{mA} = 51{,}7\,\mathrm{mA}$`.

**H6 – Namen der Ersatzwiderstände bei größeren Netzen.** `network.ts:59–64` hängt die Ziffern der Blätter aneinander. Für die drei Grundschaltungen ist das eindeutig. Ab R₁₀ oder bei verschachtelten Gruppen (z. B. R₁ + R₂₃ als Zwischenschritt → „R123“) würden Namen mehrdeutig (R₁₂₃ = R₁ + R₂₃ oder R₁₂ + R₃?). _Vorschlag:_ in S2 dokumentieren; für spätere Netze (Sandkasten v1.2) Namen mit Trennzeichen oder fortlaufend (R_a, R_b) planen.

**H7 – Italienische Schreibweise des Gesamtwiderstands.** In Südtirol begegnen die Lehrlinge in italienischen Unterlagen R_eq bzw. R_tot. Das Glossar nennt „resistenza equivalente“ (`glossary.ts:120–126`), aber kein Formelzeichen. _Vorschlag:_ Note ergänzen: „Im Italienischen oft $R_\text{eq}$ oder $R_\text{tot}$.“

## 5 Fachtexte (ohne Befund)

- Erklären „Reihe oder parallel?“, „Schritt für Schritt vereinfachen“, „Mehrere Gruppen“: fachlich richtig, du-Form, kurze Sätze ✔. Knoten = dicker Punkt im Schaltplan ✔.
- Forscheraufträge „schritte“, „reihenfolge“, „gleich“: Beobachtungen stimmen mit der Simulation überein ✔.
- Übungen `mixed-ersatz-a`, `mixed-ersatz-b`, `mixed-teilstroeme`, `mixed-vier`: Aufgabentext, Hinweise und Musterlösung schlüssig, Kontrolle mit der Knotenregel genannt ✔.
- Entdecken: Formel je Schritt (`stepFormula`, `MixedDiscover.tsx:87–114`) mit Formelzeichen und Zahlen, gesprochene Fassung passend ✔. Ansage beim Zusammenfassen nennt Gruppe, Art, neuen Wert und den gleichbleibenden Strom I ✔. Abschluss-Callout I = U / R_ges ✔. Fußnote E12 nach CEI EN 60063 ✔.
- Glossar: gemischte Schaltung, Knoten, Masche, Knotenregel, Maschenregel, Ersatzwiderstand mit italienischem Fachbegriff vorhanden ✔.
- Normbezüge: nur CEI EN 60063, CEI EN 60617, CEI EN 60027; keine DIN/VDE ✔.

## Umsetzung

| Nr. | Befund                                   | Umsetzung                                                                                                                                                                      |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| M1  | `mixed-strom`: U₂₃ = U − U₁ nicht lösbar | Hinweis, Musterlösung und Erklärtext „Zurückrechnen“ nutzen jetzt U₂₃ = R₂₃ · I; die Maschenregel U₁ + U₂₃ = U steht nur noch als Kontrolle. `studentSolution` rechnet ebenso. |
| S1  | Schülerweg ohne Zwischenrundung          | Neuer Block „Review Phase 5 (Gemischt): Schülerweg mit dreistelliger Zwischenrundung“ in `aufgaben.test.ts`: alle fünf Vorlagen, je 2000 Seeds, ±2 % – grün.                   |
| S2  | Engine-Vertrag ohne Netze                | Abschnitt „Reihen-Parallel-Netze“ in `docs/engine-api.md`, mit der Namensgrenze aus H6.                                                                                        |
| S3  | „im ersten Schritt“ mehrdeutig           | „in Schritt 0 (Ausgangsschaltung)“.                                                                                                                                            |
| S4  | Zurückrechnen nur für R₁ + (R₂ ∥ R₃)     | Absatz in „Mehrere Gruppen“: Bei (R₁ + R₂) ∥ R₃ liegt an beiden Zweigen U, I₁₂ = U / R₁₂, I₃ = U / R₃ (gekürzt wegen der 150-Wörter-Grenze).                                   |
| H1  | „gross“ ohne Schaltung                   | Auftrag beginnt mit „Bei R₁ + (R₂ ∥ R₃)“, Beobachtung nennt „Etwa 99 Ω“.                                                                                                       |
| H2  | Leistung in Entdecken                    | Nicht umgesetzt (wie in Reihe/Parallel, kein neuer Befund); für eine spätere Leistungsspalte vorgemerkt.                                                                       |
| H3  | Kommentar `buildCircuit`                 | Zeile für `mixed` ergänzt.                                                                                                                                                     |
| H4  | Parallelformel nur für zwei              | Satz unter der Formel mit 1/R = 1/R₁ + 1/R₂ + …                                                                                                                                |
| H5  | Kontrolle als Fließtext                  | Kontrolle in KaTeX.                                                                                                                                                            |
| H6  | Namen bei größeren Netzen                | In `engine-api.md` dokumentiert.                                                                                                                                               |
| H7  | R_eq / R_tot                             | Nicht umgesetzt, offen für das Glossar.                                                                                                                                        |
