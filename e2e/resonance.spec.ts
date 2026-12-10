import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const kennwerte = (page: Page) => page.getByRole('list', { name: 'Kennwerte' });
const atF = (page: Page) => page.getByRole('list', { name: 'Werte bei der eingestellten Frequenz' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Schwingkreis über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Schwingkreis', exact: true }).click();
  await expect(page).toHaveURL(/#\/resonance/);
  await expect(page.getByRole('heading', { name: 'Schwingkreis', exact: true })).toBeVisible();
});

test('Freie Schwingung und Resonanzkurve per Tastatur und Klick', async ({ page }) => {
  await page.goto('./#/resonance');
  await expect(kennwerte(page)).toContainText(/f0 = 50,3\sHz/);
  await page.getByRole('radio', { name: 'Schwingen' }).click();
  await expect(page.getByRole('button', { name: 'Anhalten' })).toBeVisible();
  await page.getByRole('button', { name: 'Anhalten' }).click();
  await expect(page.getByRole('button', { name: /abspielen/i })).toBeVisible();

  await page.getByRole('radio', { name: 'Resonanz' }).click();
  await expect(atF(page)).toContainText(/I = 20\smA/);
  const f = page.getByRole('slider', { name: /Frequenz f/ });
  await f.focus();
  await page.keyboard.press('PageUp');
  await expect(atF(page)).toContainText(/f = 55,4\sHz/);
  await expect(atF(page)).not.toContainText(/I = 20\smA/);
  await page.getByRole('radio', { name: 'Parallel' }).click();
  await expect(page.getByRole('heading', { name: 'Parallelschwingkreis' })).toBeVisible();
});

test('Versuch wechseln per Tastatur: Fokus bleibt auf der Auswahl, Einstellungen bleiben erhalten', async ({
  page,
}) => {
  await page.goto('./#/resonance');
  const c = page.getByRole('slider', { name: /Kapazität C/ });
  await c.focus();
  await page.keyboard.press('ArrowRight');
  await expect(kennwerte(page)).toContainText(/f0 = 33,9\sHz/);
  await page.getByRole('radio', { name: 'Freie Schwingung' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Resonanz' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Freie Schwingung' })).toBeFocused();
  await expect(kennwerte(page)).toContainText(/f0 = 33,9\sHz/);
});

test('Energiebalken: alle Spuren gleich lang und innerhalb der Karte', async ({ page }) => {
  for (const width of [1280, 1180, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./#/resonance');
    const list = page.getByRole('list', { name: 'Energie' });
    await expect(list).toBeVisible();
    await page.evaluate('document.fonts.ready');
    const box = (await list.boundingBox())!;
    const tracks = await list
      .locator('li > span[aria-hidden="true"]')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    expect(tracks).toHaveLength(3);
    expect(Math.min(...tracks)).toBeGreaterThan(100);
    expect(Math.max(...tracks) - Math.min(...tracks)).toBeLessThan(1);
    const right = await list
      .locator('li')
      .evaluateAll((els) => Math.max(...els.map((e) => e.scrollWidth - e.clientWidth)));
    expect(right).toBeLessThanOrEqual(0);
    expect(box.width).toBeGreaterThan(100);
  }
});

test('Üben: Scheitelwert î wird als „i Dach“ benannt', async ({ page }) => {
  await page.goto('./#/resonance?seed=3&t=resonance-energie');
  await expect(page.getByRole('textbox', { name: /^i Dach/ })).toBeVisible();
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/resonance');
  await page.evaluate('document.fonts.ready');
  const overflow = () => page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole('radio', { name: 'Resonanz' }).click();
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole('radio', { name: 'Parallel' }).click();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/resonance?seed=4711&t=resonance-f0');
  await expect(page.getByText(/Berechne die Resonanzfrequenz und die Periodendauer/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/resonance?seed=7&t=resonance-reihe' : './#/resonance');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await expect(kennwerte(page)).toContainText('f0');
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

test('keine WCAG-Verstöße: Resonanz, Parallel (dark)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./#/resonance');
  await page.getByRole('radio', { name: 'Resonanz' }).click();
  await page.getByRole('radio', { name: 'Parallel' }).click();
  await expect(page.getByRole('heading', { name: 'Parallelschwingkreis' })).toBeVisible();
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
