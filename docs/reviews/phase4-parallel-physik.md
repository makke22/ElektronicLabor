# Physik-Review Phase 4 – Modul „Parallelschaltung“

- **Branch:** `feat/parallel` · **Diff:** `origin/main..0196163`
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-03
- **Ergebnis:** **Noch keine Freigabe.** Die Engine-Seite stimmt: Netzliste, Polung, Messstellen, Autorange und Shunts rechnen richtig. Zwei Lerntexte widersprechen aber in erreichbaren Zuständen dem, was der Schüler auf dem Bildschirm sieht (B1, B2). Der vorgeschlagene 6. Zweig fällt still auf 10 Ω (S1). Alle drei Fehler lassen sich mit wenig Aufwand beheben.

## 1 Referenzwerte (nachgerechnet)

Ich habe mit einer Wegwerf-Rechnung im Scratchpad (Vitest mit eigener Konfiguration, danach gelöscht, nichts in `src/`) gegen `measureParallel`, `parallelScene` und `solveDC` gerechnet. Toleranz 0,1 %.

Shunts: 200 µA → 1 kΩ, 2 mA → 100 Ω, 20 mA → 10 Ω, 200 mA → 1 Ω (0,2 V Bürdenspannung bei Vollausschlag), Sicherung 0,2 A.

| Prüfpunkt                                            | Sollwert (analytisch)                                       | Istwert                                   | Abweichung |     |
| ---------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------- | ---------- | --- |
| R_ges = 1 kΩ ∥ 2,2 kΩ ∥ 4,7 kΩ                       | 599,768 Ω                                                   | 599,768 Ω (Badge „600 Ω“)                 | < 1e-9     | ✔   |
| I ideal = 12 V / R_ges                               | 20,0077 mA                                                  | –                                         | –          | –   |
| Stelle 0 (Hauptleitung), 20-mA-Bereich               | 12 V / (599,768 + 10) Ω = 19,6796 mA                        | „19.68“ mA, 20-mA-Bereich                 | < 1e-9     | ✔   |
| Stelle 1: 12 V / (1000 + 10) Ω                       | 11,8812 mA                                                  | „11.88“ mA                                | < 1e-9     | ✔   |
| Stelle 2: 12 V / (2200 + 10) Ω                       | 5,42986 mA                                                  | „5.43“ mA (2 mA reicht nicht)             | < 1e-9     | ✔   |
| Stelle 3: 12 V / (4700 + 10) Ω                       | 2,54777 mA                                                  | „2.55“ mA                                 | < 1e-9     | ✔   |
| Knotenspannung mit Gerät in der Hauptleitung         | 12 V − 19,68 mA · 10 Ω = 11,8032 V                          | 11,8032 V                                 | < 1e-9     | ✔   |
| Zweigströme mit Gerät in der Hauptleitung            | 11,8032 V / R_k → 11,803 / 5,365 / 2,511 mA                 | gleich, Σ = 19,680 mA = Messwert          | < 1e-9     | ✔   |
| Gerät in Zweig k: übrige Zweige unverändert          | U / R_i                                                     | gleich (scene.test, n = 2…6)              | < 1e-9     | ✔   |
| Kleinster Strom: 0,1 V an 10 kΩ, 200-µA-Bereich      | 0,1 V / 11 kΩ = 9,09 µA                                     | „9.1“ µA                                  | < 1e-9     | ✔   |
| 0 V                                                  | 0 A, kleinster Bereich                                      | „0.0“ µA, „Prüfen“ prüft nicht, Hinweis   | –          | ✔   |
| 24 V an 10 Ω ∥ 10 Ω, Stelle 0                        | 24 V / (5 + 1) Ω = 4 A > 0,2 A → Sicherung                  | Sicherung, Anzeige „0.0“, Zweige stromlos | –          | ✔   |
| 24 V an 10 Ω ∥ 10 Ω, Stelle 1                        | 24 V / 11 Ω = 2,18 A → Sicherung im Zweig                   | Sicherung, anderer Zweig 2,4 A            | –          | ✔   |
| Bereichswechsel Stelle 0, Beispiel-R, U-Raster 0,1 V | 200 µA→2 mA bei 0,4 V, →20 mA bei 1,4 V, →200 mA bei 12,2 V | genau so                                  | –          | ✔   |

