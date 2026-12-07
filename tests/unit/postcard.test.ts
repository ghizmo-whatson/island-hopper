import { describe, expect, it } from 'vitest';
import { buildPostcard, postcardText } from '../../src/lib/postcard';

describe('postcard', () => {
  it('writes the example from the spec, line by line, in trip order', () => {
    expect(postcardText(buildPostcard(['nicosia', 'troodos', 'paphos']))).toBe(
      'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
    );
  });

  it('uses the singular for one stop', () => {
    expect(buildPostcard(['larnaca']).signOff).toBe('1 stop, 0 regrets.');
  });
});
