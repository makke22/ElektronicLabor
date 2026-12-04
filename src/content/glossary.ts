/** Glossar Deutsch ↔ Italienisch mit Formelzeichen (KaTeX) und Einheit. */

export interface GlossaryEntry {
  id: string;
  /** deutscher Fachbegriff */
  de: string;
  /** italienischer Fachbegriff, wie er an Berufsschulen verwendet wird */
  it: string;
  /** Formelzeichen als KaTeX, z. B. 'U' oder 'R_\\text{i}' */
  symbol?: string;
  /** Einheit mit Zeichen, z. B. 'V (Volt)' */
  unit?: string;
  /** kurze Erklärung in du-Form (Inline-Auszeichnung wie in types.ts) */
  note: string;
}

export const glossary: readonly GlossaryEntry[] = [
  {
    id: 'spannung',
    de: 'Spannung',
    it: 'tensione',
    symbol: 'U',
    unit: 'V (Volt)',
    note: 'Antrieb für den Strom; Unterschied des Potentials zwischen zwei Punkten.',
  },
  {
    id: 'strom',
    de: 'Strom (Stromstärke)',
    it: 'corrente (intensità di corrente)',
    symbol: 'I',
    unit: 'A (Ampere)',
    note: 'Ladung, die pro Sekunde durch einen Leiter fließt.',
  },
  {
    id: 'widerstand',
    de: 'Widerstand (Größe)',
    it: 'resistenza',
    symbol: 'R',
    unit: 'Ω (Ohm)',
    note: 'Wie stark ein Bauteil den Strom bremst.',
  },
  {
    id: 'widerstand-bauteil',
    de: 'Widerstand (Bauteil)',
    it: 'resistore',
    note: 'Das Bauteil heißt auf Italienisch resistore, seine Größe resistenza.',
  },
  {
    id: 'leistung',
    de: 'Leistung',
    it: 'potenza',
    symbol: 'P',
    unit: 'W (Watt)',
    note: 'Umgesetzte Energie pro Sekunde: $P = U \\cdot I$.',
  },
  {
    id: 'energie',
    de: 'elektrische Energie (Arbeit)',
    it: 'energia elettrica',
    symbol: 'W',
    unit: 'J (Joule), kWh',
    note: 'Leistung mal Zeit; die Stromrechnung zählt kWh.',
  },
  {
    id: 'ladung',
    de: 'elektrische Ladung',
    it: 'carica elettrica',
    symbol: 'Q',
    unit: 'C (Coulomb)',
    note: 'Strom mal Zeit: $Q = I \\cdot t$.',
  },
  {
    id: 'potential',
    de: 'Potential',
    it: 'potenziale',
    symbol: '\\varphi',
    unit: 'V (Volt)',
    note: 'Spannung eines Punktes gegen die Masse.',
  },
  {
    id: 'masse',
    de: 'Masse (Bezugspunkt)',
    it: 'massa',
    note: 'Bezugspunkt mit 0 V, gegen den alle Potentiale gemessen werden.',
  },
  { id: 'ohmsches-gesetz', de: 'ohmsches Gesetz', it: 'legge di Ohm', note: '$U = R \\cdot I$' },
  {
    id: 'reihenschaltung',
    de: 'Reihenschaltung',
    it: 'collegamento in serie',
    note: 'Bauteile hintereinander, ein gemeinsamer Strom.',
  },
  {
    id: 'parallelschaltung',
    de: 'Parallelschaltung',
    it: 'collegamento in parallelo',
    note: 'Bauteile nebeneinander, eine gemeinsame Spannung.',
  },
  {
    id: 'gemischte-schaltung',
    de: 'gemischte Schaltung',
    it: 'collegamento misto',
    note: 'Kombination aus Reihen- und Parallelschaltung.',
  },
  { id: 'knoten', de: 'Knoten', it: 'nodo', note: 'Verbindungspunkt, an dem sich der Strom verzweigt.' },
  { id: 'masche', de: 'Masche', it: 'maglia', note: 'Geschlossener Umlauf in einer Schaltung.' },
  {
    id: 'knotenregel',
    de: 'Knotenregel (1. kirchhoffsches Gesetz)',
    it: 'legge dei nodi (primo principio di Kirchhoff)',
    note: 'Zufließende Ströme = abfließende Ströme.',
  },
  {
    id: 'maschenregel',
    de: 'Maschenregel (2. kirchhoffsches Gesetz)',
    it: 'legge delle maglie (secondo principio di Kirchhoff)',
    note: 'In einer Masche ist die Summe der Spannungen null.',
  },
  {
    id: 'ersatzwiderstand',
    de: 'Ersatzwiderstand',
    it: 'resistenza equivalente',
    symbol: 'R_\\text{ges}',
    unit: 'Ω (Ohm)',
    note: 'Ein Widerstand, der mehrere Widerstände gleichwertig ersetzt.',
  },
  {
    id: 'teilspannung',
    de: 'Teilspannung (Spannungsfall)',
    it: 'caduta di tensione',
    unit: 'V (Volt)',
    note: 'Spannung, die an einem einzelnen Bauteil abfällt.',
  },
  {
    id: 'spannungsteiler',
    de: 'Spannungsteiler',
    it: 'partitore di tensione',
    note: 'Zwei Widerstände in Reihe teilen die Spannung im Verhältnis der Widerstände.',
  },
  {
    id: 'stromteiler',
    de: 'Stromteiler',
    it: 'partitore di corrente',
    note: 'Parallele Widerstände teilen den Strom umgekehrt zu ihren Widerständen.',
  },
  {
    id: 'spannungsquelle',
    de: 'Spannungsquelle',
    it: 'generatore di tensione',
    note: 'Liefert eine (fast) feste Spannung, z. B. Batterie oder Netzgerät.',
  },
  {
    id: 'batterie',
    de: 'Batterie',
    it: 'batteria (pila)',
    note: 'Chemische Spannungsquelle, z. B. 9-V-Block.',
  },
  {
    id: 'innenwiderstand',
    de: 'Innenwiderstand',
    it: 'resistenza interna',
    symbol: 'R_\\text{i}',
    unit: 'Ω (Ohm)',
    note: 'Widerstand im Inneren einer Quelle oder eines Messgeräts.',
  },
  {
    id: 'gleichstrom',
    de: 'Gleichstrom',
    it: 'corrente continua (DC)',
    note: 'Strom mit gleichbleibender Richtung.',
  },
  {
    id: 'wechselstrom',
    de: 'Wechselstrom',
    it: 'corrente alternata (AC)',
    note: 'Strom, der ständig die Richtung wechselt; im Netz 50 Hz.',
  },
  {
    id: 'frequenz',
    de: 'Frequenz',
    it: 'frequenza',
    symbol: 'f',
    unit: 'Hz (Hertz)',
    note: 'Schwingungen pro Sekunde; das Netz hat 230 V / 50 Hz.',
  },
  {
    id: 'kurzschluss',
    de: 'Kurzschluss',
    it: 'cortocircuito',
    note: 'Direkte Verbindung ohne Widerstand: der Strom wird sehr groß.',
  },
  {
    id: 'leerlauf',
    de: 'Leerlauf',
    it: 'funzionamento a vuoto (circuito aperto)',
    note: 'Keine Last angeschlossen, es fließt kein Strom.',
  },
  {
    id: 'sicherung',
    de: 'Sicherung',
    it: 'fusibile',
    symbol: 'I_\\text{N}',
    unit: 'A (Ampere)',
    note: 'Unterbricht den Stromkreis, wenn der Strom zu groß wird. $I_\\text{N}$ ist ihr Bemessungsstrom.',
  },
  { id: 'schalter', de: 'Schalter', it: 'interruttore', note: 'Öffnet oder schließt den Stromkreis.' },
  { id: 'leiter', de: 'Leiter', it: 'conduttore', note: 'Material, das den Strom gut leitet, z. B. Kupfer.' },
  {
    id: 'multimeter',
    de: 'Multimeter',
    it: 'multimetro',
    note: 'Messgerät für Spannung, Strom und Widerstand.',
  },
  {
    id: 'amperemeter',
    de: 'Amperemeter',
    it: 'amperometro',
    note: 'Misst den Strom; wird in Reihe geschaltet.',
  },
  {
    id: 'voltmeter',
    de: 'Voltmeter',
    it: 'voltmetro',
    note: 'Misst die Spannung; wird parallel geschaltet.',
  },
  {
    id: 'ohmmeter',
    de: 'Ohmmeter',
    it: 'ohmmetro',
    note: 'Misst den Widerstand; nur an spannungsfreien Bauteilen.',
  },
  {
    id: 'messbereich',
    de: 'Messbereich',
    it: 'portata',
    note: 'Größter Wert, den das Messgerät in einer Schalterstellung anzeigt.',
  },
  {
    id: 'messkategorie',
    de: 'Messkategorie',
    it: 'categoria di misura (CAT)',
    note: 'Einstufung nach CEI EN 61010: wo ein Messgerät eingesetzt werden darf.',
  },
  {
    id: 'messspitze',
    de: 'Messspitze (Messleitung)',
    it: 'puntale (cavo di misura)',
    note: 'Rot an VΩ bzw. mA/A, schwarz an COM.',
  },
  {
    id: 'belastbarkeit',
    de: 'Belastbarkeit',
    it: 'potenza nominale (potenza dissipabile)',
    symbol: 'P_\\text{max}',
    unit: 'W (Watt)',
    note: 'Höchste Leistung, die ein Bauteil dauerhaft aushält, z. B. 0,25 W.',
  },
  {
    id: 'normreihe',
    de: 'Normreihe (E-Reihe)',
    it: 'serie normalizzata (serie E)',
    note: 'Genormte Widerstandswerte nach CEI EN 60063, z. B. E12.',
  },
  { id: 'toleranz', de: 'Toleranz', it: 'tolleranza', note: 'Erlaubte Abweichung vom Nennwert, z. B. ±5 %.' },
  {
    id: 'farbcode',
    de: 'Farbcode',
    it: 'codice colori',
    note: 'Farbringe auf dem Widerstand nach CEI EN 60062.',
  },
  {
    id: 'steckbrett',
    de: 'Steckbrett',
    it: 'breadboard',
    note: 'Platine zum Aufbauen von Schaltungen ohne Löten.',
  },
  {
    id: 'kondensator',
    de: 'Kondensator',
    it: 'condensatore',
    symbol: 'C',
    unit: 'F (Farad)',
    note: 'Speichert elektrische Ladung.',
  },
  {
    id: 'kapazitaet',
    de: 'Kapazität',
    it: 'capacità',
    symbol: 'C',
    unit: 'F (Farad)',
    note: 'Wie viel Ladung ein Kondensator pro Volt speichert.',
  },
  {
    id: 'elko',
    de: 'Elektrolytkondensator (Elko)',
    it: 'condensatore elettrolitico',
    note: 'Kondensator mit großer Kapazität. Er ist gepolt: Das längere Bein ist Plus, der Streifen am Gehäuse zeigt Minus. Falsch herum kann er platzen.',
  },
  {
    id: 'rc-glied',
    de: 'RC-Glied',
    it: 'circuito RC',
    note: 'Widerstand und Kondensator zusammen. Der Widerstand begrenzt den Lade- und Entladestrom und bestimmt mit C die Zeitkonstante τ = R · C.',
  },
  {
    id: 'laden-entladen',
    de: 'Laden / Entladen',
    it: 'carica / scarica',
    note: 'Nach 1 τ sind etwa 63 % geschafft, nach 5 τ gilt der Vorgang als beendet (über 99 %).',
  },
  {
    id: 'spule',
    de: 'Spule',
    it: 'induttore (bobina)',
    symbol: 'L',
    unit: 'H (Henry)',
    note: 'Drahtwicklung, die ein Magnetfeld aufbaut.',
  },
  {
    id: 'induktivitaet',
    de: 'Induktivität',
    it: 'induttanza',
    symbol: 'L',
    unit: 'H (Henry)',
    note: 'Kenngröße einer Spule.',
  },
  {
    id: 'zeitkonstante',
    de: 'Zeitkonstante',
    it: 'costante di tempo',
    symbol: '\\tau',
    unit: 's (Sekunde)',
    note: 'Beim Kondensator $\\tau = R \\cdot C$.',
  },
  {
    id: 'schwingkreis',
    de: 'Schwingkreis',
    it: 'circuito oscillante',
    symbol: 'f_0',
    unit: 'Hz (Hertz)',
    note: 'Spule und Kondensator tauschen Energie aus; $f_0$ ist die Resonanzfrequenz.',
  },
  {
    id: 'transformator',
    de: 'Transformator',
    it: 'trasformatore',
    note: 'Wandelt Wechselspannungen um, z. B. 230 V auf 12 V.',
  },
  {
    id: 'uebersetzung',
    de: 'Übersetzungsverhältnis',
    it: 'rapporto di trasformazione',
    symbol: '\\ddot{u}',
    note: '$\\ddot{u} = \\frac{U_1}{U_2} = \\frac{N_1}{N_2}$',
  },
  { id: 'diode', de: 'Diode', it: 'diodo', note: 'Lässt den Strom nur in eine Richtung durch.' },
  {
    id: 'led',
    de: 'LED',
    it: 'LED (diodo a emissione luminosa)',
    note: 'Leuchtdiode; braucht immer einen Vorwiderstand.',
  },
  {
    id: 'durchlassspannung',
    de: 'Durchlassspannung',
    it: 'tensione diretta (tensione di soglia)',
    symbol: 'U_F',
    unit: 'V (Volt)',
    note: 'Spannung an einer Diode in Durchlassrichtung; bei LEDs je nach Farbe etwa 1,8 V bis 3 V.',
  },
  {
    id: 'durchlassrichtung',
    de: 'Durchlassrichtung / Sperrrichtung',
    it: 'polarizzazione diretta / polarizzazione inversa',
    note: 'Anode am Pluspol: Die Diode leitet. Katode am Pluspol: Sie sperrt.',
  },
  {
    id: 'anode-katode',
    de: 'Anode / Katode',
    it: 'anodo / catodo',
    note: 'Bei der LED ist die Anode das lange Bein, die Katode das kurze Bein mit abgeflachtem Rand.',
  },
  {
    id: 'vorwiderstand',
    de: 'Vorwiderstand',
    it: 'resistenza di limitazione',
    note: 'Widerstand in Reihe, der den Strom begrenzt.',
  },
  {
    id: 'schutzleiter',
    de: 'Schutzleiter (PE)',
    it: 'conduttore di protezione (PE)',
    note: 'Gelb-grün nach CEI EN 60445.',
  },
  {
    id: 'neutralleiter',
    de: 'Neutralleiter (N)',
    it: 'conduttore di neutro (N)',
    note: 'Blau nach CEI EN 60445.',
  },
  {
    id: 'aussenleiter',
    de: 'Außenleiter (L)',
    it: 'conduttore di fase (L)',
    note: 'Braun, schwarz oder grau nach CEI EN 60445.',
  },
];

/** Sucht in beiden Sprachen (ohne Groß-/Kleinschreibung) */
export function searchGlossary(query: string): GlossaryEntry[] {
  const q = query.trim().toLowerCase();
  if (q === '') return [...glossary];
  return glossary.filter((e) => e.de.toLowerCase().includes(q) || e.it.toLowerCase().includes(q));
}
