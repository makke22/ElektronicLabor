# Physik-Review Phase 4 – Modul „Reihenschaltung“

- **Branch:** `feat/series` · **Diff:** `42f457a..2d4e177`
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-03
- **Ergebnis:** **Freigabe mit Auflagen.** Keine blockierenden Befunde. Die Physik stimmt, Szene und Autorange rechnen richtig. Vor dem Merge sollten die Befunde S1–S4 behoben werden (Randfall genau 200 mA, Texte bei OL/Sicherung, Prüfung bei 0 A, Maschenregel mit eingesetztem Messgerät).

## 1 Referenzwerte (nachgerechnet)

Mit einer Wegwerf-Rechnung (vitest, danach gelöscht) gegen `measureSeries`, `seriesScene` und `solveDC`. Toleranz 0,1 %.

| Prüfpunkt                                 | Sollwert (analytisch)                              | Istwert                                       | Abweichung |     |
| ----------------------------------------- | -------------------------------------------------- | --------------------------------------------- | ---------- | --- |
| R_ges = 100 + 220 + 330 + 470 Ω           | 1120 Ω                                             | 1120 Ω (Badge)                                | 0          | ✔   |
| I ideal = 9 V / 1120 Ω                    | 8,035 714 mA                                       | 8,04 mA (Badge, `solveDC` ohne Messgerät)     | < 1e-9     | ✔   |
| I mit 10-Ω-Shunt = 9 V / 1130 Ω           | 7,964 602 mA                                       | 7,964 602 mA, Anzeige „7.96“ im 20-mA-Bereich | < 1e-9     | ✔   |
| Gleicher Messwert an allen 4 Messstellen  | 7,964 602 mA                                       | Stelle 0–3: identisch (Bereich 20 mA)         | < 1e-11    | ✔   |
| Shunt-Rückrechnung U/I − R_ges            | 10 Ω                                               | 10,000 Ω                                      | < 1e-9     | ✔   |
| Teilspannungen ideal U₁…U₄                | 0,8036 / 1,7679 / 2,6518 / 3,7768 V                | gleich (VoltageBar), Σ = 9 V                  | < 1e-9     | ✔   |
| Spannung am Amperemeter (Stelle 1, 20 mA) | 7,9646 mA · 10 Ω = 79,6 mV                         | 8,2035 − 8,1239 = 79,6 mV                     | < 1e-6     | ✔   |
| 1 V an 2 × 10 kΩ, 200-µA-Bereich (1 kΩ)   | 47,62 µA                                           | 47,62 µA                                      | < 1e-9     | ✔   |
| Autorange 2 mA → 20 mA (2 × 500 Ω): 2,1 V | 2,1/1100 = 1,909 mA → 2-mA-Bereich                 | „1.909“ mA, 2-mA-Bereich                      | 0          | ✔   |
| Autorange 2,2 V                           | mit 100 Ω: 2,0 mA → OL; 20 mA: 2,2/1010 = 2,178 mA | „2.18“ mA, 20-mA-Bereich                      | 0          | ✔   |
| 0 V                                       | 0 A, kleinster Bereich                             | „0.0“ µA                                      | –          | ✔   |
| Größter Strom im Modul (24 V, 2 × 10 Ω)   | 1,2 A → Sicherung 0,2 A löst aus                   | Sicherung, Anzeige „0.0“ mA                   | –          | ✔   |

Weitere Prüfungen:

