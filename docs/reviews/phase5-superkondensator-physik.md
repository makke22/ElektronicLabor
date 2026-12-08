# Physik-Review Phase 5 – Modul „Superkondensator“ (Gleichstrom-Teil)

- **Branch:** `feat/superkondensator` · **Diff:** `git diff main` (32 Dateien, +2906/−26)
- **Vorgabe:** `docs/aufgaben/superkondensator-anweisung.md`, Gleichstrom-Teil: Stufe 1, 2A, 2B, 3b, Bonus, Abschnitt 6 (Referenzwerte) und 7 (Fehlverhalten). Wechselstrom (Stufe 3a), Oszilloskop und Lehrer-Modus sind bewusst nicht Teil dieses Reviews.
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-08
- **Ergebnis:** **Nicht freigegeben – 5 Muss, 7 Sollte, 10 Hinweise.** Die Rechnung selbst stimmt: Alle Referenzwerte aus Abschnitt 6 (Laden, Entladen, LED, Reihe/parallel nach 5 min, Bonus) treffen die e-Funktion bzw. meine Handrechnung auf ≤ 0,5 mV und ≤ 0,05 mA genau, der Zeitschritt von 3 s ist mehr als ausreichend. Blocker sind das Fehlverhalten aus Abschnitt 7 und die Anzeige: Die Strombegrenzung des Netzgeräts greift nur ohne Vorwiderstand (bei 10 V / 22 Ω zeigt das Amperemeter 455 mA), „ohne Vorwiderstand“ im LED-Versuch liefert `NaN` und zerstört den Zustand, das Voltmeter V1 in Abb. 7 misst im Schaltplan nur C₁, angezeigt wird aber die Spannung über beide, die Einheitenprüfung meldet „Gesucht ist undefined in J“, und beim LED-Kurzschluss stehen 71 A im Text.
- **Tests:** `npx vitest run --maxWorkers=2 src/engine/__review__/superkondensator.test.ts src/modules/supercap src/content/__review__ src/content/modules/exercises.test.ts` → 6 Dateien, 427 Tests grün. Meine Wegwerftests liegen im Scratchpad (`exp.test.ts`, `nan.test.ts`, `chk.test.ts`, eigene Konfiguration) und sind nicht Teil des Branches. `git diff main -- src e2e | grep -niE "\bDIN\b|\bVDE\b"`: kein Treffer.

## 1 Referenzwerte (nachgerechnet)

Sollwerte von Hand bzw. mit eigener Bisektion/Euler-Integration (Python, 1 s Schritt) hergeleitet: u_C = U·(1 − e^(−t/τ)), u_C = U₀·e^(−t/τ), i = (U − u_C)/R, LED U_D = U_F + n·U_T·ln(I / 20 mA). Istwerte aus `computeRun` (`src/modules/supercap/experiment.ts`, Idealmodus) und aus den Engine-Tests. Toleranz laut Vorgabe 0,002 V / 0,1 mA.

### 1.1 Stufe 1 (Abb. 1) und Stufe 2B (Abb. 2), R = 22 Ω, C = 100 F, τ = 2200 s

| t      | Soll U_C Laden   | Ist      | Soll I   | Ist       | Soll U_C Entladen | Ist      | Summe   |     |
| ------ | ---------------- | -------- | -------- | --------- | ----------------- | -------- | ------- | --- |
| 0 min  | 0,000 V          | 0,0000 V | 113,6 mA | 113,64 mA | 2,500 V           | 2,5000 V | 2,500 V | ✔   |
| 2 min  | 0,133 V          | 0,1327 V | 107,6 mA | 107,60 mA | 2,367 V           | 2,3673 V | 2,500 V | ✔   |
| 5 min  | 0,319 V          | 0,3187 V | 99,2 mA  | 99,15 mA  | 2,181 V           | 2,1813 V | 2,500 V | ✔   |
| 10 min | 0,597 V          | 0,5967 V | 86,5 mA  | 86,51 mA  | 1,903 V           | 1,9033 V | 2,500 V | ✔   |
| U_R    | 1,903 V (10 min) | 1,9033 V |          |           |                   |          |         | ✔   |