Weitere Prüfungen:

- **Netzliste und Polung** (`src/circuit-view/scene.ts:246–262`): Stelle 0: Quelle `pos = s`, `A1.plus = s`, `A1.com = 1`. Stelle k: `R(k).a = m`, `A1.plus = 1`, `A1.com = m`. Der Strom fließt in beiden Fällen bei + hinein, die Anzeige ist positiv. Die Messstellen stimmen mit der Vorgabe überein (0 = zwischen Quelle (+) und erstem Abzweig, k = zwischen oberem Knoten und R(k)). Ungültige Messstellen lösen `RangeError` aus (`scene.ts:349–351`). ✔
- **Zählpfeile/Leiterströme** (`scene.ts:287–322`): Der Pfeil I sitzt auf dem Leiterstück Quelle → Messgerät, Iₖ auf Knoten → Messgerät. Beide Stücke führen denselben Term `term(R(k))` bzw. `rest(0)`. Die Richtung zeigt vom (+)-Pol weg. `checkWireCurrents` ist für n = 2…6 und jede Messstelle grün. ✔
- **Autorange** (`src/modules/shared/autorange.ts:18–26`): Das Gerät nimmt den kleinsten Bereich ohne OL und ohne Sicherungsauslösung. Liegt der Strom über 200 mA, bleibt der größte Bereich. Das entspricht dem Verhalten der Reihenschaltung, die Auslagerung ändert ihr Verhalten nicht (Series-Tests grün). ✔
- **Prüfung ±2 %** (`ParallelDiscover.tsx:169–210`): Sie vergleicht mit dem exakten Messwert (`reading.value`), nicht mit dem gerundeten Display. Der Rundungsfehler der Anzeige bleibt im ganzen Modul ≤ 0,6 % (schlechtester Fall 9,09 µA → „9.1“). Bei 0 V, OL oder durchgebrannter Sicherung prüft das Modul nicht und erklärt den Grund. Damit ist Befund S3 aus der Reihenschaltung hier von Anfang an gelöst. ✔
- **SumBar und Badge I** (`ParallelDiscover.tsx:88–95, 304, 336`): Beide stammen aus derselben Lösung wie der Schaltplan, also mit eingesetztem Gerät. Σ Iₖ = I gilt dort exakt, weil das Gerät in Reihe zu genau einem Pfad liegt. Badge R_ges ist der ideale Ersatzwiderstand ohne Messgerät. Das ist richtig, denn R_ges ist eine Eigenschaft der Schaltung. ✔
- **Normen:** `grep -rniE "\bDIN\b|\bVDE\b"` über `src/`, `e2e/` und `docs/` (ohne Reviews). Es gibt nur zwei Arten von Treffern: die Regel selbst in `docs/PLAN.md` und zufällige Bytefolgen in PNG-Dateien. Der Diff enthält keinen Treffer. Normbezug im Modul: „E12-Reihe (CEI EN 60063)“ (`ParallelDiscover.tsx:452`). ✔
- **Formelzeichen** (CEI EN 60027): U, I, R, Iₖ und R_ges stimmen; der Index „ges“ steht aufrecht (`R<sub>ges</sub>`, `R_\text{ges}`). ✔
- **Zahlenformat:** Die Texte verwenden `formatQuantity` mit Komma und schmalem Leerzeichen. Das Messgerät zeigt bewusst einen Dezimalpunkt, das erklärt der Fußtext (`ParallelDiscover.tsx:384–387`). ✔
- **Tests:** `src/modules/parallel`, `src/modules/series`, `src/modules/shared`, `src/circuit-view`, `src/content`: 17 Dateien, 393 Tests grün. E2E habe ich nicht ausgeführt (dafür ist ein Build nötig, und es liegt außerhalb dieses Reviews).

## 2 Befunde

### Blockierend

**B1 – Knotenregel-Callout nennt einen „kleinen Unterschied“, der bis zu 99 % groß wird**

