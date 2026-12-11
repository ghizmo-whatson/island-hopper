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
  for (const name of names) {
    await user.click(screen.getByRole('button', { name: `Add ${name} to My Trip` }));
  }
}

const write = () => screen.getByRole('button', { name: 'Write my postcard' });

function mockClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard');
});

describe('Trip postcard', () => {
  it('offers the button only when the trip has a stop', async () => {
    const { user } = setup();
    expect(screen.queryByRole('button', { name: 'Write my postcard' })).not.toBeInTheDocument();
    await add(user, 'Paphos');
    expect(within(screen.getByRole('region', { name: 'My Trip' })).getByRole('button', { name: 'Write my postcard' })).toBeInTheDocument();
  });

  it('shows the example postcard with a heading, and hides the emoji line from screen readers', async () => {
    const { user } = setup();
    await add(user, 'Nicosia', 'Troodos', 'Paphos');
    expect(screen.queryByRole('heading', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();
    await user.click(write());

    expect(screen.getByRole('heading', { name: 'Greetings from Cyprus!' })).toBeInTheDocument();
    expect(screen.getByText('Nicosia → Troodos → Paphos')).toBeInTheDocument();
    const emojis = screen.getByText('🏙️⛰️🏛️');
    expect(emojis).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('3 stops, 0 regrets.')).toBeInTheDocument();
  });

  it('uses the singular sign-off for one stop', async () => {
    const { user } = setup();
    await add(user, 'Paphos');
    await user.click(write());
    expect(screen.getByText('1 stop, 0 regrets.')).toBeInTheDocument();
  });

  it('updates straight away and closes when the trip becomes empty', async () => {
    const { user } = setup();
    await add(user, 'Nicosia', 'Paphos');
    await user.click(write());

    await add(user, 'Troodos');
    expect(screen.getByText('Nicosia → Paphos → Troodos')).toBeInTheDocument();
    expect(screen.getByText('3 stops, 0 regrets.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move Troodos up' }));
    expect(screen.getByText('Nicosia → Troodos → Paphos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Nicosia from My Trip' }));
    expect(screen.getByText('Troodos → Paphos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Troodos from My Trip' }));
    await user.click(screen.getByRole('button', { name: 'Remove Paphos from My Trip' }));
    expect(screen.queryByRole('heading', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();

    // It stays closed when a stop is added again.
    await add(user, 'Larnaca');
    expect(screen.queryByRole('heading', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();
  });

  it('closes when the trip is reset', async () => {
    const { user } = setup();
    await add(user, 'Paphos');
    await user.click(write());
    await user.click(screen.getByRole('button', { name: 'Reset trip' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset trip' }));
    await add(user, 'Larnaca');
    expect(screen.queryByRole('heading', { name: 'Greetings from Cyprus!' })).not.toBeInTheDocument();
  });

  it('copies the text and announces it, again on a second press', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const { user } = setup();
    mockClipboard(writeText);
    await add(user, 'Nicosia', 'Troodos', 'Paphos');
    await user.click(write());

    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(writeText).toHaveBeenCalledWith('Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.');
    expect(screen.getByRole('status')).toHaveTextContent('Postcard copied.');
    const first = screen.getByRole('status').textContent;

    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(screen.getByRole('status')).toHaveTextContent('Postcard copied.');
    expect(screen.getByRole('status').textContent).not.toBe(first);
  });

  it('says so when copying fails', async () => {
    const { user } = setup();
    mockClipboard(() => Promise.reject(new Error('denied')));
    await add(user, 'Paphos');
    await user.click(write());
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy. Select the text and copy it yourself.");
  });

  it('says so when the clipboard is unavailable', async () => {
    const { user } = setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    await add(user, 'Paphos');
    await user.click(write());
    await user.click(screen.getByRole('button', { name: 'Copy postcard' }));
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy. Select the text and copy it yourself.");
  });
});
