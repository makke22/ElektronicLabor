# Physik-Review Phase 6 – Modul „Schwingkreis“

- **Branch:** `feat/schwingkreis`, Commits `af02ccf` (Engine), `91e2432` (Lerninhalte, Szenen) und `6902602` (Entdecken). Geprüft wurden nur die Schwingkreis-Dateien.
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 9. Dezember 2026
- **Ergebnis:** **Freigabe unter Auflagen: 0 blocker, 3 major, 6 minor, 6 nit.** Die Engine rechnet richtig. Alle drei Dämpfungsfälle von `rlcFree` habe ich selbst hergeleitet, sie stimmen. Die Energiebilanz ist in allen 224 Kombinationen des Versuchs exakt (Fehler ≤ 8·10⁻¹⁶). Die Resonanzkurven aus `solveAC` stimmen mit meiner eigenen Rechnung überein, und alle Übungslösungen sind richtig. Die drei major-Befunde betreffen die Texte. Sie versprechen Dinge, die die Simulation so nicht zeigt: (1) I_max = U/R, obwohl der Generator 50 Ω Innenwiderstand hat und R = 0 Ω wählbar ist, (2) das Minimum des Generatorstroms „bei f₀“ beim Parallelkreis, obwohl es mit Wicklungswiderstand wandert oder ganz verschwindet, und (3) „Reihenschwingkreis lässt f₀ durch (Saugkreis)“. Diese drei Punkte vor dem Merge umsetzen.
- **Tests:** `npx vitest run src/engine/analytic/rlc.test.ts src/modules/resonance src/content`: 9 Dateien, 668 Tests grün. Eigene Rechnungen als Wegwerftest mit eigener Vitest-Konfiguration und Node-Skript im Scratchpad (`review.test.ts`, `res.mjs`), nicht Teil des Branches. `grep -rniE "\bDIN\b|\bVDE\b" src e2e docs/engine-api.md`: kein Treffer.

## 1 Nachrechnung

### 1.1 Analytische Referenz `src/engine/analytic/rlc.ts`

Eigene Herleitung: Der Kondensator ist auf U₀ geladen, i fließt aus der Plusplatte durch R und L. Dann gilt u_C = R·i + L·di/dt mit i = −C·du_C/dt, also u_C'' + 2α·u_C' + ω₀²·u_C = 0 mit α = R/(2L) und ω₀ = 1/√(LC). Anfangswerte: u_C(0) = U₀, i(0) = 0.

| Prüfung                                                                                                                                                              | Ergebnis                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| f₀ = 1/(2π√(LC)), 1 H/10 µF → 50,33 Hz; 100 µH/100 pF → 1,592 MHz                                                                                                    | ✔                                                          |
| Grenzwiderstand R = 2√(L/C) (aus α = ω₀), 1 H/10 µF → 632,5 Ω                                                                                                        | ✔                                                          |
| Güte Q = √(L/C)/R. Im Kreis zählt der ganze Reihenwiderstand (R_i + R), so testet es `rlc.test.ts:160`                                                               | ✔ (Text: Befund 1)                                         |
| Gedämpft: u_C = U₀e^(−αt)(cos ω_d t + α/ω_d·sin ω_d t), i = U₀/(ω_d L)·e^(−αt)·sin ω_d t. Nachgerechnet über i = −C·du_C/dt: du_C/dt = −U₀(ω₀²/ω_d)e^(−αt)·sin ω_d t | ✔                                                          |
| Grenzfall: u_C = U₀(1 + αt)e^(−αt), i = (U₀/L)·t·e^(−αt)                                                                                                             | ✔                                                          |
| Kriechfall: u_C(0) = U₀(s₁ − s₂)/(2β) = U₀, i = −C·u_C' = C·U₀·ω₀²/(2β)·(e^(s₁t) − e^(s₂t)) = U₀/(2βL)·(…), weil s₁s₂ = ω₀²                                          | ✔                                                          |
| Ohne R: i nach T/4 = U₀√(C/L), nach T/2 ist u_C = −U₀                                                                                                                | ✔                                                          |
| `solveTransient` gegen `rlcFree`, 5 Fälle (0, 22, 220 Ω, R_c, 2,2 kΩ), Fehler < 0,1 %                                                                                | ✔                                                          |
| Reihe: I = U/(R_i + R + j(ωL − 1/(ωC))), U_L = jωL·I, U_C = −j/(ωC)·I                                                                                                | ✔                                                          |
| Parallel: Z_p = (R + jωL) ∥ 1/(jωC) = Z_L/(1 + Z_L·Y_C), I = U/(R_i + R_V + Z_p)                                                                                     | ✔ (bei R = 0 und f = f₀ exakt Division durch 0, Befund 15) |

