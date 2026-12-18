/** Öffentlicher Einstieg der Engine (docs/engine-api.md) */
export * from './model/types';
export { validateCircuit } from './model/validate';
export type { ValidationError, ValidationResult } from './model/validate';
export { solveDC } from './mna/solve';
export { readMeter } from './meter/readMeter';
export { METER_RANGES } from './meter/spec';
export { formatQuantity, parseQuantity, siPrefix, E12, E24, nearestE } from './units';
export type { FormatOptions, SiPrefix } from './units';
export { LED_UF, LED_I_RATED, LED_I_MAX, ledCurrent, ledVoltage } from './led/spec';
export type { LedColor } from './led/spec';
export { solveTransient } from './transient/solve';
export {
  SUPERCAP,
  SUPERCAP_R_LEAK,
  supercapLedCurrent,
  supercapShortCurrent,
  AMMETER_SHUNT_REAL,
  PSU_CURRENT_LIMIT,
} from './devices/supercap';
export type { TransientOptions, TransientResult } from './transient/solve';
export { solveAC } from './ac/solve';
export type { ACSolution } from './ac/solve';
export { cx, cadd, csub, cmul, cdiv, cabs, carg } from './ac/complex';
export type { Complex } from './ac/complex';
export { capacitiveReactance, capacitanceFromReactance, seriesImpedance, rcWave } from './analytic/ac';
export type { Waveform, RcWaveParams, RcWaveSample } from './analytic/ac';
export {
  networkResistance,
  networkLeaves,
  networkComponents,
  reduceOnce,
  reduceNetwork,
  mixedNetwork,
  MIXED_COUNT,
} from './model/network';
export type { Network, ReductionStep, MixedTopology } from './model/network';
export {
  criticalResistance,
  dampingOf,
  lcEnergy,
  parallelResonance,
  resonanceFrequency,
  rlcFree,
  seriesQuality,
  seriesResonance,
} from './analytic/rlc';
export type { Damping, FreeOscillation, ResonanceCase } from './analytic/rlc';
export { transformerAC } from './analytic/transformer';
export type { TransformerCase, TransformerResult } from './analytic/transformer';
export { expandTransformers, secondaryId, turnsRatio } from './model/transformer';
export { LAB_TRANSFORMER, labTransformer } from './devices/transformer';
export type { LabCoil } from './devices/transformer';
export {
  conductorForce,
  coreGap,
  electromagnet,
  ELECTRICAL_STEEL,
  faraday,
  holdingForce,
  HPS_CORE,
  HPS_FARADAY,
  HPS_TRAFO,
  hpsTransformer,
  inducedVoltage,
  MAGNET_COIL,
  magnetFlux,
  magnetFluxSlope,
  magnetRun,
  MAX_FLUX_SLOPE,
  motionalVoltage,
  MU0,
  solveMagneticCircuit,
  steelB,
  steelH,
} from './devices/magnetics';
export type {
  ElectromagnetResult,
  FaradayResult,
  HpsCoil,
  MagnetCore,
  MagneticCircuit,
  MagnetMotion,
  MagnetRun,
  TrafoCore,
} from './devices/magnetics';
