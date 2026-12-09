import { describe, expect, it } from 'vitest';
import { buildPostcard, postcardText } from '../../src/lib/postcard';

const stops = [
  { name: 'Nicosia', emoji: '🏙️' },
  { name: 'Troodos', emoji: '⛰️' },
  { name: 'Paphos', emoji: '🏛️' },
];

describe('postcard', () => {
  it('builds the example postcard in trip order', () => {
    expect(postcardText(buildPostcard(stops))).toBe(
      'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
    );
  });

  it('uses the singular sign-off for one stop', () => {
    expect(buildPostcard(stops.slice(0, 1)).signOff).toBe('1 stop, 0 regrets.');
  });
});
