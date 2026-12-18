/** Öffentlicher Einstieg der Lerninhalte (Erklären, Entdecken, Üben, Fehlertexte, Glossar). */
import { breadboard } from './modules/breadboard';
import { capacitor } from './modules/capacitor';
import { inductor } from './modules/inductor';
import { transformer } from './modules/transformer';
import { resonance } from './modules/resonance';
import { magnetfeld } from './modules/magnetfeld';
import { supercap } from './modules/supercap';
import { led } from './modules/led';
import { meter } from './modules/meter';
import { mixed } from './modules/mixed';
import { ohm } from './modules/ohm';
import { parallel } from './modules/parallel';
import { series } from './modules/series';
import type { ExerciseTemplate, ModuleContent } from './types';

export * from './types';
export { parseInline, stripInline } from './markup';
export type { InlineToken } from './markup';
export { checkAnswer, displayFactor, DEFAULT_TOLERANCE, CLOSE_TOLERANCE } from './exercise/check';
export type { CheckResult, CheckStatus } from './exercise/check';
export { createRng, pickE12, pickE24, eSeriesValues } from './exercise/rng';
export type { Rng } from './exercise/rng';
export { buildCircuit, tex } from './exercise/helpers';
export { BASE_ERRORS, eventMessage } from './errors';
export { glossary, searchGlossary } from './glossary';
export type { GlossaryEntry } from './glossary';
export { measurementTips } from './modules/meter';
export { bandNames, faultTexts } from './modules/breadboard';
export { LED_COLOR_ADJ, nextE12 } from './modules/led';
export { C_VALUES, CHARGE_TABLE } from './modules/capacitor';
export { L_VALUES, RE_VALUES, RISE_TABLE } from './modules/inductor';
export {
  ohm,
  series,
  parallel,
  mixed,
  meter,
  breadboard,
  led,
  capacitor,
  inductor,
  supercap,
  transformer,
  resonance,
  magnetfeld,
};
export { RATED_POWER, SAFETY_U2 } from './modules/transformer';
export { KOFFER_R, SUPERCAP_REFERENCE, discoverAc as supercapDiscoverAc } from './modules/supercap';

/** Inhalte je Modul-ID (wie in src/app/modules.ts) */
export const CONTENT: Readonly<Record<string, ModuleContent>> = {
  ohm,
  series,
  parallel,
  mixed,
  meter,
  breadboard,
  led,
  capacitor,
  inductor,
  supercap,
  transformer,
  resonance,
  magnetfeld,
};

/** Aufgabenvorlage per ID über alle Module */
export function findTemplate(id: string): ExerciseTemplate | undefined {
  for (const m of Object.values(CONTENT)) {
    const t = m.exercises.find((x) => x.id === id);
    if (t) return t;
  }
  return undefined;
}
