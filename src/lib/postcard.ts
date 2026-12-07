import { findDestination } from '../data/destinations';
import { formatStopCount, type Trip } from './trip';

export interface Postcard {
  greeting: string;
  route: string;
  emojis: string;
  signOff: string;
}

/** Derives the postcard from the trip. It has no state of its own. */
export function buildPostcard(trip: Trip): Postcard {
  const stops = trip.map((id) => findDestination(id)).filter((destination) => destination !== undefined);
  return {
    greeting: 'Greetings from Cyprus!',
    route: stops.map((stop) => stop.name).join(' → '),
    emojis: stops.map((stop) => stop.emoji).join(''),
    signOff: `${formatStopCount(stops.length)}, 0 regrets.`,
  };
}

export function postcardText({ greeting, route, emojis, signOff }: Postcard): string {
  return [greeting, route, emojis, signOff].join('\n');
}