- **Polung des Amperemeters** (`scene.ts:347`): `plus` am Knoten zur Quelle (+), `com` am neuen Knoten `m` → Strom fließt bei + hinein, Anzeige positiv. ✔
- **Messstellen** (`scene.ts:303–350`): Stelle k = Leiterzug vor R(k+1), Stelle 0 zwischen Quelle (+) und R₁; Bereichsprüfung `0 ≤ at < n` mit `RangeError`. ✔
- **Auflösung 3½ Stellen:** 200 µA → „199.9“, 2 mA → „1.999“, 20 mA → „19.99“, 200 mA → „199.9“ (engine/meter). ✔
- **Shunts** 0,2 V / Bereich = 1 kΩ / 100 Ω / 10 Ω / 1 Ω, Sicherung 0,2 A in Reihe – stimmt mit `docs/engine-api.md` überein. ✔
- **Schaltzeichen** Amperemeter: Kreis mit „A“ (CEI EN 60617). ✔
- **Normen:** `grep -rniE "\bDIN\b|\bVDE\b"` über `src/`, `e2e/`, `docs/` (ohne Reviews): einziger Treffer ist die Regel selbst in `docs/PLAN.md:168`. ✔ Normbezug im Modul: „E12-Reihe (CEI EN 60063)“ (`SeriesDiscover.tsx:407`). ✔
- **Formelzeichen** (CEI EN 60027): U, I, R, P; Index „ges“ aufrecht (`R_\text{ges}`), Teilgrößen mit tiefgestellten Ziffern (U₁, I₂). ✔
- **Zahlenformat:** Texte mit Dezimalkomma und schmalem Leerzeichen (`formatQuantity`: „7,96 mA“, „804 mV“). Messgerät bewusst mit Dezimalpunkt, im Fußtext erklärt (`SeriesDiscover.tsx:344`), `aria-label` mit Komma (`MeterDisplay.tsx`). ✔
- **Bestehende Tests:** `src/modules/series`, `src/circuit-view`, `src/content` – 13 Dateien, 362 Tests grün.

## 2 Befunde

### Blockierend

Keine.

### Sollte (vor dem Merge beheben)

**S1 – Genau 200 mA: einmal OL, einmal Sicherung (Gleitkomma-Zufall)**

- **Datei:Zeile:** `src/modules/series/measure.ts:23`, Ursache in `src/engine/mna/solve.ts:352` (`>` gegen 0,2 A) und `src/engine/meter/readMeter.ts` (`isOverload` ab 199,9 mA)
- **Befund:** Liegt der Strom im 200-mA-Bereich exakt bei 200 mA (U/(R_ges + 1 Ω) = 0,2 A), zeigt das Gerät je nach Rundungsfehler **OL** (z. B. 4,6 V an 12 + 10 Ω; 5,0 V an 12 + 12 Ω) oder meldet **Sicherung durchgebrannt** (4,2 V an 10 + 10 Ω: I = 0,200 000 000 000 000 18 A). Mit dem 0,1-V-Raster des Reglers und den E12-Werten gibt es dafür 112 Kombinationen (nur R ≤ 100 Ω geprüft). Der Fehlertext lautet dann „Es floss mehr als 200 mA (200 mA)“ – das widerspricht sich.
- **Begründung:** Physikalisch ist ein Strom genau am Nennstrom kein Auslösefall; die Anzeige muss reproduzierbar sein.
- **Vorschlag:** Sicherungsvergleich mit relativer Toleranz (z. B. `|I| > I_fuse · (1 + 1e-9)`) wie bei `isOverload`; Engine-Test „genau 0,2 A → keine Auslösung“ ergänzen. Das OL-Fenster 199,9 … 200 mA bleibt dann bestehen und braucht den Text aus S2.

**S2 – OL-Text passt nicht zu einem Messgerät mit Autorange**

- **Datei:Zeile:** `src/content/modules/series.ts:373–381` (kein Override für `meter-overload`), Anzeige in `src/modules/series/SeriesDiscover.tsx:338–342`
- **Befund:** Im Modul wählt das Gerät den Bereich selbst (Fußtext „Den Bereich wählt es selbst“). OL kommt nur noch im größten Bereich vor. Der Basistext sagt aber „Stell einen größeren Bereich ein. Tipp: Beginn immer mit dem größten Bereich …“ – einen größeren mA-Bereich gibt es nicht, und der Schüler kann den Bereich gar nicht wählen.
- **Vorschlag:** Eigener Text in `series.errors['meter-overload']`, z. B.: „Das Display zeigt **OL**: Der Strom ist größer als der größte mA-Bereich (200 mA). Dreh die Spannung herunter oder nimm größere Widerstände.“

**S3 – Prüfen bei durchgebrannter Sicherung oder 0 V meldet „Überall derselbe Strom“**

- **Datei:Zeile:** `src/modules/series/SeriesDiscover.tsx:165–181`, `355–369`; `src/content/exercise/check.ts` (`relErr` bei `expected === 0` = absoluter Wert)
- **Befund:** Bei durchgebrannter Sicherung oder U = 0 ist der Sollwert 0 A. `relErr` rechnet dann absolut in A, die Toleranz 0,02 wirkt als **±20 mA**. Jede Eingabe bis 20 mA (z. B. „15“) gilt als richtig, und das Lob „Du hast an jeder Stelle denselben Strom gemessen … I = I₂ = I₃ …“ erscheint, obwohl kein Strom fließt.
- **Vorschlag:** „Prüfen“ deaktivieren bzw. einen eigenen Hinweis zeigen, solange die Sicherung ausgelöst hat oder I = 0 ist („Erst muss ein Strom fließen …“). Allgemein in `check.ts`: bei `expected === 0` eine sinnvolle absolute Toleranz in der Anzeigeeinheit verwenden.

