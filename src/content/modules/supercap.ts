/**
 * Versuch „Der Superkondensator“ (Arbeitsblatt 2. Klasse, Lernfeld 2.1), docs/aufgaben/superkondensator-anweisung.md.
 * Gleichstrom-Teil: Stufe 1 (Laden, Abb. 1), 2A (LED, Abb. 3), 2B (Entladen, Abb. 2), 3b (Abb. 6/7), Bonus.
 * Wechselstrom-Teil: Stufe 3a (Abb. 4 Reihe, Abb. 5 parallel) und Oszilloskop (Abb. 8).
 */
import { BASE_ERRORS } from '../errors';
import { createRng } from '../exercise/rng';
import { fmt, gap, given, tex } from '../exercise/helpers';
import type { DiscoverTask, ExerciseTemplate, ExplainSection, ModuleContent } from '../types';

const MODULE_ID = 'supercap';

/** Widerstände im hps-Koffer (2 W) */
export const KOFFER_R: readonly number[] = [10, 22, 33, 100, 220, 330, 470, 680, 1000, 4700, 10000];

/** Referenzwerte (Idealmodus) aus Abschnitt 6 – für den Lehrer-Modus und die Tests */
export const SUPERCAP_REFERENCE = {
  laden: [
    { t: 0, uc: 0, i: 0.1136 },
    { t: 2, uc: 0.133, i: 0.1076 },
    { t: 4, uc: 0.258, i: 0.1019 },
    { t: 6, uc: 0.377, i: 0.0965 },
    { t: 8, uc: 0.49, i: 0.0914 },
    { t: 10, uc: 0.597, i: 0.0865 },
  ],
  entladen: [
    { t: 0, uc: 2.5, i: 0.1136 },
    { t: 2, uc: 2.367, i: 0.1076 },
    { t: 4, uc: 2.242, i: 0.1019 },
    { t: 6, uc: 2.123, i: 0.0965 },
    { t: 8, uc: 2.01, i: 0.0914 },
    { t: 10, uc: 1.903, i: 0.0865 },
  ],
  nach5min: { einzel: 0.319, parallel: 0.165, reihe: 0.597, reiheJe: 0.298 },
  /** Stufe 3a bei 1 kHz und 3 V: Spannungen in V, Strom in A */
  reihe: { uR: 1.9, uC1: 1.37, uC2: 0.64, uC3: 0.3, uCges: 2.32, i: 1.9e-3 },
  parallel: { i1: 4.15e-3, i2: 8.86e-3, i3: 18.85e-3, iges: 31.86e-3 },
  oszi: { tau: 1.034e-3, uc2ms: 5.13 },
} as const;