### 1.2 Versuch „Freie Schwingung“ (`experiment.ts`, `FreeOscillation.tsx`, `EnergyBars.tsx`)

| Prüfung                                                                                                                   | Ergebnis                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Energiebilanz W_C + W_L + W_R = W₀ für alle 4 × 7 × 8 Kombinationen (U₀ = 12 V), alle 401 Stützstellen                    | größter Fehler 7,7·10⁻¹⁶, W_R nie negativ und monoton steigend ✔                                                       |
| W_R = W₀ − W_C − W_L als „Wärme im Widerstand“                                                                            | richtig, weil `rlcFree` exakt ist ✔                                                                                    |
| Zählpfeile: i aus der Plusplatte, Strom in C₁ = −i (Ladestrom positiv), φ_b = u_C − R·i, also u_L = u_C − R·i (Masche)    | ✔                                                                                                                      |
| Pfeil „i“ an der unteren Leitung von L₁ zur Minusplatte                                                                   | Richtung passt zu i ✔                                                                                                  |
| Erster Forscherauftrag `energie` (R = 0): Summe konstant, W_L = W₀ bei T/4                                                | ✔                                                                                                                      |
| Forscherauftrag `daempfung` (1 H, 10 µF): 10 Ω → Amplitude nach 4 T₀ noch 67 %, 100 Ω → 2 %, 1 kΩ > 632 Ω → Kriechfall    | „langsam / schnell / keine Schwingung“ ✔                                                                               |
| Forscherauftrag `frequenz`: 2,2 µF → 10 µF (Faktor 4,55), f₀ von 107,3 Hz auf 50,3 Hz (Faktor 0,47)                       | „etwa halb“ ✔                                                                                                          |
| Periodendauer der gedämpften Schwingung T_d = T₀/√(1 − (α/ω₀)²)                                                           | Bei 42 von 140 gedämpften Kombinationen ist T_d mehr als 5 % größer als T₀, bei 8 Kombinationen fast 1,5 T₀ → Befund 6 |
| Aperiodischer Grenzfall einstellbar? R_c ∈ {63, 92, 135, 137, 200, 292, 297, 427, 433, 632, 922, 938, 1348, 1371, 2000} Ω | keiner fällt auf einen Wert aus `R_CHOICES` → Befund 13                                                                |

### 1.3 Versuch „Resonanz“ (`resonanceScene.ts`, `ResonanceCurve.tsx`)

Generator 1 V Effektivwert, R_i = 50 Ω. Parallelkreis hinter R_V = 1 kΩ. Das Modell ist sinnvoll: Ohne Vorwiderstand würde die ideale Quelle die Spannung am Parallelkreis festhalten, die Sperrwirkung wäre unsichtbar. Grundeinstellung L = 1 H, C = 10 µF, f₀ = 50,33 Hz, √(L/C) = 316 Ω.

**Reihe** (Rechnung = Simulation):

| R     | I bei f₀ | U_C = U_L bei f₀ | Q = √(L/C)/(R_i + R) | Q laut Text √(L/C)/R | Maximum U_C / U_L bei |
| ----- | -------- | ---------------- | -------------------- | -------------------- | --------------------- |
| 0 Ω   | 20,0 mA  | 6,32 V           | 6,32                 | ∞                    | 0,99 f₀ / 1,01 f₀     |
| 10 Ω  | 16,7 mA  | 5,27 V           | 5,27                 | 31,6                 | 0,99 / 1,01           |
| 100 Ω | 6,67 mA  | 2,11 V           | 2,11                 | 3,16                 | 0,94 / 1,06           |
| 220 Ω | 3,70 mA  | 1,17 V           | 1,17                 | 1,44                 | 0,80 / 1,25           |
| 470 Ω | 1,92 mA  | 0,61 V           | 0,61                 | 0,67                 | keine Überhöhung      |
| 1 kΩ  | 0,95 mA  | 0,30 V           | 0,30                 | 0,32                 | keine Überhöhung      |

