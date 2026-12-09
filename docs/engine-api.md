# Engine-API (Phase 3: DC)

Vertrag zwischen `physics-engine` (Umsetzung) und `physics-reviewer` (unabhängige Tests). Typen: `src/engine/model/types.ts`. Öffentlicher Einstieg: `src/engine/index.ts`.

## Funktionen

```ts
// Netzliste prüfen (ohne zu rechnen)
validateCircuit(c: Circuit): { ok: boolean; errors: ValidationError[] }
// ValidationError: { code: 'no-ground' | 'duplicate-id' | 'invalid-value' | 'self-loop'; componentId?: string; message: string }

// DC-Arbeitspunkt (MNA). Mutiert die Eingabe nie. Durchgebrannte Sicherungen werden in der Lösung
// gemeldet (fuse-blown) und in einem zweiten Durchlauf als offen gerechnet.
solveDC(c: Circuit): Solution

// Multimeter-Anzeige für ein Meter-Bauteil der Schaltung (rechnet intern mit dem Messgerät in der Schaltung)
readMeter(c: Circuit, meterId: string): MeterReading

// Einheiten
formatQuantity(value: number, unit: string, opts?: { digits?: number; spoken?: boolean }): string
//   formatQuantity(4700, 'Ω') === '4,7 kΩ'   (schmales geschütztes Leerzeichen U+202F vor der Einheit)
//   formatQuantity(0.025, 'A') === '25 mA'
//   formatQuantity(4700, 'Ω', { spoken: true }) === '4,7 Kiloohm'
//   formatQuantity(0.025, 'A', { spoken: true }) === '25 Milliampere'
parseQuantity(text: string, unit?: string): number | null
//   '4,7k' → 4700, '4.7 kΩ' → 4700, '25 mA' → 0.025, '0,025' → 0.025, '2M2' → 2.2e6, '4k7' → 4700, 'abc' → null
//   Präfixe: p n µ/u m k M G (Groß-/Kleinschreibung bei m/M beachten!)
siPrefix(value: number): { factor: number; symbol: string; name: string }

// Normreihen (CEI EN 60063)
E12: readonly number[]   // 1,0 1,2 1,5 1,8 2,2 2,7 3,3 3,9 4,7 5,6 6,8 8,2
E24: readonly number[]
nearestE(value: number, series: 'E12' | 'E24'): number
```

## Vorzeichenkonventionen

- `branchCurrents` für Resistor, Switch, Wire, Fuse, Led: positiv, wenn der Strom im Bauteil von `a` nach `b` fließt (bei der LED: Anode `a` → Katode `b`, Durchlassrichtung).
- `vsource`: positiv, wenn die Quelle Strom liefert, also der Strom in der Quelle von `neg` nach `pos` fließt (außen aus `pos` heraus). Bei einem Widerstand R an einer Quelle U ist der Quellenstrom +U/R.
- `isource`: der eingeprägte Wert `I`.
- `meter`: Strom von `plus` nach `com` durch das Messgerät.
- `power`: P = U·I im Verbraucherzählpfeilsystem; Widerstände ≥ 0, eine liefernde Quelle < 0. Summe aller Leistungen = 0 (Energieerhaltung, Toleranz 1e-9 relativ).
  - `vsource` mit Ri: `power[quelle]` ist die Leistung an den Klemmen, also −U_K·I = −(U₀·I − I²·Ri). Der Verlust I²·Ri im Innenwiderstand steckt damit bereits in der Quellenleistung, Σ P = 0 bleibt erfüllt.
  - `isource`: P = (φ(from) − φ(to))·I.
  - `meter`: Leistung im Messgerät (Shunt bzw. Innenwiderstand) ≥ 0; im Ohm-Modus die Leistung der Prüfstromquelle.

## Multimeter-Modell

