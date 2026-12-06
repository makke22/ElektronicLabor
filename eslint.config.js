import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'dev-dist', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // U+202F (schmales geschütztes Leerzeichen vor Einheiten) ist in Texten gewollt
      'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true, skipJSXText: true }],
    },
  },
  {
    files: ['scripts/**/*.{js,mjs}', '.claude/**/*.mjs', '*.config.{js,ts}', 'e2e/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // Schichtgrenze: die Engine ist UI-frei (ADR 0001)
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'framer-motion', 'zustand', 'katex', 'uplot'],
              message: 'Die Engine darf keine UI-Bibliotheken importieren.',
            },
            {
              group: [
                '**/ui/**',
                '**/app/**',
                '**/modules/**',
                '**/circuit-view/**',
                '**/charts/**',
                '**/store/**',
                '**/content/**',
              ],
              message: 'Die Engine darf nur aus src/engine importieren.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'localStorage'],
    },
  },
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/app/**', '**/modules/**'], message: 'ui darf nicht von app/modules abhängen.' },
          ],
        },
      ],
    },
  },
  prettier,
);
