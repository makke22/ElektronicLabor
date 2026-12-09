/**
 * Bildschirm eines Zweikanal-Oszilloskops (Canvas, DPR ≤ 2): 10 × 8 Teile, Kanal 1 durchgezogen,
 * Kanal 2 gestrichelt, Nullinie beider Kanäle markiert. Getriggert wird auf die steigende Flanke
 * von Kanal 1; der Triggerzeitpunkt t = 0 liegt einen Teil rechts vom Rand.
 * Der Cursor ist ein Overlay (kein Neuzeichnen beim Verschieben). Bei sehr vielen Perioden auf dem
 * Schirm wird die Hüllkurve (Min/Max je Pixelspalte) als Band gezeichnet statt eines Zickzacks.
 * Die Darstellung ist ein Bild (role="img"); die Werte gibt es zusätzlich als Tabelle.
 */
import { useEffect, useRef } from 'react';
import { readChartTheme, subscribeThemeChange } from './theme';
import { MAX_PIXEL_RATIO } from './dpr';
import styles from './Oscilloscope.module.css';

export const DIV_X = 10;
export const DIV_Y = 8;
/** Triggerpunkt in Teilen vom linken Rand */
export const TRIGGER_DIV = 1;
/** Nullinie in Teilen über dem unteren Rand */
export const ZERO_DIV = 1;

export interface ScopeChannel {
  name: string;
  /** Volt je Teil */
  vPerDiv: number;
  /** Spannung zur Zeit t (t = 0: Trigger) */
  at: (t: number) => number;
}

export interface OscilloscopeProps {
  /** Sekunden je Teil */
  tPerDiv: number;
  /** Perioden auf dem Schirm (ab etwa 60: Hüllkurve statt Linie) */
  periods: number;
  channels: readonly [ScopeChannel, ScopeChannel];
  /** Cursorzeit in s relativ zum Trigger (ohne: kein Cursor) */
  cursor?: number | undefined;
  label: string;
  /** Canvas für den PNG-Export */
  onCanvas?: (el: HTMLCanvasElement | null) => void;
  /** Nullinie in Teilen über dem unteren Rand (Standard ZERO_DIV; 4 = Mitte, für Wechselspannung) */
  zeroDiv?: number;
}

const SAMPLES = 600;
/** ab so vielen Perioden auf dem Schirm wird die Hüllkurve gezeichnet */
const ENVELOPE_PERIODS = 60;
/** Stützstellen je Pixelspalte für die Hüllkurve */
const ENVELOPE_SUB = 8;

