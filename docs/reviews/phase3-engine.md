# Review Phase 3 – Engine DC (physics-reviewer)

Stand: 2026-12-03, Branch `feat/engine-dc`. Referenztests: `src/engine/__review__/` (dc-grundlagen, multimeter, units).

## Ergebnis der Referenztests

`src/engine/index.ts` fehlt noch → Tests nicht lauffähig (3 Dateien, Import schlägt fehl). Tests sind typgeprüft (gegen Stub mit den Signaturen aus `docs/engine-api.md`), ESLint und Prettier sauber. **Freigabe: offen.**

## Befunde zum Vertrag (`docs/engine-api.md`, `src/engine/model/types.ts`)

| #   | Befund                                                                                                                                                                                                                                                                               | Bewertung         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| 1   | Formelzeichen U, I, R, P; Leerlaufspannung U₀, Klemmenspannung U_K; SI-Grundeinheiten                                                                                                                                                                                                | ✔                 |
| 2   | Verbraucherzählpfeilsystem, Σ P = 0, Quelle liefert < 0                                                                                                                                                                                                                              | ✔                 |
| 3   | Kommentar zu `Solution.branchCurrents` in types.ts („von pos durch die Quelle nach neg“) widerspricht dem Vertrag („in der Quelle von neg nach pos“). Vertrag ist physikalisch richtig, Kommentar korrigieren.                                                                       | ✘                 |
| 4   | Event `fuse-blown` hat Feld `fuseId`, Vertrag spricht von `id` = `${meterId}:fuse`. Feldnamen vereinheitlichen.                                                                                                                                                                      | ✘ (klein)         |
| 5   | Leistung einer Quelle mit Ri: nicht festgelegt, ob Verlust I²·Ri in `power[quelle]` steckt. Wegen Σ P = 0 muss er dort stehen (P = −U_K·I). Bitte im Vertrag ergänzen.                                                                                                               | ✘ (Lücke)         |
| 6   | Leistung der Stromquelle: Spannungsbezug nicht genannt. Vorschlag: P = (φ(from) − φ(to))·I.                                                                                                                                                                                          | ✘ (Lücke)         |
| 7   | Multimeter V_DC 10 MΩ, Bereiche 200 mV…600 V, 3½ Stellen (±1999 Digits), OL                                                                                                                                                                                                          | ✔ realistisch     |
| 8   | A_DC_mA: ein Shunt 1 Ω für alle Bereiche (200 µA…200 mA). Reale Geräte schalten Shunts je Bereich (≈ 1 kΩ / 100 Ω / 10 Ω / 1 Ω, Bürdenspannung ≈ 200 mV bei Vollausschlag). Didaktisch vertretbar, aber Bürdenspannung im 200-µA-Bereich unrealistisch klein.                        | ✘ (Plausibilität) |
| 9   | OHM: 1 µA für alle Bereiche ≥ 20 kΩ ergibt 20 mV (20 kΩ) bis 20 V (20 MΩ) Messspannung bei Vollausschlag – widerspricht „Leerlaufspannung begrenzt“. Vorschlag: Prüfstrom je Dekade (1 mA, 1 mA, 100 µA, 10 µA, 1 µA, 100 nA) → 0,2 V/2 V Vollausschlag.                             | ✘ (Plausibilität) |
| 10  | Messgerätesicherung: Normbezug für Feinsicherungen (CEI EN 60127) und CAT-Kategorie nach CEI EN 61010-2-033 fehlen im Vertrag. Auslösen genau bei Betrag(I) > I_N ist eine didaktische Vereinfachung (reale Sicherungen halten kurzzeitig ein Vielfaches aus). Im Lerntext erwähnen. | Hinweis           |
| 11  | Dezimalpunkt in der Anzeige (wie reale Geräte) vs. Dezimalkomma in `formatQuantity` – bewusst so, im UI erklären. Anzeigeformat für Werte < 1 (z. B. „0.804“ oder „.804“) und Einheit im 2-kΩ-Bereich (Ω oder kΩ) nicht festgelegt.                                                  | Hinweis           |
| 12  | `µ`: Vertrag legt nicht fest, ob U+00B5 oder U+03BC. Parser sollte beide akzeptieren; Ausgabe einheitlich festlegen.                                                                                                                                                                 | Hinweis           |
| 13  | E12/E24 nach CEI EN 60063                                                                                                                                                                                                                                                            | ✔                 |
| 14  | Bezeichner `Irated` im Code ok; im UI Formelzeichen I_N (Nennstrom) verwenden.                                                                                                                                                                                                       | Hinweis           |

## DIN/VDE-Suche

`grep -rniE "\bDIN\b|\bVDE\b"` (ohne node_modules, dist, .git): 19 Treffer, alle in Regeltexten, die DIN/VDE **verbieten** (CLAUDE.md, `.claude/agents/*.md`, PR-Vorlage, `.github/bootstrap/project.json`). Keine fachlichen Normbezüge auf DIN/VDE. ✔ (Meta-Treffer)
