import { expect, test } from './fixtures';

test('write and copy a trip postcard', async ({ page, context, shot, caption, highlight }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const trip = page.getByRole('region', { name: 'My Trip' });
  await caption('Empty trip: no postcard button');
  await expect(page.getByRole('button', { name: 'Write my postcard' })).toHaveCount(0);
  await shot('empty-no-button');

  for (const name of ['Nicosia', 'Troodos', 'Paphos']) {
    await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
  }
  const write = page.getByRole('button', { name: 'Write my postcard' });
  await highlight(write);
  await caption('With stops, Write my postcard appears');
  await shot('button-visible');

  await write.click();
  const card = trip.getByRole('article');
  await expect(card).toContainText('3 stops, 0 regrets.');
  await highlight(card);
  await caption('The postcard matches the example');
  await shot('postcard');

  await page.getByRole('button', { name: 'Move Paphos up' }).click();
  await expect(card).toContainText('Nicosia → Paphos → Troodos');
  await caption('Reordering updates the postcard straight away');
  await shot('reordered');

  await page.getByRole('button', { name: 'Copy postcard' }).click();
  await expect(trip.getByRole('status')).toHaveText('Postcard copied.');
  await caption('Copy postcard confirms in the status message');
  await shot('copied');
});
