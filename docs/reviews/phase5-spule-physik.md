# Physik-Review Phase 5 – Modul „Spule“ (Issue #13)

- **Branch:** `feat/spule` · **Diff:** `6e53e46..1781499` (Commits `7f2c90d` Engine/Szene/Schaltzeichen, `43759c2` Lerninhalte/Glossar, `cdab9f0` Entdecken, `1781499` Tests; 26 Dateien, +1471/−15)
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 2026-12-04
- **Ergebnis:** **Freigabe, keine Blocker.** Die Sollte-Punkte S1–S7 bitte vor dem Merge umsetzen. Das Begleitmodell der Spule (Halten des Stroms bei t = 0, zwei Schritte Euler rückwärts, danach Trapezregel) ist richtig hergeleitet. Einschalten, Ausschalten über R + R_E und der Gleichstromfall stimmen mit meinen analytischen Lösungen überein. Bei h = τ/400 liegt die größte Abweichung bei 6,2 · 10⁻⁶ (bezogen auf U/R bzw. U), bei der Schrittweite der Entdecken-Ansicht (τ/80) bei 1,5 · 10⁻⁴. Das sind dieselben Werte wie beim Kondensator. Die Abschaltspitze u_L(0) = −i · (R + R_E) hat das richtige Vorzeichen und den richtigen Betrag. Die Spannung am offenen Schalter ist U + i · R_E. Auch der steife Fall (R_E = 10 kΩ, L = 10 mH, τ_aus ≈ 1 µs) rechnet stabil. Alle fünf Übungsvorlagen sind mit den Tabellenwerten aus den Hinweisen in 2000 von 2000 Seeds innerhalb von ±2 % lösbar. Offen sind vor allem: Die Engine-Doku zur Spule fehlt, das Vorzeichen in der Übung „Induktionsspannung“ ist unklar, der Erklärtext zum Abschalten ist zu knapp, und es fehlen Sicherheitshinweise.
- **Tests:** `npx vitest run --maxWorkers=2 src/engine/transient src/circuit-view/scene.test.ts src/modules/inductor src/content/modules/exercises.test.ts src/content/__review__ src/engine/__review__` → 11 Dateien, 493 Tests grün. `git diff origin/main...HEAD | grep -niE "\bDIN\b|\bVDE\b"`: kein Treffer. Im ganzen Repo stehen DIN/VDE nur in den Prüflisten „keine DIN/VDE-Verweise“ (`.github/`). Das war schon vorher so und ist kein Befund.

## 1 Referenzwerte (nachgerechnet)

Ich habe unabhängig gerechnet, mit Vitest-Wegwerftests im Scratchpad (eigene Konfiguration, `--maxWorkers=2`). Die Sollwerte habe ich selbst hergeleitet, ohne `analytic/rl.ts` zu verwenden:

- Einschalten an U über R mit Anfangsstrom i₀: i(t) = U/R + (i₀ − U/R)·e^(−t/τ), u_L(t) = (U − R·i₀)·e^(−t/τ), τ = L/R
- Ausschalten (Strom I₀ fließt über R und R_E weiter): i(t) = I₀·e^(−t/τ_aus), u_L(t) = −I₀·(R + R_E)·e^(−t/τ_aus), τ_aus = L/(R + R_E)
- Spannung am offenen Schalter S1 beim Ausschalten: Knoten k liegt auf −i·R_E, also u_S1 = U + i·R_E

Zählrichtung: Spulenstrom von a nach b (oben nach unten, Verbraucherzählpfeil), u_L = φ_a − φ_b. Toleranz 0,1 %.

### 1.1 Genauigkeit gegen die Schrittweite (Einschalten, 12 V, 100 Ω, 1 H, tEnd = 5 τ)

