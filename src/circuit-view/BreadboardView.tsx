import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { formatQuantity, type NodeId } from '../engine';
import {
  ALL_HOLES,
  BB_COLS,
  BB_SIZE,
  holeAt,
  holesOfStrip,
  stripOf,
  type Board,
  type BoardPart,
  type HoleId,
} from './breadboard';
import { BAND_CSS, colorBands } from './colorCode';
import { boardPartDescription, boardPartLabel, partName } from './boardText';
import styles from './BreadboardView.module.css';

export interface BreadboardViewProps {
  board: Board;
  /** Titel für Screenreader */
  label: string;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** zusätzlich hervorgehobene Kontaktreihen (z. B. der Knoten eines gewählten Schaltplan-Bauteils) */
  highlight?: readonly NodeId[];
  className?: string | undefined;
}

const BAT = { x: -88, y: 48, w: 56, h: 96 };
const VIEW = { x: BAT.x - 16, y: BB_SIZE.y, w: BB_SIZE.width - BAT.x + 16, h: BB_SIZE.height };
/** kleinste Breite: darunter scrollt das Brett seitlich (Bauteile bleiben gut antippbar) */
const MIN_WIDTH = 480;

const RED_LEAD = `M ${BAT.x + BAT.w / 2} ${BAT.y} C ${BAT.x + BAT.w / 2} ${BAT.y - 40}, 0 ${holeAt('tp1').y}, ${holeAt('tp1').x} ${holeAt('tp1').y}`;
const BLACK_LEAD = `M ${BAT.x + BAT.w / 2 + 12} ${BAT.y} C ${BAT.x + BAT.w / 2 + 12} ${BAT.y - 16}, 8 ${holeAt('tm1').y}, ${holeAt('tm1').x} ${holeAt('tm1').y}`;

const HOLES_PATH = ALL_HOLES.map((h) => {
  const p = holeAt(h);
  return `M${p.x - 4} ${p.y - 4}h8v8h-8z`;
}).join('');

/** Loch unter einem Punkt (Toleranz eine halbe Rasterweite) */
function nearestHole(x: number, y: number): HoleId | null {
  let best: HoleId | null = null;
  let dist = 12;
  for (const h of ALL_HOLES) {
    const p = holeAt(h);
    const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y));
    if (d < dist) {
      dist = d;
      best = h;
    }
  }
  return best;
}

/**
 * Unveränderliche Brett-Ebene: Brett, Schienen, Beschriftung, 224 Löcher, Batterieleitungen.
 * Eigene memo-Komponente – beim Ändern eines Werts wird sie nicht neu abgeglichen (Frame-Budget).
 */
const BoardBase = memo(function BoardBase({ onTapHole }: { onTapHole: (strip: NodeId) => void }) {
  const onPointerDown = (e: PointerEvent<SVGPathElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const hole = nearestHole(p.x, p.y);
    if (hole) onTapHole(stripOf(hole));
  };
  return (
    <g aria-hidden="true">
      <rect className={styles.board} x={0} y={0} width={BB_SIZE.width} height={BB_SIZE.height} rx={12} />
      {/* Mittelsteg */}
      <rect className={styles.gap} x={8} y={210} width={BB_SIZE.width - 16} height={12} rx={4} />
      {(
        [
          ['tp', 12, 'plus'],
          ['tm', 60, 'minus'],
          ['bp', 372, 'plus'],
          ['bm', 420, 'minus'],
        ] as const
      ).map(([id, y, pol]) => (
        <g key={id}>
          <line
            className={pol === 'plus' ? styles.railPlus : styles.railMinus}
            x1={24}
            x2={BB_SIZE.width - 24}
            y1={y}
            y2={y}
          />
          <text className={styles.railText} x={10} y={holeAt(`${id}1` as HoleId).y + 5}>
            {pol === 'plus' ? '+' : '−'}
          </text>
        </g>
      ))}
      {Array.from({ length: BB_COLS }, (_, k) => k + 1)
        .filter((c) => c === 1 || c % 5 === 0)
        .map((c) => (
          <text key={c} className={styles.axis} x={holeAt(`a${c}` as HoleId).x} y={80} textAnchor="middle">
            {c}
          </text>
        ))}
      {(['a', 'e', 'f', 'j'] as const).map((r) => (
        <text key={r} className={styles.axis} x={20} y={holeAt(`${r}1` as HoleId).y + 4} textAnchor="middle">
          {r}
        </text>
      ))}
      {/* alle 224 Löcher als ein einziger Pfad: wenig DOM, billiges Layout (Frame-Budget) */}
      <path className={styles.hole} d={HOLES_PATH} onPointerDown={onPointerDown} />
      {/* Batterieleitungen mit hellem Saum (sichtbar auch auf dunklem Hintergrund) */}
      <path className={styles.leadHalo} d={RED_LEAD} />
      <path className={styles.leadHalo} d={BLACK_LEAD} />
      <path className={styles.leadRed} d={RED_LEAD} />
      <path className={styles.leadBlack} d={BLACK_LEAD} />
    </g>
  );
});

