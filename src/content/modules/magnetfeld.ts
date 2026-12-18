/**
 * Modul 13: Magnetfeld & Induktion – Magnetfeld, Elektromagnet, magnetische Größen, Kennlinie,
 * Kraft auf den Leiter, Induktion und Lenzsche Regel. Passend zum „Lernpfad Magnetismus“ (2AEL)
 * und zum hps-Koffer (Spulen 300/900 Wdg., Schnittbandkern).
 */
import { BASE_ERRORS } from '../errors';
import { createRng, drawUntil } from '../exercise/rng';
import { fmt, gap, given, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'magnetfeld';
/** μ₀ in Vs/(Am), wie im Arbeitsblatt gerundet */
const MU0_ROUNDED = 1.257e-6;

export const explain: ExplainSection[] = [
  {
    id: 'feld',
    title: 'Das Magnetfeld',
    body: [
      {
        type: 'p',
        text: 'Ein Magnet übt auf Eisen eine Kraft aus. Diese Kraft wirkt am stärksten an den **Polen**: Nordpol (N) und Südpol (S). Gleiche Pole stoßen sich ab, ungleiche ziehen sich an.',
      },
      {
        type: 'list',
        items: [
          '**Feldlinien** sind gedachte Linien. Sie zeigen Richtung und Stärke des Feldes.',
          'Außerhalb des Magneten laufen sie vom **Nordpol zum Südpol**, innen zurück. Sie sind immer geschlossen.',
          'Wo die Feldlinien dicht liegen, ist das Feld stark.',
        ],
      },
      {
        type: 'p',
        text: 'Im Eisen gibt es viele kleine Bereiche, in denen die Atome wie winzige Magnete gleich ausgerichtet sind: die **Weißschen Bezirke** (Elementarmagnete). Ein äußeres Feld richtet sie aus – das Eisen wird magnetisch.',
      },
      {
        type: 'example',
        title: 'Stoffe im Magnetfeld',
        text: '**Ferromagnetisch** (stark angezogen): Eisen, Nickel, Kobalt. **Paramagnetisch** (sehr schwach angezogen): z. B. Aluminium. **Diamagnetisch** (sehr schwach abgestoßen): z. B. Kupfer, Wasser.',
      },
    ],
  },
  {
    id: 'strom',
    title: 'Strom erzeugt ein Magnetfeld',
    body: [
      {
        type: 'p',
        text: 'Um jeden stromdurchflossenen Leiter entstehen kreisförmige Feldlinien. Die Richtung zeigt die **Korkenzieherregel**: Dreht sich der Korkenzieher in Stromrichtung in den Korken, zeigt seine Drehrichtung die Feldlinien.',
      },
      {
        type: 'list',
        items: [
          'Ein **Kreuz** (×) im Leiterquerschnitt heißt: Der Strom fließt vom Betrachter weg. Die Feldlinien laufen im Uhrzeigersinn.',
          'Ein **Punkt** (•) heißt: Der Strom kommt auf dich zu. Die Feldlinien laufen gegen den Uhrzeigersinn.',
          'Wickelst du den Leiter zur **Spule**, addieren sich die Felder der Windungen. Die Spule wirkt wie ein Stabmagnet. Wo die Feldlinien austreten, ist der Nordpol.',
          'Mit einem **Eisenkern** wird das Feld viel stärker: ein **Elektromagnet**. Schütz, Relais und Leitungsschutzschalter nutzen ihn.',
        ],
      },
    ],
  },
  {
    id: 'groessen',
    title: 'Magnetische Größen',
    body: [
      {
        type: 'p',
        text: 'Die Ursache des Feldes ist die **Durchflutung** $\\Theta = I \\cdot N$: Strom mal Windungszahl. Verteilt auf die mittlere Feldlinienlänge $l$ ergibt sich die **Feldstärke** $H$. Die **Flussdichte** $B$ sagt, wie dicht die Feldlinien liegen. Der **Fluss** $\\Phi$ ist die Flussdichte mal Fläche.',
      },
      {
        type: 'formula',
        tex: 'H = \\frac{\\Theta}{l} \\qquad B = \\mu_0 \\cdot \\mu_\\text{r} \\cdot H \\qquad \\Phi = B \\cdot A',
        spoken: 'H gleich Theta durch l, B gleich mü null mal mü r mal H, Phi gleich B mal A',
      },
      {
        type: 'list',
        items: [
          'Einheiten: $\\Theta$ in A, $H$ in A/m, $B$ in T (Tesla, 1 T = 1 Vs/m²), $\\Phi$ in Wb (Weber, 1 Wb = 1 Vs).',
          '$\\mu_0 = 1{,}257 \\cdot 10^{-6}\\,\\mathrm{Vs/(Am)}$ ist die magnetische Feldkonstante.',
          '$\\mu_\\text{r}$ (Permeabilitätszahl) sagt, wie viel besser ein Stoff das Feld leitet als Luft. Luft: 1, Elektroblech: einige Tausend.',
        ],
      },
    ],
  },
  {
    id: 'kennlinie',
    title: 'Kennlinie, Sättigung und Luftspalt',
    body: [
      {
        type: 'p',
        text: 'Bei Eisen ist $\\mu_\\text{r}$ nicht fest. Die **Magnetisierungskennlinie** zeigt $B$ über $H$: Zuerst steigt sie steil, dann immer flacher. Sind fast alle Elementarmagnete ausgerichtet, ist das Eisen **gesättigt**. Mehr Strom bringt dann kaum noch mehr Feld.',
      },
      {
        type: 'p',
        text: 'Feld und Eisen bilden einen **magnetischen Kreis**. Schon ein dünner **Luftspalt** schwächt ihn stark: In der Luft ($\\mu_\\text{r}$ = 1) wird fast die ganze Durchflutung „verbraucht“.',
      },
      {
        type: 'formula',
        tex: '\\Theta = H_\\text{Fe} \\cdot l_\\text{Fe} + \\frac{B}{\\mu_0} \\cdot \\delta \\qquad F = \\frac{B^2 \\cdot A}{2\\,\\mu_0}',
        spoken:
          'Theta gleich H Eisen mal l Eisen plus B durch mü null mal delta. Haltekraft F gleich B Quadrat mal A durch zwei mü null',
      },
      {
        type: 'note',
        variant: 'hint',
        text: 'Die Haltekraft wächst mit $B^2$. Halbiert ein Blatt Papier die Flussdichte, bleibt nur ein Viertel der Kraft. Deshalb müssen die Polflächen eines Schützes sauber sein.',
      },
    ],
  },
  {
    id: 'kraft',
    title: 'Kraft auf den stromdurchflossenen Leiter',
    body: [
      {
        type: 'p',
        text: 'Liegt ein Leiter mit Strom im Feld eines Magneten, überlagern sich die Felder. Auf einer Seite wird das Feld verstärkt, auf der anderen geschwächt. Der Leiter wird zur **schwächeren Seite** gedrückt.',
      },
      { type: 'formula', tex: 'F = B \\cdot I \\cdot l', spoken: 'F gleich B mal I mal l' },
      {
        type: 'list',
        items: [
          '**Linke-Hand-Regel:** Feldlinien in die Handfläche, Finger in Stromrichtung – der Daumen zeigt die Kraft.',
          'Polst du Strom **oder** Feld um, dreht sich die Kraft um. Polst du beides um, bleibt sie gleich.',
          'Der **Motor** nutzt diese Kraft: elektrische Energie wird zu mechanischer. Der Kommutator polt den Strom jede halbe Umdrehung um.',
        ],
      },
    ],
  },
  {
    id: 'induktion',
    title: 'Induktion: Spannung aus dem Magnetfeld',
    body: [
      {
        type: 'p',
        text: 'Ändert sich der magnetische Fluss in einer Spule, entsteht eine Spannung: die **Induktionsspannung**. Das geht auf zwei Arten:',
      },
      {
        type: 'list',
        items: [
          '**Bewegung:** Ein Leiter schneidet Feldlinien, oder ein Magnet bewegt sich in der Spule (Generator, Dynamo, Mikrofon).',
          '**Ruhe:** Der Strom in einer zweiten Spule ändert sich (Transformator, Faradays Versuch).',
        ],
      },
      {
        type: 'formula',
        tex: 'u = B \\cdot l \\cdot v \\cdot z \\qquad u = -N \\cdot \\frac{\\Delta\\Phi}{\\Delta t}',
        spoken: 'u gleich B mal l mal v mal z. u gleich minus N mal Delta Phi durch Delta t',
      },
      {
        type: 'p',
        text: 'Je mehr Windungen und je **schneller** die Änderung, desto größer die Spannung. Ruht der Magnet, ändert sich nichts: $u$ = 0.',
      },
      {
        type: 'example',
        title: 'Aus Südtirol',
        text: 'In den Wasserkraftwerken dreht die Turbine ein Polrad mit Magneten in den Wicklungen des Generators. So entsteht die Wechselspannung, die bei dir zu Hause als 230 V mit 50 Hz aus der Steckdose kommt.',
      },
    ],
  },
  {
    id: 'lenz',
    title: 'Lenzsche Regel',
    body: [
      {
        type: 'p',
        text: 'Der induzierte Strom ist immer so gerichtet, dass sein Magnetfeld **der Ursache entgegenwirkt**. Das Minuszeichen in der Formel steht für diese Regel.',
      },
      {
        type: 'example',
        title: 'Aus der Praxis',
        text: 'Ein Fahrraddynamo lässt sich mit Licht schwerer drehen. Ein Generator im Kraftwerk braucht mehr Wasser, wenn abends viele Verbraucher eingeschaltet werden. Die Spule bremst auch ihren eigenen Strom: die Selbstinduktion (Modul Spule).',
      },
    ],
  },
  {
    id: 'koffer',
    title: 'Versuche mit dem hps-Koffer',
    body: [
      {
        type: 'p',
        text: 'Die Versuche hier passen zum Koffer im Elektrolabor: Spulen mit 300 und 900 Windungen, Schnittbandkern aus U- und I-Teil, Netzgerät und Funktionsgenerator.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Die App rechnet mit **Modellwerten** (typische Kennlinie von Elektroblech, angenommene Kernmaße). Deine Messwerte am Koffer weichen ab. Wichtig ist, dass die **Tendenz** gleich ist.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Am Koffer höchstens 150 mA Gleichstrom durch die Spule und höchstens 1 Minute eingeschaltet. Beim Abschalten einer Spule entsteht eine Spannungsspitze.',
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'durchflutung',
    task: 'Versuch **Elektromagnet**, Kern **U-Teil**: Stell 300 Windungen und 150 mA ein, dann 900 Windungen und 50 mA. Vergleiche $\\Theta$ und $B$.',
    observation:
      'Beide Male ist $\\Theta$ = 45 A, und $B$ ist gleich. Es kommt auf das Produkt $I \\cdot N$ an, nicht auf $I$ oder $N$ allein.',
  },
  {
    id: 'papier',
    task: 'Geschlossener Kern, 900 Windungen, 100 mA. Leg ein, dann zwei Blatt **Papier** dazwischen. Wie ändern sich $B$ und die Haltekraft?',
    observation:
      'Schon ein Blatt senkt $B$ auf etwa ein Drittel und die Haltekraft auf etwa ein Zehntel. Die Kraft hängt von $B^2$ ab. Ohne den geschlossenen Kern wäre $B$ noch viel kleiner.',
  },
  {
    id: 'leiter',
    task: 'Versuch **Leiter im Magnetfeld**: Verdopple $I$, dann $B$. Polst du danach den Strom um – und dann auch das Feld?',
    observation:
      'Die Kraft wächst im gleichen Verhältnis wie $B$ und $I$. Eine Umpolung dreht die Kraft um, zwei Umpolungen heben sich auf.',
  },
  {
    id: 'magnet',
    task: 'Versuch **Induktion**, Magnet bewegen: Schieb den Magneten langsam, dann schnell hinein. Wechsle auf 300 Windungen und auf **ruht**.',
    observation:
      'Die Spitzenspannung wächst mit der Geschwindigkeit und der Windungszahl. Ruht der Magnet, ist $u$ = 0. Heraus hat $u$ das andere Vorzeichen.',
  },
  {
    id: 'faraday',
    task: 'Induktion, Faraday (Schalten): Vergleiche Kern geschlossen, Luftspalt und ohne Kern. Wann zeigt Kanal 2 eine Spannung?',
    observation:
      'Nur an den Flanken, wenn sich der Strom ändert. Ohne Kern ist die Spitze sehr klein, weil kaum Fluss in die zweite Spule gelangt.',
  },
];

/* --------------------------------------------------------------------------------------------- */

const theta: ExerciseTemplate = {
  id: 'magnetfeld-durchflutung',
  moduleId: MODULE_ID,
  title: 'Durchflutung und Feldstärke',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 7);
    const N = rng.pick([300, 600, 900, 1200, 1800, 2400]);
    const I = rng.pick([0.02, 0.04, 0.05, 0.1, 0.15, 0.2]);
    const l = rng.pick([0.05, 0.06, 0.08, 0.1, 0.12, 0.15]);
    const th = N * I;
    const H = th / l;
    return {
      id: `magnetfeld-durchflutung-${seed}`,
      seed,
      prompt: `Eine Spule hat ${N} Windungen und führt ${fmt(I, 'A')}. Die mittlere Feldlinienlänge beträgt ${String(l * 100).replace('.', ',')} cm. Berechne die Durchflutung und die Feldstärke.`,
      given: [given('N', N, ''), given('I', I, 'A'), given('l', l, 'm')],
      gaps: [gap('theta', '\\Theta', 'A', th, 'A'), gap('H', 'H', 'A/m', H)],
      hints: [
        '$\\Theta = I \\cdot N$. Die Einheit ist Ampere (Windungen haben keine Einheit).',
        `$H = \\dfrac{\\Theta}{l}$. Rechne die Länge in Meter um: $l = ${String(l).replace('.', '{,}')}\\,\\mathrm{m}$.`,
      ],
      solution: [
        `$\\Theta = ${tex(I, 'A')} \\cdot ${N} = ${tex(th, 'A')}$`,
        `$H = \\dfrac{${tex(th, 'A')}}{${String(l).replace('.', '{,}')}\\,\\mathrm{m}} = ${String(Number(H.toPrecision(4))).replace('.', '{,}')}\\,\\mathrm{A/m}$`,
      ],
    };
  },
};

const airB: ExerciseTemplate = {
  id: 'magnetfeld-luftspule',
  moduleId: MODULE_ID,
  title: 'Flussdichte einer Luftspule',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 19);
    const N = rng.pick([300, 500, 900, 1000, 1500]);
    const I = rng.pick([0.1, 0.2, 0.5, 1, 2]);
    const l = rng.pick([0.04, 0.05, 0.1, 0.2]);
    const H = (N * I) / l;
    const B = MU0_ROUNDED * H;
    return {
      id: `magnetfeld-luftspule-${seed}`,
      seed,
      prompt: `Eine lange Luftspule (${String(l * 100).replace('.', ',')} cm lang) hat ${N} Windungen und führt ${fmt(I, 'A')}. Wie groß sind die Feldstärke und die Flussdichte im Inneren? Rechne mit μ₀ = 1,257 · 10⁻⁶ Vs/(Am).`,
      given: [given('N', N, ''), given('I', I, 'A'), given('l', l, 'm')],
      gaps: [gap('H', 'H', 'A/m', H), gap('B', 'B', 'T', B, 'mT')],
      hints: [
        '$H = \\dfrac{I \\cdot N}{l}$ mit $l$ in Meter.',
        'In Luft ist $\\mu_\\text{r}$ = 1: $B = \\mu_0 \\cdot H$. Das Ergebnis ist klein – gib es in mT an.',
      ],
      solution: [
        `$H = \\dfrac{${tex(I, 'A')} \\cdot ${N}}{${String(l).replace('.', '{,}')}\\,\\mathrm{m}} = ${String(Number(H.toPrecision(4))).replace('.', '{,}')}\\,\\mathrm{A/m}$`,
        `$B = 1{,}257 \\cdot 10^{-6}\\,\\mathrm{\\tfrac{Vs}{Am}} \\cdot H = ${tex(B, 'T')}$`,
      ],
    };
  },
};

