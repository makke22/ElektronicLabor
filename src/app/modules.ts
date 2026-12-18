import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ModuleProps } from '../modules/types';
import type { IconProps } from '../ui/icons';
import {
  BreadboardIcon,
  CapacitorIcon,
  InductorIcon,
  LedIcon,
  MagnetIcon,
  MeterIcon,
  MixedIcon,
  OhmIcon,
  ParallelIcon,
  ResonanceIcon,
  SeriesIcon,
  TransformerIcon,
} from '../ui/icons';

export interface ModuleMeta {
  id: string;
  title: string;
  /** kurzer Satz für die Kachel, du-Form */
  summary: string;
  group: ModuleGroup;
  Icon: ComponentType<IconProps>;
  Component: LazyExoticComponent<ComponentType<ModuleProps>>;
}

export const MODULE_GROUPS = [
  'Grundlagen',
  'Messen & Aufbauen',
  'Bauteile',
  'Wechselstrom & Felder',
] as const;
export type ModuleGroup = (typeof MODULE_GROUPS)[number];

export const MODULES: readonly ModuleMeta[] = [
  {
    id: 'ohm',
    title: 'Ohmsches Gesetz',
    summary: 'Wie hängen Spannung, Strom und Widerstand zusammen?',
    group: 'Grundlagen',
    Icon: OhmIcon,
    Component: lazy(() => import('../modules/ohm')),
  },
  {
    id: 'series',
    title: 'Reihenschaltung',
    summary: 'Widerstände hintereinander: ein Strom, geteilte Spannung.',
    group: 'Grundlagen',
    Icon: SeriesIcon,
    Component: lazy(() => import('../modules/series')),
  },
  {
    id: 'parallel',
    title: 'Parallelschaltung',
    summary: 'Widerstände nebeneinander: eine Spannung, geteilter Strom.',
    group: 'Grundlagen',
    Icon: ParallelIcon,
    Component: lazy(() => import('../modules/parallel')),
  },
  {
    id: 'mixed',
    title: 'Gemischte Schaltungen',
    summary: 'Reihe und parallel kombiniert – Schritt für Schritt vereinfachen.',
    group: 'Grundlagen',
    Icon: MixedIcon,
    Component: lazy(() => import('../modules/mixed')),
  },
  {
    id: 'meter',
    title: 'Messtechnik / Multimeter',
    summary: 'Spannung, Strom und Widerstand richtig messen.',
    group: 'Messen & Aufbauen',
    Icon: MeterIcon,
    Component: lazy(() => import('../modules/meter')),
  },
  {
    id: 'breadboard',
    title: 'Breadboard',
    summary: 'Schaltungen auf dem Steckbrett aufbauen und prüfen.',
    group: 'Messen & Aufbauen',
    Icon: BreadboardIcon,
    Component: lazy(() => import('../modules/breadboard')),
  },
  {
    id: 'led',
    title: 'LED',
    summary: 'Den Vorwiderstand so wählen, dass die LED nicht durchbrennt.',
    group: 'Bauteile',
    Icon: LedIcon,
    Component: lazy(() => import('../modules/led')),
  },
  {
    id: 'capacitor',
    title: 'Kondensator',
    summary: 'Laden und Entladen über die Zeit beobachten.',
    group: 'Bauteile',
    Icon: CapacitorIcon,
    Component: lazy(() => import('../modules/capacitor')),
  },
  {
    id: 'supercap',
    title: 'Superkondensator',
    summary: 'Versuch aus dem Arbeitsblatt: 100 F laden, entladen und eine LED leuchten lassen.',
    group: 'Bauteile',
    Icon: CapacitorIcon,
    Component: lazy(() => import('../modules/supercap')),
  },
  {
    id: 'inductor',
    title: 'Spule',
    summary: 'Sehen, wie eine Spule schnelle Stromänderungen bremst.',
    group: 'Bauteile',
    Icon: InductorIcon,
    Component: lazy(() => import('../modules/inductor')),
  },
  {
    id: 'magnetfeld',
    title: 'Magnetfeld & Induktion',
    summary: 'Elektromagnet, Kraft auf den Leiter und Spannung aus dem Magnetfeld.',
    group: 'Wechselstrom & Felder',
    Icon: MagnetIcon,
    Component: lazy(() => import('../modules/magnetfeld')),
  },
  {
    id: 'transformer',
    title: 'Transformator',
    summary: 'Wechselspannung hoch- und heruntersetzen.',
    group: 'Wechselstrom & Felder',
    Icon: TransformerIcon,
    Component: lazy(() => import('../modules/transformer')),
  },
  {
    id: 'resonance',
    title: 'Schwingkreis',
    summary: 'Spule und Kondensator im Takt: die Resonanzfrequenz finden.',
    group: 'Wechselstrom & Felder',
    Icon: ResonanceIcon,
    Component: lazy(() => import('../modules/resonance')),
  },
];

export const MODULE_IDS: readonly string[] = MODULES.map((m) => m.id);

export const findModule = (id: string) => MODULES.find((m) => m.id === id);

export const modulesByGroup = () =>
  MODULE_GROUPS.map((group) => ({ group, modules: MODULES.filter((m) => m.group === group) }));
