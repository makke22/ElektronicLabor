/** Modul 1: Ohmsches Gesetz – Erklären, Entdecken, Üben, Fehlertexte */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import {
  fmt,
  gap,
  given,
  P_MAX,
  R_MAX,
  R_MIN,
  round3,
  solveExercise,
  SUPPLY_VOLTAGES,
  tex,
  withinStudentLimits,
} from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'ohm';

export const explain: ExplainSection[] = [
  {
    id: 'grundgroessen',
    title: 'Spannung, Strom und Widerstand',
    body: [
      {
        type: 'p',
        text: 'Drei Größen beschreiben jeden Stromkreis. Du brauchst sie in jeder Aufgabe.',
      },
      {
        type: 'list',
        items: [
          '**Spannung** $U$ in Volt (V): Sie ist der Antrieb. Die Quelle „drückt“ die Elektronen durch den Kreis.',
          '**Strom** $I$ in Ampere (A): So viel Ladung fließt pro Sekunde durch den Leiter.',
          '**Widerstand** $R$ in Ohm (Ω): Er bremst den Strom.',
        ],
      },
      {
        type: 'formula',
        tex: '1\\,\\Omega = \\frac{1\\,\\mathrm{V}}{1\\,\\mathrm{A}}',
        spoken: '1 Ohm ist 1 Volt durch 1 Ampere',
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'Eine Steckdose liefert 230 V bei 50 Hz. Erst wenn du ein Gerät einsteckst und einschaltest, fließt ein Strom. Ohne geschlossenen Stromkreis gibt es keinen Strom.',
      },
    ],
  },
  {
    id: 'ohmsches-gesetz',
    title: 'Das ohmsche Gesetz',
    body: [
      {
        type: 'p',
        text: 'Bei einem Widerstand gilt: Doppelte Spannung ergibt doppelten Strom. Der Strom ist proportional zur Spannung.',
      },
      { type: 'formula', tex: 'U = R \\cdot I', spoken: 'U gleich R mal I' },
      {
        type: 'p',
        text: 'Mit dem **Formeldreieck** stellst du die Formel schnell um. Oben steht $U$, unten $R$ und $I$. Deck die gesuchte Größe ab:',
      },
      {
        type: 'list',
        items: ['$U = R \\cdot I$', '$I = \\dfrac{U}{R}$', '$R = \\dfrac{U}{I}$'],
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'Ein 9-V-Block liegt an $R = 470\\,\\Omega$. Dann fließt $I = \\frac{9\\,\\mathrm{V}}{470\\,\\Omega} \\approx 19{,}1\\,\\mathrm{mA}$.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Rechne immer in Grundeinheiten: V, A, Ω. Wandle kΩ und mA vorher um.',
      },
    ],
  },
  {
    id: 'kennlinie',
    title: 'Die U-I-Kennlinie',
    body: [
      {
        type: 'p',
        text: 'Du misst bei mehreren Spannungen den Strom und trägst die Punkte in ein Diagramm ein. Bei einem ohmschen Widerstand liegen alle Punkte auf einer **Geraden durch den Nullpunkt**.',
      },
      { type: 'formula', tex: 'R = \\frac{U}{I}', spoken: 'R gleich U durch I' },
      {
        type: 'p',
        text: 'Je kleiner der Widerstand, desto steiler steigt die Gerade. Aus jedem Messpunkt kannst du $R$ berechnen.',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'Du misst 4,5 V und 9,6 mA, dann 9 V und 19,1 mA. Beide Punkte ergeben etwa 470 Ω.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Eine Glühlampe ist kein ohmscher Widerstand: Wird der Draht heiß, steigt sein Widerstand. Die Kennlinie wird krumm.',
      },
    ],
  },
  {
    id: 'leistung',
    title: 'Elektrische Leistung',
    body: [
      {
        type: 'p',
        text: 'Ein Widerstand wandelt elektrische Energie in Wärme um. Wie viel pro Sekunde, sagt die **Leistung** $P$ in Watt (W).',
      },
      { type: 'formula', tex: 'P = U \\cdot I', spoken: 'P gleich U mal I' },
      {
        type: 'p',
        text: 'Mit dem ohmschen Gesetz gilt auch $P = I^2 \\cdot R$ und $P = \\frac{U^2}{R}$.',
      },
      {
        type: 'example',
        title: 'Wasserkocher',
        text: 'Ein Wasserkocher hat 2000 W am Netz mit 230 V. Er zieht $I = \\frac{2000\\,\\mathrm{W}}{230\\,\\mathrm{V}} \\approx 8{,}7\\,\\mathrm{A}$.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Schüler-Widerstände halten meist nur **0,25 W** aus. Bei mehr Leistung werden sie heiß und brennen durch.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'r-verdoppeln',
    task: 'Verdopple $R$ – was passiert mit $I$?',
    observation: 'Der Strom halbiert sich. Die Spannung bleibt gleich.',
  },
  {
    id: 'u-verdoppeln',
    task: 'Lass $R$ gleich und verdopple die Spannung $U$.',
    observation: 'Der Strom verdoppelt sich. $I$ ist proportional zu $U$.',
  },
  {
    id: 'leistung-quadrat',
    task: 'Beobachte $P$, während du $U$ von 4,5 V auf 9 V erhöhst.',
    observation:
      'Die Leistung wird viermal so groß. Doppelte Spannung bedeutet doppelten Strom – und $P = U \\cdot I$.',
  },
  {
    id: 'kennlinie-punkte',
    task: 'Nimm drei Messpunkte für die U-I-Kennlinie auf.',
    observation: 'Alle Punkte liegen auf einer Geraden durch den Nullpunkt.',
  },
  {
    id: 'kennlinie-vergleich',
    task: 'Vergleiche die Kennlinien von 1 kΩ und 2,2 kΩ.',
    observation: 'Beim kleineren Widerstand ist die Gerade steiler: Bei gleicher Spannung fließt mehr Strom.',
  },
];

/** Widerstand passend zur Spannung (0,25 W, 1 A) */
function drawUR(seed: number, rMin = R_MIN, rMax = R_MAX) {
  const rng = createRng(seed);
  return drawUntil(
    rng,
    (r) => ({ U: r.pick(SUPPLY_VOLTAGES), R: pickE12(r, rMin, rMax) }),
    ({ U, R }) => withinStudentLimits(solveExercise({ kind: 'ohm', U, R: [R] }), 1),
  );
}

const current: ExerciseTemplate = {
  id: 'ohm-strom',
  moduleId: MODULE_ID,
  title: 'Strom berechnen',
  level: 1,
  generate(seed) {
    const { U, R } = drawUR(seed);
    const s = solveExercise({ kind: 'ohm', U, R: [R] });
    return {
      id: `ohm-strom-${seed}`,
      seed,
      prompt: `Ein Widerstand mit ${fmt(R, 'Ω')} liegt an ${fmt(U, 'V')}. Wie groß ist der Strom?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω')],
      gaps: [gap('I', 'I', 'A', s.I(1))],
      hints: [
        'Deck im Formeldreieck $I$ ab: $I = \\dfrac{U}{R}$.',
        `Setz in Grundeinheiten ein: $R = ${R}\\,\\Omega$. Das Ergebnis ist in A. Rechne dann in die Einheit neben dem Eingabefeld um (1 A = 1000 mA = 1 000 000 µA).`,
      ],
      solution: [
        '$I = \\dfrac{U}{R}$',
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(s.I(1), 'A')}$`,
      ],
      circuit: { kind: 'ohm', U, R: [R] },
    };
  },
};

const voltage: ExerciseTemplate = {
  id: 'ohm-spannung',
  moduleId: MODULE_ID,
  title: 'Spannung berechnen',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    const { R, I } = drawUntil(
      rng,
      (r) => ({ R: pickE12(r, 100, 2200), I: pickE12(r, 1e-3, 22e-3) }),
      ({ R, I }) => {
        const s = solveExercise({ kind: 'ohm', U: 0, R: [R] }, I);
        return withinStudentLimits(s, 1) && s.Utotal >= 1 && s.Utotal <= 24;
      },
    );
    const s = solveExercise({ kind: 'ohm', U: 0, R: [R] }, I);
    return {
      id: `ohm-spannung-${seed}`,
      seed,
      prompt: `Durch einen Widerstand mit ${fmt(R, 'Ω')} fließen ${fmt(I, 'A')}. Welche Spannung liegt am Widerstand?`,
      given: [given('R', R, 'Ω'), given('I', I, 'A')],
      gaps: [gap('U', 'U', 'V', s.Utotal, 'V')],
      hints: [
        'Deck im Formeldreieck $U$ ab: $U = R \\cdot I$.',
        `Wandle den Strom in Ampere um: $I = ${tex(I, 'A')} = ${String(I).replace('.', '{,}')}\\,\\mathrm{A}$.`,
      ],
      solution: ['$U = R \\cdot I$', `$U = ${tex(R, 'Ω')} \\cdot ${tex(I, 'A')} = ${tex(s.Utotal, 'V')}$`],
      circuit: { kind: 'ohm', U: s.Utotal, R: [R] },
    };
  },
};

