/** Modul 5: Messtechnik mit dem Multimeter – Erklären, Entdecken, Fehlertexte und Üben */
import { BASE_ERRORS } from '../errors';
import { createRng, pickE12 } from '../exercise/rng';
import { fmt, gap, given, tex } from '../exercise/helpers';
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
          'Drehschalter auf A⎓, rote Leitung in die Buchse mA (bis 200 mA) oder 10 A.',
          'Messgerät in die Lücke stecken, dann einschalten.',
        ],
      },
      { type: 'formula', tex: 'R_\\text{i} \\approx 0', spoken: 'Innenwiderstand fast null' },
      {
        type: 'note',
        variant: 'warning',
        text: 'Das Amperemeter hat in den großen Bereichen fast keinen Widerstand (unter 1 Ω). **Nie parallel zu einer Spannungsquelle anschließen!** Dann entsteht ein Kurzschluss und die Gerätesicherung brennt durch. Parallel zu einem Widerstand misst es Unsinn, weil es das Bauteil überbrückt.',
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
        text: 'Ein 3½-stelliges Multimeter zeigt höchstens 1999 Digits. Der **Messbereich** ist der größte Wert, den du in dieser Stellung messen kannst, zum Beispiel 20 V.',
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
        text: 'Du misst einen 9-V-Block. Im Bereich 2 V steht OL. Im Bereich 20 V steht 9.12. Im Bereich 200 V nur 9.1 – du verlierst eine Stelle.',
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
        text: 'Beim Voltmeter ist der Fehler in den Schülerschaltungen (10 Ω bis 100 kΩ) meist kleiner als 1 %. Am Shunt des Amperemeters fallen bei vollem Messbereich etwa 0,2 V ab (Bürdenspannung). Bei kleiner Quellenspannung zeigt es dann einige Prozent zu wenig an.',
      },
    ],
  },
  {
    id: 'sicherheit',
    title: 'Sicherheit und Messkategorien',
    body: [
      {
        type: 'p',
        text: 'Messgeräte und Messleitungen sind nach **CEI EN 61010-1** und **CEI EN 61010-2-033** in Messkategorien (CAT) eingeteilt. Die Kategorie sagt, wo du messen darfst. Auf dem Gerät steht zum Beispiel „CAT III 600 V“.',
      },
      {
        type: 'list',
        items: [
          'CAT II: Stromkreise, die über die Steckdose versorgt werden, z. B. Haushaltsgeräte (230 V / 50 Hz).',
          'CAT III: feste Gebäudeinstallation und Verteilung, zum Beispiel die Unterverteilung.',
          'CAT IV: Einspeisung der Anlage, zum Beispiel Hausanschluss und Zähler.',
        ],
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Kontrolliere vor jeder Messung Gerät und Messleitungen auf Schäden. Gerät und Messleitungen brauchen mindestens die CAT-Stufe und Spannung der Messstelle. Es gilt der kleinere Wert von beiden. Im Labor arbeitest du nur mit Kleinspannung bis 24 V.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'voltmeter-reihe',
    task: 'Schalte das Voltmeter in Reihe statt parallel: Drahtbrücke ziehen, Messspitzen an B und C. Was zeigt es an, und wie viel Strom fließt noch?',
    observation:
      'Es zeigt fast die ganze Quellenspannung, aber es fließt kaum noch Strom. Der große Innenwiderstand unterbricht den Kreis praktisch.',
  },
  {
    id: 'bereich-wechseln',
    task: 'Miss dieselbe Spannung in den Bereichen 2 V, 20 V und 200 V.',
    observation: 'Im zu kleinen Bereich steht OL. Im zu großen Bereich verlierst du Nachkommastellen.',
  },
  {
    id: 'leitungen-tauschen',
    task: 'Vertausche die rote und die schwarze Messleitung.',
    observation: 'Der Betrag bleibt gleich, aber vor der Zahl steht ein Minus.',
  },
  {
    id: 'ohm-unter-spannung',
    task: 'Miss $R_2$ mit dem Ohmmeter, während der Schalter $S_1$ geschlossen ist und die Drahtbrücke steckt.',
    observation:
      'Das Gerät zeigt Err, weil an $R_2$ Spannung liegt. Ohmmessungen funktionieren nur spannungsfrei: Schalter öffnen oder Bauteil abtrennen.',
  },
];

/** Spannungsbereiche des Schul-Multimeters (3½ Stellen, höchstens 1999 Digits) */
const V_RANGES = [0.2, 2, 20, 200, 600] as const;
/** größte Anzeige je Bereich: 1999 Digits */
const fullScale = (range: number) => range * 0.9995;
const bestRange = (v: number) => V_RANGES.find((r) => v <= fullScale(r)) ?? 600;
const rangeTex = (r: number) => tex(r, 'V');

/** Stufe 1: kleinster Bereich ohne OL */
const chooseRange: ExerciseTemplate = {
  id: 'meter-bereich',
  moduleId: MODULE_ID,
  title: 'Den richtigen Messbereich wählen',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    // Messwert mit drei Stellen, nicht zu nah an der Bereichsgrenze
    const decade = rng.pick([0.1, 1, 10, 100]);
    const value = Number((rng.int(110, 1900) * decade * 0.001).toPrecision(3));
    const best = bestRange(value);
    const below = V_RANGES.filter((r) => r < best).at(-1);
    return {
      id: `meter-bereich-${seed}`,
      seed,
      prompt: `Du misst eine Gleichspannung von etwa ${fmt(value, 'V')}. Das Multimeter hat die Bereiche 200 mV, 2 V, 20 V, 200 V und 600 V. Welchen Bereich stellst du ein, damit du möglichst viele Stellen siehst?`,
      given: [given('U', value, 'V')],
      gaps: [gap('range', '\\text{Bereich}', 'V', best)],
      hints: [
        'Der Messwert darf nicht größer sein als der Bereich – sonst zeigt das Display OL.',
        'Nimm von den passenden Bereichen den kleinsten. Dann hast du die meisten Nachkommastellen.',
      ],
      solution: [
        below === undefined
          ? `$${tex(value, 'V')}$ passt schon in den kleinsten Bereich.`
          : `Im Bereich $${rangeTex(below)}$ steht OL, weil $${tex(value, 'V')} > ${rangeTex(below)}$.`,
        `Der kleinste passende Bereich ist $${rangeTex(best)}$.`,
      ],
    };
  },
};

