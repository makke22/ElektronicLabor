# Changelog

Alle wichtigen Änderungen an ElektroLab. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Projektplan, Architekturentscheidungen (ADR 0001–0006), Projektregeln (`CLAUDE.md`) und zehn Subagenten-Rollen.
- Projektgerüst: Vite 8, React 19, TypeScript 6 (strict), ESLint mit Schichtgrenzen, Prettier, Vitest, Playwright.
- CI (Lint, Typecheck, Kontrastprüfung, Unit-Tests mit Coverage, Build, E2E auf Chromium/WebKit/iPad/Chromebook/Windows) und Deployment auf GitHub Pages.
- PWA-Grundlage (Manifest, Service Worker, Icons).
- Design System nach Apple HIG und App-Shell mit Sidebar.
- Simulations-Engine (DC): MNA-Solver, Sicherungen, Kurzschluss- und Floating-Node-Erkennung, Multimeter-Modell (3½ Stellen, V/mA/10 A/Ω, OL, Fehlbedienungen), Einheiten mit deutscher und gesprochener Ausgabe, E12/E24 nach CEI EN 60063.
- 100 unabhängige Referenztests des Physik-Reviews; Coverage der Engine 99 %.
