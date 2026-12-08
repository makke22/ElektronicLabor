# ElektroLab – Modul „Der Superkondensator“

Anweisung für Claude Code. Ziel: Die Übungsaufgabe **„Der Superkondensator“** (Arbeitsblatt, 2. Klasse Lehrlinge Elektriker, BBZ Bruneck, Lernfeld 2.1) soll in ElektroLab **mit genau denselben Angaben** simulierbar sein. Die Schüler sollen am Bildschirm dieselben Schaltungen aufbauen, dieselben Werte einstellen und dieselben Messwerte ablesen wie im hps-Koffer.

## 0. Vorgehen

1. Lies zuerst die vorhandene Struktur von ElektroLab (Bauteil-Modell, Solver, Messgeräte, Diagramme, Tests) und **übernimm das bestehende Design und die Architektur**. Dieses Modul erweitert sie, es ersetzt nichts.
2. Setze die Arbeit in dieser Reihenfolge um: (1) Bauteile, (2) Solver und Zeitraffer, (3) Messgeräte, (4) sechs Aufgaben-Vorlagen, (5) Fehlerverhalten, (6) Tests mit den Referenzwerten aus Abschnitt 6.
3. Arbeite mit kleinen Schritten und einem PR pro Schritt. Alle Referenzwerte in Abschnitt 6 müssen als automatische Tests laufen.
4. Wenn etwas unklar ist oder der bestehende Code etwas anderes nahelegt, frage nach, statt zu raten.

## 1. Rahmen

- Sprache der Oberfläche: Deutsch, Anrede der Schüler mit **du**. Zahlen mit Dezimalkomma.
- Normen: Südtirol, also **CEI-/EN-Schaltzeichen (EN 60617)**, keine DIN/VDE-Bezüge. Widerstand als Rechteck, polarisierter Kondensator mit „+“ am Pluspol.
- Aufgaben werden im Unterricht schriftlich im OneNote-Kursnotizbuch gelöst. ElektroLab dient zum Ausprobieren und Kontrollieren. Deshalb: **Messwerte als Tabelle kopierbar** (Tab-getrennt) und Diagramm als PNG exportierbar.
- Die **Stufenfarben** des Arbeitsblatts übernehmen: Stufe 1 grün `#2a9d55`, Stufe 2 orange `#e08a00`, Stufe 3 rot `#d62828`, Bonus violett `#6a3fb5`.

## 2. Bauteile (Parameter genau so übernehmen)

| Bauteil                                    | Parameter                                                                                                                                                                                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Superkondensator** Samxon DRE107S0EL60RR | C = **100 F**, Nennspannung **2,5 V**, Stoßspannung **2,7 V**, ESR (DC) max. **35 mΩ**, Leckstrom max. **0,3 mA** nach 72 h, Kurzschlussstrom lt. Datenblatt **71 A**, 18 × 60 mm, −25 … +70 °C, **polarisiert** (Minusstreifen am Gehäuse)          |
| Widerstände (hps, 2 W)                     | 10 Ω, **22 Ω**, **33 Ω**, 100 Ω, 220 Ω, 330 Ω, 470 Ω, 680 Ω, **1 kΩ**, **4,7 kΩ**, 10 kΩ                                                                                                                                                             |
| Kondensatoren (hps)                        | **0,22 µF**, **0,47 µF**, **1,0 µF** (unpolarisiert)                                                                                                                                                                                                 |
| LED blau (eigene LED, nicht im Koffer)     | Durchlassspannung U<sub>F</sub> = 2,3 V bei 20 mA, Modell U<sub>D</sub>(I) = U<sub>F</sub> + n·U<sub>T</sub>·ln(I / 20 mA) mit n·U<sub>T</sub> = 0,0517 V; max. Dauerstrom 30 mA. U<sub>F</sub> als einstellbarer Parameter (2,0 bis 2,5 V) anbieten |
| Kippschalter                               | ideal, offen/zu                                                                                                                                                                                                                                      |
| Netzgerät                                  | Gleichspannung 0 … 30 V, Strombegrenzung 0,3 A (bei Überschreiten Konstantstrom-Betrieb), Anzeige 0,01 V                                                                                                                                             |
| Funktionsgenerator                         | Sinus und Rechteck, 10 Hz … 5 MHz, Leerlaufspannung bis 7 V<sub>eff</sub>, Innenwiderstand 50 Ω                                                                                                                                                      |
| Multimeter (zwei Stück)                    | V DC, A DC (0,1 … 300 mA), V AC, A AC, Eingangswiderstand > 100 kΩ (Spannung)                                                                                                                                                                        |
| Oszilloskop                                | 2 Kanäle, Zeitbasis in ms/Teil, Volt/Teil je Kanal, Trigger Kanal 1                                                                                                                                                                                  |
| Stoppuhr                                   | in der Oberfläche, mit Zeitraffer gekoppelt                                                                                                                                                                                                          |