- τ = 22 Ω · 100 F = 2200 s = 36,7 min, 5 τ = 11 000 s = 3,06 h („gut 3 Stunden“) ✔. I₀ = 2,5 V / 22 Ω = 113,6 mA ✔.
- τ aus der Messung: −600 s / ln(1,903 / 2,5) = 2200 s ✔.
- Realistisch: I₀ = 2,5 V / (22 + 0,83 + 0,035) Ω = 109,3 mA (Ist 109,34 mA), U_C(10 min) = 0,580 V – Abweichung in der richtigen Richtung ✔. Leckwiderstand 2,5 V / 0,3 mA = 8,33 kΩ, τ_leck = 833 000 s, in 10 min ≈ 1,8 mV ✔ (Vorgabe „etwa 2 mV“).
- Zeitschritt: 3 s bei τ ≥ 1100 s, Trapez → Fehler ≪ 0,1 % ✔.

### 1.2 Stufe 2A (Abb. 3), R_V = 33 Ω, LED blau

| Größe                                   | Soll (eigene Rechnung)   | Ist (`computeRun`/Engine)   |                                           |
| --------------------------------------- | ------------------------ | --------------------------- | ----------------------------------------- |
| n·U_T                                   | 0,0517 V (Vorgabe)       | 2 · 25,693 mV = 0,05139 V   | ✔ (Abw. 0,6 %, Einfluss auf I₀ < 0,01 mA) |
| I₀ bei U_F = 2,3 V                      | 7,57 mA                  | 7,57 mA                     | ✔                                         |
| I₀ bei U_F = 2,1 V / 2,5 V              | 12,81 mA / 2,97 mA       | 12,8 / 3,0 mA (Test)        | ✔                                         |
| U_R am Anfang                           | 0,250 V                  | 0,2499 V                    | ✔                                         |
| gut sichtbar (I > 3 mA) bis             | 68,2 min, U_C = 2,301 V  | 68 min, 2,302 V             | ✔                                         |
| schwach (I > 1 mA) bis                  | 185,7 min, U_C = 2,179 V | 186 min, 2,179 V            | ✔                                         |
| LED „aus“ (I < 0,5 mA)                  | 309 min, U_C = 2,127 V   | außerhalb des 4-h-Horizonts | siehe S3                                  |
| 10 Ω, U_F = 2,1 V / 2,0 V               | 36,9 mA / 45,7 mA        | LED brennt durch            | ✔ (Text: S7)                              |
| ohne R_V, U_F = 2,3 V (ideal / mit ESR) | 0,98 A / 0,64 A          | `NaN`                       | ✘ M2, M5                                  |

### 1.3 Stufe 3b (Abb. 6 und 7), U_C nach 5 min

| Schaltung          | C_ges | τ      | Soll     | Ist      |     |
| ------------------ | ----- | ------ | -------- | -------- | --- |
| Einzel             | 100 F | 2200 s | 0,3187 V | 0,3187 V | ✔   |
| Parallel           | 200 F | 4400 s | 0,1648 V | 0,1648 V | ✔   |
| Reihe, gesamt 1–3  | 50 F  | 1100 s | 0,5967 V | 0,5967 V | ✔   |
| Reihe, je Supercap | –     | –      | 0,2984 V | 0,2984 V | ✔   |

Anzeige und Beschriftung in Abb. 7: ✘ M3.

### 1.4 Bonus und Datenblatt

| Größe                             | Soll                        | Ist (Test/Text)            |     |
| --------------------------------- | --------------------------- | -------------------------- | --- |
| E = ½·C·U²                        | 312,5 J                     | 312,5 J                    | ✔   |
| Q = C·U                           | 250 As = 69,4 mAh           | 250 C, „69“                | ✔   |
| t = C·ΔU / I (10 mA, 0,5 V)       | 5000 s = 83,3 min           | 5000 s                     | ✔   |
| I_k = U / ESR                     | 2,5 V / 0,035 Ω = 71,4 A    | 71,4 A                     | ✔   |
| 100 F / 100 µF                    | 10⁶ („eine Million Mal“)    | dto.                       | ✔   |
| Entladestation 10 Ω, 2,5 → 0,05 V | t = 1000 s · ln 50 = 65 min | Station endet bei ≤ 0,05 V | ✔   |

### 1.5 Übungsvorlagen (je 2000 Seeds)

Schülerweg wie Hinweis und Musterlösung, Zwischenwerte (t/τ, U_C, U_C/U₀, τ) auf 3 Stellen gerundet.

