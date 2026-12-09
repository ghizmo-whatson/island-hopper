import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

function setup() {
  const user = userEvent.setup();
  render(<App />);
  return { user };
}

async function add(user: ReturnType<typeof userEvent.setup>, ...names: string[]) {
  for (const name of names) await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
}

const trip = () => screen.getByRole('region', { name: 'My Trip' });
const write = () => screen.queryByRole('button', { name: 'Write my postcard' });

afterEach(() => vi.restoreAllMocks());

describe('Trip postcard', () => {
  it('offers the action only when the trip has a stop', async () => {
    const { user } = setup();
    expect(write()).not.toBeInTheDocument();
    await add(user, 'Nicosia');
    expect(write()).toBeInTheDocument();
  });

  it('shows the postcard line by line', async () => {
    const { user } = setup();
    await add(user, 'Nicosia', 'Troodos', 'Paphos');
    await user.click(write()!);
    const card = within(trip()).getByRole('article');
    expect(within(card).getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeInTheDocument();
    expect(card).toHaveTextContent('Nicosia → Troodos → Paphos');
    expect(card).toHaveTextContent('🏙️⛰️🏛️');
    expect(card).toHaveTextContent('3 stops, 0 regrets.');
  });

  it('uses the singular sign-off for one stop', async () => {
    const { user } = setup();
    await add(user, 'Paphos');
    await user.click(write()!);
    expect(screen.getByText('1 stop, 0 regrets.')).toBeInTheDocument();
  });

  it('updates live and closes when the trip is empty', async () => {
    const { user } = setup();
    await add(user, 'Nicosia', 'Paphos');
    await user.click(write()!);
    await user.click(screen.getByRole('button', { name: 'Move Paphos up' }));
    expect(screen.getByText('Paphos → Nicosia')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(screen.getByText('1 stop, 0 regrets.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await add(user, 'Larnaca');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('copies the text and announces it, again on repeat', async () => {
    const { user } = setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await add(user, 'Nicosia');
    await user.click(write()!);
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(writeText).toHaveBeenCalledWith('Greetings from Cyprus!\nNicosia\n🏙️\n1 stop, 0 regrets.');
    const status = within(trip()).getByRole('status');
    expect(status).toHaveTextContent('Postcard copied.');
    const first = status.textContent;
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(status).toHaveTextContent('Postcard copied.');
    expect(status.textContent).not.toBe(first);
  });

  it('reports a copy failure', async () => {
    const { user } = setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await add(user, 'Nicosia');
    await user.click(write()!);
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(within(trip()).getByRole('status')).toHaveTextContent("Couldn't copy. Select the text and copy it yourself.");
  });

  it('is closed after a reload while the trip stays', async () => {
    const { user } = setup();
    await add(user, 'Nicosia');
    await user.click(write()!);
    render(<App />);
    expect(screen.getAllByRole('region', { name: 'My Trip' })).toHaveLength(2);
    expect(screen.getAllByRole('article', { hidden: true })).toHaveLength(1);
  });
});