Strommaximum immer genau bei f₀ ✔. U_L = U_C bei f₀ ✔. Überhöhung U_C/U = Q, aber nur mit R_i gerechnet (Befund 1).

**Parallel** (R = Wicklungswiderstand in Reihe mit L; Rechnung = Simulation, Raster 0,01 f₀):

| R     | Minimum von I bei                   | Maximum von U_p bei | I bei f₀ | U_p bei f₀ |
| ----- | ----------------------------------- | ------------------- | -------- | ---------- |
| 0 Ω   | f₀ (I ≈ 10⁻¹² A)                    | f₀ (1,00 V)         | ≈ 0      | 1,00 V     |
| 10 Ω  | 1,00 f₀                             | 1,00 f₀             | 0,090 mA | 0,905 V    |
| 100 Ω | 0,98 f₀                             | 1,04 f₀             | 0,482 mA | 0,506 V    |
| 220 Ω | 0,89 f₀                             | 1,03 f₀             | 0,650 mA | 0,360 V    |
| 470 Ω | **kein Minimum** (fällt bis 0,2 f₀) | 0,55 f₀             | 0,768 mA | 0,293 V    |
| 1 kΩ  | **kein Minimum**                    | **kein Maximum**    | 0,838 mA | 0,278 V    |

Das ist physikalisch richtig: Beim Kreis „R–L parallel zu C“ liegt die Phasenresonanz bei f₀·√(1 − R²C/L), und für R > √(L/C) gibt es keine mehr. Über alle 224 Kombinationen verschiebt sich das Minimum in rund der Hälfte der Fälle sichtbar oder verschwindet ganz. Die Texte sagen aber ohne Einschränkung „Minimum bei f₀“ (Befund 2).

### 1.4 Übungsvorlagen

Je Vorlage 400 Seeds erzeugt und mit eigener Rechnung verglichen.

| Vorlage               | Formel                                                                         | Ergebnis                                                           |
| --------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `resonance-f0`        | f₀ = 1/(2π√(LC)), T₀ = 1/f₀; 20 Hz ≤ f₀ ≤ 20 kHz                               | ✔. Rundet der Schüler f₀ auf 3 Stellen, bleibt T₀ innerhalb ±0,5 % |
| `resonance-abstimmen` | C = 1/((2πf₀)²·L)                                                              | ✔. Bereich 34–837 pF, Text: Befund 7                               |
| `resonance-reihe`     | I = U/R, U_C = I·2πf₀L, 2U ≤ U_C ≤ 120 V, R_i vernachlässigt (steht im Prompt) | ✔                                                                  |
| `resonance-energie`   | W = ½CU₀², î = √(2W/L) = U₀√(C/L)                                              | ✔ (z. B. 12 V, 10 µF, 0,1 H → 0,72 mJ, 0,120 A)                    |
| `resonance-grenzfall` | f₀, R = 2√(L/C), 10 Ω ≤ R ≤ 10 kΩ                                              | ✔ (z. B. 47 mH, 220 nF → 1,565 kHz, 924 Ω)                         |

Die Toleranz ±2 % reicht überall. Es gibt keine Differenzbildung, die Rundungsfehler vergrößert.

## 2 Befunde

### major

