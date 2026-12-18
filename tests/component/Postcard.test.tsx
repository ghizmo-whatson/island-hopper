import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { TRIP_STORAGE_KEY } from '../../src/lib/storage';

function setup(initialTrip?: string[]) {
  if (initialTrip) window.localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(initialTrip));
  const user = userEvent.setup();
  render(<App />);
  return { user };
}

const tripRegion = () => screen.getByRole('region', { name: 'My Trip' });
const writeButton = () => screen.queryByRole('button', { name: 'Write my postcard' });
const postcard = () => screen.getByRole('region', { name: 'Greetings from Cyprus!' });

describe('Trip postcard', () => {
  it('offers the postcard only when the trip has a stop', async () => {
    const { user } = setup();
    expect(writeButton()).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(within(tripRegion()).getByRole('button', { name: 'Write my postcard' })).toBeInTheDocument();
  });

  it('shows the example postcard line by line', async () => {
    const { user } = setup(['nicosia', 'troodos', 'paphos']);
    await user.click(writeButton()!);
    const card = within(postcard());
    expect(card.getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeInTheDocument();
    const lines = Array.from(postcard().querySelectorAll('p')).map((p) => p.textContent);
    expect(lines).toEqual(['Nicosia → Troodos → Paphos', '🏙️⛰️🏛️', '3 stops, 0 regrets.']);
  });

  it('uses the singular sign-off for one stop', async () => {
    const { user } = setup(['larnaca']);
    await user.click(writeButton()!);
    expect(within(postcard()).getByText('1 stop, 0 regrets.')).toBeInTheDocument();
  });

  it('updates when stops change and closes when the trip becomes empty', async () => {
    const { user } = setup(['nicosia', 'troodos', 'paphos']);
    await user.click(writeButton()!);

    await user.click(screen.getByRole('button', { name: 'Move Paphos up' }));
    expect(within(postcard()).getByText('Nicosia → Paphos → Troodos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(within(postcard()).getByText('Paphos → Troodos')).toBeInTheDocument();
    expect(within(postcard()).getByText('2 stops, 0 regrets.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Larnaca to My Trip' }));
    expect(within(postcard()).getByText('Paphos → Troodos → Larnaca')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));
    expect(screen.queryByRole('region', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();

    // It stays closed when the trip is rebuilt.
    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(screen.queryByRole('region', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();
    expect(writeButton()).toBeInTheDocument();
  });

  it('copies the postcard text and announces it, again on a second press', async () => {
    const { user } = setup(['nicosia', 'troodos', 'paphos']);
    await user.click(writeButton()!);
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));

    expect(await navigator.clipboard.readText()).toBe(
      'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
    );
    const first = (await screen.findByRole('status')).textContent;
    expect(first).toContain('Postcard copied.');

    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    const second = (await screen.findByRole('status')).textContent;
    expect(second).toContain('Postcard copied.');
    expect(second).not.toBe(first);
  });

  it('reports when copying fails', async () => {
    const { user } = setup(['nicosia']);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(writeButton()!);
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(await screen.findByText(/Couldn't copy\. Select the text and copy it yourself\./)).toBeInTheDocument();
  });

  it('is not saved: a fresh visit starts with the postcard closed and the trip intact', async () => {
    const { user } = setup(['nicosia', 'paphos']);
    await user.click(writeButton()!);
    expect(postcard()).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(TRIP_STORAGE_KEY)!)).toEqual(['nicosia', 'paphos']);
    expect(window.localStorage.length).toBe(1);
  });

  it('can be opened and copied with the keyboard', async () => {
    const { user } = setup(['nicosia']);
    writeButton()!.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Greetings from Cyprus!' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Copy postcard' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText(/Postcard copied\./)).toBeInTheDocument();
  });
});
