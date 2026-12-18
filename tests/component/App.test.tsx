import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../src/App';
import { TRIP_STORAGE_KEY } from '../../src/lib/storage';

function setup() {
  const user = userEvent.setup();
  render(<App />);
  return { user };
}

function tripRegion() {
  return screen.getByRole('region', { name: 'My Trip' });
}

/** Destination names in trip order, read from each stop's accessible Remove button. */
function tripStops() {
  return within(tripRegion())
    .queryAllByRole('button', { name: /^Remove .+ from My Trip$/ })
    .map((button) => button.getAttribute('aria-label')?.replace(/^Remove (.+) from My Trip$/, '$1'));
}

describe('Island Hopper', () => {
  it('shows the heading, subtitle and all six destinations', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: /Island Hopper/ })).toBeInTheDocument();
    expect(screen.getByText('Build a little Cyprus adventure.')).toBeInTheDocument();

    const destinations = screen.getByRole('region', { name: 'Destinations' });
    const names = within(destinations)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(names).toEqual(['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']);
    expect(within(destinations).getAllByRole('img')).toHaveLength(6);
  });

  it('starts with an empty trip and zero stops', () => {
    setup();
    expect(within(tripRegion()).getByText('0 stops')).toBeInTheDocument();
    expect(within(tripRegion()).getByText(/Your trip is empty/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset trip' })).not.toBeInTheDocument();
  });

  it('adds destinations, updates the stop count and announces the change', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(within(tripRegion()).getByText('1 stop')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Added Paphos to My Trip.');

    await user.click(screen.getByRole('button', { name: 'Add Troodos to My Trip' }));
    expect(within(tripRegion()).getByText('2 stops')).toBeInTheDocument();
    expect(tripStops()).toEqual(['Paphos', 'Troodos']);
  });

  it('does not add the same destination twice', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    const added = screen.getByRole('button', { name: 'Paphos is in My Trip' });
    expect(added).toHaveAttribute('aria-disabled', 'true');

    await user.click(added);
    expect(tripStops()).toEqual(['Paphos']);
    expect(within(tripRegion()).getByText('1 stop')).toBeInTheDocument();
  });

  it('removes a destination from the trip', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add Nicosia to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Add Larnaca to My Trip' }));

    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));

    expect(tripStops()).toEqual(['Larnaca']);
    expect(within(tripRegion()).getByText('1 stop')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Removed Nicosia from My Trip.');
    expect(screen.getByRole('button', { name: 'Add Nicosia to My Trip' })).toBeInTheDocument();
  });

  it('reorders stops with Move up and Move down buttons', async () => {
    const { user } = setup();
    for (const name of ['Nicosia', 'Paphos', 'Troodos']) {
      await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
    }

    expect(screen.getByRole('button', { name: 'Move Nicosia up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Troodos down' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Move Troodos up' }));
    expect(tripStops()).toEqual(['Nicosia', 'Troodos', 'Paphos']);
    expect(screen.getByRole('status')).toHaveTextContent('Moved Troodos to stop 2 of 3.');

    await user.click(screen.getByRole('button', { name: 'Move Nicosia down' }));
    expect(tripStops()).toEqual(['Troodos', 'Nicosia', 'Paphos']);
  });

  it('keeps focus on the moved stop so it can be moved again by keyboard', async () => {
    const { user } = setup();
    for (const name of ['Nicosia', 'Paphos', 'Troodos']) {
      await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
    }

    screen.getByRole('button', { name: 'Move Troodos up' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Move Troodos up' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(tripStops()).toEqual(['Troodos', 'Nicosia', 'Paphos']);
    // Move up is now disabled, so focus moves to the stop's other move button.
    expect(screen.getByRole('button', { name: 'Move Troodos down' })).toHaveFocus();
  });

  it('asks for confirmation before resetting and restores focus when cancelled', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add Limassol to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));

    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Reset your trip?' });
    expect(dialog).toHaveAccessibleDescription('This removes all 2 stops from My Trip.');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(tripStops()).toEqual(['Limassol', 'Paphos']);
    expect(screen.getByRole('button', { name: 'Reset trip' })).toHaveFocus();
  });

  it('cancels the reset confirmation with Escape', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add Limassol to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(tripStops()).toEqual(['Limassol']);
    expect(screen.getByRole('button', { name: 'Reset trip' })).toHaveFocus();
  });

  it('resets the trip after confirmation', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add Limassol to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));

    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));

    expect(tripStops()).toEqual([]);
    expect(within(tripRegion()).getByText('0 stops')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Trip reset.');
    expect(screen.getByRole('heading', { level: 2, name: 'My Trip' })).toHaveFocus();
    expect(JSON.parse(localStorage.getItem(TRIP_STORAGE_KEY) ?? 'null')).toEqual([]);
  });

  it('saves the trip and restores it on the next visit', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add Troodos to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Add Ayia Napa to My Trip' }));

    expect(JSON.parse(localStorage.getItem(TRIP_STORAGE_KEY) ?? 'null')).toEqual(['troodos', 'ayia-napa']);
  });

  it('loads a previously saved trip', () => {
    localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(['ayia-napa', 'nicosia']));
    setup();
    expect(tripStops()).toEqual(['Ayia Napa', 'Nicosia']);
    expect(within(tripRegion()).getByText('2 stops')).toBeInTheDocument();
  });

  it('shows the trip on a map of Cyprus, numbered in trip order', async () => {
    const { user } = setup();
    const map = within(tripRegion()).getByRole('img', { name: /^Map of Cyprus/ });
    expect(map).toHaveAccessibleName('Map of Cyprus showing the six destinations. Your trip has no stops yet.');
    expect(map.querySelectorAll('[data-place]')).toHaveLength(6);

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(map).toHaveAccessibleName('Map of Cyprus showing your trip: Paphos.');

    await user.click(screen.getByRole('button', { name: 'Add Nicosia to My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Move Nicosia up' }));
    expect(map).toHaveAccessibleName('Map of Cyprus showing your route: Nicosia, then Paphos.');
    expect(map.querySelector('[data-place="nicosia"] .trip-map__number')).toHaveTextContent('1');
    expect(map.querySelector('[data-place="paphos"] .trip-map__number')).toHaveTextContent('2');
    expect(map.querySelector('[data-place="troodos"] .trip-map__number')).toBeNull();
    expect(map.querySelector('.trip-map__route')).toBeInTheDocument();
  });
});

