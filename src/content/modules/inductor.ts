/** Modul 9: Spule – Einschalten, Abschalten, Zeitkonstante τ = L/R, Selbstinduktion */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import { fmt, gap, given, SUPPLY_VOLTAGES, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'inductor';

/** Induktivitäten (E3-Reihe, CEI EN 60063) von 10 mH bis 10 H */
export const L_VALUES: readonly number[] = [1e-2, 1e-1, 1]
  .flatMap((d) => [1, 2.2, 4.7].map((v) => Number((v * d).toPrecision(2))))
  .concat([10]);

/** Entladewiderstände für das Abschalten */
export const RE_VALUES: readonly number[] = [100, 1000, 10e3];

/** Anteil des Endstroms nach n·τ (Einschalten), gerundet wie in der Tabelle */
export const RISE_TABLE: readonly { n: number; percent: number }[] = [
  { n: 1, percent: 63 },
  { n: 2, percent: 86 },
  { n: 3, percent: 95 },
  { n: 4, percent: 98 },
  { n: 5, percent: 99 },
];

export const explain: ExplainSection[] = [
  {
    id: 'aufbau',
    title: 'Was ist eine Spule?',
    body: [
      {
        type: 'p',
        text: 'Eine Spule ist ein aufgewickelter Draht. Fließt Strom hindurch, entsteht ein **Magnetfeld**. In diesem Feld steckt Energie.',
      },
      {
        type: 'p',
        text: 'Ändert sich der Strom, ändert sich auch das Magnetfeld. Dabei entsteht in der Spule selbst eine Spannung: die **Selbstinduktion**. Sie ist umso größer, je schneller sich der Strom ändert:',
      },
      {
        type: 'formula',
        tex: 'u_\\text{L} = L \\cdot \\frac{\\Delta i}{\\Delta t}',
        spoken: 'u L gleich L mal Delta i durch Delta t',
      },
      {
        type: 'p',
        text: 'Der Pfeil von $u_\\text{L}$ zeigt in Stromrichtung. Fällt der Strom, ist $u_\\text{L}$ negativ.',
      },
      {
        type: 'list',
        items: [
          'Die Kenngröße heißt **Induktivität** $L$, Einheit **Henry** (H).',
          'Mehr Windungen und ein **Eisenkern** machen $L$ größer.',
          'Die Selbstinduktion wirkt immer **gegen die Änderung**: Die Spule bremst einen steigenden Strom und hält einen fallenden Strom aufrecht.',
          'Wir rechnen mit einer **idealen Spule**: Ihren Drahtwiderstand zählen wir zu $R$.',
        ],
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'Relais, Schütze und Motoren enthalten Spulen. Die Zündspule im Auto erzeugt beim Abschalten viele tausend Volt. Am Netz (230 V, 50 Hz) ändert sich der Strom ständig: Dort hat die Spule einen Blindwiderstand – mehr dazu beim Schwingkreis.',
      },
    ],
  },
  {
    id: 'einschalten',
    title: 'Einschalten',
    body: [
      {
        type: 'p',
        text: 'Schließt du den Schalter, will der Strom sofort auf $\\frac{U}{R}$ springen. Die Spule wehrt sich dagegen: Im ersten Augenblick ist $i = 0$, und die ganze Spannung liegt an der Spule, $u_\\text{L} = U$.',
      },
      {
        type: 'formula',
        tex: 'i(t) = \\frac{U}{R} \\cdot \\left(1 - \\mathrm{e}^{-t/\\tau}\\right)',
        spoken: 'i von t gleich U durch R mal, 1 minus e hoch minus t durch tau',
      },
      {
        type: 'p',
        text: 'Der Strom steigt erst schnell, dann immer langsamer. Die Spannung an der Spule nimmt im selben Takt ab: $u_\\text{L}(t) = U \\cdot \\mathrm{e}^{-t/\\tau}$.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Das ist genau umgekehrt wie beim Kondensator: Dort springt der Strom und die Spannung steigt langsam. Bei der Spule springt die Spannung und der Strom steigt langsam.',
      },
    ],
  },
  {
    id: 'zeitkonstante',
    title: 'Die Zeitkonstante τ',
    body: [
      {
        type: 'p',
        text: 'Wie schnell der Strom steigt, bestimmt die **Zeitkonstante** $\\tau$:',
      },
      { type: 'formula', tex: '\\tau = \\frac{L}{R}', spoken: 'tau gleich L durch R' },
      {
        type: 'list',
        items: [
          'nach $1\\,\\tau$: 63 % des Endstroms',
          'nach $2\\,\\tau$: 86 %',
          'nach $3\\,\\tau$: 95 %',
          'nach $4\\,\\tau$: 98 %',
          'nach $5\\,\\tau$: 99 % – der Einschaltvorgang gilt als beendet',
        ],
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: '$L = 1\\,\\mathrm{H}$, $R = 100\\,\\Omega$: $\\tau = \\frac{1\\,\\mathrm{H}}{100\\,\\Omega} = 0{,}01\\,\\mathrm{s} = 10\\,\\mathrm{ms}$. Nach 50 ms fließt praktisch der volle Strom $\\frac{U}{R}$.',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Achtung, anders als beim Kondensator: **Größeres R macht τ kleiner.** Der Widerstand steht hier im Nenner. Henry durch Ohm ergibt Sekunden.',
      },
    ],
  },
  {
    id: 'abschalten',
    title: 'Abschalten und Spannungsspitze',
    body: [
      {
        type: 'p',
        text: 'Öffnest du den Schalter, treibt die Spule den Strom weiter. Dafür erzeugt sie selbst eine Spannung – so groß wie nötig. Der Strom fließt dann über den Vorwiderstand $R$ und den Entladewiderstand $R_\\text{E}$ weiter. War vorher der Strom $I$ eingestellt, ist die Spannung an der Spule im ersten Augenblick:',
      },
      {
        type: 'formula',
        tex: 'u_\\text{L}(0) = -\\,I \\cdot (R + R_\\text{E})',
        spoken: 'u L von null gleich minus I mal, R plus R E',
      },
      {
        type: 'p',
        text: 'Das Minus heißt: Die Spannung ist umgepolt, sie treibt den Strom in derselben Richtung weiter. Mit großem $R_\\text{E}$ wird die Spitze viel größer als die Quellenspannung. Der Strom klingt mit $\\tau = \\frac{L}{R + R_\\text{E}}$ ab.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Ohne Weg für den Strom springt am Schalter ein **Funke** über. Die Spitze zerstört Kontakte und Elektronik. Deshalb bekommen Relais- und Schützspulen eine **Freilaufdiode**, einen Varistor oder ein RC-Glied. Auch für dich ist das gefährlich: Fass beim Abschalten die Anschlüsse einer Spule nicht an, schon bei 12 V kann sie dir einen Schlag geben. Am offenen Schalter liegt dann $U + I \\cdot R_\\text{E}$.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'einschalten',
    task: 'Leg den Schalter auf **Ein** und starte. Beobachte $i$ und $u_\\text{L}$.',
    observation:
      'Am Anfang liegt die ganze Spannung an der Spule, der Strom ist 0. Dann steigt $i$ erst schnell, dann immer langsamer. $u_\\text{L}$ sinkt.',
  },
  {
    id: 'tau',
    task: 'Mach die Spule stromlos, starte und stell die Zeit auf $1\\,\\tau$. Wie viel Prozent des Endstroms $\\frac{U}{R}$ fließen?',
    observation: 'Etwa 63 %. Nach $5\\,\\tau$ sind es über 99 %.',
  },
  {
    id: 'r-verdoppeln',
    task: 'Verdopple $R$ ungefähr (z. B. 100 Ω → 220 Ω). Was passiert mit $\\tau$ und mit dem Endstrom?',
    observation:
      'Beide werden etwa halb so groß. Beim Kondensator wurde $\\tau$ mit größerem $R$ länger – hier ist es umgekehrt.',
  },
  {
    id: 'abschalten',
    task: 'Warte, bis der Strom fließt, und schalte dann auf **Aus**. Vergleiche die Spitze von $u_\\text{L}$ mit $U$.',
    observation:
      'Die Spannung an der Spule springt ins Negative. Ihr Betrag ist viel größer als $U$ (bei den Startwerten etwa 11-mal). Der Strom fließt in derselben Richtung weiter und klingt ab.',
  },
  {
    id: 'entladewiderstand',
    task: 'Wiederhole das Abschalten mit $R_\\text{E}$ = 100 Ω, 1 kΩ und 10 kΩ.',
    observation:
      'Je größer $R_\\text{E}$, desto höher die Spannungsspitze und desto schneller ist der Strom weg. Ganz ohne Weg für den Strom gäbe es einen Funken am Schalter.',
  },
];

/** τ = L/R in einem gut ablesbaren Bereich (10 µs … 213 ms); R ab 47 Ω, damit der Strom bei 12 V unter 1 A bleibt */
function drawRL(seed: number, offset = 0) {
  return drawUntil(
    createRng(seed + offset),
    (r) => ({ R: pickE12(r, 47, 1000), L: r.pick(L_VALUES) }),
    ({ R, L }) => L / R >= 1e-5 && L / R <= 1,
  );
}

const tau: ExerciseTemplate = {
  id: 'inductor-tau',
  moduleId: MODULE_ID,
  title: 'Zeitkonstante berechnen',
  level: 1,
  generate(seed) {
    const { R, L } = drawRL(seed);
    const t = L / R;
    return {
      id: `inductor-tau-${seed}`,
      seed,
      prompt: `Eine Spule mit ${fmt(L, 'H')} wird über ${fmt(R, 'Ω')} eingeschaltet. Wie groß ist die Zeitkonstante? Nach welcher Zeit fließt praktisch der volle Strom?`,
      given: [given('L', L, 'H'), given('R', R, 'Ω')],
      gaps: [gap('tau', '\\tau', 's', t), gap('t5', 't_\\text{voll}', 's', 5 * t)],
      hints: [
        '$\\tau = \\dfrac{L}{R}$. Rechne in Grundeinheiten: Henry durch Ohm ergibt Sekunden.',
        'Nach $5\\,\\tau$ ist der Einschaltvorgang zu über 99 % beendet.',
      ],
      solution: [
        `$\\tau = \\dfrac{L}{R} = \\dfrac{${tex(L, 'H')}}{${tex(R, 'Ω')}} = ${tex(t, 's')}$`,
        `$t_\\text{voll} = 5 \\cdot \\tau = ${tex(5 * t, 's')}$`,
      ],
    };
  },
};

const rise: ExerciseTemplate = {
  id: 'inductor-strom',
  moduleId: MODULE_ID,
  title: 'Strom nach n · τ',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 13);
    const U = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const n = rng.int(1, 3);
    const { R, L } = drawRL(seed, 4421);
    const I = U / R;
    const t = (n * L) / R;
    const i = I * (1 - Math.exp(-n));
    return {
      id: `inductor-strom-${seed}`,
      seed,
      prompt: `Eine Spule (${fmt(L, 'H')}) wird über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} eingeschaltet. Wie groß ist der Endstrom, und welcher Strom fließt nach ${fmt(t, 's', 4)}?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('L', L, 'H'), given('t', t, 's', 4)],
      gaps: [gap('I', 'I', 'A', I), gap('i', 'i', 'A', i)],
      hints: [
        'Der Endstrom hängt nur vom Widerstand ab: $I = \\dfrac{U}{R}$.',
        'Berechne $\\tau = \\dfrac{L}{R}$. Wie viele Zeitkonstanten ist $t$? Nach $1\\,\\tau$ fließen 63 %, nach $2\\,\\tau$ 86 %, nach $3\\,\\tau$ 95 % des Endstroms.',
      ],
      solution: [
        `$I = \\dfrac{U}{R} = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(I, 'A')}$`,
        `$\\tau = ${tex(L / R, 's')}$, $\\dfrac{t}{\\tau} = ${n}$`,
        `$i = I \\cdot (1 - \\mathrm{e}^{-${n}}) = ${tex(i, 'A')}$ (etwa ${RISE_TABLE[n - 1]!.percent} %)`,
      ],
    };
  },
};

const voltage: ExerciseTemplate = {
  id: 'inductor-spannung',
  moduleId: MODULE_ID,
  title: 'Spannung an der Spule',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 29);
    const U = rng.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12));
    const n = rng.int(1, 3);
    const { R, L } = drawRL(seed, 7717);
    const t = (n * L) / R;
    const uL = U * Math.exp(-n);
    return {
      id: `inductor-spannung-${seed}`,
      seed,
      prompt: `Eine Spule (${fmt(L, 'H')}) wird über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} eingeschaltet. Welche Spannung liegt im Einschaltaugenblick an der Spule, und welche nach ${fmt(t, 's', 4)}?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('L', L, 'H'), given('t', t, 's', 4)],
      gaps: [gap('u0', 'u_\\text{L}(0)', 'V', U, 'V'), gap('uL', 'u_\\text{L}', 'V', uL)],
      hints: [
        'Im ersten Augenblick fließt noch kein Strom. Dann fällt am Widerstand nichts ab.',
        'Danach gilt $u_\\text{L} = U \\cdot \\mathrm{e}^{-t/\\tau}$: nach $1\\,\\tau$ 36,8 %, nach $2\\,\\tau$ 13,5 %, nach $3\\,\\tau$ 5,0 % von $U$.',
      ],
      solution: [
        `$u_\\text{L}(0) = U = ${tex(U, 'V')}$`,
        `$\\tau = ${tex(L / R, 's')}$, $\\dfrac{t}{\\tau} = ${n}$`,
        `$u_\\text{L} = ${tex(U, 'V')} \\cdot \\mathrm{e}^{-${n}} = ${tex(uL, 'V')}$`,
      ],
    };
  },
};