| Modus      | Innenschaltung zwischen plus und com                                                                                                                                | Bereiche (Bereichsendwert)          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `off`      | offen                                                                                                                                                               | –                                   |
| `V_DC`     | 10 MΩ                                                                                                                                                               | 0.2, 2, 20, 200, 600 V              |
| `A_DC_mA`  | Shunt je Bereich (200 µA: 1 kΩ, 2 mA: 100 Ω, 20 mA: 10 Ω, 200 mA: 1 Ω) + Sicherung 0,2 A (in Reihe)                                                                 | 0.0002, 0.002, 0.02, 0.2 A          |
| `A_DC_10A` | Shunt 0,01 Ω + Sicherung 10 A                                                                                                                                       | 10 A                                |
| `OHM`      | Prüfstromquelle je Bereich: 200 Ω und 2 kΩ: 1 mA, 20 kΩ: 100 µA, 200 kΩ: 10 µA, 2 MΩ: 1 µA, 20 MΩ: 100 nA (Messspannung bei Vollausschlag ≈ 0,2–2 V); Anzeige = U/I | 200, 2000, 20e3, 200e3, 2e6, 20e6 Ω |

- Anzeige 3½ Stellen: höchstens ±1999 Digits. |Messwert| > Bereichsendwert·(1999/2000) → `display: 'OL'`, `overload: true`, Event `meter-overload`.
- Dezimalstellen ergeben sich aus dem Bereich (2 V → "1.234", 20 V → "12.34", 200 mA → "123.4" mit Einheit mA).
- Ohm-Prüfquelle: Leerlaufspannung begrenzt auf max(3 V; 1,5 · Prüfstrom · Bereichsendwert). Greift die Begrenzung (Widerstand zu groß oder offen), zeigt das Gerät OL.
- Offenes Bauteilende (z. B. Widerstand nur an einer Seite angeschlossen) ist **kein** `floating-node`: Der Knoten hat über das Bauteil einen Pfad zur Masse und nimmt dessen Potential an (kein Strom). `floating-node` nur ohne jeden Pfad zur Masse.
- Ohmmessung: Liegt zwischen den Prüfspitzen bei ausgeschaltetem Messgerät eine Spannung |U| > 0,1 V an (Quelle in der Schaltung aktiv), Event `ohm-under-voltage` und `display: 'Err'`.
- Amperemeter parallel zu einer Quelle oder einem Bauteil mit Spannung: Der geringe Shunt-Widerstand führt zu großem Strom → Sicherung brennt (`fuse-blown` mit `fuseId` = `${meterId}:fuse` für die interne Sicherung) und zusätzlich `ammeter-parallel`, wenn der Strom ohne Sicherung > Irated wäre. Danach zeigt das Gerät `0.0` bzw. bleibt bei 0.
- Nicht angeschlossene Leitung (`plus` oder `com` null): Anzeige `0.00` (V/A) bzw. `OL` (Ω).

## LED-Modell

- Shockley-Kennlinie `I = I_S·(e^(U/(n·U_T)) − 1) + G_min·U` mit n = 2, U_T = 25,693 mV (25 °C), G_min = 1 pS. `I_S` je Farbe so, dass U_F bei 20 mA = 1,8 V (rot), 2,1 V (grün), 3,0 V (blau) – `engine/led/spec.ts`.
- Lösung mit Newton-Raphson: Linearisierung am Arbeitspunkt (Leitwert + Ersatzquelle), Spannungsbegrenzung je Schritt wie `pnjlim` in SPICE, Abbruch bei |ΔU| < 1 nV, höchstens 200 Schritte (sonst Event `no-convergence`, `ok: false`).
- Nennstrom 20 mA, Höchststrom 30 mA: Bei |I| > 30 mA meldet die Engine `led-burnt` und rechnet die LED als offen. `burnt: true` am Bauteil hält den Zustand (UI: „LED ersetzen“).
- Mehrere LEDs in Reihe über 30 mA brennen im selben Durchlauf gemeinsam durch (gleicher Strom); welche in echt zuerst ausfällt, bleibt offen. Der Wert `current` im Event kann ohne Vorwiderstand riesig sein (Kennlinie am letzten Newton-Schritt) – die Fehlertexte nennen ihn deshalb nicht.
- Sperrrichtung: nur G_min (kein Durchbruch modelliert; die Sperrspannung üblicher LEDs von etwa 5 V nennt der Erklärtext).