| Schritte | h     | max. Fehler i/(U/R) | max. Fehler u_L/U | i(1 τ)/(U/R) | i(5 τ)/(U/R) | Bewertung                                    |
| -------- | ----- | ------------------- | ----------------- | ------------ | ------------ | -------------------------------------------- |
| 2000     | τ/400 | 6,2 · 10⁻⁶          | 6,2 · 10⁻⁶        | 63,2118 %    | 99,3262 %    | ✔ (Soll 63,2121 / 99,3262 %)                 |
| 400      | τ/80  | 1,5 · 10⁻⁴          | 1,5 · 10⁻⁴        | 63,2068 %    | 99,3261 %    | ✔ (Entdecken-Ansicht)                        |
| 100      | τ/20  | 2,2 · 10⁻³          | 2,2 · 10⁻³        | 63,1298 %    | 99,3253 %    | ✘ > 0,1 %                                    |
| 50       | τ/10  | 7,7 · 10⁻³          | 7,7 · 10⁻³        | 62,8902 %    | 99,3226 %    | ✘                                            |
| 10       | τ/2   | 7,7 · 10⁻²          | 7,7 · 10⁻²        | 55,6 %       | 99,25 %      | ✘, stabil                                    |
| 5        | τ     | 0,13                | 0,13              | 50,0 %       | 99,07 %      | ✘, aber stabil, kein Schwingen (Euler-Start) |

Der Fehler hängt nicht von U, R und L ab. Geprüft habe ich 9 V/470 Ω/100 mH, 1 V/1 kΩ/10 mH, 12 V/47 Ω/10 H, 4,5 V/220 Ω/2,2 H und 12 V/1 kΩ/10 mH: alle mit 1,51 · 10⁻⁴ (400 Schritte) bzw. 6,2 · 10⁻⁶ (2000). Relativ zum jeweiligen Augenblickswert ist der erste Schritt bei i ≈ 0 ungenauer (τ/400: 0,12 %, τ/80: 0,62 %), wie beim Kondensator.

### 1.2 Startwerte, Vorzeichen, Szene `rlScene`

| Fall                                                      | Soll                                              | Engine                                                                          |     |
| --------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- | --- |
| Einschalten, t = 0 (Szene, 12 V, 100 Ω, 1 H)              | i = 0, u_L = U = 12 V, u_R = 0                    | i = 0 (exakt), u_L = 11,99999985 V, u_R = 1,5 · 10⁻⁷ V, i_RE = 0                | ✔   |
| Einschalten mit i₀ = 50 mA                                | u_L(0) = U − R·i₀ = 7 V                           | 6,9999999 V; max. Fehler 8,8 · 10⁻⁵ (400) bzw. 3,6 · 10⁻⁶ (2000)                | ✔   |
| Einschalten mit i₀ = −50 mA                               | u_L(0) = 17 V                                     | 16,9999998 V; max. Fehler 2,1 · 10⁻⁴ (400)                                      | ✔   |
| Ausschalten, i₀ = 120 mA, R = 100 Ω, R_E = 1 kΩ           | u_L(0) = −132 V, τ_aus = 909,1 µs                 | −131,999995 V (2000), −131,999994 V (400); u_L(1 τ_aus)/u_L(0) = 0,367882       | ✔   |
| dto., Ströme bei t = 0                                    | i_R1 = +120 mA (k → a), i_RE = −120 mA, i_U1 = 0  | i_R1 = 119,99999 mA, i_RE = −119,99999 mA, i_S2 = −120,00000 mA, i_U1 = 0       | ✔   |
| dto., Spannung am offenen S1                              | U + i₀·R_E = 132 V                                | 131,999995 V                                                                    | ✔   |
| dto., i(t), u_L(t)                                        | max. Fehler                                       | 6,2 · 10⁻⁶ (2000), 1,5 · 10⁻⁴ (400), kein Vorzeichenwechsel von i, keine Events | ✔   |
| steif: R = 100 Ω, R_E = 10 kΩ, L = 10 mH, i₀ = 120 mA     | u_L(0) = −1212 V, τ_aus = 0,990 µs, u_S1 = 1212 V | −1212,0007 V (5,9 · 10⁻⁷), u_S1 = 1212,0007 V; Fehler 1,5 · 10⁻⁴ / 6,8 · 10⁻⁶   | ✔   |
| R = 1 kΩ, R_E = 100 Ω, L = 10 H, i₀ = 12 mA               | u_L(0) = −13,2 V                                  | −13,1999998 V                                                                   | ✔   |
| R = 1 kΩ, R_E = 10 kΩ, L = 10 mH, i₀ = 1 mA               | u_L(0) = −11 V                                    | −11,0000004 V                                                                   | ✔   |
| tEnd 11-mal bzw. 101-mal zu lang (h = 0,14 τ bzw. 1,26 τ) | stabil, monoton                                   | Fehler 1,3 % bzw. 16 %, kein Vorzeichenwechsel                                  | ✔   |

