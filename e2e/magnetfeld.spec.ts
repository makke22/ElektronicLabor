import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}
const visible = (page: Page) => page.locator('[data-experiment]:not([hidden])');

test('Navigation: Magnetfeld & Induktion über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Magnetfeld & Induktion', exact: true }).click();
  await expect(page).toHaveURL(/#\/magnetfeld/);
  await expect(page.getByRole('heading', { name: 'Elektromagnet', exact: true })).toBeVisible();
});

test('Drei Versuche: Elektromagnet, Leiter, Induktion', async ({ page }) => {
  await page.goto('./#/magnetfeld');
  await visible(page).getByRole('radio', { name: 'geschlossen, U- und I-Teil' }).click();
  await expect(page.getByRole('list', { name: 'Magnetische Größen' })).toContainText(/F = 31\d\sN/);
  await visible(page).getByRole('radio', { name: 'Leiter im Magnetfeld' }).click();
  await expect(page.getByRole('list', { name: 'Kraft auf den Leiter' })).toContainText('nach unten');
  await visible(page).getByRole('radio', { name: 'Induktion' }).click();
  await visible(page).getByRole('radio', { name: 'Faraday (Schalten)' }).click();
  await expect(page.getByRole('list', { name: 'Sekundärspannung' })).toContainText(/û₂ = 5,9/);
});

test('Transformator: Versuchsplatz hps-Koffer (Kopplung mit Kern)', async ({ page }) => {
  await page.goto('./#/transformer');
  await page.getByRole('radio', { name: 'hps-Koffer' }).click();
  await expect(page.getByRole('list', { name: 'Messwerte' })).toContainText(/U₂ = 3,9\d\sV/);
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/magnetfeld?seed=7&t=magnetfeld-kraft' : './#/magnetfeld');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
}
