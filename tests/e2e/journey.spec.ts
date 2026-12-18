import { expect, test, type Page } from '@playwright/test';

// Each Playwright test gets a fresh browser context, so localStorage starts empty.

function trip(page: Page) {
  return page.getByRole('region', { name: 'My Trip' });
}

async function expectStops(page: Page, names: string[]) {
  const items = trip(page).getByRole('listitem');
  await expect(items).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(items.nth(index)).toContainText(name);
  }
}

test('plan, reorder, remove and reset a trip', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Island Hopper/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Destinations' }).getByRole('heading', { level: 3 })).toHaveCount(6);
  await expect(trip(page).getByText('0 stops')).toBeVisible();

  await page.getByRole('button', { name: 'Add Nicosia to My Trip' }).click();
  await page.getByRole('button', { name: 'Add Paphos to My Trip' }).click();
  await page.getByRole('button', { name: 'Add Troodos to My Trip' }).click();
  await expect(trip(page).getByText('3 stops')).toBeVisible();
  await expectStops(page, ['Nicosia', 'Paphos', 'Troodos']);

  await page.getByRole('button', { name: 'Move Troodos up' }).click();
  await expectStops(page, ['Nicosia', 'Troodos', 'Paphos']);
  await expect(page.getByRole('status')).toHaveText('Moved Troodos to stop 2 of 3.');

  await page.getByRole('button', { name: 'Remove Nicosia from My Trip' }).click();
  await expectStops(page, ['Troodos', 'Paphos']);
  await expect(trip(page).getByText('2 stops')).toBeVisible();

  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expectStops(page, ['Troodos', 'Paphos']);

  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Yes, reset trip' }).click();
  await expect(trip(page).getByText('0 stops')).toBeVisible();
  await expect(trip(page).getByText(/Your trip is empty/)).toBeVisible();
});

test('the trip survives a page reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Ayia Napa to My Trip' }).click();
  await page.getByRole('button', { name: 'Add Larnaca to My Trip' }).click();
  await page.getByRole('button', { name: 'Move Larnaca up' }).click();
  await expectStops(page, ['Larnaca', 'Ayia Napa']);

  await page.reload();

  await expectStops(page, ['Larnaca', 'Ayia Napa']);
  await expect(trip(page).getByText('2 stops')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Larnaca is in My Trip' })).toBeVisible();
});

test('the trip can be built and reordered with the keyboard only', async ({ page }) => {
  await page.goto('/');

  const addLimassol = page.getByRole('button', { name: 'Add Limassol to My Trip' });
  await addLimassol.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Add Troodos to My Trip' }).focus();
  await page.keyboard.press('Space');
  await expectStops(page, ['Limassol', 'Troodos']);

  await page.getByRole('button', { name: 'Move Troodos up' }).focus();
  await page.keyboard.press('Enter');
  await expectStops(page, ['Troodos', 'Limassol']);
  await expect(page.getByRole('button', { name: 'Move Troodos down' })).toBeFocused();

  await page.getByRole('button', { name: 'Reset trip' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Reset trip' })).toBeFocused();
});

test.describe('at 320 CSS pixels wide', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('has no horizontal scrolling and all controls remain usable', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add Ayia Napa to My Trip' }).click();
    await page.getByRole('button', { name: 'Add Paphos to My Trip' }).click();

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(320);

    const moveUp = page.getByRole('button', { name: 'Move Paphos up' });
    await moveUp.scrollIntoViewIfNeeded();
    await expect(moveUp).toBeInViewport();
    await moveUp.click();
    await expectStops(page, ['Paphos', 'Ayia Napa']);
  });
});

test('write a postcard, copy it, and find it closed after a reload', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Write my postcard' })).toHaveCount(0);

  for (const name of ['Nicosia', 'Paphos', 'Troodos']) {
    await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
  }
  await page.getByRole('button', { name: 'Move Troodos up' }).click();
  await page.getByRole('button', { name: 'Write my postcard' }).click();

  const card = page.getByRole('region', { name: 'Greetings from Cyprus!' });
  await expect(card.getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeVisible();
  await expect(card).toContainText('Nicosia → Troodos → Paphos');
  await expect(card).toContainText('3 stops, 0 regrets.');

  await page.getByRole('button', { name: 'Copy postcard' }).click();
  await expect(page.getByRole('status')).toContainText('Postcard copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
  );

  await page.reload();
  await expect(card).toHaveCount(0);
  await expect(trip(page).getByText('3 stops')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write my postcard' })).toBeVisible();
});

test.describe('postcard at 320 CSS pixels wide', () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test('a six-stop postcard does not overflow and can be copied', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    for (const name of ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']) {
      await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
    }
    await page.getByRole('button', { name: 'Write my postcard' }).click();
    await page.getByRole('button', { name: 'Copy postcard' }).click();
    await expect(page.getByRole('status')).toContainText('Postcard copied.');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });
});
