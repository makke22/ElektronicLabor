import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pick = (page: Page, group: string, option: string | RegExp) =>
  page
    .getByRole('radiogroup', { name: group })
    .getByRole('radio', { name: option, exact: typeof option === 'string' })
    .click();
const board = (page: Page) => page.getByRole('group', { name: /^Steckbrett/ });
const compare = (page: Page) => page.getByRole('list', { name: 'Strom im Vergleich' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Breadboard über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Breadboard', exact: true }).click();
  await expect(page).toHaveURL(/#\/breadboard/);
  await expect(page.getByRole('heading', { name: 'Aufbau auf dem Steckbrett' })).toBeVisible();
});

test('Bauteil antippen: Auswahl auf Steckbrett und im Schaltplan, Farbcode folgt', async ({ page }) => {
  await page.goto('./#/breadboard');
  const r2 = board(page).getByRole('button', { name: /^R₂ / });
  await r2.click();
  await expect(r2).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: /^Farbcode von R₂: 2,2\skΩ$/ })).toBeVisible();
  await expect(page.getByText('3. Ring: rot')).toBeVisible();
  // Wert ändern: 2,2 kΩ → 2,7 kΩ
  await page.getByRole('button', { name: 'R₂ erhöhen' }).click();
  await expect(page.getByRole('heading', { name: /^Farbcode von R₂: 2,7\skΩ$/ })).toBeVisible();
  await expect(page.getByText('2. Ring: violett')).toBeVisible();
});

test('Fehlersuche: Aufbau 2 ist offen, Aufbau 3 hat R₂ überbrückt', async ({ page }) => {
  await page.goto('./#/breadboard');
  await expect(compare(page).getByText(/2,812\smA/)).toHaveCount(2);
  await pick(page, 'Aufbau wählen', 'Aufbau 2');
  await expect(page.getByText('Im Aufbau fließt kein Strom.')).toBeVisible();
  await pick(page, 'Deine Diagnose', 'Kreis offen: Der Stromkreis ist offen');
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByRole('note')).toContainText('Richtig erkannt');
  await pick(page, 'Aufbau wählen', 'Aufbau 3');
  await expect(page.getByRole('note')).toHaveCount(0);
  await expect(page.getByText('Im Aufbau fließt mehr Strom als im Schaltplan.')).toBeVisible();
  await pick(page, 'Deine Diagnose', 'Überbrückt: Ein Bauteil ist überbrückt');
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByRole('note')).toContainText('derselben Kontaktreihe');
});

test('Tastatur: Leertaste wählt, Fokus landet nach „Prüfen“ auf dem Ergebnis', async ({ page }) => {
  await page.goto('./#/breadboard');
  const r2 = board(page).getByRole('button', { name: /^R₂ / });
  await r2.focus();
  await page.keyboard.press('Space');
  await expect(r2).toHaveAttribute('aria-pressed', 'true');
  await pick(page, 'Aufbau wählen', 'Aufbau 2');
  await pick(page, 'Deine Diagnose', 'Kreis offen: Der Stromkreis ist offen');
  await page.getByRole('button', { name: 'Prüfen' }).press('Enter');
  await expect(page.locator(':focus')).toContainText('Richtig erkannt');
});

test('Griffziele: Bauteile bei 320 px mindestens 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/breadboard');
  for (const part of await board(page).getByRole('button').all()) {
    const box = (await part.boundingBox())!;
    expect(
      Math.min(box.width, box.height),
      (await part.getAttribute('aria-label')) ?? '',
    ).toBeGreaterThanOrEqual(44);
  }
});

test('Tastatur: Tab erreicht die Bauteile, Enter wählt', async ({ page }) => {
  await page.goto('./#/breadboard');
  const j1 = board(page).getByRole('button', { name: /^J₁/ });
  await j1.focus();
  await page.keyboard.press('Enter');
  await expect(j1).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'J₁ gewählt' })).toHaveCount(1);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/breadboard');
  await page.evaluate('document.fonts.ready');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const r of await page.getByRole('radiogroup', { name: 'Deine Diagnose' }).getByRole('radio').all()) {
    const clipped = await r.evaluate((el) => {
      const t = el.querySelector('span') ?? el;
      return t.scrollWidth > t.clientWidth + 1;
    });
    expect(clipped, await r.innerText()).toBe(false);
  }
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/breadboard?seed=4711&t=breadboard-farbcode');
  await expect(page.getByText(/Ein Widerstand hat die Farbringe/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/breadboard?seed=7&t=breadboard-strom' : './#/breadboard');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await pick(page, 'Aufbau wählen', 'Aufbau 3');
        await pick(page, 'Deine Diagnose', 'Alles richtig');
        await page.getByRole('button', { name: 'Prüfen' }).click();
        await expect(page.getByRole('note')).toBeVisible();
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