**1 – „I_max = U/R“ und „Q = (1/R)√(L/C)“ ohne Innenwiderstand, die Simulation rechnet mit R_i = 50 Ω.**
`src/content/modules/resonance.ts:106–111` (Text und Formel), `:120` (Güte), Forscherauftrag `reihe` `:165` („R = 0 Ω“). Ein Schüler, der R = 0 Ω einstellt, erwartet nach dem Text einen unendlich großen Strom und eine unendliche Güte. Die Simulation zeigt dagegen 20,0 mA und U_C = 6,32 V, weil der Innenwiderstand des Generators begrenzt. Bei R = 100 Ω liefert der Text Q = 3,16, die Simulation zeigt U_C/U = 2,11. Der Hinweis „Innenwiderstand 50 Ω“ (`ResonanceCurve.tsx:177`) steht zwar da, wird aber nirgends mit der Formel verbunden. Der Engine-Test `rlc.test.ts:153–160` rechnet richtig mit R_i + R.
_Vorschlag:_ Formel `:110` als `I_\text{max} = \frac{U}{R_\text{i} + R}` schreiben, Text `:106`: „Übrig bleibt nur der Widerstand im Kreis, also $R$ und der Innenwiderstand $R_\text{i}$ des Generators.“ Güte `:120`: „$Q = \dfrac{1}{R_\text{ges}}\sqrt{L/C}$ mit $R_\text{ges} = R_\text{i} + R$“. Beobachtung `reihe` ergänzen: „Auch mit R = 0 Ω bleibt der Strom endlich: Der Innenwiderstand von 50 Ω begrenzt ihn (I = 1 V / 50 Ω = 20 mA).“ Glossar `guete` (`glossary.ts:494`): „R = gesamter Widerstand im Kreis“. Empfehlenswert: im Reihenmodus ein Badge Q = √(L/C)/(R_i + R) anzeigen (siehe Befund 8).

**2 – Parallelkreis: „Generatorstrom bei f₀ am kleinsten, Spannung am größten“ gilt nur bei kleinem Wicklungswiderstand.**
`src/content/modules/resonance.ts:130` (Erklären), `:171–173` (Forscherauftrag `parallel`), Diagrammtitel `src/modules/resonance/ResonanceCurve.tsx:197` („Minimum bei f₀“), Test `experiment.test.ts:66–72` (nur R = 10 Ω). Der Regler R (`experiment.ts:24`, 0 … 1 kΩ) wirkt im Parallelmodus als Wicklungswiderstand in Reihe mit L. Bei 1 H/10 µF liegt das Strom-Minimum bei 100 Ω bei 0,98 f₀ und bei 220 Ω bei 0,89 f₀. Ab 470 Ω gibt es kein Minimum mehr, die Kurve fällt bis zum linken Rand (Tabelle 1.3). Mit kleinerem L/C passiert das schon ab 47–100 Ω. Der Forscherauftrag `parallel` kommt direkt nach `reihe`, der R = 100 Ω einstellen lässt. R bleibt beim Umschalten erhalten. Der Schüler sieht also das Kreuz f₀ neben dem Minimum (0,98 f₀) und das Maximum von U_p bei 1,04 f₀. Die Simulation rechnet richtig, aber Texte und Diagrammtitel stimmen dann nicht mehr.
_Vorschlag (eine der beiden Möglichkeiten):_
(a) Modell ändern: Im Parallelmodus den Verlustwiderstand als **Parallelwiderstand** R_p zu L und C legen (Auswahl z. B. ∞, 100 kΩ, 47 kΩ, 22 kΩ, 10 kΩ, 4,7 kΩ, 2,2 kΩ, 1 kΩ). Dann liegen Minimum von I und Maximum von U_p für jedes R_p genau bei f₀, mit Q = R_p·√(C/L), und alle Texte stimmen. Test: Minimum genau bei `F0_INDEX` für alle R_p.
(b) Modell behalten: R im Parallelmodus nur bis etwa 0,15·√(L/C) zulassen (dann bleibt das Minimum innerhalb von etwa 0,02 f₀; bei 100 mH/100 µF sind das aber nur 4,7 Ω, die Auswahl müsste also von L und C abhängen) und den Regler „Wicklungswiderstand R“ nennen. Text `:130` ergänzen: „Das gilt, solange der Wicklungswiderstand der Spule klein ist. Ein großer Widerstand verschiebt das Minimum zu kleineren Frequenzen und macht es flacher.“ Diagrammtitel: „Generatorstrom über der Frequenz (Minimum nahe f₀)“. Forscherauftrag `parallel`: „Stell zuerst $R$ = 0 Ω.“
Variante (a) ist didaktisch klarer und passt zur Gütedefinition im Text.

