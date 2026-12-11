import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function axe(page: Page) {
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

// Wird der Build mit LEHRERCODE gebaut (CI), fragt die App beim Einschalten nach dem Code.
const TEACHER_CODE = process.env.LEHRERCODE ?? '';

async function enableTeacher(page: Page) {
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('switch', { name: /Lehrermodus/ }).click();
  if (TEACHER_CODE) {
    await page.getByLabel('Lehrercode').fill(TEACHER_CODE);
    await page.getByRole('button', { name: 'Freischalten' }).click();
    await expect(page.getByRole('switch', { name: /Lehrermodus/ })).toBeChecked();
  }
  await page
    .getByRole('button', { name: /Schließen|Fertig/ })
    .first()
    .click();
}

test('Lehrermodus: Aufgabe teilen mit QR-Code und gesperrtem Lösungsweg', async ({
  page,
  context,
  browserName,
}) => {
  // WebKit kennt die Clipboard-Rechte nicht. Dort greift der Fallback (Text markieren).
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#/ohm?seed=123&t=ohm-strom');
  await expect(page.getByRole('button', { name: 'Teilen' })).toHaveCount(0);
  await enableTeacher(page);
  await expect(page.getByRole('button', { name: 'Präsentationsmodus' })).toBeVisible();
  await page.getByRole('button', { name: 'Teilen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Aufgabe teilen' });
  await expect(dialog.getByRole('img', { name: /QR-Code zur Aufgabe/ })).toBeVisible();
  await dialog.getByRole('switch', { name: /Lösungsweg sperren/ }).click();
  const link = await dialog.getByRole('textbox', { name: 'Link' }).inputValue();
  // Gesperrte Links sind verpackt: Die Sperre lässt sich nicht einfach aus der Adresse löschen.
  expect(link).toMatch(/#\/ohm\?a=[A-Za-z0-9_-]+$/);
  expect(link).not.toContain('loesung');
  await dialog.getByRole('button', { name: 'Link kopieren' }).click();
  await expect(dialog.getByRole('status')).toContainText(/Link kopiert|markiert/);
  await dialog.evaluate('(el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))');
  await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);

  // So sieht es die Klasse (ohne Lehrermodus)
  const student = await context.browser()!.newPage();
  await student.goto(link);
  await expect(student.getByRole('heading', { level: 2, name: 'Strom berechnen' })).toBeVisible();
  await expect(student.getByRole('button', { name: 'Lösung zeigen' })).toHaveCount(0);
  await expect(student.getByText(/sobald alles richtig ist/)).toBeVisible();
  // Veränderter Link: Hinweis statt freier Lösung
  await student.goto(link.slice(0, -2) + (link.endsWith('AA') ? 'BB' : 'AA'));
  await expect(student.getByText('Link unvollständig')).toBeVisible();
  await expect(student.getByRole('button', { name: 'Lösung zeigen' })).toHaveCount(0);
  await student.close();

  // Lehrkraft öffnet den Link im eigenen Browser (Lehrermodus an): Sperre gilt, lässt sich aber aufheben
  await page.getByRole('button', { name: 'Fertig' }).click();
  await page.goto(link);
  await expect(page.getByRole('button', { name: 'Lösung zeigen' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sperre aufheben' }).click();
  await expect(page.getByRole('button', { name: 'Lösung zeigen' })).toBeFocused();
  expect(page.url()).not.toContain('loesung=');
});

test('Lehrermodus: Versuch im Entdecken mit Reglerstellungen teilen', async ({ page, context }) => {
  await page.goto('./#/ohm');
  await expect(page.getByRole('button', { name: 'Versuch teilen' })).toHaveCount(0);
  await enableTeacher(page);
  await page.getByRole('slider', { name: 'Spannung U' }).press('End');
  await page.getByRole('slider', { name: 'Widerstand R' }).press('Home');
  await page.getByRole('button', { name: 'Versuch teilen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Versuch teilen' });
  await expect(dialog.getByRole('img', { name: /QR-Code zum Versuch/ })).toBeVisible();
  const link = await dialog.getByRole('textbox', { name: 'Link' }).inputValue();
  expect(link).toMatch(/#\/ohm\?ansicht=entdecken&r=10&u=24$/);
  await dialog.getByRole('button', { name: 'Fertig' }).click();
  // Im Üben gibt es „Versuch teilen“ nicht (dort teilt „Teilen“ die Aufgabe)
  await page.getByRole('tab', { name: 'Üben' }).click();
  await expect(page.getByRole('button', { name: 'Versuch teilen' })).toHaveCount(0);

  // Klasse: war zuletzt im Üben, der Link öffnet trotzdem Entdecken mit den Werten
  const student = await context.browser()!.newPage();
  await student.goto(link.replace(/#.*$/, '#/ohm'));
  await student.getByRole('tab', { name: 'Üben' }).click();
  await student.goto('about:blank');
  await student.goto(link);
  await expect(student.getByRole('tab', { name: 'Entdecken' })).toHaveAttribute('aria-selected', 'true');
  await expect(student.getByRole('slider', { name: 'Spannung U' })).toHaveValue('24');
  await expect(student.getByRole('slider', { name: 'Widerstand R' })).toHaveAttribute(
    'aria-valuetext',
    '10 Ohm',
  );
  await expect(student.getByText('Von deiner Lehrkraft eingestellt')).toBeVisible();
  // Adresse aufgeräumt: Üben hängt später nichts an den Link, Neuladen startet normal
  expect(student.url()).toMatch(/#\/ohm$/);
  // Verlassen von „Entdecken“: danach gelten wieder die Grundwerte
  await student.getByRole('tab', { name: 'Erklären' }).click();
  await student.getByRole('tab', { name: 'Entdecken' }).click();
  await expect(student.getByRole('slider', { name: 'Spannung U' })).toHaveValue('9');
  await expect(student.getByText('Von deiner Lehrkraft eingestellt')).toHaveCount(0);
  // Link im selben Tab (nur der Hash ändert sich), auch aus „Üben“ heraus
  await student.getByRole('tab', { name: 'Üben' }).click();
  await student.goto(link.replace('u=24', 'u=5'));
  await expect(student.getByRole('tab', { name: 'Entdecken' })).toHaveAttribute('aria-selected', 'true');
  await expect(student.getByRole('slider', { name: 'Spannung U' })).toHaveValue('5');
  await student.close();
});

test('Präsentationsmodus aus der Werkzeugleiste: große Schrift, Seitenleiste eingeklappt', async ({
  page,
}) => {
  await page.goto('./#/ohm');
  await enableTeacher(page);
  const btn = page.getByRole('button', { name: 'Präsentationsmodus' });
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-presentation', '');
  await expect(page.getByRole('button', { name: 'Seitenleiste öffnen' })).toBeVisible();
  await btn.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-presentation', '');
});

test('Beamer 1280 × 720 im Präsentationsmodus: QR-Code ohne Scrollen ganz sichtbar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./#/ohm?seed=123&t=ohm-strom');
  await enableTeacher(page);
  await page.getByRole('button', { name: 'Präsentationsmodus' }).click();
  await page.getByRole('button', { name: 'Teilen' }).click();
  const qr = page.getByRole('dialog', { name: 'Aufgabe teilen' }).getByRole('img', { name: /QR-Code/ });
  await expect(qr).toBeInViewport({ ratio: 1 });
  expect((await qr.boundingBox())!.width).toBeGreaterThan(300);
});

test('Glossar: über die Seitenleiste, Suche in beiden Sprachen', async ({ page }) => {
  await page.goto('./');
  const open = page.getByRole('button', { name: 'Seitenleiste öffnen' });
  if (await open.isVisible()) await open.click();
  await page.getByRole('link', { name: 'Glossar DE/IT' }).click();
  await expect(page).toHaveURL(/#\/glossar/);
  const search = page.getByRole('searchbox', { name: 'Begriff suchen' });
  await search.fill('condensatore');
  await expect(page.getByRole('heading', { level: 3, name: 'Kondensator', exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Italiano' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'condensatore', exact: true })).toBeVisible();
});

test('Reflow: Glossar und Teilen-Fenster bei 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/glossar');
  const overflow = () => page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('./#/ohm?seed=123&t=ohm-strom');
  await enableTeacher(page);
  await page.getByRole('button', { name: 'Teilen' }).click();
  await expect(page.getByRole('dialog', { name: 'Aufgabe teilen' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('Präsentationsmodus bei 320 px: Leiste bricht um, Titel bleibt lesbar, Reiter erreichbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/meter');
  await enableTeacher(page);
  await page.getByRole('button', { name: 'Präsentationsmodus' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-presentation', '');
  // Titel umbricht nach Wörtern (nicht ein Buchstabe pro Zeile), die Leiste bleibt niedrig
  const title = page.getByRole('heading', { level: 1 });
  expect((await title.boundingBox())!.width).toBeGreaterThan(70);
  expect((await title.boundingBox())!.height).toBeLessThan(250);
  const overflow = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const name of ['Versuch teilen', 'Präsentationsmodus', 'Einstellungen']) {
    const box = (await page.getByRole('button', { name }).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // Leiste klebt nicht: nach dem Scrollen verdeckt sie den Inhalt nicht
  // (kein mouse.wheel: das kennt mobiles WebKit nicht)
  await page.locator('#module-panel > *').last().scrollIntoViewIfNeeded();
  await expect(page.getByRole('tab', { name: 'Entdecken' })).not.toBeInViewport();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`keine WCAG-Verstöße: Glossar (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./#/glossar');
    await expect(page.getByRole('heading', { level: 1, name: 'Glossar' })).toBeVisible();
    await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
  });

  test(`keine WCAG-Verstöße: Teilen-Fenster (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./#/ohm?seed=123&t=ohm-strom');
    await enableTeacher(page);
    await page.getByRole('button', { name: 'Teilen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Aufgabe teilen' });
    await expect(dialog).toBeVisible();
    // Einblenden abwarten, sonst misst axe den Kontrast mitten in der Überblendung
    await dialog.evaluate('(el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))');
    await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
  });

  test(`keine WCAG-Verstöße: Versuch teilen und Schüleransicht (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./#/led');
    await enableTeacher(page);
    await page.getByRole('button', { name: 'Versuch teilen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Versuch teilen' });
    await expect(dialog).toBeVisible();
    await dialog.evaluate('(el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))');
    await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
    // Fokus zurück auf den Knopf
    await dialog.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByRole('button', { name: 'Versuch teilen' })).toBeFocused();
    await page.goto('./#/led?ansicht=entdecken&farbe=blue&u=6');
    await expect(page.getByText('Von deiner Lehrkraft eingestellt')).toBeVisible();
    await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
  });
}

test('Lehrercode: Schüler können den Lehrermodus ohne Code nicht einschalten', async ({ page }) => {
  test.skip(!TEACHER_CODE, 'Build ohne LEHRERCODE: Lehrermodus ist frei schaltbar');
  await page.goto('./#/ohm?seed=123&t=ohm-strom');
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  const sw = page.getByRole('switch', { name: /Lehrermodus/ });
  await sw.click();
  await expect(sw).not.toBeChecked();
  await page.getByLabel('Lehrercode').fill('falsch-geraten');
  await page.getByRole('button', { name: 'Freischalten' }).click();
  const field = page.getByLabel('Lehrercode');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toBeFocused();
  await expect(sw).not.toBeChecked();
  // Formular mit Fehlermeldung offen: keine WCAG-Verstöße
  await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
  await page.getByLabel('Lehrercode').fill(TEACHER_CODE);
  await page.getByRole('button', { name: 'Freischalten' }).click();
  await expect(sw).toBeChecked();
  await expect(sw).toBeFocused();
  await expect.poll(() => axe(page), { timeout: 5000 }).toEqual([]);
  // Nach dem Neuladen bleibt das Gerät freigeschaltet, bis man sich abmeldet.
  await page.reload();
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await expect(page.getByRole('switch', { name: /Lehrermodus/ })).toBeChecked();
  await page.getByRole('button', { name: 'Lehrermodus auf diesem Gerät abmelden' }).click();
  await expect(page.getByRole('switch', { name: /Lehrermodus/ })).not.toBeChecked();
  await expect(page.getByRole('switch', { name: /Lehrermodus/ })).toBeFocused();
});
