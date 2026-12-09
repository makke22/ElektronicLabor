# Physik-Review Phase 5 – Modul „Superkondensator“ (Wechselstrom-Teil)

- **Branch:** `feat/superkondensator-ac` · **Diff:** `git diff main` (35 Dateien, +2664/−36)
- **Vorgabe:** `docs/aufgaben/superkondensator-anweisung.md`, Abschnitte 2 (Funktionsgenerator, Multimeter AC, Oszilloskop, Koffer-Kondensatoren), 3 (Wechselstrom, Oszilloskop, Ideal/Realistisch), 5 (Stufe 3a, Bonus Abb. 8), 6 (Referenzwerte) und 8 (Abnahme). Der Gleichstrom-Teil ist in `docs/reviews/phase5-superkondensator-physik.md` geprüft; hier nur die Stellen, die der Diff berührt (`SupercapDiscover.tsx`-Props, `figures.ts`).
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 8. Dezember 2026
- **Ergebnis:** **Freigegeben mit Auflagen – 0 Muss, 6 Sollte, 11 Hinweise.** Alle Referenzwerte aus Abschnitt 6 (Reihe, parallel, Oszilloskop) treffen meine unabhängige Rechnung auf ≤ 0,2 % – die Reihe und die Parallelschaltung sogar auf Rundungsgenauigkeit. Vorzeichen und Richtungen in `solveAC` stimmen mit `solveDC` überein (ideale Quelle und Quelle mit R_i). Der Realmodus verhält sich plausibel (Abweichung in der richtigen Richtung, Nachregeln auf 3,00 V Klemmenspannung führt exakt auf die Idealwerte zurück). Die Auflagen betreffen die Anzeige 5,140 V statt 5,13 V am Oszilloskop (eingeschwungener Zustand, fachlich richtig, aber nicht erklärt), Messtabellen, die Werte von verschiedenen Generatorspannungen mischen, neu gewürfelte Toleranzen beim Wechsel der Ansicht und drei Textstellen.
- **Tests:** `npx vitest run src/engine src/content src/modules/supercap` → 31 Dateien, 894 Tests grün. Eigene Rechnungen: Python-Skript (Zeiger, eingeschwungenes Rechteck) und Wegwerftests mit eigener Vitest-Konfiguration im Scratchpad (`ref.py`, `ac.test.ts`), nicht Teil des Branches. `git diff main -- src e2e docs/engine-api.md | grep -niE "\bDIN\b|\bVDE\b"`: kein Treffer.

## 1 Referenzwerte (nachgerechnet)

Sollwerte selbst hergeleitet: X_C = 1/(2π·f·C), I = U / √(R² + X_ges²), U_k = I·X_k; parallel I_k = U/X_k; Rechteck 0 … U_ss im eingeschwungenen Zustand mit x = e^(−h/τ): u_C,min = U_ss·x/(1+x), u_C,max = U_ss/(1+x). Istwerte aus `acRead` (`src/modules/supercap/acExperiment.ts`), `solveAC` und `rcWave`. Toleranz laut Vorgabe 0,5 %.

### 1.1 Stufe 3a – Reihe (Abb. 4), 1 kHz, 3 V, R_M = 1 kΩ

| Größe          | Soll (Tabelle) | eigene Rechnung     | Ist (`acRead`)    | Abw.   |     |
| -------------- | -------------- | ------------------- | ----------------- | ------ | --- |
| U A–B (R_M)    | 1,90 V         | 1,9007 V            | 1,9007 V          | < 10⁻⁸ | ✔   |
| U B–C (C₁)     | 1,37 V         | 1,3750 V            | 1,3750 V          | < 10⁻⁸ | ✔   |
| U C–D (C₂)     | 0,64 V         | 0,6436 V            | 0,6436 V          | < 10⁻⁸ | ✔   |
| U D–E (C₃)     | 0,30 V         | 0,3025 V            | 0,3025 V          | < 10⁻⁸ | ✔   |
| U B–E (gesamt) | 2,32 V         | 2,3211 V            | 2,3211 V          | < 10⁻⁸ | ✔   |
| I              | 1,90 mA        | 1,9007 mA           | 1,9007 mA         | < 10⁻⁸ | ✔   |
| X_C1/X_C2/X_C3 | 723/339/159 Ω  | 723,4/338,6/159,2 Ω | aus U/I identisch | –      | ✔   |
| X_ges          | 1221 Ω         | 1221,2 Ω            | 1221,2 Ω          | –      | ✔   |
| C_ges          | 0,130 µF       | 0,1303 µF           | 0,1303 µF         | –      | ✔   |
| √(U_R² + U_C²) | ≈ 3,0 V        | 3,000 V             | 3,000 V           | –      | ✔   |