**3 – „Reihenschwingkreis: lässt f₀ durch (Saugkreis)“ widerspricht sich.**
`src/content/modules/resonance.ts:135–136`. „Saugkreis“ heißt der Reihenschwingkreis, weil er **parallel** zur Leitung liegt und f₀ dort absaugt, also kurzschließt. Die Frequenz f₀ kommt dann gerade **nicht** durch. Der Sperrkreis liegt **in Reihe** zur Leitung und sperrt f₀. Im Versuch hängt der Parallelkreis aber als Querzweig hinter R_V, und U_p ist bei f₀ am größten. Ein Schüler sieht also „sperrt f₀“ und gleichzeitig die größte Spannung bei f₀.
_Vorschlag:_
„- Reihenschwingkreis: Bei $f_0$ ist sein Widerstand am **kleinsten** (nur $R$). Quer zur Leitung geschaltet saugt er $f_0$ ab: **Saugkreis**.

- Parallelschwingkreis: Bei $f_0$ ist sein Widerstand am **größten**. In die Leitung geschaltet sperrt er $f_0$: **Sperrkreis**. Im Versuch liegt er hinter $R_\text{V}$ quer zur Leitung. Weil er dort kaum Strom aufnimmt, ist $U_\text{p}$ bei $f_0$ am größten.“
  Glossar: optional „Saugkreis – circuito risonante serie (filtro assorbitore)“ und „Sperrkreis – circuito trappola (circuito antirisonante)“, Übersetzung von der Lehrkraft bestätigen lassen.

### minor

**4 – Spannungsüberhöhung nur bei Q > 1.**
`src/content/modules/resonance.ts:116` und `:167`. Mit R = 470 Ω oder 1 kΩ (Grundeinstellung) ist U_C bei f₀ nur 0,61 V bzw. 0,30 V, also kleiner als die Generatorspannung. Wer nach dem Forscherauftrag weiter am Regler dreht, findet keine Überhöhung mehr.
_Vorschlag:_ Warnhinweis `:116`: „Ist die Güte größer als 1, sind $U_L$ und $U_C$ bei Resonanz größer als die Generatorspannung, nämlich $Q$-mal so groß (**Spannungsüberhöhung**).“

**5 – Maxima von U_C und U_L liegen nicht genau bei f₀.**
`src/content/modules/resonance.ts:167` („Bei f₀ … U_C und U_L sind dort viel größer“) und Diagramm `ResonanceCurve.tsx:209–224`. Bei R = 100 Ω liegen die Maxima bei 0,94 f₀ (U_C) und 1,06 f₀ (U_L), bei 220 Ω bei 0,80 f₀ und 1,25 f₀. Am Diagramm sieht man das deutlich. Bei f₀ schneiden sich die beiden Kurven.
_Vorschlag:_ Satz in der Beobachtung `reihe`: „Bei $f_0$ schneiden sich die Kurven von $U_C$ und $U_L$. Ihre Maxima liegen etwas darunter bzw. darüber, bei starker Dämpfung deutlich.“

**6 – Badge T₀ und Kreuze „1 T₀ bis 4 T₀“ bei starker Dämpfung.**
`src/modules/resonance/FreeOscillation.tsx:218–230, 279`, Text `resonance.ts:96`. Die gedämpfte Schwingung hat die Periodendauer T_d = T₀/√(1 − (R/R_c)²). Bei 470 Ω (1 H/10 µF) ist T_d = 1,49 T₀. Die Nulldurchgänge laufen dann sichtbar an den Kreuzen vorbei. Der Hinweis „Bei kleinem R … kaum messbar“ stimmt, sagt aber nicht, wie groß der Unterschied bei großem R ist.
_Vorschlag:_ Bei gedämpfter Schwingung zusätzlich „Periodendauer mit Dämpfung T_d = …“ anzeigen, oder in der Notiz unter den Badges: „Mit R = 470 Ω dauert eine Schwingung 1,49 T₀.“ Text `:96` ergänzen: „Je näher $R$ an den Grenzfall kommt, desto langsamer.“