const resistance: ExerciseTemplate = {
  id: 'ohm-widerstand',
  moduleId: MODULE_ID,
  title: 'Widerstand bestimmen',
  level: 2,
  generate(seed) {
    const { U, R } = drawUR(seed, 100, R_MAX);
    const s = solveExercise({ kind: 'ohm', U, R: [R] });
    const Imeas = round3(s.I(1));
    return {
      id: `ohm-widerstand-${seed}`,
      seed,
      prompt: `Du legst ${fmt(U, 'V')} an einen unbekannten Widerstand. Das Amperemeter zeigt ${fmt(Imeas, 'A')}. Wie groß ist der Widerstand?`,
      given: [given('U', U, 'V'), given('I', Imeas, 'A')],
      gaps: [gap('R', 'R', 'Ω', R)],
      hints: [
        'Deck im Formeldreieck $R$ ab: $R = \\dfrac{U}{I}$.',
        'Rechne den Strom zuerst in Ampere um. Das Ergebnis ist dann in Ω – teile durch 1000 für kΩ.',
        'Der Wert liegt nahe an einem Normwert der E12-Reihe.',
      ],
      solution: [
        '$R = \\dfrac{U}{I}$',
        `$R = \\dfrac{${tex(U, 'V')}}{${tex(Imeas, 'A')}} \\approx ${tex(R, 'Ω')}$`,
        `Das ist der E12-Normwert ${fmt(R, 'Ω')}.`,
      ],
      circuit: { kind: 'ohm', U, R: [R] },
    };
  },
};

