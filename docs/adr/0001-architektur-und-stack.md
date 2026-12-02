# ADR 0001: Stack und Schichtenarchitektur

- Status: vorgeschlagen · Datum: 2026-12-02

## Kontext

Die App muss offline im Schul-WLAN laufen, auf iPad, Chromebook und Windows installierbar sein und darf keine personenbezogenen Daten verarbeiten. Die Physik muss unabhängig von der Oberfläche testbar sein.

## Entscheidung

Vite + React 18 + TypeScript (strict), Zustand, Framer Motion, KaTeX, uPlot, vite-plugin-pwa (Workbox). Schichten: `engine` (UI-frei) → `ui`/`circuit-view`/`charts`/`content`/`store` → `modules` → `app`. Die Grenzen werden per ESLint `no-restricted-imports` erzwungen.

## Konsequenzen

- Die Engine ist für sich mit Vitest testbar (Coverage-Ziel 90 %).
- Statisches Hosting auf GitHub Pages genügt.
  − Kein Server, also kein Austausch zwischen Geräten. Lehrer-Vorgaben werden per URL/QR-Code übertragen (ADR 0004).