### 1.3 Gleichstromfall und Sonderfälle

| Fall                                                          | Soll                                           | Engine                                                                    |     |
| ------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- | --- |
| `solveDC(rlScene, on)`                                        | Spule = Kurzschluss, I = U/R = 120 mA, u_L = 0 | 119,9999976 mA, u_L = 1,2 · 10⁻⁷ V (R_ON), keine Events                   | ✔   |
| `solveDC(rlScene, off)`                                       | stationär: i = 0                               | 0                                                                         | ✔   |
| `solveDC`: Spule direkt an der Quelle                         | Kurzschluss                                    | Event `short-circuit` (12 MA), wie ein Draht                              | ✔   |
| `solveTransient`: Spule direkt an 12 V, 1 H                   | i(t) = U·t/L → 120 mA nach 10 ms               | 120,000 mA                                                                | ✔   |
| Spule mit i₀ = 100 mA, kurzgeschlossen (Draht)                | Strom bleibt (ideale Spule)                    | 99,999999 mA nach 100 Schritten (Verlust nur über R_ON)                   | ✔   |
| Spule mit i₀ = 100 mA an offenem Schalter (kein Strompfad)    | physikalisch: Funke, u → ∞                     | u(0) = −10⁹ V, ab dem 1. Schritt i = 0, `ok: true`, kein Event (H2)       | –   |
| h ≫ τ (nur bei falscher Schrittwahl, in der UI nicht möglich) | monoton abklingend                             | h = 4 τ: i/i₀ = 1; 0,2; 0,04; −0,013; +0,004 … (Trapezregel schwingt, H1) | –   |

### 1.4 Begleitmodell und Code

- `transient/solve.ts:111–123`: Halten bei t = 0 mit g = h/(L·10⁶), U = −i₀/g, also i = g·u + i₀ ≈ i₀ ✔. Euler rückwärts: iₙ₊₁ = iₙ + (h/L)·uₙ₊₁ ⇔ i = g·(u − U) mit g = h/L, U = −iₙ/g ✔. Trapezregel: iₙ₊₁ = iₙ + h/(2L)·(uₙ₊₁ + uₙ) ⇔ g = h/(2L), U = −iₙ/g − uₙ ✔.
- Bei k = 0 wird i₀ exakt übernommen (`:156`) ✔. u_L(0) ist der Wert direkt nach dem Schalten (rechtsseitiger Grenzwert), so entsteht der Spannungssprung ✔. Der Haltefehler ist (h/τ)·10⁻⁶ und damit vernachlässigbar.
- `mna/solve.ts:151–155`: Im Gleichstromfall ist die Spule ein Kurzschluss (R_ON, `ron: true`, damit greift die Kurzschlusserkennung), in der Zeitrechnung ein Norton-Element ✔. Der kleine Leitwert (bis 10⁻¹² S neben 10⁶ S für R_ON) macht die Matrix nicht unbrauchbar, weil der Strom i₀ als Quelle eingeprägt wird (steifer Fall in 1.2 geprüft) ✔.
- `analytic/rl.ts`: alle fünf Funktionen stimmen mit meinen Formeln überein, das Vorzeichen von `rlDecayVoltage` ist richtig ✔.
- `validate.ts:40–42`: L > 0 und i₀ endlich ✔.
- `rlScene` (`scene.ts:561`): Umschalter aus S1/S2, nie beide zu ✔. R1 liegt beim Ein- und beim Ausschalten im Kreis, also τ_aus = L/(R + R_E) ✔. Augenblickswerte klein beschriftet (u_R, u_L, i), Quelle U groß ✔.
- Schaltzeichen `InductorSymbol` (`Symbols.tsx:119`): vier gleiche Halbkreise, CEI EN 60617 (S00583, bevorzugte Form) ✔. aria-Label „Spule L1, 1 Henry“ ✔.

