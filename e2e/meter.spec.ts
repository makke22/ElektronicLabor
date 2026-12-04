import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const display = (page: Page) => page.getByRole('img', { name: /^Multimeter:/ });
const pick = (page: Page, group: string, option: string | RegExp) =>
  page
    .getByRole('radiogroup', { name: group })
    .getByRole('radio', { name: option, exact: typeof option === 'string' })
    .click();

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Messtechnik über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Messtechnik / Multimeter', exact: true }).click();
  await expect(page).toHaveURL(/#\/meter/);
  await expect(page.getByRole('heading', { name: 'Messplatz' })).toBeVisible();
});

test('Messspitzen ziehen: Rot auf A, Schwarz auf B misst U₁', async ({ page }) => {
  await page.goto('./#/meter');
  const ring = async (k: number) => (await page.locator('circle[r="8"]').nth(k).boundingBox())!;
  const drag = async (probe: 'red' | 'black', k: number) => {
    const from = (await page.locator(`[data-probe=${probe}] circle`).nth(1).boundingBox())!;
    const to = await ring(k);
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
  };
  await drag('red', 0);
  await drag('black', 1);
  await expect(display(page)).toHaveAccessibleName('Multimeter: 2,81 Volt');
  await expect(
    page.getByRole('radiogroup', { name: 'Rote Messspitze (+) an' }).getByRole('radio', { name: 'A' }),
  ).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('1 von 4 Aufträgen erledigt.')).toBeVisible();
});

test('Alle vier Messaufträge per Tastatur-Bedienelementen', async ({ page }) => {
  // langer Ablauf (viele Schritte); in WebKit/iPad auf dem CI-Runner knapp an 30 s
  test.slow();
  await page.goto('./#/meter');
  // U₁ und U
  await pick(page, 'Rote Messspitze (+) an', 'A');
  await pick(page, 'Schwarze Messspitze (COM) an', 'B');
  await pick(page, 'Schwarze Messspitze (COM) an', 'D');
  await expect(display(page)).toHaveAccessibleName('Multimeter: 9,00 Volt');
  // I: Brücke ziehen, Amperemeter in die Lücke
  // erst umstecken, dann auf mA schalten – sonst liegt das Amperemeter parallel zur Quelle
  await page.getByRole('switch', { name: /Drahtbrücke/ }).click();
  await pick(page, 'Rote Messspitze (+) an', 'B');
  await pick(page, 'Schwarze Messspitze (COM) an', 'C');
  await pick(page, 'Drehschalter', /^mA,/);
  await pick(page, 'Messbereich', /^20\smA$/);
  await expect(display(page)).toHaveAccessibleName(/Milliampere$/);
  // R₂ spannungsfrei
  await pick(page, 'Drehschalter', /^Ω,/);
  await page.getByRole('switch', { name: /Drahtbrücke/ }).click();
  await page.getByRole('switch', { name: /Schalter S₁/ }).click();
  await pick(page, 'Rote Messspitze (+) an', 'C');
  await pick(page, 'Schwarze Messspitze (COM) an', 'D');
  await pick(page, 'Messbereich', /^20\skΩ$/);
  await expect(display(page)).toHaveAccessibleName('Multimeter: 2,20 Kiloohm');
  await expect(page.getByText('4 von 4 Aufträgen erledigt.')).toBeVisible();
});

test('Sicherung: Amperemeter parallel zur Quelle brennt sie durch, Ersetzen hilft erst nach dem Umstecken', async ({
  page,
}) => {
  await page.goto('./#/meter');
  await pick(page, 'Drehschalter', /^mA,/);
  await pick(page, 'Rote Messspitze (+) an', 'A');
  await pick(page, 'Schwarze Messspitze (COM) an', 'D');
  await expect(page.getByText(/^Sicherung durchgebrannt/)).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Sicherung im Multimeter ist durchgebrannt' }),
  ).toHaveCount(1);
  await pick(page, 'Rote Messspitze (+) an', 'frei');
  await page.getByRole('button', { name: 'Sicherung ersetzen' }).click();
  await expect(page.getByText(/^Sicherung durchgebrannt/)).toHaveCount(0);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/meter');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // Bereichs-Segmente nicht abgeschnitten
  for (const r of await page.getByRole('radiogroup', { name: 'Messbereich' }).getByRole('radio').all()) {
    const clipped = await r.evaluate((el) => {
      const t = el.querySelector('span') ?? el;
      return t.scrollWidth > t.clientWidth + 1;
    });
    expect(clipped, await r.innerText()).toBe(false);
  }
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/meter?seed=4711&t=meter-aufloesung');
  await page.getByRole('tab', { name: 'Üben' }).click();
  await expect(page.getByText(/Ein 3½-stelliges Multimeter zeigt höchstens 1999 Digits/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/meter?seed=7&t=meter-belastung' : './#/meter');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        // mit Fehlerhinweis und Messwert prüfen
        await pick(page, 'Drehschalter', /^Ω,/);
        await pick(page, 'Rote Messspitze (+) an', 'C');
        await pick(page, 'Schwarze Messspitze (COM) an', 'D');
        await expect(page.getByRole('note').getByText(/^Err: unter Spannung/)).toBeVisible();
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

test('Tastatur: Pfeiltasten im Drehschalter wählen erst mit Leertaste – keine Sicherung brennt unterwegs durch', async ({
  page,
}) => {
  await page.goto('./#/meter');
  await pick(page, 'Rote Messspitze (+) an', 'A');
  await pick(page, 'Schwarze Messspitze (COM) an', 'D');
  const v = page.getByRole('radiogroup', { name: 'Drehschalter' }).getByRole('radio', { name: /^V,/ });
  await v.focus();
  // V → Ω → mA → 10 A → Aus → V → Ω: nur der Fokus wandert
  for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowRight');
  await expect(v).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(/^Sicherung durchgebrannt/)).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(
    page.getByRole('radiogroup', { name: 'Drehschalter' }).getByRole('radio', { name: /^Ω,/ }),
  ).toHaveAttribute('aria-checked', 'true');
  await expect(display(page)).toHaveAccessibleName(/^Multimeter: E r r/);
});

test('Sicherung ersetzen: Fokus landet auf dem Hinweis, Anzeige nennt die Sicherung', async ({ page }) => {
  await page.goto('./#/meter');
  await pick(page, 'Drehschalter', /^mA,/);
  await pick(page, 'Rote Messspitze (+) an', 'A');
  await pick(page, 'Schwarze Messspitze (COM) an', 'D');
  await expect(display(page)).toHaveAccessibleName(/die Sicherung ist durchgebrannt$/);
  await pick(page, 'Rote Messspitze (+) an', 'frei');
  await page.getByRole('button', { name: 'Sicherung ersetzen' }).click();
  await expect(page.locator(':focus')).toContainText('Messspitzen anlegen');
});