export const explain: ExplainSection[] = [
  {
    id: 'was',
    title: 'Was ist ein Superkondensator?',
    body: [
      {
        type: 'p',
        text: 'Ein **Superkondensator** (Supercap) speichert sehr viel Ladung auf kleinem Raum. Der Supercap im Versuch hat **100 F** – eine Million Mal mehr als ein 100-µF-Elko.',
      },
      {
        type: 'list',
        items: [
          'Nennspannung **2,5 V**, kurzzeitig höchstens 2,7 V (Stoßspannung).',
          'Er ist **gepolt**: Der Streifen auf dem Gehäuse zeigt Minus.',
          'Innenwiderstand $R_\\text{ESR}$ höchstens 35 mΩ. Kurzgeschlossen fließen deshalb mindestens 71 A.',
          'Kapazität mit Toleranz: −20 % bis +50 %. Dein Bauteil kann also 80 F bis 150 F haben.',
        ],
      },
      {
        type: 'example',
        title: 'Zum Vergleich',
        text: 'Aus der Steckdose kommen 230 V mit 50 Hz. Der Supercap arbeitet dagegen mit kleiner Gleichspannung. Er puffert zum Beispiel die Uhr in einem Gerät, wenn die Netzspannung kurz ausfällt.',
      },
    ],
  },
  {
    id: 'laden',
    title: 'Laden dauert lange',
    body: [
      {
        type: 'p',
        text: 'Die Zeitkonstante hängt von $R$ und $C$ ab. Mit dem Vorwiderstand $R_\\text{V} = 22\\,\\Omega$ und $C = 100\\,\\mathrm{F}$:',
      },
      {
        type: 'formula',
        tex: '\\tau = R_\\text{V} \\cdot C = 22\\,\\Omega \\cdot 100\\,\\mathrm{F} = 2200\\,\\mathrm{s}',
        spoken: 'tau gleich R V mal C gleich 22 Ohm mal 100 Farad gleich 2200 Sekunden',
      },
      {
        type: 'p',
        text: 'Das sind 36,7 Minuten. Voll ist der Supercap erst nach $5\\,\\tau$, also nach gut 3 Stunden. In 10 Minuten steigt $U_\\text{C}$ nur auf etwa 0,6 V. Darum hat die Simulation einen **Zeitraffer**.',
      },
      {
        type: 'note',
        variant: 'info',
        text: 'Im ersten Augenblick ist der Supercap leer. Der Strom ist dann am größten: $I_0 = \\frac{2{,}5\\,\\mathrm{V}}{22\\,\\Omega} = 113{,}6\\,\\mathrm{mA}$.',
      },
    ],
  },
  {
    id: 'entladen',
    title: 'Entladen und die Summe',
    body: [
      {
        type: 'p',
        text: 'Beim Entladen über $R_\\text{E} = 22\\,\\Omega$ sinkt die Spannung mit derselben Zeitkonstante. Nach 10 Minuten sind noch 1,903 V übrig.',
      },
      {
        type: 'formula',
        tex: 'U_\\text{C,Laden} + U_\\text{C,Entladen} = 2{,}5\\,\\mathrm{V}',
        spoken: 'U C beim Laden plus U C beim Entladen gleich 2,5 Volt',
      },
      {
        type: 'p',
        text: 'Das gilt zu jedem Zeitpunkt, weil beide Kurven dieselbe e-Funktion haben. Aus einer Messung kannst du $\\tau$ zurückrechnen: $\\tau = -\\frac{t}{\\ln(U_\\text{C} / U_0)}$.',
      },
    ],
  },
  {
    id: 'led',
    title: 'Supercap als Energiespeicher für eine LED',
    body: [
      {
        type: 'p',
        text: 'Der geladene Supercap versorgt eine blaue LED über $R_\\text{V} = 33\\,\\Omega$. Die LED braucht etwa 2,3 V. Am Widerstand bleiben am Anfang nur rund 0,25 V übrig, deshalb fließen nur etwa 7,6 mA.',
      },
      {
        type: 'p',
        text: 'Sinkt $U_\\text{C}$, wird der Strom schnell kleiner. Gut sichtbar leuchtet die LED etwa eine Stunde, schwach etwa drei Stunden.',
      },
      {
        type: 'note',
        variant: 'warning',
        text: 'Nimm nur Widerstände aus dem Koffer ab 22 Ω. Mit 10 Ω wären es je nach LED 37 mA ($U_\\text{F}$ = 2,1 V) bis 46 mA (2,0 V) – die LED brennt durch (höchstens 30 mA).',
      },
    ],
  },
  {
    id: 'zwei',
    title: 'Zwei Supercaps: parallel und in Reihe',
    body: [
      {
        type: 'list',
        items: [
          '**Parallel:** Die Kapazitäten addieren sich, $C_\\text{ges} = 200\\,\\mathrm{F}$. Das Laden dauert doppelt so lange.',
          '**In Reihe:** $C_\\text{ges} = 50\\,\\mathrm{F}$. Jeder Supercap bekommt etwa die Hälfte der Spannung.',
        ],
      },
      {
        type: 'formula',
        tex: '\\frac{1}{C_\\text{ges}} = \\frac{1}{C_1} + \\frac{1}{C_2}',
        spoken: '1 durch C gesamt gleich 1 durch C 1 plus 1 durch C 2',
      },
      {
        type: 'p',
        text: 'In Reihe kannst du deshalb bis 5 V laden. Haben die Supercaps aber verschiedene Kapazitäten, bekommt der kleinere mehr Spannung – und kann über 2,5 V kommen.',
      },
    ],
  },
  {
    id: 'wechsel',
    title: 'Kondensatoren am Wechselstrom',
    body: [
      {
        type: 'p',
        text: 'Am Wechselstrom wird ein Kondensator ständig umgeladen, es fließt dauernd Strom. Wie viel, sagt der **Blindwiderstand** $X_\\text{C}$: Er ist umso kleiner, je größer die Kapazität und je höher die Frequenz.',
      },
      {
        type: 'formula',
        tex: 'X_\\text{C} = \\frac{1}{2\\pi \\cdot f \\cdot C} = \\frac{U}{I}',
        spoken: 'X C gleich 1 durch 2 pi mal f mal C gleich U durch I',
      },
      {
        type: 'list',
        items: [
          '**In Reihe (Abb. 4):** Durch alle fließt derselbe Strom. Der kleinste Kondensator bekommt die meiste Spannung. $\\frac{1}{C_\\text{ges}} = \\frac{1}{C_1} + \\frac{1}{C_2} + \\frac{1}{C_3}$.',
          '**Parallel (Abb. 5):** An allen liegt dieselbe Spannung. Die Ströme addieren sich, ebenso die Kapazitäten: $C_\\text{ges} = C_1 + C_2 + C_3$.',
          'Das Multimeter zeigt am Wechselstrom **Effektivwerte** (V~, mA~).',
        ],
      },
      {
        type: 'example',
        title: 'Warum sich die Spannungen nicht zu 3 V addieren',
        text: 'In Abb. 4 misst du 1,90 V am Messwiderstand und 2,32 V an den Kondensatoren. Am Widerstand sind Strom und Spannung im Gleichtakt. Am Kondensator eilt der Strom der Spannung um 90° voraus. Deshalb sind $U_\\text{R}$ und $U_\\text{C}$ um 90° gegeneinander verschoben und addieren sich wie die Seiten eines rechtwinkligen Dreiecks: $U = \\sqrt{U_\\text{R}^2 + U_\\text{C}^2} \\approx 3\\,\\mathrm{V}$.',
      },
    ],
  },
  {
    id: 'oszi',
    title: 'Laden und Entladen am Oszilloskop',
    body: [
      {
        type: 'p',
        text: 'Mit dem Supercap dauert ein Ladevorgang Stunden. Mit 4,7 kΩ und 0,22 µF ist $\\tau = R \\cdot C = 1{,}034\\,\\mathrm{ms}$. Ein Rechteck mit 100 Hz lädt und entlädt den Kondensator 100-mal pro Sekunde – das Oszilloskop zeigt ein stehendes Bild.',
      },
      {
        type: 'list',
        items: [
          '**Kanal 1** zeigt den Generator (Rechteck), **Kanal 2** die Spannung am Kondensator.',
          'Die Zeitbasis sagt, wie viel Zeit ein Kästchen (Teil) bedeutet, z. B. 1 ms/Teil.',
          'Nach $1\\,\\tau$ hat der Kondensator 63 % der Spannung, nach $5\\,\\tau$ ist er praktisch voll.',
        ],
      },
      {
        type: 'formula',
        tex: 'u_\\text{C} = U \\cdot \\left(1 - e^{-t/\\tau}\\right)',
        spoken: 'u C gleich U mal Klammer 1 minus e hoch minus t durch tau',
      },
      {
        type: 'example',
        title: 'Ablesen',
        text: 'Stell den Cursor auf 2 ms nach der steigenden Flanke. Bei 6 V und $\\tau = 1{,}034$ ms liegen dort etwa 5,14 V. Das Arbeitsblatt rechnet ab leerem Kondensator 5,13 V; im stehenden Bild hat er vor der Flanke noch 0,05 V.',
      },
    ],
  },
  {
    id: 'sicherheit',
    title: 'Sicherheitsregeln',
    body: [
      {
        type: 'list',
        items: [
          '**Nie über 2,5 V** an einen einzelnen Supercap. Über 2,7 V wird er beschädigt.',
          '**Polung beachten:** Plus an Plus. Falsch herum wird er heiß und kann auslaufen.',
          '**Nie kurzschließen:** Mindestens 71 A können Leitungen und Kontakte verbrennen. Darum immer einen Vorwiderstand von mindestens 22 Ω verwenden.',
          '**Netzgerät:** Erst einstellen, dann ausschalten, dann verdrahten.',
          'Vor jeder Messreihe prüfen: Ist der Supercap entladen (höchstens 0,05 V)?',
        ],
      },
    ],
  },
];

