import { describe, expect, it } from 'vitest';
import { buildPostcard, postcardText } from '../../src/lib/postcard';

describe('postcard', () => {
  it('builds the example postcard in trip order', () => {
    expect(postcardText(buildPostcard(['nicosia', 'troodos', 'paphos']))).toBe(
      'Greetings from Cyprus!\nNicosia → Troodos → Paphos\n🏙️⛰️🏛️\n3 stops, 0 regrets.',
    );
  });

  it('uses the singular for one stop', () => {
    expect(buildPostcard(['paphos']).signOff).toBe('1 stop, 0 regrets.');
  });
});
