/** Modul 3: Parallelschaltung – Erklären, Entdecken, Üben, Fehlertexte */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import type { Rng } from '../exercise/rng';
import {
  fmt,
  gap,
  given,
  round4,
  solveExercise,
  sub,
  SUPPLY_VOLTAGES,
  tex,
  withinStudentLimits,
} from '../exercise/helpers';
import type { Solved } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, GivenValue, ModuleContent } from '../types';

const MODULE_ID = 'parallel';

export const explain: ExplainSection[] = [
  {
    id: 'spannung',
    title: 'Überall dieselbe Spannung',
    body: [
      {
        type: 'p',
        text: 'In der Parallelschaltung liegen die Widerstände nebeneinander. Jeder ist direkt mit beiden Polen der Quelle verbunden. Darum liegt an **jedem Widerstand dieselbe Spannung**.',
      },
      { type: 'formula', tex: 'U = U_1 = U_2 = U_3', spoken: 'U gleich U 1 gleich U 2 gleich U 3' },
      {
        type: 'example',
        title: 'Steckdosen im Haus',
        text: 'Alle Geräte im Haus hängen parallel am Netz. Jedes bekommt 230 V bei 50 Hz. Schaltest du die Lampe aus, läuft der Kühlschrank trotzdem weiter.',
      },
    ],
  },
  {
    id: 'knotenregel',
    title: 'Knotenregel: Der Strom teilt sich auf',
    body: [
      {
        type: 'p',
        text: 'An einem **Knoten** verzweigt sich der Strom. Was hineinfließt, fließt auch wieder hinaus. Es geht kein Strom verloren. Das ist die Knotenregel (1. kirchhoffsches Gesetz).',
      },
      { type: 'formula', tex: 'I = I_1 + I_2 + I_3', spoken: 'I gleich I 1 plus I 2 plus I 3' },
      {
        type: 'p',
        text: 'Jeden Teilstrom berechnest du mit dem ohmschen Gesetz: $I_1 = \\frac{U}{R_1}$. Durch den kleinsten Widerstand fließt der größte Strom.',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'An 12 V liegen 1 kΩ und 2 kΩ parallel. Die Teilströme sind 12 mA und 6 mA. Aus der Quelle kommen 18 mA.',
      },
    ],
  },
  {
    id: 'ersatzwiderstand',
    title: 'Der Ersatzwiderstand',
    body: [
      {
        type: 'p',
        text: 'Jeder zusätzliche Zweig ist ein weiterer Weg für den Strom. Der Gesamtstrom wird größer – also wird der Ersatzwiderstand kleiner. Du addierst die Kehrwerte:',
      },
      {
        type: 'formula',
        tex: '\\frac{1}{R_\\text{ges}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}',
        spoken: '1 durch R gesamt gleich 1 durch R 1 plus 1 durch R 2 plus 1 durch R 3',
      },
      {
        type: 'p',
        text: 'Für genau zwei Widerstände geht es schneller: $R_\\text{ges} = \\frac{R_1 \\cdot R_2}{R_1 + R_2}$.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: '**Kontrolle:** $R_\\text{ges}$ ist immer kleiner als der kleinste Einzelwiderstand. Ist dein Ergebnis größer, hast du dich verrechnet.',
      },
    ],
  },
  {
    id: 'stromteiler',
    title: 'Der Stromteiler',
    body: [
      {
        type: 'p',
        text: 'Zwei parallele Widerstände teilen den Gesamtstrom auf. Der Strom nimmt bevorzugt den leichteren Weg.',
      },
      {
        type: 'formula',
        tex: '\\frac{I_1}{I_2} = \\frac{R_2}{R_1}',
        spoken: 'I 1 durch I 2 gleich R 2 durch R 1',
      },
      {
        type: 'p',
        text: 'Die Ströme verhalten sich **umgekehrt** wie die Widerstände. Halber Widerstand bedeutet doppelten Strom.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Viele Geräte an einer Mehrfachsteckdose bedeuten viele Teilströme. Der Gesamtstrom in der Zuleitung kann zu groß werden. Dann löst der Leitungsschutzschalter aus.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'spannung-messen',
    task: 'Nimm das Amperemeter heraus (Messstelle „Ohne“) und schalte „Werte im Schaltplan zeigen“ ein. Vergleiche die Spannungen $U_1$, $U_2$ … mit $U$.',
    observation: 'An jedem Widerstand liegt dieselbe Spannung wie an der Quelle.',
  },
  {
    id: 'zweig-dazu',
    task: 'Nimm das Amperemeter heraus und lass die Werte im Schaltplan anzeigen. Schalte dann einen weiteren Widerstand parallel. Was passiert mit dem Gesamtstrom $I$?',
    observation: 'Der Gesamtstrom wird größer. Die Teilströme in den anderen Zweigen bleiben gleich.',
  },
  {
    id: 'knoten',
    task: 'Miss die Teilströme und den Gesamtstrom. Zähle die Teilströme zusammen.',
    observation:
      'Die Summe der Teilströme ist der Gesamtstrom (Knotenregel). Kleine Unterschiede beim Messen kommen vom Amperemeter selbst.',
  },
  {
    id: 'kleinster-r',
    task: 'Mach $R_1$ sehr klein. Wie groß ist jetzt $R_\\text{ges}$?',
    observation:
      '$R_\\text{ges}$ ist noch kleiner als $R_1$. Der kleinste Widerstand bestimmt den Ersatzwiderstand am stärksten.',
  },
  {
    id: 'gleiche-r',
    task: 'Schalte zwei gleiche Widerstände parallel.',
    observation: 'Der Ersatzwiderstand ist genau die Hälfte. Beide Teilströme sind gleich groß.',
  },
];

function drawParallel(
  rng: Rng,
  n: number,
  rMin: number,
  rMax: number,
  extra: (s: Solved) => boolean = () => true,
) {
  return drawUntil(
    rng,
    (r) => ({ U: r.pick(SUPPLY_VOLTAGES), R: Array.from({ length: n }, () => pickE12(r, rMin, rMax)) }),
    ({ U, R }) => {
      const s = solveExercise({ kind: 'parallel', U, R });
      return withinStudentLimits(s, n) && extra(s);
    },
  );
}

const rList = (R: number[]): string => R.map((r, k) => `R${sub(k + 1)} = ${fmt(r, 'Ω')}`).join(', ');
const rGiven = (R: number[]): GivenValue[] => R.map((r, k) => given(`R_${k + 1}`, r, 'Ω'));

const branchCurrents: ExerciseTemplate = {
  id: 'parallel-teilstroeme',
  moduleId: MODULE_ID,
  title: 'Teilströme',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawParallel(rng, 2, 100, 100e3);
    const s = solveExercise({ kind: 'parallel', U, R });
    return {
      id: `parallel-teilstroeme-${seed}`,
      seed,
      prompt: `Zwei Widerstände liegen parallel an ${fmt(U, 'V')}: ${rList(R)}. Wie groß sind die Teilströme?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [1, 2].map((k) => gap(`I${k}`, `I_${k}`, 'A', s.I(k))),
      hints: [
        'In der Parallelschaltung liegt an jedem Widerstand die volle Spannung $U$.',
        'Darum gilt für jeden Zweig: $I_k = \\dfrac{U}{R_k}$.',
      ],
      solution: [1, 2].map(
        (k) =>
          `$I_${k} = \\dfrac{U}{R_${k}} = \\dfrac{${tex(U, 'V')}}{${tex(R[k - 1] ?? 0, 'Ω')}} = ${tex(s.I(k), 'A')}$`,
      ),
      circuit: { kind: 'parallel', U, R },
    };
  },
};

const nodeRule: ExerciseTemplate = {
  id: 'parallel-knotenregel',
  moduleId: MODULE_ID,
  title: 'Knotenregel: Gesamtstrom',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawParallel(rng, 3, 100, 100e3);
    const s = solveExercise({ kind: 'parallel', U, R });
    return {
      id: `parallel-knotenregel-${seed}`,
      seed,
      prompt: `Drei Widerstände liegen parallel an ${fmt(U, 'V')}: ${rList(R)}. Berechne die Teilströme und den Gesamtstrom aus der Quelle.`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [...[1, 2, 3].map((k) => gap(`I${k}`, `I_${k}`, 'A', s.I(k))), gap('I', 'I', 'A', s.Itotal)],
      hints: [
        'Jeder Teilstrom: $I_k = \\dfrac{U}{R_k}$.',
        'Knotenregel: $I = I_1 + I_2 + I_3$.',
        'Achte darauf, dass alle Ströme in derselben Einheit stehen, bevor du addierst.',
      ],
      solution: [
        ...[1, 2, 3].map(
          (k) => `$I_${k} = \\dfrac{${tex(U, 'V')}}{${tex(R[k - 1] ?? 0, 'Ω')}} = ${tex(s.I(k), 'A')}$`,
        ),
        `$I = I_1 + I_2 + I_3 = ${tex(s.Itotal, 'A')}$`,
      ],
      circuit: { kind: 'parallel', U, R },
    };
  },
};

const equivalent: ExerciseTemplate = {
  id: 'parallel-ersatzwiderstand',
  moduleId: MODULE_ID,
  title: 'Ersatzwiderstand',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const n = rng.int(2, 3);
    const { U, R } = drawParallel(rng, n, 100, 100e3);
    const s = solveExercise({ kind: 'parallel', U, R });
    const minR = Math.min(...R);
    return {
      id: `parallel-ersatzwiderstand-${seed}`,
      seed,
      prompt: `${n === 2 ? 'Zwei' : 'Drei'} Widerstände sind parallel geschaltet: ${rList(R)}. Wie groß ist der Ersatzwiderstand?`,
      given: rGiven(R),
      gaps: [gap('Rges', 'R_\\text{ges}', 'Ω', s.Rtotal)],
      hints: [
        'Addiere die Kehrwerte: $\\dfrac{1}{R_\\text{ges}} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2} + \\ldots$',
        n === 2
          ? 'Bei zwei Widerständen geht es schneller: $R_\\text{ges} = \\dfrac{R_1 \\cdot R_2}{R_1 + R_2}$.'
          : 'Vergiss am Ende nicht, den Kehrwert zu bilden: $R_\\text{ges} = 1 \\div (\\ldots)$.',
        `Kontrolle: Das Ergebnis muss kleiner als ${fmt(minR, 'Ω')} sein.`,
      ],
      solution: [
        `$\\dfrac{1}{R_\\text{ges}} = ${R.map((r) => `\\dfrac{1}{${tex(r, 'Ω')}}`).join(' + ')}$`,
        `$R_\\text{ges} = ${tex(s.Rtotal, 'Ω')}$`,
        `$R_\\text{ges}$ ist kleiner als der kleinste Einzelwiderstand (${fmt(minR, 'Ω')}).`,
      ],
      circuit: { kind: 'parallel', U, R },
    };
  },
};

const currentDivider: ExerciseTemplate = {
  id: 'parallel-stromteiler',
  moduleId: MODULE_ID,
  title: 'Stromteiler',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const { I, R } = drawUntil(
      rng,
      (r) => ({ I: pickE12(r, 1e-3, 47e-3), R: [pickE12(r, 100, 10e3), pickE12(r, 100, 10e3)] }),
      ({ I, R }) => {
        const s = solveExercise({ kind: 'parallel', U: 0, R }, I);
        return withinStudentLimits(s, 2) && s.Utotal >= 1 && s.Utotal <= 24;
      },
    );
    const s = solveExercise({ kind: 'parallel', U: 0, R }, I);
    const [R1 = 0, R2 = 0] = R;
    return {
      id: `parallel-stromteiler-${seed}`,
      seed,
      prompt: `In einen Knoten fließen ${fmt(I, 'A')}. Danach teilt sich der Strom auf zwei parallele Widerstände auf: ${rList(R)}. Wie groß sind die Teilströme?`,
      given: [given('I', I, 'A'), ...rGiven(R)],
      gaps: [1, 2].map((k) => gap(`I${k}`, `I_${k}`, 'A', s.I(k))),
      hints: [
        'Berechne den Ersatzwiderstand: $R_\\text{ges} = \\dfrac{R_1 \\cdot R_2}{R_1 + R_2}$.',
        'Die Spannung an beiden Widerständen ist $U = R_\\text{ges} \\cdot I$.',
        'Dann gilt $I_k = \\dfrac{U}{R_k}$. Kontrolle: $I_1 + I_2 = I$.',
      ],
      solution: [
        `$R_\\text{ges} = \\dfrac{${tex(R1, 'Ω')} \\cdot ${tex(R2, 'Ω')}}{${tex(R1, 'Ω')} + ${tex(R2, 'Ω')}} = ${tex(s.Rtotal, 'Ω')}$`,
        `$U = R_\\text{ges} \\cdot I = ${tex(s.Utotal, 'V')}$`,
        `$I_1 = \\dfrac{U}{R_1} = ${tex(s.I(1), 'A')}$, $I_2 = \\dfrac{U}{R_2} = ${tex(s.I(2), 'A')}$`,
        'Oder direkt mit der Stromteiler-Regel: $I_1 = I \\cdot \\dfrac{R_2}{R_1 + R_2}$.',
      ],
      circuit: { kind: 'parallel', U: s.Utotal, R },
    };
  },
};

const unknownBranch: ExerciseTemplate = {
  id: 'parallel-unbekannter-zweig',
  moduleId: MODULE_ID,
  title: 'Unbekannter Zweig',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    // I₂ zwischen 20 % und 80 % von I, damit das Runden von I das Ergebnis kaum verfälscht
    const { U, R } = drawParallel(rng, 2, 100, 100e3, (x) => {
      const q = x.I(2) / x.Itotal;
      return q >= 0.2 && q <= 0.8;
    });
    const s = solveExercise({ kind: 'parallel', U, R });
    const [R1 = 0, R2 = 0] = R;
    const Imeas = round4(s.Itotal);
    return {
      id: `parallel-unbekannter-zweig-${seed}`,
      seed,
      prompt: `Zwei Widerstände liegen parallel an ${fmt(U, 'V')}. Du kennst $R_1 = ${tex(R1, 'Ω')}$. Das Amperemeter zeigt einen Gesamtstrom von ${fmt(Imeas, 'A', 4)}. Wie groß sind $I_2$ und $R_2$?`,
      given: [given('U', U, 'V'), given('R_1', R1, 'Ω'), given('I', Imeas, 'A')],
      gaps: [gap('I2', 'I_2', 'A', s.I(2)), gap('R2', 'R_2', 'Ω', R2)],
      hints: [
        'Berechne zuerst den bekannten Teilstrom: $I_1 = \\dfrac{U}{R_1}$.',
        'Knotenregel umgestellt: $I_2 = I - I_1$.',
        'Zum Schluss: $R_2 = \\dfrac{U}{I_2}$.',
      ],
      solution: [
        `$I_1 = \\dfrac{U}{R_1} = \\dfrac{${tex(U, 'V')}}{${tex(R1, 'Ω')}} = ${tex(s.I(1), 'A')}$`,
        `$I_2 = I - I_1 = ${tex(Imeas, 'A', 4)} - ${tex(s.I(1), 'A')} \\approx ${tex(s.I(2), 'A')}$`,
        `$R_2 = \\dfrac{U}{I_2} \\approx ${tex(R2, 'Ω')}$`,
      ],
      circuit: { kind: 'parallel', U, R },
    };
  },
};

const parallelPower: ExerciseTemplate = {
  id: 'parallel-leistung',
  moduleId: MODULE_ID,
  title: 'Leistung in der Parallelschaltung',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawParallel(rng, 2, 100, 100e3);
    const s = solveExercise({ kind: 'parallel', U, R });
    return {
      id: `parallel-leistung-${seed}`,
      seed,
      prompt: `Zwei Widerstände liegen parallel an ${fmt(U, 'V')}: ${rList(R)}. Berechne die Leistung in jedem Widerstand und die Gesamtleistung. Welcher wird wärmer?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [
        ...[1, 2].map((k) => gap(`P${k}`, `P_${k}`, 'W', s.P(k))),
        gap('Pges', 'P_\\text{ges}', 'W', s.Ptotal),
      ],
      hints: [
        'Die Spannung ist an beiden Widerständen gleich. Nimm deshalb $P = \\dfrac{U^2}{R}$.',
        'Die Gesamtleistung ist die Summe der Einzelleistungen.',
        'Vergleich mit der Reihenschaltung: Hier wird der **kleinere** Widerstand wärmer.',
      ],
      solution: [
        ...[1, 2].map(
          (k) =>
            `$P_${k} = \\dfrac{U^2}{R_${k}} = \\dfrac{(${tex(U, 'V')})^2}{${tex(R[k - 1] ?? 0, 'Ω')}} = ${tex(s.P(k), 'W')}$`,
        ),
        `$P_\\text{ges} = P_1 + P_2 = ${tex(s.Ptotal, 'W')}$`,
        'Am kleineren Widerstand fließt mehr Strom – dort wird mehr Wärme frei.',
      ],
      circuit: { kind: 'parallel', U, R },
    };
  },
};

export const exercises: ExerciseTemplate[] = [
  branchCurrents,
  nodeRule,
  equivalent,
  currentDivider,
  unknownBranch,
  parallelPower,
];

export const errors = {
  ...BASE_ERRORS,
  'short-circuit':
    'Kurzschluss! Ein Zweig hat fast keinen Widerstand – zum Beispiel eine Drahtbrücke parallel zu den Widerständen. ' +
    'Fast der ganze Strom fließt durch die Brücke ({current}). Entferne die Brücke, dann teilt sich der Strom wieder auf.',
  'fuse-blown':
    'Die Sicherung im Messgerät ist durchgebrannt: Es floss mehr als 200 mA ({current}). ' +
    'In der Hauptleitung fließt die Summe aller Teilströme – dort wird es meist zuerst zu viel. Aber auch ein einzelner Zweig mit kleinem Widerstand kann zu viel Strom führen. ' +
    'Dreh die Spannung herunter oder nimm größere Widerstände. ' +
    'Für große Ströme steckst du die rote Leitung in die 10-A-Buchse und stellst den Drehschalter auf 10 A.',
  'meter-overload':
    'Das Display zeigt **OL** (Overload): Der Strom ist größer als 199,9 mA – mehr zeigt auch der größte mA-Bereich nicht an. ' +
    'Dreh die Spannung herunter oder nimm größere Widerstände.',
};

export const parallel: ModuleContent = {
  id: MODULE_ID,
  title: 'Parallelschaltung',
  explain,
  discover,
  exercises,
  errors,
};