**Supercap-Modell:** idealer Kondensator C in Reihe mit ESR (35 mΩ), parallel dazu ein Leckwiderstand R<sub>leck</sub> = 2,5 V / 0,3 mA ≈ 8,33 kΩ (schaltbar, Standard: an; in 10 min nur etwa 2 mV Einfluss). Kapazitätstoleranz bei „realistisch“: −20 % … +50 % (zufälliger fester Wert pro Bauteil, einstellbar). Im Idealmodus exakt 100 F.

## 3. Rechenmodell und Zeit

- **Zwei Modi** (Schalter „Ideal / Realistisch“, Standard **Ideal**):
  - **Ideal:** Amperemeter R = 0 Ω, Generator ohne Innenwiderstand, C genau nominal. Die Ergebnisse müssen mit den Referenzwerten in Abschnitt 6 **bis auf Rundung** übereinstimmen.
  - **Realistisch:** Amperemeter 0,83 Ω im mA-Bereich (Spannungsfall bis 250 mV bei 300 mA), Generator R<sub>i</sub> = 50 Ω, Toleranzen und Leckstrom aktiv. Abweichungen von den Referenzwerten bis etwa 5 % (Supercap-C bis 50 %) sind dann gewollt und gehören zu den Fragen im Arbeitsblatt („Warum weicht dein Wert ab?“).
- **Gleichstrom, zeitabhängig (Stufe 1, 2, 3b):** Netzwerk mit modifizierter Knotenanalyse, Zeitschritt mit Trapezverfahren oder analytische Lösung des RC-Gliedes. Es genügt, wenn der Fehler gegenüber der e-Funktion < 0,1 % bleibt.
- **Zeitraffer:** Weil τ = R·C = 22 Ω · 100 F = **2200 s (36,7 min)** beträgt, braucht die Simulation einen Zeitraffer **×1, ×10, ×60, ×600** und einen Knopf „10 min überspringen“. Die Stoppuhr zeigt immer die **simulierte** Zeit in min:s.
- **Wechselstrom (Stufe 3a):** Eingeschwungener Zustand per komplexer Rechnung (Zeiger) bei f = 1 kHz, Anzeige der Effektivwerte. X<sub>C</sub> = 1 / (2·π·f·C).
- **Oszilloskop (Bonus):** Zeitverlauf für Rechteck 6 V<sub>ss</sub>-Quelle über 4,7 kΩ und 0,22 µF (τ = 1,034 ms).
- Alle Bauteile haben eine **Startspannung** (Zustand „entladen“ = 0 V oder „vorgeladen“ = 2,5 V).

## 4. Messgeräte-Verhalten

- Multimeter: Messart und Bereich wählbar, Anzeige mit 3 Nachkommastellen (V) bzw. 0,1 mA (mA). Strommesser **in Reihe**, Spannungsmesser **parallel**. Falsch angeschlossen: klare Meldung, keine Phantasiewerte.
- Netzgerät: Einstellung **im Leerlauf** mit Anzeige. Hinweis in der Oberfläche: „Erst einstellen, dann ausschalten, dann verdrahten.“
- Diagramme mit **demselben Raster wie im Arbeitsblatt** (siehe Abschnitt 5), Punkte einzeichenbar (Messpunkte) und Kurve „Soll“ ein- und ausblendbar (für den Lehrer-Modus).
- **Lehrer-Modus** (Schalter): Referenzkurven und Referenztabellen sichtbar. Im Schüler-Modus nicht.

## 5. Die Aufgaben als Vorlagen („Aufgabe laden“)

Für jede Aufgabe gibt es eine Vorlage mit **Abbildungsnummer und Bezeichnungen wie im Arbeitsblatt**. Die Schüler können die Schaltung selbst aufbauen (Bauteile aus dem Koffer ziehen) oder die Vorlage laden. Ein Schalter „Hilfe: Schaltung vorgebaut“ steuert das.

### Stufe 1 – Laden (Abb. 1)

