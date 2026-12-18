# Changelog

Alle wichtigen Änderungen an ElektroLab. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Behoben

- Superkondensator Abb. 3: Die LED leuchtet jetzt auch im Schaltplan (Füllung in der Lichtfarbe, je nach Strom). Der Punkt neben „LED leuchtet schwach“ war im Dark Mode kaum zu sehen; Grundhelligkeit von 15 % auf 35 % erhöht.
- CI: Zeitlimit für die E2E-Tests von 25 auf 40 Minuten erhöht (830 Tests in fünf Browser-Projekten brauchen inzwischen 19–25 Minuten).
- Lehrermodus: Ein Link mit gesperrtem Lösungsweg sperrt ihn jetzt auch im Browser der Lehrkraft (vorher war der Lösungsweg dort immer sichtbar). Neu: Knopf „Sperre aufheben“ für die Lehrkraft.
- Werkzeugleiste: Bei schmalen Fenstern und im Präsentationsmodus bleibt der Titel lesbar, die Knöpfe brechen um.

### Geändert

- Lizenz: MIT durch „Alle Rechte vorbehalten“ (© Markus Rienzner) ersetzt. Die Live-Version bleibt für den Unterricht kostenlos nutzbar.

### Hinzugefügt

- Neues Modul **Magnetfeld & Induktion** (passend zum Lernpfad Magnetismus der 2AEL und zum hps-Koffer V 0105): Versuche Elektromagnet (Spule 300/900 Wdg., 0–150 mA, Kern ohne/U-Teil/U + I mit 0–2 Blatt Papier, Θ, H, B, Φ, μᵣ, Haltekraft, Arbeitspunkt auf der Kennlinie von Elektroblech), Leiter im Magnetfeld (F = B · I · l mit Richtung) und Induktion (Magnet bewegen mit u(t); Faradays Versuch mit Oszilloskop). Erklären (8 Abschnitte), Üben (5 Vorlagen), Glossar (9 Begriffe DE/IT). Engine: `devices/magnetics.ts` mit Tests gegen analytische Lösungen.
- Transformator: Versuchsplatz **hps-Koffer** (Spulen 300/900 Wdg., Schnittbandkern geschlossen/Luftspalt/ohne, Funktionsgenerator 1 kHz), abgestimmt auf das hps-Lösungsheft 16.2/16.3.
- Spule: Knopf **Werte vom hps-Koffer** (100 mH, 1 kΩ, 6 V wie Versuch 14.2).
- Aufgabenprüfung: Einheiten N, T, Wb und A/m.
- Lehrermodus: **Lehrercode**. Ist das Repository-Secret `LEHRERCODE` gesetzt, lässt sich der Lehrermodus nur mit diesem Code einschalten (einmal pro Gerät und Browser, „Lehrermodus auf diesem Gerät abmelden“ hebt es auf). Im Build steht nur ein PBKDF2-Prüfwert, nie der Code. Nach fünf falschen Versuchen 30 Sekunden Pause. Ohne Secret verhält sich die App wie bisher.
- Lehrermodus: Links mit gesperrtem Lösungsweg sind jetzt verpackt (`?a=…`). Wer die Adresse verändert, bekommt den Hinweis „Link unvollständig“ statt einer freien Lösung.
- Lehrermodus: **Versuch teilen** im Entdecken – Link und QR-Code mit den aktuellen Reglerstellungen, in allen zwölf Modulen. Der Link öffnet Entdecken mit dem Hinweis „Von deiner Lehrkraft eingestellt“.
- Claude-Code-Setup: Skill `/modul-abschluss` (Checkliste vom Modul-Branch bis zum PR), Hook nach jeder Dateiänderung (Prettier + Regelprüfung) und `scripts/check-rules.mjs` (keine DIN/VDE, keine Farbwerte außerhalb der Tokens), auch in der CI.
- Projektplan, Architekturentscheidungen (ADR 0001–0006), Projektregeln (`CLAUDE.md`) und zehn Subagenten-Rollen.
- Projektgerüst: Vite 8, React 19, TypeScript 6 (strict), ESLint mit Schichtgrenzen, Prettier, Vitest, Playwright.
- CI (Lint, Typecheck, Kontrastprüfung, Unit-Tests mit Coverage, Build, E2E auf Chromium/WebKit/iPad/Chromebook/Windows) und Deployment auf GitHub Pages.
- PWA-Grundlage (Manifest, Service Worker, Icons).
- Design System nach Apple HIG und App-Shell mit Sidebar.
- Simulations-Engine (DC): MNA-Solver, Sicherungen, Kurzschluss- und Floating-Node-Erkennung, Multimeter-Modell (3½ Stellen, V/mA/10 A/Ω, OL, Fehlbedienungen), Einheiten mit deutscher und gesprochener Ausgabe, E12/E24 nach CEI EN 60063.
- 100 unabhängige Referenztests des Physik-Reviews; Coverage der Engine 99 %.
- Bausteine für Module: Schaltplan nach CEI EN 60617 mit Zählpfeilen und Stromfluss-Animation, Farbcode nach CEI EN 60062, Diagramme (uPlot) mit Tabellen-Alternative und Tastaturbedienung, Lernaufgaben mit Toleranzprüfung (±2 %), Glossar DE↔IT.
- Modul **Ohmsches Gesetz** mit Entdecken (Stromkreis, Regler, Formeldreieck, U-I-Kennlinie mit Messpunkten, Forscheraufträge), Erklären und Üben (Aufgaben in drei Stufen, Neue Werte, Tipps, Lösung).
- Teilbare Aufgaben-Links über `?seed=` und `?t=`.
- Modul **Reihenschaltung**: Entdecken mit 2–6 Widerständen, Amperemeter (automatische Bereichswahl) an jeder Messstelle, Messwerte eintragen und prüfen, Erklärung, warum das Messgerät etwas weniger anzeigt (Shunt), Warnung bei durchgebrannter Sicherung, Spannungsbalken U₁ + U₂ + … = U; Erklären und Üben.
- Multimeter-Anzeige (LCD) mit Bereich und Screenreader-Text.
- Modul **Parallelschaltung**: Entdecken mit 2–6 Zweigen, Amperemeter (automatische Bereichswahl) in der Hauptleitung und in jedem Zweig, Messwerte eintragen und prüfen, Knotenregel mit Erklärung der kleinen Abweichung durch das Messgerät, Warnung bei durchgebrannter Sicherung, Balken I₁ + I₂ + … = I; Erklären und Üben.
- Modul **Messtechnik / Multimeter**: Messplatz mit Quelle, Schalter, R₁, Drahtbrücke und R₂. Messspitzen lassen sich auf die Messpunkte A–D ziehen oder per Auswahl setzen. Dazu kommen Drehschalter (Aus, V, mA, 10 A, Ω) mit Messbereich, eine Gerätesicherung, die durchgebrannt bleibt, bis man sie ersetzt, und Hinweise zu typischen Fehlern (OL, Err unter Spannung, Amperemeter parallel, Voltmeter in Reihe, vertauschte Leitungen, zu großer Bereich). Vier Messaufträge (U₁, U, I, R₂); Erklären; Üben mit drei Vorlagen (Messbereich wählen, Auflösung, Belastungsfehler des Voltmeters).
- Modul **Breadboard**: Steckbrett mit 9-V-Batterie, R₁ und R₂ in Reihe oder parallel, synchron mit dem Schaltplan (Soll). Ein Bauteil antippen hebt es in beiden Ansichten hervor und zeigt seine Kontaktreihen; Farbcode-Karte zum gewählten Widerstand (CEI EN 60062, E12 nach CEI EN 60063). Fehlersuche mit drei Aufbauten (richtig, Draht auf der anderen Seite des Mittelstegs, Widerstand überbrückt): Ist- und Soll-Strom vergleichen und den Fehler benennen. Erklären (Steckbrett, vom Schaltplan zum Aufbau, Farbcode, E-Reihen); Üben mit drei Vorlagen (Farbringe ablesen, Toleranzbereich, Strom im Aufbau).
- `BreadboardView` mit Netzliste aus den Kontaktreihen (`boardCircuit`, `boardLayout`).
- Engine: Leuchtdiode (LED) mit Shockley-Kennlinie, Newton-Raphson mit Schrittbegrenzung; über 30 mA brennt sie durch (Ereignis `led-burnt`).
- Modul **LED**: Entdecken mit Spannung, Vorwiderstand (E12), Farbe (rot, grün, blau) und Einbaurichtung. Das Schaltzeichen nach CEI EN 60617 füllt sich je nach Strom, Kennlinien aller drei Farben mit Arbeitspunkt, Zustandstext („leuchtet hell“, „sperrt“ …). Eine durchgebrannte LED bleibt kaputt, bis man sie ersetzt; Hinweis bei überschrittener Sperrspannung. Erklären (Aufbau, Durchlassspannung, Vorwiderstand, Grenzwerte und Leistung); Üben mit fünf Vorlagen (Vorwiderstand, Strom, E12-Normwert, Leistung, zwei LEDs in Reihe). Glossar: Durchlassspannung, Durchlass-/Sperrrichtung, Anode/Katode.
- Schaltplan: tiefgestellte Indizes in Beschriftungen (z. B. U_F, U_R).
- Engine: Kondensator (`capacitor`, mit Anfangsspannung) und Zeitrechnung `solveTransient` (Begleitmodelle, Euler-Start, dann Trapezregel; Fehler bei 80 Schritten je τ unter 0,02 % von U); analytische Referenzen in `analytic/rc.ts`.
- Modul **Kondensator**: Entdecken mit RC-Glied, Schalter Laden/Entladen (die Kurve startet bei der aktuellen Spannung), Wiedergabe mit 1 τ pro Sekunde oder Zeitregler (Bild auf/ab = 1 τ), ein Kondensator, zwei parallel oder zwei in Reihe mit C_ges und Teilspannungen u_C1/u_C2. Zeitverläufe u(t) und i(t) mit Marken bei 1 τ … 5 τ, Tabelle u_C nach 1 τ … 5 τ (63 % … 99 %). Erklären (Aufbau und Elko, Laden, Zeitkonstante, Entladen, Schaltungen); Üben mit sechs Vorlagen (τ und Ladezeit, Ladestrom, Spannung nach n·τ, parallel, Entladen, Reihe). Glossar: Elektrolytkondensator, RC-Glied, Laden/Entladen.
- Engine: Spule (`inductor`, mit Anfangsstrom): im Gleichstrom ein Kurzschluss, in `solveTransient` Begleitmodell wie beim Kondensator; analytische Referenzen in `analytic/rl.ts`.
- Modul **Spule**: Entdecken mit RL-Glied und Umschalter Ein/Aus. Beim Abschalten fließt der Strom über R und den Entladewiderstand R_E (100 Ω, 1 kΩ, 10 kΩ) weiter, die Spannungsspitze −I · (R + R_E) wird angezeigt und angesagt. Wiedergabe und Zeitregler, Zeitverläufe i(t) und u_L(t) mit 1 τ … 5 τ, τ-Tabelle, „Spule stromlos“. Erklären (Aufbau und Selbstinduktion, Einschalten, Zeitkonstante τ = L/R, Abschalten mit Sicherheitshinweis); Üben mit fünf Vorlagen (τ, Strom nach n · τ, Spannung an der Spule, Induktionsspannung, Spannungsspitze). Glossar: Selbstinduktion, Freilaufdiode, RL-Glied.
- Schaltplan: Schaltzeichen Spule (CEI EN 60617); die Spannungspfeile nennen für Screenreader ihre Richtung („Pfeil nach oben“).
- Engine: Reihen-Parallel-Netze (`Network`-Baum, `networkResistance`, `networkComponents`, `reduceOnce`/`reduceNetwork`, `mixedNetwork` mit drei Grundschaltungen).
- Modul **Gemischte Schaltungen**: Entdecken mit drei Grundschaltungen (R₁ + (R₂ ∥ R₃), (R₁ + R₂) ∥ R₃, (R₁ ∥ R₂) + (R₃ ∥ R₄)), Spannung und Widerständen (E12). „Zusammenfassen“ ersetzt Schritt für Schritt die nächste Gruppe durch ihren Ersatzwiderstand (R₂₃, R₁₂, R₃₄, R_ges); die Gruppe ist im Schaltplan markiert, Formel und Ansage zeigen den neuen Wert und dass der Strom I gleich bleibt. Wertetabelle mit allen Teilspannungen und -strömen. Erklären (Reihe oder parallel erkennen, Schritt für Schritt vereinfachen, zurückrechnen, mehrere Gruppen); Üben mit fünf Vorlagen (zwei Ersatzwiderstände, Strom und Teilspannungen, Teilströme, zwei Gruppen) mit Schaltplan.
- Modul **Superkondensator** (Versuch aus dem Arbeitsblatt, Gleichstrom-Teil): vorgebaute Versuche Abb. 1 (Laden, Stufe 1), Abb. 2 (Entladen, Stufe 2B), Abb. 3 (blaue LED, Stufe 2A), Abb. 6/7 (zwei Supercaps parallel/in Reihe, Stufe 3b) mit 100 F / 2,5 V. Rechenmodell Ideal/Realistisch (ESR, Leckstrom, Amperemeter 0,83 Ω, Kapazitätstoleranz), Netzgerät 0–30 V mit Strombegrenzung 0,3 A, Widerstände aus dem Koffer, Stoppuhr mit Zeitraffer ×1/×10/×60/×600 und „10 min überspringen“, Entladestation, automatische Messtabelle (als Tabelle für OneNote kopierbar) und Diagramme im Raster des Arbeitsblatts (als PNG speicherbar). Fehlerverhalten: Warnung über 2,5 V, beschädigt über 2,7 V, Kurzschluss (≈ 71 A), falsch herum angeschlossen, LED durchgebrannt. Erklären (6 Abschnitte); Üben mit fünf Vorlagen (Zeitkonstante und Ladestrom, Energie und Ladung, Spannung nach t, τ aus der Messung, Überbrückungszeit und Kurzschlussstrom). Glossar: Superkondensator, ESR, Leckstrom.
- Engine: LED mit einstellbarer Durchlassspannung (`Led.uf`), Amperemeter mit festem Shunt und ohne Sicherung (`Meter.shunt`, `Meter.fuse: null`), gepolter Kondensator (`polarized`), Datenblatt des Superkondensators (`SUPERCAP`, `supercapShortCurrent`, `supercapLedCurrent`).
- Engine: Wechselstrom mit komplexer MNA (`solveAC`, Effektivwert-Zeiger, Innenwiderstand der Quelle, Messgeräte), eingeschwungenes RC-Glied für Rechteck und Sinus (`rcWave`), Blindwiderstand (`capacitiveReactance`, `capacitanceFromReactance`).
- Modul **Superkondensator, Teil 2** (Wechselstrom): Stufe 3a mit Abb. 4 (drei Kondensatoren aus dem Koffer in Reihe mit Messwiderstand 1 kΩ, Messspitzen A–E) und Abb. 5 (parallel, Amperemeter I_ges und I₁–I₃), Funktionsgenerator 10 Hz–5 MHz, Messtabellen mit „selbst rechnen“ und Vergleichsrechnung; Bonus Abb. 8: RC-Glied am Zweikanal-Oszilloskop (Rechteck/Sinus, Zeitbasis, V/Teil, Cursor, Hüllkurve bei vielen Perioden, Werte als Tabelle, PNG-Export). Gemeinsame Auswahl Abb. 1–8. Erklären (Kondensatoren am Wechselstrom, Oszilloskop), Üben mit drei neuen Vorlagen (Blindwiderstand und Strom, Reihe mit Messwiderstand, Zeitkonstante am Oszilloskop). Glossar: Blindwiderstand, Effektivwert, Funktionsgenerator, Oszilloskop.
- Schaltplan: Schaltzeichen Wechselspannungsquelle, Bauteilwert und Sprachausgabe je Platzierung (`valueText`, `spokenLabel`); Größe Frequenz (Hz) in Übungen; Sprachausgabe für π, µ und Brüche mit Wurzel.
- Übungen: Einheiten J und C, auch As/Ah und Ws/Wh werden gelesen.
- Diagramme: feste Teilung (`ChartAxis.step`) wie im Arbeitsblatt; Bereich und Teilung können sich ändern, ohne dass das Diagramm neu aufgebaut wird.
- Diagramme: Wertetabelle mit `tableEvery` (nur jede n-te Stützstelle), `markersInTable` und `inTable` je Reihe; Play/Pause-Icons.
- Engine: Transformator (`transformer`) ideal und realistisch (Wicklungswiderstände, gekoppelte Spulen mit Streuung, Eisenverluste) in `solveAC`; im Gleichstrom und in der Zeitrechnung zwei getrennte Widerstände; analytische Referenz `transformerAC`; Versuchstransformator mit Wechselspulen 250/500/1000 Windungen (`LAB_TRANSFORMER`).
- Modul **Transformator**: Entdecken mit Versuchstrafo am Stelltrafo oder Netzgerät (Wechsel-/Gleichspannung), Ideal/Realistisch, Spulen 250/500/1000, Last offen oder 10–470 Ω, Messgeräte A₁/V₁/A₂/V₂, ü, P₁, P₂ und η, Oszilloskop mit u₁ und u₂ und Phasenlage, Warnung ab 24 V~, Kurzschluss und Strombegrenzung bei Gleichspannung. Erklären (Aufbau, Wechselspannung, Übersetzung, Ströme, realer Trafo, Sicherheitstransformator nach CEI EN 61558-2-6 und SELV), Üben (5 Vorlagen inkl. Typenschild in VA und Wirkungsgrad), Glossar (Primär-/Sekundärwicklung, Eisenkern, Wirkungsgrad, Scheinleistung, Sicherheitstransformator, SELV).
- Schaltplan: Schaltzeichen Transformator (CEI EN 60617) mit Wicklungsanfängen; Oszilloskop als gemeinsamer Baustein (`charts`), zeichnet einmal je Änderung.
- Engine: geschlossene Lösungen für Schwingkreise in `analytic/rlc.ts` (Resonanzfrequenz, Grenzwiderstand, Güte, Dämpfungsfall, freie Schwingung in allen drei Fällen, Reihen- und Parallelresonanz am Generator); `solveTransient` und `solveAC` dagegen getestet.
- Modul **Schwingkreis**: Entdecken mit zwei Versuchen. _Freie Schwingung_: Kondensator laden, Schalter auf Schwingen, Wiedergabe (2 s je Periode) und Zeitregler, Energiebalken W_C, W_L und Wärme W_R, Zeitverläufe u_C und i mit Marken bei 1 T₀ … 4 T₀, f₀, T₀ und Dämpfungsfall (ungedämpft, gedämpft, Kriechfall) mit Grenzwiderstand 2√(L/C). _Resonanz_: Reihen- oder Parallelschwingkreis (mit R_p) am Funktionsgenerator 1 V / 50 Ω, Resonanzkurven I(f), U_C/U_L bzw. U_p von 0,2 f₀ bis 3 f₀, Frequenzregler mit Raute, Güte Q. Erklären (6 Abschnitte: Aufbau, Energie, Thomsonsche Formel, Dämpfung, Reihen- und Parallelresonanz), Üben (5 Vorlagen: f₀ und T₀, Radio abstimmen, Reihenkreis bei Resonanz, Energie, Grenzfall), Glossar (Resonanzfrequenz, Dämpfung, aperiodischer Grenzfall, Güte, Periodendauer).
- **Lehrermodus** (Einstellungen): Knopf „Teilen“ in Üben mit Link und QR-Code (immer schwarz auf weiß, gebündelt über `uqr`, keine externen Zugriffe). Die Klasse sieht dieselbe Aufgabe mit denselben Werten. „Lösungsweg sperren“ (`?loesung=aus`): Der Lösungsweg erscheint erst nach richtiger Antwort, Tipps bleiben erlaubt; die Lehrkraft sieht ihn immer. Präsentationsmodus als Umschaltknopf in der Werkzeugleiste; Vollbild verlassen beendet ihn.
- Seite **Glossar DE/IT** (`#/glossar`, in der Seitenleiste): alle Fachbegriffe mit Formelzeichen, Einheit und Erklärung, Suche in beiden Sprachen (ohne Akzente, ß = ss), Sortierung Deutsch oder Italiano, Gruppen nach Anfangsbuchstaben, `lang`-Attribute für Screenreader.
- Sprechtexte für griechische Formelzeichen (φ, ω, ρ, α, λ); KaTeX-Formeln werden zwischengespeichert.
- Übungen: Einheit VA und Angaben ohne Einheit (Windungszahlen); `QuantityBadge` mit eigenem Screenreader-Namen; Sprachausgabe für ü, η, Prozent, Vergleiche und Minus.

