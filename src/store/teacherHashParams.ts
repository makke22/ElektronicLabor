/**
 * Lehrercode: Parameter für den Prüfwert (PBKDF2-SHA-256). Wird beim Bauen (vite.config.ts, Node)
 * und in der App (Web Crypto) gleich verwendet. Der Code selbst steht nirgends im Repo oder in der App;
 * er kommt beim Veröffentlichen aus dem GitHub-Secret `LEHRERCODE`.
 */
export const TEACHER_SALT = 'elektrolab-lehrercode-v1';
export const TEACHER_ITERATIONS = 200_000;
export const TEACHER_HASH_BYTES = 32;

/** Groß-/Kleinschreibung und Leerzeichen am Rand spielen keine Rolle */
export const normalizeTeacherCode = (code: string) => code.trim().toLowerCase();
