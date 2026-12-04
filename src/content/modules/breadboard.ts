/** Modul 6: Steckbrett (Breadboard) und Farbcode – Erklären, Entdecken, Üben, Fehlertexte */
import { BASE_ERRORS } from '../errors';
import { createRng, pickE12 } from '../exercise/rng';
import { fmt, gap, given, solveExercise, tex } from '../exercise/helpers';
import type { DiscoverTask, ErrorTexts, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'breadboard';

export const explain: ExplainSection[] = [
  {
    id: 'steckbrett',
    title: 'So ist ein Steckbrett aufgebaut',
    body: [
      {
        type: 'p',
        text: 'Auf dem Steckbrett baust du Schaltungen ohne Löten auf. Unter den Löchern liegen Metallstreifen. Alle Löcher auf einem Streifen sind **leitend verbunden**.',
      },
      {
        type: 'list',
        items: [
          '**Kontaktreihen:** In jeder Spalte sind die Löcher a–e verbunden und getrennt davon die Löcher f–j.',
          '**Mittelsteg:** Er trennt die obere und die untere Hälfte. Über den Steg gibt es keine Verbindung.',
          '**Versorgungsschienen:** Die langen Reihen am Rand mit + und − sind über die ganze Länge verbunden. Dort schließt du die Batterie an.',
        ],
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Merke: Was in derselben Kontaktreihe steckt, ist **ein Knoten** im Schaltplan.',
      },
      {
        type: 'example',
        title: 'Alltag',
        text: 'Ein Steckernetzteil macht aus dem Netz mit 230 V / 50 Hz eine kleine Gleichspannung, z. B. 9 V. Nur solche Kleinspannungen gehören aufs Steckbrett – niemals Netzspannung.',
      },
    ],
  },
  {
    id: 'aufbauen',
    title: 'Vom Schaltplan zum Aufbau',
    body: [
      {
        type: 'p',
        text: 'Jeder Knoten im Schaltplan wird auf dem Steckbrett zu einer Kontaktreihe. Ein Bauteil verbindet zwei Knoten – seine Beine stecken deshalb in **zwei verschiedenen** Kontaktreihen.',
      },
      {
        type: 'list',
        items: [
          'Reihenschaltung: Das Ende von R₁ und der Anfang von R₂ stecken in derselben Kontaktreihe.',
          'Parallelschaltung: Beide Widerstände stecken mit ihren Anfängen in einer Reihe und mit ihren Enden in einer anderen.',
          'Mit Drahtbrücken verbindest du Kontaktreihen mit den Versorgungsschienen.',
        ],
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Häufiger Fehler: Beide Beine eines Bauteils in **derselben** Kontaktreihe. Dann ist das Bauteil überbrückt – durch das Bauteil fließt kein Strom, der Strom nimmt den Weg über den Metallstreifen.',
      },
    ],
  },
  {
    id: 'farbcode',
    title: 'Der Farbcode der Widerstände',
    body: [
      {
        type: 'p',
        text: 'Den Wert eines Widerstands liest du an den Farbringen ab (CEI EN 60062). Bei 4 Ringen gilt: 1. und 2. Ring sind Ziffern, der 3. Ring ist der Multiplikator, der 4. Ring die Toleranz.',
      },
      {
        type: 'list',
        items: [
          'schwarz 0 · braun 1 · rot 2 · orange 3 · gelb 4',
          'grün 5 · blau 6 · violett 7 · grau 8 · weiß 9',
          'Multiplikator: Ringfarbe = Zahl der Nullen; gold bedeutet · 0,1 (M = −1), silber · 0,01 (M = −2)',
          'Toleranz gold: ±5 % · silber: ±10 % · braun: ±1 %',
        ],
      },
      {
        type: 'formula',
        tex: 'R = (10 \\cdot Z_1 + Z_2) \\cdot 10^{M}\\,\\Omega',
        spoken: 'R gleich 10 mal Ziffer 1 plus Ziffer 2, mal 10 hoch Multiplikator, in Ohm',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'gelb – violett – rot – gold: Ziffern 4 und 7, Multiplikator 10² → 4700 Ω = 4,7 kΩ, Toleranz ±5 %.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Der Toleranzring (meist gold) steht etwas abseits. Fang auf der anderen Seite an zu lesen.',
      },
    ],
  },
  {
    id: 'e-reihen',
    title: 'Normwerte: die E-Reihen',
    body: [
      {
        type: 'p',
        text: 'Widerstände gibt es nicht in jedem Wert, sondern in **Normreihen** nach CEI EN 60063. Die Reihe E12 hat 12 Werte pro Dekade:',
      },
      {
        type: 'formula',
        tex: '1{,}0 \\; 1{,}2 \\; 1{,}5 \\; 1{,}8 \\; 2{,}2 \\; 2{,}7 \\; 3{,}3 \\; 3{,}9 \\; 4{,}7 \\; 5{,}6 \\; 6{,}8 \\; 8{,}2',
        spoken: 'E12: 1,0; 1,2; 1,5; 1,8; 2,2; 2,7; 3,3; 3,9; 4,7; 5,6; 6,8; 8,2',
      },
      {
        type: 'p',
        text: 'Jeden Wert gibt es in jeder Dekade: 47 Ω, 470 Ω, 4,7 kΩ, 47 kΩ … Die Toleranz von ±10 % passt zur E12-Reihe: Die Bereiche benachbarter Werte schließen fast lückenlos aneinander an.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'kontaktreihen',
    task: 'Tippe auf verschiedene Löcher. Welche Löcher leuchten mit auf?',
    observation:
      'Immer die fünf Löcher einer Spalte (a–e oder f–j) – oder die ganze Schiene. Sie sind leitend verbunden.',
  },
  {
    id: 'farbcode-wert',
    task: 'Wähle $R_1$ und ändere seinen Wert. Welcher Ring ändert sich, wenn du von 1 kΩ auf 10 kΩ gehst?',
    observation: 'Nur der Multiplikator (3. Ring): rot wird zu orange. Die Ziffern braun – schwarz bleiben.',
  },
  {
    id: 'fehler-finden',
    task: 'Schau dir die Aufbauten 1 bis 3 an. Vergleiche den Strom im Aufbau mit dem Schaltplan und finde den Steckfehler.',
    observation:
      'Weicht der Strom ab, steckt etwas falsch. Stecken beide Beine eines Widerstands in einer Reihe, ist er überbrückt – durch ihn fließt kein Strom. In Reihe fließt dann mehr Strom, parallel weniger. Fließt gar kein Strom, ist der Kreis offen: Oft steckt ein Draht auf der falschen Seite des Mittelstegs.',
  },
];

/* ───────────── Farbcode (4 Ringe, E12) ───────────── */

const DIGIT_NAMES = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];

/** Farbringe eines E12-Werts mit 4 Ringen, Toleranz gold (±5 %) */
export function bandNames(R: number): [string, string, string, string] {
  const e = Math.floor(Math.log10(R)) - 1;
  const m = Math.round(R / 10 ** e);
  const mult = e === -1 ? 'gold' : e === -2 ? 'silber' : DIGIT_NAMES[e]!;
  return [DIGIT_NAMES[Math.floor(m / 10)]!, DIGIT_NAMES[m % 10]!, mult, 'gold'];
}
const bandsText = (R: number) => bandNames(R).join(' – ');

/** Stufe 1: Farbringe ablesen */
const readBands: ExerciseTemplate = {
  id: 'breadboard-farbcode',
  moduleId: MODULE_ID,
  title: 'Farbringe ablesen',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    const R = pickE12(rng, 10, 100e3);
    const [d1, d2, m] = bandNames(R);
    const e = Math.floor(Math.log10(R)) - 1;
    return {
      id: `breadboard-farbcode-${seed}`,
      seed,
      prompt: `Ein Widerstand hat die Farbringe **${bandsText(R)}**. Welchen Wert hat er?`,
      given: [],
      gaps: [gap('R', 'R', 'Ω', R)],
      hints: [
        'Die ersten beiden Ringe sind Ziffern: schwarz 0, braun 1, rot 2, orange 3, gelb 4, grün 5, blau 6, violett 7, grau 8, weiß 9.',
        `Der 3. Ring (${m}) sagt, mit welcher Zehnerpotenz du multiplizierst.`,
      ],
      solution: [
        `Ziffern: ${d1} → ${DIGIT_NAMES.indexOf(d1)}, ${d2} → ${DIGIT_NAMES.indexOf(d2)}`,
        `Multiplikator ${m}: $10^{${e}}$`,
        `$R = ${Math.round(R / 10 ** e)} \\cdot 10^{${e}}\\,\\Omega = ${tex(R, 'Ω')}$`,
      ],
    };
  },
};

/** Stufe 2: Toleranzbereich */
const toleranceRange: ExerciseTemplate = {
  id: 'breadboard-toleranz',
  moduleId: MODULE_ID,
  title: 'Toleranzbereich',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const R = pickE12(rng, 100, 82e3);
    return {
      id: `breadboard-toleranz-${seed}`,
      seed,
      prompt: `Ein Widerstand hat die Farbringe **${bandsText(R)}**. Der goldene Ring bedeutet ±5 %. In welchem Bereich darf der echte Wert liegen?`,
      given: [],
      gaps: [gap('Rmin', 'R_\\text{min}', 'Ω', R * 0.95), gap('Rmax', 'R_\\text{max}', 'Ω', R * 1.05)],
      hints: [
        'Lies zuerst den Nennwert ab.',
        '5 % von R sind $0{,}05 \\cdot R$. Zieh sie ab und zähl sie dazu.',
      ],
      solution: [
        `Nennwert: $R = ${tex(R, 'Ω')}$`,
        `$R_\\text{min} = 0{,}95 \\cdot R = ${tex(R * 0.95, 'Ω', 4)}$`,
        `$R_\\text{max} = 1{,}05 \\cdot R = ${tex(R * 1.05, 'Ω', 4)}$`,
      ],
    };
  },
};