export const discover: DiscoverTask[] = [
  {
    id: 'stufe1',
    task: '**Stufe 1 (Abb. 1):** Lade den leeren Supercap über 22 Ω. Lies alle 2 min $U_\\text{C}$ und $I$ ab, 10 min lang.',
    observation:
      'Nach 10 min sind es erst etwa 0,597 V und 86,5 mA. Der Strom sinkt langsam, weil $\\tau = 36{,}7$ min viel länger ist als die Messzeit.',
  },
  {
    id: 'stufe2b',
    task: '**Stufe 2B (Abb. 2):** Entlade den vollen Supercap (2,5 V) über 22 Ω und addiere die Werte aus Stufe 1.',
    observation: 'Die Summe aus Laden und Entladen ist zu jedem Zeitpunkt 2,50 V.',
  },
  {
    id: 'stufe2a',
    task: '**Stufe 2A (Abb. 3):** Lass die blaue LED am vollen Supercap leuchten. Wie lange leuchtet sie gut sichtbar?',
    observation:
      'Etwa eine Stunde (bis $U_\\text{C} \\approx 2{,}30$ V). Danach wird sie immer schwächer. Unter 1 mA (nach gut 3 h, $U_\\text{C} \\approx 2{,}18$ V) siehst du sie kaum noch.',
  },
  {
    id: 'stufe3b',
    task: '**Stufe 3b (Abb. 6 und 7):** Lade zwei leere Supercaps 5 min lang parallel und in Reihe. Vergleiche $U_\\text{C}$ mit Abb. 1.',
    observation:
      'Einzeln 0,319 V, parallel 0,165 V (doppelte Kapazität), in Reihe 0,597 V gesamt – je Supercap etwa 0,298 V.',
  },
  {
    id: 'fehler',
    task: 'Stell das Netzgerät auf 3 V und lade weiter. Was passiert, wenn $U_\\text{C}$ über 2,5 V und über 2,7 V steigt?',
    observation:
      'Ab 2,5 V erscheint eine Warnung, ab 2,7 V ist der Supercap beschädigt. Darum gilt: Netzgerät höchstens auf die Nennspannung einstellen.',
  },
];