**7 – „Drehkondensator etwa 20 pF bis 500 pF“, berechnet werden bis 837 pF.**
`src/content/modules/resonance.ts:242` mit `MW_F`/`MW_L` (`:217–218`). Drei von 28 Kombinationen liegen über 500 pF (550 kHz/100 µH: 837 pF, 600 kHz/100 µH: 704 pF, 550 kHz/150 µH: 558 pF). Die Kontrolle in der Lösung widerspricht dann dem Ergebnis.
_Vorschlag:_ In `generate` mit `drawUntil` nur Kombinationen mit 20 pF ≤ C ≤ 500 pF zulassen, oder 100 µH aus `MW_L` streichen (dann höchstens 558 pF, also zusätzlich 550 kHz/150 µH ausschließen).

**8 – Güte wird erklärt, aber nicht angezeigt.**
`src/modules/resonance/ResonanceCurve.tsx:165–175` (Kennwerte nur f₀), Forscherauftrag `resonance.ts:167` („kleinere Güte“). Der Schüler kann Q nicht ablesen und auch nicht prüfen, dass U_C/U = Q ist.
_Vorschlag:_ Im Reihenmodus ein Badge „Güte Q = √(L/C)/(R_i + R)“ (z. B. 6,32 bei R = 0). Im Parallelmodus nach Befund 2(a) Q = R_p·√(C/L). Damit wird Befund 1 auch im Versuch sichtbar.

**9 – `docs/engine-api.md` nennt `analytic/rlc.ts` nicht.**
Exportiert werden `resonanceFrequency`, `criticalResistance`, `seriesQuality`, `dampingOf`, `rlcFree`, `lcEnergy`, `seriesResonance` und `parallelResonance` (`src/engine/index.ts:43–48`). Dazu gehört, dass der Versuch die freie Schwingung bewusst nicht mit `solveTransient` rechnet (Kriechfall steif, `experiment.ts:3–4`). Dass `seriesQuality(R)` den ganzen Reihenwiderstand erwartet, fehlt ebenfalls.
_Vorschlag:_ Kurzer Abschnitt „Schwingkreis“ neben `analytic/ac.ts` (Zeile 143): Funktionen, Zählrichtung von i (aus der Plusplatte), Gültigkeit (`seriesQuality`: R = gesamter Reihenwiderstand; `parallelResonance`: R in Reihe mit L, bei R = 0 und f = f₀ unendlich).

### nit

**10 – „Filter in Netzteilen und Frequenzweichen“ als Anwendungen.**
`src/content/modules/resonance.ts:137`. Netzteile und Lautsprecherweichen verwenden LC-**Tief- und Hochpässe**, nicht abgestimmte Schwingkreise. Typische Beispiele für Schwingkreise sind Radioabstimmung, Oszillatoren, Saugkreise gegen Oberschwingungen im Netz, Sperrkreise (Rundsteuertechnik) und Metalldetektoren bzw. RFID.
_Vorschlag:_ „Anwendungen: Sender im Radio einstellen, Oszillatoren, Saugkreise gegen Oberschwingungen im Stromnetz, RFID-Karten.“

**11 – Parallelkreis: „ein großer Strom pendelt zwischen L und C“ ist im Versuch nicht sichtbar.**
`src/content/modules/resonance.ts:130`. Bei 1 H/10 µF/R = 0 fließt im Kreis I_C = U_p·ω₀C = 3,16 mA, der Generatorstrom ist ≈ 0. Gezeigt wird nur der Generatorstrom.
_Vorschlag:_ Optional Badge „Strom im Kondensator I_C“ im Parallelmodus. Oder Text: „… ein Strom, der viel größer ist als der Generatorstrom (Stromüberhöhung).“

**12 – Glossar `resonanzfrequenz`: „Eigenfrequenz“ ohne Einschränkung.**
`src/content/glossary.ts:475`. Die Eigenfrequenz des gedämpften Kreises ist f_d < f₀.
_Vorschlag:_ „Eigenfrequenz des ungedämpften Schwingkreises: … Mit Dämpfung schwingt er etwas langsamer.“