### 1.5 Übungsvorlagen (je 2000 Seeds, Schülerweg mit angezeigten, gerundeten Werten)

| Vorlage              | Sollwerte | Schülerweg                                                                                                      | Wertebereich / Besonderheiten                                                                  |     |
| -------------------- | --------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --- |
| `inductor-tau`       | Abw. 0    | –                                                                                                               | τ = 10 µs … 213 ms, Median 1,47 ms                                                             | ✔   |
| `inductor-strom`     | Abw. 0    | Tabellenwerte 63/86/95 % aus dem Hinweis: alle 2000 richtig (Abw. ≤ 0,54 %); exakt mit angezeigtem t: ≤ 0,023 % | n = 1/2/3: 642/692/666; angezeigtes t (4 Stellen) weicht ≤ 0,04 % von n·τ ab; i = 2,8 … 243 mA | ✔   |
| `inductor-spannung`  | Abw. 0    | Tabellenwerte 36,8/13,5/5,0 %: alle 2000 richtig (Abw. ≤ 0,43 %); exakt: ≤ 0,11 %                               | u_L = 0,22 … 4,4 V; Lücke fest in V, Lösung in mV (H4)                                         | ✔   |
| `inductor-induktion` | Abw. 0    | –                                                                                                               | u_L = 0,25 … 550 V, Median 25 V, 511/2000 über 100 V; negatives Ergebnis → „wrong“ (S2)        | (✔) |
| `inductor-spitze`    | Abw. 0    | –                                                                                                               | \|u_L\|/U = 1,1 … 101, τ_aus = 9,1 µs … 50 ms; R_E = 100 Ω/1 kΩ/10 kΩ: 697/705/598             | ✔   |

Die Rundung der angezeigten Zeit ist unkritisch: t wird mit 4 Stellen angezeigt (Lehre aus H4 beim Kondensator umgesetzt).

## 2 Blocker

Keine.

## 3 Sollte

**S1 – `docs/engine-api.md`: Die Spule fehlt im Engine-Vertrag.**
Dort steht nur der Kondensator (`:80`). Es fehlen der Typ `Inductor` (L, i₀, Zählrichtung a → b), das Verhalten im Gleichstromfall (Kurzschluss mit Kurzschlusserkennung), das Begleitmodell, die Genauigkeit und die Grenzen.
_Vorschlag:_ Abschnitt „Spule“ ergänzen: „Strom i von a nach b, u_L = φ_a − φ_b (Verbraucherzählpfeil), u_L = L·di/dt. solveDC: Kurzschluss. Genauigkeit wie Kondensator: h = τ/400 → 6 · 10⁻⁶, h = τ/80 → 1,5 · 10⁻⁴, bezogen auf U/R bzw. U. Für h > 2 τ schwingt die Trapezregel (Vorzeichenwechsel, siehe H1): mindestens 80 Schritte je τ des **schnellsten** Vorgangs. Ohne Strompfad (Spule mit i₀ an offenem Schalter) ist das Ergebnis bedeutungslos (H2).“ In `docs/PLAN.md:49` steht außerdem noch `R_w?` (siehe S5).

**S2 – Übung „Induktionsspannung“: Richtung der Stromänderung und Vorzeichen sind unklar.**
`src/content/modules/inductor.ts:290`: „ändert sich der Strom … gleichmäßig um 200 mA“. Ob der Strom steigt oder fällt, steht nicht da. Gesucht ist u_L (`:292`), erwartet wird immer ein positiver Wert. Wer die Lenzsche Regel kennt (u = −L·Δi/Δt) oder an einen fallenden Strom denkt, gibt einen negativen Wert ein. Das wird in jedem Seed als „wrong“ gewertet („Hier ist ein positiver Wert gesucht“).
_Vorschlag:_ Text: „… **steigt** der Strom in … gleichmäßig um … Wie groß ist die Spannung an der Spule?“. Oder den Betrag verlangen: Lücke `|u_\text{L}|` und „Wie groß ist der Betrag der Selbstinduktionsspannung?“ (so wie bei `inductor-spitze`).

