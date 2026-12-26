"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { CostumeCard } from "@/components/CostumeCard";
import { CostumeDetailLoadingStage } from "@/components/costume-detail/CostumeDetailLoadingStage";
import { CostumeActSection } from "@/components/costume-detail/CostumeActSection";
import { CostumeMobileActionBar } from "@/components/costume-detail/CostumeMobileActionBar";
import {
  CostumeCallSheet,
  CostumePurchasePanel
} from "@/components/costume-detail/CostumePurchasePanel";
import { CostumeReviewsSection } from "@/components/costume-detail/CostumeReviewsSection";
import { CostumeStageGallery } from "@/components/costume-detail/CostumeStageGallery";
import {
  ReservationWizard,
  type ReservationWizardIntent
} from "@/components/ReservationWizard";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { getFulfillmentPreferences, listSavedLocations, myWishlist } from "../../../lib/account";
import { ApiError } from "../../../lib/api";
import { resolveApiAsset } from "../../../lib/assets";
import { useAuth } from "../../../lib/auth";
import { useMessenger } from "@/lib/MessengerContext";
import {
  fulfillmentFeesForBookingMethods,
  FULFILLMENT_WINDOW_LABELS,
  normalizeSavedLocationId,
  resolveDeliveryBookingMethods,
  type FulfillmentPreferences,
  type SavedLocation
} from "../../../lib/fulfillment";
import {
  getCostume,
  listCostumeReviews,
  listCostumes,
  type Costume,
  type CostumeDetailResponse,
  type Review
} from "../../../lib/costumes";
import {
  calculateCostumePrice,
  countRentalDaysInclusive,
  getCostumePricingSummary
} from "../../../lib/pricing";
import {
  browseCategoryParam,
  displayCategory,
} from "@/components/marketplace/constants";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
  maximumFractionDigits: 0
});

function fmtMoney(value: number) {
  return `₱${currencyFormatter.format(Number(value) || 0)}`;
}

function formatReviewDate(value?: string) {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(parsed);
}

