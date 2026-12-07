import { expect, test, type Page } from '@playwright/test';

const postcard = (page: Page) => page.getByRole('region', { name: 'Greetings from Cyprus!' });

test('copies the postcard to the real clipboard, and a reload closes it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  for (const name of ['Nicosia', 'Troodos', 'Paphos']) {
    await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
  }
  await page.getByRole('button', { name: 'Write my postcard' }).click();
  await page.getByRole('button', { name: 'Copy postcard' }).click();

  await expect(page.getByRole('status')).toHaveText('Postcard copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
  );

  await page.reload();
  await expect(postcard(page)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'My Trip' }).getByRole('listitem')).toHaveCount(3);
});

test.describe('at 320 CSS pixels wide', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('all six stops fit, and the keyboard can open and copy the postcard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    for (const name of ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']) {
      await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
    }

    await page.getByRole('button', { name: 'Write my postcard' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Copy postcard' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('Postcard copied.');

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const overflows = await postcard(page).evaluate((card) =>
      [card, ...card.querySelectorAll('*')].some((element) => element.scrollWidth > element.clientWidth + 1),
    );
    expect(overflows).toBe(false);
  });
});
