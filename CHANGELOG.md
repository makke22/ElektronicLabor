# Changelog

Alle wichtigen Änderungen an ElektroLab. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Projektplan, Architekturentscheidungen (ADR 0001–0006), Projektregeln (`CLAUDE.md`) und zehn Subagenten-Rollen.
- Projektgerüst: Vite 8, React 19, TypeScript 6 (strict), ESLint mit Schichtgrenzen, Prettier, Vitest, Playwright.
- CI (Lint, Typecheck, Kontrastprüfung, Unit-Tests mit Coverage, Build, E2E auf Chromium/WebKit/iPad/Chromebook/Windows) und Deployment auf GitHub Pages.
- PWA-Grundlage (Manifest, Service Worker, Icons).
- Design System nach Apple HIG und App-Shell mit Sidebar.