- Aufbau: Netzgerät **2,5 V** → **R<sub>V</sub> = 22 Ω** → Amperemeter **I** → Supercap C = 100 F (Voltmeter **U<sub>C</sub>** parallel zum Kondensator).
- Start: Supercap **entladen** (U<sub>C</sub> ≤ 0,05 V).
- Messung: alle **2 min**, 10 min lang, U<sub>C</sub> und I.
- Diagramme: U<sub>C</sub>(t) mit x-Achse 0 … 10 min (Teilung 1 min), y-Achse 0 … 0,8 V (Teilung 0,1 V). I(t) mit y-Achse 0 … 120 mA (Teilung 20 mA).
- Kontrollwerte: τ = 2200 s = 36,7 min, I<sub>0</sub> = 113,6 mA, 5τ = 3,1 h.

### Stufe 2A – LED-Langzeitversuch (Abb. 3)

- Aufbau: vorgeladener Supercap (2,5 V) → Kippschalter S → **R<sub>V</sub> = 33 Ω** → blaue LED (Anode am Pluspol).
- Start-I<sub>0</sub> ≈ 7,6 mA (U<sub>F</sub> = 2,3 V, R<sub>V</sub> = 33 Ω; Gleichung für I aus Kondensator-, Widerstands- und LED-Spannung iterativ lösen). Gut sichtbar (I > 3 mA) bis ca. 68 min (U<sub>C</sub> ≈ 2,30 V), schwach (I > 1 mA) bis ca. 186 min (U<sub>C</sub> ≈ 2,18 V). Anzeige „LED leuchtet“ stufenlos nach Strom (Helligkeit), „aus“ bei I < 0,5 mA. Zeitraffer ×60 anbieten.
- Zur Sicherheit nur Koffer-Widerstände verwenden. Mit U<sub>F</sub> = 2,1 V: I<sub>0</sub> = 12,8 mA; mit 2,5 V: 3,0 mA (kaum sichtbar). Mit 10 Ω wären es bis 36,8 mA, deshalb nicht verwenden.
- Es gibt eine Tabelle zum Eintragen: Startzeit, U<sub>C</sub> am Start, Ende (LED aus), Dauer in min, U<sub>C</sub> am Ende.

### Stufe 2B – Entladen (Abb. 2)

- Aufbau: vorgeladener Supercap (2,5 V) → Schalter S → **R<sub>E</sub> = 22 Ω** → Amperemeter (Voltmeter parallel zum Kondensator).
- Messung: alle 2 min, 10 min, U<sub>C</sub> und |I|.
- Diagramm U<sub>C</sub>(t): x 0 … 10 min, y 0 … 2,5 V (Teilung 0,5 V).
- Zusatz: Spalte „U<sub>C</sub> Laden (Stufe 1)“ und „Summe Laden + Entladen“ (immer 2,5 V). Dafür werden die Messwerte aus Stufe 1 gespeichert.

### Stufe 3a – Koffer-Kondensatoren, Reihe (Abb. 4) und parallel (Abb. 5)

- Quelle: Sinus **1 kHz, 3 V<sub>eff</sub>**. Im Realmodus regelt der Schüler am Generator nach, bis die Klemmenspannung stimmt. Im Idealmodus hält die Quelle 3 V.
- **Reihe (Abb. 4):** Generator → Messwiderstand **R<sub>M</sub> = 1 kΩ** → C<sub>1</sub> 0,22 µF → C<sub>2</sub> 0,47 µF → C<sub>3</sub> 1,0 µF → zurück. Messpunkte **A, B, C, D, E** wie im Arbeitsblatt: A–B = U<sub>R</sub>, B–C = U<sub>C1</sub>, C–D = U<sub>C2</sub>, D–E = U<sub>C3</sub>, B–E = U<sub>C ges</sub>.
- **Parallel (Abb. 5):** C<sub>1</sub>, C<sub>2</sub>, C<sub>3</sub> parallel am Generator, je ein Amperemeter I<sub>1</sub>, I<sub>2</sub>, I<sub>3</sub>, Gesamtstrom I<sub>ges</sub>, Voltmeter U<sub>C</sub> = 3 V.
- Tabellen zum Eintragen wie im Arbeitsblatt (Spannung, Strom, X<sub>C</sub> = U/I, C = 1/(2π·f·X<sub>C</sub>)).

### Stufe 3b – Zwei Supercaps, Reihe und parallel (Abb. 6 und 7, optional)

