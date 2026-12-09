import { buildPostcard, postcardText } from "../lib/postcard";
import type { Trip } from "../lib/trip";

interface PostcardProps {
  trip: Trip;
  onCopy: (text: string) => void;
}

export default function Postcard({ trip, onCopy }: PostcardProps) {
  const { heading, route, emojis, signOff } = buildPostcard(trip);
  return (
    <div className="postcard">
      <div className="postcard__card">
        <h3 className="postcard__heading">{heading}</h3>
        <p className="postcard__route">{route}</p>
        <p className="postcard__emojis" aria-hidden="true">
          {emojis}
        </p>
        <p className="postcard__signoff">{signOff}</p>
      </div>
      <button
        type="button"
        className="button"
        onClick={() => onCopy(postcardText(trip))}
      >
        Copy postcard
      </button>
    </div>
  );
}
