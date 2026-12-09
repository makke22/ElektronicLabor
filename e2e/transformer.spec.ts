import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const values = (page: Page) => page.getByRole('list', { name: 'Messwerte' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Transformator über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Transformator', exact: true }).click();
  await expect(page).toHaveURL(/#\/transformer/);
  await expect(page.getByRole('heading', { name: 'Versuchstransformator' })).toBeVisible();
});

test('Übersetzung, Last und Gleichspannung per Tastatur und Klick', async ({ page }) => {
  await page.goto('./#/transformer');
  await expect(values(page)).toContainText(/U₂ = 3,00\sV/);
  const u = page.getByRole('slider', { name: /^Spannung U/ });
  await u.focus();
  await page.keyboard.press('End');
  await expect(values(page)).toContainText(/U₁ = 12,00\sV/);
  await expect(values(page)).toContainText(/U₂ = 6,00\sV/);
  await page.getByRole('radio', { name: '10 Ohm' }).click();
  await expect(values(page)).toContainText(/I₂ = 600,0\smA/);
  await expect(values(page)).toContainText(/I₁ = 300,0\smA/);
  await page.getByRole('radio', { name: 'Gleich' }).click();
  await expect(page.getByRole('note').getByText(/^Kurzschluss/)).toBeVisible();
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/transformer');
  await page.evaluate('document.fonts.ready');
  const overflow = () => page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  // auch mit Warnung (Hochsetzen), Realistisch-Hinweis und Gleichspannungs-Callout
  await page
    .getByRole('radiogroup', { name: /Primärspule/ })
    .getByRole('radio', { name: '250' })
    .click();
  await page
    .getByRole('radiogroup', { name: /Sekundärspule/ })
    .getByRole('radio', { name: '1000' })
    .click();
  await page.getByRole('radio', { name: 'Realistisch' }).click();
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole('radio', { name: 'Gleich' }).click();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/transformer?seed=4711&t=transformer-typenschild');
  await expect(page.getByText(/Typenschild eines Sicherheitstransformators/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/transformer?seed=7&t=transformer-last' : './#/transformer');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await page.getByRole('radio', { name: 'Realistisch' }).click();
        await page.getByRole('radio', { name: '10 Ohm' }).click();
        await expect(page.getByRole('list', { name: 'Leistung und Übersetzung' })).toContainText('η');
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