Hinweis zur Vorgabe: 1,3750 V würde kaufmännisch auf 1,38 V gerundet; die Tabelle der Vorgabe nennt 1,37 V (abgeschnitten bzw. aus 1,37499… V). Der Test prüft `toFixed(2) === '1.37'` und besteht, weil der Wert 1,374992 V ist. Die Anzeige mit drei Nachkommastellen („1,375 V“) ist richtig.

### 1.2 Stufe 3a – Parallel (Abb. 5), 3 V, 1 kHz

| Größe        | Soll     | eigene Rechnung | Ist        |     |
| ------------ | -------- | --------------- | ---------- | --- |
| I₁ (0,22 µF) | 4,15 mA  | 4,1469 mA       | 4,1469 mA  | ✔   |
| I₂ (0,47 µF) | 8,86 mA  | 8,8593 mA       | 8,8593 mA  | ✔   |
| I₃ (1,0 µF)  | 18,85 mA | 18,8496 mA      | 18,8496 mA | ✔   |
| I_ges        | 31,86 mA | 31,8557 mA      | 31,8557 mA | ✔   |
| X_ges        | 94 Ω     | 94,17 Ω         | 94,17 Ω    | ✔   |
| C_ges        | 1,69 µF  | 1,69 µF         | 1,69 µF    | ✔   |
| U_C          | 3,00 V   | 3,000 V         | 3,000 V    | ✔   |

### 1.3 Bonus – Oszilloskop (Abb. 8), Rechteck 0 … 6 V, 100 Hz, 4,7 kΩ, 0,22 µF

| Größe                               | Soll (Vorgabe) | eigene Rechnung              | Ist (`rcWave`) | Abw.    |      |
| ----------------------------------- | -------------- | ---------------------------- | -------------- | ------- | ---- |
| τ = R·C                             | 1,034 ms       | 1,0340 ms                    | 1,0340 ms      | 0       | ✔    |
| u_C(2 ms) ab leerem Kondensator     | 5,13 V         | 5,1328 V                     | –              | –       |      |
| u_C,min im eingeschwungenen Zustand | –              | 0,0473 V                     | 0,0473 V       | < 10⁻¹⁰ | ✔    |
| u_C(2 ms) eingeschwungen            | –              | 5,1396 V                     | 5,1396 V       | < 10⁻¹⁰ | ✔    |
| Anzeige Cursor 2 ms (Ideal)         | „5,13 V“       | –                            | „5,140 V“      | +0,19 % | ✔/S1 |
| u_C(τ) eingeschwungen               | 63 % ≈ 3,79 V  | 3,810 V                      | 3,810 V        | –       | ✔    |
| Realistisch (R_i = 50 Ω), u_C(2 ms) | –              | 5,122 V (τ = 1,045 ms)       | 5,122 V        | –       | ✔    |
| Klemmenspannung direkt nach Flanke  | –              | 6 − 50 Ω · 1,25 mA = 5,937 V | 5,937 V        | –       | ✔    |

Zur Frage im Auftrag: Für u_C(2 ms) im eingeschwungenen Zustand erhalte ich **5,140 V** (nicht 5,137 V). Der Unterschied zur Vorgabe (+7 mV, +0,13 % gegenüber 5,1328 V) kommt daher, dass der Kondensator bei 100 Hz am Ende der Entladehalbperiode (h = 5 ms ≈ 4,84 τ) noch 47 mV hat. Die Darstellung des eingeschwungenen Zustands ist **physikalisch richtig und akzeptabel** – ein echtes Oszilloskop zeigt genau dieses stehende Bild, und die Abweichung liegt innerhalb der 0,5 %. Gerundet auf zwei Stellen liest der Schüler aber 5,14 V und vergleicht mit „etwa 5,13 V“ in zwei Texten. Das sollte erklärt werden (S1).

