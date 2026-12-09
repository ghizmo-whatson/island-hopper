import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

function setup() {
  const user = userEvent.setup();
  render(<App />);
  const trip = () => screen.getByRole('region', { name: 'My Trip' });
  const add = async (name: string) =>
    user.click(
      within(screen.getByRole('region', { name: 'Destinations' })).getByRole('button', {
        name: new RegExp(`Add ${name}`),
      }),
    );
  return { user, trip, add };
}

afterEach(() => vi.restoreAllMocks());

describe('Trip postcard', () => {
  it('offers the button only when the trip has a stop', async () => {
    const { add } = setup();
    expect(screen.queryByRole('button', { name: 'Write my postcard' })).not.toBeInTheDocument();
    await add('Nicosia');
    expect(screen.getByRole('button', { name: 'Write my postcard' })).toBeInTheDocument();
  });

  it('shows the postcard, keeps it current and closes it when the trip is empty', async () => {
    const { user, trip, add } = setup();
    await add('Nicosia');
    await add('Troodos');
    await add('Paphos');
    await user.click(screen.getByRole('button', { name: 'Write my postcard' }));

    const card = within(trip()).getByRole('article');
    expect(within(card).getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeInTheDocument();
    expect(within(card).getByText('Nicosia → Troodos → Paphos')).toBeInTheDocument();
    expect(within(card).getByText('🏙️⛰️🏛️')).toBeInTheDocument();
    expect(within(card).getByText('3 stops, 0 regrets.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move Paphos up' }));
    expect(within(card).getByText('Nicosia → Paphos → Troodos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Troodos from My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(within(trip()).getByText('1 stop, 0 regrets.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(within(trip()).queryByRole('article')).not.toBeInTheDocument();
    await add('Larnaca');
    expect(within(trip()).queryByRole('article')).not.toBeInTheDocument();
  });

  it('copies the postcard and reports success', async () => {
    const { user, trip, add } = setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await add('Nicosia');
    await add('Troodos');
    await user.click(screen.getByRole('button', { name: 'Write my postcard' }));
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(writeText).toHaveBeenCalledWith('Greetings from Cyprus!\nNicosia → Troodos\n🏙️⛰️\n2 stops, 0 regrets.');
    expect(within(trip()).getByRole('status')).toHaveTextContent('Postcard copied.');
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(within(trip()).getByRole('status')).toHaveTextContent('Postcard copied.');
  });

  it('reports a copy failure', async () => {
    const { user, trip, add } = setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await add('Nicosia');
    await user.click(screen.getByRole('button', { name: 'Write my postcard' }));
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(within(trip()).getByRole('status')).toHaveTextContent(
      "Couldn't copy. Select the text and copy it yourself.",
    );
  });

  it('is closed after a reload while the trip stays', async () => {
    const { user, add } = setup();
    await add('Nicosia');
    await user.click(screen.getByRole('button', { name: 'Write my postcard' }));
    cleanup();
    render(<App />);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Write my postcard' })).toBeInTheDocument();
  });
});