- **Datei:Zeile:** `src/modules/parallel/ParallelDiscover.tsx:401–414` (Callout), `218–223` (`nodeSums`); `src/content/modules/parallel.ts:119–123` (Forscherauftrag „knoten“: „Die Summe der Teilströme ist **genau** der Gesamtstrom“)
- **Befund:** Die Physik ist richtig, die Bewertung im Text nicht. In kleinen Bereichen ist der Innenwiderstand des Amperemeters (1 kΩ bzw. 100 Ω) nicht mehr klein gegen R_ges bzw. Rₖ. Die Summe der gemessenen Teilströme weicht dann stark vom gemessenen Gesamtstrom ab, in beide Richtungen:

  | Startbeispiel (1 kΩ ∥ 2,2 kΩ ∥ 4,7 kΩ) | Anzeige I | Anzeigen I₁ / I₂ / I₃    | Σ Iₖ − I |
  | -------------------------------------- | --------- | ------------------------ | -------- |
  | 0,3 V                                  | 187,5 µA  | 150,0 / 93,8 / 52,6 µA   | +58 %    |
  | 1,3 V                                  | 1,858 mA  | 1,182 / 0,565 / 0,271 mA | +8,6 %   |
  | 2,0 V                                  | 3,28 mA   | 1,818 / 0,870 / 0,417 mA | −5,4 %   |
  | 12 V                                   | 19,68 mA  | 11,88 / 5,43 / 2,55 mA   | +0,9 %   |
  | 24 V                                   | 39,9 mA   | 24,0 / 10,86 / 5,10 mA   | −0,04 %  |

  Ich habe alle Zweierkombinationen der E12-Werte (jeder zweite Wert) im 0,1-V-Raster durchgerechnet, insgesamt 26 096 messbare Zustände. Davon weichen 2442 um mehr als 2 % ab, 1094 um mehr als 5 % und 394 um mehr als 20 %. Der schlechteste Fall: 0,1 V an 10 Ω ∥ 10 Ω, I zeigt 99,5 µA, I₁ = I₂ = 99,0 µA, also +99 % (ideal wären 20 mA). Trotzdem erscheint nach „Alles richtig“ der Callout „Die Teilströme ergeben zusammen den Gesamtstrom: I = I₁ + I₂ … Der **kleine** Unterschied kommt vom Amperemeter“. Daneben stehen Zahlen, die die Knotenregel scheinbar widerlegen.

- **Begründung:** Die Knotenregel ist das Lernziel des Moduls. Der Text darf ihr in erreichbaren Zuständen nicht sichtbar widersprechen. Die Ursache (Innenwiderstand) stimmt, aber „klein“ ist dann falsch.
- **Vorschlag:**
  1. Callout in Stufen: bis 0,1 % kein Zusatz, bis 2 % der jetzige Satz. Darüber ein eigener Text, z. B.: „Hier weichen deine Werte deutlich ab ({Σ} statt {I}). Das liegt am Amperemeter: In kleinen Messbereichen hat es einen großen Innenwiderstand (200 µA: 1 kΩ, 2 mA: 100 Ω). Der ist nicht mehr klein gegen die Widerstände der Schaltung. Dreh die Spannung höher, dann nimmt es einen größeren Bereich und misst genauer.“ Den Innenwiderstand des gerade gewählten Bereichs am besten ausrechnen und einsetzen.
  2. `parallel.ts:122`: „genau“ ersetzen, z. B. „Die Summe der Teilströme ergibt den Gesamtstrom (Knotenregel). Kleine Abweichungen kommen vom Messgerät.“
  3. Einen Test in `measure.test.ts` ergänzen, der den Grenzfall (z. B. 0,3 V, Startbeispiel) festhält. Der bestehende Test prüft nur 12 V.

**B2 – Erster Forscherauftrag („dieselbe Spannung wie an der Quelle“) stimmt im Startzustand nicht**

