import { defineConfig, devices } from '@playwright/test';

// Zielplattformen siehe docs/adr/0006-zielplattformen.md.
// WebKit ist nur in der CI installiert; lokal laufen die Chromium-Projekte.
const ci = !!process.env.CI;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/ElektronicLabor/',
    trace: 'off',
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/ElektronicLabor/',
    reuseExistingServer: !ci,
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'windows11',
      use: {
        ...devices['Desktop Edge'],
        channel: undefined,
        viewport: { width: 1536, height: 864 },
        deviceScaleFactor: 1.25,
      },
    },
    {
      name: 'chromebook',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, hasTouch: true },
    },
    ...(ci
      ? [
          {
            name: 'webkit-desktop',
            use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 720 } },
          },
          { name: 'ipad', use: { ...devices['iPad (gen 7)'] } },
        ]
      : []),
  ],
});
