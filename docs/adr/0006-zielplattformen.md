# ADR 0006: Zielplattformen und Browser-Untergrenze

- Status: angenommen · Datum: 2026-12-02 · geändert: 2026-12-02 (iMac nur „best effort“)

## Kontext

Die App muss im Unterricht auf diesen Geräten laufen:

| Gerät              | Betriebssystem                  | Browser                                                                                                  | Besonderheit                                                                                                |
| ------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| iPad               | aktuelles iPadOS                | Safari                                                                                                   | Touch, Installation über „Zum Home-Bildschirm“                                                              |
| Chromebook         | ChromeOS                        | Chrome                                                                                                   | 1366 × 768, schwache CPU                                                                                    |
| Windows-PC         | **Windows 11**                  | Edge, Chrome                                                                                             | Maus/Touch, Kontrastdesigns von Windows (`forced-colors`)                                                   |
| **iMac Late 2015** | höchstens **macOS 12 Monterey** | **Safari 17** (letzte Version für Monterey), ggf. Chrome/Firefox, solange sie Monterey noch unterstützen | Hardware von 2015: Dual-/Quad-Core-Intel, integrierte bzw. schwache Grafik, 4K/5K-Display, oft nur 8 GB RAM |

**Änderung:** Der iMac ist ein privates Gerät der Lehrperson und nicht im Klassenzimmer. Er gilt deshalb nur als **„best effort“**: Er soll laufen, solange das nichts an Qualität kostet. Für Schulgeräte verbindliche Ziele sind iPad, Chromebook und Windows 11.

Die Maßnahmen unten bleiben trotzdem, weil sie nichts kosten und auch Chromebooks und ältere iPads (Safari 16) davon profitieren. Wenn eine Funktion nur mit einem neueren Browser sauber umsetzbar ist, darf die Untergrenze angehoben werden; dann wird hier vermerkt, was auf dem iMac fehlt.

## Entscheidung

1. **Browser-Untergrenze: Safari 16.4 / Chrome 109 / Edge 109 / Firefox 115 ESR.** Vite-Build-Target `['es2020', 'safari16', 'chrome109', 'edge109', 'firefox115']`, Browserslist entsprechend. Damit ist auch Safari 16 auf älteren iPads abgedeckt.
2. **CSS-Regeln für Safari < 18:**
   - `backdrop-filter` immer zusätzlich mit `-webkit-backdrop-filter` (Autoprefixer/Lightning CSS mit Browserslist).
   - Kein natives CSS-Nesting im ausgelieferten CSS (wird beim Build aufgelöst), keine Popover-API ohne Fallback, keine `@starting-style`, kein `text-wrap: balance` als Pflicht.
   - Erlaubt: `:has()`, Container Queries, `color-mix()`, `dvh`, `inert` (alle ab Safari 16.4).
3. **Leistung auf alter Hardware:**
   - Canvas/uPlot rendern mit `devicePixelRatio` höchstens 2 (5K-Display hat effektiv 2, aber die volle Fläche ist groß), Größe nach Containergröße, nicht nach Bildschirm.
   - Blur-Materialien nur auf kleinen Flächen (Sidebar, Toolbar), nicht auf großen Inhaltsflächen. Fallback auf deckende Flächen bei `prefers-reduced-transparency` und im „Sparmodus“.
   - Stromfluss-Punkte als **ein** Canvas-Layer bzw. ein SVG-Pfad mit `stroke-dashoffset`-Animation statt Hunderter einzelner animierter DOM-Elemente.
   - Keine SVG-Filter (Schatten/Glow) in animierten Teilen.
   - Leistungsbudget wird in E2E mit 4-facher CPU-Drosselung geprüft (Chromium) – das entspricht grob iMac 2015/Chromebook.
4. **Windows 11:** Segoe UI im Font-Stack (bereits vorgesehen), `forced-colors: active` unterstützt (Schaltpläne bleiben über `CanvasText`/`Highlight` sichtbar), Scrollbars nicht ausblenden, Touchscreen-Laptops über Pointer Events.
5. **Installation/Offline:**
   - Offline-Betrieb über den Service Worker funktioniert in allen Zielbrowsern, auch in Safari 17 auf Monterey.
   - **Einschränkung iMac:** „Zum Dock hinzufügen“ gibt es in Safari erst ab macOS 14 Sonoma. Auf dem iMac 2015 läuft ElektroLab deshalb im Browser-Tab (offline-fähig, aber nicht „installiert“), oder per Chrome/Edge „App installieren“, solange diese Browser macOS 12 noch unterstützen.
   - Windows 11: Installation über Edge oder Chrome.
6. **Tests:** Playwright-Projekte `chromium-desktop`, `edge-like` (Chromium, Windows-Viewport 1920×1080 mit Skalierung 1,25), `webkit-desktop` (iMac-Annäherung, 2560×1440), `ipad` (WebKit + Touch), `chromebook`. WebKit läuft in der CI (GitHub Actions installiert es), lokal in dieser Umgebung ist nur Chromium vorinstalliert. Playwright-WebKit ist neuer als Safari 17 – die Untergrenze sichern deshalb Build-Target + Browserslist + ein manueller Abnahmetest auf einem echten iMac 2015 vor jedem Milestone.

## Konsequenzen

- Läuft auf dem ältesten Gerät im Klassenzimmer.
  − Einige moderne CSS-Features nur mit Fallback.
  − Manueller Test auf echtem iMac 2015 bleibt nötig (Checkliste in `docs/testing/geraetetest.md`).
