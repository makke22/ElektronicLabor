/** Modul 11: Schwingkreis – Energieaustausch, Thomsonsche Formel, Dämpfung, Reihen- und Parallelresonanz */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil } from '../exercise/rng';
import { fmt, gap, given, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'resonance';

export const explain: ExplainSection[] = [
  {
    id: 'aufbau',
    title: 'Was ist ein Schwingkreis?',
    body: [
      {
        type: 'p',
        text: 'Ein **Schwingkreis** besteht aus einer Spule $L$ und einem Kondensator $C$. Beide speichern Energie: der Kondensator im elektrischen Feld, die Spule im magnetischen Feld.',
      },
      {
        type: 'p',
        text: 'Lädst du den Kondensator und verbindest ihn dann mit der Spule, pendelt die Energie zwischen den beiden hin und her. Strom und Spannung schwingen wie ein Pendel.',
      },
      {
        type: 'example',
        title: 'Vergleich mit dem Pendel',
        text: 'Ganz oben hat das Pendel nur Lageenergie (wie der geladene Kondensator). Ganz unten ist es am schnellsten und hat nur Bewegungsenergie (wie die Spule mit dem größten Strom). Reibung bremst das Pendel, im Schwingkreis macht das der Widerstand $R$.',
      },
    ],
  },
  {
    id: 'energie',
    title: 'Energie pendelt zwischen C und L',
    body: [
      {
        type: 'list',
        items: [
          'Am Anfang ist der Kondensator auf $U_0$ geladen. Die ganze Energie steckt in ihm: $W_C = \\frac{1}{2} C U_0^2$.',
          'Der Kondensator entlädt sich über die Spule. Der Strom wächst langsam, weil die Spule sich gegen jede Stromänderung wehrt.',
          'Nach einer Viertelperiode ist $u_C = 0$ und der Strom am größten. Jetzt steckt die Energie in der Spule: $W_L = \\frac{1}{2} L i^2$.',
          'Die Spule treibt den Strom weiter und lädt den Kondensator umgekehrt auf. Dann beginnt alles in die andere Richtung.',
        ],
      },
      {
        type: 'p',
        text: 'Ohne Widerstand bleibt die Summe gleich: $W_C + W_L = \\frac{1}{2} C U_0^2$. Daraus folgt der größte Strom $\\hat{i} = U_0 \\sqrt{C/L}$.',
      },
    ],
  },
  {
    id: 'frequenz',
    title: 'Resonanzfrequenz',
    body: [
      {
        type: 'p',
        text: 'Wie schnell die Energie pendelt, hängt nur von $L$ und $C$ ab. Die **Thomsonsche Schwingungsformel** liefert die Resonanzfrequenz $f_0$:',
      },
      {
        type: 'formula',
        tex: 'f_0 = \\frac{1}{2\\pi\\sqrt{L \\cdot C}}',
        spoken: 'f 0 gleich 1 durch 2 pi mal Wurzel aus L mal C',
      },
      {
        type: 'list',
        items: [
          'Größeres $L$ oder größeres $C$: Die Schwingung wird langsamer, $f_0$ kleiner.',
          'Wegen der Wurzel: Viermal so großes $C$ halbiert $f_0$.',
          'Die Periodendauer ist $T_0 = \\dfrac{1}{f_0}$.',
          'Bei $f_0$ sind die Blindwiderstände gleich groß: $X_L = X_C$, also $2\\pi f_0 L = \\dfrac{1}{2\\pi f_0 C}$.',
        ],
      },
      {
        type: 'example',
        title: 'Beispiel',
        text: '$L$ = 1 H und $C$ = 10 µF ergeben $f_0 = \\dfrac{1}{2\\pi\\sqrt{1\\,\\mathrm{H} \\cdot 10\\,\\mu\\mathrm{F}}} \\approx$ 50,3 Hz. Das ist fast genau die Netzfrequenz von 50 Hz: Am Netz mit 230 V würde dieser Kreis in Resonanz geraten und gefährlich hohe Spannungen an $L$ und $C$ erzeugen.',
      },
    ],
  },
  {
    id: 'daempfung',
    title: 'Dämpfung',
    body: [
      {
        type: 'p',
        text: 'Jeder echte Schwingkreis hat einen Widerstand $R$ (Draht der Spule, Leitungen). In ihm wird bei jeder Schwingung ein Teil der Energie zu Wärme. Die Schwingung klingt ab: Sie ist **gedämpft**.',
      },
      {
        type: 'list',
        items: [
          'Kleines $R$: viele Schwingungen, die langsam kleiner werden.',
          'Beim **aperiodischen Grenzfall** $R = 2\\sqrt{L/C}$ schwingt nichts mehr. Die Spannung geht am schnellsten auf 0 zurück, ohne überzuschwingen.',
          'Noch größeres $R$ (**Kriechfall**): Die Spannung kriecht langsam auf 0.',
        ],
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Mit Dämpfung schwingt der Kreis etwas langsamer als mit $f_0$. Bei kleinem $R$ ist der Unterschied kaum messbar.',
      },
    ],
  },
  {
    id: 'reihe',
    title: 'Reihenschwingkreis am Generator',
    body: [
      {
        type: 'p',
        text: 'Ein Funktionsgenerator treibt $R$, $L$ und $C$ in Reihe an. Bei $f_0$ heben sich $X_L$ und $X_C$ genau auf. Übrig bleiben nur die Widerstände: $R$ im Kreis und der Innenwiderstand $R_\\text{i}$ des Generators. Der Strom ist am **größten**.',
      },
      {
        type: 'formula',
        tex: 'I_\\text{max} = \\frac{U}{R_\\text{i} + R} \\qquad U_L = U_C = I \\cdot X_L',
        spoken: 'I max gleich U durch R i plus R, U L gleich U C gleich I mal X L',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Bei kleiner Dämpfung sind $U_L$ und $U_C$ bei Resonanz viel größer als die Generatorspannung (**Spannungsüberhöhung**). Kondensator und Spule müssen das aushalten.',
      },
      {
        type: 'p',
        text: 'Je kleiner der gesamte Widerstand, desto höher und schmaler ist die Resonanzkurve. Das Maß dafür ist die **Güte** $Q = \\dfrac{1}{R_\\text{i} + R}\\sqrt{L/C} = \\dfrac{U_C}{U}$ bei $f_0$. Nur bei $Q > 1$ gibt es eine Spannungsüberhöhung.',
      },
    ],
  },
  {
    id: 'parallel',
    title: 'Parallelschwingkreis',
    body: [
      {
        type: 'p',
        text: 'Liegen $L$ und $C$ parallel, pendelt bei $f_0$ ein großer Strom zwischen ihnen hin und her. Von außen fließt nur so viel nach, wie ein Parallelwiderstand $R_\\text{p}$ verbraucht: Der Kreis wirkt bei $f_0$ wie der Widerstand $R_\\text{p}$, ohne $R_\\text{p}$ wie ein unendlich großer Widerstand. Der Generatorstrom ist bei $f_0$ am **kleinsten**, die Spannung am Kreis am größten.',
      },
      {
        type: 'list',
        items: [
          'Reihenschwingkreis: Bei $f_0$ ist sein Widerstand am **kleinsten**. Quer zur Leitung geschaltet leitet er $f_0$ ab (Saugkreis).',
          'Parallelschwingkreis: Bei $f_0$ ist sein Widerstand am **größten**. In die Leitung geschaltet sperrt er $f_0$ (Sperrkreis).',
          'Anwendungen: Sender im Radio einstellen, Oszillatoren, Sperrkreise gegen Störfrequenzen.',
        ],
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'energie',
    task: 'Versuch **Freie Schwingung**, $R$ = 0 Ω. Leg den Schalter auf **Schwingen** und beobachte die Energiebalken.',
    observation:
      'Die Energie pendelt zwischen Kondensator und Spule. Ist $u_C = 0$, steckt alles in der Spule und der Strom ist am größten. Die Summe bleibt gleich.',
  },
  {
    id: 'frequenz',
    task: 'Lies $f_0$ ab. Stell dann $C$ von 2,2 µF auf 10 µF (etwa viermal so groß).',
    observation:
      '$f_0$ wird etwa halb so groß. Wegen der Wurzel in $f_0 = 1/(2\\pi\\sqrt{LC})$ halbiert viermal so viel $C$ die Frequenz.',
  },
  {
    id: 'daempfung',
    task: 'Mit $L$ = 1 H und $C$ = 10 µF: Stell $R$ nacheinander auf 10 Ω, 100 Ω und 1 kΩ.',
    observation:
      'Bei 10 Ω klingt die Schwingung langsam ab, bei 100 Ω schnell. Bei 1 kΩ schwingt nichts mehr (Kriechfall), weil $R$ größer ist als $2\\sqrt{L/C}$ ≈ 632 Ω. Die Energie wird im Widerstand zu Wärme.',
  },
  {
    id: 'reihe',
    task: 'Versuch **Resonanz**, **Reihe**, $R$ = 0 Ω. Fahr mit der Frequenz langsam über $f_0$. Stell danach $R$ = 100 Ω.',
    observation:
      'Bei $f_0$ ist der Strom am größten: $I = 1\\,\\text{V} / 50\\,\\Omega = 20\\,\\text{mA}$, nur der Innenwiderstand begrenzt. $U_C$ und $U_L$ sind dort gleich groß und viel größer als die Generatorspannung von 1 V (Spannungsüberhöhung, $Q$ ≈ 6,3). Mit 100 Ω wird die Kurve niedriger und breiter: Mehr Dämpfung heißt kleinere Güte.',
  },
  {
    id: 'parallel',
    task: 'Wechsle auf **Parallel**, stell $R_\\text{p}$ auf „kein R“ und fahr wieder über $f_0$. Probier danach $R_\\text{p}$ = 1 kΩ.',
    observation:
      'Jetzt ist der Generatorstrom bei $f_0$ am kleinsten und die Spannung am Kreis am größten. Ohne $R_\\text{p}$ fließt bei $f_0$ gar kein Strom: Der Kreis sperrt. Mit $R_\\text{p}$ fließt bei $f_0$ ein kleiner Strom, die Kurve wird flacher.',
  },
];

/* ───────────── Üben ───────────── */

const TWO_PI = 2 * Math.PI;
const f0Of = (L: number, C: number) => 1 / (TWO_PI * Math.sqrt(L * C));

const L_SET: readonly number[] = [10e-3, 22e-3, 47e-3, 100e-3, 220e-3, 470e-3, 1];
const C_SET: readonly number[] = [100e-9, 220e-9, 470e-9, 1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6];

const frequency: ExerciseTemplate = {
  id: 'resonance-f0',
  moduleId: MODULE_ID,
  title: 'Resonanzfrequenz berechnen',
  level: 1,
  generate(seed) {
    const { L, C } = drawUntil(
      createRng(seed + 5),
      (r) => ({ L: r.pick(L_SET), C: r.pick(C_SET) }),
      ({ L, C }) => f0Of(L, C) >= 20 && f0Of(L, C) <= 20e3,
    );
    const f0 = f0Of(L, C);
    const T0 = 1 / f0;
    return {
      id: `resonance-f0-${seed}`,
      seed,
      prompt: `Ein Schwingkreis besteht aus einer Spule mit ${fmt(L, 'H')} und einem Kondensator mit ${fmt(C, 'F')}. Berechne die Resonanzfrequenz und die Periodendauer.`,
      given: [given('L', L, 'H'), given('C', C, 'F')],
      gaps: [gap('f0', 'f_0', 'Hz', f0), gap('T0', 'T_0', 's', T0)],
      hints: [
        'Thomsonsche Formel: $f_0 = \\dfrac{1}{2\\pi\\sqrt{L \\cdot C}}$. Rechne $L$ in H und $C$ in F ein.',
        'Die Periodendauer ist der Kehrwert: $T_0 = \\dfrac{1}{f_0}$.',
      ],
      solution: [
        `$f_0 = \\dfrac{1}{2\\pi\\sqrt{${tex(L, 'H')} \\cdot ${tex(C, 'F')}}} = ${tex(f0, 'Hz')}$`,
        `$T_0 = \\dfrac{1}{f_0} = \\dfrac{1}{${tex(f0, 'Hz')}} = ${tex(T0, 's')}$`,
      ],
    };
  },
};

/** Mittelwelle: Sendefrequenzen in Hz und Antennenspulen in H */
const MW_F: readonly number[] = [550e3, 600e3, 750e3, 900e3, 1000e3, 1200e3, 1500e3];
const MW_L: readonly number[] = [100e-6, 150e-6, 220e-6, 330e-6];

const tuning: ExerciseTemplate = {
  id: 'resonance-abstimmen',
  moduleId: MODULE_ID,
  title: 'Radio abstimmen',
  level: 2,
  generate(seed) {
    // nur Paare, deren Kapazität in den Bereich eines Drehkondensators (20 … 500 pF) fällt
    const { f0, L } = drawUntil(
      createRng(seed + 17),
      (r) => ({ f0: r.pick(MW_F), L: r.pick(MW_L) }),
      ({ f0, L }) => 1 / ((TWO_PI * f0) ** 2 * L) <= 500e-12,
    );
    const C = 1 / ((TWO_PI * f0) ** 2 * L);
    return {
      id: `resonance-abstimmen-${seed}`,
      seed,
      prompt: `Ein Radio soll einen Mittelwellensender mit ${fmt(f0, 'Hz')} empfangen. Die Spule im Eingangskreis hat ${fmt(L, 'H')}. Auf welche Kapazität musst du den Drehkondensator einstellen?`,
      given: [given('f_0', f0, 'Hz'), given('L', L, 'H')],
      gaps: [gap('C', 'C', 'F', C)],
      hints: [
        'Stell die Thomsonsche Formel nach $C$ um: $C = \\dfrac{1}{(2\\pi f_0)^2 \\cdot L}$.',
        'Rechne mit Hz und H. Das Ergebnis liegt im Bereich von Pikofarad (pF).',
      ],
      solution: [
        `$C = \\dfrac{1}{(2\\pi \\cdot ${tex(f0, 'Hz')})^2 \\cdot ${tex(L, 'H')}} = ${tex(C, 'F')}$`,
        'Zur Kontrolle: Ein Drehkondensator im Radio lässt sich etwa zwischen 20 pF und 500 pF einstellen.',
      ],
    };
  },
};

const seriesAtResonance: ExerciseTemplate = {
  id: 'resonance-reihe',
  moduleId: MODULE_ID,
  title: 'Reihenschwingkreis bei Resonanz',
  level: 2,
  generate(seed) {
    const { U, R, L, C } = drawUntil(
      createRng(seed + 29),
      (r) => ({
        U: r.pick([1, 2, 5]),
        R: r.pick([22, 47, 100, 220]),
        L: r.pick([0.1, 0.22, 0.47, 1]),
        C: r.pick([1e-6, 2.2e-6, 4.7e-6, 10e-6]),
      }),
      ({ U, R, L, C }) => {
        const uc = (U / R) * Math.sqrt(L / C);
        return uc >= 2 * U && uc <= 120;
      },
    );
    const f0 = f0Of(L, C);
    const I = U / R;
    const XL = TWO_PI * f0 * L;
    const UC = I * XL;
    return {
      id: `resonance-reihe-${seed}`,
      seed,
      prompt: `Ein Reihenschwingkreis mit ${fmt(R, 'Ω')}, ${fmt(L, 'H')} und ${fmt(C, 'F')} hängt an einem Generator mit ${fmt(U, 'V')}~ (Innenwiderstand vernachlässigt). Der Generator ist auf die Resonanzfrequenz eingestellt. Berechne $f_0$, den Strom und die Spannung am Kondensator.`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('L', L, 'H'), given('C', C, 'F')],
      gaps: [gap('f0', 'f_0', 'Hz', f0), gap('I', 'I', 'A', I), gap('UC', 'U_C', 'V', UC)],
      hints: [
        '$f_0 = \\dfrac{1}{2\\pi\\sqrt{L \\cdot C}}$.',
        'Bei $f_0$ heben sich $X_L$ und $X_C$ auf. Es bleibt nur $R$: $I = \\dfrac{U}{R}$.',
        '$U_C = I \\cdot X_C$, und bei Resonanz ist $X_C = X_L = 2\\pi f_0 L$.',
      ],
      solution: [
        `$f_0 = \\dfrac{1}{2\\pi\\sqrt{${tex(L, 'H')} \\cdot ${tex(C, 'F')}}} = ${tex(f0, 'Hz')}$`,
        `$I = \\dfrac{U}{R} = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(I, 'A')}$`,
        `$X_L = 2\\pi f_0 L = ${tex(XL, 'Ω')}$, $U_C = I \\cdot X_L = ${tex(UC, 'V')}$`,
        `Die Spannung am Kondensator ist ${tex(UC / U, '', 3)}-mal so groß wie die Generatorspannung (Spannungsüberhöhung).`,
      ],
    };
  },
};

const energy: ExerciseTemplate = {
  id: 'resonance-energie',
  moduleId: MODULE_ID,
  title: 'Energie und größter Strom',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 41);
    const U0 = rng.pick([5, 6, 9, 10, 12]);
    const C = rng.pick([10e-6, 22e-6, 47e-6, 100e-6]);
    const L = rng.pick([0.1, 0.22, 0.47, 1]);
    const W = 0.5 * C * U0 * U0;
    const iMax = U0 * Math.sqrt(C / L);
    return {
      id: `resonance-energie-${seed}`,
      seed,
      prompt: `Ein Kondensator mit ${fmt(C, 'F')} ist auf ${fmt(U0, 'V')} geladen. Dann wird er mit einer Spule mit ${fmt(L, 'H')} verbunden (ohne Widerstand). Wie viel Energie schwingt im Kreis, und wie groß wird der Strom höchstens?`,
      given: [given('U_0', U0, 'V'), given('C', C, 'F'), given('L', L, 'H')],
      gaps: [gap('W', 'W', 'J', W), gap('imax', '\\hat{i}', 'A', iMax)],
      hints: [
        'Am Anfang steckt alles im Kondensator: $W = \\frac{1}{2} C U_0^2$.',
        'Beim größten Strom ist $u_C = 0$ und alles in der Spule: $\\frac{1}{2} L \\hat{i}^2 = W$, also $\\hat{i} = \\sqrt{\\dfrac{2W}{L}}$.',
      ],
      solution: [
        `$W = \\frac{1}{2} \\cdot ${tex(C, 'F')} \\cdot (${tex(U0, 'V')})^2 = ${tex(W, 'J')}$`,
        `$\\hat{i} = \\sqrt{\\dfrac{2W}{L}} = \\sqrt{\\dfrac{2 \\cdot ${tex(W, 'J')}}{${tex(L, 'H')}}} = ${tex(iMax, 'A')}$`,
      ],
    };
  },
};