const force: ExerciseTemplate = {
  id: 'magnetfeld-kraft',
  moduleId: MODULE_ID,
  title: 'Kraft auf einen Leiter',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 31);
    const B = rng.pick([0.2, 0.4, 0.5, 0.6, 0.8, 1]);
    const I = rng.pick([2, 5, 8, 10, 12, 20]);
    const l = rng.pick([0.05, 0.1, 0.15, 0.2, 0.25]);
    const F = B * I * l;
    return {
      id: `magnetfeld-kraft-${seed}`,
      seed,
      prompt: `Ein Leiter liegt mit ${String(l * 100).replace('.', ',')} cm Länge senkrecht in einem Magnetfeld mit ${fmt(B, 'T')} und führt ${fmt(I, 'A')}. Berechne die Kraft auf den Leiter. Wie groß ist sie bei doppeltem Strom?`,
      given: [given('B', B, 'T'), given('I', I, 'A'), given('l', l, 'm')],
      gaps: [gap('F', 'F', 'N', F), gap('F2', 'F_\\text{2I}', 'N', 2 * F)],
      hints: [
        '$F = B \\cdot I \\cdot l$ mit $l$ in Meter. T · A · m ergibt N.',
        'Die Kraft ist proportional zum Strom.',
      ],
      solution: [
        `$F = ${tex(B, 'T')} \\cdot ${tex(I, 'A')} \\cdot ${String(l).replace('.', '{,}')}\\,\\mathrm{m} = ${tex(F, 'N')}$`,
        `Doppelter Strom: $F = ${tex(2 * F, 'N')}$`,
      ],
    };
  },
};