**S3 – Erklärtext „Abschalten“: Formelzeichen nicht erklärt, i und I gemischt, Zählpfeil fehlt.**
`inductor.ts:120–129`. (a) Die Formel u_L = −i·(R + R_E) nutzt R_E, aber der Text erklärt nicht, was R_E ist. Auch R ist hier nicht als „Vorwiderstand“ benannt. (b) Gemeint ist der Strom im Augenblick des Umschaltens. Die Übung schreibt dafür I = U/R (`:332–333`), der Erklärtext i. (c) In `:41` steht u_L = L·Δi/Δt ohne Minus. Das ist richtig für den Verbraucherzählpfeil, aber viele Lehrbücher schreiben u_ind = −L·Δi/Δt. Ohne Satz dazu wirkt das wie ein Widerspruch zu „wirkt gegen die Änderung“.
_Vorschlag:_ in `:120`: „Der Strom fließt dann über den Vorwiderstand $R$ und den Entladewiderstand $R_\text{E}$ weiter. War vorher der Strom $I$ eingestellt, ist die Spannung an der Spule im ersten Augenblick:“ und Formel $u_\text{L}(0) = -I \cdot (R + R_\text{E})$. Nach `:41` ergänzen: „Der Spannungspfeil zeigt wie beim Widerstand in Stromrichtung. Fällt der Strom, ist Δi negativ – dann ist auch $u_\text{L}$ negativ.“

**S4 – Schaltplan und Anzeige zeigen u_L mit verschiedenem Vorzeichen.**
Beim Abschalten dreht `SchematicView.tsx:476–477` den Spannungspfeil von u_L um und zeigt den Betrag („u_L 131 V“, Pfeil nach oben). Die Anzeige darüber, das Diagramm und der Hinweis zeigen −131 V (`InductorDiscover.tsx:259, 271`). Beides ist für sich richtig, nebeneinander aber verwirrend: dasselbe Formelzeichen, einmal positiv und einmal negativ.
_Vorschlag:_ Unter dem Hinweis zur Spannungsspitze (`InductorDiscover.tsx:268–275`) einen Satz ergänzen: „Im Schaltplan dreht sich der Spannungspfeil an der Spule um: Die Spule ist jetzt umgepolt.“ Alternativ für die Spule den Pfeil fest lassen und das Vorzeichen zeigen.

**S5 – Ideale Spule ohne Drahtwiderstand wird nirgends erwähnt.**
Engine (`types.ts`, „ideal, ohne Wicklungswiderstand“), Szene und Übungen rechnen mit einer idealen Spule. In der Praxis hat eine Spule mit 10 H einige hundert Ohm Drahtwiderstand. Dann wären Endstrom und τ deutlich kleiner als in der Aufgabe (z. B. 10 H über 47 Ω). `docs/PLAN.md:49` sieht noch `R_w` vor.
_Vorschlag:_ Im Abschnitt „aufbau“ (`inductor.ts:44–50`) einen Punkt ergänzen: „Wir rechnen mit einer idealen Spule. Eine echte Spule hat auch einen Drahtwiderstand – er zählt zu $R$ dazu.“ In PLAN.md `R_w` als offen markieren oder streichen.

**S6 – Sicherheit: Stromschlag beim Abschalten und Freilaufdiode genauer beschreiben.**
(a) Die Warnung (`inductor.ts:134`) nennt Funke, Kontakte und Elektronik, aber nicht die Gefahr für den Menschen. In der Entdecken-Ansicht entstehen schon bei 12 V bis zu 1,2 kV (R = 100 Ω, R_E = 10 kΩ). Am offenen Schalter liegt dabei U + i·R_E (geprüft, 1.2). Dieser Wert erscheint nirgends im Text. (b) Glossar `glossary.ts:336–340`: „so entsteht keine Spannungsspitze“ stimmt so nicht ganz. Die Spannung an der Spule wird auf die Durchlassspannung der Diode (etwa 0,7 V) begrenzt, und der Strom klingt langsamer ab (ein Relais fällt später ab). Die Einbaurichtung fehlt.
_Vorschlag:_ in `:134` ergänzen: „Auch für dich ist das gefährlich: Fass beim Abschalten die Anschlüsse einer Spule nicht an, schon an 12 V kann sie dir einen Schlag geben. Am offenen Schalter liegt dann $U + I \cdot R_\text{E}$.“ Glossar: „Diode parallel zu einer Spule (z. B. Relais), in Sperrrichtung zur Betriebsspannung. Beim Abschalten fließt der Strom über sie weiter. Die Spannung an der Spule bleibt dann bei etwa 0,7 V, es gibt keinen Funken. Dafür klingt der Strom langsamer ab.“