export function Oscilloscope({
  tPerDiv,
  periods,
  channels,
  cursor,
  label,
  onCanvas,
  zeroDiv = ZERO_DIV,
}: OscilloscopeProps) {
  const own = useRef<HTMLCanvasElement | null>(null);
  // Farben aus den Tokens zwischenspeichern (getComputedStyle nur beim Einhängen und Themewechsel)
  const colors = useRef<{ theme: ReturnType<typeof readChartTheme>; c1: string; bg: string } | null>(null);
  const drawRef = useRef<() => void>(() => {});

  // Größe und Theme beobachten: nur beim Einhängen, damit eine Wertänderung nur einmal zeichnet
  useEffect(() => {
    const canvas = own.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => drawRef.current());
    ro.observe(canvas);
    const unsubscribe = subscribeThemeChange(() => {
      colors.current = null;
      drawRef.current();
    });
    return () => {
      ro.disconnect();
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const canvas = own.current;
    if (!canvas) return;
    const draw = () => {
      const cssW = canvas.clientWidth;
      const cssH = (cssW * DIV_Y) / DIV_X;
      if (cssW === 0) return;
      const dpr = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      // Puffer nur bei geänderter Größe neu anlegen
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (!colors.current) {
        const theme = readChartTheme(canvas);
        const cs = getComputedStyle(canvas);
        const tok = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb;
        colors.current = {
          theme,
          c1: tok('--color-label', theme.colors.label),
          bg: tok('--color-grouped-bg-tertiary', theme.surface),
        };
      }
      const { theme, c1, bg } = colors.current;
      const c2 = theme.colors.voltage;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Hintergrund mitzeichnen, damit das PNG nicht durchsichtig ist
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);
      const dx = cssW / DIV_X;
      const dy = cssH / DIV_Y;
      // Raster mit Feinteilung auf den Mittelachsen
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= DIV_X; k++) {
        ctx.moveTo(Math.round(k * dx) + 0.5, 0);
        ctx.lineTo(Math.round(k * dx) + 0.5, cssH);
      }
      for (let k = 0; k <= DIV_Y; k++) {
        ctx.moveTo(0, Math.round(k * dy) + 0.5);
        ctx.lineTo(cssW, Math.round(k * dy) + 0.5);
      }
      for (let k = 0; k <= DIV_X * 5; k++) {
        const x = Math.round((k * dx) / 5) + 0.5;
        ctx.moveTo(x, cssH / 2 - 3);
        ctx.lineTo(x, cssH / 2 + 3);
      }
      for (let k = 0; k <= DIV_Y * 5; k++) {
        const y = Math.round((k * dy) / 5) + 0.5;
        ctx.moveTo(cssW / 2 - 3, y);
        ctx.lineTo(cssW / 2 + 3, y);
      }
      ctx.stroke();

      const yOf = (u: number, ch: ScopeChannel) => cssH - (zeroDiv + u / ch.vPerDiv) * dy;
      const tOf = (x: number) => (x / dx - TRIGGER_DIV) * tPerDiv;
      // Nullinie beider Kanäle (gleiche Lage): Marke „1/2▸“ am linken Rand
      ctx.font = `600 ${theme.fontSize}px ${theme.fontFamily}`;
      ctx.textBaseline = 'middle';
      const y0 = yOf(0, channels[0]);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(0, y0 - 6);
      ctx.lineTo(8, y0);
      ctx.lineTo(0, y0 + 6);
      ctx.fill();
      ctx.fillText('1/2', 11, y0 - theme.fontSize * 0.8);
      // Kurven (Kanal 2 gestrichelt), außerhalb des Schirms abgeschnitten
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cssW, cssH);
      ctx.clip();
      const envelope = periods > ENVELOPE_PERIODS;
      channels.forEach((ch, k) => {
        const color = k === 0 ? c1 : c2;
        if (envelope) {
          // Band zwischen Minimum und Maximum je 2-px-Spalte; Kanal 2 halb durchsichtig
          ctx.fillStyle = color;
          ctx.globalAlpha = k === 0 ? 1 : 0.6;
          for (let x = 0; x < cssW; x += 2) {
            let lo = Infinity;
            let hi = -Infinity;
            for (let j = 0; j <= ENVELOPE_SUB; j++) {
              const y = yOf(ch.at(tOf(x + (2 * j) / ENVELOPE_SUB)), ch);
              lo = Math.min(lo, y);
              hi = Math.max(hi, y);
            }
            ctx.fillRect(x, lo - 1, 2, hi - lo + 2);
          }
          ctx.globalAlpha = 1;
          return;
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash(k === 0 ? [] : [7, 4]);
        ctx.beginPath();
        for (let j = 0; j <= SAMPLES; j++) {
          const x = (j / SAMPLES) * cssW;
          const y = yOf(ch.at(tOf(x)), ch);
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
      // Triggermarke oben
      const xt = TRIGGER_DIV * dx;
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(xt - 6, 0);
      ctx.lineTo(xt + 6, 0);
      ctx.lineTo(xt, 8);
      ctx.fill();
    };
    drawRef.current = draw;
    draw();
  }, [tPerDiv, periods, channels, zeroDiv]);

  const cursorPct = cursor === undefined ? null : ((cursor / tPerDiv + TRIGGER_DIV) / DIV_X) * 100;
  return (
    <div className={styles.wrap}>
      <canvas
        ref={(el) => {
          own.current = el;
          onCanvas?.(el);
        }}
        className={styles.screen}
        role="img"
        aria-label={label}
      />
      {cursorPct !== null && (
        <span className={styles.cursor} style={{ left: `${cursorPct}%` }} aria-hidden="true" />
      )}
    </div>
  );
}