export const discoverAc: DiscoverTask[] = [
  {
    id: 'stufe3a-reihe',
    task: '**Stufe 3a (Abb. 4):** Stell den Generator auf 1 kHz und 3 V. Miss die Spannungen A–B, B–C, C–D, D–E und B–E und übernimm sie in die Tabelle.',
    observation:
      'Etwa 1,90 V am Messwiderstand, 1,37 V an $C_1$, 0,64 V an $C_2$ und 0,30 V an $C_3$. Der Strom ist überall $I = 1{,}90$ V / 1 kΩ = 1,90 mA. Der kleinste Kondensator bekommt die größte Spannung.',
  },
  {
    id: 'stufe3a-summe',
    task: 'Zähle $U_\\text{R}$ (A–B) und $U_\\text{C ges}$ (B–E) zusammen. Ergibt das die 3 V vom Generator?',
    observation:
      'Nein, 1,90 V + 2,32 V = 4,22 V. Die beiden Spannungen sind um 90° verschoben: $\\sqrt{1{,}90^2 + 2{,}32^2} \\approx 3{,}0$ V.',
  },
  {
    id: 'stufe3a-parallel',
    task: '**Stufe 3a (Abb. 5):** Miss bei 3 V und 1 kHz die Ströme $I_1$, $I_2$, $I_3$ und $I_\\text{ges}$. Berechne $X_\\text{C}$ und $C$.',
    observation:
      '4,15 mA, 8,86 mA und 18,85 mA, zusammen 31,86 mA. $X_\\text{C}$ = 723 Ω, 339 Ω und 159 Ω; parallel addieren sich die Kapazitäten zu 1,69 µF.',
  },
  {
    id: 'stufe3a-frequenz',
    task: 'Verdopple die Frequenz auf 2 kHz. Was passiert mit den Strömen in Abb. 5?',
    observation: 'Sie verdoppeln sich, denn $X_\\text{C}$ halbiert sich bei doppelter Frequenz.',
  },
  {
    id: 'oszi',
    task: '**Bonus (Abb. 8):** Rechteck 6 V, 100 Hz an 4,7 kΩ und 0,22 µF. Stell den Cursor auf 2 ms. Wie groß ist $u_\\text{C}$? Wo hat die Kurve 63 % erreicht?',
    observation:
      'Etwa 5,14 V nach 2 ms (das Arbeitsblatt rechnet ab leerem Kondensator 5,13 V; im stehenden Bild bleiben vor der Flanke noch etwa 0,05 V). 63 % (3,8 V) erreicht sie nach rund 1 ms – das ist die Zeitkonstante $\\tau = 1{,}034$ ms.',
  },
];