| Vorlage                   | außerhalb ±2 % | größte Abw. |     |
| ------------------------- | -------------- | ----------- | --- |
| `supercap-laden`          | 0              | 0           | ✔   |
| `supercap-energie`        | 0              | 0           | ✔   |
| `supercap-uc`             | 0              | 0,42 %      | ✔   |
| `supercap-tau-messung`    | 0              | 0,43 %      | ✔   |
| `supercap-ueberbrueckung` | 0              | 0           | ✔   |

Alle `expected`-Werte stimmen exakt mit meiner Rechnung. Einheitenhinweise: ✘ M4, S5.

## 2 Muss

**M1 – Strombegrenzung 0,3 A greift nur ohne Vorwiderstand.**
`src/modules/supercap/experiment.ts:118` ruft `limitedRun` nur bei `p.R === 0` auf. Der Regler „Netzgerät U“ geht bis 30 V (`SupercapDiscover.tsx:873–888`), die Widerstände ab 10 Ω. Nachgerechnet mit `computeRun`: U = 10 V, R_V = 22 Ω → I₀ = 455 mA; U = 30 V, R_V = 10 Ω → I₀ = 3,0 A, jeweils `limited = false`, kein Callout. Abschnitt 7 verlangt: „Netzgerät > 0,3 A: Konstantstrom-Betrieb, Spannung bricht zusammen, Anzeige ‚Strombegrenzung aktiv‘“ – unabhängig vom Widerstand. Das Amperemeter zeigt sonst einen Wert, den das Netzgerät gar nicht liefern kann.
_Vorschlag:_ Konstantstrom-Betrieb immer dann, wenn (U − U_C,ges) / (R + R_A) > 0,3 A: Abschnitt mit I = 0,3 A bis U_C,ges = U − 0,3 A · (R + R_A), danach normaler RC-Verlauf ab diesem Startwert (Umschaltpunkt analytisch oder als neuer Abschnitt). Callout-Text `SupercapDiscover.tsx:672` allgemein fassen: „Es würden mehr als 0,3 A fließen. Das Netzgerät liefert deshalb konstant 0,3 A, seine Spannung bricht zusammen.“ Test: 10 V / 22 Ω → I = 0,300 A, U_R = 6,6 V.

**M2 – LED-Versuch „ohne (Drahtbrücke)“ liefert `NaN` und zerstört den Zustand.**
`R_CHOICES` (`SupercapDiscover.tsx:49`) enthält 0 Ω auch für Abb. 3. `computeRun({ setup: 'led', R: 0, … })` liefert für **U_C, I und U_R `NaN`** – auch bei offenem Schalter S und im realistischen Modus (vier Fälle geprüft). `readAt` gibt diese Werte an die Anzeige, und `restart` (`:267–269`) übernimmt `reading.uc` als Startspannung des nächsten Abschnitts: Auch nach dem Zurückstellen auf 33 Ω bleibt der Supercap auf `NaN`, bis „Zurücksetzen“ gedrückt wird. Abschnitt 4: „keine Phantasiewerte“. Ursache vermutlich: LED direkt an der 2,5-V-Kondensatorspannung bzw. als Insel mit R_ON, die Newton-Iteration konvergiert nicht.
_Vorschlag:_ Im LED-Aufbau bei R = 0 die Netzliste nicht rechnen: Fehler `burnt` sofort beim Wählen (oder spätestens beim Schließen von S) und die LED als `burnt: true` in die Szene geben, U_C bleibt beim alten Wert. Zusätzlich in `computeRun` `r.ok` prüfen und bei Misserfolg den letzten gültigen Zustand halten. Regressionstest: `computeRun(led, R = 0)` liefert endliche Werte.

**M3 – Abb. 7: Voltmeter V1 misst im Schaltplan nur C₁, angezeigt wird die Spannung über beide.**
`src/circuit-view/scene.ts:1272` legt `V1` zwischen `c` und `m` (über C₁, Messpunkte 1–2), `V2` zwischen `m` und `0` (2–3). `experiment.ts:40, 132` (`uTotal: c`) und `SupercapDiscover.tsx:450` („U (beide Supercaps, V1)“) zeigen dagegen U zwischen `c` und Masse (1–3). Nach 5 min liest der Schüler am Gerät, das im Schaltplan über C₁ hängt, 0,597 V statt 0,298 V. Das widerspricht dem Lernziel „jeder Supercap bekommt etwa die Hälfte“.
_Vorschlag:_ Entweder V1 im Schaltplan von 1 nach 3 legen (`voltmeter('V1', 'c', '0')`, entspricht Abb. 7 „U gesamt“) und V2 über C₂ lassen, oder die Anzeige auf U_C1 (V1) und U_C2 (V2) umstellen und U_ges als berechnete Größe ausweisen. Beschriftung und Tabellenkopf (`:518`) anpassen. Test: Spannung am Meter `V1` aus der Netzliste = angezeigter Wert.

