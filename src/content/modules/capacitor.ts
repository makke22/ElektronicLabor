/** Modul 8: Kondensator – Laden, Entladen, Zeitkonstante, Reihen- und Parallelschaltung */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import { fmt, gap, given, SUPPLY_VOLTAGES, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'capacitor';

/** Kondensator-Normwerte (E3-Reihe, CEI EN 60063) von 1 µF bis 1000 µF */
export const C_VALUES: readonly number[] = [1, 10, 100]
  .flatMap((d) => [1, 2.2, 4.7].map((v) => Number((v * d * 1e-6).toPrecision(2))))
  .concat([1000e-6]);

/** Anteil der Endspannung nach n·τ (Laden), gerundet wie in der Tabelle */
export const CHARGE_TABLE: readonly { n: number; percent: number }[] = [
  { n: 1, percent: 63 },
  { n: 2, percent: 86 },
  { n: 3, percent: 95 },
  { n: 4, percent: 98 },
  { n: 5, percent: 99 },
];

export const explain: ExplainSection[] = [
  {
    id: 'aufbau',
    title: 'Was ist ein Kondensator?',
    body: [
      {
        type: 'p',
        text: 'Ein Kondensator **speichert elektrische Ladung**. Er besteht aus zwei leitenden Flächen (Belägen), dazwischen liegt ein Isolierstoff. Gleichstrom kann deshalb nicht dauerhaft durch ihn fließen.',
      },
      {
        type: 'p',
        text: 'Wie viel Ladung $Q$ er bei einer Spannung $U$ aufnimmt, sagt die **Kapazität** $C$:',
      },
      { type: 'formula', tex: 'Q = C \\cdot U', spoken: 'Q gleich C mal U' },
      {
        type: 'list',
        items: [
          'Einheit der Kapazität: **Farad** (F). 1 F ist sehr viel – üblich sind µF, nF und pF.',
          'Im Schaltzeichen stehen die zwei Beläge als parallele Striche.',
          '**Elektrolytkondensatoren** (Elkos) sind gepolt: Achte auf Plus und Minus. Falsch herum eingebaut kann ein Elko heiß werden und platzen. Das längere Bein ist Plus, der Streifen auf dem Gehäuse zeigt Minus.',
          'Große Werte schreibt man meist in µF: 1000 µF sind 1 mF (Millifarad).',
        ],
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'Ein Netzteil am Stromnetz (230 V, 50 Hz) macht daraus eine kleine Gleichspannung. Ein großer Elko glättet sie: Er lädt sich auf und liefert Strom, wenn die Spannung kurz absinkt.',
      },
    ],
  },
  {
    id: 'laden',
    title: 'Laden über einen Widerstand',
    body: [
      {
        type: 'p',
        text: 'Schließt du den Schalter, ist der Kondensator noch leer: $u_\\text{C} = 0$. Die ganze Spannung liegt am Widerstand, der Strom ist am größten: $i = \\frac{U}{R}$.',
      },
      {
        type: 'p',
        text: 'Je voller der Kondensator wird, desto weniger Spannung bleibt für den Widerstand – der Strom wird kleiner. Die Spannung steigt erst schnell, dann immer langsamer.',
      },
      {
        type: 'formula',
        tex: 'u_\\text{C}(t) = U \\cdot \\left(1 - \\mathrm{e}^{-t/\\tau}\\right)',
        spoken: 'u C von t gleich U mal, 1 minus e hoch minus t durch tau',
      },
      {
        type: 'p',
        text: 'Der Strom nimmt im selben Takt ab: $i(t) = \\frac{U}{R} \\cdot \\mathrm{e}^{-t/\\tau}$.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Kleine Buchstaben ($u$, $i$) stehen für Werte, die sich mit der Zeit ändern (Augenblickswerte).',
      },
    ],
  },
  {
    id: 'zeitkonstante',
    title: 'Die Zeitkonstante τ',
    body: [
      {
        type: 'p',
        text: 'Wie schnell das Laden geht, bestimmt die **Zeitkonstante** $\\tau$ (sprich „tau“):',
      },
      { type: 'formula', tex: '\\tau = R \\cdot C', spoken: 'tau gleich R mal C' },
      {
        type: 'list',
        items: [
          'nach $1\\,\\tau$: 63 % der Endspannung',
          'nach $2\\,\\tau$: 86 %',
          'nach $3\\,\\tau$: 95 %',
          'nach $4\\,\\tau$: 98 %',
          'nach $5\\,\\tau$: 99 % – der Kondensator gilt als voll',
        ],
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: '$R = 10\\,\\mathrm{k\\Omega}$, $C = 100\\,\\mathrm{\\mu F}$: $\\tau = 10\\,000\\,\\Omega \\cdot 0{,}0001\\,\\mathrm{F} = 1\\,\\mathrm{s}$. Nach 5 Sekunden ist der Kondensator praktisch voll.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Rechne in Grundeinheiten: Ω mal F ergibt Sekunden. 1 µF = 0,000 001 F.',
      },
    ],
  },
  {
    id: 'entladen',
    title: 'Entladen',
    body: [
      {
        type: 'p',
        text: 'Legst du den Schalter um, entlädt sich der Kondensator über den Widerstand. Der Strom fließt jetzt **in die Gegenrichtung**: aus dem Kondensator heraus.',
      },
      {
        type: 'formula',
        tex: 'u_\\text{C}(t) = U_0 \\cdot \\mathrm{e}^{-t/\\tau}',
        spoken: 'u C von t gleich U null mal e hoch minus t durch tau',
      },
      {
        type: 'p',
        text: 'Nach $1\\,\\tau$ sind noch 37 % der Spannung übrig, nach $5\\,\\tau$ unter 1 %. Die Zeitkonstante ist dieselbe wie beim Laden. Für den Strom gilt $i(t) = -\\frac{U_0}{R} \\cdot \\mathrm{e}^{-t/\\tau}$. Das Minus heißt: Der Strom fließt aus dem Kondensator heraus.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Große Kondensatoren halten ihre Ladung lange. Auch ein ausgestecktes Gerät kann noch gefährliche Spannung führen. Entlade sie vor dem Arbeiten über einen Widerstand.',
      },
    ],
  },
  {
    id: 'schaltungen',
    title: 'Parallel- und Reihenschaltung',
    body: [
      {
        type: 'p',
        text: '**Parallel** wirken die Beläge wie eine größere Fläche: Die Kapazitäten addieren sich, $C_\\text{ges} = C_1 + C_2$.',
      },
      {
        type: 'p',
        text: '**In Reihe** wird die Gesamtkapazität kleiner als die kleinste Einzelkapazität:',
      },
      {
        type: 'formula',
        tex: '\\frac{1}{C_\\text{ges}} = \\frac{1}{C_1} + \\frac{1}{C_2} \\quad\\Rightarrow\\quad C_\\text{ges} = \\frac{C_1 \\cdot C_2}{C_1 + C_2}',
        spoken:
          '1 durch C gesamt gleich 1 durch C 1 plus 1 durch C 2, also C gesamt gleich C 1 mal C 2 durch C 1 plus C 2',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Genau umgekehrt wie bei Widerständen! In Reihe teilt sich die Spannung: Am kleineren Kondensator liegt die größere Spannung – wenn beide vorher leer waren.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'laden',
    task: 'Leg den Schalter auf **Laden** und starte. Beobachte $u_\\text{C}$ und $i$.',
    observation:
      'Der Strom springt sofort auf $\\frac{U}{R}$ und wird dann kleiner. $u_\\text{C}$ steigt erst schnell, dann immer langsamer.',
  },
  {
    id: 'tau',
    task: 'Leere den Kondensator, lade ihn und stell die Zeit auf $1\\,\\tau$. Wie viel Prozent von $U$ hat der Kondensator?',
    observation: 'Etwa 63 %. Nach $5\\,\\tau$ sind es über 99 %.',
  },
  {
    id: 'r-verdoppeln',
    task: 'Verdopple $R$ ungefähr (z. B. 10 kΩ → 22 kΩ). Was passiert mit $\\tau$ und mit dem Strom am Anfang?',
    observation:
      '$\\tau$ wird etwa doppelt so groß, das Laden dauert länger. Der Anfangsstrom $\\frac{U}{R}$ halbiert sich etwa.',
  },
  {
    id: 'entladen',
    task: 'Lade den Kondensator voll und schalte dann auf **Entladen**.',
    observation:
      'Der Strom fließt jetzt in die Gegenrichtung. Nach $1\\,\\tau$ sind noch etwa 37 % der Spannung übrig.',
  },
  {
    id: 'parallel-reihe',
    task: 'Vergleiche zwei Kondensatoren **parallel** und **in Reihe**. Achte auf $C_\\text{ges}$ und $\\tau$.',
    observation:
      'Parallel ist $C_\\text{ges}$ die Summe – das Laden dauert länger. In Reihe ist $C_\\text{ges}$ kleiner als jeder einzelne, das Laden geht schneller.',
  },
];

/** τ in einem gut ablesbaren Bereich (1 ms … 10 s); darüber spielt beim Elko der Leckstrom mit */
function drawRC(seed: number, offset = 0) {
  return drawUntil(
    createRng(seed + offset),
    (r) => ({ R: pickE12(r, 1000, 100e3), C: r.pick(C_VALUES) }),
    ({ R, C }) => R * C >= 1e-3 && R * C <= 10,
  );
}

const tau: ExerciseTemplate = {
  id: 'capacitor-tau',
  moduleId: MODULE_ID,
  title: 'Zeitkonstante berechnen',
  level: 1,
  generate(seed) {
    const { R, C } = drawRC(seed);
    const t = R * C;
    return {
      id: `capacitor-tau-${seed}`,
      seed,
      prompt: `Ein Kondensator mit ${fmt(C, 'F')} wird über ${fmt(R, 'Ω')} geladen. Wie groß ist die Zeitkonstante? Nach welcher Zeit ist er praktisch voll?`,
      given: [given('R', R, 'Ω'), given('C', C, 'F')],
      gaps: [gap('tau', '\\tau', 's', t), gap('t5', 't_\\text{voll}', 's', 5 * t)],
      hints: [
        '$\\tau = R \\cdot C$. Rechne in Grundeinheiten: Ω und F ergeben Sekunden.',
        'Nach $5\\,\\tau$ ist der Kondensator zu über 99 % geladen.',
      ],
      solution: [
        `$\\tau = R \\cdot C = ${tex(R, 'Ω')} \\cdot ${tex(C, 'F')} = ${tex(t, 's')}$`,
        `$t_\\text{voll} = 5 \\cdot \\tau = ${tex(5 * t, 's')}$`,
      ],
    };
  },
};

const current: ExerciseTemplate = {
  id: 'capacitor-ladestrom',
  moduleId: MODULE_ID,
  title: 'Ladestrom',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 31);
    const U = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const { R, C } = drawRC(seed, 977);
    const i0 = U / R;
    return {
      id: `capacitor-ladestrom-${seed}`,
      seed,
      prompt: `Ein leerer Kondensator (${fmt(C, 'F')}) wird über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} geladen. Wie groß ist der Strom im Einschaltaugenblick und nach einer Zeitkonstante?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('C', C, 'F')],
      gaps: [gap('i0', 'i(0)', 'A', i0), gap('i1', 'i(\\tau)', 'A', i0 * Math.exp(-1))],
      hints: [
        'Am Anfang ist $u_\\text{C} = 0$: Die ganze Spannung liegt am Widerstand, also $i(0) = \\dfrac{U}{R}$.',
        'Nach $1\\,\\tau$ fließen noch 37 % des Anfangsstroms ($\\mathrm{e}^{-1} \\approx 0{,}37$).',
      ],
      solution: [
        `$i(0) = \\dfrac{U}{R} = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(i0, 'A')}$`,
        `$i(\\tau) = i(0) \\cdot \\mathrm{e}^{-1} \\approx 0{,}37 \\cdot ${tex(i0, 'A')} = ${tex(i0 * Math.exp(-1), 'A')}$`,
        'Die Kapazität brauchst du hier nicht – sie bestimmt nur, wie lange es dauert.',
      ],
    };
  },
};

const voltage: ExerciseTemplate = {
  id: 'capacitor-spannung',
  moduleId: MODULE_ID,
  title: 'Spannung nach n · τ',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 7);
    const U = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const n = rng.int(1, 4);
    const { R, C } = drawRC(seed, 5003);
    const t = n * R * C;
    const uc = U * (1 - Math.exp(-n));
    return {
      id: `capacitor-spannung-${seed}`,
      seed,
      prompt: `Ein leerer Kondensator (${fmt(C, 'F')}) wird über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} geladen. Wie groß ist die Zeitkonstante, und welche Spannung hat der Kondensator nach ${fmt(t, 's', 4)}?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('C', C, 'F'), given('t', t, 's', 4)],
      gaps: [gap('tau', '\\tau', 's', R * C), gap('uc', 'u_\\text{C}', 'V', uc, 'V')],
      hints: [
        'Berechne $\\tau = R \\cdot C$ und dann, wie viele Zeitkonstanten $t$ ist.',
        'Tabelle: $1\\,\\tau$ → 63 %, $2\\,\\tau$ → 86 %, $3\\,\\tau$ → 95 %, $4\\,\\tau$ → 98 %.',
        'Genau: $u_\\text{C} = U \\cdot (1 - \\mathrm{e}^{-t/\\tau})$.',
      ],
      solution: [
        `$\\tau = ${tex(R, 'Ω')} \\cdot ${tex(C, 'F')} = ${tex(R * C, 's')}$`,
        `$\\dfrac{t}{\\tau} = ${n}$`,
        `$u_\\text{C} = ${tex(U, 'V')} \\cdot (1 - \\mathrm{e}^{-${n}}) = ${tex(uc, 'V')}$ (etwa ${CHARGE_TABLE[n - 1]!.percent} %)`,
      ],
    };
  },
};

