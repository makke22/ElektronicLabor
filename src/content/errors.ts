/** Freundliche Texte zu Simulationsereignissen (Ursache + nächster Schritt). */
import { formatQuantity } from '../engine';
import type { SimEvent } from '../engine';
import type { ErrorTexts } from './types';

/** Grundtexte, die Module bei Bedarf überschreiben */
export const BASE_ERRORS: ErrorTexts = {
  'short-circuit':
    'Kurzschluss! Zwischen Plus und Minus liegt fast kein Widerstand. Darum fließt ein riesiger Strom ({current}). ' +
    'Such die Verbindung, die direkt von Plus nach Minus führt, und entferne sie.',
  'fuse-blown':
    'Die Sicherung ist durchgebrannt. Durch sie floss mehr Strom als erlaubt ({current}). ' +
    'Such zuerst die Ursache – meist ein Kurzschluss oder ein falsch gestecktes Messgerät. Dann ersetz die Sicherung durch eine gleiche (in der Simulation: zurücksetzen).',
  'floating-node':
    'Ein Teil der Schaltung hängt in der Luft: Er hat keine Verbindung zur Quelle. ' +
    'Prüf, ob alle Drahtbrücken stecken und der Stromkreis geschlossen ist.',
  singular:
    'Diese Schaltung kann ich nicht berechnen. Vermutlich sind zwei Quellen direkt parallel oder es fehlt eine Verbindung. ' +
    'Setz die Schaltung zurück und ändere einen Schritt nach dem anderen.',
  'meter-overload':
    'Das Display zeigt **OL** (Overload): Der Messwert ist größer als der Messbereich. ' +
    'Stell einen größeren Bereich ein. Tipp: Beginn immer mit dem größten Bereich und schalte dann herunter.',
  'ohm-under-voltage':
    'Achtung: Am Bauteil liegt eine Spannung ({voltage}). Das Ohmmeter misst nur in spannungsfreien Schaltungen richtig. ' +
    'Schalte die Quelle aus oder nimm das Bauteil heraus. Dann miss noch einmal.',
  'ammeter-parallel':
    'Das Amperemeter hat fast keinen Widerstand. Parallel geschaltet entsteht ein Kurzschluss – darum ist die Sicherung durchgebrannt. ' +
    'Setz es in Reihe: Drahtbrücke ziehen, Messgerät in die Lücke.',
  'led-burnt':
    'Die LED ist durchgebrannt. Durch sie floss zu viel Strom ({current}) – erlaubt sind höchstens 30\u202fmA. ' +
    'Eine LED braucht immer einen Vorwiderstand, der den Strom begrenzt. Setz eine neue LED ein und nimm einen größeren Vorwiderstand.',
  'no-convergence':
    'Diese Schaltung kann ich gerade nicht genau berechnen. Dreh einen Wert ein kleines Stück weiter und versuch es noch einmal.',
};

/**
 * Text zu einem Ereignis mit eingesetzten Werten, z. B. `{current}` → „2,5 A“.
 */
export function eventMessage(event: SimEvent, texts: ErrorTexts = BASE_ERRORS): string {
  let text = texts[event.type];
  if ('current' in event) {
    const i = Math.abs(event.current);
    // Bei Kurzschluss rechnet die Engine mit 1 µΩ – Megaampere wären verwirrend
    const shown = i >= 1000 ? `über ${formatQuantity(1000, 'A')}` : formatQuantity(i, 'A');
    text = text.replace(/\{current\}/g, shown);
  }
  if ('voltage' in event) text = text.replace(/\{voltage\}/g, formatQuantity(Math.abs(event.voltage), 'V'));
  return text;
}
