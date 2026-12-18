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

test.describe('route distance', () => {
  const distance = (page: Page, text: string) => trip(page).getByText(text, { exact: true });

  async function add(page: Page, names: string[]) {
    for (const name of names) {
      await page.getByRole('button', { name: `Add ${name} to My Trip` }).click();
    }
  }

  test('shows no distance for an empty trip or a single stop', async ({ page }) => {
    await page.goto('/');
    await expect(trip(page).getByText(/Distance:/)).toHaveCount(0);
    await add(page, ['Nicosia']);
    await expect(trip(page).getByText('1 stop')).toBeVisible();
    await expect(trip(page).getByText(/Distance:/)).toHaveCount(0);
  });

  test('follows adding, reordering and removing stops', async ({ page }) => {
    await page.goto('/');
    await add(page, ['Nicosia', 'Paphos']);
    await expect(distance(page, 'Distance: ~97 km')).toBeVisible();
    await add(page, ['Troodos']);
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
    await add(page, ['Larnaca']);
    await expect(distance(page, 'Distance: ~210 km')).toBeVisible();
    await page.getByRole('button', { name: 'Remove Larnaca from My Trip' }).click();
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
    await page.getByRole('button', { name: 'Move Troodos up' }).click();
    await expectStops(page, ['Nicosia', 'Troodos', 'Paphos']);
    await expect(distance(page, 'Distance: ~97 km')).toBeVisible();
    await expect(trip(page).getByText('Distance: ~142 km')).toHaveCount(0);
  });

  test('removing a middle or first stop recalculates', async ({ page }) => {
    await page.goto('/');
    await add(page, ['Nicosia', 'Paphos', 'Troodos']);
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
    await page.getByRole('button', { name: 'Remove Paphos from My Trip' }).click();
    await expect(distance(page, 'Distance: ~51 km')).toBeVisible();

    await page.evaluate(() => localStorage.clear());
    await page.goto('/');
    await add(page, ['Nicosia', 'Paphos', 'Troodos']);
    await page.getByRole('button', { name: 'Remove Nicosia from My Trip' }).click();
    await expect(distance(page, 'Distance: ~46 km')).toBeVisible();
  });

  test('the reordered distance survives a reload', async ({ page }) => {
    await page.goto('/');
    await add(page, ['Nicosia', 'Paphos', 'Troodos']);
    await page.getByRole('button', { name: 'Move Troodos up' }).click();
    await expect(distance(page, 'Distance: ~97 km')).toBeVisible();
    await page.reload();
    await expectStops(page, ['Nicosia', 'Troodos', 'Paphos']);
    await expect(distance(page, 'Distance: ~97 km')).toBeVisible();
    await expect(trip(page).getByText('Distance: ~142 km')).toHaveCount(0);
  });

  test('stays through the reset confirmation and Cancel, and is gone after confirming and reloading', async ({ page }) => {
    await page.goto('/');
    await add(page, ['Nicosia', 'Paphos', 'Troodos']);
    await page.getByRole('button', { name: 'Reset trip' }).click();
    await expect(page.getByRole('alertdialog', { name: 'Reset your trip?' })).toBeVisible();
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
    await page.getByRole('button', { name: 'Reset trip' }).click();
    await page.getByRole('button', { name: 'Yes, reset trip' }).click();
    await expect(trip(page).getByText(/Distance:/)).toHaveCount(0);
    await page.reload();
    await expect(trip(page).getByText('0 stops')).toBeVisible();
    await expect(trip(page).getByText(/Distance:/)).toHaveCount(0);
  });

  test('works offline once the page has loaded', async ({ page, context }) => {
    await page.goto('/');
    await context.setOffline(true);
    await add(page, ['Nicosia', 'Paphos', 'Troodos']);
    await expect(distance(page, 'Distance: ~142 km')).toBeVisible();
  });

  test.describe('at 320 CSS pixels wide', () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test('shows the six-stop distance in full, without clipping or horizontal scrolling', async ({ page }) => {
      await page.goto('/');
      await add(page, ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']);
      const line = distance(page, 'Distance: ~303 km');
      await expect(line).toBeVisible();

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const fit = await line.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const panel = el.closest('section')!.getBoundingClientRect();
        const count = el.closest('section')!.querySelector('.trip__count')!.getBoundingClientRect();
        return {
          clipped: el.scrollWidth > el.clientWidth,
          insidePanel: box.left >= panel.left && box.right <= panel.right,
          overlapsCount: box.top < count.bottom && box.bottom > count.top,
        };
      });
      expect(fit).toEqual({ clipped: false, insidePanel: true, overlapsCount: false });

      const colours = await page.evaluate(() => {
        const text = (el: Element) => getComputedStyle(el).color;
        const section = document.querySelector('section.trip')!;
        return {
          line: text(section.querySelector('.trip__distance')!),
          body: text(section.querySelector('.trip__empty, .stop__name')!),
          background: getComputedStyle(section).backgroundColor,
        };
      });
      const luminance = (rgb: string) => {
        const [r, g, b] = rgb.match(/\d+/g)!.slice(0, 3).map((n) => {
          const c = Number(n) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const contrast = (a: string, b: string) => {
        const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi! + 0.05) / (lo! + 0.05);
      };
      expect(contrast(colours.line, colours.background)).toBeGreaterThanOrEqual(contrast(colours.body, colours.background));
    });
  });
});