const power: ExerciseTemplate = {
  id: 'ohm-leistung',
  moduleId: MODULE_ID,
  title: 'Strom und Leistung',
  level: 2,
  generate(seed) {
    const { U, R } = drawUR(seed + 7919);
    const s = solveExercise({ kind: 'ohm', U, R: [R] });
    return {
      id: `ohm-leistung-${seed}`,
      seed,
      prompt: `An einem Widerstand mit ${fmt(R, 'Ω')} liegen ${fmt(U, 'V')}. Berechne den Strom und die Leistung, die der Widerstand in Wärme umsetzt.`,
      given: [given('U', U, 'V'), given('R', R, 'Ω')],
      gaps: [gap('I', 'I', 'A', s.I(1)), gap('P', 'P', 'W', s.P(1))],
      hints: [
        'Berechne zuerst den Strom mit $I = \\dfrac{U}{R}$.',
        'Dann gilt $P = U \\cdot I$. Rechne mit dem ungerundeten Strom weiter.',
      ],
      solution: [
        `$I = \\dfrac{U}{R} = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(s.I(1), 'A')}$`,
        `$P = U \\cdot I = ${tex(U, 'V')} \\cdot ${tex(s.I(1), 'A')} = ${tex(s.P(1), 'W')}$`,
        `Kontrolle: $P = \\dfrac{U^2}{R}$ ergibt denselben Wert.`,
      ],
      circuit: { kind: 'ohm', U, R: [R] },
    };
  },
};

