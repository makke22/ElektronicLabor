import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const values = (page: Page) => page.getByRole('list', { name: 'Werte zum Zeitpunkt t' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Kondensator über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Kondensator', exact: true }).click();
  await expect(page).toHaveURL(/#\/capacitor/);
  await expect(page.getByRole('heading', { name: 'RC-Glied' })).toBeVisible();
});

test('Laden per Tastatur bis 1 τ, dann Entladen', async ({ page }) => {
  await page.goto('./#/capacitor');
  await expect(values(page)).toContainText(/τ = 1\ss/);
  const t = page.getByRole('slider', { name: 'Zeit t' });
  await t.focus();
  await page.keyboard.press('PageUp');
  await expect(values(page)).toContainText(/5,69\sV/);
  await page.getByRole('radio', { name: 'Entladen' }).click();
  await expect(page.getByRole('button', { name: 'Anhalten' })).toBeVisible();
  // Entladen läuft 5 s (1 τ pro Sekunde)
  await expect(page.getByRole('button', { name: 'Nochmal abspielen' })).toBeVisible({ timeout: 10_000 });
  await expect(values(page)).toContainText(/uC = 38,\d\smV/);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/capacitor');
  await page.evaluate('document.fonts.ready');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/capacitor?seed=4711&t=capacitor-tau');
  await expect(page.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(/Wie groß ist die Zeitkonstante\?/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/capacitor?seed=7&t=capacitor-reihe' : './#/capacitor');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await page.getByRole('radio', { name: /^Reihe/ }).click();
        await expect(page.getByText(/Spannungen in Reihe/)).toBeVisible();
        // Wertetabellen öffnen: scrollbare Bereiche müssen per Tastatur erreichbar sein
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