Sinus-Fall (`rcWave`, Sinus um U_ss/2): Gleichanteil geht unverändert durch, Wechselanteil mit 1/√(1 + (ωτ)²) und −arctan(ωτ) – stimmt mit meiner Herleitung und mit der RK4-Integration im Test überein ✔. Rechteck-Formeln (`lo`, `hi`) identisch mit meiner Herleitung ✔. Klemmenspannung = Leerlauf − R_i · i ✔.

### 1.4 Realmodus (R_i = 50 Ω, Amperemeter 0,83 Ω, C ± 10 %)

| Fall (nominale C)                     | Ergebnis                                                            | Bewertung                                         |
| ------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------- |
| Reihe, Leerlauf 3,00 V                | Klemme A–E 2,940 V, I = 1,863 mA (−2,0 %)                           | ✔ Richtung stimmt                                 |
| Reihe, nachgeregelt auf Klemme 3,00 V | Leerlauf 3,061 V, alle Werte = Idealwerte                           | ✔                                                 |
| Parallel, Leerlauf 3,00 V             | Klemme 2,636 V, U_C 2,636 V, I_ges 27,99 mA (−12 %)                 | ✔ Richtung stimmt, Callout „nachregeln“ erscheint |
| Parallel, nachgeregelt auf 3,00 V     | Leerlauf 3,414 V (< 7 V), U_C = 2,9998 V, I_ges 31,853 mA (−0,01 %) | ✔                                                 |

Der Spannungsfall an 0,83 Ω (26 mV bei 31,9 mA) steht senkrecht auf der Kondensatorspannung und ändert deren Betrag kaum (0,2 mV) – richtig modelliert. Generator-Leerlauf bis 7 V (Regler `max={7}`) deckt die nötigen 3,41 V ✔. Zur Toleranz siehe H9.

### 1.5 `solveAC` – Vorzeichen und Richtungen

- **Quelle mit R_i (Norton):** Ersatzstrom U/R_i von `neg` nach `pos` (`solve.ts:142`, Einspeisung `rhs[b] += I` in den Pluspol), Leitwert 1/R_i parallel. Abgabestrom `I_src − (φ_pos − φ_neg)/R_i` (`solve.ts:195`) = (U − U_Klemme)/R_i ✔.
- **Ideale Quelle:** Stromunbekannte von `pos` durch die Quelle nach `neg`, Abgabe = −x (`solve.ts:200`) ✔.
- Nachgeprüft mit U = 3 V an 100 Ω: ideal +30,000 mA, mit R_i = 50 Ω +20,000 mA und U₁ = 2,000 V, jeweils reell positiv und identisch mit `solveDC` ✔. Kondensatorstrom eilt der Spannung um +90° voraus (Test `solve.test.ts:42`) ✔. Admittanzen jωC und 1/(jωL) ✔.

### 1.6 Übungsvorlagen

Schülerweg wie Hinweis und Musterlösung, Zwischenwerte (X_C, C_ges, τ, t/τ) auf 3 Stellen gerundet, alle Kombinationen der Zufallswerte durchgerechnet:

| Vorlage             | größte Abweichung | Toleranz ±2 % |     |
| ------------------- | ----------------- | ------------- | --- |
| `supercap-xc`       | 0,22 %            | eingehalten   | ✔   |
| `supercap-ac-reihe` | 0,10 %            | eingehalten   | ✔   |
| `supercap-oszi`     | 0,34 %            | eingehalten   | ✔   |

Alle `expected`-Werte stimmen mit meiner Rechnung. Der typische Fehler „I = U/(R + X_C)“ liegt bei allen Kombinationen 20 … 30 % daneben und wird sicher als falsch erkannt ✔. Darstellung der Kapazitäten: S6.

## 2 Muss

Keine.

## 3 Sollte