**M4 – Einheitenhinweis in den Übungen: „Gesucht ist undefined in J“.**
`src/content/exercise/check.ts:44–53`: `QUANTITY` kennt `J` und `C` nicht, obwohl sie in `OTHER_UNITS` (`:55`) und `BaseUnit` stehen. Geprüft: Eingabe „312,5 W“ in der Energielücke → „Du hast eine Leistung in W angegeben. Gesucht ist **undefined** in J.“; „250 F“ bzw. „250 V“ in der Ladungslücke → „… Gesucht ist **undefined** in C.“ Gerade die Verwechslung W/J und F/C (Formelzeichen C vs. Einheit C) ist bei diesen Aufgaben häufig.
_Vorschlag:_ `J: 'eine Energie'`, `C: 'eine Ladung'` ergänzen. Für `Q` zusätzlich erklären: „Achtung: C ist hier die Einheit Coulomb, nicht die Kapazität.“ Test in `check.test.ts` für beide Fälle.

**M5 – LED ohne Vorwiderstand: Text nennt 71 A.**
`SupercapDiscover.tsx:578–581, 690–698` und `experiment.ts:81–83` verwenden für `burnt` dieselbe Formel I = U / (ESR + R) wie für den Kurzschluss: „Ohne Widerstand fließt I = U / (ESR + R) ≈ 71 A … die LED verträgt nur etwa 30 mA“. Mit der LED im Kreis ist das falsch: Die LED-Kennlinie selbst begrenzt den Strom. Mit dem Modell der Vorgabe sind es bei 2,5 V und U_F = 2,3 V etwa 1,0 A (ideal) bzw. 0,64 A (mit 35 mΩ ESR). Auch das ist das 20- bis 30-Fache des zulässigen Stroms, die Aussage „LED brennt durch“ stimmt also, nur die Zahl und die Begründung nicht.
_Vorschlag:_ Für `burnt` den Strom aus U_C = U_D(I) + ESR · I lösen (oder ohne Zahl): „Ohne Vorwiderstand begrenzt nichts den Strom: Schon 0,2 V über U_F treiben fast 1 A durch die LED. Sie verträgt nur 30 mA und brennt sofort durch. Darum immer einen Vorwiderstand verwenden (hier 33 Ω).“ Die 71 A nur im Fall `short`.

## 3 Sollte

**S1 – Kurzschluss: Strom ohne Amperemeter-Widerstand, auch bei leerem Supercap.**
`experiment.ts:81–83`, `SupercapDiscover.tsx:578–581`. (a) `supercapShortCurrent(u0)` lässt R weg. Im realistischen Modus liegt im Entladekreis das Amperemeter mit 0,83 Ω: I = 2,5 V / 0,865 Ω = 2,9 A, nicht 71 A – und das liegt **unter** der Dauerstrom-Grenze von 5,2 A, der Text „weit über 5,2 A“ stimmt dann nicht. (b) Der Fehler wird auch bei u₀ ≈ 0 V ausgelöst: „Kurzschluss … ≈ 0 A. Das ist weit über der Dauerstrom-Grenze“. Abschnitt 7 spricht vom Kurzschluss eines **geladenen** Supercaps.
_Vorschlag:_ `supercapShortCurrent(u0, R + R_A)` mit R_A = 0,83 Ω (realistisch) bzw. 0; Satz „weit über 5,2 A“ nur bei I > 5,2 A, sonst „Das ist viel mehr, als Amperemeter und Kontakte vertragen“. Fehler nur bei u₀ > 0,05 V, sonst ohne Meldung (Strom 0).