**S4 – Maschenregel/Werte im Schaltplan mit eingesetztem Amperemeter**

- **Datei:Zeile:** `src/modules/series/SeriesDiscover.tsx:71–77` (Teilspannungen ohne Messgerät), `93–96` (Schaltplan mit Messgerät), `302` (Badge I ohne Messgerät), `src/content/modules/series.ts:129–131` (Entdecken-Aufgabe „Summe ist genau die Quellenspannung“)
- **Befund:** Mit „Werte im Schaltplan zeigen“ und eingesetztem Amperemeter stammen Schaltplan-Werte aus der Lösung **mit** Shunt (I = 7,96 mA, U₁ … U₄ zusammen 8,920 V), Badge I und Teilspannungs-Balken aus der Lösung **ohne** Messgerät (8,04 mA, Σ 9,000 V). Auf einem Bildschirm stehen dann zwei verschiedene Werte für I und U₄ (3,74 V im Plan, 3,78 V im Balken). Wer die Schaltplanwerte addiert, kommt nicht auf 9 V – die fehlenden 79,6 mV liegen am Amperemeter und sind nirgends beschriftet.
- **Begründung:** Didaktisch ist das genau der Lerninhalt („die Teilspannungen ergeben zusammen U“) – er darf nicht durch Anzeige-Mischung scheinbar widerlegt werden.
- **Vorschlag:** Entweder alle Werte aus derselben Lösung nehmen und bei eingesetztem Messgerät die Spannung am Amperemeter U_A als eigenen (grauen) Abschnitt im Balken zeigen, oder Badge/Balken ausdrücklich mit „ohne Messgerät gerechnet“ beschriften. Mindestens den Badge I und den Schaltplan konsistent machen.

### Kann (Verbesserungen)

**K1 – Sicherungstext und 10-A-Buchse** (`src/content/modules/series.ts:378–380`)
Fachlich richtig. Zwei Ergänzungen: (a) „Für große Ströme hat das Messgerät die 10-A-Buchse“ sollte sagen, dass man dafür die **rote Messleitung umsteckt und den Drehschalter auf 10 A stellt** – sonst wirkt es wie ein Ersatz-Bereich der mA-Buchse. (b) Bei 24 V an 2 × 10 Ω fließen 1,2 A, je Widerstand 14,4 W – ein Hinweis „so viel Strom macht auch die Widerstände heiß“ wäre ehrlicher, als die 10-A-Buchse anzubieten. Optional: echte Sicherungen lösen nicht sofort beim Nennstrom aus („abgesichert“ ist als Vereinfachung in Ordnung).

**K2 – Ansage bei durchgebrannter Sicherung** (`SeriesDiscover.tsx:113–114`)
Bei Sicherungsauslösung sagt die Live-Region „Es zeigt 0 Ampere“ (nur `overload` wird abgefangen). Besser: „Sicherung durchgebrannt, das Display zeigt 0“. Außerdem wird der exakte Rechenwert gesprochen, nicht der angezeigte – für eine Ableseaufgabe besser `reading.display` (mit Komma) plus Einheit sprechen.

**K3 – Callout-Titel** (`SeriesDiscover.tsx:339`): „Messgerät überlastet“ auch bei Sicherungsauslösung; „Sicherung durchgebrannt“ wäre treffender (Titel je Ereignis).

**K4 – µA-Anzeige, Eingabefeld in mA** (`SeriesDiscover.tsx:234`)
Im 200-µA-Bereich zeigt das Gerät z. B. „47.6 µA“, das Feld erwartet mA. `checkAnswer` fängt „47,6“ mit dem 1000-fach-Hinweis ab und akzeptiert „47,6 µA“ – das ist in Ordnung und sogar lehrreich. Ein kurzer Hinweis im Fußtext („Zeigt das Gerät µA, rechne um oder schreib die Einheit dazu“) würde Frust vermeiden.

