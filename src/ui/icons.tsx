import type { ReactNode, SVGProps } from 'react';

/**
 * Kleine Inline-SVG-Icons im Stil der SF Symbols (Linien, runde Enden, currentColor).
 * Schaltzeichen-Icons folgen CEI EN 60617 (Widerstand = Rechteck).
 * Ohne `title` sind Icons dekorativ (aria-hidden), mit `title` werden sie als Bild beschriftet.
 */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number | string;
  title?: string;
}

interface BaseProps extends IconProps {
  children: ReactNode;
}

export function Icon({ size = '1em', title, children, strokeWidth = 1.75, style, ...rest }: BaseProps) {
  const labelled = title !== undefined && title !== '';
  return (
    <svg
      viewBox="0 0 24 24"
      style={{ width: size, height: size, flexShrink: 0, ...style }}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...(labelled ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ───────── Allgemein ───────── */

export const SidebarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="4.5" width="18" height="15" rx="3" />
    <path d="M9.5 4.5v15M5.5 8h2M5.5 11h2" />
  </Icon>
);

export const GearIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.75v2.5M12 18.75v2.5M21.25 12h-2.5M5.25 12h-2.5M18.54 5.46l-1.77 1.77M7.23 16.77l-1.77 1.77M18.54 18.54l-1.77-1.77M7.23 7.23 5.46 5.46" />
    <circle cx="12" cy="12" r="6.5" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const MinusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const RefreshIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
    <path d="M19.5 4v4h-4" />
  </Icon>
);

export const PlayIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
  </Icon>
);

export const PauseIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
  </Icon>
);

export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
  </Icon>
);

export const ChevronRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </Icon>
);

export const HomeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5" />
  </Icon>
);

export const InfoIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.75v.01" strokeWidth={2.25} />
  </Icon>
);

export const LightbulbIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 17.5h6M10 20.5h4" />
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
  </Icon>
);

export const WarningIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9.5v4.5M12 17v.01" strokeWidth={2.25} />
  </Icon>
);

export const ErrorIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3Z" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </Icon>
);

export const SunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4M18.7 18.7l-1.4-1.4M6.7 6.7 5.3 5.3" />
  </Icon>
);

export const MoonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Icon>
);

/* ───────── Module (Schaltzeichen nach CEI EN 60617) ───────── */

/** Ohmsches Gesetz: Widerstand (Rechteck) mit Spannungspfeil */
export const OhmIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 14h4M17.5 14h4" />
    <rect x="6.5" y="11" width="11" height="6" rx="0.5" />
    <path d="M6.5 6.5h11M15 4.5l2.5 2-2.5 2" />
  </Icon>
);

/** Reihenschaltung: zwei Widerstände hintereinander */
export const SeriesIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 12h2M10.5 12h3M20.5 12h2" />
    <rect x="3.5" y="9.5" width="7" height="5" rx="0.5" />
    <rect x="13.5" y="9.5" width="7" height="5" rx="0.5" />
  </Icon>
);

/** Parallelschaltung: zwei Widerstände zwischen zwei Schienen */
export const ParallelIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 12h3M19 12h3M5 6.5v11M19 6.5v11M5 6.5h3.5M15.5 6.5H19M5 17.5h3.5M15.5 17.5H19" />
    <rect x="8.5" y="4.5" width="7" height="4" rx="0.5" />
    <rect x="8.5" y="15.5" width="7" height="4" rx="0.5" />
  </Icon>
);

/** Gemischte Schaltung: Reihe + Parallel */
export const MixedIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 12h1M8 12h2M10 7v10M10 7h1.5M10 17h1.5M18.5 7H20M18.5 17H20M20 7v10M20 12h2.5" />
    <rect x="2.5" y="10" width="5.5" height="4" rx="0.5" />
    <rect x="11.5" y="5" width="7" height="4" rx="0.5" />
    <rect x="11.5" y="15" width="7" height="4" rx="0.5" />
  </Icon>
);

/** Messtechnik: Multimeter mit Anzeige und Drehschalter */
export const MeterIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="2.5" width="14" height="19" rx="2.5" />
    <rect x="7.5" y="5" width="9" height="4.5" rx="1" />
    <circle cx="12" cy="14.5" r="2.75" />
    <path d="M12 14.5l1.5-1.5M9 19.25h.01M15 19.25h.01" />
  </Icon>
);

/** Breadboard: Steckbrett mit Lochraster */
export const BreadboardIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
    <path d="M2.5 12h19" />
    <path
      d="M6 7.5h.01M9 7.5h.01M12 7.5h.01M15 7.5h.01M18 7.5h.01M6 16.5h.01M9 16.5h.01M12 16.5h.01M15 16.5h.01M18 16.5h.01"
      strokeWidth={2.25}
    />
  </Icon>
);

/** LED: Diodendreieck mit Strich und zwei Lichtpfeilen */
export const LedIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 13h5M15 13h7M7 8.5v9l8-4.5-8-4.5ZM15 8.5v9" />
    <path d="M13 6.5l3-3M16 3.5h-2M16 3.5v2M16.5 8l3-3M19.5 5h-2M19.5 5v2" />
  </Icon>
);

/** Kondensator: zwei Platten */
export const CapacitorIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 12h8M14 12h8M10 5.5v13M14 5.5v13" strokeWidth={2} />
  </Icon>
);

/** Spule: Halbkreisbögen nach CEI EN 60617 */
export const InductorIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 14h3M19.5 14h3" />
    <path d="M4.5 14a2.5 2.5 0 0 1 5 0 2.5 2.5 0 0 1 5 0 2.5 2.5 0 0 1 5 0" />
  </Icon>
);

/** Transformator: zwei Wicklungen mit Kern */
export const TransformerIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 3v2.5M7 18.5V21M17 3v2.5M17 18.5V21" />
    <path d="M7 5.5a2.17 2.17 0 0 1 0 4.33 2.17 2.17 0 0 1 0 4.34 2.17 2.17 0 0 1 0 4.33" />
    <path d="M17 5.5a2.17 2.17 0 0 0 0 4.33 2.17 2.17 0 0 0 0 4.34 2.17 2.17 0 0 0 0 4.33" />
    <path d="M11 4.5v15M13 4.5v15" />
  </Icon>
);

/** Magnetfeld: Hufeisenmagnet */
export const MagnetIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 3v9a7 7 0 0 0 14 0V3" />
    <path d="M5 3h4v9a3 3 0 0 0 6 0V3h4" />
    <path d="M5 7h4M15 7h4" />
  </Icon>
);

/** Schwingkreis: Sinusschwingung */
export const ResonanceIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 12h20" strokeWidth={1} opacity={0.5} />
    <path d="M2 12c1.5-6 3.5-6 5 0s3.5 6 5 0 3.5-6 5 0 3.5 6 5 0" />
  </Icon>
);

/** Teilen: Kasten mit Pfeil nach oben */
export const ShareIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5v11M8 7.5l4-4 4 4" />
    <path d="M8.5 10.5H6.5v9.5h11v-9.5h-2" />
  </Icon>
);

/** Präsentationsmodus: Bildschirm auf Ständer */
export const PresentationIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="4.5" width="17" height="11" rx="1.5" />
    <path d="M12 15.5v4M8.5 20h7" />
  </Icon>
);

/** Glossar: aufgeschlagenes Buch */
export const BookIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 6.5c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z" />
    <path d="M12 6.5V19.5" />
  </Icon>
);
