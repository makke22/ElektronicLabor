/** Modul 10: Transformator – Aufbau, Übersetzung, Ströme, Leistung, Sicherheitstransformator */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil, pickE12 } from '../exercise/rng';
import { fmt, gap, given, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'transformer';

/** Nennleistungen kleiner Sicherheitstransformatoren in VA */
export const RATED_POWER: readonly number[] = [25, 40, 63, 100, 160, 250];
/** Ausgangsspannungen von Sicherheitstransformatoren in V (Kleinspannung) */
export const SAFETY_U2: readonly number[] = [6, 12, 24];

export const explain: ExplainSection[] = [
  {
    id: 'aufbau',
    title: 'Aufbau des Transformators',
    body: [
      {
        type: 'p',
        text: 'Ein Transformator (kurz Trafo) hat zwei Spulen auf einem gemeinsamen **Eisenkern**. Die **Primärwicklung** ($N_1$ Windungen) hängt an der Spannungsquelle. An der **Sekundärwicklung** ($N_2$ Windungen) hängt der Verbraucher.',
      },
      {
        type: 'list',
        items: [
          'Die beiden Wicklungen sind **nicht leitend verbunden**. Die Energie gelangt nur über das Magnetfeld im Kern auf die andere Seite.',
          'Der Kern besteht aus dünnen, gegeneinander isolierten Blechen. So entstehen weniger Wirbelströme und der Kern wird weniger heiß.',
          'Im Schaltzeichen (CEI EN 60617) stehen zwei Wicklungen, dazwischen ein Strich für den Eisenkern. Die Punkte markieren die gleichsinnigen Wicklungsanfänge.',
        ],
      },
      {
        type: 'example',
        title: 'Aus dem Alltag',
        text: 'Das Netz liefert 230 V mit 50 Hz. Klingeltrafo, Halogen-Trafo und Steuertrafo im Schaltschrank setzen diese Spannung auf 8 V, 12 V oder 24 V herunter.',
      },
    ],
  },
  {
    id: 'wechsel',
    title: 'Warum nur mit Wechselspannung?',
    body: [
      {
        type: 'p',
        text: 'Der Wechselstrom in der Primärwicklung erzeugt im Kern ein Magnetfeld, das ständig seine Richtung ändert. Dieses **wechselnde Magnetfeld** induziert in der Sekundärwicklung eine Spannung.',
      },
      {
        type: 'p',
        text: 'Bei **Gleichspannung** ändert sich das Feld nicht. Dann entsteht auf der Sekundärseite keine Spannung. ',
      },
      {
        type: 'p',
        text: 'Bei Wechselspannung bremst die Selbstinduktion der Primärwicklung den Strom: Ihr Blindwiderstand $X_\\text{L} = 2\\pi f L$ ist viel größer als der Kupferwiderstand. Bei Gleichspannung fällt diese Bremse weg. Dann begrenzt nur noch der kleine Kupferwiderstand den Strom.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Schließ einen Trafo nie an Gleichspannung an. Der Strom wird sehr groß, die Wicklung überhitzt oder die Sicherung löst aus.',
      },
    ],
  },
  {
    id: 'uebersetzung',
    title: 'Spannungen und Windungen',
    body: [
      {
        type: 'p',
        text: 'Jede Windung bekommt dieselbe Spannung. Die Spannungen verhalten sich deshalb wie die Windungszahlen. Das Verhältnis heißt **Übersetzungsverhältnis** $\\ddot{u}$:',
      },
      {
        type: 'formula',
        tex: '\\ddot{u} = \\frac{U_1}{U_2} = \\frac{N_1}{N_2}',
        spoken: 'ü gleich U 1 durch U 2 gleich N 1 durch N 2',
      },
      {
        type: 'p',
        text: 'Genau gilt das beim idealen Trafo. Beim echten Trafo gilt es im Leerlauf recht gut, unter Last ist $U_2$ kleiner.',
      },
      {
        type: 'list',
        items: [
          '$N_2 < N_1$: Die Spannung wird **heruntergesetzt** ($\\ddot{u} > 1$).',
          '$N_2 > N_1$: Die Spannung wird **hochgesetzt** ($\\ddot{u} < 1$).',
          'Beispiel: 500 und 250 Windungen ergeben $\\ddot{u} = 2$. Aus 12 V werden 6 V.',
        ],
      },
    ],
  },
  {
    id: 'stroeme',
    title: 'Ströme und Leistung',
    body: [
      {
        type: 'p',
        text: 'Ein idealer Trafo hat keine Verluste: Die Leistung auf beiden Seiten ist gleich, $U_1 \\cdot I_1 = U_2 \\cdot I_2$. Wird die Spannung kleiner, wird der Strom im selben Verhältnis größer:',
      },
      {
        type: 'formula',
        tex: '\\frac{I_1}{I_2} = \\frac{N_2}{N_1} = \\frac{1}{\\ddot{u}}',
        spoken: 'I 1 durch I 2 gleich N 2 durch N 1 gleich 1 durch ü',
      },
      {
        type: 'p',
        text: 'Beim echten Trafo ist $I_1$ etwas größer, weil zusätzlich der Leerlaufstrom fließt. Bei Nennlast fällt das kaum ins Gewicht.',
      },
      {
        type: 'list',
        items: [
          'Die Seite mit der **kleineren Spannung** führt den **größeren Strom**. Ihre Wicklung hat deshalb dickeren Draht.',
          'Ohne Last fließt sekundär kein Strom. Beim idealen Trafo ist dann auch $I_1 = 0$.',
          'Der Verbraucher bestimmt den Strom: Kleiner $R_\\text{L}$ heißt großer $I_2$ und damit großer $I_1$.',
        ],
      },
    ],
  },
  {
    id: 'real',
    title: 'Der reale Trafo',
    body: [
      {
        type: 'p',
        text: 'Ein echter Trafo wird warm. Ein Teil der Leistung geht verloren:',
      },
      {
        type: 'list',
        items: [
          '**Kupferverluste** in den Wicklungswiderständen. Sie wachsen mit dem Strom.',
          '**Eisenverluste** im Kern durch das ständige Ummagnetisieren und durch Wirbelströme. Sie fallen schon im Leerlauf an.',
          'Auch im Leerlauf fließt ein kleiner **Leerlaufstrom**, der den Kern magnetisiert.',
          'Unter Last sinkt $U_2$. Die Spannung auf dem Typenschild gilt bei Nennlast. Im Leerlauf misst du deshalb etwas mehr.',
        ],
      },
      {
        type: 'formula',
        tex: '\\eta = \\frac{P_2}{P_1}',
        spoken: 'eta gleich P 2 durch P 1',
      },
      {
        type: 'p',
        text: 'Kleine Trafos erreichen einen Wirkungsgrad $\\eta$ von etwa 80 bis 90 % bei Nennlast, große Netztransformatoren über 99 %. Bei kleiner Last ist $\\eta$ viel kleiner, weil die Eisenverluste gleich bleiben.',
      },
    ],
  },
  {
    id: 'sicherheit',
    title: 'Sicherheitstransformator und Typenschild',
    body: [
      {
        type: 'p',
        text: 'Ein **Sicherheitstransformator** nach CEI EN 61558-2-6 trennt den Ausgang sicher vom Netz. Die Ausgangsspannung ist eine Kleinspannung, höchstens 50 V~. Damit lassen sich Stromkreise mit **Sicherheitskleinspannung** (SELV, CEI 64-8) versorgen. Der SELV-Stromkreis selbst wird nicht geerdet.',
      },
      {
        type: 'list',
        items: [
          'Auf dem Typenschild stehen Primär- und Sekundärspannung, z. B. **230 V / 24 V**, und die Frequenz **50 Hz**.',
          'Die **Nennleistung** steht in **VA** (Voltampere, Scheinleistung), z. B. 63 VA.',
          'Daraus folgt der Nennstrom jeder Seite: $I = \\dfrac{S}{U}$. Bei 63 VA und 24 V sind das 2,6 A.',
        ],
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'herunter',
    task: 'Stell $N_1$ = 500 und $N_2$ = 250 Windungen ein, 6 V, Last **offen**. Vergleiche $U_2$ mit $U_1$.',
    observation: '$U_2$ ist halb so groß wie $U_1$ (3 V), genau wie $N_2$ halb so groß ist wie $N_1$.',
  },
  {
    id: 'hoch',
    task: 'Tausche auf $N_1$ = 250 und $N_2$ = 1000. Was zeigt V₂?',
    observation:
      'Jetzt wird die Spannung hochgesetzt: viermal so viel wie $U_1$. Aus 6 V werden 24 V. Mit 12 V wären es schon 48 V. Ein Trafo kann also auch gefährliche Spannungen erzeugen.',
  },
  {
    id: 'last',
    task: 'Zurück auf 500 : 250 und schließ im Modell **Ideal** $R_\\text{L}$ = 10 Ω an. Vergleiche $I_1$ mit $I_2$ und $P_1$ mit $P_2$.',
    observation:
      '$I_2$ ist doppelt so groß wie $I_1$: Die Seite mit der kleineren Spannung führt den größeren Strom. Im Idealmodus sind $P_1$ und $P_2$ gleich.',
  },
  {
    id: 'gleich',
    task: 'Schalte auf **Gleichspannung** um, zuerst im Modell **Ideal**, dann **Realistisch**.',
    observation:
      '$U_2$ ist 0 V: Ohne Änderung des Magnetfelds wird nichts übertragen. Primär begrenzt nur der Kupferwiderstand den Strom (realistisch einige Ampere, ideal ein Kurzschluss). Ist der Strom zu groß, geht das Netzgerät in die Strombegrenzung.',
  },
  {
    id: 'real',
    task: 'Wähle **Realistisch**. Vergleiche $U_2$ im Leerlauf und mit 10 Ω. Wie groß ist der Wirkungsgrad?',
    observation:
      'Unter Last sinkt $U_2$ deutlich, weil an den Wicklungswiderständen und an der Streuung Spannung abfällt. Je kleiner $R_\\text{L}$, desto stärker. Der Wirkungsgrad liegt unter 100 %. Im Leerlauf fließt trotzdem ein kleiner Primärstrom.',
  },
];

/* ───────────── Üben ───────────── */

/** Primär-/Sekundärwindungen typischer Trafos mit 230 V am Eingang */
const MAINS_N1: readonly number[] = [920, 1150, 1380, 2300];
const MAINS_N2: readonly number[] = [24, 48, 60, 96, 120, 240];

const voltage: ExerciseTemplate = {
  id: 'transformer-spannung',
  moduleId: MODULE_ID,
  title: 'Sekundärspannung berechnen',
  level: 1,
  generate(seed) {
    const { N1, N2 } = drawUntil(
      createRng(seed + 3),
      (r) => ({ N1: r.pick(MAINS_N1), N2: r.pick(MAINS_N2) }),
      ({ N1, N2 }) => {
        const u2 = (230 * N2) / N1;
        return u2 >= 4 && u2 <= 48;
      },
    );
    const U1 = 230;
    const u = N1 / N2;
    const U2 = U1 / u;
    return {
      id: `transformer-spannung-${seed}`,
      seed,
      prompt: `Ein Trafo hat ${N1} Windungen auf der Primärseite und ${N2} Windungen auf der Sekundärseite. Er hängt am Netz mit ${fmt(U1, 'V')}. Wie groß ist die Sekundärspannung im Leerlauf (ideal)?`,
      given: [given('U_1', U1, 'V'), given('N_1', N1, ''), given('N_2', N2, '')],
      gaps: [gap('U2', 'U_2', 'V', U2)],
      hints: [
        'Die Spannungen verhalten sich wie die Windungszahlen: $\\dfrac{U_1}{U_2} = \\dfrac{N_1}{N_2}$.',
        `Berechne zuerst $\\ddot{u} = \\dfrac{N_1}{N_2}$ und teile dann $U_1$ durch $\\ddot{u}$.`,
      ],
      solution: [
        `$\\ddot{u} = \\dfrac{N_1}{N_2} = \\dfrac{${N1}}{${N2}} = ${tex(u, '')}$`,
        `$U_2 = \\dfrac{U_1}{\\ddot{u}} = \\dfrac{${tex(U1, 'V')}}{${tex(u, '')}} = ${tex(U2, 'V')}$`,
      ],
    };
  },
};

const current: ExerciseTemplate = {
  id: 'transformer-strom',
  moduleId: MODULE_ID,
  title: 'Primärstrom und Leistung',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 11);
    const U2 = rng.pick(SAFETY_U2);
    const I2 = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4]);
    const U1 = 230;
    const P = U2 * I2;
    const I1 = P / U1;
    return {
      id: `transformer-strom-${seed}`,
      seed,
      prompt: `Ein idealer Trafo setzt ${fmt(U1, 'V')} auf ${fmt(U2, 'V')} herunter. Ein ohmscher Verbraucher (z. B. eine Halogenlampe) auf der Sekundärseite nimmt ${fmt(I2, 'A')} auf. Welche Leistung wird übertragen, und welcher Strom fließt auf der Primärseite?`,
      given: [given('U_1', U1, 'V'), given('U_2', U2, 'V'), given('I_2', I2, 'A')],
      gaps: [gap('P', 'P', 'W', P), gap('I1', 'I_1', 'A', I1)],
      hints: [
        'Die Leistung auf der Sekundärseite: $P = U_2 \\cdot I_2$.',
        'Beim idealen Trafo ist die Leistung auf beiden Seiten gleich: $U_1 \\cdot I_1 = U_2 \\cdot I_2$.',
      ],
      solution: [
        `$P = U_2 \\cdot I_2 = ${tex(U2, 'V')} \\cdot ${tex(I2, 'A')} = ${tex(P, 'W')}$`,
        `$I_1 = \\dfrac{P}{U_1} = \\dfrac{${tex(P, 'W')}}{${tex(U1, 'V')}} = ${tex(I1, 'A')}$`,
        'Die Primärseite hat die größere Spannung und führt deshalb den kleineren Strom.',
      ],
    };
  },
};