**K5 – Toleranz ±2 % gegen den Messwert**: Im 20-mA- und 200-mA-Bereich weicht der gerechnete Idealwert weniger als 2 % ab (Arbeitsblatt: 0,89 %). Wer rechnet statt misst, bekommt ebenfalls „Richtig“. Für eine Ableseaufgabe wäre ±0,5 % bzw. ±1 Digit passender; als Projektvorgabe (±2 %) aber zulässig.

**K6 – Benennung I, I₂, I₃ …** (`SeriesDiscover.tsx:36`) folgt dem Arbeitsblatt; im Erklären-Text steht `I = I_1 = I_2 = I_3`. Ein Satz im Entdecken-Text („I ist der Strom vor R₁“) verbindet beide Schreibweisen.

**K7 – Entdecken-Aufgabe „Verdopple R₁“** (`series.ts:134–137`): Mit E12-Werten geht Verdoppeln nur ungefähr (100 → 220 Ω). Vorschlag: „Stell R₁ ungefähr auf den doppelten Wert“.

**K8 – Lichterkette 230 V / 50 Hz** (`series.ts:38`): Wechselspannungsbeispiel im Gleichstrom-Modul. Fachlich richtig (ohmsche Last, Effektivwerte), „alte“ Lichterkette korrekt eingeschränkt. Kein Handlungsbedarf.

**K9 – Autorange ohne Hysterese** (`measure.ts:17–26`): Wegen des größeren Shunts im kleineren Bereich kann ein Strom knapp über der Bereichsgrenze im kleineren Bereich noch angezeigt werden (Bürdenspannung). Das ist physikalisch richtig und realistisch; nur zur Kenntnis.

## 3 Geprüfte Lerntexte (fachlich ✔)

- Erklären: „Ein Weg für den Strom“, Maschenregel (2. kirchhoffsches Gesetz), Ersatzwiderstand („immer größer als der größte Einzelwiderstand“ – für R > 0 richtig), Spannungsteiler inkl. Belastungshinweis („Last viel größer als R₂“) ✔
- Beispiel 9 V an 1 kΩ + 2 kΩ → 3 V und 6 V ✔
- Üben: Ersatzwiderstand, Strom (I = I₂ = I₃ = I₄), Teilspannungen mit Maschenkontrolle, Spannungsteiler, unbekannter Widerstand (U₁₂ = U − U₃), Leistung (P = I²·R, „am größten Widerstand die meiste Wärme“) ✔
- Fehlertext „floating-node“ für die Reihenschaltung ✔; „fuse-blown“ ✔ (Ergänzungen siehe K1, Randfall S1)
- Entdecken-Callout „Überall derselbe Strom“ und Shunt-Erklärung (ideal = U/R_ges, Shunt = U/I_gemessen − R_ges = 10 Ω) ✔ – nur mit S3 absichern.

## 4 Freigabe

Freigabe für den Merge, sobald **S1–S4** erledigt sind (S1 mit Engine-Test gegen den Grenzfall genau 0,2 A). Die K-Punkte können in einem Folge-PR kommen.

## Umsetzung (feat/series)

| Befund | Stand                                                                                                                                        |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| S1     | behoben: Sicherungen (Bauteil und Messgerät) lösen mit relativer Toleranz 1e-9 erst über dem Nennstrom aus; Engine-Test für genau 0,2 A      |
| S2     | behoben: eigener Text `meter-overload` für die Reihenschaltung (größter mA-Bereich reicht nicht, Spannung herunter oder größere Widerstände) |
| S3     | behoben: „Prüfen“ prüft nicht, solange kein Strom fließt oder das Messgerät nicht messen kann, und erklärt warum                             |
| S4     | behoben: Strom-Badge und Teilspannungen aus derselben Lösung wie der Schaltplan; Spannung am Amperemeter als eigener Abschnitt U_A im Balken |
| K1     | behoben: Umstecken in die 10-A-Buchse und Drehschalter auf 10 A, Hinweis auf heiße Widerstände                                               |
| K2     | behoben: Ansage und Messgerät-Text nennen die durchgebrannte Sicherung und sprechen den angezeigten Wert                                     |
| K3     | behoben: Titel „Sicherung durchgebrannt“ bzw. „Messbereich überschritten“                                                                    |
| K4     | behoben: Fußtext „Zeigt es µA, rechne in mA um“                                                                                              |
| K5–K9  | zur Kenntnis, keine Änderung                                                                                                                 |