**S7 – Glossar „Zeitkonstante“ kennt nur das RC-Glied.**
`glossary.ts:342–348`: „Beim Kondensator τ = R · C.“
_Vorschlag:_ „Beim Kondensator $\tau = R \cdot C$, bei der Spule $\tau = \frac{L}{R}$. Nach $5\,\tau$ gilt der Vorgang als beendet.“ Optional einen Eintrag „RL-Glied“ (it. „circuito RL“) analog zu „RC-Glied“ anlegen.

## 4 Hinweise

**H1 – Trapezregel schwingt bei h > 2 τ.** Der Verstärkungsfaktor der Trapezregel für das RL-Glied ist (1 − h/2τ)/(1 + h/2τ). Für h > 2 τ ist er negativ: Der Strom wechselt von Schritt zu Schritt das Vorzeichen (gemessen: h = 4 τ → −1,3 % von i₀, h = 100 τ → ±9 · 10⁻⁵ i₀, klingt kaum ab). Die zwei Euler-Schritte machen die Amplitude klein, verhindern das Schwingen aber nicht. In der UI kommt das nicht vor, weil tEnd immer 5 τ der aktuellen Kurve ist (400 Schritte, h = τ/80). Wichtig wird es für den Schwingkreis (Phase 6) und für Schaltungen mit zwei Speichern. _Vorschlag:_ in S1 dokumentieren. Für später: nach jedem Schaltereignis neu mit Euler starten oder h an das kleinste τ anpassen.

**H2 – Spule ohne Strompfad.** Mit i₀ ≠ 0 an einem offenen Schalter liefert die Engine u(0) = −10⁹ V, dann i = 0 ab dem ersten Schritt, mit `ok: true` und ohne Event. In der UI kommt das nicht vor, weil R_E immer im Kreis liegt. _Vorschlag:_ dokumentieren oder ein Event (z. B. `floating-node` bzw. ein eigenes `inductor-open`) melden. Didaktisch wäre das genau der „Funke“.

**H3 – Fehlende Referenztests.** `src/engine/__review__/` enthält keinen RL-Test. `src/content/__review__/aufgaben.test.ts:168–173` rechnet den Schülerweg exakt mit e^(−n), nicht mit den Tabellenwerten aus den Hinweisen. _Vorschlag:_ `rl-zeitverlauf.test.ts` mit den Fällen aus 1.2 anlegen: i₀ = ±50 mA, steifer Fall 10 kΩ/10 mH, Spannung am offenen S1, Ströme in R1/R_E/S2. In `aufgaben.test.ts` einen Block „Schülerweg mit den Tabellenwerten“ für `inductor-strom` (63/86/95 %) und `inductor-spannung` (36,8/13,5/5,0 %) über 2000 Seeds ergänzen, wie für `capacitor-entladen`. Ich habe beides nicht angelegt, weil der Auftrag nur die Review-Datei erlaubt.

**H4 – Übung „Spannung an der Spule“: Anzeigeeinheit.** `inductor.ts:256` legt die Lücke u_L fest auf V fest (Werte 0,22 … 4,4 V), die Musterlösung (`:264`) zeigt aber „597 mV“. Wer „597“ ohne Einheit einträgt, bekommt nur den Hinweis auf den Faktor 1000. _Vorschlag:_ `displayUnit` weglassen (automatisch mV/V) oder die Lösung in V ausgeben.