const induction: ExerciseTemplate = {
  id: 'inductor-induktion',
  moduleId: MODULE_ID,
  title: 'Induktionsspannung',
  level: 2,
  generate(seed) {
    // Spannung höchstens 600 V (Größenordnung, die Lehrlinge an Messgeräten kennen)
    const { L, di, dt } = drawUntil(
      createRng(seed + 47),
      (r) => ({
        L: r.pick(L_VALUES.filter((l) => l >= 0.1)),
        di: r.pick([0.05, 0.1, 0.2, 0.5, 1]),
        dt: r.pick([1e-3, 2e-3, 5e-3, 10e-3, 20e-3]),
      }),
      (x) => (x.L * x.di) / x.dt <= 600,
    );
    const u = (L * di) / dt;
    return {
      id: `inductor-induktion-${seed}`,
      seed,
      prompt: `In einer Spule mit ${fmt(L, 'H')} steigt der Strom in ${fmt(dt, 's')} gleichmäßig um ${fmt(di, 'A')}. Wie groß ist der Betrag der Selbstinduktionsspannung?`,
      given: [given('L', L, 'H'), given('\\Delta i', di, 'A'), given('\\Delta t', dt, 's')],
      gaps: [gap('u', '|u_\\text{L}|', 'V', u)],
      hints: [
        '$|u_\\text{L}| = L \\cdot \\dfrac{\\Delta i}{\\Delta t}$.',
        'Rechne in Grundeinheiten: H, A und s. Dann kommt Volt heraus.',
      ],
      solution: [
        `$|u_\\text{L}| = ${tex(L, 'H')} \\cdot \\dfrac{${tex(di, 'A')}}{${tex(dt, 's')}} = ${tex(u, 'V')}$`,
        'Je schneller sich der Strom ändert, desto größer die Spannung.',
      ],
    };
  },
};