const damping: ExerciseTemplate = {
  id: 'resonance-grenzfall',
  moduleId: MODULE_ID,
  title: 'Aperiodischer Grenzfall',
  level: 3,
  generate(seed) {
    const { L, C } = drawUntil(
      createRng(seed + 59),
      (r) => ({ L: r.pick(L_SET), C: r.pick(C_SET) }),
      ({ L, C }) => {
        const rc = 2 * Math.sqrt(L / C);
        return rc >= 10 && rc <= 10e3;
      },
    );
    const Rc = 2 * Math.sqrt(L / C);
    const f0 = f0Of(L, C);
    return {
      id: `resonance-grenzfall-${seed}`,
      seed,
      prompt: `Ein Schwingkreis hat ${fmt(L, 'H')} und ${fmt(C, 'F')}. Mit welcher Frequenz schwingt er ohne Widerstand? Ab welchem Widerstand im Kreis schwingt er nicht mehr (aperiodischer Grenzfall)?`,
      given: [given('L', L, 'H'), given('C', C, 'F')],
      gaps: [gap('f0', 'f_0', 'Hz', f0), gap('Rc', 'R_\\text{Grenz}', 'Ω', Rc)],
      hints: [
        '$f_0 = \\dfrac{1}{2\\pi\\sqrt{L \\cdot C}}$.',
        'Grenzfall: $R = 2\\sqrt{\\dfrac{L}{C}}$. Rechne $L$ in H und $C$ in F.',
      ],
      solution: [
        `$f_0 = \\dfrac{1}{2\\pi\\sqrt{${tex(L, 'H')} \\cdot ${tex(C, 'F')}}} = ${tex(f0, 'Hz')}$`,
        `$R = 2\\sqrt{\\dfrac{${tex(L, 'H')}}{${tex(C, 'F')}}} = ${tex(Rc, 'Ω')}$`,
        'Mit noch größerem Widerstand kriecht die Spannung nur noch langsam auf 0 (Kriechfall).',
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [frequency, tuning, seriesAtResonance, energy, damping];

export const errors = { ...BASE_ERRORS };

export const resonance: ModuleContent = {
  id: MODULE_ID,
  title: 'Schwingkreis',
  explain,
  discover,
  exercises,
  errors,
};
