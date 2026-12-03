/** Modul 5: Messtechnik mit dem Multimeter – Erklären, Entdecken, Fehlertexte (Aufgaben folgen später) */
import { BASE_ERRORS } from '../errors';
import type { DiscoverTask, ErrorTexts, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'meter';

export const explain: ExplainSection[] = [
  {
    id: 'voltmeter',
    title: 'Spannung messen: Voltmeter parallel',
    body: [
      {
        type: 'p',
        text: 'Spannung ist ein Unterschied zwischen zwei Punkten. Darum hältst du die Messspitzen **an beide Anschlüsse** des Bauteils. Das Voltmeter liegt parallel zum Bauteil.',
      },
      {
        type: 'list',
        items: [
          'Drehschalter auf V⎓ (Gleichspannung).',
          'Schwarze Leitung in COM, rote Leitung in VΩ.',
          'Rot an den Punkt mit dem höheren Potential. Sonst zeigt das Display ein Minus.',
        ],
      },
      {
        type: 'formula',
        tex: 'R_\\text{i} \\approx 10\\,\\mathrm{M\\Omega}',
        spoken: 'Innenwiderstand etwa 10 Megaohm',
      },
      {
        type: 'p',
        text: 'Der Innenwiderstand ist sehr groß. So fließt fast kein Strom durch das Messgerät, und die Schaltung merkt die Messung kaum.',
      },
    ],
  },
  {
    id: 'amperemeter',
    title: 'Strom messen: Amperemeter in Reihe',
    body: [
      {
        type: 'p',
        text: 'Der Strom muss **durch** das Messgerät fließen. Darum öffnest du den Stromkreis und setzt das Amperemeter in die Lücke. Es liegt in Reihe.',
      },
      {
        type: 'list',
        items: [
          'Schaltung ausschalten, Drahtbrücke ziehen.',
          'Drehschalter auf A⎓, rote Leitung in die Buchse mA (bis 200 mA) oder 10 A.',
          'Messgerät in die Lücke stecken, dann einschalten.',
        ],
      },
      { type: 'formula', tex: 'R_\\text{i} \\approx 0', spoken: 'Innenwiderstand fast null' },
      {
        type: 'note',
        variant: 'warning',
        text: 'Das Amperemeter hat fast keinen Widerstand. **Nie parallel zu einer Spannung anschließen!** Dann entsteht ein Kurzschluss und die Gerätesicherung brennt durch.',
      },
    ],
  },
  {
    id: 'ohmmeter',
    title: 'Widerstand messen: nur spannungsfrei',
    body: [
      {
        type: 'p',
        text: 'Das Ohmmeter schickt einen kleinen Prüfstrom durch das Bauteil und misst die Spannung. Daraus berechnet es den Widerstand.',
      },
      { type: 'formula', tex: 'R = \\frac{U}{I_\\text{Prüf}}', spoken: 'R gleich U durch I Prüf' },
      {
        type: 'list',
        items: [
          '**Schaltung spannungsfrei machen:** Quelle aus oder Batterie abklemmen.',
          'Bauteil mindestens an einer Seite auslöten oder herausziehen. Sonst misst du parallele Bauteile mit.',
          'Finger weg von den Messspitzen: Dein Körper liegt sonst parallel zum Bauteil.',
        ],
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Liegt eine fremde Spannung an, ist die Anzeige falsch. Das Gerät zeigt dann **Err**.',
      },
    ],
  },
  {
    id: 'messbereich',
    title: 'Der Messbereich und OL',
    body: [
      {
        type: 'p',
        text: 'Ein 3½-stelliges Multimeter zeigt höchstens 1999 Digits. Der **Messbereich** ist der größte Wert, den du in dieser Stellung messen kannst, zum Beispiel 20 V.',
      },
      {
        type: 'formula',
        tex: '\\text{Anzeige} \\le 1999\\ \\text{Digits}',
        spoken: 'Anzeige kleiner oder gleich 1999 Digits',
      },
      {
        type: 'p',
        text: 'Ist der Messwert größer als der Bereich, zeigt das Display **OL** (Overload). Dann schaltest du einen Bereich höher.',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'Du misst einen 9-V-Block. Im Bereich 2 V steht OL. Im Bereich 20 V steht 9.12. Im Bereich 200 V nur 9.1 – du verlierst eine Stelle.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Beginn bei unbekannten Werten immer mit dem größten Bereich. Schalte dann herunter, bis die Anzeige möglichst viele Stellen hat.',
      },
    ],
  },
  {
    id: 'belastungsfehler',
    title: 'Messen verändert die Schaltung',
    body: [
      {
        type: 'p',
        text: 'Jedes Messgerät ist selbst ein Widerstand. Es verändert die Schaltung ein wenig. Diesen Fehler nennt man **Belastungsfehler**.',
      },
      {
        type: 'list',
        items: [
          'Voltmeter: Der Innenwiderstand liegt parallel zum Bauteil. Bei sehr großen Widerständen (MΩ) zeigt es zu wenig an.',
          'Amperemeter: Der Shunt liegt in Reihe. Bei sehr kleinen Widerständen wird der Strom etwas kleiner.',
        ],
      },
      {
        type: 'formula',
        tex: 'R_\\text{i,V} \\gg R \\qquad R_\\text{i,A} \\ll R',
        spoken: 'Innenwiderstand Voltmeter viel größer als R, Innenwiderstand Amperemeter viel kleiner als R',
      },
      {
        type: 'p',
        text: 'Beim Voltmeter ist der Fehler in den Schülerschaltungen (10 Ω bis 100 kΩ) meist kleiner als 1 %. Am Shunt des Amperemeters fallen bei vollem Messbereich etwa 0,2 V ab (Bürdenspannung). Bei kleiner Quellenspannung zeigt es dann einige Prozent zu wenig an.',
      },
    ],
  },
  {
    id: 'sicherheit',
    title: 'Sicherheit und Messkategorien',
    body: [
      {
        type: 'p',
        text: 'Messgeräte und Messleitungen sind nach **CEI EN 61010-1** und **CEI EN 61010-2-033** in Messkategorien (CAT) eingeteilt. Die Kategorie sagt, wo du messen darfst. Auf dem Gerät steht zum Beispiel „CAT III 600 V“.',
      },
      {
        type: 'list',
        items: [
          'CAT II: Stromkreise, die über die Steckdose versorgt werden, z. B. Haushaltsgeräte (230 V / 50 Hz).',
          'CAT III: feste Gebäudeinstallation und Verteilung, zum Beispiel die Unterverteilung.',
          'CAT IV: Einspeisung der Anlage, zum Beispiel Hausanschluss und Zähler.',
        ],
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Kontrolliere vor jeder Messung Gerät und Messleitungen auf Schäden. Gerät und Messleitungen brauchen mindestens die CAT-Stufe und Spannung der Messstelle. Es gilt der kleinere Wert von beiden. Im Labor arbeitest du nur mit Kleinspannung bis 24 V.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'voltmeter-reihe',
    task: 'Schalte das Voltmeter in Reihe statt parallel. Was zeigt es an, und leuchtet die Schaltung noch?',
    observation:
      'Es zeigt fast die ganze Quellenspannung, aber es fließt kaum Strom. Der große Innenwiderstand unterbricht den Kreis praktisch.',
  },
  {
    id: 'bereich-wechseln',
    task: 'Miss dieselbe Spannung in den Bereichen 2 V, 20 V und 200 V.',
    observation: 'Im zu kleinen Bereich steht OL. Im zu großen Bereich verlierst du Nachkommastellen.',
  },
  {
    id: 'leitungen-tauschen',
    task: 'Vertausche die rote und die schwarze Messleitung.',
    observation: 'Der Betrag bleibt gleich, aber vor der Zahl steht ein Minus.',
  },
  {
    id: 'ohm-unter-spannung',
    task: 'Versuch, einen Widerstand bei eingeschalteter Quelle zu messen.',
    observation: 'Das Gerät zeigt Err. Ohmmessungen funktionieren nur spannungsfrei.',
  },
];

/** Aufgaben zur Messtechnik folgen in einem späteren Schritt. */
export const exercises: ExerciseTemplate[] = [];

export const errors: ErrorTexts = {
  ...BASE_ERRORS,
  'meter-overload':
    'Das Display zeigt **OL**: Der Messwert ist größer als der eingestellte Messbereich. ' +
    'Dreh den Wahlschalter einen Bereich höher. Bei Widerständen kann OL auch heißen: Die Leitung ist unterbrochen.',
  'ohm-under-voltage':
    'Das Ohmmeter misst gerade unter Spannung ({voltage}) – darum zeigt es **Err**. ' +
    'Das Ohmmeter braucht eine spannungsfreie Schaltung. Schalte die Quelle aus oder klemm die Batterie ab und miss noch einmal.',
  'ammeter-parallel':
    'Das Amperemeter hat fast keinen Widerstand. Parallel geschaltet entsteht ein Kurzschluss – darum ist die Sicherung durchgebrannt. ' +
    'Setz es in Reihe: Drahtbrücke ziehen, Messgerät in die Lücke.',
  'fuse-blown':
    'Die Gerätesicherung im Multimeter ist durchgebrannt ({current}). Meist lag das Amperemeter parallel zu einer Spannung. ' +
    'Prüf den Messaufbau: Amperemeter immer in Reihe. Dann ersetz die Sicherung durch eine gleiche (in der Simulation: zurücksetzen).',
  'short-circuit':
    'Kurzschluss! Eine Messleitung oder Drahtbrücke verbindet Plus direkt mit Minus ({current}). ' +
    'Prüf, ob das Messgerät im Strombereich steht und an einer Spannung hängt. Für Spannungsmessungen: Wahlschalter auf V und rote Leitung in VΩ.',
  'floating-node':
    'Eine Messleitung hängt an einem Punkt ohne Verbindung zur Schaltung. Die Anzeige ist deshalb bedeutungslos. ' +
    'Steck beide Messspitzen an Punkte der Schaltung.',
};

/**
 * Hinweise für typische Messfehler, die die Engine nicht als Ereignis meldet.
 * Die Modul-UI erkennt die Situation und zeigt den passenden Text.
 */
export const measurementTips: Readonly<Record<string, string>> = {
  'voltmeter-in-series':
    'Das Voltmeter liegt in Reihe. Wegen seines großen Innenwiderstands fließt fast kein Strom mehr. ' +
    'Steck die Drahtbrücke wieder ein und halte die Messspitzen an beide Seiten des Bauteils.',
  'range-too-large':
    'Der Messbereich ist sehr groß gewählt. Du verlierst Nachkommastellen. Schalte herunter, bis gerade noch kein OL erscheint.',
  'leads-swapped':
    'Vor dem Wert steht ein Minus: Die Messleitungen sind vertauscht. Rot gehört an den Punkt mit dem höheren Potential, Schwarz an COM.',
  'wrong-socket':
    'Die rote Leitung steckt in der Strombuchse, der Wahlschalter steht aber auf V oder Ω. Steck sie in die Buchse VΩ.',
  'meter-off': 'Das Multimeter ist ausgeschaltet. Dreh den Wahlschalter auf die Größe, die du messen willst.',
};

export const meter: ModuleContent = {
  id: MODULE_ID,
  title: 'Messtechnik / Multimeter',
  explain,
  discover,
  exercises,
  errors,
};