/** Stufe 3: Strom im Aufbau aus den Farbringen */
const boardCurrent: ExerciseTemplate = {
  id: 'breadboard-strom',
  moduleId: MODULE_ID,
  title: 'Strom im Aufbau',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const U = rng.pick([4.5, 9, 12]);
    // Leistung je Widerstand ≤ 0,25 W: R ≥ 330 Ω reicht bei 12 V
    const R = [pickE12(rng, 330, 10e3), pickE12(rng, 330, 10e3)];
    const s = solveExercise({ kind: 'series', U, R });
    return {
      id: `breadboard-strom-${seed}`,
      seed,
      prompt: `Auf dem Steckbrett stecken zwei Widerstände in Reihe an einer Batterie mit ${fmt(U, 'V')}. R₁: **${bandsText(R[0]!)}**, R₂: **${bandsText(R[1]!)}**. Wie groß ist der Strom?`,
      given: [given('U', U, 'V')],
      gaps: [gap('I', 'I', 'A', s.Itotal)],
      hints: [
        'Lies zuerst beide Werte am Farbcode ab.',
        'In Reihe addierst du: $R_\\text{ges} = R_1 + R_2$.',
        'Dann gilt $I = \\dfrac{U}{R_\\text{ges}}$.',
      ],
      solution: [
        `$R_1 = ${tex(R[0]!, 'Ω')}$, $R_2 = ${tex(R[1]!, 'Ω')}$`,
        `$R_\\text{ges} = ${tex(s.Rtotal, 'Ω')}$`,
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

export const exercises: ExerciseTemplate[] = [readBands, toleranceRange, boardCurrent];

export const errors: ErrorTexts = {
  ...BASE_ERRORS,
  'floating-node':
    'Ein Bauteil steckt in einer Kontaktreihe, die sonst mit nichts verbunden ist. Der Stromkreis ist offen. ' +
    'Prüf, ob alle Drähte auf der richtigen Seite des Mittelstegs stecken.',
};

/** Erklärung der Steckfehler (Fehlersuche) */
export const faultTexts = {
  none: 'Richtig aufgebaut: Jedes Bein steckt in der Kontaktreihe, die zu seinem Knoten im Schaltplan gehört.',
  'same-strip':
    'Beide Beine von R₂ stecken in **derselben Kontaktreihe**. Der Metallstreifen verbindet sie direkt – R₂ ist überbrückt, durch ihn fließt kein Strom. In der Reihenschaltung fließt deshalb mehr Strom als geplant, in der Parallelschaltung weniger.',
  'across-gap':
    'Die schwarze Drahtbrücke steckt **auf der anderen Seite des Mittelstegs** (Reihe f–j). Die Hälften a–e und f–j sind nicht verbunden: Die Kontaktreihe, in der das Ende des letzten Widerstands steckt, hat keine Verbindung zur Minusschiene – der Stromkreis ist offen.',
} as const;

export const breadboard: ModuleContent = {
  id: MODULE_ID,
  title: 'Breadboard',
  explain,
  discover,
  exercises,
  errors,
};