**S2 – „Falsch gepolt“ auch dort, wo keine Spannung von außen anliegt.**
`experiment.ts:80` meldet `polarity` in jedem Aufbau. In Abb. 2 (Entladen) und Abb. 3 (LED) ist der Supercap selbst die Quelle: Falsch herum eingebaut entlädt er sich einfach in Gegenrichtung (Amperemeter negativ) bzw. die LED sperrt. Beschädigt wird er dabei nicht. Der Text „Der Pluspol des Supercaps muss an Plus“ (`SupercapDiscover.tsx:686`) passt dort nicht, weil es kein „Plus“ einer Quelle gibt. Außerdem: Vorgabe-Titel „Supercap falsch herum angeschlossen“ (Abschnitt 7), Ist „Supercap falsch gepolt“ (`:189`).
_Vorschlag:_ Polungsfehler nur in Abb. 1, 6, 7 (Netzgerät treibt Strom in Sperrrichtung). In Abb. 2/3 stattdessen Hinweis: „Der Strom fließt jetzt andersherum – das Amperemeter zeigt Minus.“ bzw. „Die LED sperrt.“ Titel wie in der Vorgabe. Satz „schon eine kleine Spannung zerstört ihn“ abschwächen: „Schon wenige Volt in Sperrrichtung schädigen ihn.“

**S3 – Stufe 2A: „geht nach rund 3 h aus“ passt nicht zur LED-Anzeige.**
`src/content/modules/supercap.ts:179`: „Danach glimmt sie noch, bis sie bei etwa 2,2 V nach rund 3 h ausgeht.“ Die Anzeige (`SupercapDiscover.tsx:47, 561–570`) schaltet erst unter 0,5 mA auf „LED aus“ – das ist nach 309 min bei 2,13 V, also außerhalb des 4-h-Horizonts (`experiment.ts:10`). Bei 3 h steht dort „LED glimmt nur noch“, „LED aus“ erscheint nie. Die Messtabelle nimmt dagegen „Ende (I < 1 mA)“ (`:536`). Ursache ist ein Widerspruch in der Vorgabe selbst (Abschnitt 5: aus bei < 0,5 mA; Abschnitt 6: Ende bei ≈ 2,2 V nach ca. 3 h – das ist die 1-mA-Grenze).
_Vorschlag:_ Eine Definition für Text, Tabelle und Lampe: „Ende = I < 1 mA (≈ 186 min, U_C ≈ 2,18 V)“. Beobachtung: „… danach wird sie immer schwächer. Unter 1 mA (nach gut 3 h, U_C ≈ 2,18 V) siehst du sie kaum noch.“ Lampe unter 1 mA „kaum sichtbar“, „aus“ erst unter 0,5 mA belassen und im Erklärtext nennen. Widerspruch der Vorgabe dem Lehrer melden.

**S4 – „ESR“ als Formelzeichen.**
`supercap.ts:345, 349` (`given('ESR', …)`, „$I_\text{k} = \dfrac{U}{ESR}$“) und `SupercapDiscover.tsx:692` („I = U / (ESR + R)“). In KaTeX wird `ESR` kursiv als Produkt E·S·R gesetzt. Nach CEI EN 60027-1 ist ein Formelzeichen ein einzelner Buchstabe, Präzisierung als Index; ESR ist eine Abkürzung.
_Vorschlag:_ $R_\text{ESR}$ (oder $R_\text{i}$) in Gegeben, Hinweis, Musterlösung und Callout: „$I_\text{k} = \dfrac{U}{R_\text{ESR}}$“, „I = U / (R_ESR + R)“. Glossar `esr` mit `symbol: 'R_\\text{ESR}'`. Testschlüssel in `aufgaben.test.ts`/`exercises.test.ts` mitziehen.

**S5 – Hinweis empfiehlt „As“, die Prüfung liest es nicht.**
`supercap.ts:319`: „Die Einheit Coulomb ist dasselbe wie Amperesekunde (As).“ Eingaben „250 As“, „312,5 Ws“ und „69 mAh“ ergeben „Das kann ich nicht lesen“. Der Schüler hat richtig gerechnet und bekommt eine unverständliche Rückmeldung.
_Vorschlag:_ In `checkAnswer` für die Grundeinheit `C` auch `As` (und `Ah` mit Faktor 3600), für `J` auch `Ws` akzeptieren. Wenn das nicht gewünscht ist: eigene Meldung „Schreib die Ladung in C (1 C = 1 As).“

**S6 – Abb. 7 ohne Messpunkte 1, 2, 3.**
`scene.ts:1143` nennt die Messpunkte im Kommentar, gezeichnet werden sie nicht. Abschnitt 5 (Stufe 3b) und Abnahme Abschnitt 8 verlangen die Beschriftung wie im Arbeitsblatt; die Aufgabe „je Supercap (1–2 bzw. 2–3)“ ist ohne sie nicht nachvollziehbar (siehe auch M3).
_Vorschlag:_ Knoten `c`, `m`, `0` an den Supercaps mit „1“, „2“, „3“ beschriften (Knotenpunkt plus Ziffer) und im ARIA-Text nennen.