/** Kapazitäten für Übungen (Superkondensatoren in F) */
const C_SC: readonly number[] = [10, 22, 47, 100];
const R_EX: readonly number[] = [22, 33, 47, 100];

const charge: ExerciseTemplate = {
  id: 'supercap-laden',
  moduleId: MODULE_ID,
  title: 'Zeitkonstante und Ladestrom',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 31);
    const U = rng.pick([2, 2.5]);
    const R = rng.pick(R_EX);
    const C = rng.pick(C_SC);
    const tau = R * C;
    const I0 = U / R;
    return {
      id: `supercap-laden-${seed}`,
      seed,
      prompt: `Ein leerer Superkondensator mit ${fmt(C, 'F')} wird über ${fmt(R, 'Ω')} an ${fmt(U, 'V')} geladen. Wie groß sind die Zeitkonstante und der Strom im ersten Augenblick?`,
      given: [given('U', U, 'V'), given('R_\\text{V}', R, 'Ω'), given('C', C, 'F')],
      gaps: [gap('tau', '\\tau', 's', tau), gap('I0', 'I_0', 'A', I0)],
      hints: [
        '$\\tau = R_\\text{V} \\cdot C$. Ohm mal Farad ergibt Sekunden.',
        'Am Anfang ist der Supercap leer: Die ganze Spannung liegt am Widerstand, $I_0 = \\dfrac{U}{R_\\text{V}}$.',
      ],
      solution: [
        `$\\tau = ${tex(R, 'Ω')} \\cdot ${tex(C, 'F')} = ${tex(tau, 's')}$ (${fmt(tau / 60, 'min')})`,
        `$I_0 = \\dfrac{${tex(U, 'V')}}{${tex(R, 'Ω')}} = ${tex(I0, 'A')}$`,
      ],
    };
  },
};

const uc: ExerciseTemplate = {
  id: 'supercap-uc',
  moduleId: MODULE_ID,
  title: 'Spannung nach einigen Minuten',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 97);
    const R = rng.pick([22, 33]);
    const C = rng.pick([47, 100]);
    const tMin = rng.pick([2, 4, 5, 6, 8, 10]);
    const U = 2.5;
    const t = tMin * 60;
    const tau = R * C;
    const u = U * (1 - Math.exp(-t / tau));
    const i = (U - u) / R;
    return {
      id: `supercap-uc-${seed}`,
      seed,
      prompt: `Ein leerer Supercap (${fmt(C, 'F')}) wird über ${fmt(R, 'Ω')} an 2,5 V geladen. Welche Spannung hat er nach ${tMin} min? Welcher Strom fließt dann?`,
      given: [given('U', U, 'V'), given('R_\\text{V}', R, 'Ω'), given('C', C, 'F'), given('t', t, 's')],
      gaps: [gap('uc', 'U_\\text{C}', 'V', u), gap('i', 'I', 'A', i)],
      hints: [
        `Rechne zuerst $\\tau = R_\\text{V} \\cdot C = ${tex(tau, 's')}$.`,
        'Laden: $U_\\text{C} = U \\cdot (1 - e^{-t/\\tau})$. Der Strom: $I = \\dfrac{U - U_\\text{C}}{R_\\text{V}}$.',
      ],
      solution: [
        `$\\tau = ${tex(tau, 's')}$, $\\dfrac{t}{\\tau} = ${tex(t / tau, '')}$`,
        `$U_\\text{C} = 2{,}5\\,\\mathrm{V} \\cdot (1 - e^{-${tex(t / tau, '')}}) = ${tex(u, 'V')}$`,
        `$I = \\dfrac{2{,}5\\,\\mathrm{V} - ${tex(u, 'V')}}{${tex(R, 'Ω')}} = ${tex(i, 'A')}$`,
      ],
    };
  },
};