**H5 – Forscherauftrag „tau“.** `inductor.ts:149` fragt nach „% des Endstroms bei 1 τ“. Das ergibt nur dann 63 %, wenn die Spule vorher stromlos war. Nach einem Umschalten mitten im Vorgang zeigt die Anzeige (`InductorDiscover.tsx:278`) z. B. 79 %. _Vorschlag:_ „Mach die Spule stromlos, starte und stell die Zeit auf 1 τ …“.

**H6 – Forscherauftrag „abschalten“.** `inductor.ts:162`: „… springt ins Negative und ist viel größer als U“. Gemeint ist der Betrag. Und das gilt nur, wenn R_E deutlich größer als R ist (mit R = 1 kΩ und R_E = 100 Ω: |u_L| = 1,1 · U). _Vorschlag:_ „Die Spannung an der Spule springt ins Negative. Ihr Betrag ist viel größer als U (bei den Startwerten etwa 11-mal).“

**H7 – Kommentare mit falschen Grenzwerten.** `inductor.ts:172` „10 µs … 1 s“, tatsächlich höchstens 213 ms (10 H/47 Ω). `InductorDiscover.tsx:31` „Spitze höchstens etwa 1,3 kV“, tatsächlich 1,21 kV (12 V/100 Ω · 10,1 kΩ). _Vorschlag:_ Kommentare anpassen.

**H8 – Formelzeichen-Typografie.** Die Legende „Spulenspannung u“ und die Achse `AXIS_U` (`InductorDiscover.tsx:53, 109`) haben keinen Index L. uPlot kann keine Indizes, die Legende könnte aber „Spulenspannung uL“ heißen. Im Fließtext stehen „U/R“ und „U“ nicht kursiv (`:273, :278`). Glossar `selbstinduktion` (`glossary.ts:328–334`): Selbstinduktion ist der Vorgang. Das Formelzeichen u_L gehört zur Selbstinduktionsspannung. _Vorschlag:_ Note „Die dabei entstehende Spannung $u_\text{L}$ heißt Selbstinduktionsspannung.“

**H9 – Beispiel „Aus dem Alltag“.** `inductor.ts:55`: „dort bremst eine Spule den Wechselstrom (mehr beim Transformator)“. Das ist sehr umgangssprachlich. _Vorschlag:_ „Bei Wechselstrom hat eine Spule deshalb einen zusätzlichen Widerstand, den Blindwiderstand – mehr dazu beim Schwingkreis.“

**H10 – L während eines Vorgangs ändern.** `InductorDiscover.tsx:428–432` behält beim Verstellen von L den momentanen Strom und startet eine neue Kurve. Physikalisch ist ein Sprung von L bei gleichem Strom nicht möglich (der magnetische Fluss L·i bliebe erhalten). Das stört didaktisch kaum. _Vorschlag:_ Beim Ändern von L die Spule stromlos machen, wie beim Kondensator mit C.

## 5 Fachtexte (ohne Befund)

✔ Aufbau (Draht, Magnetfeld, Energie im Feld), ✔ Henry, mH und H, ✔ mehr Windungen und Eisenkern → größeres L, ✔ Lenzsche Regel in Schülersprache („bremst einen steigenden Strom, hält einen fallenden aufrecht“), ✔ Zündspule (viele tausend Volt), ✔ Einschalten: i(0) = 0, u_L(0) = U, i(t) = U/R·(1 − e^(−t/τ)), u_L(t) = U·e^(−t/τ), ✔ Vergleich mit dem Kondensator, ✔ Tabelle 63/86/95/98/99 % (Soll 63,2/86,5/95,0/98,2/99,3 %), ✔ Beispiel 1 H/100 Ω = 10 ms, ✔ H/Ω = s, ✔ „größeres R macht τ kleiner“, ✔ τ_aus = L/(R + R_E), ✔ „Minus heißt umgepolt, treibt den Strom in derselben Richtung weiter“, ✔ Funke am Schalter, ✔ Freilaufdiode, Varistor, RC-Glied als Schutz, ✔ Forscherauftrag „R verdoppeln“ (100 → 220 Ω: τ und Endstrom × 0,45), ✔ „größeres R_E → höhere Spitze, schnellerer Abbau“. Die Texte sind in du-Form und kurzen Sätzen geschrieben. e ist überall aufrecht (`\mathrm{e}`), die Indizes ebenfalls (`u_\text{L}`, `R_\text{E}`, `\tau_\text{aus}`, `t_\text{voll}`). Augenblickswerte sind klein geschrieben (i, u_L), Endstrom und Quellenspannung groß (I, U), nach CEI EN 60027-1. Die E3-Reihe für L stimmt (CEI EN 60063). Italienische Glossarbegriffe: induttore (bobina), induttanza, autoinduzione, diodo di ricircolo (diodo di libera circolazione) ✔. Normbezüge: nur CEI EN 60617 / 60027 / 60063.