- **Datei:Zeile:** `src/content/modules/parallel.ts:109–113`, Startzustand `ParallelDiscover.tsx:60` (`where = '0'`), Schaltplanwerte `ParallelDiscover.tsx:78–88, 233–236`
- **Befund:** Im Startzustand steckt das Amperemeter in der Hauptleitung. Der Auftrag lautet „Schalte ‚Werte im Schaltplan zeigen‘ ein. Vergleiche U₁, U₂ … mit U“, die Beobachtung „An jedem Widerstand liegt dieselbe Spannung wie an der Quelle“. Der Schaltplan zeigt dann aber bei 12 V **U₁ = U₂ = U₃ = 11,8 V**, während die Quelle und der Badge 12 V zeigen. Die fehlenden 197 mV liegen am Amperemeter und sind nirgends beschriftet. Bei 0,3 V sind es sogar 0,11 V gegen 0,3 V.
- **Begründung:** „Überall dieselbe Spannung“ ist die erste Kernaussage des Moduls. Gleich der erste Auftrag zeigt sie im Ausgangszustand falsch. Es ist dieselbe Ursache wie Befund S4 der Reihenschaltung.
- **Vorschlag:** Den Auftrag ergänzen: „Stell das Amperemeter auf ‚Ohne‘ und schalte ‚Werte im Schaltplan zeigen‘ ein …“. Alternativ bzw. zusätzlich die Spannung am Amperemeter U_A im Schaltplan beschriften, wenn das Gerät in der Hauptleitung steckt. Dann gilt U = U_A + U₁ sichtbar, und U₁ = U₂ = U₃ bleibt richtig.

### Sollte (vor dem Merge beheben)

**S1 – 6. Zweig fällt still auf 10 Ω (22 kΩ ist kein Reglerwert)**

- **Datei:Zeile:** `src/modules/parallel/ParallelDiscover.tsx:30` (`EXTRA = [10_000, 3300, 22_000]`), `32` (`idx` mit `Math.max(0, indexOf)`), `134`; `src/modules/shared/rValues.ts` (Reglerwerte 10 Ω … 10 kΩ)
- **Befund:** `R_VALUES.indexOf(22000)` ist −1, `idx` macht daraus 0, also 10 Ω. Stellt der Schüler auf 6 Zweige, bekommt R₆ = 10 Ω. Bei 12 V fließen allein dort 1,2 A, in der Hauptleitung 1,11 A (mit Shunt). Die Sicherung im Messgerät brennt durch, Teilströme-Balken und Schaltplan werden stromlos. Der Forscherauftrag „zweig-dazu“ („Der Gesamtstrom wird größer“) zeigt beim Schritt von 5 auf 6 Zweige also das Gegenteil: I fällt auf 0. Mit 5 Zweigen ist alles in Ordnung (I = 24,8 mA).
- **Vorschlag:** Einen Wert aus dem Reglerbereich nehmen, z. B. `6800`. Außerdem `idx` so absichern, dass ein unbekannter Wert im Test auffällt (z. B. `throw` oder Test „alle EXTRA-Werte sind in R_VALUES“).

**S2 – „Teilströme in den anderen Zweigen bleiben gleich“ – mit Gerät in der Hauptleitung steigen sie**

- **Datei:Zeile:** `src/content/modules/parallel.ts:114–118`
- **Befund:** Mit dem Gerät in der Hauptleitung (Startzustand) und eingeschalteten Werten zeigt der Schaltplan bei 3 Zweigen I₁ = 11,8 mA. Mit dem 4. Zweig (10 kΩ) steigt der Gesamtstrom auf 21,2 mA, und das Gerät wechselt in den 200-mA-Bereich (1 Ω statt 10 Ω). Die Knotenspannung steigt von 11,80 V auf 11,98 V, **I₁ springt auf 12,0 mA**. Ohne Bereichswechsel würde I₁ dagegen leicht sinken, weil die Bürdenspannung mit dem Gesamtstrom wächst. Beides widerspricht „bleiben gleich“, der Sprung nach oben verwirrt besonders.
- **Vorschlag:** Den Auftrag auf „Amperemeter ‚Ohne‘ oder im Zweig von R₁“ festlegen, oder die Beobachtung entschärfen („bleiben – bis auf den Einfluss des Messgeräts – gleich“). Mit der Lösung aus B2 (U_A sichtbar) wird die Ursache erklärbar.

**S3 – Startbeispiel: Wer rechnet statt misst, bekommt für I ebenfalls „Richtig“**