**S1 – Oszilloskop: Anzeige 5,140 V, Texte sagen „etwa 5,13 V“.**
`src/content/modules/supercap.ts:202` (Erklären, Beispiel „Ablesen“) und `:284` (Forscherauftrag „oszi“); Anzeige `SupercapAcDiscover.tsx:513` mit Cursor-Startwert 2 Teile · 1 ms (`:174`). `rcWave` rechnet – richtig – den eingeschwungenen Zustand: Bei 100 Hz beginnt die Ladekurve bei u_C,min = 0,047 V, deshalb u_C(2 ms) = 5,1396 V → Anzeige „5,140 V“. Die Vorgabe rechnet ab leerem Kondensator (5,1328 V). Die Abweichung (0,13 %) liegt in der Toleranz, der Schüler liest aber auf zwei Stellen 5,14 V statt 5,13 V und sucht den Fehler bei sich. Eine Anzeige „ab leerem Kondensator“ wäre physikalisch falsch für ein stehendes Oszilloskopbild; die Anzeige sollte bleiben, der Text muss sie erklären.
_Vorschlag:_ Text `:202`: „Stell den Cursor auf 2 ms nach der steigenden Flanke. Du liest etwa 5,14 V ab. Die Rechnung $u_\text{C} = 6\,\mathrm{V} \cdot (1 - e^{-2/1{,}034}) = 5{,}13\,\mathrm{V}$ gilt für einen ganz leeren Kondensator. Am Oszilloskop ist er vor der Flanke nicht ganz leer (etwa 0,05 V), weil 5 ms Entladezeit nur knapp 5 τ sind.“ Beobachtung `:284`: „Etwa 5,14 V nach 2 ms (gerechnet ab 0 V: 5,13 V – der Kondensator ist vor der Flanke noch nicht ganz leer). …“. In `superkondensator-ac.test.ts:125` zusätzlich den eingeschwungenen Wert prüfen: `near(wave(0.002).uC, 5.1396)` und `near(wave(0).uC, 0.0473)`; `SUPERCAP_REFERENCE.oszi` (`supercap.ts:38`) um `uc2msStehend: 5.14` ergänzen. Optional (Lehrer-Wunsch): Knopf „Einzelschuss ab 0 V“, der die erste Periode ab leerem Kondensator zeigt (dann 5,133 V).

**S2 – Messtabelle mischt Werte verschiedener Generatorspannungen.**
`SupercapAcDiscover.tsx:224–233` leert die Tabelle nur beim Frequenzwechsel, nicht beim Ändern von U (`:792–807`, `setU`) oder des Rechenmodells (`:677`) bzw. der zufälligen Kapazitäten. Der Strom der Reihe wird aus dem gespeicherten A–B-Wert gebildet (`:236`) und mit den B–C/C–D/D–E-Werten verrechnet (`:249–250`). Beispiel: B–C bei 3 V übernehmen (1,375 V), dann U auf 2 V und A–B übernehmen (1,267 V) → I = 1,267 mA, „X_C1“ = 1085 Ω statt 723 Ω, „C₁“ = 0,147 µF. Gerade im Realmodus ist das der natürliche Ablauf (erst messen, dann nachregeln). Auch Abb. 5 speichert U_C nur gemeinsam mit den Strömen – dort kein Problem.
_Vorschlag:_ Wie bei der Frequenz: Bei Änderung von U, Rechenmodell oder Kapazitäten die Reihentabelle leeren und ansagen: „Spannung geändert. Die Tabelle wurde geleert: Miss alle Werte bei derselben Generatorspannung.“ Alternativ je Messwert U und f mitspeichern und Zeilen mit abweichender Einstellung markieren. Test: B–C bei 3 V, U → 2 V, Tabelle leer.

**S3 – Toleranzen werden bei jedem Wechsel zwischen Gleich- und Wechselstrom neu gewürfelt.**
`SupercapExperiments.tsx:22–45` baut die Ansichten mit `key="ac"`/`key="dc"` neu auf. `SupercapAcDiscover.tsx:90, 150` würfelt die Koffer-Kondensatoren in `useState(randomCaps)` neu, `SupercapDiscover.tsx:276–277` ebenso die Supercap-Kapazitäten – auch die, die der Schüler mit dem Regler eingestellt hat, und der Ladezustand der Supercaps geht verloren. Vorgabe Abschnitt 2/3: „zufälliger fester Wert pro Bauteil“. Wer im Realmodus Abb. 4 misst, kurz Abb. 1 ansieht und zurückkommt, misst andere Kondensatoren und bekommt andere Werte – „Warum weicht dein Wert ab?“ lässt sich so nicht mehr beantworten.
_Vorschlag:_ Die zufälligen Kapazitäten (Koffer C₁…C₃ und Supercaps) einmal in `SupercapExperiments` erzeugen (oder seeded aus einer Sitzungs-ID) und als Props hineingeben, wie schon `realistic` und `stage1`. Test: Wechsel Abb. 4 → Abb. 1 → Abb. 4 im Realmodus liefert dieselben Spannungen.

