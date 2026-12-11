import { useSettings } from './settings';
import {
  normalizeTeacherCode,
  TEACHER_HASH_BYTES,
  TEACHER_ITERATIONS,
  TEACHER_SALT,
} from './teacherHashParams';

/** Prüfwert aus dem Build; leer, wenn kein Lehrercode eingerichtet ist (dann ohne Code wie bisher) */
export const TEACHER_HASH: string = import.meta.env.VITE_TEACHER_HASH ?? '';

const hex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Prüfwert eines eingegebenen Codes (Web Crypto, dauert auf dem iPad etwa 0,1 s) */
export async function hashTeacherCode(code: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(normalizeTeacherCode(code)), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(TEACHER_SALT), iterations: TEACHER_ITERATIONS },
    key,
    TEACHER_HASH_BYTES * 8,
  );
  return hex(bits);
}

/** Lehrermodus auf diesem Gerät freigeschaltet? (ohne eingerichteten Code immer) */
export function isTeacherUnlocked(key: string, hash: string = TEACHER_HASH): boolean {
  return hash === '' || key === hash;
}

/** Lehrermodus wirklich aktiv: eingeschaltet und (falls ein Code eingerichtet ist) freigeschaltet */
export function useTeacherMode(): boolean {
  return useSettings((s) => s.teacher && isTeacherUnlocked(s.teacherKey));
}