function reviewerInitials(name?: string | null) {
  if (!name?.trim()) return "G";

  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function computeStarDistribution(reviewList: Review[]) {
  const counts = [0, 0, 0, 0, 0];

  for (const review of reviewList) {
    const star = Math.round(review.rating);
    if (star >= 1 && star <= 5) {
      counts[star - 1] += 1;
    }
  }

  return counts;
}

function costumeFulfillmentLine(
  prefs: FulfillmentPreferences | null,
  locations: SavedLocation[]
): string {
  if (!prefs) return "Ships to you, then you send it back";

  const locationId = normalizeSavedLocationId(prefs.default_saved_location_id);
  const location = locationId ? locations.find((item) => item.id === locationId) : undefined;
  const city = location?.city?.trim();

  const outbound = prefs.default_delivery_window_slot
    ? `Ships to you · ${FULFILLMENT_WINDOW_LABELS[prefs.default_delivery_window_slot]}`
    : "Ships to you";
  const inbound = prefs.default_return_window_slot
    ? `You send it back · ${FULFILLMENT_WINDOW_LABELS[prefs.default_return_window_slot]}`
    : "You send it back";

  return [outbound, inbound, city].filter(Boolean).join(" · ");
}

function ownerIsApprovedVendor(owner: Costume["owner"]): boolean {
  if (!owner) return false;
  const status = "vendor_status" in owner ? (owner as { vendor_status?: string | null }).vendor_status : undefined;
  return status === "APPROVED";
}

export default function CostumeDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const { user, isLoading: isAuthLoading } = useAuth();
  const { openThread } = useMessenger();
  const router = useRouter();
  const searchParams = useSearchParams();
  const messageIntentConsumed = useRef(false);

  const [data, setData] = useState<CostumeDetailResponse | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [relatedItems, setRelatedItems] = useState<Costume[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(() => new Set());
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [fulfillmentPreferences, setFulfillmentPreferences] = useState<FulfillmentPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardIntent, setWizardIntent] = useState<ReservationWizardIntent>("reserve");
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  useEffect(() => {
    if (isAuthLoading) return;
    if (user?.role === "ADMIN") {
      router.replace("/admin");
    }
  }, [user, isAuthLoading, router]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getCostume(id)
      .then((detail) => {
        if (cancelled) return;
        setData(detail);
      })
      .catch((nextError: unknown) => {
        if (cancelled) return;
        setData(null);
        setError(nextError instanceof ApiError ? nextError.message : "Failed to load costume");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    listCostumeReviews(id)
      .then((nextReviews) => {
        if (cancelled) return;
        setReviews(nextReviews);
        setReviewsError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setReviews([]);
        setReviewsError("Reviews did not load. The costume is still here.");
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!user || user.role === "ADMIN") {
      setSavedLocations([]);
      setFulfillmentPreferences(null);
      return;
    }

    let cancelled = false;
    Promise.all([listSavedLocations(), getFulfillmentPreferences()])
      .then(([locations, prefs]) => {
        if (cancelled) return;
        setSavedLocations(locations);
        setFulfillmentPreferences(prefs);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || user.role === "ADMIN") {
      setIsWishlisted(false);
      setSavedIds(new Set());
      return;
    }

    let cancelled = false;
    myWishlist()
      .then((items) => {
        if (cancelled) return;
        const ids = new Set(items.map((item) => item.costume_id));
        setSavedIds(ids);
        setIsWishlisted(ids.has(id));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user, id]);

  useEffect(() => {
    const filterCategory = browseCategoryParam(data?.costume.category);
    if (!filterCategory) {
      setRelatedItems([]);
      return;
    }

    let cancelled = false;
    listCostumes({ category: filterCategory, pageSize: 8 })
      .then((response) => {
        if (cancelled) return;
        setRelatedItems(response.data.filter((costume) => costume.id !== id).slice(0, 4));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [data, id]);

  useEffect(() => {
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    if (startDateParam) {
      const parsed = new Date(startDateParam);
      if (!Number.isNaN(parsed.getTime())) {
        setStartDate(parsed);
      }
    }

    if (endDateParam) {
      const parsed = new Date(endDateParam);
      if (!Number.isNaN(parsed.getTime())) {
        setEndDate(parsed);
      }
    }
  }, [searchParams]);

  const images = data?.costume.CostumeImages ?? [];
  const galleryImages = images.map((image) => ({
    src: resolveApiAsset(image.image_url),
    alt: data?.costume.name || "Costume image",
    isPrimary: image.is_primary
  }));
  const isOwnCostume = Boolean(user && Number(data?.costume.owner_id) === Number(user.id));

  useEffect(() => {
    setSelectedImageIndex((currentIndex) => (currentIndex >= galleryImages.length ? 0 : currentIndex));
  }, [galleryImages.length]);

  const pricingSummary = useMemo(
    () => (data ? getCostumePricingSummary(data.costume) : null),
    [data]
  );
  const rentalDayCount = startDate && endDate ? countRentalDaysInclusive(startDate, endDate) : 0;
  const quote = data && rentalDayCount > 0 ? calculateCostumePrice(data.costume, rentalDayCount) : null;

  const starDistribution = useMemo(() => computeStarDistribution(reviews), [reviews]);
  const highRatingPercent = useMemo(() => {
    if (reviews.length === 0) return null;
    const highCount = reviews.filter((review) => review.rating >= 4).length;
    return Math.round((highCount / reviews.length) * 100);
  }, [reviews]);

  const vendorDisplayName = useMemo(() => {
    if (!data?.costume.owner) return "Vendor";
    return (
      data.costume.owner.VendorProfile?.business_name?.trim() ||
      data.costume.owner.name?.trim() ||
      "Vendor"
    );
  }, [data]);

  const ownerId = Number(data?.costume.owner_id);
  const canMessageVendor =
    !isOwnCostume && user?.role !== "ADMIN" && Number.isFinite(ownerId) && ownerId > 0;

  useEffect(() => {
    if (messageIntentConsumed.current) return;
    if (!searchParams.get("message")) return;
    if (isAuthLoading || !data) return;
    if (!user || isOwnCostume || user.role === "ADMIN") return;
    if (!Number.isFinite(ownerId) || ownerId <= 0) return;

    messageIntentConsumed.current = true;
    void (async () => {
      try {
        await openThread(
          { as: "renter", vendor_user_id: ownerId, costume_id: id },
          vendorDisplayName
        );
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "Could not open conversation");
      } finally {
        const next = new URLSearchParams(searchParams.toString());
        next.delete("message");
        const query = next.toString();
        router.replace(query ? `/costumes/${id}?${query}` : `/costumes/${id}`, { scroll: false });
      }
    })();
  }, [
    searchParams,
    isAuthLoading,
    data,
    user,
    isOwnCostume,
    ownerId,
    id,
    vendorDisplayName,
    openThread,
    router
  ]);

  async function handleMessageVendor() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/costumes/${id}?message=1`)}`);
      return;
    }
    if (!Number.isFinite(ownerId) || ownerId <= 0) {
      toast.error("This listing has no vendor to message.");
      return;
    }
    try {
      await openThread(
        { as: "renter", vendor_user_id: ownerId, costume_id: id },
        vendorDisplayName
      );
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Could not open conversation");
    }
  }

  function hasRentalDates() {
    if (startDate && endDate) return true;
    toast.message("Choose rental dates", {
      description: "Pick a start and end date before reserving this costume."
    });
    return false;
  }

  function openWizard(intent: ReservationWizardIntent) {
    if (isOwnCostume) return;
    if (!hasRentalDates()) return;
    if (!user) {
      const next = `/costumes/${id}`;
      toast.message(intent === "reserve" ? "Reserve this costume" : "Add to cart", {
        description: "Log in to reserve costumes and manage your cart.",
        action: {
          label: "Log in",
          onClick: () => window.location.assign(`/login?next=${encodeURIComponent(next)}`)
        }
      });
      return;
    }
    setWizardIntent(intent);
    setWizardOpen(true);
  }

  function handleAddToCart() {
    openWizard("cart");
  }

  if (user?.role === "ADMIN") {
    return (
      <p role="status" className="px-6 py-16 font-display text-2xl text-foreground">
        Opening admin
      </p>
    );
  }

  if (isLoading) {
    return <CostumeDetailLoadingStage />;
  }

  if (error || !data) {
    return (
      <div className="costume-detail-shell marketplace-shell flex flex-1 flex-col">
        <div className="marketplace-content">
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
            </ol>
          </nav>
          <LoadFailure
            title={error ? "This costume did not load" : "This costume is not available"}
            message={error ?? "It may be unpublished or the link is out of date."}
            onRetry={error ? () => {
              setIsLoading(true);
              setReloadKey((key) => key + 1);
            } : undefined}
          />
        </div>
      </div>
    );
  }

  const packagePricingNote =
    data.costume.pricing_mode === "PACKAGE"
      ? `${fmtMoney(Number(data.costume.package_unused_day_discount))} off per unused day and ${fmtMoney(Number(data.costume.package_extra_day_charge))} per extra day`
      : null;

  const shownCategory = displayCategory(data.costume);
  const browseCategory = browseCategoryParam(data.costume.category);

  const callSheetDetails = [
    { label: "Category", value: shownCategory || "Not specified" },
    { label: "Theme", value: data.costume.theme || "Not specified" },
    { label: "Size", value: data.costume.size || "Not specified" },
    { label: "Audience", value: data.costume.gender || "Flexible fit" }
  ];

  const metaLine = [shownCategory, data.costume.size, data.costume.theme]
    .filter(Boolean)
    .filter((value, index, values) => values.findIndex((item) => item?.toLowerCase() === value?.toLowerCase()) === index)
    .join(" · ");
  const categoryHref = browseCategory
    ? `/?category=${encodeURIComponent(browseCategory)}`
    : "/";

  const fulfillmentFee = data.effective_fulfillment
    ? fulfillmentFeesForBookingMethods(
        data.effective_fulfillment,
        resolveDeliveryBookingMethods(data.effective_fulfillment)
      )
    : 0;
  const pricingNote =
    data.costume.pricing_mode === "PACKAGE"
      ? `Package price covers ${data.costume.package_included_days} day${data.costume.package_included_days === 1 ? "" : "s"}. ${packagePricingNote}. ${
          fulfillmentFee > 0
            ? `Delivery and return add ${fmtMoney(fulfillmentFee)}.`
            : "Delivery and return are included."
        }`
      : fulfillmentFee > 0
        ? `The quote is the costume only. Delivery and return add ${fmtMoney(fulfillmentFee)}.`
        : startDate && endDate
          ? "Delivery and return are included."
          : "Delivery and return are included. Choose dates to see the costume price.";

  const purchasePanelProps = {
    name: data.costume.name,
    metaLine,
    priceAmount: pricingSummary?.amount ?? 0,
    priceLabel: pricingSummary?.label ?? "",
    pricingNote,
    quoteAmount: quote?.subtotal ?? null,
    rentalDayCount,
    startDate,
    endDate,
    onStartDateChange: setStartDate,
    onEndDateChange: setEndDate,
    vendorDisplayName,
    hasVendor: Boolean(data.costume.owner),
    vendorVerified: ownerIsApprovedVendor(data.costume.owner),
    fulfillmentLine: costumeFulfillmentLine(fulfillmentPreferences, savedLocations),
    breadcrumb: (
      <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-primary">
          Marketplace
        </Link>
        <span className="mx-1.5">/</span>
        {shownCategory ? (
          <Link href={categoryHref} className="hover:text-primary">
            {shownCategory}
          </Link>
        ) : (
          <span>Costume</span>
        )}
        <span className="mx-1.5">/</span>
        <span className="text-foreground">{data.costume.name}</span>
      </nav>
    ),
    isOwnCostume,
    isAddingToCart,
    onReserve: () => openWizard("reserve"),
    onAddToCart: () => void handleAddToCart(),
    onMessageVendor: canMessageVendor ? () => void handleMessageVendor() : undefined,
    formatMoney: fmtMoney
  };

  const stickyPriceAmount = fmtMoney(quote?.subtotal ?? pricingSummary?.amount ?? 0);
  const stickyPriceLabel =
    quote && rentalDayCount > 0
      ? `${rentalDayCount} day${rentalDayCount === 1 ? "" : "s"}`
      : pricingSummary?.label ?? "";

  return (
    <div className="costume-detail-shell marketplace-shell flex flex-1 flex-col">
      <div className="marketplace-content pb-28 xl:pb-16">
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(19rem,23rem)] xl:gap-12">
          <div className="space-y-10 xl:space-y-12">
            <CostumeStageGallery
              images={galleryImages}
              selectedIndex={selectedImageIndex}
              onSelect={setSelectedImageIndex}
              costumeId={id}
              ownerId={data.costume.owner_id}
              isWishlisted={isWishlisted}
              isOwnCostume={isOwnCostume}
            />

            <CostumePurchasePanel className="xl:hidden" showActions={false} {...purchasePanelProps} />

            <CostumeActSection title="Description" headingId="costume-description">
              {data.costume.description ? (
                <p className="max-w-prose whitespace-pre-line text-base leading-7 text-muted-foreground">
                  {data.costume.description}
                </p>
              ) : (
                <p className="max-w-prose text-base leading-7 text-muted-foreground">
                  No description has been added for this costume yet.
                </p>
              )}
            </CostumeActSection>

            <CostumeActSection
              title="Details"
              subtitle="Size, theme, and category."
              headingId="costume-details"
            >
              <CostumeCallSheet details={callSheetDetails} />
            </CostumeActSection>

            <CostumeActSection
              title="Reviews"
              subtitle={
                data.ratingCount > 0
                  ? `Based on ${data.ratingCount} review${data.ratingCount === 1 ? "" : "s"}`
                  : undefined
              }
              headingId="costume-reviews"
            >
              {reviewsError ? (
                <p role="status" className="mb-4 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                  {reviewsError}
                </p>
              ) : null}
              <CostumeReviewsSection
                reviews={reviews}
                avgRating={data.avgRating}
                ratingCount={data.ratingCount}
                starDistribution={starDistribution}
                highRatingPercent={highRatingPercent}
                formatReviewDate={formatReviewDate}
                reviewerInitials={reviewerInitials}
              />
            </CostumeActSection>

            {relatedItems.length > 0 ? (
              <CostumeActSection title="You may also like" headingId="costume-related">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {shownCategory ? (
                    <Link
                      href={categoryHref}
                      className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
                    >
                      More in {shownCategory}
                    </Link>
                  ) : (
                    <span />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {relatedItems.map((costume) => (
                    <CostumeCard key={costume.id} costume={costume} savedIds={savedIds} compact />
                  ))}
                </div>
              </CostumeActSection>
            ) : null}
          </div>

          <CostumePurchasePanel className="hidden xl:block" {...purchasePanelProps} />
        </div>
      </div>

      {!isOwnCostume ? (
        <CostumeMobileActionBar
          priceAmount={stickyPriceAmount}
          priceLabel={stickyPriceLabel}
          isAddingToCart={isAddingToCart}
          onReserve={() => openWizard("reserve")}
          onAddToCart={() => void handleAddToCart()}
          onMessageVendor={canMessageVendor ? () => void handleMessageVendor() : undefined}
        />
      ) : null}

      <ReservationWizard
        costumeId={id}
        data={data}
        savedLocations={savedLocations}
        fulfillmentPreferences={fulfillmentPreferences}
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        intent={wizardIntent}
        initialStartDate={startDate}
        initialEndDate={endDate}
      />
    </div>
  );
}