## Kondensator und Zeitverlauf

- `{ kind: 'capacitor'; id; a; b; C; u0? }` – C in F, Anfangsspannung u0 = φ(a) − φ(b) (Standard 0). Strom positiv von a nach b (= Ladestrom, wenn a die Plusseite ist).
- `solveDC`: Kondensator offen (eingeschwungener Zustand).
- `solveTransient(circuit, { tEnd, steps = 2000 })` → `{ t, nodeVoltages, branchCurrents, events, ok }` mit `Float64Array` je Knoten bzw. Bauteil (Länge steps + 1).
  - t = 0: Der Kondensator hält u0 (Begleitmodell mit sehr großem Leitwert); der Strom springt, z. B. i(0) = U/R beim Laden.
  - Zwei Schritte Euler rückwärts (g = C/h, U = uₙ), danach Trapezregel (g = 2C/h, U = uₙ + iₙ/g).
  - Genauigkeit (größter Fehler bezogen auf U bzw. U/R, gegen `analytic/rc.ts`): h = τ/400 → 6 · 10⁻⁶, h = τ/80 (Entdecken-Ansicht: 400 Schritte über 5 τ) → 1,5 · 10⁻⁴, ab h ≥ τ/20 über 0,1 %. Empfehlung: mindestens 80 Schritte je τ. Relativ zum Augenblickswert ist der erste Schritt bei u_C ≈ 0 ungenauer (τ/80: 0,6 %).
  - Haltefehler bei t = 0: u_C(0) weicht um i · h / (10⁶ · C) ab (z. B. 0,1 µV); die UI zeigt Werte unter 1 µV als 0.
  - Sonderfall: Parallele Kondensatoren mit verschiedenem u0 gleichen sich bei t = 0 sofort aus. Danach stimmt die Rechnung, i(0) ist dann aber bedeutungslos (riesiger Wert durch den Halteleitwert). Die Module erzeugen diesen Fall nicht.
  - Ereignisse werden über alle Schritte gesammelt, jede Art einmal je Bauteil. Sicherungen und LEDs gelten je Schritt (kein Gedächtnis).

## Spule

- `{ kind: 'inductor'; id; a; b; L; i0? }` – L in H, ideale Spule ohne Wicklungswiderstand. Anfangsstrom i0 (Standard 0) fließt von a nach b. Verbraucherzählpfeil: u_L = φ(a) − φ(b), u_L = L · di/dt.
- `solveDC`: Spule = Kurzschluss (Leitwert 1/R_ON, R_ON = 1 µΩ). Sie zählt für die Kurzschlusserkennung als idealer Leiter, eine Quelle nur über Spulen meldet `short-circuit`.
- `solveTransient`:
  - t = 0: Die Spule hält i0 (Begleitmodell mit sehr kleinem Leitwert h/L · 10⁻⁶, Quelle −i0/g); die Spannung springt, z. B. u_L(0) = U beim Einschalten oder −I · (R + R_E) beim Abschalten. Der Zweigstrom bei k = 0 ist genau i0.
  - Zwei Schritte Euler rückwärts (g = h/L, U = −iₙ/g), danach Trapezregel (g = h/(2L), U = −iₙ/g − uₙ).
  - Genauigkeit wie beim Kondensator (bezogen auf U/R bzw. U, gegen `analytic/rl.ts`): h = τ/400 → 6 · 10⁻⁶, h = τ/80 → 1,5 · 10⁻⁴. Empfehlung: mindestens 80 Schritte je τ des **schnellsten** Vorgangs.
  - Grenze: Für h > 2 τ ist der Verstärkungsfaktor der Trapezregel (1 − h/2τ)/(1 + h/2τ) negativ, der Strom wechselt von Schritt zu Schritt das Vorzeichen (h = 4 τ: −1,3 % von i0). Die Module wählen tEnd = 5 τ mit 400 Schritten (h = τ/80). Für Schwingkreis und Schaltungen mit zwei Speichern (Phase 6): nach Schaltereignissen neu mit Euler starten oder h an das kleinste τ anpassen.
  - Sonderfall: Spule mit i0 ≠ 0 ohne Strompfad (offener Schalter, kein Entladewiderstand). Die Rechnung liefert u(0) ≈ −10⁹ V und danach i = 0, ohne Ereignis. Das Ergebnis ist bedeutungslos (in Wirklichkeit ein Funke). Die Module erzeugen diesen Fall nicht; ein eigenes Ereignis ist offen.

