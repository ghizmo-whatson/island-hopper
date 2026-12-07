import { expect, test } from './fixtures';

test('write and copy a trip postcard', async ({ page, context, shot, caption, highlight }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const write = page.getByRole('button', { name: 'Write my postcard' });
  const card = page.getByRole('region', { name: 'Greetings from Cyprus!' });
  const copy = page.getByRole('button', { name: 'Copy postcard' });
  const status = page.getByRole('status');
  const add = (name: string) => page.getByRole('button', { name: `Add ${name} to My Trip` }).click();

  await caption('Empty trip: no Write my postcard button');
  await expect(write).toHaveCount(0);
  await page.getByRole('region', { name: 'My Trip' }).scrollIntoViewIfNeeded();
  await shot('empty-trip');

  for (const name of ['Nicosia', 'Troodos', 'Paphos']) await add(name);
  await write.click();
  await caption('The postcard, in trip order');
  await highlight(card);
  await shot('postcard');

  await copy.click();
  await expect(status).toHaveText('Postcard copied.');
  await caption('Copied, and announced in the status message');
  await highlight(status);
  await shot('copied');

  await page.getByRole('button', { name: 'Move Paphos up' }).click();
  await caption('Reordering updates the open postcard');
  await highlight(card);
  await shot('reordered');

  for (const name of ['Larnaca', 'Limassol', 'Ayia Napa']) await add(name);
  await caption('All six stops: the route wraps');
  await highlight(card);
  await shot('six-stops');

  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
  });
  await copy.click();
  await expect(status).toHaveText("Couldn't copy. Select the text and copy it yourself.");
  await caption('Copy failure (simulated)');
  await highlight(status);
  await shot('copy-failed');

  await page.reload();
  await expect(card).toHaveCount(0);
  await caption('After reload: postcard closed, trip kept');
  await page.getByRole('region', { name: 'My Trip' }).scrollIntoViewIfNeeded();
  await shot('after-reload');
});