**S7 – LED-Warnung „mit 10 Ω bis zu 37 mA“ gilt nur für U_F = 2,1 V.**
`supercap.ts:119`. Der Regler U_F geht bis 2,0 V hinunter (`SupercapDiscover.tsx:911`); dann sind es mit 10 Ω 45,7 mA. „bis zu“ ist damit falsch.
_Vorschlag:_ „Mit 10 Ω wären es 37 bis 46 mA (je nach LED) – sie brennt durch (höchstens 30 mA).“

## 4 Hinweise

**H1 – „bis zu 71 A“.** `supercap.ts:50, 154`, Vorgabe Abschnitt 7. Der ESR ist mit **höchstens** 35 mΩ angegeben, I_k = U / ESR ist also **mindestens** 71 A. _Vorschlag:_ „etwa 71 A (Datenblatt)“ bzw. „mehr als 70 A“.

**H2 – Datenblattwerte doppelt.** `scene.ts:1134–1136` definiert `SC_ESR`, `SC_LEAK`, `SC_AMMETER_REAL` erneut, statt `SUPERCAP`, `SUPERCAP_R_LEAK`, `AMMETER_SHUNT_REAL` aus `engine/devices/supercap.ts` zu importieren. Ebenso `KOFFER_R` in `content`. _Vorschlag:_ eine Quelle (engine) verwenden.

**H3 – Verrutschter Doc-Kommentar.** `src/engine/mna/solve.ts:121`: „Übersetzt ein Bauteil in ein Element“ steht jetzt über `ammeterShunt`, `toElement` hat zwei Kommentare über sich. _Vorschlag:_ Kommentar vor `toElement` verschieben.

**H4 – Konstantstrom im realistischen Modus.** `experiment.ts:89–112` hält 0,3 A bis genau U, auch wenn im realistischen Modus R_A + ESR = 0,865 Ω den Strom ab U − U_C < 0,26 V schon verkleinern würden. Mit der Lösung von M1 erledigt.

**H5 – Durchgebrannte LED stoppt nicht.** Bei 10 Ω und kleinem U_F brennt die LED während der Rechnung durch (`entry.run.ledBurnt`, `SupercapDiscover.tsx:281`), Schalter und Wiedergabe laufen aber weiter, eine Fehlermeldung wie bei R = 0 gibt es nicht. Abschnitt 7: „LED durchgebrannt, Stopp“. _Vorschlag:_ wie beim Fehler `burnt` behandeln (Callout, Stopp).

**H6 – τ in Minuten nicht lesbar.** „36,7 min“ in einer τ-Lücke → „Das kann ich nicht lesen“, obwohl die Musterlösung die Minuten mitnennt (`supercap.ts:222`). Kein neuer Befund (gilt für alle Zeitlücken), aber hier besonders naheliegend. _Vorschlag:_ `min` und `h` als Zeiteinheit akzeptieren oder gezielt melden: „Gib die Zeit in s an.“

**H7 – Glossar Leckstrom.** `glossary.ts` „Beim Supercap etwa 0,3 mA“: Das Datenblatt nennt **höchstens** 0,3 mA nach 72 h. _Vorschlag:_ „höchstens 0,3 mA (nach 72 h an Nennspannung)“; italienisch ggf. auch „corrente di fuga“.

**H8 – Normbezug in der Vorgabe.** `docs/aufgaben/superkondensator-anweisung.md:21` schreibt „CEI-/EN-Schaltzeichen (EN 60617)“ und nennt „DIN/VDE“ als Verbot. Liegt außerhalb von `src/`/`e2e/` und ist ein Zitat der Lehrervorgabe. _Vorschlag:_ beim nächsten Bearbeiten „CEI EN 60617“ schreiben; im Code steht es richtig (`Symbols.tsx`).

**H9 – Übung Überbrückung: ESR von 35 mΩ auch bei 10 F.** `supercap.ts:336–345`: C wird aus 10/22/47/100 F gezogen, der Kurzschlussstrom gilt aber für den 100-F-Typ. Fachlich unkritisch, weil der ESR gegeben ist. _Vorschlag:_ „Welcher Strom flösse beim Supercap aus dem Versuch (2,5 V, R_ESR = 35 mΩ) …“.