### Behoben

- Schaltplan: Rundungsreste einer Spannungsdifferenz (z. B. „12,5 nV“) werden als 0 gezeigt.
- Diagramme: Die Wertetabelle ist per Tastatur scrollbar (eigener Bereich mit Namen und Fokusring) und wird nur bei offener Tabelle berechnet.
- Segment-Schalter: Die Auswahlmarke blendet per CSS-Übergang ein statt mit einer Layout-Animation. Ein Klick erzwingt kein Layout der ganzen Seite mehr (Breadboard „Reihe/Parallel“ bei 15 Klicks/s: Frames über 20 ms von 47 % auf 16 %, p95 50 → 33 ms bei 4× Drosselung).
- Lerntexte: schmales geschütztes Leerzeichen (U+202F) vor Einheiten und Prozent in allen Modulen.
- Schaltplan: erzwingt beim Einblenden kein Layout mehr.
- Lückenfelder: Antippen der Einheit (z. B. „mA“) setzt den Cursor ins Feld.
- Gesperrter Schalter (`Toggle`): Die Beschreibung bleibt lesbar (Kontrast).
- Sprachausgabe von Formeln: `\ln` und `\Delta` werden vorgelesen; Zahlen ohne Einheit bekommen keinen Präfix mehr („0,145“ statt „145 m“).
- Schaltplan: Der Name antippbarer Bauteile beginnt mit der sichtbaren Beschriftung (Sprachsteuerung), ein seitlich verschiebbarer Schaltplan ist per Tastatur erreichbar.
- Üben: Schaltpläne mit vielen Widerständen brechen in zwei Reihen um.
- Schaltplan: Beschriftungen von Messgeräten berühren den Kreis nicht mehr; Messgeräte heißen für Screenreader „Amperemeter“/„Voltmeter“, „RL“ wird „R L“ gesprochen.
- Windows-Kontrastdesign mit dunklem Farbschema: Trennlinien nutzen die Systemfarbe.
- Buttons: Hover über Transparenz senkte den Textkontrast unter 4,5:1 (in Safari/iPad aufgefallen). Jetzt Rahmen bzw. dunklere Fläche, eigener Token `--color-accent-strong-hover`.
- CI: E2E-Tests laufen im offiziellen Playwright-Container (die Browser-Installation hing), Jobs mit Zeitlimit.
- Breite Fenster: Regler und Formeldreieck stehen jetzt rechts neben der Simulation statt alle Karten in einer schmalen Spalte. Die Reglerspalte bleibt nur bei ausreichender Fensterhöhe beim Scrollen stehen.
- Flüssigere Regler im Ohm-Modul: Der Arbeitspunkt im Diagramm wird nur noch verschoben statt neu gezeichnet, die Formel mit Werten folgt mit niedriger Priorität (Frame-Budget bei 4-facher CPU-Drosselung eingehalten).
- Screenreader hören jetzt die Überlast-Warnung, den Wechsel im Formeldreieck und zu welchem Forscherauftrag ein „Was beobachtest du?“ gehört.
