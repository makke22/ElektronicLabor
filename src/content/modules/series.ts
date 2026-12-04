/** Modul 2: Reihenschaltung – Erklären, Entdecken, Üben, Fehlertexte */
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

const MODULE_ID = 'series';

export const explain: ExplainSection[] = [
  {
    id: 'strom',
    title: 'Ein Weg für den Strom',
    body: [
      {
        type: 'p',
        text: 'In der Reihenschaltung liegen die Widerstände hintereinander. Der Strom hat nur **einen Weg**. Er fließt nacheinander durch alle Bauteile.',
      },
      { type: 'formula', tex: 'I = I_1 = I_2 = I_3', spoken: 'I gleich I 1 gleich I 2 gleich I 3' },
      {
        type: 'p',
        text: 'Darum ist der Strom an jeder Stelle gleich groß. Es ist egal, wo du das Amperemeter einsetzt.',
      },
      {
        type: 'example',
        title: 'Lichterkette',
        text: 'Bei einer alten Lichterkette für das Netz (230 V / 50 Hz) sind die Lämpchen in Reihe geschaltet. Jedes Lämpchen bekommt nur einen Teil der Spannung. Fällt eines aus, ist der Stromkreis offen – alle gehen aus.',
      },
    ],
  },
  {
    id: 'maschenregel',
    title: 'Maschenregel: Die Spannung teilt sich auf',
    body: [
      {
        type: 'p',
        text: 'An jedem Widerstand fällt eine **Teilspannung** ab. Zusammen ergeben die Teilspannungen genau die Quellenspannung. Das ist die Maschenregel (2. kirchhoffsches Gesetz).',
      },
      { type: 'formula', tex: 'U = U_1 + U_2 + U_3', spoken: 'U gleich U 1 plus U 2 plus U 3' },
      {
        type: 'p',
        text: 'Jede Teilspannung berechnest du mit dem ohmschen Gesetz: $U_1 = R_1 \\cdot I$. Am größten Widerstand liegt die größte Spannung.',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'An 9 V liegen 1 kΩ und 2 kΩ in Reihe. Dann fallen 3 V und 6 V ab. Zusammen sind es wieder 9 V.',
      },
    ],
  },
  {
    id: 'ersatzwiderstand',
    title: 'Der Ersatzwiderstand',
    body: [
      {
        type: 'p',
        text: 'Du kannst alle Widerstände in Gedanken durch einen einzigen ersetzen. Dieser **Ersatzwiderstand** bremst den Strom genauso stark.',
      },
      {
        type: 'formula',
        tex: 'R_\\text{ges} = R_1 + R_2 + R_3',
        spoken: 'R gesamt gleich R 1 plus R 2 plus R 3',
      },
      {
        type: 'p',
        text: 'Der Ersatzwiderstand ist immer **größer** als der größte Einzelwiderstand. Jeder weitere Widerstand macht den Strom kleiner.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'So rechnest du: zuerst $R_\\text{ges}$, dann $I = \\frac{U}{R_\\text{ges}}$, dann die Teilspannungen.',
      },
    ],
  },
  {
    id: 'spannungsteiler',
    title: 'Der Spannungsteiler',
    body: [
      {
        type: 'p',
        text: 'Zwei Widerstände in Reihe bilden einen **Spannungsteiler**. Damit bekommst du aus einer großen Spannung eine kleinere.',
      },
      {
        type: 'formula',
        tex: 'U_2 = U \\cdot \\frac{R_2}{R_1 + R_2}',
        spoken: 'U 2 gleich U mal R 2 durch R 1 plus R 2',
      },
      {
        type: 'p',
        text: 'Die Spannungen teilen sich im Verhältnis der Widerstände auf. Doppelter Widerstand bedeutet doppelte Teilspannung.',
      },
      {
        type: 'example',
        title: 'Potentiometer',
        text: 'Ein Drehpotentiometer ist ein verstellbarer Spannungsteiler. Damit stellst du zum Beispiel die Helligkeit oder die Lautstärke ein.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Hängst du eine Last an $U_2$, sinkt die Spannung. Der Teiler funktioniert nur gut, wenn die Last viel größer als $R_2$ ist.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'strom-messen',
    task: 'Setz das Amperemeter nacheinander an verschiedene Stellen der Reihenschaltung.',
    observation: 'Es zeigt überall denselben Strom. In der Reihenschaltung gibt es nur einen Strom.',
  },
  {
    id: 'widerstand-dazu',
    task: 'Füge einen weiteren Widerstand hinzu. Was passiert mit $I$?',
    observation: 'Der Strom wird kleiner, weil $R_\\text{ges}$ größer wird.',
  },
  {
    id: 'teilspannungen',
    task: 'Miss alle Teilspannungen und zähle sie zusammen.',
    observation: 'Die Summe ist genau die Quellenspannung (Maschenregel).',
  },
  {
    id: 'groesster-r',
    task: 'Verdopple $R_1$. Wo liegt jetzt die größte Teilspannung?',
    observation:
      'Am größten Widerstand fällt die größte Spannung ab. $U_1$ wächst, die anderen Teilspannungen sinken.',
  },
];

/** n verschiedene Widerstände (E12) an einer Spannung, die die Schülergrenzen einhalten */
function drawSeries(
  rng: Rng,
  n: number,
  rMin: number,
  rMax: number,
  voltages = SUPPLY_VOLTAGES,
  extra: (s: Solved) => boolean = () => true,
) {
  return drawUntil(
    rng,
    (r) => ({ U: r.pick(voltages), R: Array.from({ length: n }, () => pickE12(r, rMin, rMax)) }),
    ({ U, R }) => {
      const s = solveExercise({ kind: 'series', U, R });
      return withinStudentLimits(s, n) && extra(s);
    },
  );
}

const rList = (R: number[]): string => R.map((r, k) => `R${sub(k + 1)} = ${fmt(r, 'Ω')}`).join(', ');
const rGiven = (R: number[]): GivenValue[] => R.map((r, k) => given(`R_${k + 1}`, r, 'Ω'));
const rSumTex = (R: number[]): string => R.map((r) => tex(r, 'Ω')).join(' + ');

const equivalent: ExerciseTemplate = {
  id: 'series-ersatzwiderstand',
  moduleId: MODULE_ID,
  title: 'Ersatzwiderstand',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    const n = rng.int(2, 3);
    const { U, R } = drawSeries(rng, n, 100, 10e3);
    const s = solveExercise({ kind: 'series', U, R });
    return {
      id: `series-ersatzwiderstand-${seed}`,
      seed,
      prompt: `${n === 2 ? 'Zwei' : 'Drei'} Widerstände sind in Reihe geschaltet: ${rList(R)}. Wie groß ist der Ersatzwiderstand?`,
      given: rGiven(R),
      gaps: [gap('Rges', 'R_\\text{ges}', 'Ω', s.Rtotal)],
      hints: [
        'In der Reihenschaltung zählst du die Widerstände zusammen.',
        'Rechne alle Werte in Ω um, bevor du addierst: 1 kΩ = 1000 Ω.',
      ],
      solution: [
        `$R_\\text{ges} = ${R.map((_, k) => `R_${k + 1}`).join(' + ')}$`,
        `$R_\\text{ges} = ${rSumTex(R)} = ${tex(s.Rtotal, 'Ω')}$`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

const reference: ExerciseTemplate = {
  id: 'series-strom',
  moduleId: MODULE_ID,
  title: 'Strom in der Reihenschaltung',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawSeries(rng, 4, 100, 2200, [9]);
    const s = solveExercise({ kind: 'series', U, R });
    return {
      id: `series-strom-${seed}`,
      seed,
      prompt: `Strom in der Reihenschaltung: Eine 9-V-Batterie speist vier Widerstände in Reihe (${rList(R)}). Berechne den Strom $I$. Wie groß sind $I_2$, $I_3$ und $I_4$? Prüf deine Werte mit dem Multimeter.`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [
        gap('I', 'I', 'A', s.Itotal),
        gap('I2', 'I_2', 'A', s.I(2)),
        gap('I3', 'I_3', 'A', s.I(3)),
        gap('I4', 'I_4', 'A', s.I(4)),
      ],
      hints: [
        'Berechne zuerst den Ersatzwiderstand: $R_\\text{ges} = R_1 + R_2 + R_3 + R_4$.',
        'Dann gilt $I = \\dfrac{U}{R_\\text{ges}}$.',
        'Wie viele Wege hat der Strom in einer Reihenschaltung? Miss mit dem Amperemeter an verschiedenen Stellen.',
      ],
      solution: [
        `$R_\\text{ges} = ${rSumTex(R)} = ${tex(s.Rtotal, 'Ω')}$`,
        `$I = \\dfrac{U}{R_\\text{ges}} = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        `**Erkenntnis:** In der Reihenschaltung ist der Strom überall gleich: $I = I_2 = I_3 = I_4 = ${tex(s.Itotal, 'A')}$.`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

const partialVoltages: ExerciseTemplate = {
  id: 'series-teilspannungen',
  moduleId: MODULE_ID,
  title: 'Teilspannungen und Maschenregel',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawSeries(rng, 3, 100, 10e3);
    const s = solveExercise({ kind: 'series', U, R });
    return {
      id: `series-teilspannungen-${seed}`,
      seed,
      prompt: `Drei Widerstände liegen in Reihe an ${fmt(U, 'V')}: ${rList(R)}. Berechne die drei Teilspannungen.`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [1, 2, 3].map((k) => gap(`U${k}`, `U_${k}`, 'V', s.U(k))),
      hints: [
        'Berechne zuerst $R_\\text{ges}$ und dann den Strom $I = \\dfrac{U}{R_\\text{ges}}$.',
        'Jede Teilspannung ist $U_k = R_k \\cdot I$.',
        'Kontrolle mit der Maschenregel: $U_1 + U_2 + U_3 = U$.',
      ],
      solution: [
        `$R_\\text{ges} = ${tex(s.Rtotal, 'Ω')}$, $I = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        ...[1, 2, 3].map(
          (k) =>
            `$U_${k} = R_${k} \\cdot I = ${tex(R[k - 1] ?? 0, 'Ω')} \\cdot ${tex(s.Itotal, 'A')} = ${tex(s.U(k), 'V')}$`,
        ),
        `Kontrolle: $${tex(s.U(1), 'V')} + ${tex(s.U(2), 'V')} + ${tex(s.U(3), 'V')} \\approx ${tex(U, 'V')}$`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

const divider: ExerciseTemplate = {
  id: 'series-spannungsteiler',
  moduleId: MODULE_ID,
  title: 'Spannungsteiler',
  level: 2,
  generate(seed) {
    const rng = createRng(seed);
    // U₂ zwischen 10 % und 90 % von U, sonst ist der Teiler sinnlos
    const { U, R } = drawSeries(rng, 2, 1000, 100e3, SUPPLY_VOLTAGES, (x) => {
      const q = x.U(2) / x.Utotal;
      return q >= 0.1 && q <= 0.9;
    });
    const s = solveExercise({ kind: 'series', U, R });
    const [R1 = 0, R2 = 0] = R;
    return {
      id: `series-spannungsteiler-${seed}`,
      seed,
      prompt: `Ein Spannungsteiler aus ${rList(R)} liegt an ${fmt(U, 'V')}. Welche Spannung $U_2$ kannst du an $R_2$ abgreifen? Welcher Strom fließt durch den Teiler?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [gap('U2', 'U_2', 'V', s.U(2), 'V'), gap('I', 'I', 'A', s.Itotal)],
      hints: [
        'Die Spannungsteiler-Formel lautet $U_2 = U \\cdot \\dfrac{R_2}{R_1 + R_2}$.',
        'Den Strom bekommst du mit $I = \\dfrac{U}{R_1 + R_2}$.',
      ],
      solution: [
        `$U_2 = U \\cdot \\dfrac{R_2}{R_1 + R_2} = ${tex(U, 'V')} \\cdot \\dfrac{${tex(R2, 'Ω')}}{${tex(R1, 'Ω')} + ${tex(R2, 'Ω')}} = ${tex(s.U(2), 'V')}$`,
        `$I = \\dfrac{U}{R_1 + R_2} = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

const unknown: ExerciseTemplate = {
  id: 'series-unbekannter-widerstand',
  moduleId: MODULE_ID,
  title: 'Unbekannter Widerstand',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    // U₃ zwischen 20 % und 80 % von U, damit das Runden von U₃ das Ergebnis kaum verfälscht
    const { U, R } = drawSeries(rng, 3, 100, 10e3, SUPPLY_VOLTAGES, (x) => {
      const q = x.U(3) / x.Utotal;
      return q >= 0.2 && q <= 0.8;
    });
    const s = solveExercise({ kind: 'series', U, R });
    const [R1 = 0, R2 = 0, R3 = 0] = R;
    const U3 = round4(s.U(3));
    return {
      id: `series-unbekannter-widerstand-${seed}`,
      seed,
      prompt: `In einer Reihenschaltung an ${fmt(U, 'V')} kennst du $R_1 = ${tex(R1, 'Ω')}$ und $R_2 = ${tex(R2, 'Ω')}$. Am unbekannten Widerstand $R_3$ misst du ${fmt(U3, 'V', 4)}. Wie groß sind der Strom und $R_3$?`,
      given: [given('U', U, 'V'), given('R_1', R1, 'Ω'), given('R_2', R2, 'Ω'), given('U_3', U3, 'V')],
      gaps: [gap('I', 'I', 'A', s.Itotal), gap('R3', 'R_3', 'Ω', R3)],
      hints: [
        'Mit der Maschenregel bekommst du die Spannung an $R_1$ und $R_2$ zusammen: $U_{12} = U - U_3$.',
        'Der Strom ist überall gleich: $I = \\dfrac{U_{12}}{R_1 + R_2}$.',
        'Zum Schluss: $R_3 = \\dfrac{U_3}{I}$.',
      ],
      solution: [
        `$U_{12} = U - U_3 = ${tex(U, 'V')} - ${tex(U3, 'V', 4)} = ${tex(U - U3, 'V', 4)}$`,
        `$I = \\dfrac{U_{12}}{R_1 + R_2} = \\dfrac{${tex(U - U3, 'V', 4)}}{${tex(R1 + R2, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        `$R_3 = \\dfrac{U_3}{I} = \\dfrac{${tex(U3, 'V', 4)}}{${tex(s.Itotal, 'A')}} \\approx ${tex(R3, 'Ω')}$`,
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

const seriesPower: ExerciseTemplate = {
  id: 'series-leistung',
  moduleId: MODULE_ID,
  title: 'Leistung in der Reihenschaltung',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const { U, R } = drawSeries(rng, 3, 100, 4700);
    const s = solveExercise({ kind: 'series', U, R });
    return {
      id: `series-leistung-${seed}`,
      seed,
      prompt: `Drei Widerstände liegen in Reihe an ${fmt(U, 'V')}: ${rList(R)}. Berechne die Leistung in jedem Widerstand und die Gesamtleistung. Welcher wird am wärmsten?`,
      given: [given('U', U, 'V'), ...rGiven(R)],
      gaps: [
        ...[1, 2, 3].map((k) => gap(`P${k}`, `P_${k}`, 'W', s.P(k))),
        gap('Pges', 'P_\\text{ges}', 'W', s.Ptotal),
      ],
      hints: [
        'Berechne den Strom: $I = \\dfrac{U}{R_\\text{ges}}$. Er ist in allen Widerständen gleich.',
        'Weil $I$ überall gleich ist, nimmst du $P_k = I^2 \\cdot R_k$.',
        'Die Gesamtleistung ist die Summe – oder $P_\\text{ges} = U \\cdot I$.',
      ],
      solution: [
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(s.Rtotal, 'Ω')}} = ${tex(s.Itotal, 'A')}$`,
        ...[1, 2, 3].map((k) => `$P_${k} = I^2 \\cdot R_${k} = ${tex(s.P(k), 'W')}$`),
        `$P_\\text{ges} = U \\cdot I = ${tex(s.Ptotal, 'W')}$`,
        'Am größten Widerstand wird die meiste Wärme frei.',
      ],
      circuit: { kind: 'series', U, R },
    };
  },
};

export const exercises: ExerciseTemplate[] = [
  equivalent,
  reference,
  partialVoltages,
  divider,
  unknown,
  seriesPower,
];

export const errors = {
  ...BASE_ERRORS,
  'floating-node':
    'Der Stromkreis ist offen. In der Reihenschaltung gibt es nur einen Weg – fehlt ein Stück, fließt nirgends Strom. ' +
    'Prüf, ob alle Drahtbrücken stecken.',
  'fuse-blown':
    'Die Sicherung im Messgerät ist durchgebrannt: Es floss mehr als 200 mA ({current}). ' +
    'Die mA-Buchse ist nur bis 200 mA abgesichert. Dreh die Spannung herunter oder nimm größere Widerstände. ' +
    'Für große Ströme steckst du die rote Leitung in die 10-A-Buchse und stellst den Drehschalter auf 10 A. ' +
    'Achtung: Bei so viel Strom werden kleine Widerstände sehr heiß.',
  'meter-overload':
    'Das Display zeigt **OL** (Overload): Der Strom ist größer als 199,9 mA – mehr zeigt auch der größte mA-Bereich nicht an. ' +
    'Dreh die Spannung herunter oder nimm größere Widerstände.',
};

export const series: ModuleContent = {
  id: MODULE_ID,
  title: 'Reihenschaltung',
  explain,
  discover,
  exercises,
  errors,
};
