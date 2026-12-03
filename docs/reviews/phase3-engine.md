# Review Phase 3 – Engine DC (physics-reviewer)

Stand: 2026-12-03, Branch `feat/engine-dc`. Referenztests: `src/engine/__review__/` (dc-grundlagen, multimeter, units), unabhängig hergeleitet, ohne Einsicht in den Engine-Code.

## Ergebnis: **Freigabe erteilt ✔**

| Prüfung                                | Ergebnis                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| `npx vitest run src/engine/__review__` | 3 Dateien, **100/100 grün**                                                          |
| `npm run coverage` (gesamtes Projekt)  | 20 Dateien, 215 Tests grün; Engine 99 % Zeilen, 98,4 % Zweige, Schwelle 90 % erfüllt |
| `npm run lint` / `npm run typecheck`   | grün                                                                                 |
| Toleranz                               | relativer Fehler < 1e-3, exakte Größen < 1e-9                                        |
| Fremdnorm-Suche (siehe unten)          | keine fachlichen Treffer                                                             |

### Verlauf

Erster Lauf: 4 von 86 Tests rot. Ursachen geprüft, **kein Engine-Fehler**:

- 3 Amperemeter-Tests rechneten mit dem alten Vertrag (1 Ω Shunt in allen mA-Bereichen). Neuer Vertrag: 20-mA-Bereich 10 Ω → I = 9 V / 1130 Ω = 7,9646 mA, Anzeige „7.96“ (ohne Messgerät 8,0357 mA, Belastungsfehler −0,88 %). Von Hand nachgerechnet, Tests angepasst.
- 1 Test erwartete `floating-node` bei einem nur einseitig angeschlossenen Widerstand. Physikalisch falsch von mir: Der Knoten hat über das Bauteil einen Pfad zur Masse (φ = 9 V, I = 0). Test korrigiert, der Vertrag stellt das jetzt klar.

Ergänzt nach Vertragsänderung (14 Tests): Shunt-Belastungsfehler je mA-Bereich (200 µA: 90,909 µA „90.9“; 2 mA: 0,90909 mA; 20 mA: 0,990099 mA; 200 mA: 0,999 mA „1.0“), Bürdenspannung, Leistung im Messgerät I²·R_Shunt, Prüfstrom je Ohm-Bereich (1 mA … 100 nA, Messspannung 0,1–1,5 V), „10.00“ MΩ, Leerlaufbegrenzung → OL, Klemmenleistung bei Ri (−U_K·I = −4 W), aufnehmende Stromquelle (+0,11 W), Ausgabe µ = U+00B5.

## Befunde zum Vertrag (`docs/engine-api.md`, `src/engine/model/types.ts`)

| #   | Befund                                                                                         | Bewertung                        |
| --- | ---------------------------------------------------------------------------------------------- | -------------------------------- |
| 1   | Formelzeichen U, I, R, P, U₀, U_K nach CEI EN 60027; SI-Grundeinheiten                         | ✔                                |
| 2   | Verbraucherzählpfeilsystem, Σ P = 0, liefernde Quelle < 0                                      | ✔                                |
| 3   | Kommentar `Solution.branchCurrents` in types.ts stimmt jetzt mit dem Vertrag überein           | ✔ (behoben)                      |
| 4   | Event `fuse-blown` einheitlich mit `fuseId`                                                    | ✔ (behoben)                      |
| 5   | Leistung bei Ri (Klemmenleistung) und Leistung der Stromquelle festgelegt                      | ✔ (behoben)                      |
| 6   | Voltmeter 10 MΩ, Bereiche 200 mV … 600 V, 3½ Stellen, OL                                       | ✔                                |
| 7   | Shunt je mA-Bereich (1 kΩ / 100 Ω / 10 Ω / 1 Ω, Bürdenspannung ≈ 0,2 V bei Vollausschlag)      | ✔ (behoben)                      |
| 8   | Prüfstrom je Ohm-Bereich, Leerlaufspannung max(3 V; 1,5·I·Bereich)                             | ✔ (behoben)                      |
| 9   | Normbezüge CEI EN 61010-1, CEI EN 61010-2-033 (CAT), CEI EN 60127; Formelzeichen I_N in der UI | ✔ (ergänzt)                      |
| 10  | Sicherung löst sofort bei Betrag(I) > I_N aus: als didaktische Vereinfachung dokumentiert      | ✔ (Hinweis bleibt für Lerntexte) |
| 11  | E12/E24 nach CEI EN 60063, µ-Ausgabe U+00B5, Parser akzeptiert µ/μ/u                           | ✔                                |

Offen für spätere Phasen (kein Hindernis für den Merge): Lerntexte in `src/content` zum Multimeter sollen Bürdenspannung, Belastungsfehler des Voltmeters und die vereinfachte Sicherung erklären.

## Fremdnorm-Suche

Suche case-insensitiv nach den Wortgrenzen-Mustern für die beiden deutschen Normenreihen (ohne node_modules, dist, .git, coverage): Alle Treffer liegen in Regeltexten, die diese Bezeichnungen **verbieten** (CLAUDE.md, `.claude/agents/*.md`, PR-Vorlage, `.github/bootstrap/project.json`). Keine fachlichen Normbezüge im Code, in Kommentaren oder in `docs/engine-api.md`. ✔
