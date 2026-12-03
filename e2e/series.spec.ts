import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SEED = 4711;
const TEMPLATE = 'series-strom';

async function openSidebarIfCollapsed(page: import('@playwright/test').Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Reihenschaltung über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Reihenschaltung', exact: true }).click();
  await expect(page).toHaveURL(/#\/series/);
  await expect(page.getByRole('heading', { name: 'Strom in der Reihenschaltung' })).toBeVisible();
});

test('Arbeitsblatt-Aufgabe: Amperemeter an jede Stelle setzen, ablesen, eintragen, prüfen', async ({
  page,
}) => {
  await page.goto('./#/series');
  const meter = page.getByRole('img', { name: /^Amperemeter:/ });
  const points = ['I', 'I₂', 'I₃', 'I₄'];
  const spokenGap = ['I', 'I 2', 'I 3', 'I 4'];
  for (let k = 0; k < points.length; k++) {
    await page.getByRole('radio', { name: points[k], exact: true }).click();
    await expect(meter).toHaveAccessibleName('Amperemeter: 7,96 Milliampere');
    // abgelesener Wert mit deutschem Komma
    const name = (await meter.getAttribute('aria-label'))!;
    const value = /: ([\d,]+) Milliampere/.exec(name)![1]!;
    await page.getByRole('textbox', { name: `${spokenGap[k]} in Milliampere` }).fill(value);
  }
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByText(/^Überall derselbe Strom/)).toBeVisible();
  await expect(page.getByText(/kleinen Widerstand \(hier etwa 10\s?Ω\)/)).toBeVisible();
});

test('Antippen eines Widerstands im Schaltplan setzt das Amperemeter davor', async ({ page }) => {
  await page.goto('./#/series');
  await page.getByRole('button', { name: /^R₂ 220/ }).click();
  await expect(page.getByRole('radio', { name: 'I₂' })).toHaveAttribute('aria-checked', 'true');
});

test('Tastatur: Enter auf einem Widerstand setzt das Amperemeter davor, Quelle ohne Tab-Stopp', async ({
  page,
}) => {
  await page.goto('./#/series');
  const r3 = page.getByRole('button', { name: /^R₃ 330/ });
  await r3.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'I₃' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'an Messstelle I 3 eingesetzt' })).toHaveCount(1);
  await expect(page.locator('[data-id="U1"]')).not.toHaveAttribute('tabindex', /.*/);
  await expect(page.locator('[data-id="A1"]')).not.toHaveAttribute('tabindex', /.*/);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich (auch mit 6 Widerständen)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/series');
  const html = page.locator('html');
  const overflow = () => html.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow(), '4 Widerstände').toBeLessThanOrEqual(0);
  const increase = page.getByRole('button', { name: 'Anzahl Widerstände erhöhen' });
  await increase.click();
  await increase.click();
  await expect(page.getByRole('textbox', { name: 'I 6 in Milliampere' })).toBeVisible();
  expect(await overflow(), '6 Widerstände').toBeLessThanOrEqual(0);
});

test('Üben: Vorlage Strom in der Reihenschaltung lässt sich öffnen', async ({ page }) => {
  await page.goto(`./#/series?seed=${SEED}&t=${TEMPLATE}`);
  await expect(page.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(`Aufgabe ${SEED}`)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine schweren WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? `./#/series?seed=${SEED}&t=${TEMPLATE}` : './#/series');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        // Rückmeldungen mitprüfen
        await page.getByRole('textbox', { name: 'I in Milliampere' }).fill('7,96');
        await page.getByRole('textbox', { name: 'I 2 in Milliampere' }).fill('5');
        await page.getByRole('button', { name: 'Prüfen' }).click();
        await page.getByRole('button', { name: 'Beispiel vom Arbeitsblatt' }).hover();
      }
      const result = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const severe = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        severe,
        JSON.stringify(severe.map((v) => [v.id, v.nodes.map((n) => n.target.join(' ')).slice(0, 5)])),
      ).toEqual([]);
    });
  }
}