const load: ExerciseTemplate = {
  id: 'transformer-last',
  moduleId: MODULE_ID,
  title: 'Trafo mit Last',
  level: 2,
  generate(seed) {
    const coils = [250, 500, 1000] as const;
    const { U1, N1, N2, RL } = drawUntil(
      createRng(seed + 23),
      (r) => ({
        U1: r.pick([4, 6, 8, 10, 12]),
        N1: r.pick(coils),
        N2: r.pick(coils),
        RL: pickE12(r, 10, 470),
      }),
      ({ U1, N1, N2, RL }) => {
        const u2 = (U1 * N2) / N1;
        // verschiedene Spulen, Ströme im Schülerbereich (≤ 1 A primär), Kleinspannung bis 24 V
        return N1 !== N2 && (u2 / RL) * (N2 / N1) <= 1 && u2 / RL >= 0.005 && u2 <= 24;
      },
    );
    const u = N1 / N2;
    const U2 = U1 / u;
    const I2 = U2 / RL;
    const I1 = I2 / u;
    return {
      id: `transformer-last-${seed}`,
      seed,
      prompt: `Am Versuchstrafo steckt primär die Spule mit ${N1} Windungen, sekundär die Spule mit ${N2} Windungen. Primär liegen ${fmt(U1, 'V')}~, sekundär hängt ein Widerstand ${fmt(RL, 'Ω')}. Berechne $U_2$, $I_2$ und $I_1$ (idealer Trafo).`,
      given: [
        given('U_1', U1, 'V'),
        given('N_1', N1, ''),
        given('N_2', N2, ''),
        given('R_\\text{L}', RL, 'Ω'),
      ],
      gaps: [gap('U2', 'U_2', 'V', U2), gap('I2', 'I_2', 'A', I2), gap('I1', 'I_1', 'A', I1)],
      hints: [
        '$U_2 = U_1 \\cdot \\dfrac{N_2}{N_1}$.',
        'Den Strom $I_2$ bestimmt der Verbraucher: $I_2 = \\dfrac{U_2}{R_\\text{L}}$.',
        'Ströme verhalten sich umgekehrt wie die Windungszahlen: $I_1 = I_2 \\cdot \\dfrac{N_2}{N_1}$.',
      ],
      solution: [
        `$U_2 = ${tex(U1, 'V')} \\cdot \\dfrac{${N2}}{${N1}} = ${tex(U2, 'V')}$`,
        `$I_2 = \\dfrac{${tex(U2, 'V')}}{${tex(RL, 'Ω')}} = ${tex(I2, 'A')}$`,
        `$I_1 = ${tex(I2, 'A')} \\cdot \\dfrac{${N2}}{${N1}} = ${tex(I1, 'A')}$`,
        'Am echten Versuchstrafo misst du etwas weniger, besonders bei kleinem $R_\\text{L}$.',
      ],
    };
  },
};

