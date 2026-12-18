import { expect, test } from './fixtures';

// Walkthrough for issue 11: route distance. Evidence only; the real tests are in tests/component and tests/e2e.

test('route distance', async ({ page, shot, caption, highlight }) => {
  const trip = page.getByRole('region', { name: 'My Trip' });
  const line = (text: string) => trip.getByText(text, { exact: true });
  const add = (name: string) => page.getByRole('button', { name: `Add ${name} to My Trip` }).click();

  await page.goto('/');
  await expect(trip.getByText('0 stops')).toBeVisible();
  await caption('Criterion 1: empty trip, no distance line');
  await highlight(trip.getByText(/Your trip is empty/));
  await shot('01-empty-no-distance');

  await add('Nicosia');
  await expect(trip.getByText('1 stop')).toBeVisible();
  await caption('Decision: a single stop shows no distance (confirmed: hide until two stops)');
  await highlight(trip.getByText('1 stop'));
  await shot('02-one-stop-no-distance');

  await add('Paphos');
  await expect(line('Distance: ~97 km')).toBeVisible();
  await add('Troodos');
  await expect(line('Distance: ~142 km')).toBeVisible();
  await caption('Criterion 2: Nicosia, Paphos, Troodos shows Distance: ~142 km');
  await highlight(line('Distance: ~142 km'));
  await shot('03-three-stops-142');

  await page.getByRole('button', { name: 'Move Troodos up' }).click();
  await expect(line('Distance: ~97 km')).toBeVisible();
  await caption('Criterion 3: after Move Troodos up, without reload: Distance: ~97 km');
  await highlight(line('Distance: ~97 km'));
  await shot('04-reordered-97');

  await page.reload();
  await expect(line('Distance: ~97 km')).toBeVisible();
  await expect(trip.getByRole('listitem').nth(1)).toContainText('Troodos');
  await caption('Criterion 6: after reload, still ~97 km with Nicosia, Troodos, Paphos in order');
  await highlight(line('Distance: ~97 km'));
  await shot('05-reload-97');

  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Yes, reset trip' }).click();
  await expect(trip.getByText('0 stops')).toBeVisible();

  await add('Nicosia');
  await add('Paphos');
  await expect(line('Distance: ~97 km')).toBeVisible();
  await add('Troodos');
  await expect(line('Distance: ~142 km')).toBeVisible();
  await caption('Criterion 5: Nicosia, Paphos (~97 km) then add Troodos: ~142 km');
  await highlight(line('Distance: ~142 km'));
  await shot('06-add-troodos-142');
  await add('Larnaca');
  await expect(line('Distance: ~210 km')).toBeVisible();
  await caption('Criterion 5: then add Larnaca: ~210 km');
  await highlight(line('Distance: ~210 km'));
  await shot('07-add-larnaca-210');

  await page.getByRole('button', { name: 'Remove Larnaca from My Trip' }).click();
  await expect(line('Distance: ~142 km')).toBeVisible();
  await page.getByRole('button', { name: 'Remove Paphos from My Trip' }).click();
  await expect(line('Distance: ~51 km')).toBeVisible();
  await caption('Criterion 4: Nicosia, Paphos, Troodos then remove Paphos: ~51 km');
  await highlight(line('Distance: ~51 km'));
  await shot('08-remove-paphos-51');

  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Yes, reset trip' }).click();
  await expect(trip.getByText('0 stops')).toBeVisible();
  await add('Nicosia');
  await add('Paphos');
  await add('Troodos');
  await expect(line('Distance: ~142 km')).toBeVisible();
  await page.getByRole('button', { name: 'Remove Nicosia from My Trip' }).click();
  await expect(line('Distance: ~46 km')).toBeVisible();
  await caption('Criterion 4: from the original trip, remove Nicosia: ~46 km');
  await highlight(line('Distance: ~46 km'));
  await shot('09-remove-nicosia-46');

  // Criterion 7, from the original trip again.
  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Yes, reset trip' }).click();
  await expect(trip.getByText('0 stops')).toBeVisible();
  await add('Nicosia');
  await add('Paphos');
  await add('Troodos');
  await expect(line('Distance: ~142 km')).toBeVisible();
  await page.getByRole('button', { name: 'Reset trip' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Reset your trip?' })).toBeVisible();
  await caption('Criterion 7: while the reset confirmation is showing, ~142 km stays');
  await highlight(line('Distance: ~142 km'));
  await shot('10-confirming-reset-142');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(line('Distance: ~142 km')).toBeVisible();
  await caption('Criterion 7: after Cancel, still ~142 km');
  await highlight(line('Distance: ~142 km'));
  await shot('11-cancel-reset-142');
  await page.getByRole('button', { name: 'Reset trip' }).click();
  await page.getByRole('button', { name: 'Yes, reset trip' }).click();
  await expect(trip.getByText('0 stops')).toBeVisible();
  await expect(trip.getByText(/Distance:/)).toHaveCount(0);
  await caption('Criterion 7: after Yes, reset trip, the distance is gone');
  await highlight(trip.getByText(/Your trip is empty/));
  await shot('12-reset-confirmed-gone');
  await page.reload();
  await expect(trip.getByText('0 stops')).toBeVisible();
  await expect(trip.getByText(/Distance:/)).toHaveCount(0);
  await caption('Criterion 7: still gone after reload');
  await highlight(trip.getByText(/Your trip is empty/));
  await shot('13-reset-reload-gone');

  for (const name of ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']) await add(name);
  await expect(line('Distance: ~303 km')).toBeVisible();
  await caption('Edge case: all six destinations in order: Distance: ~303 km (also the 320 px check on the small run)');
  await highlight(line('Distance: ~303 km'));
  await shot('14-six-stops-303');
});
