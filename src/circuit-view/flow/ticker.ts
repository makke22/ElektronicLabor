/**
 * Gemeinsamer Animationstakt: EIN requestAnimationFrame-Loop für alle Stromfluss-Ebenen (ADR 0006).
 * Der Loop läuft nur, solange mindestens ein Abonnent aktiv ist.
 */
export type TickHandler = (dtSeconds: number) => void;

const handlers = new Set<TickHandler>();
let frame = 0;
let last = 0;

function loop(now: number): void {
  // große Sprünge (z. B. nach Tab-Wechsel) begrenzen
  const dt = last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const h of handlers) h(dt);
  frame = handlers.size > 0 ? requestAnimationFrame(loop) : 0;
  if (frame === 0) last = 0;
}

/** meldet einen Handler an; Rückgabe meldet ihn wieder ab */
export function subscribeTick(handler: TickHandler): () => void {
  handlers.add(handler);
  if (frame === 0 && typeof requestAnimationFrame === 'function') {
    last = 0;
    frame = requestAnimationFrame(loop);
  }
  return () => {
    handlers.delete(handler);
    if (handlers.size === 0 && frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  };
}

/** Anzahl aktiver Abonnenten (für Tests) */
export function activeTickHandlers(): number {
  return handlers.size;
}