const discharge: ExerciseTemplate = {
  id: 'capacitor-entladen',
  moduleId: MODULE_ID,
  title: 'Entladen',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 11);
    const U0 = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const n = rng.int(1, 3);
    const { R, C } = drawRC(seed, 7919);
    const t = n * R * C;
    const uc = U0 * Math.exp(-n);
    return {
      id: `capacitor-entladen-${seed}`,
      seed,
      prompt: `Ein auf ${fmt(U0, 'V')} geladener Kondensator (${fmt(C, 'F')}) entlädt sich über ${fmt(R, 'Ω')}. Welche Spannung hat er nach ${fmt(t, 's', 4)}? Wie groß ist dann der Betrag des Entladestroms?`,
      given: [given('U_0', U0, 'V'), given('R', R, 'Ω'), given('C', C, 'F'), given('t', t, 's', 4)],
      gaps: [gap('uc', 'u_\\text{C}', 'V', uc, 'V'), gap('i', '|i|', 'A', uc / R)],
      hints: [
        'Berechne $\\tau = R \\cdot C$. Wie viele Zeitkonstanten ist $t$?',
        'Beim Entladen gilt $u_\\text{C} = U_0 \\cdot \\mathrm{e}^{-t/\\tau}$: nach $1\\,\\tau$ 36,8 %, nach $2\\,\\tau$ 13,5 %, nach $3\\,\\tau$ 5,0 %.',
        'Die Spannung des Kondensators liegt am Widerstand: $|i| = \\dfrac{u_\\text{C}}{R}$.',
      ],
      solution: [
        `$\\tau = ${tex(R * C, 's')}$, $\\dfrac{t}{\\tau} = ${n}$`,
        `$u_\\text{C} = ${tex(U0, 'V')} \\cdot \\mathrm{e}^{-${n}} = ${tex(uc, 'V')}$`,
        `$|i| = \\dfrac{u_\\text{C}}{R} = \\dfrac{${tex(uc, 'V')}}{${tex(R, 'Ω')}} = ${tex(uc / R, 'A')}$`,
      ],
    };
  },
};

