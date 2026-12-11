/**
 * Verpackter Aufgaben-Link (`?a=…`): Vorlage, Seed und Sperre in einem Teil der Adresse.
 * Kein Schutz gegen Fachleute (ohne Server unmöglich), aber wer die Adresse bearbeitet, entfernt die
 * Sperre nicht mehr einfach: Jede Änderung macht die Prüfsumme ungültig.
 */

export interface TaskToken {
  t: string;
  seed: number;
  lock: boolean;
}

const SALT = 'elektrolab-aufgabe-v1';

/** FNV-1a, 32 Bit */
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Schlüsselstrom (xorshift32), damit der Inhalt nicht im Klartext lesbar ist */
function keystream(length: number, seed: number): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed || 0x9e3779b9;
  for (let i = 0; i < length; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    out[i] = x & 0xff;
  }
  return out;
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

const KEY = fnv1a(SALT);

export function encodeTaskToken({ t, seed, lock }: TaskToken): string {
  const payload = `${t}|${seed}|${lock ? 1 : 0}`;
  const sum = fnv1a(SALT + payload);
  const data = new TextEncoder().encode(payload);
  const bytes = new Uint8Array(4 + data.length);
  bytes.set([sum >>> 24, (sum >>> 16) & 0xff, (sum >>> 8) & 0xff, sum & 0xff], 0);
  bytes.set(data, 4);
  const ks = keystream(bytes.length, KEY);
  return toBase64Url(bytes.map((b, i) => b ^ (ks[i] ?? 0)));
}

/** `null`, wenn der Text kein gültiger (unveränderter) Aufgaben-Link ist */
export function decodeTaskToken(text: string): TaskToken | null {
  const raw = fromBase64Url(text);
  if (!raw || raw.length < 9) return null;
  const ks = keystream(raw.length, KEY);
  const bytes = raw.map((b, i) => b ^ (ks[i] ?? 0));
  const sum =
    (((bytes[0] ?? 0) << 24) | ((bytes[1] ?? 0) << 16) | ((bytes[2] ?? 0) << 8) | (bytes[3] ?? 0)) >>> 0;
  let payload: string;
  try {
    payload = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(4));
  } catch {
    return null;
  }
  if (fnv1a(SALT + payload) !== sum) return null;
  const m = /^([a-z0-9-]+)\|(\d{1,9})\|([01])$/.exec(payload);
  if (!m) return null;
  return { t: m[1] ?? '', seed: Number(m[2]), lock: m[3] === '1' };
}
