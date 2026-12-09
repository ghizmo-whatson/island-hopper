import { forwardRef } from 'react';
import type { Postcard } from '../lib/postcard';

interface PostcardViewProps {
  postcard: Postcard;
  onCopy: () => void;
  onClose: () => void;
}

const PostcardView = forwardRef<HTMLHeadingElement, PostcardViewProps>(function PostcardView(
  { postcard, onCopy, onClose },
  headingRef,
) {
  return (
    <section className="postcard" aria-labelledby="postcard-heading">
      <h3 id="postcard-heading" ref={headingRef} tabIndex={-1} className="postcard__heading">
        {postcard.heading}
      </h3>
      <p className="postcard__route">{postcard.route}</p>
      {/* Decorative: the stop names above already carry the meaning. */}
      <p className="postcard__emojis" aria-hidden="true">
        {postcard.emojis}
      </p>
      <p className="postcard__signoff">{postcard.signOff}</p>
      <div className="postcard__actions">
        <button type="button" className="button button--primary" onClick={onCopy}>
          Copy postcard
        </button>
        <button type="button" className="button" onClick={onClose}>
          Close postcard
        </button>
      </div>
    </section>
  );
});

export default PostcardView;