const nameplate: ExerciseTemplate = {
  id: 'transformer-typenschild',
  moduleId: MODULE_ID,
  title: 'Nennströme vom Typenschild',
  level: 2,
  generate(seed) {
    // Sekundärstrom höchstens 10 A (kleine Trafos mit Klemmen bis 10 A)
    const { S, U2 } = drawUntil(
      createRng(seed + 37),
      (r) => ({ S: r.pick(RATED_POWER), U2: r.pick(SAFETY_U2) }),
      (x) => x.S / x.U2 <= 10,
    );
    const U1 = 230;
    const I1 = S / U1;
    const I2 = S / U2;
    return {
      id: `transformer-typenschild-${seed}`,
      seed,
      prompt: `Auf dem Typenschild eines Sicherheitstransformators steht: 230 V / ${fmt(U2, 'V')}, 50 Hz, ${S} VA. Wie groß sind die Nennströme auf der Primär- und auf der Sekundärseite?`,
      given: [given('U_1', U1, 'V'), given('U_2', U2, 'V'), given('S', S, 'VA')],
      gaps: [gap('I1', 'I_1', 'A', I1), gap('I2', 'I_2', 'A', I2)],
      hints: [
        'Die Nennleistung $S$ in VA gilt für beide Seiten (Verluste vernachlässigt). Der Nennstrom ist $I = \\dfrac{S}{U}$.',
        'Volt mal Ampere ergibt Voltampere: Teile die VA durch die Spannung der jeweiligen Seite.',
      ],
      solution: [
        `$I_1 = \\dfrac{S}{U_1} = \\dfrac{${S}\\,\\mathrm{VA}}{${tex(U1, 'V')}} = ${tex(I1, 'A')}$`,
        `$I_2 = \\dfrac{S}{U_2} = \\dfrac{${S}\\,\\mathrm{VA}}{${tex(U2, 'V')}} = ${tex(I2, 'A')}$`,
      ],
    };
  },
};