const peak: ExerciseTemplate = {
  id: 'inductor-spitze',
  moduleId: MODULE_ID,
  title: 'Spannungsspitze beim Abschalten',
  level: 3,
  generate(seed) {
    // Spitze höchstens 600 V
    const { U, R, RE, L } = drawUntil(
      createRng(seed + 61),
      (r) => ({
        U: r.pick(SUPPLY_VOLTAGES.filter((u) => u <= 12)),
        R: pickE12(r, 100, 1000),
        RE: r.pick(RE_VALUES),
        L: r.pick(L_VALUES.filter((l) => l >= 0.1)),
      }),
      (x) => (x.U / x.R) * (x.R + x.RE) <= 600,
    );
    const I = U / R;
    const peakU = I * (R + RE);
    const tOff = L / (R + RE);
    return {
      id: `inductor-spitze-${seed}`,
      seed,
      prompt: `Durch eine Spule (${fmt(L, 'H')}) fließt über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} der volle Strom. Dann wird umgeschaltet: Der Strom fließt nur noch über ${fmt(R, 'Ω')} und den Entladewiderstand ${fmt(RE, 'Ω')}. Wie groß ist der Betrag der Spannungsspitze an der Spule? Wie groß ist die Zeitkonstante beim Abschalten?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('R_\\text{E}', RE, 'Ω'), given('L', L, 'H')],
      gaps: [gap('peak', '|u_\\text{L}|', 'V', peakU), gap('tau', '\\tau_\\text{aus}', 's', tOff)],
      hints: [
        'Vor dem Abschalten fließt $I = \\dfrac{U}{R}$. Die Spule hält genau diesen Strom im ersten Augenblick aufrecht.',
        'Dieser Strom fließt durch $R$ und $R_\\text{E}$: $|u_\\text{L}| = I \\cdot (R + R_\\text{E})$ und $\\tau_\\text{aus} = \\dfrac{L}{R + R_\\text{E}}$.',
      ],
      solution: [
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(I, 'A')}$`,
        `$|u_\\text{L}| = I \\cdot (R + R_\\text{E}) = ${tex(I, 'A')} \\cdot ${tex(R + RE, 'Ω')} = ${tex(peakU, 'V')}$`,
        `$\\tau_\\text{aus} = \\dfrac{${tex(L, 'H')}}{${tex(R + RE, 'Ω')}} = ${tex(tOff, 's')}$`,
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [tau, rise, voltage, induction, peak];

export const errors = { ...BASE_ERRORS };

export const inductor: ModuleContent = {
  id: MODULE_ID,
  title: 'Spule',
  explain,
  discover,
  exercises,
  errors,
};