const tauFromMeasurement: ExerciseTemplate = {
  id: 'supercap-tau-messung',
  moduleId: MODULE_ID,
  title: 'Zeitkonstante aus der Messung',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 151);
    const R = 22;
    const C = rng.pick([80, 90, 100, 110, 120, 135, 150]);
    const t = 600;
    const U0 = 2.5;
    const u = Number((U0 * Math.exp(-t / (R * C))).toFixed(3));
    const tau = -t / Math.log(u / U0);
    const Cm = tau / R;
    return {
      id: `supercap-tau-messung-${seed}`,
      seed,
      prompt: `Du entlädst einen Supercap von 2,5 V über ${fmt(R, 'Ω')}. Nach 10 min misst du ${fmt(u, 'V', 4)}. Wie groß sind die Zeitkonstante und die tatsächliche Kapazität deines Supercaps?`,
      given: [
        given('U_0', U0, 'V'),
        given('U_\\text{C}', u, 'V', 4),
        given('t', t, 's'),
        given('R_\\text{E}', R, 'Ω'),
      ],
      gaps: [gap('tau', '\\tau', 's', tau), gap('C', 'C', 'F', Cm)],
      hints: [
        'Entladen: $U_\\text{C} = U_0 \\cdot e^{-t/\\tau}$. Umgestellt: $\\tau = -\\dfrac{t}{\\ln(U_\\text{C}/U_0)}$.',
        'Dann $C = \\dfrac{\\tau}{R_\\text{E}}$. Vergleiche mit 100 F: Die Toleranz ist −20 % bis +50 %.',
      ],
      solution: [
        `$\\tau = -\\dfrac{600\\,\\mathrm{s}}{\\ln(${tex(u, 'V', 4)} / 2{,}5\\,\\mathrm{V})} = ${tex(tau, 's')}$`,
        `$C = \\dfrac{${tex(tau, 's')}}{${tex(R, 'Ω')}} = ${tex(Cm, 'F')}$`,
      ],
    };
  },
};

const energy: ExerciseTemplate = {
  id: 'supercap-energie',
  moduleId: MODULE_ID,
  title: 'Energie und Ladung',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 211);
    const C = rng.pick(C_SC);
    const U = rng.pick([1.5, 2, 2.5]);
    const E = 0.5 * C * U * U;
    const Q = C * U;
    return {
      id: `supercap-energie-${seed}`,
      seed,
      prompt: `Ein Supercap mit ${fmt(C, 'F')} ist auf ${fmt(U, 'V')} geladen. Wie viel Energie und wie viel Ladung speichert er?`,
      given: [given('C', C, 'F'), given('U', U, 'V')],
      gaps: [gap('E', 'E', 'J', E), gap('Q', 'Q', 'C', Q)],
      hints: [
        'Energie im Kondensator: $E = \\frac{1}{2} \\cdot C \\cdot U^2$.',
        'Ladung: $Q = C \\cdot U$. Die Einheit Coulomb ist dasselbe wie Amperesekunde: 1 C = 1 As.',
      ],
      solution: [
        `$E = \\frac{1}{2} \\cdot ${tex(C, 'F')} \\cdot (${tex(U, 'V')})^2 = ${tex(E, 'J')}$`,
        `$Q = ${tex(C, 'F')} \\cdot ${tex(U, 'V')} = ${tex(Q, 'C')}$ (${fmt(Q / 3600, 'Ah')})`,
      ],
    };
  },
};

