# ADR 0003: Parametrierbare Szenen statt freiem Schaltungseditor

- Status: angenommen · Datum: 2026-12-02

## Kontext

Ein freier Editor (Bauteile beliebig stecken) wäre aufwendig, am iPad schwer zu bedienen und lenkt vom Lernziel ab.

## Entscheidung

Jedes Modul definiert Szenen: Netzliste + Schaltplan-Layout + Breadboard-Layout + Parameter (z. B. Anzahl der Widerstände 2–6, Werte aus E12/E24). Interaktiv sind Parameter, Schalter, Drahtbrücken (ziehen/stecken für die Strommessung) und die Messleitungen des Multimeters.

## Konsequenzen

- Schaltplan und Breadboard sind garantiert synchron und sauber gelayoutet.
  − Kein freies Bauen; ein „Sandkasten“ ist als späteres Feature (v1.2) vorgesehen.
