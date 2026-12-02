# ADR 0004: Lehrermodus ohne Server

- Status: vorgeschlagen · Datum: 2026-12-02

## Entscheidung

Aufgabenvorgaben (Modul, Szene, Werte, Seed, Lösungen sichtbar ja/nein) werden als kompakter URL-Parameter kodiert und als Link + QR-Code (offline erzeugt) geteilt. Der Lehrermodus ist ein lokaler Schalter, optional mit PIN in `localStorage`, ausdrücklich ohne Sicherheitsanspruch.

## Konsequenzen

- DSGVO-konform, keine Konten, funktioniert offline.
  − Schüler können eine URL manipulieren und so Lösungen einblenden. Für Übungen ist das vertretbar, für Prüfungen ist die App nicht gedacht.
