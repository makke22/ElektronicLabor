import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const meters = (page: Page) => page.getByRole('list', { name: 'Messgeräte' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Superkondensator über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Superkondensator', exact: true }).click();
  await expect(page).toHaveURL(/#\/supercap/);
  await expect(page.getByRole('heading', { name: 'Abb. 1: Laden über Vorwiderstand' })).toBeVisible();
});

test('Stufe 1: einschalten, 10 min überspringen, Tabelle gefüllt', async ({ page }) => {
  await page.goto('./#/supercap');
  // Echtzeit: zwischen Einschalten und Pause vergehen auf langsamen Geräten einige Sekunden
  // Simulationszeit – die Anzeige wird deshalb nur grob geprüft, die Tabelle (Ablesung genau
  // bei 10:00) exakt.
  await page.getByRole('radio', { name: /^×1:/ }).click();
  await page.getByRole('switch', { name: 'Netzgerät ein' }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: '10 min überspringen' }).click();
  await expect(meters(page)).toContainText(/0,(59|60)\d\sV/);
  await expect(page.getByRole('table', { name: /Ablesung/ })).toContainText(/0,597/);
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/supercap');
  await expect(meters(page)).toBeVisible();
  await page.evaluate('document.fonts.ready');
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Üben: Aufgabe per Seed-Link', async ({ page }) => {
  await page.goto('./#/supercap?seed=4711&t=supercap-laden');
  await expect(page.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(/Zeitkonstante und der Strom im ersten Augenblick/)).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/supercap?seed=7&t=supercap-uc' : './#/supercap');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        // Fehlermeldung und Warnungen gehören mit in die Prüfung
        await page.getByRole('radio', { name: /^Abb\. 2/ }).click();
        await page.getByRole('slider', { name: 'Entladewiderstand' }).fill('0');
        await page.getByRole('switch', { name: 'Schalter S geschlossen' }).click();
        await expect(page.getByRole('alert')).toContainText('Kurzschluss');
        for (const sum of await page.getByText('Werte als Tabelle').all()) await sum.click();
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

test('Stufe 3a: Abb. 4 Spannungen, Abb. 5 Ströme', async ({ page }) => {
  await page.goto('./#/supercap');
  await page.getByRole('radio', { name: /^Abb\. 4/ }).click();
  await expect(meters(page)).toContainText(/1,901\sV/);
  await page.getByRole('radio', { name: /^B–E/ }).click();
  await expect(meters(page)).toContainText(/2,32\d\sV/);
  await page.getByRole('radio', { name: /^Abb\. 5/ }).click();
  await expect(meters(page)).toContainText(/31,86\smA/);
});

test('Bonus: Oszilloskop zeigt u_C nach 2 ms', async ({ page }) => {
  await page.goto('./#/supercap');
  await page.getByRole('radio', { name: /^Abb\. 8/ }).click();
  await expect(page.getByRole('img', { name: /^Oszilloskop/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Cursor' })).toContainText(/5,1[34]\d\sV/);
});

test('Reflow: Abb. 4 und Abb. 8 bei 320 px ohne seitliches Scrollen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/supercap');
  await page.evaluate('document.fonts.ready');
  for (const fig of [/^Abb\. 4/, /^Abb\. 8/]) {
    await page.getByRole('radio', { name: fig }).click();
    const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

for (const scheme of ['light', 'dark'] as const) {
  for (const fig of ['Abb. 4', 'Abb. 5', 'Abb. 8'] as const) {
    test(`keine WCAG-Verstöße: ${fig} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('./#/supercap');
      await page.getByRole('radio', { name: new RegExp(`^${fig.replace('.', '\\.')}`) }).click();
      await page.getByRole('radio', { name: 'Realistisch' }).click();
      if (fig === 'Abb. 8') await page.getByText('Werte als Tabelle').click();
      else await page.getByRole('button', { name: /^Messwerte? .*übernehmen/ }).click();
      const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });
  }
}