**13 – Aperiodischer Grenzfall im Versuch nie einstellbar.**
`src/modules/resonance/experiment.ts:24, 35`. Kein Wert aus `R_CHOICES` trifft ein R_c (Tabelle 1.2), der Text `DAMPING_TEXT.critical` kann nie erscheinen. Am nächsten liegen 220 Ω bei 100 mH/10 µF bzw. 1 H/100 µF (R_c = 200 Ω, leicht im Kriechfall).
_Vorschlag:_ Entweder 200 Ω in `R_CHOICES` aufnehmen und einen Forscherauftrag „1 H, 100 µF, R = 200 Ω: Grenzfall“ ergänzen, oder den Text unter den Badges anpassen: „Grenzfall bei R = … (im Versuch nicht genau einstellbar).“

**14 – Lückensymbol „R“ in `resonance-grenzfall`.**
`src/content/modules/resonance.ts:343`. Gefragt ist der Grenzwiderstand. Das Symbol „R“ allein ist mehrdeutig.
_Vorschlag:_ `gap('Rc', 'R_\\text{Grenz}', 'Ω', Rc)` und in Hinweis und Lösung dasselbe Zeichen.

**15 – Indizes C, L kursiv; `parallelResonance` bei R = 0 und f = f₀.**
Formelzeichen: Nach CEI EN 60027-1 sind beschreibende Indizes (C = Kondensator, L = Spule, p = parallel) aufrecht. Das Modul schreibt `U_C`, `X_L`, `W_C` kursiv, wie die älteren Module. Nur der Transformator schreibt `X_\text{L}` aufrecht, das Projekt ist hier uneinheitlich. Kein Fehler, der nur dieses Modul betrifft. Bei Gelegenheit projektweit vereinheitlichen.
`src/engine/analytic/rlc.ts:111`: Bei R = 0 und f = f₀ wird durch 0 geteilt, das Ergebnis ist ∞/NaN. Der Versuch rechnet über `solveAC` und ist davon nicht betroffen (dort I ≈ 10⁻¹² A). Im Doku-Kommentar vermerken oder abfangen.

## 3 Ohne Befund

- Erklären „Was ist ein Schwingkreis?“: Energie im elektrischen bzw. magnetischen Feld, Pendelvergleich (Lageenergie ↔ Kondensator, Bewegungsenergie ↔ Spule, Reibung ↔ R) ✔.
- „Energie pendelt“: W_C = ½CU₀², nach T/4 u_C = 0 und i maximal, Umladung mit umgekehrter Polarität, W_C + W_L = konst. ohne R, î = U₀√(C/L) ✔.
- „Resonanzfrequenz“: Thomsonsche Formel, Wurzelabhängigkeit (4 C → f₀/2), T₀ = 1/f₀, X_L = X_C bei f₀ ✔. Beispiel 1 H/10 µF → 50,3 Hz ✔. Die Warnung vor 230 V stimmt: Selbst mit 20 Ω Wicklungswiderstand ergäbe sich bei 50 Hz U_C ≈ 3,6 kV.
- „Dämpfung“: Grenzfall R = 2√(L/C), schnellstes Abklingen ohne Überschwingen, Kriechfall, gedämpft etwas langsamer als f₀ ✔ (Ergänzung: Befund 6).
- Generator-Modell 1 V~, R_i = 50 Ω, R_V = 1 kΩ: realistisch, Strom- und Spannungswerte im mA- bzw. V-Bereich, Sperrwirkung (R = 0: I bei f₀ ≈ 0, bei 0,2 f₀ 0,95 mA) deutlich sichtbar ✔.
- Schaltplan: Reihe G → R₁ → L₁ → C₁, Parallel G → R_V → (C₁ ∥ R₁–L₁) wie in den Formeln. Freie Schwingung mit Umschalter Laden/Schwingen, C₁ hält u₀ ✔.
- Glossar Italienisch: frequenza di risonanza, smorzamento, smorzamento critico, fattore di qualità (fattore di merito), periodo ✔. Symbole f₀, Q, T mit Einheiten ✔.
- Formelzeichen: f₀, T₀, Q, W, î, u_C/i klein für Augenblickswerte, U/I groß für Effektivwerte ✔ (Kursiv-Indizes: Befund 15).
- Normen: Keine Normbezüge im Modul, keine DIN/VDE ✔.

