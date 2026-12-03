import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SEED = 4711;
const TEMPLATE = 'parallel-teilstroeme';

async function openSidebarIfCollapsed(page: import('@playwright/test').Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Parallelschaltung über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Parallelschaltung', exact: true }).click();
  await expect(page).toHaveURL(/#\/parallel/);
  await expect(page.getByRole('heading', { name: 'Ströme in der Parallelschaltung' })).toBeVisible();
});

test('Messaufgabe: Gesamtstrom und Teilströme messen, eintragen, prüfen → Knotenregel', async ({ page }) => {
  await page.goto('./#/parallel');
  const meter = page.getByRole('img', { name: /^Amperemeter:/ });
  const points = ['I', 'I₁', 'I₂', 'I₃'];
  const spokenGap = ['I', 'I 1', 'I 2', 'I 3'];
  for (let k = 0; k < points.length; k++) {
    await page.getByRole('radio', { name: points[k], exact: true }).click();
    await expect(meter).toHaveAccessibleName(/Milliampere$/);
    const name = (await meter.getAttribute('aria-label'))!;
    const value = /: ([\d,]+) Milliampere/.exec(name)![1]!;
    await page.getByRole('textbox', { name: `${spokenGap[k]} in Milliampere` }).fill(value);
  }
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByText(/^Knotenregel/)).toBeVisible();
  await expect(page.getByText(/Am Knoten geht kein Strom verloren/)).toBeVisible();
});

test('Tastatur: Enter auf einem Widerstand setzt das Amperemeter in seinen Zweig', async ({ page }) => {
  await page.goto('./#/parallel');
  await page.getByRole('button', { name: /^R₂ 2,2/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'I₂' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'im Zweig von R 2 eingesetzt' })).toHaveCount(1);
  await expect(page.locator('[data-id="U1"]')).not.toHaveAttribute('tabindex', /.*/);
  await expect(page.locator('[data-id="A1"]')).not.toHaveAttribute('tabindex', /.*/);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich (auch mit 6 Zweigen)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/parallel');
  const html = page.locator('html');
  const overflow = () => html.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow(), '3 Zweige').toBeLessThanOrEqual(0);
  const increase = page.getByRole('button', { name: 'Anzahl Zweige erhöhen' });
  for (let k = 0; k < 3; k++) await increase.click();
  await expect(page.getByRole('textbox', { name: 'I 6 in Milliampere' })).toBeVisible();
  expect(await overflow(), '6 Zweige').toBeLessThanOrEqual(0);
});

test('Messstellen-Auswahl bei 320 px mit 6 Zweigen: Segmente groß genug, Beschriftung nicht abgeschnitten', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/parallel');
  const increase = page.getByRole('button', { name: 'Anzahl Zweige erhöhen' });
  for (let k = 0; k < 3; k++) await increase.click();
  const radios = page.getByRole('radiogroup', { name: 'Messstelle des Amperemeters' }).getByRole('radio');
  await expect(radios).toHaveCount(8);
  for (const radio of await radios.all()) {
    const box = (await radio.boundingBox())!;
    expect(box.width, await radio.innerText()).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(36); // + unsichtbare Fläche ringsum → 44 px
    const clipped = await radio.locator('span span').evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(clipped, await radio.innerText()).toBe(false);
  }
});

test('Üben: Vorlage Teilströme lässt sich öffnen', async ({ page }) => {
  await page.goto(`./#/parallel?seed=${SEED}&t=${TEMPLATE}`);
  await expect(page.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(`Aufgabe ${SEED}`)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine schweren WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? `./#/parallel?seed=${SEED}&t=${TEMPLATE}` : './#/parallel');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        // Rückmeldungen mitprüfen
        await page.getByRole('textbox', { name: 'I in Milliampere' }).fill('19,68');
        await page.getByRole('textbox', { name: 'I 2 in Milliampere' }).fill('5');
        await page.getByRole('button', { name: 'Prüfen' }).click();
        await page.getByRole('button', { name: 'Beispiel laden' }).hover();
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
