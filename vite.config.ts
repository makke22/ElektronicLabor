/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { pbkdf2Sync } from 'node:crypto';
import {
  normalizeTeacherCode,
  TEACHER_HASH_BYTES,
  TEACHER_ITERATIONS,
  TEACHER_SALT,
} from './src/store/teacherHashParams';

// Zielplattformen siehe docs/adr/0006-zielplattformen.md (Untergrenze: iMac Late 2015, Safari 16.4/17)
const cssTargets = browserslistToTargets(browserslist());

// Lehrercode aus der Umgebung (GitHub-Secret LEHRERCODE): nur der Prüfwert kommt in die App
const teacherCode = normalizeTeacherCode(process.env.LEHRERCODE ?? '');
const teacherHash = teacherCode
  ? pbkdf2Sync(teacherCode, TEACHER_SALT, TEACHER_ITERATIONS, TEACHER_HASH_BYTES, 'sha256').toString('hex')
  : '';

export default defineConfig({
  base: '/ElektronicLabor/',
  define: {
    'import.meta.env.VITE_TEACHER_HASH': JSON.stringify(teacherHash),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'ElektroLab',
        short_name: 'ElektroLab',
        description: 'Elektronik-Grundlagen interaktiv simulieren, messen und üben',
        lang: 'de',
        theme_color: '#007aff',
        background_color: '#f2f2f7',
        display: 'standalone',
        start_url: '/ElektronicLabor/',
        scope: '/ElektronicLabor/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/ElektronicLabor/index.html',
      },
    }),
  ],
  css: {
    transformer: 'lightningcss',
    lightningcss: { targets: cssTargets },
  },
  build: {
    target: ['es2020', 'safari16', 'chrome109', 'edge109', 'firefox115'],
    cssMinify: 'lightningcss',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/engine/**/*.ts'],
      exclude: ['src/engine/**/*.test.ts', 'src/engine/**/index.ts'],
      thresholds: { 'src/engine/**': { lines: 90, functions: 90, branches: 90, statements: 90 } },
    },
  },
});