/** Stufe 2: Auflösung = Bereich / 2000 (ein Digit) */
const RESOLUTION_CASES = [
  { quantity: 'eine Spannung', symbol: 'U', unit: 'V', ranges: [2, 20, 200] },
  { quantity: 'einen Strom', symbol: 'I', unit: 'A', ranges: [0.002, 0.02, 0.2] },
  { quantity: 'einen Widerstand', symbol: 'R', unit: 'Ω', ranges: [2000, 20e3, 200e3] },
] as const;

const resolution: ExerciseTemplate = {
  id: 'meter-aufloesung',
  moduleId: MODULE_ID,
  title: 'Auflösung im Messbereich',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const c = rng.pick(RESOLUTION_CASES);
    const range: number = rng.pick(c.ranges);
    const step = range / 2000;
    const sym = `\\Delta ${c.symbol}`;
    return {
      id: `meter-aufloesung-${seed}`,
      seed,
      prompt: `Ein 3½-stelliges Multimeter zeigt höchstens 1999 Digits. Du misst ${c.quantity} im Bereich ${fmt(range, c.unit)}. Um wie viel ändert sich die Anzeige, wenn sich die letzte Stelle um 1 ändert (ein Digit)?`,
      given: [given(`${c.symbol}_\\text{Bereich}`, range, c.unit)],
      gaps: [gap('step', sym, c.unit, step)],
      hints: [
        'Der Bereich wird in 2000 Schritte geteilt (0 bis 1999).',
        `Rechne $${tex(range, c.unit)} : 2000$.`,
      ],
      solution: [
        `$${sym} = \\dfrac{${c.symbol}_\\text{Bereich}}{2000} = \\dfrac{${tex(range, c.unit)}}{2000} = ${tex(step, c.unit)}$`,
        `Kleinere Unterschiede als ${fmt(step, c.unit)} zeigt das Multimeter in diesem Bereich nicht an.`,
      ],
    };
  },
};

/** Innenwiderstand des Voltmeters */
const RI = 10e6;
const par = (a: number, b: number) => (a * b) / (a + b);