describe('Route distance', () => {
  const add = async (user: ReturnType<typeof userEvent.setup>, names: string[]) => {
    for (const name of names) {
      await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
    }
  };
  const distanceLine = () => within(tripRegion()).queryByText(/^Distance: /);
  /** The distance line's own live region: polite, and not the status message region. */
  const distanceRegion = () => {
    const region = tripRegion().querySelector('[aria-live="polite"]');
    if (!region) throw new Error('distance live region missing');
    return region;
  };

  it('shows no distance for an empty trip or a single stop', async () => {
    const { user } = setup();
    expect(distanceLine()).not.toBeInTheDocument();
    await add(user, ['Nicosia']);
    expect(distanceLine()).not.toBeInTheDocument();
    expect(distanceRegion()).toBeEmptyDOMElement();
  });

  it('shows ~142 km for Nicosia, Paphos, Troodos and ~97 km after moving Troodos up', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos', 'Troodos']);
    expect(distanceLine()).toHaveTextContent('Distance: ~142 km');
    await user.click(screen.getByRole('button', { name: 'Move Troodos up' }));
    expect(tripStops()).toEqual(['Nicosia', 'Troodos', 'Paphos']);
    expect(distanceLine()).toHaveTextContent('Distance: ~97 km');
    expect(within(tripRegion()).queryByText('Distance: ~142 km')).not.toBeInTheDocument();
  });

  it('updates after removing a middle stop (~51 km) or the first stop (~46 km)', async () => {
    const first = setup();
    await add(first.user, ['Nicosia', 'Paphos', 'Troodos']);
    await first.user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(distanceLine()).toHaveTextContent('Distance: ~51 km');
  });

  it('updates after removing the first stop (~46 km)', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos', 'Troodos']);
    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(distanceLine()).toHaveTextContent('Distance: ~46 km');
  });

  it('updates as stops are added: ~97 km, ~142 km, ~210 km', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos']);
    expect(distanceLine()).toHaveTextContent('Distance: ~97 km');
    await add(user, ['Troodos']);
    expect(distanceLine()).toHaveTextContent('Distance: ~142 km');
    await add(user, ['Larnaca']);
    expect(distanceLine()).toHaveTextContent('Distance: ~210 km');
  });

  it('totals all six destinations as ~303 km', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Larnaca', 'Limassol', 'Paphos', 'Troodos', 'Ayia Napa']);
    expect(distanceLine()).toHaveTextContent('Distance: ~303 km');
  });

  it('computes the distance of a saved trip in its saved order', () => {
    localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(['nicosia', 'troodos', 'paphos']));
    setup();
    expect(distanceLine()).toHaveTextContent('Distance: ~97 km');
    expect(tripStops()).toEqual(['Nicosia', 'Troodos', 'Paphos']);
  });

  it('keeps the distance while the reset confirmation is showing and after Cancel, and removes it after confirming', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos', 'Troodos']);
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    expect(screen.getByRole('alertdialog', { name: 'Reset your trip?' })).toBeInTheDocument();
    expect(distanceLine()).toHaveTextContent('Distance: ~142 km');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(distanceLine()).toHaveTextContent('Distance: ~142 km');
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));
    expect(distanceLine()).not.toBeInTheDocument();
    expect(distanceRegion()).toBeEmptyDOMElement();
  });

  it('puts the new distance in its own polite live region and leaves the status messages unchanged', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos']);
    const region = distanceRegion();
    expect(region).not.toHaveAttribute('role', 'status');
    expect(region).toHaveTextContent('Distance: ~97 km');

    await user.click(screen.getByRole('button', { name: 'Add Troodos to My Trip' }));
    expect(distanceRegion()).toBe(region); // the same element, so the change is announced
    expect(region).toHaveTextContent('Distance: ~142 km');
    expect(screen.getByRole('status')).toHaveTextContent(/^Added Troodos to My Trip\.$/);

    await user.click(screen.getByRole('button', { name: 'Move Troodos up' }));
    expect(screen.getByRole('status')).toHaveTextContent(/^Moved Troodos to stop 2 of 3\.$/);
    await user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(screen.getByRole('status')).toHaveTextContent(/^Removed Paphos from My Trip\.$/);
  });

  it('leaves the live region untouched when the distance does not change, and empties it when the trip is empty', async () => {
    const { user } = setup();
    await add(user, ['Nicosia', 'Paphos', 'Troodos']);
    const region = distanceRegion();
    const before = region.textContent;
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(region.textContent).toBe(before);

    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));
    expect(region.textContent).toBe('');
    expect(screen.getByRole('status')).toHaveTextContent('Trip reset. All stops removed.');
  });
});