const bridging: ExerciseTemplate = {
  id: 'supercap-ueberbrueckung',
  moduleId: MODULE_ID,
  title: 'Überbrückungszeit und Kurzschlussstrom',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 307);
    const C = rng.pick(C_SC);
    const I = rng.pick([0.005, 0.01, 0.02, 0.05]);
    const dU = rng.pick([0.3, 0.5, 1]);
    const t = (C * dU) / I;
    const Ik = 2.5 / 0.035;
    return {
      id: `supercap-ueberbrueckung-${seed}`,
      seed,
      prompt: `Ein Supercap (${fmt(C, 'F')}) versorgt eine Schaltung mit ${fmt(I, 'A')}. Die Spannung darf um ${fmt(dU, 'V')} sinken. Wie lange hält er durch? Welcher Strom flösse beim 100-F-Supercap aus dem Versuch ($R_\\text{ESR}$ = 35 mΩ) bei 2,5 V im Kurzschluss?`,
      given: [
        given('C', C, 'F'),
        given('I', I, 'A'),
        given('\\Delta U', dU, 'V'),
        given('R_\\text{ESR}', 0.035, 'Ω'),
      ],
      gaps: [gap('t', 't', 's', t), gap('Ik', 'I_\\text{k}', 'A', Ik)],
      hints: [
        'Bei konstantem Strom: $Q = I \\cdot t = C \\cdot \\Delta U$, also $t = \\dfrac{C \\cdot \\Delta U}{I}$.',
        'Im Kurzschluss begrenzt nur der Innenwiderstand: $I_\\text{k} = \\dfrac{U}{R_\\text{ESR}}$.',
      ],
      solution: [
        `$t = \\dfrac{${tex(C, 'F')} \\cdot ${tex(dU, 'V')}}{${tex(I, 'A')}} = ${tex(t, 's')}$ (${fmt(t / 60, 'min')})`,
        `$I_\\text{k} = \\dfrac{2{,}5\\,\\mathrm{V}}{0{,}035\\,\\Omega} = ${tex(Ik, 'A')}$ – darum nie kurzschließen.`,
      ],
    };
  },
};

/** Kapazität wie auf dem Koffer-Kondensator und im Arbeitsblatt: „0,22 µF“ (nicht „220 nF“) */
const uF = (c: number) => `${(c * 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 })}\u202fµF`;

/** Koffer-Kondensatoren für die Wechselstrom-Übungen (in F) */
const C_KOFFER: readonly number[] = [0.22e-6, 0.47e-6, 1e-6];

const reactance: ExerciseTemplate = {
  id: 'supercap-xc',
  moduleId: MODULE_ID,
  title: 'Blindwiderstand und Strom',
  level: 1,
  generate(seed) {
    const rng = createRng(seed + 211);
    const C = rng.pick(C_KOFFER);
    const f = rng.pick([500, 1000, 2000]);
    const U = rng.pick([2, 3, 5]);
    const X = 1 / (2 * Math.PI * f * C);
    const I = U / X;
    return {
      id: `supercap-xc-${seed}`,
      seed,
      prompt: `Ein Kondensator mit ${uF(C)} liegt an einem Sinusgenerator mit ${fmt(U, 'V')} und ${fmt(f, 'Hz')}. Wie groß sind der Blindwiderstand und der Strom?`,
      given: [given('C', C, 'F'), given('f', f, 'Hz'), given('U', U, 'V')],
      gaps: [gap('X', 'X_\\text{C}', 'Ω', X), gap('I', 'I', 'A', I)],
      hints: [
        '$X_\\text{C} = \\dfrac{1}{2\\pi \\cdot f \\cdot C}$. Rechne µF in F um: 1 µF = $10^{-6}\\,\\mathrm{F}$.',
        'Dann wie beim Ohmschen Gesetz: $I = \\dfrac{U}{X_\\text{C}}$.',
      ],
      solution: [
        `$X_\\text{C} = \\dfrac{1}{2\\pi \\cdot ${tex(f, 'Hz')} \\cdot ${tex(C, 'F')}} = ${tex(X, 'Ω')}$`,
        `$I = \\dfrac{${tex(U, 'V')}}{${tex(X, 'Ω')}} = ${tex(I, 'A')}$`,
      ],
    };
  },
};