## Umsetzung

| Nr.    | Befund                              | Umsetzung                                                                                                                                                                                                                                                             |
| ------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1     | Spule fehlt in `engine-api.md`      | Abschnitt „Spule“: Typ, Zählpfeil, DC-Kurzschluss, Begleitmodell, Genauigkeit, Grenze h > 2 τ, Sonderfall ohne Strompfad. PLAN: `R_w` als offen markiert.                                                                                                             |
| S2     | Vorzeichen bei „Induktionsspannung“ | Text „steigt der Strom …“, gefragt ist der Betrag; Lücke `\|u_L\|`, Hinweis und Lösung angepasst.                                                                                                                                                                     |
| S3     | Abschalten: R/R_E, i/I, Zählpfeil   | R und R_E im Text erklärt, Formel `u_L(0) = −I · (R + R_E)`; Satz zum Zählpfeil nach der Kernformel in „aufbau“.                                                                                                                                                      |
| S4     | Pfeil im Schaltplan vs. Vorzeichen  | Hinweis unter der Spannungsspitze: „Im Schaltplan dreht sich der Spannungspfeil an der Spule um: Die Spule ist jetzt umgepolt.“                                                                                                                                       |
| S5     | Ideale Spule nicht erwähnt          | Punkt in „aufbau“: ideale Spule, Drahtwiderstand zählt zu R.                                                                                                                                                                                                          |
| S6     | Stromschlag, Freilaufdiode          | Warnung um Gefahr für den Menschen und `U + I · R_E` am offenen Schalter ergänzt; Glossar Freilaufdiode (Einbaurichtung, 0,7 V, langsameres Abklingen).                                                                                                               |
| S7     | Glossar Zeitkonstante               | τ = L/R und 5 τ ergänzt; neuer Eintrag „RL-Glied“ (circuito RL).                                                                                                                                                                                                      |
| H1, H2 | Trapezregel, Spule ohne Strompfad   | in `engine-api.md` dokumentiert; Neustart mit Euler bzw. eigenes Ereignis für Phase 6 vorgemerkt.                                                                                                                                                                     |
| H3     | Referenztests                       | `src/engine/__review__/rl-zeitverlauf.test.ts` (i₀ = ±50 mA, Abschalten mit Strömen in R1/R_E und Spannung am offenen S1, steifer Fall, DC-Kurzschluss); `aufgaben.test.ts`: Schülerweg mit Tabellenwerten für `inductor-strom` und `inductor-spannung` (2000 Seeds). |
| H4     | Anzeigeeinheit u_L                  | `displayUnit` entfernt (mV/V automatisch).                                                                                                                                                                                                                            |
| H5     | Forscherauftrag „tau“               | „Mach die Spule stromlos, starte und stell die Zeit auf 1 τ …“.                                                                                                                                                                                                       |
| H6     | Forscherauftrag „abschalten“        | „Ihr Betrag ist viel größer als U (bei den Startwerten etwa 11-mal).“                                                                                                                                                                                                 |
| H7     | Kommentare                          | 213 ms bzw. 1,21 kV.                                                                                                                                                                                                                                                  |
| H8     | Typografie                          | Legende „Spulenspannung uL“; Glossar Selbstinduktion als Vorgang, u_L = Selbstinduktionsspannung.                                                                                                                                                                     |
| H9     | Alltagsbeispiel                     | Blindwiderstand, „mehr dazu beim Schwingkreis“ (230 V/50 Hz bleibt).                                                                                                                                                                                                  |
| H10    | L während des Vorgangs              | Ändern von L macht die Spule stromlos.                                                                                                                                                                                                                                |