const motional: ExerciseTemplate = {
  id: 'magnetfeld-bewegung',
  moduleId: MODULE_ID,
  title: 'Bewegter Leiter',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 43);
    const B = rng.pick([0.4, 0.5, 0.6, 0.8, 1]);
    const l = rng.pick([0.1, 0.2, 0.25, 0.3]);
    const v = rng.pick([2, 4, 5, 8, 10]);
    const z = rng.pick([10, 20, 50, 100]);
    const u1 = B * l * v;
    return {
      id: `magnetfeld-bewegung-${seed}`,
      seed,
      prompt: `Ein Leiter mit ${String(l * 100).replace('.', ',')} cm wirksamer Länge wird mit ${v} m/s quer durch ein Feld mit ${fmt(B, 'T')} bewegt. Welche Spannung wird induziert? Wie groß ist sie bei ${z} solchen Leitern in Reihe?`,
      given: [given('B', B, 'T'), given('l', l, 'm'), given('v', v, 'm/s'), given('z', z, '')],
      gaps: [gap('u1', 'u', 'V', u1), gap('uz', 'u_z', 'V', u1 * z)],
      hints: [
        '$u = B \\cdot l \\cdot v$ – Länge in m, Geschwindigkeit in m/s.',
        'Mit $z$ Leitern: $u = B \\cdot l \\cdot v \\cdot z$.',
      ],
      solution: [
        `$u = ${tex(B, 'T')} \\cdot ${String(l).replace('.', '{,}')}\\,\\mathrm{m} \\cdot ${v}\\,\\mathrm{\\tfrac{m}{s}} = ${tex(u1, 'V')}$`,
        `$u_z = ${tex(u1, 'V')} \\cdot ${z} = ${tex(u1 * z, 'V')}$`,
      ],
    };
  },
};