## Reihen-Parallel-Netze

`src/engine/model/network.ts`, exportiert über `src/engine/index.ts`.

- `Network`: Baum aus `{ kind: 'R', id, R }`, `{ kind: 'series', parts }` und `{ kind: 'parallel', parts }`.
- `networkResistance(n)`: Ersatzwiderstand des Baums. Ein 0-Ω-Zweig parallel ergibt 0 Ω.
- `networkLeaves(n)`: alle Widerstände in Reihenfolge.
- `networkComponents(n, a, b, prefix = 'm')`: Netzliste. Jeder Widerstand liegt von `a` nach `b` (links nach rechts), innere Knoten einer Reihe heißen `${prefix}1`, `${prefix}2`, …
- `reduceOnce(n)`: ersetzt die erste innerste Gruppe, deren Teile alle Blätter sind, durch einen Ersatzwiderstand. Name: `R` + Ziffern der Blätter (`R23`, `R12`, `R34`), im letzten Schritt `Rges`. `reduceNetwork(n)` liefert alle Schritte bis `Rges`.
- `mixedNetwork(t, R)` mit `MixedTopology` `'r1-r23'` (R₁ + (R₂ ∥ R₃)), `'r12-r3'` ((R₁ + R₂) ∥ R₃), `'r12-r34'` ((R₁ ∥ R₂) + (R₃ ∥ R₄)); `MIXED_COUNT` nennt die Zahl der Widerstände je Grundschaltung.
- Test: `network.test.ts` vergleicht `solveDC` mit der Formel und prüft, dass jeder Schritt den Strom I erhält (Toleranz 0,1 %).
- Grenze: Die Namen sind nur für die drei Grundschaltungen eindeutig. Ab R₁₀ oder bei verschachtelten Gruppen (`R123` = R₁ + R₂₃ oder R₁₂ + R₃?) wären sie mehrdeutig. Für den Sandkasten (v1.2) Namen mit Trennzeichen oder fortlaufend (R_a, R_b) planen.

## Superkondensator (Versuch aus dem Arbeitsblatt)

- `Led.uf?`: Durchlassspannung bei 20 mA (Standard je Farbe aus `LED_UF`). Damit lässt sich die Streuung realer LEDs nachbilden (blaue LED im Versuch: 2,0 … 2,5 V, Standard 2,3 V).
- `Meter.shunt?`: fester Shunt des Amperemeters in Ω, statt des Werts aus dem Messbereich. `0` heißt ideal (intern auf `R_ON` begrenzt), `AMMETER_SHUNT_REAL = 0,83 Ω` ist der mA-Bereich des Schul-Multimeters.
- `Meter.fuse?`: Sicherung des Amperemeters in A; `null` = keine Sicherung (Messung bis 0,3 A im Versuch, Strombegrenzung macht das Netzgerät).
- `Capacitor.polarized?`: nur Darstellung und Sprachausgabe („gepolt“, Pluszeichen am Symbol). Die Falschpolung prüft die Versuchslogik (`modules/supercap/experiment.ts`), nicht der Solver.
- `devices/supercap.ts`: Datenblattwerte (`SUPERCAP`: 100 F, 2,5 V Nenn-, 2,7 V Stoßspannung, ESR 35 mΩ, Leckstrom 0,3 mA, 5,2 A Dauerstrom), `SUPERCAP_R_LEAK = 2,5 V / 0,3 mA`, `supercapShortCurrent(u, R) = u / (ESR + R)` (bei 2,5 V ≈ 71 A), `PSU_CURRENT_LIMIT = 0,3 A`.
- Netzgerät in der Strombegrenzung (Laden ohne Vorwiderstand) rechnet die Versuchslogik als Konstantstrom `Q = I · t`, nicht der Solver.
- Zeitschritt im Versuch 3 s bei τ ≥ 1100 s (über 360 Schritte je τ, Fehler weit unter 0,1 %), Horizont je Abschnitt 4 h.

