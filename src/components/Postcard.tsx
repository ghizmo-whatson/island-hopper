import { buildPostcard, postcardText } from '../lib/postcard';
import type { Trip } from '../lib/trip';

interface PostcardProps {
  trip: Trip;
  onCopy: (text: string) => void;
}

export default function Postcard({ trip, onCopy }: PostcardProps) {
  const postcard = buildPostcard(trip);

  return (
    <section className="postcard" aria-labelledby="postcard-heading">
      <h3 id="postcard-heading" className="postcard__greeting">
        {postcard.greeting}
      </h3>
      <p>{postcard.route}</p>
      {/* Decorative: the route above already names every stop. */}
      <p className="postcard__emojis" aria-hidden="true">
        {postcard.emojis}
      </p>
      <p>{postcard.signOff}</p>
      <button type="button" className="button postcard__copy" onClick={() => onCopy(postcardText(postcard))}>
        Copy postcard
      </button>
    </section>
  );
}