/**
 * Steckbrett-Ansicht: Löcher, Schienen, Bauteile mit Farbringen und Drahtbrücken.
 * Bauteile sind per Tastatur auswählbar; ein Tipp auf ein Loch zeigt dessen Kontaktreihe
 * (reine Zeiger-Hilfe – die Kontaktreihen des gewählten Bauteils werden ohnehin hervorgehoben).
 */
export const BreadboardView = memo(function BreadboardView({
  board,
  label,
  selectedId = null,
  onSelect,
  highlight = [],
  className,
}: BreadboardViewProps) {
  const titleId = useId();
  const descId = useId();
  const [tapped, setTapped] = useState<NodeId | null>(null);
  const onTapHole = useCallback((s: NodeId) => setTapped((t) => (t === s ? null : s)), []);
  // neuer Aufbau: angetippte Kontaktreihe ausblenden (Zustand beim Rendern zurücksetzen, React-Muster)
  const [tappedOn, setTappedOn] = useState(board);
  if (tappedOn !== board) {
    setTappedOn(board);
    setTapped(null);
  }
  const tappedStrip = tapped;

  const selected = board.parts.find((p) => p.id === selectedId);
  const lit = useMemo(() => {
    const s = new Set<NodeId>(highlight);
    if (selected) for (const h of selected.pins) s.add(stripOf(h));
    if (tappedStrip) s.add(tappedStrip);
    return s;
  }, [highlight, selected, tappedStrip]);

  const key = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(id);
    }
  };

  // Ist das Brett breiter als sein Platz, scrollt es seitlich – dann per Tastatur erreichbar und angesagt
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    if (typeof ResizeObserver !== 'function') {
      update();
      return;
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className={className ? `${styles.root} ${className}` : styles.root}
      tabIndex={scrollable ? 0 : undefined}
      role={scrollable ? 'region' : undefined}
      aria-label={scrollable ? `${label} – seitlich verschiebbar` : undefined}
    >
      <svg
        className={styles.svg}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        style={{ minWidth: `calc(${MIN_WIDTH}px * var(--font-scale))` }}
        role="group"
        aria-labelledby={titleId}
      >
        <title id={titleId}>{label}</title>
        <BoardBase onTapHole={onTapHole} />
        {/* hervorgehobene Kontaktreihen über den Löchern (lassen Tipps durch) */}
        <g aria-hidden="true">
          {[...lit].map((strip) => {
            const hs = holesOfStrip(strip).map(holeAt);
            if (!hs.length) return null;
            const xs = hs.map((p) => p.x);
            const ys = hs.map((p) => p.y);
            return (
              <rect
                key={strip}
                className={styles.strip}
                x={Math.min(...xs) - 10}
                y={Math.min(...ys) - 10}
                width={Math.max(...xs) - Math.min(...xs) + 20}
                height={Math.max(...ys) - Math.min(...ys) + 20}
                rx={8}
              />
            );
          })}
        </g>
        <g
          role="img"
          aria-label={`Batterie ${formatQuantity(board.U, 'V', { spoken: true })}, Plus an der Plusschiene, Minus an der Minusschiene`}
        >
          <rect className={styles.battery} x={BAT.x} y={BAT.y} width={BAT.w} height={BAT.h} rx={6} />
          <rect
            className={styles.batteryCap}
            x={BAT.x + BAT.w / 2 - 6}
            y={BAT.y - 6}
            width={24}
            height={6}
            rx={2}
          />
          <text className={styles.batteryText} x={BAT.x + BAT.w / 2} y={BAT.y + 56} textAnchor="middle">
            {formatQuantity(board.U, 'V')}
          </text>
          <text className={styles.batteryText} x={BAT.x + BAT.w / 2} y={BAT.y + 24} textAnchor="middle">
            +
          </text>
        </g>

        {board.parts.map((p) => {
          const isSel = p.id === selectedId;
          return (
            <g
              key={p.id}
              className={styles.part}
              data-id={p.id}
              data-selected={isSel || undefined}
              role={onSelect ? 'button' : 'img'}
              tabIndex={onSelect ? 0 : undefined}
              aria-pressed={onSelect ? isSel : undefined}
              aria-label={boardPartLabel(p)}
              aria-describedby={`${descId}-${p.id}`}
              onClick={onSelect ? () => onSelect(p.id) : undefined}
              onKeyDown={onSelect ? key(p.id) : undefined}
            >
              <desc id={`${descId}-${p.id}`}>{boardPartDescription(p)}</desc>
              {p.kind === 'resistor' ? <ResistorArt part={p} /> : <JumperArt part={p} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
});

function ResistorArt({ part }: { part: Extract<BoardPart, { kind: 'resistor' }> }) {
  const [a, b] = part.pins.map(holeAt) as [{ x: number; y: number }, { x: number; y: number }];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const L = Math.min(52, d - 10);
  const T = 16;
  const bands = colorBands(part.R);
  const pos = [0.22, 0.36, 0.5, 0.8];
  // Name über dem Körper; bei senkrechtem Bauteil rechts daneben (nicht auf einem Loch)
  const vertical = Math.abs(Math.abs(angle) - 90) < 1;
  return (
    <g transform={`translate(${a.x} ${a.y}) rotate(${angle})`}>
      {/* Trefferfläche ≥ 44 px auch beim kleinsten Maßstab (≈ 0,86) */}
      <rect className={styles.hit} x={-10} y={-26} width={d + 20} height={52} rx={8} />
      <rect className={styles.focus} x={-12} y={-T - 6} width={d + 24} height={T * 2 + 12} rx={10} />
      <rect className={styles.mark} x={-6} y={-T} width={d + 12} height={T * 2} rx={6} />
      <line className={styles.leg} x1={0} y1={0} x2={d} y2={0} />
      <circle className={styles.pin} r={3} />
      <circle className={styles.pin} cx={d} r={3} />
      <rect className={styles.body} x={(d - L) / 2} y={-T / 2} width={L} height={T} rx={T / 2} />
      {bands.map((band, k) => (
        <rect
          key={k}
          x={(d - L) / 2 + L * pos[k]! - 2.5}
          y={-T / 2}
          width={5}
          height={T}
          fill={BAND_CSS[band.name]}
          className={styles.band}
        />
      ))}
      {vertical ? (
        <text
          className={styles.partLabel}
          transform={`translate(${d / 2} 0) rotate(${-angle}) translate(${T / 2 + 8} 5)`}
        >
          {partName(part.id)}
        </text>
      ) : (
        <text
          className={styles.partLabel}
          x={d / 2}
          y={-T / 2 - 10}
          textAnchor="middle"
          transform={angle === 0 ? undefined : `rotate(${-angle} ${d / 2} ${-T / 2 - 10})`}
        >
          {partName(part.id)}
        </text>
      )}
    </g>
  );
}

function JumperArt({ part }: { part: Extract<BoardPart, { kind: 'jumper' }> }) {
  const [a, b] = part.pins.map(holeAt) as [{ x: number; y: number }, { x: number; y: number }];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  // leicht gebogen, damit man die Brücke vom Raster unterscheidet
  const bend = a.x === b.x ? 14 : 0;
  const path = `M ${a.x} ${a.y} Q ${mx + bend} ${my} ${b.x} ${b.y}`;
  const cls = part.color === 'red' ? styles.jRed : part.color === 'blue' ? styles.jBlue : styles.jBlack;
  return (
    <g className={cls}>
      {/* Trefferfläche: Rechteck um die Brücke, mindestens 52 Einheiten breit (≥ 44 px bei Maßstab 0,86) */}
      <rect
        className={styles.hit}
        x={Math.min(a.x, b.x, mx + bend) - 26}
        y={Math.min(a.y, b.y) - 10}
        width={Math.abs(a.x - b.x) + Math.abs(bend) + 52}
        height={Math.max(Math.abs(a.y - b.y) + 20, 52)}
        rx={8}
      />
      <path className={styles.focusPath} d={path} />
      <path className={styles.markPath} d={path} />
      <path className={styles.jumper} d={path} />
      <circle className={styles.pin} cx={a.x} cy={a.y} r={3.5} />
      <circle className={styles.pin} cx={b.x} cy={b.y} r={3.5} />
    </g>
  );
}
