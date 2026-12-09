import { describe, expect, it } from 'vitest';
import { buildPostcard, postcardText } from '../../src/lib/postcard';

describe('postcard', () => {
  it('writes the example postcard line by line', () => {
    expect(postcardText(['nicosia', 'troodos', 'paphos']).split('\n')).toEqual([
      'Greetings from Cyprus!',
      'Nicosia → Troodos → Paphos',
      '🏙️⛰️🏛️',
      '3 stops, 0 regrets.',
    ]);
  });

  it('uses the singular sign-off for one stop', () => {
    expect(buildPostcard(['paphos']).signOff).toBe('1 stop, 0 regrets.');
    expect(buildPostcard(['paphos']).route).toBe('Paphos');
  });

  it('follows the trip order', () => {
    expect(buildPostcard(['paphos', 'nicosia']).route).toBe('Paphos → Nicosia');
  });
});
