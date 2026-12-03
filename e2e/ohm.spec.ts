import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildCircuit, displayFactor, findTemplate } from '../src/content';
import { solveDC } from '../src/engine';

const SEED = 4711;
const TEMPLATE = 'ohm-strom';

const currentBadge = (page: Page) =>
  page.getByRole('list', { name: 'Messwerte' }).getByRole('listitem').filter({ hasText: 'Strom' });

test('Entdecken: Spannung per Tastatur ändern → Strom ändert sich', async ({ page }) => {
  await page.goto('./#/ohm');
  await expect(page.getByRole('tab', { name: 'Entdecken' })).toHaveAttribute('aria-selected', 'true');
  await expect(currentBadge(page)).toContainText('I = 19,1 mA');
  const slider = page.getByRole('slider', { name: 'Spannung U' });
  await slider.focus();
  await page.keyboard.press('Shift+ArrowRight'); // +1 V → 10 V
  await expect(slider).toHaveAttribute('aria-valuetext', '10 Volt');
  await expect(currentBadge(page)).toContainText('I = 21,3 mA');
  const r = page.getByRole('slider', { name: 'Widerstand R' });
  await r.focus();
  await page.keyboard.press('ArrowRight'); // 470 Ω → 560 Ω
  await expect(r).toHaveAttribute('aria-valuetext', '560 Ohm');
  await expect(currentBadge(page)).toContainText('I = 17,9 mA');
});

test('Üben: Aufgabe mit festem Seed richtig lösen', async ({ page }) => {
  const exercise = findTemplate(TEMPLATE)!.generate(SEED);
  const gap = exercise.gaps[0]!;
  // Sollwert unabhängig über die Engine
  const solution = solveDC(buildCircuit(exercise.circuit!));
  const I = solution.branchCurrents.get('R1')!;
  const shown = (I / displayFactor(gap.unit, gap.displayUnit)).toPrecision(4).replace('.', ',');

  await page.goto(`./#/ohm?seed=${SEED}&t=${TEMPLATE}`);
  await expect(page.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(`Aufgabe ${SEED}`)).toBeVisible();
  const input = page.getByRole('textbox', { name: /^I in / });
  await input.fill(shown);
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Richtig!' })).toBeVisible();
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('heading', { name: 'Lösungsweg' })).toBeVisible();
});

test('Üben: „Neue Werte“ schreibt einen neuen Seed in die URL', async ({ page }) => {
  await page.goto(`./#/ohm?seed=${SEED}&t=${TEMPLATE}`);
  await page.getByRole('button', { name: 'Neue Werte' }).click();
  await expect(page).toHaveURL(/#\/ohm\?.*seed=\d+/);
  await expect(page).not.toHaveURL(new RegExp(`seed=${SEED}(&|$)`));
});

for (const scheme of ['light', 'dark'] as const) {
  for (const view of ['Entdecken', 'Erklären', 'Üben'] as const) {
    test(`keine schweren WCAG-Verstöße: ${view} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(view === 'Üben' ? `./#/ohm?seed=${SEED}&t=${TEMPLATE}` : './#/ohm');
      await page.getByRole('tab', { name: view }).click();
      await expect(page.getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
      if (view === 'Üben') {
        // auch Rückmeldung, Tipps und Lösung prüfen
        await page.getByRole('textbox').first().fill('1');
        await page.getByRole('button', { name: 'Prüfen' }).click();
        await page.getByRole('button', { name: 'Tipp anzeigen' }).click();
        await page.getByRole('button', { name: 'Lösung zeigen' }).click();
        // Hover-Zustand mitprüfen: WebKit setzt ihn nach Layout-Sprüngen auch ohne Mausbewegung
        await page.getByRole('button', { name: /^Tipp \d* ?anzeigen$/ }).hover();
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