**H10 – Kleinigkeiten in Texten und Tests.**

- `supercap.ts:57`: „wenn der Strom kurz ausfällt“ → „wenn die Netzspannung kurz ausfällt“ (Strom fällt nicht „aus“).
- `superkondensator.test.ts:63` (U_R) und `:65–68` (τ) prüfen nur Konstanten bzw. dasselbe wie die Zeile davor. _Vorschlag:_ U_R aus der Spannung am Widerstand (`1` − `2`) der Netzliste lesen. Nach M1/M2 Regressionstests ergänzen (10 V / 22 Ω → 0,300 A; LED R = 0 → endlich).
- Energie wird in `ExerciseView` gelb wie die Leistung, Ladung wie die Kapazität eingefärbt (`ExerciseView.tsx:54–56`) – vertretbar, Formelzeichen steht immer dabei.

## 5 Fachtexte (ohne Befund)

- Erklären „Was ist ein Superkondensator?“, „Laden dauert lange“, „Entladen und die Summe“, „Supercap als Energiespeicher für eine LED“, „Zwei Supercaps“, „Sicherheitsregeln“: fachlich richtig, du-Form, kurze Sätze ✔. τ = R_V·C, I₀ = U/R_V, U_C,Laden + U_C,Entladen = U, τ = −t / ln(U_C/U₀), 1/C_ges = 1/C₁ + 1/C₂, „der kleinere bekommt mehr Spannung“ ✔.
- Forscheraufträge Stufe 1, 2B, 3b und „fehler“: Beobachtungen stimmen mit der Simulation überein ✔ (3 V über 22 Ω erreicht 2,7 V nach 84 min, im Horizont).
- Übungen: Aufgabentexte, Hinweise und Musterlösungen schlüssig; Gegeben in SI, Lücken mit Einheit, Zeit in s mit Minuten in Klammern ✔.
- Formelzeichen: U, I, R_V, R_E, C, τ, U_C (Index aufrecht), I₀, I_k, ΔU, E, Q nach CEI EN 60027 ✔ (Ausnahme ESR, S4).
- Zahlenformat: Dezimalkomma, schmales Leerzeichen in KaTeX (`2{,}5\,\mathrm{V}`), Tabellen-Export mit Komma und Tabulator ✔.
- Entdecken: Diagrammachsen wie im Arbeitsblatt (U_C 0 … 0,8 V / 0,1 V; I 0 … 120 mA / 20 mA; Entladen 0 … 2,5 V / 0,5 V; t 0 … 10 min / 1 min) ✔. Anzeige U mit 3 Nachkommastellen, I mit 0,1 mA ✔. Nennspannungswarnung über 2,5 V (auch je Supercap in Reihe), Beschädigung über 2,7 V mit Stopp und Ausgrauen ✔. Entladestation 10 Ω bis ≤ 0,05 V ✔. Zeitraffer ×1/×10/×60/×600, „10 min überspringen“, Stoppuhr in Simulationszeit ✔. Kapazitätstoleranz −20 % … +50 % ✔.
- Glossar: Superkondensator (supercondensatore), ESR (resistenza serie equivalente), Leckstrom (corrente di dispersione) ✔.
- Normbezüge im Code: nur CEI EN 60617, CEI EN 60027; keine DIN/VDE ✔.

## Umsetzung