/** Stufe 3: Belastungsfehler am hochohmigen Spannungsteiler */
const loading: ExerciseTemplate = {
  id: 'meter-belastung',
  moduleId: MODULE_ID,
  title: 'Belastungsfehler des Voltmeters',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const U = rng.pick([9, 12, 24]);
    // erst ab etwa 1 MΩ ist der Fehler größer als die Prüftoleranz (±2 %)
    const R = pickE12(rng, 1e6, 4.7e6);
    const ideal = U / 2;
    const Rp = par(R, RI);
    const measured = (U * Rp) / (R + Rp);
    const percent = (100 * (ideal - measured)) / ideal;
    return {
      id: `meter-belastung-${seed}`,
      seed,
      prompt: `Zwei gleiche Widerstände $R_1 = R_2 = ${tex(R, 'Ω')}$ liegen in Reihe an $U = ${tex(U, 'V')}$. Du misst $U_2$ mit einem Voltmeter mit $R_\\text{i} = 10\\,\\mathrm{M\\Omega}$. Wie groß ist $U_2$ ohne Messgerät, und was zeigt das Voltmeter an?`,
      given: [given('U', U, 'V'), given('R_1', R, 'Ω'), given('R_2', R, 'Ω'), given('R_\\text{i}', RI, 'Ω')],
      gaps: [gap('U2', 'U_2', 'V', ideal), gap('U2m', 'U_{2,\\text{gemessen}}', 'V', measured)],
      hints: [
        'Ohne Messgerät teilt sich die Spannung im Verhältnis der Widerstände: Gleiche Widerstände bekommen gleich viel.',
        'Das Voltmeter liegt parallel zu $R_2$: $R_{2\\parallel} = \\dfrac{R_2 \\cdot R_\\text{i}}{R_2 + R_\\text{i}}$.',
        'Dann gilt der Spannungsteiler mit $R_1$ und $R_{2\\parallel}$: $U_2 = U \\cdot \\dfrac{R_{2\\parallel}}{R_1 + R_{2\\parallel}}$.',
      ],
      solution: [
        `Ohne Messgerät: $U_2 = \\dfrac{U}{2} = ${tex(ideal, 'V')}$`,
        `$R_{2\\parallel} = \\dfrac{${tex(R, 'Ω')} \\cdot 10\\,\\mathrm{M\\Omega}}{${tex(R, 'Ω')} + 10\\,\\mathrm{M\\Omega}} = ${tex(Rp, 'Ω')}$`,
        `$U_2 = ${tex(U, 'V')} \\cdot \\dfrac{${tex(Rp, 'Ω')}}{${tex(R, 'Ω')} + ${tex(Rp, 'Ω')}} = ${tex(measured, 'V')}$`,
        `Das Voltmeter zeigt ${fmt(ideal - measured, 'V')} zu wenig an, etwa ${percent.toFixed(1).replace('.', ',')} %. Bei so großen Widerständen ist der Belastungsfehler deutlich.`,
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [chooseRange, resolution, loading];

export const errors: ErrorTexts = {
  ...BASE_ERRORS,
  'meter-overload':
    'Das Display zeigt **OL**: Der Messwert ist größer als der eingestellte Messbereich. ' +
    'Stell einen größeren Messbereich ein. Reicht beim Strom auch 200 mA nicht, nimm die 10-A-Buchse. Bei Widerständen kann OL auch heißen: Die Leitung ist unterbrochen.',
  'ohm-under-voltage':
    'Das Ohmmeter misst gerade unter Spannung ({voltage}) – darum zeigt es **Err**. ' +
    'Das Ohmmeter braucht eine spannungsfreie Schaltung. Schalte die Quelle aus oder klemm die Batterie ab und miss noch einmal.',
  'ammeter-parallel':
    'Das Amperemeter hat fast keinen Widerstand. Parallel geschaltet entsteht ein Kurzschluss – darum ist die Sicherung durchgebrannt. ' +
    'Setz es in Reihe: Drahtbrücke ziehen, Messgerät in die Lücke.',
  'fuse-blown':
    'Die Gerätesicherung im Multimeter ist durchgebrannt ({current}). Meist lag das Amperemeter parallel zu einer Spannung. ' +
    'Prüf den Messaufbau: Amperemeter immer in Reihe. Dann ersetz die Sicherung durch eine gleiche (hier: „Sicherung ersetzen“).',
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
    'Vor dem Wert steht ein Minus: Die Messspitzen sind vertauscht. Die rote Spitze gehört an den Punkt mit dem höheren Potential. Beim Amperemeter heißt das: Der Strom fließt bei Rot hinein und bei Schwarz (COM) heraus.',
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