**S4 – Beispieltitel mit rohem Unterstrich: „Warum U_R + U_C nicht 3 V ergibt“.**
`src/content/modules/supercap.ts:173`. Der Titel wird als reiner Text gerendert (`ExplainView.tsx:20`, `Card title=…`), der Schüler sieht „U_R + U_C“. CLAUDE.md: Indizes als echte tiefgestellte Zeichen bzw. in KaTeX; CEI EN 60027-1: Index als tiefgestelltes Zeichen.
_Vorschlag:_ Titel ohne Formelzeichen: „Warum die Teilspannungen zusammen mehr als 3 V ergeben“. Unicode-Indizes sind keine Lösung, weil es kein tiefgestelltes „C“ gibt.

**S5 – Glossar: Funktionsgenerator als „Messgerät“.**
`src/content/glossary.ts:339`: „Messgerät, das Wechselspannungen … liefert.“ Ein Funktionsgenerator misst nichts, er ist eine Signalquelle (Laborgerät). Für Lehrlinge, die gerade Messgeräte (Multimeter, Oszilloskop) und Quellen unterscheiden lernen, ist das irreführend.
_Vorschlag:_ „Laborgerät (Signalquelle), das Wechselspannungen mit einstellbarer Kurvenform (Sinus, Rechteck), Frequenz und Spannung liefert. Sein Innenwiderstand beträgt meist 50 Ω.“

**S6 – Übungen zeigen „220 nF/470 nF“, Hinweise und Arbeitsblatt sprechen von µF.**
`supercap.ts:475, 514, 553` (Aufgabentext über `fmt`, ebenso „Gegeben“ und Musterlösung) erzeugen „220 nF“, „470 nF“, „500 nF“. Der Hinweis `:479` sagt „Rechne µF in F um: 1 µF = 10⁻⁶ F“, `:557` „Kilo-Ohm mal Mikrofarad ergibt Millisekunden“; Aufdruck im Koffer, Arbeitsblatt und Schaltplan (`acScene.ts:42–43`, „0,22 µF wie im Arbeitsblatt“) zeigen 0,22 µF / 0,47 µF. Der Schüler findet in der Aufgabe kein µF und muss zusätzlich nF umrechnen; bei 1 kΩ · 220 nF hilft die Merkregel „kΩ · µF = ms“ nicht direkt.
_Vorschlag:_ Kapazitäten in diesen drei Vorlagen wie im Arbeitsblatt in µF ausgeben (`microFarad` bzw. eine `fmt`-Option „Präfix µ fest“), in Gegeben, Text und Lösung einheitlich. `displayUnit` der Lücke `C_ges` von nF auf µF. Wenn nF bleiben soll: Hinweise ergänzen („220 nF = 0,22 µF = 0,22 · 10⁻⁶ F“).

## 4 Hinweise

**H1 – Abb. 4 ohne Masseknoten.** `src/circuit-view/acScene.ts:79–84`: Generator zwischen `A` und `E`, kein Knoten `0`. Die Netzliste ist nur über die 10⁻¹² S je Knoten (`solve.ts:54, 159`) verankert; die Potentiale gegen Masse sind willkürlich (A 1,90 V, E 1,24 V). Die Differenzen stimmen auf < 10⁻⁸, die Matrix ist aber schlecht konditioniert, und jede spätere Anzeige von Knotenpotentialen (Farbe, Tooltip) wäre sinnlos. Der Review-Test legt deshalb einen Draht `E–0` ein. _Vorschlag:_ E als Masse führen (`gen('A', '0')`, C₃ nach `0`, Messpunkt „E“ an Knoten `0`) oder Draht `E–0` ergänzen.