const rating: ExerciseTemplate = {
  id: 'ohm-belastbarkeit',
  moduleId: MODULE_ID,
  title: 'Belastbarkeit 0,25 W',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const R = pickE12(rng, 47, 2200);
    const Umax = Math.sqrt(P_MAX * R);
    const s = solveExercise({ kind: 'ohm', U: Umax, R: [R] });
    return {
      id: `ohm-belastbarkeit-${seed}`,
      seed,
      prompt: `Ein Widerstand mit ${fmt(R, 'Ω')} darf höchstens ${fmt(P_MAX, 'W')} in Wärme umsetzen. Welche Spannung darfst du höchstens anlegen? Welcher Strom fließt dann?`,
      given: [given('R', R, 'Ω'), given('P_\\text{max}', P_MAX, 'W')],
      gaps: [gap('Umax', 'U_\\text{max}', 'V', s.Utotal, 'V'), gap('Imax', 'I_\\text{max}', 'A', s.I(1))],
      hints: [
        'Verbinde $P = U \\cdot I$ mit $I = \\dfrac{U}{R}$. Dann gilt $P = \\dfrac{U^2}{R}$.',
        'Stell nach $U$ um: $U = \\sqrt{P \\cdot R}$.',
        'Den Strom bekommst du mit $I = \\dfrac{U}{R}$ oder $I = \\sqrt{\\dfrac{P}{R}}$.',
      ],
      solution: [
        '$P = \\dfrac{U^2}{R} \\Rightarrow U_\\text{max} = \\sqrt{P_\\text{max} \\cdot R}$',
        `$U_\\text{max} = \\sqrt{${tex(P_MAX, 'W')} \\cdot ${tex(R, 'Ω')}} = ${tex(s.Utotal, 'V')}$`,
        `$I_\\text{max} = \\dfrac{U_\\text{max}}{R} = ${tex(s.I(1), 'A')}$`,
        'Bei mehr Spannung wird der Widerstand zu heiß.',
      ],
      circuit: { kind: 'ohm', U: s.Utotal, R: [R] },
    };
  },
};

const characteristic: ExerciseTemplate = {
  id: 'ohm-kennlinie',
  moduleId: MODULE_ID,
  title: 'Kennlinie: vom Messpunkt zum Strom',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const { U1, U2, R } = drawUntil(
      rng,
      (r) => {
        const i = r.int(0, SUPPLY_VOLTAGES.length - 2);
        const U1 = SUPPLY_VOLTAGES[i] ?? 4.5;
        const U2 = SUPPLY_VOLTAGES[r.int(i + 1, SUPPLY_VOLTAGES.length - 1)] ?? 24;
        return { U1, U2, R: pickE12(r, 100, R_MAX) };
      },
      ({ U2, R }) => withinStudentLimits(solveExercise({ kind: 'ohm', U: U2, R: [R] }), 1),
    );
    const s1 = solveExercise({ kind: 'ohm', U: U1, R: [R] });
    const s2 = solveExercise({ kind: 'ohm', U: U2, R: [R] });
    const I1 = round3(s1.I(1));
    return {
      id: `ohm-kennlinie-${seed}`,
      seed,
      prompt: `Für die Kennlinie misst du bei ${fmt(U1, 'V')} einen Strom von ${fmt(I1, 'A')}. Wie groß ist der Widerstand? Welcher Strom fließt bei ${fmt(U2, 'V')}?`,
      given: [given('U_1', U1, 'V'), given('I_1', I1, 'A'), given('U_2', U2, 'V')],
      gaps: [gap('R', 'R', 'Ω', R), gap('I2', 'I_2', 'A', s2.I(1))],
      hints: [
        'Aus dem Messpunkt bekommst du $R = \\dfrac{U_1}{I_1}$.',
        'Der Widerstand bleibt gleich. Also gilt $I_2 = \\dfrac{U_2}{R}$.',
        'Schneller: Die Spannung wächst um den Faktor $\\frac{U_2}{U_1}$ – der Strom auch.',
      ],
      solution: [
        `$R = \\dfrac{U_1}{I_1} = \\dfrac{${tex(U1, 'V')}}{${tex(I1, 'A')}} \\approx ${tex(R, 'Ω')}$`,
        `$I_2 = \\dfrac{U_2}{R} = \\dfrac{${tex(U2, 'V')}}{${tex(R, 'Ω')}} = ${tex(s2.I(1), 'A')}$`,
        'Die Punkte liegen auf einer Geraden durch den Nullpunkt.',
      ],
      circuit: { kind: 'ohm', U: U2, R: [R] },
    };
  },
};

export const exercises: ExerciseTemplate[] = [current, voltage, resistance, power, rating, characteristic];

export const errors = {
  ...BASE_ERRORS,
  'short-circuit':
    'Kurzschluss! Statt durch den Widerstand fließt der Strom direkt von Plus nach Minus ({current}). ' +
    'Nach dem ohmschen Gesetz wird $I$ riesig, wenn $R$ fast null ist. Entferne die direkte Verbindung.',
};

export const ohm: ModuleContent = {
  id: MODULE_ID,
  title: 'Ohmsches Gesetz',
  explain,
  discover,
  exercises,
  errors,
};