## Normbezüge und Darstellung

- Messgeräte: CEI EN 61010-1 und CEI EN 61010-2-033 (Handmultimeter, Messkategorien CAT); Gerätesicherungen: CEI EN 60127.
- In der UI heißt der Nennstrom der Sicherung I_N (Feld `Irated` nur intern).
- Das Display zeigt wie reale Geräte einen Dezimalpunkt; `formatQuantity` nutzt das deutsche Dezimalkomma. Die UI erklärt das einmal.
- µ wird als U+00B5 (MICRO SIGN) ausgegeben; `parseQuantity` akzeptiert U+00B5, U+03BC und `u`.
- Die Sicherung löst didaktisch vereinfacht sofort bei |I| > I_N aus (keine Zeit-Strom-Kennlinie).

## Kurzschluss / Sonderfälle

- Ideale Spannungsquelle (Ri = 0) kurzgeschlossen: kein Absturz. Ergebnis `ok: false` oder Event `short-circuit` mit sehr großem Strom; Implementierung modelliert Wire/Switch/Fuse als 1 µΩ, damit die Matrix regulär bleibt.
- Knoten ohne Pfad zur Masse: Event `floating-node`, Potential NaN, übrige Schaltung wird trotzdem gelöst.
- Leere Schaltung oder keine Quelle: alle Potentiale 0, ok.

## Wechselstrom (Zeigerrechnung)

`solveAC(circuit, f): ACSolution` rechnet den eingeschwungenen Zustand bei der Frequenz `f` (Hz) mit komplexer Knotenpotentialanalyse (`src/engine/ac/solve.ts`).

- Jede `vsource` ist eine Sinusquelle mit dem **Effektivwert** `U` und Nullphase 0, Innenwiderstand `Ri` wie im Gleichstrom. Beträge der Ergebnis-Zeiger sind Effektivwerte (Anzeige V~ / mA~).
- Bauteile: Widerstand `1/R`, Kondensator `jωC`, Spule `1/(jωL)`, Draht/geschlossener Schalter/intakte Sicherung `R_ON`, Strommesser mit `shunt` (ohne: `R_ON`), Spannungsmesser mit `VOLTMETER_R`, Stromquelle als Zeiger. `u0`/`i0` spielen keine Rolle. LEDs werden nicht unterstützt (`ok: false`).
- `nodeVoltages: Map<NodeId, Complex>`, `branchCurrents: Map<ComponentId, Complex>` mit denselben Richtungen wie in `solveDC` (Spannungsquelle positiv bei Abgabe). Jeder Knoten hat 10⁻¹² S gegen Masse, offene Knoten liegen deshalb bei 0 V statt NaN.
- `VoltageSource.ac: true` ist nur für die Darstellung (Funktionsgenerator-Symbol).
- Messarten: `solveAC` behandelt `V_DC` als Spannungsmesser und `A_DC_mA`/`A_DC_10A` als Strommesser derselben Bürde; die Anzeige als V~/mA~ übernimmt die Oberfläche. Eigene AC-Messarten folgen mit dem Multimeter im Wechselstrom-Modul.

Hilfen in `analytic/ac.ts`: `capacitiveReactance(f, C)`, `capacitanceFromReactance(f, X)`, `seriesImpedance(R, X)` und `rcWave({ wave, Uss, f, R, C, Ri })` – RC-Tiefpass am Generator im eingeschwungenen Zustand für Rechteck (0 … Uss) und Sinus (um Uss/2). `t = 0` ist die steigende Flanke; geliefert werden Leerlauf-, Klemmen- und Kondensatorspannung.

Referenzwerte (Arbeitsblatt Superkondensator, Stufe 3a und Bonus) stehen als Tests in `src/engine/__review__/superkondensator-ac.test.ts`.

## Transformator

`Transformer` (`kind: 'transformer'`) mit Primärwicklung `p1`–`p2` (`N1` Windungen) und Sekundärwicklung `s1`–`s2` (`N2` Windungen). `p1` und `s1` sind die gleichsinnigen Wicklungsanfänge (Punkt im Schaltzeichen).