- **Datei:Zeile:** `ParallelDiscover.tsx:27–28, 185–197`
- **Befund:** Ideal sind I = 20,01 mA, gemessen 19,68 mA. Die Abweichung beträgt 1,67 % und liegt damit unter der Toleranz von 2 %. Bei I₁ (12,00 zu 11,88 mA, 1 %) und I₃ (2,553 zu 2,548 mA, 0,2 %) ist es genauso. Wer mit U/R rechnet, wird also auch als richtig bewertet. Das ist für die Messaufgabe unschädlich, schwächt aber die Begründung „gemessen ≠ ideal wegen Innenwiderstand“ im Callout. Der Fall wird auch als Erstes vorgeführt. (In der Reihenschaltung war das als K5 „zur Kenntnis“ eingestuft. Hier liegt das Startbeispiel aber genau an der 20-mA-Grenze, wo der Effekt am größten ist, deshalb hier „sollte“.)
- **Vorschlag:** Projektvorgabe ±2 % beibehalten, aber im Fußtext einen Satz ergänzen: „Trag genau ab, was das Display zeigt – nicht, was du ausrechnest.“ Optional für die Ableseaufgabe ±1 Digit bzw. ±0,5 % (ADR-Entscheidung nötig).

### Kann (Verbesserungen)

**K1 – Forscherauftrag „kleinster-r“** (`parallel.ts:124–129`): „Mach R₁ sehr klein“ führt bei 12 V und Gerät in der Hauptleitung zur durchgebrannten Sicherung (10 Ω → 1,2 A), und Balken und Schaltplan werden stromlos. Die Beobachtung über R_ges stimmt trotzdem, weil der Badge die Lösung ohne Messgerät zeigt. Ein Hinweis „Stell dafür das Amperemeter auf ‚Ohne‘“ würde Verwirrung vermeiden.

**K2 – Forscherauftrag „gleiche-r“** (`parallel.ts:130–134`): Steckt das Gerät in einem der beiden Zweige, sind die Teilströme im Schaltplan nicht gleich (z. B. 12 V an 2 × 1 kΩ: 11,88 mA zu 12,0 mA). Auch hier „Amperemeter ‚Ohne‘“ ergänzen.

**K3 – Fehlertext `fuse-blown`** (`parallel.ts:375–379`): Fachlich richtig, auch der Hinweis zur 10-A-Buchse (Umstecken und Drehschalter). Der Satz „In der Hauptleitung … dort wird es zuerst zu viel“ passt aber nicht, wenn die Sicherung bei der Messung **im Zweig** auslöst (z. B. 24 V an 10 Ω: 2,18 A im Zweig). Vorschlag: „Am meisten Strom fließt in der Hauptleitung (Summe aller Teilströme), im Zweig mit dem kleinsten Widerstand der größte Teilstrom.“ Optional wie bei der Reihenschaltung der Hinweis auf heiße Widerstände (24 V an 10 Ω: 57,6 W).

**K4 – Fehlertext `short-circuit`** (`parallel.ts:372–374`, unverändert): Im Modul ist er nicht erreichbar (keine Drahtbrücke, R ≥ 10 Ω). „Der Strom nimmt den leichtesten Weg“ ist eine verbreitete Fehlvorstellung, denn der Strom fließt durch alle Wege, fast alles aber durch die Brücke. Ebenso „bevorzugt den leichteren Weg“ im Erklärtext (`parallel.ts:88`). Vorschlag: „Durch den kleineren Widerstand fließt mehr Strom – aber jeder Zweig führt Strom.“

**K5 – Engine meldet `ammeter-parallel` bei jeder Sicherungsauslösung** (`src/engine/mna/solve.ts:360–363`): Auch wenn das Amperemeter richtig in Reihe steckt (24 V an 10 Ω ∥ 10 Ω), entsteht zusätzlich zu `fuse-blown` ein `ammeter-parallel`-Ereignis mit dem Text „Parallel geschaltet entsteht ein Kurzschluss“. Das Modul zeigt nur `fuse-blown` und `meter-overload` (`ParallelDiscover.tsx:212–214`), deshalb hat das hier keine Folgen. Für spätere Module (z. B. Messgeräte) ist das Ereignis aber irreführend. Das ist eine Engine-Frage und gehört nicht in diesen PR, ich vermerke es nur.

**K6 – Ansage „Beispiel geladen“** (`ParallelDiscover.tsx:166`): „1, 2,2 und 4,7 Kiloohm“ ist beim Vorlesen mehrdeutig. Besser: „1 Kiloohm, 2,2 Kiloohm und 4,7 Kiloohm“.

