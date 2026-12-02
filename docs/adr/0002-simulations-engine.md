# ADR 0002: Simulations-Engine (MNA, Transient, LED, Trafo)

- Status: vorgeschlagen · Datum: 2026-12-02

## Entscheidung

- DC: Modifizierte Knotenpotentialanalyse, dichte LU-Zerlegung mit Teilpivotisierung.
- Transient: Begleitmodelle (companion models). Trapezregel als Standard; direkt nach Schaltereignissen zwei Schritte Euler rückwärts, damit es nicht numerisch schwingt.
- LED: Shockley-Diode mit Newton-Raphson und Spannungsbegrenzung, Parameter pro Farbe so angepasst, dass U_F bei 20 mA 1,8 / 2,1 / 3,0 V beträgt. Durchbrennen ab I > I_max (Standard 30 mA) als Ereignis.
- AC: komplexe MNA für Resonanzkurven.
- Idealer Trafo: MNA-Stempel mit zwei Zusatzgleichungen; Wirkungsgrad optional über einen Ersatz-Verlustwiderstand.
- Multimeter: Voltmeter 10 MΩ, Amperemeter 0,1 Ω + Sicherung, Ohmmeter = 1-mA-Quelle mit Fremdspannungserkennung.

## Begründung

Schulschaltungen haben < 50 Knoten, dichte Matrizen sind schnell genug und leicht nachvollziehbar. RK4 scheidet aus, weil die Integration mit MNA-Begleitmodellen direkt in die Netzwerkgleichungen eingeht und so auch steife Fälle stabil bleiben.

## Validierung

Jede Funktion wird gegen analytische Lösungen getestet (Abweichung < 0,1 %). Der `physics-reviewer` schreibt eigene, unabhängige Referenztests.