const parallel: ExerciseTemplate = {
  id: 'capacitor-parallel',
  moduleId: MODULE_ID,
  title: 'Kondensatoren parallel',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 13);
    const C1 = rng.pick(C_VALUES.slice(0, -1));
    const C2 = rng.pick(C_VALUES.slice(0, -1));
    const R = pickE12(rng, 1000, 47e3);
    const Cg = C1 + C2;
    return {
      id: `capacitor-parallel-${seed}`,
      seed,
      prompt: `Zwei Kondensatoren mit ${fmt(C1, 'F')} und ${fmt(C2, 'F')} sind parallel geschaltet und werden über ${fmt(R, 'Ω')} geladen. Wie groß sind die Gesamtkapazität und die Zeitkonstante?`,
      given: [given('C_1', C1, 'F'), given('C_2', C2, 'F'), given('R', R, 'Ω')],
      gaps: [gap('Cg', 'C_\\text{ges}', 'F', Cg), gap('tau', '\\tau', 's', R * Cg)],
      hints: [
        'Parallel addieren sich die Kapazitäten: $C_\\text{ges} = C_1 + C_2$.',
        '$\\tau = R \\cdot C_\\text{ges}$',
      ],
      solution: [
        `$C_\\text{ges} = ${tex(C1, 'F')} + ${tex(C2, 'F')} = ${tex(Cg, 'F')}$`,
        `$\\tau = ${tex(R, 'Ω')} \\cdot ${tex(Cg, 'F')} = ${tex(R * Cg, 's')}$`,
      ],
    };
  },
};