- Aufbau: Netzgerät **2,5 V** → **R<sub>V</sub> = 22 Ω** → Schaltung nach Abb. 1, Abb. 6 (parallel) oder Abb. 7 (Reihe, Messpunkte 1, 2, 3).
- Start: beide Supercaps entladen. Messung der Spannung **nach 5 min**. In Reihe liegen insgesamt nur 2,5 V an, jeder Supercap bekommt etwa die Hälfte. **Wichtig:** Spannung über 2,5 V an einem einzelnen Supercap löst die Überspannungs-Warnung aus (Abschnitt 7).

### Bonus

- Energie E = ½·C·U², Ladung Q = C·U, Überbrückungszeit t = C·ΔU/I, Kurzschlussstrom I = U/ESR.
- Oszilloskop-Aufgabe (Abb. 8): Funktionsgenerator **Rechteck 6 V, 100 Hz** → **4,7 kΩ** → **0,22 µF**, Kanal 1 an Quelle, Kanal 2 am Kondensator. τ = 1,034 ms, u<sub>C</sub> nach 2 ms = 5,13 V.

## 6. Referenzwerte (Idealmodus) – daraus Tests schreiben

Alle Werte sind aus den Formeln des Arbeitsblatts berechnet: u<sub>C</sub> = U·(1 − e<sup>−t/τ</sup>) beim Laden, u<sub>C</sub> = U<sub>0</sub>·e<sup>−t/τ</sup> beim Entladen, i = (U − u<sub>C</sub>)/R.

**Stufe 1 – Laden (R = 22 Ω, U = 2,5 V, C = 100 F)**

| t in min | U<sub>C</sub> in V | I in mA | U<sub>R</sub> in V |
| -------- | ------------------ | ------- | ------------------ |
| 0        | 0,000              | 113,6   | 2,500              |
| 2        | 0,133              | 107,6   | 2,367              |
| 4        | 0,258              | 101,9   | 2,242              |
| 6        | 0,377              | 96,5    | 2,123              |
| 8        | 0,490              | 91,4    | 2,010              |
| 10       | 0,597              | 86,5    | 1,903              |

**Stufe 2B – Entladen (R = 22 Ω, U<sub>0</sub> = 2,5 V)**

| t in min | U<sub>C</sub> in V | I in mA | Summe mit Laden in V |
| -------- | ------------------ | ------- | -------------------- |
| 0        | 2,500              | 113,6   | 2,50                 |
| 2        | 2,367              | 107,6   | 2,50                 |
| 4        | 2,242              | 101,9   | 2,50                 |
| 6        | 2,123              | 96,5    | 2,50                 |
| 8        | 2,010              | 91,4    | 2,50                 |
| 10       | 1,903              | 86,5    | 2,50                 |

Zeitkonstante aus der Messung bei 10 min: τ = −600 s / ln(1,903 / 2,5) ≈ 2200 s.

**Stufe 2A – LED (blau):** I<sub>0</sub> ≈ 7,6 mA bei R<sub>V</sub> = 33 Ω und U<sub>F</sub> = 2,3 V. LED gut sichtbar ca. 60 bis 70 min, Ende (LED aus) bei U<sub>C</sub> ≈ 2,2 V nach ca. 3 h (Toleranz ± 30 %, hängt von U<sub>F</sub> ab).

**Stufe 3a – Reihe (1 kHz, 3 V<sub>eff</sub>, R<sub>M</sub> = 1 kΩ)**

| Größe              | R<sub>M</sub> (A–B) | C<sub>1</sub> (B–C) | C<sub>2</sub> (C–D) | C<sub>3</sub> (D–E) | gesamt (B–E) |
| ------------------ | ------------------- | ------------------- | ------------------- | ------------------- | ------------ |
| Spannung U in V    | 1,90                | 1,37                | 0,64                | 0,30                | 2,32         |
| Strom I in mA      | –                   | 1,90                | 1,90                | 1,90                | 1,90         |
| X<sub>C</sub> in Ω | –                   | 723                 | 339                 | 159                 | 1221         |
| C in µF            | –                   | 0,22                | 0,47                | 1,00                | 0,130        |

C<sub>ges</sub> = 1 / (1/0,22 + 1/0,47 + 1/1,0) = 0,130 µF. Es gilt U = √(U<sub>R</sub>² + U<sub>C ges</sub>²) ≈ 3,0 V, denn U<sub>R</sub> und U<sub>C</sub> sind um 90° verschoben.

**Stufe 3a – Parallel (U<sub>C</sub> = 3,00 V, 1 kHz)**

