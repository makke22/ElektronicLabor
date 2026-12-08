/**
 * Bildschirm eines Zweikanal-Oszilloskops (Canvas, DPR ≤ 2): 10 × 8 Teile, Kanal 1 durchgezogen,
 * Kanal 2 gestrichelt, Nullinie beider Kanäle markiert, senkrechter Cursor. Getriggert wird auf
 * die steigende Flanke von Kanal 1; der Triggerzeitpunkt t = 0 liegt einen Teil rechts vom Rand.
 * Die Darstellung ist ein Bild (role="img"); die Werte gibt es zusätzlich als Tabelle.
 */
import { useEffect, useRef } from 'react';
import { readChartTheme } from '../../charts/theme';
import { MAX_PIXEL_RATIO } from '../../charts/dpr';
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
  channels: readonly [ScopeChannel, ScopeChannel];
  /** Cursorzeit in s relativ zum Trigger */
  cursor: number;
  label: string;
  /** Canvas für den PNG-Export */
  onCanvas?: (el: HTMLCanvasElement | null) => void;
}

const SAMPLES = 600;

export function Oscilloscope({ tPerDiv, channels, cursor, label, onCanvas }: OscilloscopeProps) {
  const own = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = own.current;
    if (!canvas) return;
    const draw = () => {
      const cssW = canvas.clientWidth;
      const cssH = (cssW * DIV_Y) / DIV_X;
      if (cssW === 0) return;
      const dpr = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.height = `${cssH}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const theme = readChartTheme(canvas);
      const cs = getComputedStyle(canvas);
      const tok = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb;
      const c1 = tok('--color-label', theme.colors.label);
      const c2 = theme.colors.voltage;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Hintergrund mitzeichnen, damit das PNG nicht durchsichtig ist
      ctx.fillStyle = tok('--color-grouped-bg-tertiary', theme.surface);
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

      const yOf = (u: number, ch: ScopeChannel) => cssH - (ZERO_DIV + u / ch.vPerDiv) * dy;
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
      channels.forEach((ch, k) => {
        ctx.strokeStyle = k === 0 ? c1 : c2;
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
      // Triggermarke oben und Cursor
      const xt = TRIGGER_DIV * dx;
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(xt - 6, 0);
      ctx.lineTo(xt + 6, 0);
      ctx.lineTo(xt, 8);
      ctx.fill();
      const xc = (cursor / tPerDiv + TRIGGER_DIV) * dx;
      ctx.strokeStyle = tok('--color-orange-fg', theme.colors.current);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(xc, 0);
      ctx.lineTo(xc, cssH);
      ctx.stroke();
      ctx.restore();
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [tPerDiv, channels, cursor]);

  return (
    <canvas
      ref={(el) => {
        own.current = el;
        onCanvas?.(el);
      }}
      className={styles.screen}
      role="img"
      aria-label={label}
    />
  );
}