const efficiency: ExerciseTemplate = {
  id: 'transformer-wirkungsgrad',
  moduleId: MODULE_ID,
  title: 'Verluste und Wirkungsgrad',
  level: 3,
  generate(seed) {
    const { U2, RL, eta } = drawUntil(
      createRng(seed + 53),
      (r) => ({ U2: r.pick(SAFETY_U2), RL: pickE12(r, 2.2, 47), eta: r.pick([0.8, 0.82, 0.85, 0.88, 0.9]) }),
      ({ U2, RL }) => (U2 * U2) / RL >= 2 && (U2 * U2) / RL <= 200,
    );
    const P2 = (U2 * U2) / RL;
    // gemessene Eingangsleistung auf 3 Stellen, daraus Wirkungsgrad und Verluste
    const P1 = Number((P2 / eta).toPrecision(3));
    const Pv = P1 - P2;
    return {
      id: `transformer-wirkungsgrad-${seed}`,
      seed,
      prompt: `An einem Trafo misst du sekundär ${fmt(U2, 'V')} an einem Widerstand von ${fmt(RL, 'Ω')}. Der Leistungsmesser auf der Primärseite zeigt ${fmt(P1, 'W')}. Wie groß sind die abgegebene Leistung und die Verlustleistung?`,
      given: [given('U_2', U2, 'V'), given('R_\\text{L}', RL, 'Ω'), given('P_1', P1, 'W')],
      // P_V ist eine kleine Differenz: Toleranz auf 1 % von P₁ bezogen, damit ein auf 3 Stellen
      // gerundetes P₂ nicht abgewiesen wird
      gaps: [
        gap('P2', 'P_2', 'W', P2),
        { ...gap('Pv', 'P_\\text{V}', 'W', Pv), tolerance: Math.max(0.02, (0.01 * P1) / Pv) },
      ],
      hints: [
        'Abgegebene Leistung am Widerstand: $P_2 = \\dfrac{U_2^2}{R_\\text{L}}$.',
        'Was primär hineingeht und sekundär nicht herauskommt, wird im Trafo zu Wärme: $P_\\text{V} = P_1 - P_2$. Rechne mit dem ungerundeten $P_2$ weiter.',
      ],
      solution: [
        `$P_2 = \\dfrac{U_2^2}{R_\\text{L}} = \\dfrac{(${tex(U2, 'V')})^2}{${tex(RL, 'Ω')}} = ${tex(P2, 'W')}$`,
        `$P_\\text{V} = P_1 - P_2 = ${tex(P1, 'W')} - ${tex(P2, 'W')} = ${tex(Pv, 'W')}$`,
        `Wirkungsgrad: $\\eta = \\dfrac{P_2}{P_1} = ${tex((P2 / P1) * 100, '', 3)}\\,\\%$`,
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [voltage, current, load, nameplate, efficiency];

export const errors = { ...BASE_ERRORS };

export const transformer: ModuleContent = {
  id: MODULE_ID,
  title: 'Transformator',
  explain,
  discover,
  exercises,
  errors,
};
