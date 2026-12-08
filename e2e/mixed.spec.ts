import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const results = (page: Page) => page.getByRole('list', { name: 'Werte der Schaltung' });

async function openSidebarIfCollapsed(page: Page) {
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
}

test('Navigation: Gemischte Schaltungen über die Seitenleiste', async ({ page }) => {
  await page.goto('./');
  await openSidebarIfCollapsed(page);
  await page.getByRole('link', { name: 'Gemischte Schaltungen', exact: true }).click();
  await expect(page).toHaveURL(/#\/mixed/);
  await expect(page.getByRole('heading', { name: 'Schritt für Schritt' })).toBeVisible();
});

test('Schritt für Schritt bis R_ges: Strom I bleibt gleich, jeder Schritt wird angesagt', async ({
  page,
}) => {
  await page.goto('./#/mixed');
  await expect(results(page)).toContainText(/232\sΩ/);
  await expect(results(page)).toContainText(/I = 51,7\smA/);
  const next = page.getByRole('button', { name: 'Zusammenfassen' });
  await next.click();
  await expect(page.getByRole('status').filter({ hasText: 'Schritt 1 von 2' })).toContainText(
    /R 2 3 gleich 132 Ohm/,
  );
  await expect(page.getByRole('table', { name: /Schritt 1 von 2/ })).toContainText(/R₂₃132\sΩ/);
  await next.click();
  await expect(page.getByText('Fertig vereinfacht')).toBeVisible();
  await expect(next).toBeDisabled();
  await expect(results(page)).toContainText(/I = 51,7\smA/);
  await page.getByRole('button', { name: 'Von vorn' }).click();
  await expect(page.getByRole('table', { name: /Schritt 0 von 2/ })).toBeVisible();
});

test('Tastatur: Fokus bleibt nach dem letzten Schritt und nach „Von vorn“ auf einem Knopf', async ({
  page,
}) => {
  await page.goto('./#/mixed');
  const next = page.getByRole('button', { name: 'Zusammenfassen' });
  await next.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(next).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Zurück' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Von vorn' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(next).toBeFocused();
});

test('Grundschaltung (R₁ ∥ R₂) + (R₃ ∥ R₄): drei Schritte', async ({ page }) => {
  await page.goto('./#/mixed');
  await page.getByRole('radio', { name: /^\(R₁ ∥ R₂\) \+ \(R₃ ∥ R₄\)/ }).click();
  await expect(page.getByText(/^Schritt 0 von 3\./)).toBeVisible();
  await expect(page.getByRole('img', { name: /^Widerstand R4/ })).toBeVisible();
});

test('Reflow: bei 320 px Breite scrollt die Seite nicht seitlich', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/mixed');
  // erst messen, wenn das Modul (Lazy-Route) geladen ist – in jedem Schritt der breitesten Schaltung
  await expect(page.getByRole('heading', { name: 'Schritt für Schritt' })).toBeVisible();
  await page.evaluate('document.fonts.ready');
  await page.getByRole('radio', { name: /^\(R₁ ∥ R₂\) \+ \(R₃ ∥ R₄\)/ }).click();
  const next = page.getByRole('button', { name: 'Zusammenfassen' });
  for (let k = 0; k <= 3; k++) {
    await expect(page.getByRole('table', { name: new RegExp(`Schritt ${k} von 3`) })).toBeVisible();
    const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow, `Schritt ${k}`).toBeLessThanOrEqual(0);
    if (k < 3) await next.click();
  }
});

test('Üben: Aufgabe per Seed-Link mit Schaltplan', async ({ page }) => {
  await page.goto('./#/mixed?seed=4711&t=mixed-teilstroeme');
  await expect(page.getByText(/Welche Ströme fließen durch/)).toBeVisible();
  await expect(page.getByRole('img', { name: /^Widerstand R3/ })).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? './#/mixed?seed=7&t=mixed-strom' : './#/mixed');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Entdecken') {
        await page.getByRole('button', { name: 'Zusammenfassen' }).click();
        await expect(page.getByRole('table', { name: /Schritt 1/ })).toBeVisible();
        // „Zurück“ und „Von vorn“ blenden von deaktiviert (Deckkraft 0,45) auf – erst danach prüfen
        for (const name of ['Zurück', 'Von vorn']) {
          await expect(page.getByRole('button', { name })).toHaveCSS('opacity', '1');
        }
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

test('keine WCAG-Verstöße: (R₁ ∥ R₂) + (R₃ ∥ R₄) fertig vereinfacht', async ({ page }) => {
  await page.goto('./#/mixed');
  await page.getByRole('radio', { name: /^\(R₁ ∥ R₂\) \+ \(R₃ ∥ R₄\)/ }).click();
  const next = page.getByRole('button', { name: 'Zusammenfassen' });
  for (let k = 0; k < 3; k++) await next.click();
  await expect(page.getByText('Fertig vereinfacht')).toBeVisible();
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});

test('reduzierte Bewegung: Ersatzrahmen steht sofort, ohne Animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/mixed');
  await page.getByRole('radio', { name: /^\(R₁ ∥ R₂\) \+ \(R₃ ∥ R₄\)/ }).click();
  await page.getByRole('button', { name: 'Zusammenfassen' }).click();
  const anim = await page
    .locator('rect[class*="mergedBox"]')
    .evaluate((el) => el.ownerDocument.defaultView!.getComputedStyle(el).animationName);
  expect(anim).toBe('none');
});
