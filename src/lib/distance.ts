import { findDestination } from '../data/destinations';
import type { Trip } from './trip';

const EARTH_RADIUS_KM = 6371;

interface Point {
  lat: number;
  lon: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle (haversine) distance in kilometres between two coordinates. */
export function haversineKm(a: Point, b: Point): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Unrounded sum of the great-circle legs between consecutive stops, in trip order. */
export function tripDistanceKm(trip: Trip): number {
  const points = trip.flatMap((id) => findDestination(id)?.coordinates ?? []);
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineKm(points[i - 1]!, points[i]!);
  }
  return total;
}

/** "Distance: ~N km", rounded once at the end. Empty until the trip has two stops. */
export function formatDistance(trip: Trip): string {
  if (trip.length < 2) return '';
  return `Distance: ~${Math.round(tripDistanceKm(trip))} km`;
}
