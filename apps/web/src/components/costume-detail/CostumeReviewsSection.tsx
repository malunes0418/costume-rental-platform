"use client";

import { StarFilledIcon } from "@radix-ui/react-icons";

import { cn } from "@/lib/utils";
import { resolveApiAsset } from "@/lib/assets";
import type { Review } from "@/lib/costumes";

function StarRating({ rating, className }: { rating: number; className?: string }) {
  const rounded = Math.round(rating);

  return (
    <div className={cn("flex items-center gap-0.5", className)} aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <StarFilledIcon
          key={star}
          className={cn("size-3.5", star <= rounded ? "text-primary" : "text-muted-foreground/25")}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

interface CostumeReviewsSectionProps {
  reviews: Review[];
  avgRating: number | null;
  ratingCount: number;
  starDistribution: number[];
  highRatingPercent: number | null;
  formatReviewDate: (value?: string) => string | null;
  reviewerInitials: (name?: string | null) => string;
}

export function CostumeReviewsSection({
  reviews,
  avgRating,
  ratingCount,
  starDistribution,
  highRatingPercent,
  formatReviewDate,
  reviewerInitials
}: CostumeReviewsSectionProps) {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      {reviews.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {avgRating ? (
              <div className="flex items-baseline gap-2 sm:w-36 sm:shrink-0">
                <p className="font-display text-3xl font-semibold tabular-nums text-foreground">{avgRating.toFixed(1)}</p>
                <p className="text-sm text-muted-foreground">
                  {ratingCount} review{ratingCount === 1 ? "" : "s"}
                </p>
              </div>
            ) : null}
            <div className="min-w-0 flex-1 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = starDistribution[star - 1];
                const percent = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;

                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-3 shrink-0 tabular-nums text-muted-foreground">{star}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className="rating-bar-fill h-full" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="w-5 shrink-0 text-right tabular-nums text-muted-foreground">{count}</span>
                  </div>
                );
              })}
            </div>
            {highRatingPercent !== null ? (
              <p className="text-sm text-muted-foreground sm:max-w-[9rem]">{highRatingPercent}% rated 4 stars or higher.</p>
            ) : null}
          </div>

          <div className="divide-y divide-border border-t border-border">
            {reviews.map((review) => {
              const reviewDate = formatReviewDate(review.created_at);

              return (
                <article key={review.id} className="py-5 first:pt-4">
                  <div className="flex items-start gap-3">
                    {review.User?.avatar_url ? (
                      <img
                        src={resolveApiAsset(review.User.avatar_url)}
                        alt=""
                        className="size-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                        {reviewerInitials(review.User?.name)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium text-foreground">{review.User?.name || "Guest"}</p>
                        <StarRating rating={review.rating} />
                      </div>
                      {reviewDate ? <p className="mt-0.5 text-xs text-muted-foreground">{reviewDate}</p> : null}
                      {review.comment ? (
                        <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          No reviews yet. Rent it and be the first to say how it wore.
        </p>
      )}
    </div>
  );
}