## Umsetzung

| Nr. | Schwere | Umsetzung |
| --- | ------- | --------- |
| 1   | major   | offen     |
| 2   | major   | offen     |
| 3   | major   | offen     |
| 4   | minor   | offen     |
| 5   | minor   | offen     |
| 6   | minor   | offen     |
| 7   | minor   | offen     |
| 8   | minor   | offen     |
| 9   | minor   | offen     |
| 10  | nit     | offen     |
| 11  | nit     | offen     |
| 12  | nit     | offen     |
| 13  | nit     | offen     |
| 14  | nit     | offen     |
| 15  | nit     | offen     |

## Umsetzung

| Nr. | Schwere | Umsetzung                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | major   | Erklären: $I_\text{max} = U/(R_\text{i} + R)$, Güte mit $R_\text{i} + R$, Glossar `guete` mit $R_\text{ges}$. Neues Badge „Q“ (Güte) im Versuch Resonanz; Forscherauftrag `reihe` nennt 20 mA und Q ≈ 6,3. Test in `ResonanceDiscover.test.tsx` und `experiment.test.ts`.                                                                                 |
| 2   | major   | Parallelkreis jetzt mit Parallelwiderstand R_p ∥ L ∥ C (`resonanceScene`, `parallelResonance`, eigene Auswahl `RP_CHOICES` 10 kΩ … 220 Ω, eigener Reglerzustand je Schaltung). Minimum des Generatorstroms und Maximum von U_p liegen für jeden Wert genau bei f₀ (Test). Ideal ohne R_p: I = 0 A bei f₀. Texte und Forscherauftrag `parallel` angepasst. |
| 3   | major   | Liste neu: Reihenkreis kleinster Widerstand bei f₀, quer zur Leitung = Saugkreis; Parallelkreis größter Widerstand, in Reihe zur Leitung = Sperrkreis.                                                                                                                                                                                                    |
| 4   | minor   | „Bei kleiner Dämpfung …“, „Nur bei Q > 1 gibt es eine Spannungsüberhöhung.“                                                                                                                                                                                                                                                                               |
| 5   | minor   | Forscherauftrag: „U_C und U_L sind dort gleich groß“ statt Maximum.                                                                                                                                                                                                                                                                                       |
| 6   | minor   | Diagrammtext: „1 T₀ bis 4 T₀ (ungedämpft). Mit Dämpfung schwingt der Kreis etwas langsamer.“                                                                                                                                                                                                                                                              |
| 7   | minor   | `resonance-abstimmen` zieht nur Paare mit C ≤ 500 pF (`drawUntil`).                                                                                                                                                                                                                                                                                       |
| 8   | minor   | mit Befund 1 (Badge Q).                                                                                                                                                                                                                                                                                                                                   |
| 9   | minor   | Abschnitt „Schwingkreis“ in `docs/engine-api.md`.                                                                                                                                                                                                                                                                                                         |
| 10  | nit     | Anwendungen: Radio, Oszillatoren, Sperrkreise gegen Störfrequenzen.                                                                                                                                                                                                                                                                                       |
| 11  | nit     | nicht umgesetzt: Der Kreisstrom zwischen L und C bräuchte eine weitere Anzeige; Erklären beschreibt ihn. Kandidat für später.                                                                                                                                                                                                                             |
| 12  | nit     | Glossar `resonanzfrequenz`: „Frequenz, bei der sich X_L und X_C aufheben; ohne Dämpfung schwingt der Kreis von selbst damit“.                                                                                                                                                                                                                             |
| 13  | nit     | nicht umgesetzt: Der Grenzfall liegt zwischen den Normwerten (632 Ω bei 1 H / 10 µF); der Text nennt ihn als Grenze, der Versuch zeigt beide Seiten.                                                                                                                                                                                                      |
| 14  | nit     | Lückensymbol $R_\text{Grenz}$.                                                                                                                                                                                                                                                                                                                            |
| 15  | nit     | Indizes im Modul aufrecht (`styles.upright`); `parallelResonance` fängt Y = 0 ab (I = 0, Z_p = ∞, Test).                                                                                                                                                                                                                                                  |
