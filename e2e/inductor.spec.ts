import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const values = (page: Page) => page.getByRole('list', { name: 'Werte zum Zeitpunkt t' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Spule über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Spule', exact: true }).click();
  await expect(page).toHaveURL(/#\/inductor/);
  await expect(page.getByRole('heading', { name: 'RL-Glied' })).toBeVisible();
});

test('Einschalten per Tastatur bis 5 τ, dann Abschalten mit Spannungsspitze', async ({ page }) => {
  await page.goto('./#/inductor');
  await expect(values(page)).toContainText(/τ = 10\sms/);
  const t = page.getByRole('slider', { name: 'Zeit t' });
  await t.focus();
  await page.keyboard.press('End');
  await expect(values(page)).toContainText(/i = 119\smA/);
  await page.getByRole('radio', { name: 'Aus', exact: true }).click();
  // die Wiedergabe läuft sofort los; der Spitzenwert u_L(0) steht fest im Hinweis
  await expect(page.getByText(/Spannungsspitze beim Abschalten/)).toContainText(/\(0\) = [-−]131\sV/);
  await expect(page.getByRole('button', { name: 'Nochmal abspielen' })).toBeVisible({ timeout: 10_000 });
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/inductor');
  await page.evaluate('document.fonts.ready');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/inductor?seed=4711&t=inductor-spitze');
  await expect(page.getByText(/Betrag der Spannungsspitze/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/inductor?seed=7&t=inductor-strom' : './#/inductor');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await page.getByRole('slider', { name: 'Zeit t' }).focus();
        await page.keyboard.press('End');
        await page.getByRole('radio', { name: 'Aus', exact: true }).click();
        await expect(page.getByText(/Spannungsspitze beim Abschalten/)).toBeVisible();
        for (const sum of await page.getByText('Werte als Tabelle').all()) await sum.click();
        await expect(page.getByRole('region', { name: /Werte$/ })).toHaveCount(2);
      }
      const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
}
