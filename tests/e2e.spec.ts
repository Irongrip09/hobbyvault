import { expect, test } from '@playwright/test';

test('paint flow: search catalogue, add to My Paints, survives reload', async ({ page }) => {
  await page.goto('/#/paints');
  await page.fill('#catalogue-search', 'abaddon');
  await expect(page.locator('#catalogue-grid .card[data-name="Abaddon Black"]')).toBeVisible();
  const swatch = await page
    .locator('#catalogue-grid .card[data-name="Abaddon Black"] .swatch')
    .getAttribute('style');
  expect(swatch).toContain('#000000');

  await page.click('#catalogue-grid .card[data-name="Abaddon Black"] [data-action="add-paint"]');
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(1);

  await page.fill('#catalogue-search', 'mephiston');
  await page.click('#catalogue-grid .card[data-name="Mephiston Red"] [data-action="add-paint"]');
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(2);

  await page.reload();
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(2);
});

test('army flow: create army, 2 units, points total, paint chips owned/not-owned', async ({ page }) => {
  // own one paint first so one assigned paint is "owned"
  await page.goto('/#/paints');
  await page.fill('#catalogue-search', 'Abaddon Black');
  await page.click('#catalogue-grid .card[data-name="Abaddon Black"] [data-action="add-paint"]');
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(1);

  await page.goto('/#/armies');
  await page.fill('#new-army-form [name="name"]', 'Raven Guard');
  await page.fill('#new-army-form [name="faction"]', 'Adeptus Astartes');
  await page.click('#new-army-form button[type="submit"]');
  await expect(page.locator('#army-list .card[data-id]')).toHaveCount(1);

  await page.click('[data-action="add-unit"]');
  await page.click('[data-action="add-unit"]');
  const rows = page.locator('#army-list div[data-unit]');
  await expect(rows).toHaveCount(2);
  await rows.nth(0).locator('.unit-name').fill('Intercessors');
  await rows.nth(0).locator('.unit-name').dispatchEvent('change');
  await rows.nth(0).locator('.unit-points').fill('100');
  await rows.nth(0).locator('.unit-points').dispatchEvent('change');
  await rows.nth(1).locator('.unit-name').fill('Captain');
  await rows.nth(1).locator('.unit-name').dispatchEvent('change');
  await rows.nth(1).locator('.unit-points').fill('90');
  await rows.nth(1).locator('.unit-points').dispatchEvent('change');
  await expect(page.locator('#army-list .chip').first()).toContainText('190 pts');

  await page.fill('.paint-search', 'abaddon');
  await page.click('[data-action="assign-paint"][data-name="Abaddon Black"]');
  await page.fill('.paint-search', 'mephiston');
  await page.click('[data-action="assign-paint"][data-name="Mephiston Red"]');
  await expect(page.locator('[data-role="assigned-paints"] .chip-owned')).toHaveCount(1);
  await expect(page.locator('[data-role="assigned-paints"] .chip-missing')).toHaveCount(1);

  await page.reload();
  await expect(page.locator('#army-list .chip').first()).toContainText('190 pts');
  await expect(page.locator('[data-role="assigned-paints"] .chip')).toHaveCount(2);
});

test('offline reload works (service worker serves the app)', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto('/#/paints');
  await page.fill('#catalogue-search', 'Nuln Oil');
  await page.click('#catalogue-grid .card[data-name="Nuln Oil"] [data-action="add-paint"]');
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(1);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#inventory .card[data-id]')).toHaveCount(1);
  await expect(page.locator('#catalogue-grid .card').first()).toBeVisible();
});

test('layout renders at phone 390x844 and desktop 1280x800 with screenshots', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('nav.md\\:hidden')).toBeVisible(); // bottom nav on phone
  await expect(page.locator('nav.hidden.md\\:flex')).toBeHidden(); // sidebar hidden on phone
  await page.screenshot({ path: 'screenshots/step9-phone.png' });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('nav.hidden.md\\:flex')).toBeVisible(); // sidebar on desktop
  await expect(page.locator('nav.md\\:hidden')).toBeHidden(); // bottom nav hidden on desktop
  await page.screenshot({ path: 'screenshots/step9-desktop.png' });
});
