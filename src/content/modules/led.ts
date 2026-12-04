/** Modul 7: Leuchtdiode (LED) mit Vorwiderstand – Erklären, Entdecken, Üben, Fehlertexte */
import { LED_I_RATED, LED_UF, type LedColor } from '../../engine';
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, eSeriesValues, pickE12 } from '../exercise/rng';
import { fmt, gap, given, P_MAX, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'led';

/** Farbname im Satz („eine rote LED“) */
export const LED_COLOR_ADJ: Readonly<Record<LedColor, string>> = {
  red: 'rote',
  green: 'grüne',
  blue: 'blaue',
};
const COLORS: readonly LedColor[] = ['red', 'green', 'blue'];
/** Spannungen für LED-Aufgaben: bei 24 V würde der Vorwiderstand zu heiß (über 0,25 W) */
const LED_SUPPLY: readonly number[] = [4.5, 9, 12];
const LED_CURRENTS: readonly number[] = [0.01, 0.015, 0.02];

/** nächster E12-Normwert ≥ R (Vorwiderstand nie kleiner wählen) */
export function nextE12(R: number): number {
  return eSeriesValues('E12', R * (1 - 1e-9), R * 1.25)[0] ?? R;
}

export const explain: ExplainSection[] = [
  {
    id: 'aufbau',
    title: 'Was ist eine LED?',
    body: [
      {
        type: 'p',
        text: 'LED heißt **Leuchtdiode**. Sie ist ein Halbleiter-Bauteil und leuchtet, wenn Strom durch sie fließt. Wie jede Diode lässt sie den Strom nur in **eine Richtung** durch.',
      },
      {
        type: 'list',
        items: [
          '**Anode** (+): das längere Bein. Hier fließt der Strom hinein.',
          '**Katode** (−): das kürzere Bein. Am Gehäuse ist der Rand dort abgeflacht.',
          'Im Schaltzeichen zeigt das **Dreieck** in Stromrichtung, der **Strich** ist die Katode. Die zwei **Pfeile** stehen für das Licht.',
        ],
      },
      {
        type: 'p',
        text: 'Liegt die Anode am Pluspol, ist die LED in **Durchlassrichtung** geschaltet: Sie leuchtet. Umgekehrt ist sie in **Sperrrichtung**: Es fließt kein Strom, sie bleibt dunkel.',
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'Eine LED-Lampe fürs Stromnetz (230 V, 50 Hz, z. B. mit Fassung E27) hat ein kleines Netzteil eingebaut. Es macht aus der Wechselspannung eine kleine Gleichspannung und begrenzt den Strom für die LEDs.',
      },
    ],
  },
  {
    id: 'kennlinie',
    title: 'Durchlassspannung und Kennlinie',
    body: [
      {
        type: 'p',
        text: 'Eine LED ist **kein ohmscher Widerstand**. Unterhalb der **Durchlassspannung** $U_\\text{F}$ fließt fast kein Strom. Darüber steigt der Strom sehr steil an – schon wenige Zehntel Volt mehr ergeben ein Vielfaches an Strom.',
      },
      {
        type: 'list',
        items: [
          'rot: $U_\\text{F} \\approx 1{,}8\\,\\mathrm{V}$',
          'grün: $U_\\text{F} \\approx 2{,}1\\,\\mathrm{V}$',
          'blau: $U_\\text{F} \\approx 3{,}0\\,\\mathrm{V}$',
        ],
      },
      {
        type: 'p',
        text: 'Diese Werte gelten bei 20 mA. Bei kleinerem Strom ist $U_\\text{F}$ nur ein wenig kleiner. Deshalb rechnest du mit dem Wert aus der Tabelle oder dem Datenblatt. In der Simulation verwendet die LED ihre echte Kennlinie – darum weichen die Werte dort bei kleinem Strom ein paar Prozent von deiner Rechnung ab.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Die Werte hängen von der Bauart ab: Moderne grüne und weiße LEDs brauchen etwa 3 V. Schau im Zweifel ins Datenblatt. Das F in $U_\\text{F}$ kommt vom englischen „forward“ (vorwärts, also Durchlassrichtung).',
      },
    ],
  },
  {
    id: 'vorwiderstand',
    title: 'Der Vorwiderstand',
    body: [
      {
        type: 'p',
        text: 'Schließt du eine LED direkt an eine Batterie an, bremst nichts den Strom. Er wird viel zu groß und die LED brennt durch. Darum schaltest du immer einen **Vorwiderstand** in Reihe.',
      },
      {
        type: 'p',
        text: 'Am Vorwiderstand liegt der Rest der Spannung: $U_\\text{R} = U - U_\\text{F}$. Durch beide fließt derselbe Strom $I_\\text{F}$.',
      },
      {
        type: 'formula',
        tex: 'R_\\text{V} = \\frac{U - U_\\text{F}}{I_\\text{F}}',
        spoken: 'R V gleich U minus U F, geteilt durch I F',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'Rote LED an 9 V, gewünscht 20 mA: $R_\\text{V} = \\frac{9\\,\\mathrm{V} - 1{,}8\\,\\mathrm{V}}{0{,}02\\,\\mathrm{A}} = 360\\,\\Omega$. Den Wert gibt es in der E12-Reihe nicht. Du nimmst den nächstgrößeren: $390\\,\\Omega$. Dann fließen etwa 18,5 mA.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Wähle immer den **nächstgrößeren** Normwert. Ein kleinerer Widerstand lässt mehr Strom durch als geplant.',
      },
    ],
  },
  {
    id: 'grenzwerte',
    title: 'Grenzwerte und Leistung',
    body: [
      {
        type: 'list',
        items: [
          '**Nennstrom** 20 mA: Damit leuchtet eine 5-mm-LED hell und hält lange.',
          '**Höchststrom** 30 mA: Darüber wird sie zu heiß und brennt durch.',
          '**Sperrspannung** etwa 5 V: Mehr Spannung in Sperrrichtung kann die LED beschädigen.',
        ],
      },
      {
        type: 'p',
        text: 'Auch der Vorwiderstand wird warm. Er setzt $P_\\text{R} = U_\\text{R} \\cdot I$ in Wärme um, die LED $P_\\text{LED} = U_\\text{F} \\cdot I$.',
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: 'Grüne LED an 12 V mit 20 mA: $P_\\text{R} = 9{,}9\\,\\mathrm{V} \\cdot 0{,}02\\,\\mathrm{A} \\approx 0{,}2\\,\\mathrm{W}$. Ein 0,25-W-Widerstand reicht gerade noch – sicherer ist einer mit 0,5 W.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Je größer die Spannung, desto mehr Leistung landet im Vorwiderstand. Prüf immer, ob er die Leistung aushält.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'umdrehen',
    task: 'Dreh die LED um. Was passiert?',
    observation:
      'Die LED bleibt dunkel und es fließt kein Strom. Sie lässt den Strom nur von der Anode zur Katode durch.',
  },
  {
    id: 'farben',
    task: 'Lass $U$ und $R$ gleich und vergleiche rot, grün und blau.',
    observation:
      'Blau hat die größte Durchlassspannung $U_\\text{F}$. Am Vorwiderstand bleibt weniger Spannung übrig, darum fließt etwas weniger Strom.',
  },
  {
    id: 'uf-fast-konstant',
    task: 'Verdopple den Vorwiderstand ungefähr (z. B. 390 Ω → 820 Ω) und beobachte $I$ und $U_\\text{F}$.',
    observation:
      'Der Strom halbiert sich fast. $U_\\text{F}$ ändert sich dagegen kaum – nur um wenige Hundertstel Volt.',
  },
  {
    id: 'durchbrennen',
    task: 'Stell einen sehr kleinen Vorwiderstand ein.',
    observation:
      'Der Strom steigt über 30 mA und die LED brennt durch. Ersetz sie und wähl einen größeren Widerstand.',
  },
  {
    id: 'berechnen',
    task: 'Berechne $R_\\text{V}$ für eine grüne LED an 12 V mit 20 mA. Stell den passenden Normwert ein.',
    observation:
      'Du bekommst 495 Ω. Diesen Wert gibt es nicht. Mit 560 Ω (nächster größerer E12-Wert) fließen etwa 18 mA.',
  },
];

const ledGiven = (color: LedColor) => given('U_\\text{F}', LED_UF[color], 'V');

/** Vorwiderstand für Strom IF; Rest­spannung mindestens 1 V */
function drawSetup(seed: number, count = 1) {
  const rng = createRng(seed);
  return drawUntil(
    rng,
    (r) => ({ U: r.pick(LED_SUPPLY), color: r.pick(COLORS), IF: r.pick(LED_CURRENTS) }),
    ({ U, color, IF }) => {
      const UR = U - count * LED_UF[color];
      return UR >= 1 && UR * IF <= P_MAX;
    },
  );
}

const resistor: ExerciseTemplate = {
  id: 'led-vorwiderstand',
  moduleId: MODULE_ID,
  title: 'Vorwiderstand berechnen',
  level: 1,
  generate(seed) {
    const { U, color, IF } = drawSetup(seed);
    const UF = LED_UF[color];
    const R = (U - UF) / IF;
    return {
      id: `led-vorwiderstand-${seed}`,
      seed,
      prompt: `Eine ${LED_COLOR_ADJ[color]} LED soll an ${fmt(U, 'V')} mit ${fmt(IF, 'A')} leuchten. Ihre Durchlassspannung ist ${fmt(UF, 'V')}. Wie groß muss der Vorwiderstand sein?`,
      given: [given('U', U, 'V'), ledGiven(color), given('I_\\text{F}', IF, 'A')],
      gaps: [gap('RV', 'R_\\text{V}', 'Ω', R)],
      hints: [
        'Am Vorwiderstand liegt die Restspannung $U_\\text{R} = U - U_\\text{F}$.',
        'Dann gilt $R_\\text{V} = \\dfrac{U - U_\\text{F}}{I_\\text{F}}$. Rechne den Strom in Ampere um.',
      ],
      solution: [
        `$U_\\text{R} = U - U_\\text{F} = ${tex(U, 'V')} - ${tex(UF, 'V')} = ${tex(U - UF, 'V')}$`,
        `$R_\\text{V} = \\dfrac{U_\\text{R}}{I_\\text{F}} = \\dfrac{${tex(U - UF, 'V')}}{${tex(IF, 'A')}} = ${tex(R, 'Ω')}$`,
      ],
    };
  },
};

const current: ExerciseTemplate = {
  id: 'led-strom',
  moduleId: MODULE_ID,
  title: 'Strom durch die LED',
  level: 1,
  generate(seed) {
    const rng = createRng(seed);
    const { U, color, R } = drawUntil(
      rng,
      (r) => ({ U: r.pick(LED_SUPPLY), color: r.pick(COLORS), R: pickE12(r, 100, 2200) }),
      ({ U, color, R }) => {
        const I = (U - LED_UF[color]) / R;
        return I >= 0.003 && I <= LED_I_RATED && (U - LED_UF[color]) * I <= P_MAX;
      },
    );
    const UF = LED_UF[color];
    const I = (U - UF) / R;
    return {
      id: `led-strom-${seed}`,
      seed,
      prompt: `Eine ${LED_COLOR_ADJ[color]} LED (${fmt(UF, 'V')}) liegt mit einem Vorwiderstand von ${fmt(R, 'Ω')} an ${fmt(U, 'V')}. Welcher Strom fließt?`,
      given: [given('U', U, 'V'), ledGiven(color), given('R_\\text{V}', R, 'Ω')],
      gaps: [gap('I', 'I', 'A', I)],
      hints: [
        'Berechne zuerst die Spannung am Vorwiderstand: $U_\\text{R} = U - U_\\text{F}$.',
        'Der Strom ist überall gleich: $I = \\dfrac{U_\\text{R}}{R_\\text{V}}$.',
      ],
      solution: [
        `$U_\\text{R} = ${tex(U, 'V')} - ${tex(UF, 'V')} = ${tex(U - UF, 'V')}$`,
        `$I = \\dfrac{U_\\text{R}}{R_\\text{V}} = \\dfrac{${tex(U - UF, 'V')}}{${tex(R, 'Ω')}} = ${tex(I, 'A')}$`,
      ],
    };
  },
};

const standard: ExerciseTemplate = {
  id: 'led-normwert',
  moduleId: MODULE_ID,
  title: 'Normwert wählen',
  level: 2,
  generate(seed) {
    // Nur Werte, die selbst kein E12-Wert sind: Sonst gäbe es keinen „nächstgrößeren“ Normwert.
    const IF = 0.02;
    // Nur Werte, die selbst kein E12-Wert sind: Sonst gäbe es keinen „nächstgrößeren“ Normwert.
    const { U, color } = drawUntil(
      createRng(seed + 104729),
      (r) => ({ U: r.pick(LED_SUPPLY), color: r.pick(COLORS) }),
      ({ U, color }) => {
        const R = (U - LED_UF[color]) / IF;
        return U - LED_UF[color] >= 1 && (U - LED_UF[color]) * IF <= P_MAX && nextE12(R) > R * (1 + 1e-6);
      },
    );
    const UF = LED_UF[color];
    const R = (U - UF) / IF;
    const RN = nextE12(R);
    const I = (U - UF) / RN;
    return {
      id: `led-normwert-${seed}`,
      seed,
      prompt: `Eine ${LED_COLOR_ADJ[color]} LED (${fmt(UF, 'V')}) soll an ${fmt(U, 'V')} mit 20 mA leuchten. Berechne den Vorwiderstand, wähle den nächstgrößeren Normwert der E12-Reihe und berechne den Strom, der dann fließt.`,
      given: [given('U', U, 'V'), ledGiven(color), given('I_\\text{F}', IF, 'A')],
      gaps: [gap('RV', 'R_\\text{V}', 'Ω', R), gap('RN', 'R_\\text{Norm}', 'Ω', RN), gap('I', 'I', 'A', I)],
      hints: [
        '$R_\\text{V} = \\dfrac{U - U_\\text{F}}{I_\\text{F}}$',
        'E12-Reihe: 10 – 12 – 15 – 18 – 22 – 27 – 33 – 39 – 47 – 56 – 68 – 82 (mal 10, 100, 1000 …). Nimm den nächstgrößeren Wert.',
        'Mit dem Normwert gilt $I = \\dfrac{U - U_\\text{F}}{R_\\text{Norm}}$. Der Strom ist etwas kleiner als 20 mA.',
      ],
      solution: [
        `$R_\\text{V} = \\dfrac{${tex(U, 'V')} - ${tex(UF, 'V')}}{${tex(IF, 'A')}} = ${tex(R, 'Ω')}$`,
        `Nächstgrößerer E12-Wert: $R_\\text{Norm} = ${tex(RN, 'Ω')}$`,
        `$I = \\dfrac{${tex(U - UF, 'V')}}{${tex(RN, 'Ω')}} = ${tex(I, 'A')}$`,
      ],
    };
  },
};

const power: ExerciseTemplate = {
  id: 'led-leistung',
  moduleId: MODULE_ID,
  title: 'Leistung an LED und Vorwiderstand',
  level: 3,
  generate(seed) {
    const rng = createRng(seed);
    const { U, color, R } = drawUntil(
      rng,
      (r) => ({ U: r.pick(LED_SUPPLY), color: r.pick(COLORS), R: pickE12(r, 100, 1500) }),
      ({ U, color, R }) => {
        const I = (U - LED_UF[color]) / R;
        return I >= 0.005 && I <= LED_I_RATED && (U - LED_UF[color]) * I <= P_MAX;
      },
    );
    const UF = LED_UF[color];
    const UR = U - UF;
    const I = UR / R;
    return {
      id: `led-leistung-${seed}`,
      seed,
      prompt: `Eine ${LED_COLOR_ADJ[color]} LED (${fmt(UF, 'V')}) liegt mit ${fmt(R, 'Ω')} Vorwiderstand an ${fmt(U, 'V')}. Berechne den Strom, die Leistung am Vorwiderstand und die Leistung der LED.`,
      given: [given('U', U, 'V'), ledGiven(color), given('R_\\text{V}', R, 'Ω')],
      gaps: [
        gap('I', 'I', 'A', I),
        gap('PR', 'P_\\text{R}', 'W', UR * I),
        gap('PLED', 'P_\\text{LED}', 'W', UF * I),
      ],
      hints: [
        '$I = \\dfrac{U - U_\\text{F}}{R_\\text{V}}$',
        'Am Vorwiderstand: $P_\\text{R} = U_\\text{R} \\cdot I$ mit $U_\\text{R} = U - U_\\text{F}$.',
        'An der LED: $P_\\text{LED} = U_\\text{F} \\cdot I$. Zusammen ergibt das $U \\cdot I$.',
      ],
      solution: [
        `$I = \\dfrac{${tex(UR, 'V')}}{${tex(R, 'Ω')}} = ${tex(I, 'A')}$`,
        `$P_\\text{R} = ${tex(UR, 'V')} \\cdot ${tex(I, 'A')} = ${tex(UR * I, 'W')}$`,
        `$P_\\text{LED} = ${tex(UF, 'V')} \\cdot ${tex(I, 'A')} = ${tex(UF * I, 'W')}$`,
      ],
    };
  },
};

const twoLeds: ExerciseTemplate = {
  id: 'led-reihe',
  moduleId: MODULE_ID,
  title: 'Zwei LEDs in Reihe',
  level: 3,
  generate(seed) {
    const { U, color, IF } = drawSetup(seed + 15485863, 2);
    const UF = LED_UF[color];
    const UR = U - 2 * UF;
    const R = UR / IF;
    return {
      id: `led-reihe-${seed}`,
      seed,
      prompt: `Zwei ${LED_COLOR_ADJ[color]} LEDs (je ${fmt(UF, 'V')}) sind in Reihe geschaltet und liegen mit einem Vorwiderstand an ${fmt(U, 'V')}. Es sollen ${fmt(IF, 'A')} fließen. Wie groß ist die Spannung am Vorwiderstand, wie groß der Vorwiderstand?`,
      given: [given('U', U, 'V'), ledGiven(color), given('I_\\text{F}', IF, 'A')],
      gaps: [gap('UR', 'U_\\text{R}', 'V', UR, 'V'), gap('RV', 'R_\\text{V}', 'Ω', R)],
      hints: [
        'In der Reihenschaltung addieren sich die Spannungen: $U = U_\\text{R} + U_\\text{F} + U_\\text{F}$.',
        'Also $U_\\text{R} = U - 2 \\cdot U_\\text{F}$ und $R_\\text{V} = \\dfrac{U_\\text{R}}{I_\\text{F}}$.',
      ],
      solution: [
        `$U_\\text{R} = ${tex(U, 'V')} - 2 \\cdot ${tex(UF, 'V')} = ${tex(UR, 'V')}$`,
        `$R_\\text{V} = \\dfrac{${tex(UR, 'V')}}{${tex(IF, 'A')}} = ${tex(R, 'Ω')}$`,
        'Ein Vorwiderstand reicht für beide LEDs, weil durch alle derselbe Strom fließt.',
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [resistor, current, standard, power, twoLeds];

export const errors = {
  ...BASE_ERRORS,
};

export const led: ModuleContent = {
  id: MODULE_ID,
  title: 'Leuchtdiode (LED)',
  explain,
  discover,
  exercises,
  errors,
};
