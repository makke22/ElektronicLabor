import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const results = (page: Page) => page.getByRole('list', { name: 'Messwerte' });
const plan = (page: Page) => page.getByRole('group', { name: /^Stromkreis: Quelle/ });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

/** Schieberegler per Tastatur auf einen Wert bringen */
async function slideTo(page: Page, name: string, valueText: RegExp) {
  const s = page.getByRole('slider', { name });
  await s.focus();
  for (let k = 0; k < 40; k++) {
    if (valueText.test((await s.getAttribute('aria-valuetext')) ?? '')) return;
    await page.keyboard.press('ArrowLeft');
  }
  throw new Error(`${name}: ${String(valueText)} nicht erreicht`);
}

test('Navigation: LED über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'LED', exact: true }).click();
  await expect(page).toHaveURL(/#\/led/);
  await expect(page.getByRole('heading', { name: 'Kennlinie der LEDs' })).toBeVisible();
});

test('Farbe, Umdrehen und Durchbrennen', async ({ page }) => {
  await page.goto('./#/led');
  await expect(results(page)).toContainText(/18,5\smA/);
  await expect(plan(page).getByRole('img', { name: /Leuchtdiode D1, rot/ })).toBeVisible();

  await page.getByRole('radio', { name: 'Grün' }).click();
  await expect(plan(page).getByRole('img', { name: /Leuchtdiode D1, grün/ })).toBeVisible();

  await page.getByRole('switch', { name: /LED umdrehen/ }).click();
  await expect(page.getByText('Die LED sperrt', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Sperrspannung überschritten')).toBeVisible();
  await page.getByRole('switch', { name: /LED umdrehen/ }).click();

  await slideTo(page, 'Vorwiderstand R', /^100 Ohm$/);
  await expect(page.getByText('LED durchgebrannt')).toBeVisible();
  await expect(page.getByRole('button', { name: 'LED ersetzen' })).toBeDisabled();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByRole('button', { name: 'LED ersetzen' })).toBeEnabled();
  await page.getByRole('button', { name: 'LED ersetzen' }).click();
  await expect(page.getByText('LED durchgebrannt')).toHaveCount(0);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/led');
  await page.evaluate('document.fonts.ready');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/led?seed=4711&t=led-vorwiderstand');
  await expect(page.getByText(/Wie groß muss der Vorwiderstand sein\?/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/led?seed=7&t=led-leistung' : './#/led');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await slideTo(page, 'Vorwiderstand R', /^100 Ohm$/);
        await expect(page.getByText('LED durchgebrannt')).toBeVisible();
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
