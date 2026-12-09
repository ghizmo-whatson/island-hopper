import { findDestination } from "../data/destinations";
import { formatStopCount, type Trip } from "./trip";

export interface Postcard {
  heading: string;
  route: string;
  emojis: string;
  signOff: string;
}

/** Derives the postcard from the trip. It has no state of its own. */
export function buildPostcard(trip: Trip): Postcard {
  const destinations = trip.flatMap((id) => {
    const destination = findDestination(id);
    return destination ? [destination] : [];
  });
  return {
    heading: "Greetings from Cyprus!",
    route: destinations.map((destination) => destination.name).join(" → "),
    emojis: destinations.map((destination) => destination.emoji).join(""),
    signOff: `${formatStopCount(destinations.length)}, 0 regrets.`,
  };
}

/** The postcard as plain text, one line per part. */
export function postcardText(trip: Trip): string {
  const { heading, route, emojis, signOff } = buildPostcard(trip);
  return [heading, route, emojis, signOff].join("\n");
}
