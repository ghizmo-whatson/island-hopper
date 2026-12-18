import { describe, expect, it } from 'vitest';
import { buildPostcard, postcardText } from '../../src/lib/postcard';

describe('buildPostcard', () => {
  it('writes the example postcard for Nicosia, Troodos, Paphos', () => {
    const postcard = buildPostcard(['nicosia', 'troodos', 'paphos']);
    expect(postcardText(postcard).split('\n')).toEqual([
      'Greetings from Cyprus!',
      'Nicosia → Troodos → Paphos',
      '🏙️⛰️🏛️',
      '3 stops, 0 regrets.',
    ]);
  });

  it('uses the singular sign-off for one stop', () => {
    expect(buildPostcard(['larnaca']).signOff).toBe('1 stop, 0 regrets.');
  });

  it('follows trip order', () => {
    expect(buildPostcard(['paphos', 'nicosia']).route).toBe('Paphos → Nicosia');
  });
});
