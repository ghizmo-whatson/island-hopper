import { expect, test } from '@playwright/test';

const ALL = ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa'];

test('the postcard is closed after a reload but the trip stays', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Nicosia to My Trip' }).click();
  await page.getByRole('button', { name: 'Write my postcard' }).click();
  await expect(page.getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeVisible();

  await page.reload();

  await expect(page.getByRole('heading', { name: 'Greetings from Cyprus!' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove Nicosia from My Trip' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write my postcard' })).toBeVisible();
});

test('the postcard can be opened and copied with the keyboard only', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Paphos to My Trip' }).focus();
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Write my postcard' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Copy postcard' }).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('status')).toHaveText('Postcard copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Greetings from Cyprus!\nPaphos\n🏛️\n1 stop, 0 regrets.',
  );
});

test.describe('at 320 CSS pixels wide', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('a six-stop postcard does not overflow', async ({ page }) => {
    await page.goto('/');
    for (const name of ALL) {
      await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
    }
    await page.getByRole('button', { name: 'Write my postcard' }).click();
    await expect(page.getByText('6 stops, 0 regrets.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy postcard' })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