const acSeries: ExerciseTemplate = {
  id: 'supercap-ac-reihe',
  moduleId: MODULE_ID,
  title: 'Kondensatoren in Reihe mit Messwiderstand',
  level: 2,
  generate(seed) {
    const rng = createRng(seed + 263);
    const pair = rng.pick([
      [0.22e-6, 0.47e-6],
      [0.22e-6, 1e-6],
      [0.47e-6, 1e-6],
    ] as const);
    const [C1, C2] = pair;
    const f = 1000;
    const U = rng.pick([2, 3, 4]);
    const R = 1000;
    const Cg = 1 / (1 / C1 + 1 / C2);
    const X = 1 / (2 * Math.PI * f * Cg);
    const I = U / Math.hypot(R, X);
    return {
      id: `supercap-ac-reihe-${seed}`,
      seed,
      prompt: `Zwei Kondensatoren ${uF(C1)} und ${uF(C2)} aus dem Koffer liegen in Reihe mit dem Messwiderstand ${fmt(R, 'Ω')} am Generator (${fmt(U, 'V')}, ${fmt(f, 'Hz')}). Wie groß sind die Ersatzkapazität und der Strom?`,
      given: [
        given('C_1', C1, 'F'),
        given('C_2', C2, 'F'),
        given('R_\\text{M}', R, 'Ω'),
        given('U', U, 'V'),
        given('f', f, 'Hz'),
      ],
      gaps: [gap('Cg', 'C_\\text{ges}', 'F', Cg), gap('I', 'I', 'A', I)],
      hints: [
        'In Reihe: $\\dfrac{1}{C_\\text{ges}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}$. Der Wert ist kleiner als der kleinste Kondensator.',
        'Dann $X_\\text{C} = \\dfrac{1}{2\\pi f C_\\text{ges}}$ und $I = \\dfrac{U}{\\sqrt{R_\\text{M}^2 + X_\\text{C}^2}}$ – die Spannungen an R und C sind um 90° verschoben.',
      ],
      solution: [
        `$C_\\text{ges} = \\dfrac{1}{1/${tex(C1, 'F')} + 1/${tex(C2, 'F')}} = ${tex(Cg, 'F')}$`,
        `$X_\\text{C} = \\dfrac{1}{2\\pi \\cdot ${tex(f, 'Hz')} \\cdot ${tex(Cg, 'F')}} = ${tex(X, 'Ω')}$`,
        `$I = \\dfrac{${tex(U, 'V')}}{\\sqrt{(${tex(R, 'Ω')})^2 + (${tex(X, 'Ω')})^2}} = ${tex(I, 'A')}$`,
      ],
    };
  },
};

const scope: ExerciseTemplate = {
  id: 'supercap-oszi',
  moduleId: MODULE_ID,
  title: 'Zeitkonstante am Oszilloskop',
  level: 3,
  generate(seed) {
    const rng = createRng(seed + 307);
    const R = rng.pick([1000, 4700, 10000]);
    const C = rng.pick(C_KOFFER);
    const U = 6;
    const tau = R * C;
    const tMs = rng.pick([0.5, 1, 2, 3]);
    const t = Math.min(tMs * 1e-3, 3 * tau);
    const u = U * (1 - Math.exp(-t / tau));
    return {
      id: `supercap-oszi-${seed}`,
      seed,
      prompt: `Ein Rechteck mit ${fmt(U, 'V')} lädt über ${fmt(R, 'Ω')} einen leeren Kondensator mit ${uF(C)}. Wie groß ist die Zeitkonstante? Welche Spannung zeigt Kanal 2 nach ${fmt(t, 's')}?`,
      given: [given('U', U, 'V'), given('R', R, 'Ω'), given('C', C, 'F'), given('t', t, 's')],
      gaps: [gap('tau', '\\tau', 's', tau), gap('u', 'u_\\text{C}', 'V', u)],
      hints: [
        '$\\tau = R \\cdot C$. Kilo-Ohm mal Mikrofarad ergibt Millisekunden.',
        'Laden: $u_\\text{C} = U \\cdot (1 - e^{-t/\\tau})$.',
      ],
      solution: [
        `$\\tau = ${tex(R, 'Ω')} \\cdot ${tex(C, 'F')} = ${tex(tau, 's')}$`,
        `$u_\\text{C} = ${tex(U, 'V')} \\cdot (1 - e^{-${tex(t / tau, '')}}) = ${tex(u, 'V')}$`,
      ],
    };
  },
};

export const exercises: ExerciseTemplate[] = [
  charge,
  energy,
  uc,
  tauFromMeasurement,
  bridging,
  reactance,
  acSeries,
  scope,
];

export const errors = { ...BASE_ERRORS };

export const supercap: ModuleContent = {
  id: MODULE_ID,
  title: 'Superkondensator',
  explain,
  discover,
  exercises,
  errors,
};