| Größe              | C<sub>1</sub> | C<sub>2</sub> | C<sub>3</sub> | gesamt |
| ------------------ | ------------- | ------------- | ------------- | ------ |
| Strom I in mA      | 4,15          | 8,86          | 18,85         | 31,86  |
| X<sub>C</sub> in Ω | 723           | 339           | 159           | 94     |
| C in µF            | 0,22          | 0,47          | 1,00          | 1,69   |

**Stufe 3b – U<sub>C</sub> nach 5 min (R<sub>V</sub> = 22 Ω, U = 2,5 V, Start 0 V)**

| Schaltung                         | C<sub>ges</sub> in F | τ in s | U<sub>C</sub> nach 5 min in V |
| --------------------------------- | -------------------- | ------ | ----------------------------- |
| Einzel (Abb. 1)                   | 100                  | 2200   | 0,319                         |
| Parallel (Abb. 6)                 | 200                  | 4400   | 0,165                         |
| Reihe (Abb. 7), gesamt (1–3)      | 50                   | 1100   | 0,597                         |
| Reihe, je Supercap (1–2 bzw. 2–3) | –                    | –      | ≈ 0,298                       |

**Bonus:** E = 312,5 J · Q = 250 As (≈ 69 mAh) · t = 5000 s (≈ 83 min) bei 10 mA und ΔU = 0,5 V · I<sub>k</sub> = 2,5 V / 0,035 Ω ≈ 71 A · Oszilloskop: τ = 1,034 ms, u<sub>C</sub>(2 ms) = 5,13 V.

**Testregeln:** Idealmodus: absolute Abweichung ≤ 0,002 V, ≤ 0,1 mA bzw. ≤ 0,5 % (gilt bei den Wechselstromwerten). Realmodus: nur Plausibilität (Richtung der Abweichung stimmt).

## 7. Fehlverhalten und Sicherheit (das gehört zum Lernziel)

Die Schüler sollen sehen, **warum** die Sicherheitsregeln im Arbeitsblatt gelten. Deshalb simuliert ElektroLab Fehler sichtbar, aber ohne Beschädigung der Schülerarbeit (Zurücksetzen-Knopf).

- **Über 2,5 V am Supercap:** gelbe Warnung „Nennspannung überschritten“. **Über 2,7 V:** rote Meldung „Supercap beschädigt“, Bauteil wird ausgegraut, Simulation stoppt.
- **Falsche Polung:** Meldung „Supercap falsch herum angeschlossen“ und Stopp.
- **Kurzschluss eines geladenen Supercaps** (Widerstand im Strompfad < 1 Ω): Strom nach I = U / (ESR + R) anzeigen, bei > 5,2 A Dauerstrom Warnung „über der Dauerstrom-Grenze (Datenblatt)“, bei Kurzschluss bis **71 A**. Dazu der Satz: „Darum immer einen Vorwiderstand ≥ 22 Ω verwenden.“
- **LED ohne Vorwiderstand oder > 30 mA:** LED „durchgebrannt“, Stopp.
- **Netzgerät > 0,3 A:** Konstantstrom-Betrieb, Spannung bricht zusammen, Anzeige „Strombegrenzung aktiv“.
- **Voltmeter in Reihe** oder **Amperemeter parallel:** verständliche Fehlermeldung.
- Hinweis bei Aufgabenstart: „Supercap entladen? (Anzeige ≤ 0,05 V)“, mit Button **„Entladestation“**, der den Supercap über einen internen 10 Ω-Widerstand entlädt (Zeitraffer erlaubt).

## 8. Abnahme (Checkliste)

- [ ] Alle sechs Aufgaben-Vorlagen laden und liefern im Idealmodus die Werte aus Abschnitt 6.
- [ ] Zeitraffer ×1, ×10, ×60, ×600 und „10 min überspringen“ funktionieren, Stoppuhr zeigt Simulationszeit.
- [ ] Diagramme haben dieselben Achsen und Raster wie im Arbeitsblatt.
- [ ] Messwerte als Tabelle kopierbar, Diagramm als PNG exportierbar.
- [ ] Alle Fehlerfälle aus Abschnitt 7 lösen die beschriebene Meldung aus.
- [ ] Schüler-/Lehrer-Modus: Referenzwerte nur im Lehrer-Modus sichtbar.
- [ ] Automatische Tests für Abschnitt 6 sind grün.
- [ ] Beschriftungen entsprechen dem Arbeitsblatt (Abb. 1 bis 8, Messpunkte A–E und 1–3, R<sub>V</sub>, R<sub>E</sub>, R<sub>M</sub>, C<sub>1</sub> … C<sub>3</sub>).