const law: ExerciseTemplate = {
  id: 'magnetfeld-induktionsgesetz',
  moduleId: MODULE_ID,
  title: 'Induktionsgesetz',
  level: 3,
  generate(seed) {
    const { N, dPhi, dt } = drawUntil(
      createRng(seed + 59),
      (r) => ({
        N: r.pick([200, 300, 500, 600, 900, 1200]),
        dPhi: r.pick([0.1e-3, 0.2e-3, 0.4e-3, 0.5e-3, 1e-3]),
        dt: r.pick([2e-3, 5e-3, 10e-3, 20e-3, 50e-3]),
      }),
      (x) => (x.N * x.dPhi) / x.dt <= 400,
    );
    const u = (N * dPhi) / dt;
    return {
      id: `magnetfeld-induktionsgesetz-${seed}`,
      seed,
      prompt: `In einer Spule mit ${N} Windungen ändert sich der magnetische Fluss in ${fmt(dt, 's')} gleichmäßig um ${fmt(dPhi, 'Wb')}. Wie groß ist der Betrag der induzierten Spannung? Wie groß ist er, wenn dieselbe Änderung doppelt so schnell abläuft?`,
      given: [given('N', N, ''), given('\\Delta\\Phi', dPhi, 'Wb'), given('\\Delta t', dt, 's')],
      gaps: [gap('u', '|u|', 'V', u), gap('u2', '|u|_\\text{schnell}', 'V', 2 * u)],
      hints: [
        '$|u| = N \\cdot \\dfrac{\\Delta\\Phi}{\\Delta t}$. Rechne in Wb und s: Wb/s = V.',
        'Halbe Zeit für dieselbe Änderung – was passiert mit dem Bruch?',
      ],
      solution: [
        `$|u| = ${N} \\cdot \\dfrac{${tex(dPhi, 'Wb')}}{${tex(dt, 's')}} = ${tex(u, 'V')}$`,
        `Doppelt so schnell: $|u| = ${tex(2 * u, 'V')}$`,
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [theta, airB, force, motional, law];

export const errors = { ...BASE_ERRORS };

export const magnetfeld: ModuleContent = {
  id: MODULE_ID,
  title: 'Magnetfeld & Induktion',
  explain,
  discover,
  exercises,
  errors,
};