- **Ideal** (nur `N1`, `N2`): `u₁ = ü · u₂` mit `ü = N1/N2` und `N1 · i₁ = N2 · i₂`. Ein idealer Trafo ohne Last hat im Leerlauf keinen definierten Primärstrom (`I1 = 0`).
- **Realistisch** (optional `R1`, `R2`, `L1`, `k`, `RFe`): gekoppelte Spulen mit `L2 = L1 · (N2/N1)²` und `M = k · √(L1 · L2)` (`k` Standard 1). `R1`/`R2` liegen in Reihe zu den Wicklungen (innere Knoten `${id}#x`, `${id}#y`, nicht in den Ergebnissen), `RFe` liegt hinter `R1` parallel zur Primärwicklung.
- **Ergebnisse** (`solveAC`): `branchCurrents.get(id)` ist der Strom in `p1` hinein (Wicklung + Eisenverluststrom), `branchCurrents.get(secondaryId(id))` = `id + '.2'` der Strom aus `s1` heraus.
- **Gleichstrom und Zeitbereich**: `solveDC`, `solveTransient` und `readMeter` ersetzen den Trafo über `expandTransformers` durch zwei getrennte Widerstände `id` (`R1`, ohne Angabe ein Draht mit `R_ON`) und `id.2` (`R2`). Es gibt keine Kopplung: Einschaltstromstoß und Induktion beim Abschalten werden in `solveTransient` nicht abgebildet.
- **Referenz**: `transformerAC({ U1, f, N1, N2, RL, R1?, R2?, L1?, k?, RFe? })` in `analytic/transformer.ts` liefert `I1`, `I2`, `U2` als Zeiger über die Eingangsimpedanz (ohne MNA). `turnsRatio(t)` gibt `N1/N2`.
- **Versuchstransformator** (`devices/transformer.ts`, `LAB_TRANSFORMER`, `labTransformer()`): Modellwerte für Wechselspulen 250/500/1000 Windungen (Kupfer 0,6/2,5/9,5 Ω, `A_L` = 1,6 µH, `k` = 0,97, `R_Fe` = 4·10⁻³ Ω · N², 50 Hz), Amperemeter im 10-A-Bereich 0,03 Ω, Netzgerät mit Strombegrenzung 5 A bei Gleichspannung.

## Schwingkreis

Kein eigener Bauteiltyp: Schwingkreise sind Netzlisten aus `capacitor`, `inductor` und `resistor`. Freie Schwingung mit `solveTransient` (Kondensator mit `u0`), Resonanzkurven mit `solveAC`. Für die Darstellung und für Tests gibt es geschlossene Lösungen in `analytic/rlc.ts`:

- `resonanceFrequency(L, C)` = 1/(2π√(LC)), `criticalResistance(L, C)` = 2√(L/C), `seriesQuality(R, L, C)` = √(L/C)/R.
- `dampingOf(R, L, C)` → `'undamped' | 'underdamped' | 'critical' | 'overdamped'` (Grenzfall mit relativer Toleranz 1e-9).
- `rlcFree(U0, R, L, C, t)` → `{ uC, i }` für den auf `U0` geladenen Kondensator, der sich ab t = 0 über R und L entlädt; `i` fließt aus der Plusplatte. Alle drei Dämpfungsfälle geschlossen. `lcEnergy(L, C, uC, i)` liefert W_C und W_L.
- `seriesResonance({ U, Ri?, R, L, C, f })` → Zeiger `I`, `UR`, `UL`, `UC`.
- `parallelResonance({ U, Ri?, RV, R, L, C, f })` → `I`, `Up`, `Zp` für R_p ∥ L ∥ C hinter dem Vorwiderstand `RV` (`R` = 0: kein R_p, bei f₀ dann `I` = 0, `Zp` = ∞).
- `solveTransient` stimmt mit `rlcFree` überein (Test über 4 Perioden). Im Kriechfall ist das Problem steif: Schrittweite h ≤ L/(80 R).
