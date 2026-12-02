import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Startseite lädt und zeigt die Module', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'ElektroLab' })).toBeVisible();
  await expect(page.getByRole('navigation')).toContainText('Ohmsches Gesetz');
});

test('Navigation zu einem Modul per Sidebar', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'Sidebar ist auf Mobilgeräten eingeklappt – eigener Test');
  await page.goto('./');
  const nav = page.getByRole('navigation');
  if (!(await nav.getByRole('link', { name: /Reihenschaltung/ }).isVisible())) {
    await page
      .getByRole('button', { name: /Seitenleiste|Module/ })
      .first()
      .click();
  }
  await nav.getByRole('link', { name: /Reihenschaltung/ }).click();
  await expect(page).toHaveURL(/#\/series/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reihenschaltung');
});

// Typ-Cast: @axe-core/playwright bringt eigene Playwright-Typen mit, die nicht exakt zu 1.63 passen.
for (const scheme of ['light', 'dark'] as const) {
  test(`keine schweren WCAG-Verstöße (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./');
    const result = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const severe = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(severe, JSON.stringify(severe.map((v) => [v.id, v.nodes.length]))).toEqual([]);
  });
}

test('Sidebar-Overlay per Tastatur: Fokus hinein, Escape schließt, Fokus zurück', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('./#/ohm');
  const toggle = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('link', { name: 'Ohmsches Gesetz' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(page.getByRole('button', { name: 'Seitenleiste öffnen' })).toBeFocused();
});