const series: ExerciseTemplate = {
  id: 'capacitor-reihe',
  moduleId: MODULE_ID,
  title: 'Kondensatoren in Reihe',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 17);
    const { C1, C2 } = drawUntil(
      rng,
      (r) => ({ C1: r.pick(C_VALUES), C2: r.pick(C_VALUES) }),
      // Verhältnis höchstens 1 : 10, sonst liegt fast die ganze Spannung an einem Kondensator
      ({ C1, C2 }) => C1 !== C2 && C1 / C2 <= 10 && C2 / C1 <= 10,
    );
    const U = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const Cg = (C1 * C2) / (C1 + C2);
    // In Reihe trägt jeder Kondensator dieselbe Ladung: U₁ = U · C₂ / (C₁ + C₂)
    const U1 = (U * C2) / (C1 + C2);
    return {
      id: `capacitor-reihe-${seed}`,
      seed,
      prompt: `Zwei leere Kondensatoren mit ${fmt(C1, 'F')} und ${fmt(C2, 'F')} werden in Reihe an ${fmt(U, 'V')} geladen. Wie groß ist die Gesamtkapazität? Welche Spannung liegt am Ende an $C_1$?`,
      given: [given('C_1', C1, 'F'), given('C_2', C2, 'F'), given('U', U, 'V')],
      gaps: [gap('Cg', 'C_\\text{ges}', 'F', Cg), gap('U1', 'U_\\text{C1}', 'V', U1, 'V')],
      hints: [
        'In Reihe: $C_\\text{ges} = \\dfrac{C_1 \\cdot C_2}{C_1 + C_2}$.',
        'Beide tragen dieselbe Ladung $Q = C_\\text{ges} \\cdot U$. Dann gilt $U_\\text{C1} = \\dfrac{Q}{C_1}$.',
      ],
      solution: [
        `$C_\\text{ges} = \\dfrac{${tex(C1, 'F')} \\cdot ${tex(C2, 'F')}}{${tex(C1, 'F')} + ${tex(C2, 'F')}} = ${tex(Cg, 'F')}$`,
        `$U_\\text{C1} = \\dfrac{C_\\text{ges} \\cdot U}{C_1} = ${tex(U1, 'V')}$`,
        'Am kleineren Kondensator liegt die größere Spannung.',
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [tau, current, voltage, parallel, discharge, series];

export const errors = { ...BASE_ERRORS };

export const capacitor: ModuleContent = {
  id: MODULE_ID,
  title: 'Kondensator',
  explain,
  discover,
  exercises,
  errors,
};
