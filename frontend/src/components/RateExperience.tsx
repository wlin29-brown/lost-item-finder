import { useState } from "react";

// 1 to 5 crayon stars once you get your stuff back
// only saved in this browser for now (no backend yet)
export function RateExperience({ listingId }: { listingId: string }) {
  const key = `rating:${listingId}`;
  const [rating, setRating] = useState(() => {
    try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
  });

  function rate(stars: number) {
    setRating(stars);
    try { localStorage.setItem(key, String(stars)); } catch { /* private mode */ }
  }

  return (
    <fieldset className="rate">
      <legend>Got it back? Rate how it went!</legend>
      <div className="rate__stars">
        {[1, 2, 3, 4, 5].map((stars) => (
          <label key={stars} className={stars <= rating ? "rate__star rate__star--on" : "rate__star"}>
            <input type="radio" name={key} value={stars} checked={rating === stars} onChange={() => rate(stars)} />
            <span className="visually-hidden">{stars} star{stars === 1 ? "" : "s"}</span>
          </label>
        ))}
      </div>
      {rating > 0 && <p className="rate__thanks" role="status">Thanks! You gave it {rating} out of 5.</p>}
    </fieldset>
  );
}
