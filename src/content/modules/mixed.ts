/** Modul 4: Gemischte Schaltungen – Reihe und parallel kombiniert, Schritt für Schritt vereinfachen */
import type { MixedTopology } from '../../engine';
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import type { Rng } from '../exercise/rng';
import {
  fmt,
  gap,
  given,
  solveExercise,
  sub,
  SUPPLY_VOLTAGES,
  tex,
  withinStudentLimits,
} from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, GivenValue, ModuleContent } from '../types';

const MODULE_ID = 'mixed';

export const explain: ExplainSection[] = [
  {
    id: 'erkennen',
    title: 'Reihe oder parallel?',
    body: [
      {
        type: 'p',
        text: 'In einer gemischten Schaltung gibt es Teile in Reihe und Teile parallel. Bevor du rechnest, schaust du genau hin:',
      },
      {
        type: 'list',
        items: [
          '**In Reihe:** Zwei Widerstände liegen hintereinander, dazwischen zweigt nichts ab. Durch beide fließt **derselbe Strom**.',
          '**Parallel:** Zwei Widerstände hängen an denselben zwei Knoten. An beiden liegt **dieselbe Spannung**.',
          'Ein Knoten ist eine Stelle, an der sich die Leitung verzweigt. Im Schaltplan ist er ein dicker Punkt.',
        ],
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'In der Hausinstallation hängen Lampe und Steckdose parallel am Netz (230 V, 50 Hz). Die lange Zuleitung hat selbst einen kleinen Widerstand. Sie liegt in Reihe zu allen Geräten – das ist eine gemischte Schaltung.',
      },
    ],
  },
  {
    id: 'vereinfachen',
    title: 'Schritt für Schritt vereinfachen',
    body: [
      {
        type: 'p',
        text: 'Den Gesamtwiderstand findest du **von innen nach außen**. Such eine Gruppe, die nur aus einfachen Widerständen besteht – entweder in Reihe oder parallel. Ersetze sie durch ihren **Ersatzwiderstand** und zeichne die Schaltung neu. Dann suchst du die nächste Gruppe.',
      },
      {
        type: 'formula',
        tex: 'R_{23} = \\frac{R_2 \\cdot R_3}{R_2 + R_3}',
        spoken: 'R 2 3 gleich R 2 mal R 3 durch R 2 plus R 3',
      },
      {
        type: 'p',
        text: 'Diese Formel gilt für genau zwei parallele Widerstände. Bei mehr Zweigen rechnest du mit $\\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots$',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: '$R_1 = 100\\,\\Omega$ liegt in Reihe mit $R_2 = 220\\,\\Omega$ parallel zu $R_3 = 330\\,\\Omega$. Zuerst die parallele Gruppe: $R_{23} = 132\\,\\Omega$. Dann die Reihe: $R_\\text{ges} = 100\\,\\Omega + 132\\,\\Omega = 232\\,\\Omega$.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: '**Kontrolle:** Parallele Widerstände ergeben weniger als der kleinste von ihnen. Widerstände in Reihe ergeben mehr als der größte.',
      },
    ],
  },
  {
    id: 'zurueckrechnen',
    title: 'Zurückrechnen: Strom und Spannungen',
    body: [
      {
        type: 'p',
        text: 'Mit $R_\\text{ges}$ kennst du den Strom aus der Quelle. Er bleibt bei jedem Vereinfachungsschritt gleich:',
      },
      { type: 'formula', tex: 'I = \\frac{U}{R_\\text{ges}}', spoken: 'I gleich U durch R gesamt' },
      {
        type: 'p',
        text: 'Dann gehst du die Schritte rückwärts. Durch $R_1$ fließt $I$, also ist $U_1 = R_1 \\cdot I$. An der parallelen Gruppe liegt $U_{23} = R_{23} \\cdot I$, an $R_2$ und an $R_3$ gleich. Kontrolle: $U_1 + U_{23} = U$. Die Teilströme sind $I_2 = \\frac{U_{23}}{R_2}$ und $I_3 = \\frac{U_{23}}{R_3}$.',
      },
      {
        type: 'example',
        title: 'Beispiel (wie oben, an 12 V)',
        text: '$I = 51{,}7\\,\\mathrm{mA}$, $U_1 = 5{,}17\\,\\mathrm{V}$, $U_{23} = 6{,}83\\,\\mathrm{V}$, $I_2 = 31{,}0\\,\\mathrm{mA}$, $I_3 = 20{,}7\\,\\mathrm{mA}$. Kontrolle mit der Knotenregel: $31{,}0\\,\\mathrm{mA} + 20{,}7\\,\\mathrm{mA} = 51{,}7\\,\\mathrm{mA}$.',
      },
    ],
  },
  {
    id: 'gruppen',
    title: 'Mehrere Gruppen',
    body: [
      {
        type: 'p',
        text: 'Gibt es mehrere Gruppen nebeneinander, fasst du eine nach der anderen zusammen. Bei $(R_1 \\parallel R_2)$ in Reihe mit $(R_3 \\parallel R_4)$ rechnest du zuerst $R_{12}$, dann $R_{34}$ und zuletzt die Reihe:',
      },
      {
        type: 'formula',
        tex: 'R_\\text{ges} = R_{12} + R_{34}',
        spoken: 'R gesamt gleich R 1 2 plus R 3 4',
      },
      {
        type: 'p',
        text: 'Bei $(R_1 + R_2) \\parallel R_3$ liegt an beiden Zweigen die volle Spannung $U$. Du rechnest $I_{12} = U / R_{12}$ und $I_3 = U / R_3$.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Zwei gleiche Widerstände parallel ergeben genau die Hälfte: $1\\,\\mathrm{k\\Omega} \\parallel 1\\,\\mathrm{k\\Omega} = 500\\,\\Omega$.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'schritte',
    task: 'Wähl **R₁ + (R₂ ∥ R₃)** und fasse Schritt für Schritt zusammen. Beobachte den Strom $I$.',
    observation:
      'Bei jedem Schritt wird die Schaltung einfacher, aber $I$ bleibt gleich. Der Ersatzwiderstand verhält sich für die Quelle genau wie die Gruppe.',
  },
  {
    id: 'reihenfolge',
    task: 'Wähl **(R₁ + R₂) ∥ R₃**. Welche Gruppe wird zuerst zusammengefasst – und warum?',
    observation:
      'Zuerst $R_1$ und $R_2$: Sie liegen im selben Zweig hintereinander. Erst danach ist der Zweig ein einzelner Widerstand, der parallel zu $R_3$ liegt.',
  },
  {
    id: 'spannungen',
    task: 'Bleib bei **R₁ + (R₂ ∥ R₃)** in Schritt 0 (Ausgangsschaltung). Vergleiche $U_2$ mit $U_3$ und rechne $U_1 + U_2$.',
    observation:
      'An $R_2$ und $R_3$ liegt dieselbe Spannung, weil sie parallel sind. Und $U_1 + U_2$ ergibt genau $U$ (Maschenregel).',
  },
  {
    id: 'gross',
    task: 'Bei **R₁ + (R₂ ∥ R₃)**: Stell $R_3$ auf 10 kΩ und $R_2$ auf 100 Ω. Wie groß ist $R_{23}$?',
    observation:
      'Etwa 99 Ω, also fast genau 100 Ω. Ein sehr großer Widerstand parallel ändert kaum etwas – durch ihn fließt nur wenig Strom.',
  },
  {
    id: 'gleich',
    task: 'Wähl **(R₁ ∥ R₂) + (R₃ ∥ R₄)** und stell alle vier Widerstände auf denselben Wert. Was kommt für $R_\\text{ges}$ heraus?',
    observation:
      'Genau der Wert eines Widerstands: Jede parallele Gruppe ergibt die Hälfte, und zwei Hälften in Reihe ergeben wieder das Ganze.',
  },
];

/** Werte für eine Grundschaltung: E12 100 Ω … 10 kΩ, Strom und Leistung in Lehrlingsgrenzen */
function drawMixed(
  rng: Rng,
  topology: MixedTopology,
  n: number,
  voltages: readonly number[] = SUPPLY_VOLTAGES,
) {
  return drawUntil(
    rng,
    (r) => ({ U: r.pick(voltages), R: Array.from({ length: n }, () => pickE12(r, 100, 10e3)) }),
    ({ U, R }) => withinStudentLimits(solveExercise({ kind: 'mixed', topology, U, R }), n),
  );
}

const rList = (R: number[]): string => R.map((r, k) => `R${sub(k + 1)} = ${fmt(r, 'Ω')}`).join(', ');
const rGiven = (R: number[]): GivenValue[] => R.map((r, k) => given(`R_${k + 1}`, r, 'Ω'));
const par = (a: number, b: number) => (a * b) / (a + b);

const ersatzA: ExerciseTemplate = {
  id: 'mixed-ersatz-a',
  moduleId: MODULE_ID,
  title: 'Ersatzwiderstand: R₁ + (R₂ ∥ R₃)',
  level: 1,
  generate(seed) {
    const { U, R } = drawMixed(createRng(seed), 'r1-r23', 3);
    const [R1, R2, R3] = R as [number, number, number];
    const s = solveExercise({ kind: 'mixed', topology: 'r1-r23', U, R });
    const R23 = par(R2, R3);
    return {
      id: `mixed-ersatz-a-${seed}`,
      seed,
      prompt: `$R_1$ liegt in Reihe mit der Parallelschaltung aus $R_2$ und $R_3$ (${rList(R)}). Berechne zuerst $R_{23}$, dann den Gesamtwiderstand.`,
      given: rGiven(R),
      gaps: [gap('R23', 'R_{23}', 'Ω', R23), gap('Rges', 'R_\\text{ges}', 'Ω', s.Rtotal)],
      hints: [
        'Von innen nach außen: Zuerst die parallele Gruppe, $R_{23} = \\dfrac{R_2 \\cdot R_3}{R_2 + R_3}$.',
        'Danach liegt $R_{23}$ in Reihe mit $R_1$: $R_\\text{ges} = R_1 + R_{23}$.',
      ],
      solution: [
        `$R_{23} = \\dfrac{${tex(R2, 'Ω')} \\cdot ${tex(R3, 'Ω')}}{${tex(R2, 'Ω')} + ${tex(R3, 'Ω')}} = ${tex(R23, 'Ω')}$`,
        `$R_\\text{ges} = R_1 + R_{23} = ${tex(R1, 'Ω')} + ${tex(R23, 'Ω')} = ${tex(s.Rtotal, 'Ω')}$`,
      ],
      circuit: { kind: 'mixed', topology: 'r1-r23', U, R },
    };
  },
};

const ersatzB: ExerciseTemplate = {
  id: 'mixed-ersatz-b',
  moduleId: MODULE_ID,
  title: 'Ersatzwiderstand: (R₁ + R₂) ∥ R₃',
  level: 1,
  generate(seed) {
    const { U, R } = drawMixed(createRng(seed + 101), 'r12-r3', 3);
    const [R1, R2, R3] = R as [number, number, number];
    const s = solveExercise({ kind: 'mixed', topology: 'r12-r3', U, R });
    const R12 = R1 + R2;
    return {
      id: `mixed-ersatz-b-${seed}`,
      seed,
      prompt: `$R_1$ und $R_2$ liegen in Reihe. Dieser Zweig ist parallel zu $R_3$ geschaltet (${rList(R)}). Berechne $R_{12}$ und den Gesamtwiderstand.`,
      given: rGiven(R),
      gaps: [gap('R12', 'R_{12}', 'Ω', R12), gap('Rges', 'R_\\text{ges}', 'Ω', s.Rtotal)],
      hints: [
        '$R_1$ und $R_2$ liegen im selben Zweig hintereinander: $R_{12} = R_1 + R_2$.',
        'Jetzt liegen $R_{12}$ und $R_3$ parallel: $R_\\text{ges} = \\dfrac{R_{12} \\cdot R_3}{R_{12} + R_3}$.',
      ],
      solution: [
        `$R_{12} = ${tex(R1, 'Ω')} + ${tex(R2, 'Ω')} = ${tex(R12, 'Ω')}$`,
        `$R_\\text{ges} = \\dfrac{${tex(R12, 'Ω')} \\cdot ${tex(R3, 'Ω')}}{${tex(R12, 'Ω')} + ${tex(R3, 'Ω')}} = ${tex(s.Rtotal, 'Ω')}$`,
      ],
      circuit: { kind: 'mixed', topology: 'r12-r3', U, R },
    };
  },
};

const strom: ExerciseTemplate = {
  id: 'mixed-strom',
  moduleId: MODULE_ID,
  title: 'Strom und Teilspannungen',
  level: 2,
  generate(seed) {
    const { U, R } = drawMixed(createRng(seed + 211), 'r1-r23', 3);
    const s = solveExercise({ kind: 'mixed', topology: 'r1-r23', U, R });
    const U23 = s.U(2);
    return {
      id: `mixed-strom-${seed}`,
      seed,
      prompt: `An ${fmt(U, 'V')} liegt $R_1$ in Reihe mit $R_2 \\parallel R_3$ (${rList(R)}). Wie groß sind der Strom $I$ aus der Quelle und die Spannungen $U_1$ und $U_{23}$?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [gap('I', 'I', 'A', s.Itotal), gap('U1', 'U_1', 'V', s.U(1)), gap('U23', 'U_{23}', 'V', U23)],
      hints: [
        'Berechne zuerst $R_{23}$ und $R_\\text{ges} = R_1 + R_{23}$. Dann ist $I = \\dfrac{U}{R_\\text{ges}}$.',
        'Durch $R_1$ fließt der ganze Strom: $U_1 = R_1 \\cdot I$.',
        'An der parallelen Gruppe liegt $U_{23} = R_{23} \\cdot I$. Kontrolle mit der Maschenregel: $U_1 + U_{23} = U$.',
      ],
      solution: [
        `$R_{23} = ${tex(par(R[1]!, R[2]!), 'Ω')}$, $R_\\text{ges} = ${tex(s.Rtotal, 'Ω')}$`,
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        `$U_1 = ${tex(R[0]!, 'Ω')} \\cdot ${tex(s.Itotal, 'A')} = ${tex(s.U(1), 'V')}$`,
        `$U_{23} = R_{23} \\cdot I = ${tex(par(R[1]!, R[2]!), 'Ω')} \\cdot ${tex(s.Itotal, 'A')} = ${tex(U23, 'V')}$`,
        `Kontrolle: $U_1 + U_{23} = ${tex(s.U(1), 'V')} + ${tex(U23, 'V')} \\approx ${tex(U, 'V')}$`,
      ],
      circuit: { kind: 'mixed', topology: 'r1-r23', U, R },
    };
  },
};

const teilstroeme: ExerciseTemplate = {
  id: 'mixed-teilstroeme',
  moduleId: MODULE_ID,
  title: 'Teilströme in der Gruppe',
  level: 3,
  generate(seed) {
    const { U, R } = drawMixed(createRng(seed + 307), 'r1-r23', 3);
    const s = solveExercise({ kind: 'mixed', topology: 'r1-r23', U, R });
    const U23 = s.U(2);
    return {
      id: `mixed-teilstroeme-${seed}`,
      seed,
      prompt: `An ${fmt(U, 'V')} liegt $R_1$ in Reihe mit $R_2 \\parallel R_3$ (${rList(R)}). Welche Ströme fließen durch $R_2$ und durch $R_3$?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [gap('I', 'I', 'A', s.Itotal), gap('I2', 'I_2', 'A', s.I(2)), gap('I3', 'I_3', 'A', s.I(3))],
      hints: [
        'Erst vereinfachen: $R_{23}$, $R_\\text{ges}$ und $I = \\dfrac{U}{R_\\text{ges}}$.',
        'Dann zurückrechnen: $U_{23} = R_{23} \\cdot I$. Diese Spannung liegt an $R_2$ und an $R_3$.',
        'Teilströme mit dem ohmschen Gesetz: $I_2 = \\dfrac{U_{23}}{R_2}$. Kontrolle: $I_2 + I_3 = I$.',
      ],
      solution: [
        `$R_{23} = ${tex(par(R[1]!, R[2]!), 'Ω')}$, $R_\\text{ges} = ${tex(s.Rtotal, 'Ω')}$, $I = ${tex(s.Itotal, 'A')}$`,
        `$U_{23} = R_{23} \\cdot I = ${tex(U23, 'V')}$`,
        `$I_2 = \\dfrac{${tex(U23, 'V')}}{${tex(R[1]!, 'Ω')}} = ${tex(s.I(2), 'A')}$, $I_3 = \\dfrac{${tex(U23, 'V')}}{${tex(R[2]!, 'Ω')}} = ${tex(s.I(3), 'A')}$`,
      ],
      circuit: { kind: 'mixed', topology: 'r1-r23', U, R },
    };
  },
};

const vier: ExerciseTemplate = {
  id: 'mixed-vier',
  moduleId: MODULE_ID,
  title: 'Zwei Gruppen in Reihe',
  level: 3,
  generate(seed) {
    const { U, R } = drawMixed(createRng(seed + 401), 'r12-r34', 4);
    const [R1, R2, R3, R4] = R as [number, number, number, number];
    const s = solveExercise({ kind: 'mixed', topology: 'r12-r34', U, R });
    const R12 = par(R1, R2);
    const R34 = par(R3, R4);
    return {
      id: `mixed-vier-${seed}`,
      seed,
      prompt: `An ${fmt(U, 'V')} liegen zwei Gruppen in Reihe: $R_1 \\parallel R_2$ und $R_3 \\parallel R_4$ (${rList(R)}). Berechne $R_\\text{ges}$, den Strom $I$ und die Spannung $U_{12}$ an der ersten Gruppe.`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [
        gap('Rges', 'R_\\text{ges}', 'Ω', s.Rtotal),
        gap('I', 'I', 'A', s.Itotal),
        gap('U12', 'U_{12}', 'V', s.U(1)),
      ],
      hints: [
        'Fasse jede Gruppe für sich zusammen: $R_{12}$ und $R_{34}$. Dann $R_\\text{ges} = R_{12} + R_{34}$.',
        '$I = \\dfrac{U}{R_\\text{ges}}$ fließt durch beide Gruppen.',
        '$U_{12} = R_{12} \\cdot I$.',
      ],
      solution: [
        `$R_{12} = ${tex(R12, 'Ω')}$, $R_{34} = ${tex(R34, 'Ω')}$`,
        `$R_\\text{ges} = ${tex(R12, 'Ω')} + ${tex(R34, 'Ω')} = ${tex(s.Rtotal, 'Ω')}$`,
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        `$U_{12} = ${tex(R12, 'Ω')} \\cdot ${tex(s.Itotal, 'A')} = ${tex(s.U(1), 'V')}$`,
      ],
      circuit: { kind: 'mixed', topology: 'r12-r34', U, R },
    };
  },
};

export const exercises: ExerciseTemplate[] = [ersatzA, ersatzB, strom, teilstroeme, vier];

export const errors = { ...BASE_ERRORS };

export const mixed: ModuleContent = {
  id: MODULE_ID,
  title: 'Gemischte Schaltungen',
  explain,
  discover,
  exercises,
  errors,
};
