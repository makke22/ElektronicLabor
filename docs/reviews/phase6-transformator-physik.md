# Physik-Review Phase 6 – Modul „Transformator“

- **Branch:** `feat/transformator`, Commits `65a8d09` (Engine, Schaltzeichen) und `a19471c` (Modul). Hinweis: Der lokale `main` ist veraltet. `git diff main --stat` zeigt deshalb auch den schon gemergten Superkondensator-Teil 2 (#32) und die Lizenzänderung (#33). Geprüft habe ich nur die Transformator-Dateien.
- **Prüfer:** physics-reviewer (unabhängig, kein Code geändert)
- **Datum:** 9. Dezember 2026
- **Ergebnis:** **Nicht freigegeben – 1 blockierend, 7 sollte, 10 kann.** Die Engine rechnet richtig. Alle 60 nachgerechneten Betriebsfälle des Versuchs (5 Windungspaare × 6 Lasten × 2 Spannungen, realistisch) stimmen mit meiner eigenen Herleitung auf Rundungsgenauigkeit überein. Vorzeichen, Punktkonvention und Phasenlage stimmen. Die ideale Übersetzung ist exakt. Alle Übungslösungen sind richtig. Blockierend ist allein die Anzeige im Versuch „Gleichspannung, Ideal“: Dort stehen U₁ = 3,00 V, I₁ = 3 000 000 A und P₁ = 9 MW, und ein Forscherauftrag schickt die Schüler genau dorthin. Die übrigen Auflagen betreffen das Amperemeter-Modell, Gültigkeitsgrenzen der Formeln in den Texten, eine Toleranz und einige Formulierungen.
- **Tests:** `npx vitest run src/engine/ac src/modules/transformer src/content`: 11 Dateien, 642 Tests grün. Eigene Rechnungen als Wegwerftest mit eigener Vitest-Konfiguration und Node-Skripten im Scratchpad (`review.test.ts`, `pv.mjs`, `eta.mjs`), nicht Teil des Branches. `grep -rniE "\bDIN\b|\bVDE\b" src e2e docs/engine-api.md`: kein Treffer.

## 1 Nachrechnung

### 1.1 Engine `solveAC`, Fall `transformer`

Eigene Herleitung, ohne in den Solver zu schauen: gekoppelte Spulen mit Punkt an p1 und s1. Maschengleichungen primär u_w1 = jωL₁·i₁ − jωM·i₂ und sekundär u_w2 = jωM·i₁ − jωL₂·i₂ = (R₂ + R_A2 + R_L)·i₂, mit i₂ aus dem Punkt heraus. Dazu L₂ = L₁·(N₂/N₁)² und M = k·√(L₁L₂). R_Fe liegt parallel zur Wicklung hinter R₁, R₁ und das Amperemeter A₁ liegen in Reihe. Daraus folgt die Eingangsimpedanz Z_w = jωL₁ + (ωM)²/(jωL₂ + Z_s). Ideal gilt u₁ = ü·u₂ und N₁·i₁ + N₂·i₂ = 0 (i₂ in den Punkt hinein).

| Prüfung                                                                                                                                                                  | Ergebnis                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MNA-Stempel (`solve.ts:194–220`): Zeile r1 `φx − φp2 − jωL₁·i_a − jωM·i_b = 0`, Zeile r2 entsprechend mit L₂. Ideal: `φx − φp2 − ü(φy − φs2) = 0`, `N₁·i_a + N₂·i_b = 0` | entspricht meiner Herleitung ✔                                                                                                                                                                          |
| R₁/R₂ über innere Knoten `#x`/`#y`, R_Fe zwischen `#x` und p2, also hinter R₁                                                                                            | wie im Ersatzschaltbild verlangt ✔                                                                                                                                                                      |
| Ausgabe `T` = Strom in p1 (Wicklung + R_Fe), `T.2` = Strom aus s1 heraus                                                                                                 | ✔, Test `transformer.test.ts:72`                                                                                                                                                                        |
| Versuch realistisch, 60 Fälle (N₁:N₂ ∈ {500:250, 250:1000, 250:500, 1000:250, 500:500}, R_L ∈ {offen, 10, 22, 47, 100, 470 Ω}, U ∈ {6, 12 V})                            | U₂, I₁, I₂, P₁, P₂, η identisch mit meiner Rechnung (≤ 10⁻⁴) ✔                                                                                                                                          |
| Ideal 500:250, 6 V, 10 Ω                                                                                                                                                 | U₂ = 3,000 V, I₂ = 300,0 mA, I₁ = 150,0 mA, P₁ = P₂ = 0,900 W, φ = 0 ✔                                                                                                                                  |
| Ideal 250:1000, 6 V, Leerlauf                                                                                                                                            | U₂ = 24,000 V ✔                                                                                                                                                                                         |
| Vertauschte Sekundärwicklung                                                                                                                                             | u₂ = −10 V, also 180° ✔                                                                                                                                                                                 |
| Phasenlage realistisch                                                                                                                                                   | Leerlauf: u₂ eilt u₁ um +1,1° vor (R₁ vor einer induktiven Wicklung), richtig. Mit ohmscher Last eilt u₂ nach (−7,7° bei 500:250/10 Ω, −44,5° bei 250:1000/10 Ω), richtig wegen der Streuinduktivität ✔ |
| Leistung `P = Re(U·I*)` mit Effektivwertzeigern (`experiment.ts:44–45`)                                                                                                  | richtige Wirkleistungsdefinition ✔. P₁ an den Trafoklemmen (hinter A₁), P₂ an der Last (hinter A₂), siehe Befund 2                                                                                      |
| Gleichstrom/Transient: `expandTransformers` ersetzt die Wicklungen durch R₁ und R₂, ohne Angabe durch R_ON (`resistor` mit R = 0 → R_ON, `mna/solve.ts:136`)             | physikalisch richtig (dΦ/dt = 0) ✔                                                                                                                                                                      |
| Analytische Referenz `analytic/transformer.ts` (Eingangsimpedanz, kein MNA)                                                                                              | eigenständig gegenüber dem Solver, Formeln richtig ✔ (Kleinigkeit: Befund 18)                                                                                                                           |

### 1.2 Modellwerte `devices/transformer.ts`

| Größe                                             | 250 Wdg   | 500 Wdg   | 1000 Wdg   | Bewertung                                                                                                                                            |
| ------------------------------------------------- | --------- | --------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| R_Cu                                              | 0,6 Ω     | 2,5 Ω     | 9,5 Ω      | passt zu üblichen Schul-Wechselspulen ✔                                                                                                              |
| L = A_L·N² (A_L = 1,6 µH)                         | 0,10 H    | 0,40 H    | 1,60 H     | μ_eff ≈ 240 bei l ≈ 0,3 m und A ≈ 16 cm², plausibel für einen U-I-Kern mit Stoßfuge ✔                                                                |
| X_L bei 50 Hz                                     | 31,4 Ω    | 126 Ω     | 503 Ω      | ✔                                                                                                                                                    |
| R_Fe = 1,2·10⁻³ Ω·N²                              | 75 Ω      | 300 Ω     | 1,2 kΩ     | Skalierung mit N² richtig (gleiche Induktion → gleiche Verluste). Absolutwert eher klein: cos φ₀ = 0,39, P_Fe = 1,9 W bei 12 V an 250 Wdg → Befund 9 |
| k = 0,97                                          |           |           |            | Spulen auf getrennten Schenkeln: plausibel ✔. Leerlauf U₂/U₁ = 0,959·N₂/N₁                                                                           |
| Leerlaufstrom 6 V (realistisch)                   | 203 mA    | 51 mA     | 13 mA      | plausibel ✔                                                                                                                                          |
| Gleichstrom 6 V/12 V (realistisch, mit A₁ 0,83 Ω) | 4,2/8,4 A | 1,8/3,6 A | 0,58/1,2 A | „einige Ampere“ ✔, aber siehe Befunde 2 und 16                                                                                                       |

### 1.3 Übungsvorlagen

Je Vorlage elf Seeds nachgerechnet, dazu die Referenzlösungen in `src/content/__review__/aufgaben.test.ts:227–244` (unabhängiger Schülerweg) ✔.

| Vorlage                    | Formel                                                   | Ergebnis                                                                                                             |
| -------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `transformer-spannung`     | U₂ = U₁·N₂/N₁ (z. B. 2300/48 → 4,80 V; 920/120 → 30,0 V) | ✔. Auch mit ü auf 3 Stellen gerundet innerhalb ±2 %                                                                  |
| `transformer-strom`        | P = U₂·I₂, I₁ = P/U₁ (z. B. 24 V · 2 A = 48 W, 0,209 A)  | ✔ (Formulierung: Befund 11)                                                                                          |
| `transformer-last`         | U₂ = U₁·N₂/N₁, I₂ = U₂/R_L, I₁ = I₂·N₂/N₁, I₁ ≤ 3 A      | ✔ (Realitätsnähe: Befund 17)                                                                                         |
| `transformer-typenschild`  | I = S/U, I₂ ≤ 10 A (z. B. 63 VA/24 V → 2,63 A, 0,274 A)  | ✔                                                                                                                    |
| `transformer-wirkungsgrad` | P₂ = U₂²/R_L, P_V = P₁ − P₂, η = P₂/P₁                   | Erwartungswerte ✔. η liegt nach dem Runden von P₁ auf 3 Stellen zwischen 79,9 und 90,1 %. Toleranz von P_V: Befund 5 |

## 2 Befunde

### Blockierend

**1 – Gleichspannung im Idealmodell: unsinnige Messwerte U₁ = 3,00 V, I₁ = 3 000 000 A, P₁ = 9 MW.**
`src/modules/transformer/experiment.ts:50–58`, Anzeige `src/modules/transformer/TransformerDiscover.tsx:69–74, 108–133`. Bei `ac = false` und `realistic = false` liegen ideale Quelle, A₁ (R_ON) und Wicklung (R_ON) in Reihe. Der Solver meldet richtig `short-circuit`, aber `readTrafo` gibt die R_ON-Zahlen trotzdem zurück. Ich habe 6 V/500 Wdg nachgerechnet: U₁ = 2,9999999999998 V (die Quellenspannung teilt sich auf die beiden R_ON auf), I₁ = 3,0·10⁶ A. Bei 12 V sind es 6,0·10⁶ A. Die Badges zeigen „3,00 V“, „3000000,00 A“ und „9000000,00 W“. Der Forscherauftrag `gleich` (`src/content/modules/transformer.ts:171`) verlangt ausdrücklich „zuerst im Modell **Ideal**“. Der Schüler liest also eine halbierte Klemmenspannung und Megaampere ab, und das Callout „Kurzschluss“ erklärt keinen der Werte.
_Vorschlag:_ Ist `r.short` gesetzt, nicht die R_ON-Werte zeigen. Stattdessen U₁, I₁ und P₁ als „—“ bzw. I₁ als „sehr groß (Kurzschluss)“ ausgeben, mit dem Sprechtext „Kurzschluss, Strom nicht begrenzt“. U₂ = 0 V und I₂ = 0 A bleiben. Callout ergänzen: „Ein echtes Netzgerät geht in die Strombegrenzung oder schaltet ab.“ Komponententest: `Gleich` + `Ideal` → kein Badge mit mehr als 1000 A und keine 3,00 V bei 6 V. Alternative: Das Netzgerät auch im Idealmodell mit Strombegrenzung modellieren (vgl. `PSU_CURRENT_LIMIT` im Superkondensator) und dann U₁ ≈ 0 V und I₁ = Grenzstrom anzeigen.

### Sollte

**2 – Amperemeter im 10-A-Bereich mit dem Innenwiderstand des mA-Bereichs (0,83 Ω).**
`src/circuit-view/transformerScene.ts:93–102` (`mode: 'A_DC_10A'`, `shunt: AMMETER_SHUNT_REAL`). Die Konstante ist in `src/engine/devices/supercap.ts:33–34` dokumentiert als „Innenwiderstand des Amperemeters im **mA-Bereich**“. Ein 10-A-Shunt hat einschließlich Messleitungen etwa 0,02–0,05 Ω. Mit 0,83 Ω in Primär- und Sekundärkreis entstehen bei kleinen Lasten verfälschte Werte. Bei 500:250, 6 V, 10 Ω sinkt U₂ auf 2,33 V statt auf 2,54 V. η fällt auf 70,0 % statt 75,7 %. Allein A₂ verbraucht 45 mW, und weil V₂ hinter A₂ an der Last misst, landet das in den „Trafoverlusten“ P₁ − P₂. Auch der Gleichstrom 6 V/(2,5 + 0,83) Ω = 1,80 A wird zu einem Viertel vom Messgerät bestimmt, obwohl Callout (`TransformerDiscover.tsx:150`) und Text sagen, „nur der Kupferwiderstand“ begrenze ihn.
_Vorschlag:_ Eine eigene Konstante `AMMETER_SHUNT_10A ≈ 0,03 Ω` (Kommentar: Shunt + Leitungen) im 10-A-Bereich verwenden, den Hinweis `TransformerDiscover.tsx:212–213` anpassen und den Test `experiment.test.ts:269, 284` nachziehen. Wer 0,83 Ω behalten will, muss den mA-Bereich (`A_DC_mA`) einstellen. Dann übersteigen aber Ströme bis 8 A den Bereich. Und Befund 13 bekommt dann den Zusatz „und am Amperemeter“.

**3 – ü = U₁/U₂ und I₁/I₂ = 1/ü ohne Gültigkeitsgrenze. Der Realmodus zeigt etwas anderes.**
`src/content/modules/transformer.ts:63–68` („Die Spannungen verhalten sich deshalb wie die Windungszahlen“), `:86–99`, Glossar `src/content/glossary.ts:418–423` (`ü = U₁/U₂ = N₁/N₂`). Im Realmodus misst der Schüler bei 500:250 im Leerlauf U₁/U₂ = 2,09. Mit 10 Ω ist I₁/I₂ = 0,62 statt 0,50. Das Badge „ü = 2,00“ (`TransformerDiscover.tsx:122–127`) wird aus den Windungszahlen gebildet. Die Stromformel steht zwar unter „Ein idealer Trafo …“. Die Spannungsformel steht aber ohne Einschränkung da, und der Forscherauftrag `last` (`:165–167`) nennt „doppelt so groß“ ohne den Zusatz „ideal“.
_Vorschlag:_ Nach der Formel `:66–69` ergänzen: „Genau gilt das beim idealen Trafo. Beim echten Trafo gilt es im Leerlauf sehr gut, unter Last ist U₂ etwas kleiner.“ Nach der Stromformel: „Beim echten Trafo ist I₁ etwas größer, weil zusätzlich der Leerlaufstrom fließt. Bei Nennlast fällt das kaum ins Gewicht.“ Glossar: „$\ddot{u} = N_1/N_2$. Beim idealen Trafo gilt auch $\ddot{u} = U_1/U_2 = I_2/I_1$.“ Forscherauftrag `last`: „… schließ im Modell **Ideal** $R_\text{L}$ = 10 Ω an“.

**4 – „Warum nur mit Wechselspannung?“: Was den Strom bei Wechselspannung begrenzt, fehlt.**
`src/content/modules/transformer.ts:44–49`. Der Text erklärt, dass bei Gleichspannung „nur noch der kleine Kupferwiderstand“ begrenzt. Er sagt aber nicht, was im Normalbetrieb begrenzt: der induktive Blindwiderstand der Primärwicklung. Dieses Wissen haben die Schüler aus dem Modul Spule, und es erklärt den Leerlaufstrom (Befund 3) und die Kurzschlussgefahr bei Gleichspannung (Faktor X_L/R_Cu ≈ 50 bei 500 Wdg).
_Vorschlag:_ Nach dem zweiten Absatz einfügen: „Bei Wechselspannung bremst die Selbstinduktion der Primärwicklung den Strom: Ihr Blindwiderstand $X_\text{L} = 2\pi f L$ ist viel größer als der Kupferwiderstand. Bei Gleichspannung fällt diese Bremse weg.“

**5 – `transformer-wirkungsgrad`: ±2 % auf P_V sind zu eng, wenn der Schüler P₂ rundet.**
`src/content/modules/transformer.ts:344–366`. P_V = P₁ − P₂ ist eine kleine Differenz (10–20 % von P₁), deshalb vergrößert sich jeder Rundungsfehler in P₂ fünf- bis zehnfach. Ich habe alle 220 Kombinationen durchgerechnet. Rundet der Schüler P₂ auf 3 gültige Stellen (Projektstandard), werden 10 richtige Lösungen abgewiesen. Schlimmster Fall: 24 V, 47 Ω, P₁ = 13,6 W. P₂ = 12,255… W → 12,3 W → P_V = 1,30 W statt 1,345 W, das sind −3,3 %. Mit 2 Nachkommastellen bleiben alle innerhalb von 1,2 %.
_Vorschlag:_ Toleranz für `Pv` an P₁ messen (|ΔP_V| ≤ 0,02·P₁, oder `tolerance: 0.05` für diese Lücke). Oder nur Werte zulassen, bei denen P₂ mit 3 Stellen exakt ist (U₂²/R_L ganzzahlig bzw. eine Nachkommastelle). Im Hinweis ergänzen: „Rechne mit dem ungerundeten $P_2$ weiter.“

**6 – Sprechtext des Oszilloskops: „Beide Kurven sind in Phase“ auch bei 44,5° Nacheilung.**
`src/modules/transformer/TransformerDiscover.tsx:96`. Unterschieden wird nur zwischen |φ| > 3 rad („gegenphasig“) und sonst „in Phase“. Im Realmodus kommen deutliche Verschiebungen vor: −24,5° bei 250:500/10 Ω, −44,5° bei 250:1000/10 Ω. Sehende Schüler erkennen sie auf dem Schirm, die Ansage widerspricht ihnen.
_Vorschlag:_ Bis |φ| ≤ 3° „in Phase“, sonst „u 2 eilt u 1 um etwa N Grad nach“ bzw. „vor“, und nahe 180° „gegenphasig“.

**7 – SELV als „Schutzkleinspannung“ und fehlender Normbezug.**
`src/content/modules/transformer.ts:137`. „Schutzkleinspannung“ ist der alte, nicht mehr gültige deutsche Begriff. Die deutsche Fassung von IEC 60364-4-41 (in Italien CEI 64-8/4, Abschnitt 414: „bassissima tensione di sicurezza“) spricht von **Sicherheitskleinspannung (SELV)**. Außerdem reicht der Trafo allein nicht: SELV verlangt zusätzlich einen ungeerdeten Stromkreis, der sicher von anderen getrennt ist.
_Vorschlag:_ „… Damit lassen sich Stromkreise mit Sicherheitskleinspannung (SELV, CEI 64-8) versorgen. Der SELV-Stromkreis selbst wird nicht geerdet.“ Glossar `glossary.ts:460–465` um „Grundlage für SELV“ ergänzen und optional einen Eintrag „Sicherheitskleinspannung (SELV) – bassissima tensione di sicurezza“ anlegen.

**8 – `docs/engine-api.md` beschreibt den Transformator nicht.**
Der Engine-Vertrag erwähnt weder `Transformer` (Felder, Punktkonvention p1/s1, Standardwerte) noch die Ergebnis-Ids `id` und `id + '.2'` mit ihren Richtungen. Auch fehlt, dass `solveDC`/`solveTransient` die Wicklungen über `expandTransformers` als getrennte Widerstände behandeln (keine Übertragung, auch nicht beim Ein- und Ausschalten in der Zeitrechnung) und dass `transformerAC` als Referenz bereitsteht. Die Doku-Kommentare in `model/types.ts:116–125` und `ac/solve.ts:14–17` sind richtig und könnten fast wörtlich übernommen werden.
_Vorschlag:_ Abschnitt „Transformator“ unter „Wechselstrom (Zeigerrechnung)“ mit diesen Punkten. Ausdrücklich festhalten: In `solveTransient` gibt es keine Kopplung, der Einschaltstromstoß und die Induktion beim Abschalten werden nicht abgebildet.

### Kann

**9 – R_Fe eher zu klein. Der Wirkungsgrad bei kleiner Last ist dadurch sehr niedrig.**
`src/engine/devices/transformer.ts:46` (`rhoFe: 1.2e-3`). Mit R_Fe/X_L = 2,4 ist cos φ₀ = 0,39. Kleine Kerne haben eher 0,1–0,25, und ein Kern mit Stoßfuge, also mehr Magnetisierungsstrom, eher noch weniger. Bei 500:250 und 6 V ergibt das η = 70 % (10 Ω), 39 % (100 Ω) und 12 % (470 Ω). Der Erklärtext nennt dagegen „80 bis 90 %“ (`transformer.ts:127`). Mit ρ_Fe = 4·10⁻³ Ω (cos φ₀ ≈ 0,13) und dem korrigierten Amperemeter (Befund 2) wären es 84 %, 66 % und 30 %. Das passt besser und zeigt immer noch, dass Eisenverluste bei kleiner Last dominieren.
_Vorschlag:_ ρ_Fe auf etwa 4·10⁻³ Ω anheben (Test `experiment.test.ts:273` anpassen). Text `:127` ergänzen: „… bei Nennlast. Bei kleiner Last ist η viel kleiner, weil die Eisenverluste gleich bleiben.“

**10 – „Deshalb ist die Leerlaufspannung auf dem Typenschild höher als die Nennspannung.“**
`src/content/modules/transformer.ts:117`. Auf dem Typenschild steht in der Regel nur die Nennspannung (bei Nennlast). Die Leerlaufspannung misst man, sie steht meist nicht dort. Der Satz lässt sich auch so lesen, als stünden beide auf dem Schild.
_Vorschlag:_ „Unter Last sinkt $U_2$ etwas. Die Spannung auf dem Typenschild gilt bei Nennlast. Im Leerlauf misst du deshalb etwas mehr.“

**11 – `transformer-strom`/`-typenschild`: Leistung in W nur bei ohmschem Verbraucher. Nennströme vereinfacht.**
`src/content/modules/transformer.ts:239`. „Welche Leistung wird übertragen“ mit der Einheit W stimmt nur bei ohmscher Last (sonst ist U₂·I₂ eine Scheinleistung in VA, was die nächste Aufgabe gerade einführt). In `:327` ist „S gilt für beide Seiten“ beim idealen Trafo richtig. Der echte primäre Nennstrom ist wegen der Verluste etwas größer.
_Vorschlag:_ Prompt: „Ein ohmscher Verbraucher (z. B. eine Halogenlampe) nimmt … auf.“ Hinweis `:327` ergänzen: „(Verluste vernachlässigt)“.

**12 – Warnschwelle 24 V~ gegenüber „Kleinspannung bis 50 V~“.**
`src/modules/transformer/TransformerDiscover.tsx:263–268` und Forscherauftrag `hoch` (`transformer.ts:161`: „Ein Trafo kann also auch gefährliche Spannungen erzeugen“). Der Abschnitt Sicherheit nennt 50 V~ als Grenze der Kleinspannung. Ohne Erklärung wirken 24 V als Gefahrengrenze widersprüchlich.
_Vorschlag:_ Callout: „Auf der Sekundärseite liegen 24 V~ oder mehr. Über 25 V~ ist Berühren bei nasser Haut oder in feuchten Räumen nicht mehr sicher, über 50 V~ endet die Kleinspannung. Mit 12 V und 250 : 1000 entstehen schon 48 V~.“

**13 – Ursachen für den Spannungsfall unter Last und „etwas“.**
`src/content/modules/transformer.ts:117` („sinkt etwas“) und `:179` („an den Wicklungswiderständen und an der Streuung“). Im Realmodus sinkt U₂ bei 500:250/10 Ω um 19 %, bei 250:1000/10 Ω von 22,8 V auf 4,4 V. Das liegt an den Laborspulen und an der Last, die weit unter dem angepassten Wert liegt, und ist richtig gerechnet. Das Wort „etwas“ passt dazu aber nicht.
_Vorschlag:_ Beobachtung `:179`: „Unter Last sinkt $U_2$ deutlich, weil an den Wicklungswiderständen und an der Streuung Spannung abfällt. Je kleiner $R_\text{L}$, desto stärker.“ (Bei unverändertem Amperemeter: „… und am Amperemeter“.)

**14 – Glossar: „Primärwicklung“ mit Formelzeichen N₁ und „Leerlauf: es fließt kein Strom“.**
`src/content/glossary.ts:425–437`: N₁ ist die Windungszahl und nicht das Formelzeichen der Wicklung. `:193–196`: Beim Transformator fließt im Leerlauf ein Primärstrom (Leerlaufstrom), der Eintrag widerspricht so dem Erklärtext `:116`.
_Vorschlag:_ Bei den Wicklungen `symbol` entfernen und in die Notiz schreiben: „Windungszahl $N_1$“. Leerlauf: „Keine Last angeschlossen, es fließt kein Laststrom. (Beim Trafo fließt primär trotzdem ein kleiner Leerlaufstrom.)“

**15 – Schaltzeichen: zwei Kernstriche.**
`src/circuit-view/symbols/Symbols.tsx` (`TransformerSymbol`) und Text `transformer.ts:28` („dazwischen zwei Striche für den Kern“). CEI EN 60617 kennzeichnet einen magnetischen Kern mit **einem** Strich (Spule mit Kern, 04-03-03). Der Transformator in Form 2 (06-09-02) übernimmt diese Kennzeichnung. Zwei Striche sind in Lehrbüchern verbreitet. Bitte gegen das Normblatt prüfen, das an der Schule verwendet wird.
_Vorschlag:_ Falls die Norm einen Strich zeigt, Symbol und Text auf „ein Strich für den Eisenkern“ ändern. Sonst die Quelle im Kommentar nennen (Symbolnummer).

**16 – Gleichspannung realistisch: Netzgerät ohne Strombegrenzung.**
`src/modules/transformer/TransformerDiscover.tsx:150`, `transformer.ts:173`. Bei 12 V an der 250er-Spule fließen 8,4 A. Ein Labornetzgerät begrenzt meist bei 3–5 A. Das ist didaktisch gewollt („Die Wicklung wird heiß“), aber ein echtes Gerät zeigt dann die Strombegrenzung an.
_Vorschlag:_ Optional Strombegrenzung (z. B. 5 A) und im Callout: „Das Netzgerät geht in die Strombegrenzung.“ Mindestens den Callout-Text bei Befund 2 nachziehen.

**17 – `transformer-last`: Aufwärts 1 : 4 mit kleinen R_L am „Versuchstrafo“.**
`src/content/modules/transformer.ts:262–283`. Der Prompt nennt ausdrücklich den Versuchstrafo, gerechnet wird ideal (steht im Prompt, also richtig). Kombinationen wie 250:500, 6 V, 10 Ω (ideal U₂ = 12 V, I₁ = 2,4 A) ergeben am Versuchstrafo realistisch nur 5,7 V. Wer die Aufgabe im Entdecken-Modus mit „Realistisch“ nachstellt, findet seine Lösung nicht wieder. Seed 1234 erzeugt außerdem 32 V~ sekundär.
_Vorschlag:_ Bedingung `I₁ ≤ 1 A` statt 3 A und `U₂ ≤ 24 V`. Oder im Prompt „idealer Versuchstrafo“ und ein Satz in der Lösung: „Am echten Versuchstrafo misst du weniger, besonders bei kleinem $R_\text{L}$.“

**18 – Kleinigkeiten in `analytic/transformer.ts`.**
`:134–136`: Die Leerlaufspannung wird über `Math.sqrt(p.L1! * p.L1! * (p.N2 / p.N1) ** 2)` gebildet. Das ist √(L₁L₂), aber neu und unübersichtlich hergeleitet. Klarer wäre es, `M` aus `:113` wiederzuverwenden. `:124`: Idealer Trafo im Leerlauf wirft eine Ausnahme. Das ist dokumentiert, aber die Referenz kann den Fall „ideal, offen, U₂ = U₁/ü“ dann nicht prüfen (der Test `experiment.test.ts:232` deckt ihn ab).
_Vorschlag:_ `M` wiederverwenden. Für den idealen Leerlauf `{ I1: 0 (bzw. U1/RFe), I2: 0, U2: U1/ü }` zurückgeben, statt zu werfen.

## 3 Ohne Befund

- Erklären „Aufbau“: galvanische Trennung, geblechter Kern gegen Wirbelströme, Punktkonvention ✔ (Kernstrich: Befund 15). Alltagsbeispiele 8/12/24 V ✔.
- „Ströme und Leistung“: Leistungsbilanz des idealen Trafos, die Seite mit kleinerer Spannung führt den größeren Strom und hat den dickeren Draht, idealer Leerlauf I₁ = 0, die Last bestimmt den Strom ✔.
- „Der reale Trafo“: Kupferverluste ∝ I², Eisenverluste (Hysterese, Wirbelströme) schon im Leerlauf, Leerlaufstrom magnetisiert, η = P₂/P₁, große Netztransformatoren > 99 % ✔.
- „Sicherheitstransformator“: CEI EN 61558-2-6 ist die richtige Norm (Sicherheitstransformatoren), Ausgang ≤ 50 V~ ✔. Nennleistung in VA als Scheinleistung, I = S/U, 63 VA/24 V = 2,6 A ✔.
- Forscheraufträge `herunter` (3 V), `hoch` (24 V), `last` (150/300 mA, P₁ = P₂), `gleich` (U₂ = 0), `real` (U₂ sinkt, η < 100 %, Leerlaufstrom) stimmen mit der Simulation ✔ (Einschränkungen: Befunde 1, 3, 13).
- Formelzeichen nach CEI EN 60027: ü (`\ddot{u}`), N₁/N₂, U₁/U₂, I₁/I₂, P₁/P₂, P_V, η, S, R_L mit aufrechten Indizes ✔. Effektivwerte groß, Augenblickswerte u₁/u₂ am Oszilloskop klein ✔.
- Glossar Italienisch: trasformatore, rapporto di trasformazione, avvolgimento primario/secondario, nucleo magnetico, rendimento, potenza apparente (VA), trasformatore di sicurezza ✔.
- Oszilloskop: 5 ms/Teil = 2,5 Perioden bei 50 Hz, automatische V/Teil (1-2-5, Spitze ≤ 3,5 Teile), Scheitelwert √2·U ✔.
- Schaltplan: A₁ in Reihe vor V₁ (V₁ direkt an den Trafoklemmen), Sekundärkreis galvanisch getrennt (eigene Knoten s/b/r), Leerlauf als offene Klemmen ✔.
- Validierung: N > 0, 0 < k ≤ 1, R/L/R_Fe ≥ 0 ✔.
- Normen: nur CEI EN 60617, CEI EN 60027, CEI EN 61558-2-6. Keine DIN/VDE im Transformator-Diff ✔.

## Umsetzung

| Nr. | Schwere     | Umsetzung                                                                                                                                                                                                                                                                             |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | blockierend | Netzgerät mit Strombegrenzung 5 A bei Gleichspannung (`LAB_TRANSFORMER.psuLimit`, `readTrafo` skaliert den ohmschen Kreis, neues Feld `limited`). Ideal + Gleich zeigt jetzt I₁ = 5,00 A und U₁ ≈ 0 V; Callout „Kurzschluss“ nennt die Strombegrenzung. Test in `experiment.test.ts`. |
| 2   | sollte      | Eigener Shunt 0,03 Ω für den 10-A-Bereich (`LAB_TRANSFORMER.ammeterShunt`) in `transformerScene.ts`; Hinweistext und Tests angepasst.                                                                                                                                                 |
| 3   | sollte      | Gültigkeit „genau beim idealen Trafo“ nach beiden Formeln, Glossar `ü = N₁/N₂` (ideal auch U₁/U₂ = I₂/I₁), Forscherauftrag `last` im Modell Ideal.                                                                                                                                    |
| 4   | sollte      | Absatz zum Blindwiderstand X_L = 2πfL im Abschnitt „Warum nur mit Wechselspannung?“, auch im Gleichspannungs-Callout.                                                                                                                                                                 |
| 5   | sollte      | Toleranz von P_V = max(2 %, 1 % · P₁ / P_V); Hinweis „Rechne mit dem ungerundeten P₂ weiter.“ Inhaltstests erlauben diese eine Ausnahme.                                                                                                                                              |
| 6   | sollte      | `phaseText`: in Phase (≤ 3°), „u 2 eilt u 1 um etwa N Grad nach/vor“, gegenphasig (> 177°). Test ergänzt.                                                                                                                                                                             |
| 7   | sollte      | „Sicherheitskleinspannung (SELV, CEI 64-8)“, SELV-Stromkreis nicht geerdet; Glossar „Grundlage für SELV“ und neuer Eintrag SELV (bassissima tensione di sicurezza).                                                                                                                   |
| 8   | sollte      | Abschnitt „Transformator“ in `docs/engine-api.md`.                                                                                                                                                                                                                                    |
| 9   | kann        | ρ_Fe = 4·10⁻³ Ω; Text: „bei Nennlast … bei kleiner Last viel kleiner“.                                                                                                                                                                                                                |
| 10  | kann        | Satz zum Typenschild umformuliert.                                                                                                                                                                                                                                                    |
| 11  | kann        | Prompt „ohmscher Verbraucher (z. B. eine Halogenlampe)“, Hinweis „(Verluste vernachlässigt)“.                                                                                                                                                                                         |
| 12  | kann        | Warnung erklärt 25 V~ (nasse Haut, feuchte Räume) und 50 V~; Forscherauftrag `hoch` nennt 48 V bei 12 V.                                                                                                                                                                              |
| 13  | kann        | „sinkt deutlich … je kleiner R_L, desto stärker“.                                                                                                                                                                                                                                     |
| 14  | kann        | Symbol bei den Wicklungen entfernt, Windungszahl in der Notiz; Leerlauf mit Leerlaufstrom.                                                                                                                                                                                            |
| 15  | kann        | Ein Kernstrich wie bei der Spule mit Kern, Text angepasst.                                                                                                                                                                                                                            |
| 16  | kann        | mit Befund 1 umgesetzt (Strombegrenzung auch realistisch, z. B. 12 V an 250 Wdg).                                                                                                                                                                                                     |
| 17  | kann        | `transformer-last`: I₁ ≤ 1 A, U₂ ≤ 24 V, Lösungssatz zum echten Versuchstrafo.                                                                                                                                                                                                        |
| 18  | kann        | M wird wiederverwendet; idealer Leerlauf liefert U₂ = U₁/ü statt einer Ausnahme (neuer Testfall mit R_Fe).                                                                                                                                                                            |
