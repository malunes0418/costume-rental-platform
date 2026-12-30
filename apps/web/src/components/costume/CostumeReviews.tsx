"use client";

import Link from "next/link";
import { useState } from "react";

import { Rating } from "@/components/snap/Rating";
import type { Review } from "@/lib/costumes";

const SHOWN = 4;

type CostumeReviewsProps = {
  reviews: Review[] | null;
  failed: boolean;
  avgRating: number | null;
  ratingCount: number;
};

export function CostumeReviews({ reviews, failed, avgRating, ratingCount }: CostumeReviewsProps) {
  const [all, setAll] = useState(false);
  const list = all ? reviews ?? [] : (reviews ?? []).slice(0, SHOWN);

  return (
    <section id="reviews" className="border-t border-line pt-7">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 className="m-0 text-[27px]">From people who wore it</h2>
        {avgRating && ratingCount ? (
          <span className="flex items-center gap-2 font-semibold">
            <Rating value={avgRating} />
            {avgRating.toFixed(1)} from {ratingCount} {ratingCount === 1 ? "rental" : "rentals"}
          </span>
        ) : null}
      </div>
      {failed ? (
        <p className="m-0">The reviews didn&apos;t load. Refresh to try again.</p>
      ) : reviews && reviews.length === 0 ? (
        <p className="m-0">Nobody has reviewed it yet. You&apos;d be the first.</p>
      ) : (
        <div className="grid gap-x-9 gap-y-6 md:grid-cols-2">
          {list.map((review) => (
            <article key={review.id}>
              <div className="flex items-center gap-2.5">
                {review.User?.id ? (
                  <Link href={`/users/${review.User.id}`} className="font-bold no-underline hover:underline">
                    {review.User.name || "A renter"}
                  </Link>
                ) : (
                  <strong>A renter</strong>
                )}
                <Rating value={review.rating} />
              </div>
              {review.comment ? <p className="m-0 mt-1 max-w-[48ch] whitespace-pre-line">{review.comment}</p> : null}
            </article>
          ))}
        </div>
      )}
      {!all && (reviews?.length ?? 0) > SHOWN ? (
        <button type="button" onClick={() => setAll(true)} className="text-link mt-4 border-0 bg-transparent p-0">
          Read all {reviews?.length}
        </button>
      ) : null}
    </section>
  );
}