**K7 – Autorange ohne Hysterese** (`autorange.ts:18–26`): Wie in der Reihenschaltung (K9) zeigt das Gerät einen Strom, der ideal über der Bereichsgrenze liegt, wegen des größeren Shunts noch im kleineren Bereich an (Startbeispiel: ideal 20,01 mA, Anzeige 19,68 mA im 20-mA-Bereich). Das ist physikalisch richtig, nur zur Kenntnis.

## 3 Geprüfte Lerntexte

- Erklären: „Überall dieselbe Spannung“, Steckdosen 230 V / 50 Hz parallel ✔. Knotenregel (1. kirchhoffsches Gesetz) mit Beispiel 12 V an 1 kΩ ∥ 2 kΩ → 12 mA + 6 mA = 18 mA ✔. Ersatzwiderstand mit Kehrwerten und Produkt durch Summe, Kontrolle „kleiner als der kleinste Einzelwiderstand“ ✔. Stromteiler I₁/I₂ = R₂/R₁ ✔. Leitungsschutzschalter an der Mehrfachsteckdose ✔ (Formulierung „bevorzugt“ siehe K4).
- Forscheraufträge: „spannung-messen“ ✘ (B2), „zweig-dazu“ ✘ (S1, S2), „knoten“ ✘ (B1: „genau“), „kleinster-r“ ✔ (K1), „gleiche-r“ ✔ (K2).
- Üben (im Diff unverändert, mitgeprüft): Teilströme, Knotenregel, Ersatzwiderstand (2 oder 3 Zweige, Kontrollhinweis), Stromteiler (U = R_ges · I, I₁ = I · R₂/(R₁ + R₂)), unbekannter Zweig (I₂ = I − I₁, R₂ = U/I₂, I₂ zwischen 20 % und 80 % von I gegen Rundungsfehler), Leistung (P = U²/R, „der kleinere Widerstand wird wärmer“) ✔.
- Fehlertexte: `meter-overload` ✔ (OL nur im Fenster 199,9 … 200 mA des größten Bereichs, Text passt zum Autorange), `fuse-blown` ✔ (K3), `short-circuit` (K4).
- Entdecken-UI: Messstellen-Auswahl, Antippen eines Widerstands, Callout-Titel je Ereignis, Ansage mit dem angezeigten Wert, Hinweis bei 0 V, OL oder Sicherung ✔.

## 4 Freigabe

Freigabe für den Merge, sobald **B1, B2 und S1** erledigt sind. S2 und S3 sollten im selben PR kommen, weil sie dieselbe Ursache haben (Einfluss des Innenwiderstands auf die Schaltplanwerte). Die K-Punkte können in einen Folge-PR.

## Umsetzung (feat/parallel)

| Befund                                | Stand                                                                                                                                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1                                    | behoben: Hinweis zur Knotenregel abgestuft (≤ 0,1 % kein Zusatz, ≤ 5 % „kleiner Unterschied“, darüber Erklärung mit Innenwiderstand bis 1 kΩ und Tipp „Spannung höher“); Forscherauftrag ohne „genau“; Test bei 0,3 V  |
| B2                                    | behoben: Forscherauftrag verlangt zuerst Messstelle „Ohne“                                                                                                                                                             |
| S1                                    | behoben: vorgeschlagene Werte 10 kΩ, 3,3 kΩ, 6,8 kΩ (alle im Regelbereich); Test für den 6. Zweig                                                                                                                      |
| S2                                    | behoben: Auftrag „weiterer Zweig“ verlangt, das Amperemeter herauszunehmen                                                                                                                                             |
| S3                                    | behoben (auch in der Reihenschaltung): `checkReading` prüft gegen die **Anzeige** (eine Stelle bzw. 0,5 %); ein Wert nur innerhalb ±2 % (z. B. der gerechnete Idealwert) gilt als „fast“ mit Hinweis „Trag genau ab …“ |
| K (Sicherungstext, „leichtester Weg“) | behoben: Sicherung auch im Zweig möglich; Kurzschlusstext ohne „leichtesten Weg“                                                                                                                                       |
| übrige K                              | zur Kenntnis; Engine-Ereignis „ammeter-parallel“ bei jeder Messgerätesicherung als offene Engine-Frage notiert                                                                                                         |