| Nr. | Befund                                         | Umsetzung                                                                                                                                                                                                                                                         |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Strombegrenzung nur ohne R_V                   | `limitedRun` allgemein: Konstantstrom 0,3 A, solange (U − U_C) / (R_V + R_A) > 0,3 A, danach RC-Verlauf ab dem Umschaltpunkt. `Run.limitedUntil` statt `limited`, Callout allgemein formuliert. Test 10 V / 22 Ω → 0,300 A, U_R = 6,6 V, Umschalten bei ≈ 1133 s. |
| M2  | LED ohne R_V → NaN                             | „Drahtbrücke“ in der Szene als 1 mΩ statt 0 Ω; LED-Fehler wird vor der Rechnung aus der Kennlinie erkannt; Sicherheitsnetz in `computeRun` hält den letzten Zustand bei nicht endlichen Werten. Regressionstest (offener Schalter, R = 0 → 2,5 V).                |
| M3  | Abb. 7: V1 nur über C₁                         | V1 jetzt von 1 nach 3 (`c`–`0`), V2 über C₂ (2–3), Beschriftung „U (1–3, V1)“ / „U_C2 (2–3, V2)“.                                                                                                                                                                 |
| M4  | „Gesucht ist undefined in J/C“                 | `QUANTITY` um J (Energie) und C (Ladung) ergänzt, bei C zusätzlich „C ist hier die Einheit Coulomb, nicht die Kapazität“. Tests in `check.test.ts`.                                                                                                               |
| M5  | LED ohne R_V: 71 A                             | Neue Engine-Funktion `supercapLedCurrent` (Kennlinie + R + ESR, Bisektion, Test gegen Solver 0,1 %): ≈ 1 A ideal / 0,64 A mit ESR. Eigener Text für `burnt`, 71 A nur beim Kurzschluss.                                                                           |
| S1  | Kurzschluss ohne R_A, auch bei leerem Supercap | `shortCurrent` rechnet realistisch das Amperemeter (0,83 Ω) mit; Fehler nur bei U_C > 0,05 V und I > 5,2 A. Sonst normale Rechnung (realistisch 2,9 A), sehr kleines τ analytisch (`fastDischarge`).                                                              |
| S2  | Polung auch ohne Netzgerät                     | Polungsfehler nur in Abb. 1/6/7, Schalter in Abb. 2/3 ausgeblendet. Titel „Supercap falsch herum angeschlossen“, Text abgeschwächt.                                                                                                                               |
| S3  | „geht nach 3 h aus“                            | Beobachtungstext: „Unter 1 mA (nach gut 3 h, U_C ≈ 2,18 V) siehst du sie kaum noch.“ Lampe unter 1 mA „LED kaum noch sichtbar“, „aus“ unter 0,5 mA. Widerspruch der Vorgabe wird dem Lehrer gemeldet (PR-Text).                                                   |
| S4  | ESR als Formelzeichen                          | Überall $R_\text{ESR}$ (Übung, Erklärtext, Callout, Glossar), Testschlüssel angepasst.                                                                                                                                                                            |
| S5  | As wird nicht gelesen                          | Gleichwertige Einheiten in `checkAnswer`: As, Ah (C), Ws, Wh (J). Tests.                                                                                                                                                                                          |
| S6  | Messpunkte 1, 2, 3 fehlen                      | Overlay mit „1“, „2“, „3“ an den Knoten in Abb. 7, im zugänglichen Namen genannt.                                                                                                                                                                                 |
| S7  | „bis zu 37 mA“                                 | Text: 37 mA (U_F = 2,1 V) bis 46 mA (2,0 V); Test für beide.                                                                                                                                                                                                      |
| H1  | „bis zu 71 A“                                  | „mindestens 71 A“.                                                                                                                                                                                                                                                |
| H2  | Datenblattwerte doppelt                        | `scene.ts` nutzt `SUPERCAP`, `SUPERCAP_R_LEAK`, `AMMETER_SHUNT_REAL` aus der Engine.                                                                                                                                                                              |
| H3  | Doc-Kommentar `solve.ts`                       | nicht geändert (nur Position, kein Inhalt) – beim nächsten Engine-Eingriff.                                                                                                                                                                                       |
| H4  | Konstantstrom ohne ESR/R_A                     | mit M1 erledigt (R_A eingerechnet, ESR vernachlässigbar).                                                                                                                                                                                                         |
| H5  | LED (10 Ω) brennt ohne Meldung                 | erledigt mit M5: Fehler „LED durchgebrannt“ mit Strom beim Einschalten.                                                                                                                                                                                           |
| H6  | „36,7 min“ in τ-Lücke                          | offen: Minuten als Eingabe für Sekunden-Lücken betrifft alle Module, eigenes Thema.                                                                                                                                                                               |
| H7  | Leckstrom „höchstens, nach 72 h“               | Glossar ergänzt.                                                                                                                                                                                                                                                  |
| H8  | „EN 60617“ in der Vorgabe                      | nur Vorgabe (Fremddokument), Code korrekt – unverändert.                                                                                                                                                                                                          |
| H9  | ESR des 100-F-Typs bei 10–47 F                 | Aufgabentext nennt jetzt ausdrücklich „beim 100-F-Supercap aus dem Versuch“.                                                                                                                                                                                      |
| H10 | Kleinigkeiten                                  | „Netzspannung fällt aus“; Regressionstests M1/M2 ergänzt; Konstanten-Tests bleiben als Dokumentation.                                                                                                                                                             |
