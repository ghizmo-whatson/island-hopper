import { describe, expect, it } from 'vitest';
import { DESTINATIONS } from '../../src/data/destinations';
import { formatDistance, haversineKm, tripDistanceKm } from '../../src/lib/distance';

describe('haversineKm', () => {
  it('is zero for the same point', () => {
    expect(haversineKm({ lat: 35, lon: 33 }, { lat: 35, lon: 33 })).toBe(0);
  });

  it('is about 111 km for one degree of latitude', () => {
    expect(haversineKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111.19, 1);
  });
});

describe('formatDistance', () => {
  it('shows nothing for an empty trip', () => {
    expect(formatDistance([])).toBe('');
  });

  it('shows nothing for a single stop', () => {
    expect(formatDistance(['nicosia'])).toBe('');
  });

  it('formats the example trip as ~142 km', () => {
    expect(formatDistance(['nicosia', 'paphos', 'troodos'])).toBe('Distance: ~142 km');
  });

  it('follows the trip order', () => {
    expect(formatDistance(['nicosia', 'troodos', 'paphos'])).toBe('Distance: ~97 km');
  });

  it('handles removals', () => {
    expect(formatDistance(['nicosia', 'troodos'])).toBe('Distance: ~51 km');
    expect(formatDistance(['paphos', 'troodos'])).toBe('Distance: ~46 km');
  });

  it('handles additions', () => {
    expect(formatDistance(['nicosia', 'paphos'])).toBe('Distance: ~97 km');
    expect(formatDistance(['nicosia', 'paphos', 'troodos', 'larnaca'])).toBe('Distance: ~210 km');
  });

  it('totals all six destinations as ~303 km', () => {
    const order = ['nicosia', 'larnaca', 'limassol', 'paphos', 'troodos', 'ayia-napa'];
    expect(order.sort()).toEqual(DESTINATIONS.map((d) => d.id).sort());
    expect(formatDistance(['nicosia', 'larnaca', 'limassol', 'paphos', 'troodos', 'ayia-napa'])).toBe('Distance: ~303 km');
  });

  it('rounds once at the end, not leg by leg', () => {
    const trip = ['nicosia', 'paphos', 'troodos'];
    const legs = [tripDistanceKm(trip.slice(0, 2)), tripDistanceKm(trip.slice(1))];
    expect(legs.map(Math.round).reduce((a, b) => a + b)).toBe(143);
    expect(formatDistance(trip)).toBe('Distance: ~142 km');
  });
});
