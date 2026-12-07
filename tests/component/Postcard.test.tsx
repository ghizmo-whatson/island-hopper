import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

async function setup(...names: string[]) {
  const user = userEvent.setup(); // also installs a clipboard stub
  render(<App />);
  for (const name of names) {
    await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
  }
  return { user };
}

const write = () => screen.queryByRole('button', { name: 'Write my postcard' });
const postcard = () => screen.queryByRole('region', { name: 'Greetings from Cyprus!' });
const lines = () => Array.from(postcard()!.querySelectorAll('h3, p'), (line) => line.textContent);

describe('Trip postcard', () => {
  it('offers Write my postcard in My Trip only when there is a stop', async () => {
    const { user } = await setup();
    expect(write()).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    const trip = screen.getByRole('region', { name: 'My Trip' });
    expect(within(trip).getByRole('button', { name: 'Write my postcard' })).toBeInTheDocument();
    expect(postcard()).not.toBeInTheDocument();
  });

  it('shows the example postcard with a heading and a decorative emoji line', async () => {
    const { user } = await setup('Nicosia', 'Troodos', 'Paphos');
    await user.click(write()!);

    expect(screen.getByRole('heading', { level: 3, name: 'Greetings from Cyprus!' })).toBeInTheDocument();
    expect(lines()).toEqual([
      'Greetings from Cyprus!',
      'Nicosia → Troodos → Paphos',
      '🏙️⛰️🏛️',
      '3 stops, 0 regrets.',
    ]);
    expect(within(postcard()!).getByText('🏙️⛰️🏛️')).toHaveAttribute('aria-hidden', 'true');
  });

  it('follows the trip as stops are added, reordered and removed', async () => {
    const { user } = await setup('Nicosia');
    await user.click(write()!);
    expect(lines()[3]).toBe('1 stop, 0 regrets.');

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(lines().slice(1)).toEqual(['Nicosia → Paphos', '🏙️🏛️', '2 stops, 0 regrets.']);

    await user.click(screen.getByRole('button', { name: 'Move Paphos up' }));
    expect(lines().slice(1, 3)).toEqual(['Paphos → Nicosia', '🏛️🏙️']);

    await user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(lines().slice(1)).toEqual(['Nicosia', '🏙️', '1 stop, 0 regrets.']);
  });

  it('closes when the last stop is removed and stays closed afterwards', async () => {
    const { user } = await setup('Nicosia');
    await user.click(write()!);

    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(postcard()).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Paphos to My Trip' }));
    expect(postcard()).not.toBeInTheDocument();
  });

  it('closes when the trip is reset', async () => {
    const { user } = await setup('Nicosia');
    await user.click(write()!);
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));
    expect(postcard()).not.toBeInTheDocument();
  });

  it('copies the text and announces it, again on a second press', async () => {
    const { user } = await setup('Nicosia', 'Troodos', 'Paphos');
    await user.click(write()!);
    const copy = screen.getByRole('button', { name: 'Copy postcard' });
    const status = screen.getByRole('status');

    await user.click(copy);
    await vi.waitFor(() => expect(status).toHaveTextContent('Postcard copied.'));
    expect(await navigator.clipboard.readText()).toBe(
      'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
    );

    await user.click(copy);
    expect(status).toBeEmptyDOMElement();
    await vi.waitFor(() => expect(status).toHaveTextContent('Postcard copied.'));
  });

  it('says how to copy by hand when copying fails', async () => {
    const { user } = await setup('Nicosia');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    await user.click(write()!);
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));

    await vi.waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy. Select the text and copy it yourself."),
    );
  });
});