**H2 – Begründung der 90°-Verschiebung unvollständig.** `supercap.ts:174`: „Der Strom im Kondensator eilt seiner Spannung um 90° voraus. Die Spannungen addieren sich deshalb …“ – es fehlt der Schritt, dass U_R mit dem Strom in Phase ist. _Vorschlag:_ „Am Widerstand sind Strom und Spannung im Gleichtakt. Am Kondensator eilt der Strom der Spannung um 90° voraus. Deshalb sind U_R und U_C um 90° gegeneinander verschoben und addieren sich wie die Seiten eines rechtwinkligen Dreiecks: …“

**H3 – Glossar Effektivwert.** `glossary.ts:333`: „Multimeter auf V~ und mA~ zeigen ihn an“ gilt für Sinus; bei Rechteck nur Geräte mit Echteffektivwert (True RMS). „wie eine gleich große Gleichspannung“ ist zirkulär formuliert. _Vorschlag:_ „Der Effektivwert einer Wechselspannung ist die Gleichspannung, die in einem Widerstand dieselbe Wärme erzeugt. Bei Sinus gilt U = Û / √2. Multimeter auf V~ und mA~ zeigen ihn an (bei anderen Kurvenformen nur Geräte mit „True RMS“).“

**H4 – Messart DC in Wechselstrom-Netzlisten.** `acScene.ts:165` (`mode: 'A_DC_mA'`), `:216` (`mode: 'V_DC'`), `solve.ts:126`; die Vorgabe nennt V AC und A AC. Rechnerisch gleichwertig (gleicher Innenwiderstand), aber jede künftige Multimeter-Anzeige aus dieser Netzliste würde „DC“ zeigen. _Vorschlag:_ Messarten `V_AC`/`A_AC_mA` ergänzen oder in `engine-api.md` festhalten, dass `solveAC` die DC-Messarten als AC-Messgerät gleicher Bürde behandelt.

**H5 – Generatorspannung im Oszilloskop-Versuch bis 20 V_ss.** `SupercapAcDiscover.tsx:705–715`. Vorgabe: Leerlauf bis 7 V_eff. Beim Sinus entspricht das 19,8 V_ss (passt), beim Rechteck 0 … U_ss ist der Wechselanteil U_ss/2 effektiv, 20 V_ss also 10 V_eff. _Vorschlag:_ Rechteck auf 14 V_ss begrenzen oder Hinweistext „bis 7 V Effektivwert (Sinus 19,8 V_ss, Rechteck 14 V_ss)“.

**H6 – Aliasing bei hoher Frequenz.** `Oscilloscope.tsx:38, 114–119`: 600 Stützstellen je Bild. Bei 5 MHz und 50 ms/Teil liegen 2,5 Mio. Perioden auf dem Schirm; Kanal 1 zeigt dann ein zufälliges Muster statt eines gefüllten Bandes. _Vorschlag:_ Wenn die Periode kleiner als etwa 4 Stützstellen ist, die Hüllkurve (Min/Max je Pixelspalte) zeichnen oder einen Hinweis „Zeitbasis zu langsam für diese Frequenz“ zeigen.

**H7 – Vorzeichen der Quelle mit R_i nicht getestet.** `solve.test.ts:46–63` prüft nur Beträge. Ich habe nachgerechnet: reell positiv, gleich `solveDC` (Abschnitt 1.5). _Vorschlag:_ Test „U = 3 V, R_i = 50 Ω, R = 100 Ω: `branchCurrents.get('U1')` = (0,02 + 0 j) A, Knoten 1 = 2 V“, damit ein Vorzeichenfehler bei späteren Umbauten auffällt.

**H8 – Übung `supercap-ac-reihe` mit zwei gleichen Kondensatoren.** `supercap.ts:501–502` (1 µF + 1 µF, 0,47 µF + 0,47 µF). Physikalisch richtig, im Koffer gibt es aber je Wert nur einen Kondensator (Vorgabe Abschnitt 2). _Vorschlag:_ Nur Paare aus verschiedenen Koffer-Kondensatoren oder Text „aus zwei Koffern“.

**H9 – Toleranz ±10 % im Realmodus.** `acExperiment.ts:15`. Die Vorgabe nennt für den Realmodus „Abweichungen bis etwa 5 %“, für die Koffer-Kondensatoren keine Toleranz. Mit ±10 % weichen die Parallelströme bis 10 % ab. ±10 % (Kennbuchstabe K nach CEI EN 60062) ist für Folienkondensatoren realistisch und vertretbar. _Vorschlag:_ Mit dem Lehrer klären; sonst ±5 % (J) oder die Toleranz im Hinweistext `SupercapAcDiscover.tsx:682` begründen („typisch ±10 %, Aufdruck K“).

**H10 – Frequenzanzeige mit normalem Leerzeichen.** `SupercapAcDiscover.tsx:81–82` (`fmtF`): „1 kHz“, „100 Hz“ mit normalem Leerzeichen, CLAUDE.md verlangt das schmale Leerzeichen vor der Einheit. _Vorschlag:_ `formatWithUnit`/`NNBSP` verwenden.

**H11 – Normbezug Schaltzeichen.** `Symbols.tsx` (`AcSourceSymbol`): Kreis mit Sinuslinie, Kommentar „nach CEI EN 60617“ – entspricht der üblichen Darstellung der Wechselspannungsquelle (Kreis mit Kennzeichen „~“ für Wechselstrom aus CEI EN 60617-2) ✔. Die Sinuslinie bleibt bei Drehung waagrecht ✔. Kein Befund, nur zur Dokumentation: Wer die Generator-Variante will, kann zusätzlich „G“ in den Kreis setzen.

## 5 Fachtexte und Normen (ohne Befund)

- Erklären „Kondensatoren am Wechselstrom“: X_C = 1/(2π·f·C) = U/I, Reihe: gleicher Strom, kleinster C bekommt größte Spannung, 1/C_ges = Σ 1/C_k; parallel: gleiche Spannung, C_ges = Σ C_k; Multimeter zeigt Effektivwerte ✔ (Ausnahmen S4, H2).
- Erklären „Laden und Entladen am Oszilloskop“: τ = R·C = 1,034 ms, 100 Hz = 100 Lade-/Entladevorgänge je Sekunde, 63 % nach 1 τ, 5 τ praktisch voll, Zeitbasis erklärt ✔ (Ausnahme S1).
- Forscheraufträge `discoverAc`: Werte 1,90/1,37/0,64/0,30 V, 1,90 mA, 4,22 V algebraisch vs. √(1,90² + 2,32²) ≈ 3,0 V, 4,15/8,86/18,85/31,86 mA, 723/339/159 Ω, 1,69 µF, Verdopplung der Ströme bei 2 kHz (Test bestätigt Faktor 2,000) ✔. 63 % (3,8 V) nach rund 1 ms ✔ (eingeschwungen 3,81 V bei τ).
- Glossar: kapazitiver Blindwiderstand – reattanza capacitiva ✔, Effektivwert – valore efficace ✔, Funktionsgenerator – generatore di funzioni ✔, Oszilloskop – oscilloscopio ✔ (Inhalt S5, H3).
- Formelzeichen nach CEI EN 60027: X_C, C_ges, R_M, U_C, I_ges, u_C (Augenblickswert klein), u₁, τ, f, Index aufrecht ✔. U_ss als „V ss“ an der Quelle ✔ (deutschsprachig üblich).
- Schaltpläne: Abb. 4 Messpunkte A–E an den richtigen Knoten (A Generator/R_M, B R_M/C₁, C C₁/C₂, D C₂/C₃, E C₃/Generator) ✔; Abb. 5 Amperemeter I_ges in der Zuleitung, I₁…I₃ je Zweig in Reihe, Voltmeter U_C parallel zu den Kondensatoren ✔; Abb. 8 K1 an der Quelle (Klemme), K2 am Kondensator, gemeinsame Masse ✔. Beschriftung „0,22 µF“ wie im Arbeitsblatt ✔.
- Oszilloskop: Kanal 1 zeigt die Klemmenspannung (im Realmodus mit dem Einbruch R_i · i an der Flanke) ✔, Trigger steigende Flanke K1, Nulllinie 1 Teil über dem Rand, 6 V bei 1 V/Teil passen ✔, Tabelle alle halben Teile ✔, PNG-Export ✔.
- Funktionsgenerator: Sinus/Rechteck, 10 Hz … 5 MHz (1-2-5), Leerlauf bis 7 V_eff (Abb. 4/5), R_i 50 Ω im Realmodus ✔. Amperemeter 0,83 Ω im Realmodus nur in Abb. 5, Abb. 4 misst den Strom über R_M wie im Arbeitsblatt ✔.
- `docs/engine-api.md`, Abschnitt „Wechselstrom (Zeigerrechnung)“: deckt sich mit dem Code (Effektivwert-Zeiger, Richtungen wie `solveDC`, LED → `ok: false`, Leckleitwert) ✔.
- Gleichstrom-Teil (nur Diff): `SupercapDiscover` übernimmt Rechenmodell und Stufe-1-Werte über Props, Startzustand aus `SETUPS[initialSetup]` (R, u₀) ✔; Reihenfolge der Abbildungen in `figures.ts` (Abb. 1, 2, 3, 4, 5, 6, 7, 8) und Stufenzuordnung ✔. Verlust der Toleranzwerte und des Ladezustands beim Ansichtswechsel: S3.
- Normen: nur CEI EN 60617, CEI EN 60027 (und CEI EN 60062 in H9); keine DIN/VDE im Diff ✔.

## Umsetzung

| Befund | Umsetzung                                                                                                                                                                                                                                                  |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1     | Anzeige bleibt im eingeschwungenen Zustand (5,14 V). Erklär-Abschnitt „oszi“ und Auftrag nennen 5,14 V und erklären die 5,13 V des Arbeitsblatts (Rechnung ab leerem Kondensator, im stehenden Bild 0,05 V vor der Flanke).                                |
| S2     | Tabelle wird geleert, wenn Frequenz, Generatorspannung oder Rechenmodell geändert werden (Statusmeldung nennt den Grund).                                                                                                                                  |
| S3     | Toleranzwerte der Koffer-Kondensatoren und der Supercaps liegen in `SupercapExperiments` und bleiben beim Wechsel der Ansicht gleich. Der Ladezustand der Supercaps beginnt beim Wechsel des Aufbaus neu – wie bisher auch zwischen Abb. 1, 2, 3, 6 und 7. |
| S4     | Titel „Warum sich die Spannungen nicht zu 3 V addieren“.                                                                                                                                                                                                   |
| S5     | Glossar: „Signalquelle im Labor“.                                                                                                                                                                                                                          |
| S6     | Übungen schreiben Koffer-Kondensatoren in µF („0,22 µF“).                                                                                                                                                                                                  |
| H1     | Abb. 4: Messpunkt E ist der Masseknoten `0`.                                                                                                                                                                                                               |
| H2     | Text ergänzt: Am Widerstand Gleichtakt, am Kondensator 90°.                                                                                                                                                                                                |
| H3     | Glossar Effektivwert nach Vorschlag (Û / √2, True RMS).                                                                                                                                                                                                    |
| H4     | `docs/engine-api.md`: `solveAC` behandelt die DC-Messarten als Messgerät gleicher Bürde, Anzeige V~/mA~ in der Oberfläche.                                                                                                                                 |
| H5     | Spitze-Spitze höchstens 14 V (Rechteck) bzw. 19,8 V (Sinus), Hinweis am Regler.                                                                                                                                                                            |
| H6     | Hinweis „Zeitbasis zu langsam“, wenn mehr als 150 Perioden auf dem Schirm lägen.                                                                                                                                                                           |
| H7     | Test: Quelle mit Ri und ideale Quelle, Abgabestrom reell positiv.                                                                                                                                                                                          |
| H8     | Übung `supercap-ac-reihe` nur mit verschiedenen Koffer-Kondensatoren.                                                                                                                                                                                      |
| H9     | ±10 % bleibt (Kennbuchstabe K, Folienkondensatoren); im Hinweis begründet. Mit der Lehrkraft klären.                                                                                                                                                       |
| H10    | Frequenzanzeige mit schmalem Leerzeichen (`formatWithUnit`).                                                                                                                                                                                               |
| H11    | Kein Befund.                                                                                                                                                                                                                                               |
