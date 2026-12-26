"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ExclamationTriangleIcon,
  ImageIcon,
  PlusIcon,
  RocketIcon,
} from "@radix-ui/react-icons";

import { CostumeCard } from "@/components/CostumeCard";
import { VendorApplicationPreviewDialog } from "@/components/VendorApplicationPreview";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveApiAsset } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { useMessenger } from "@/lib/MessengerContext";
import { getReservationStatusMeta, type ReservationStatus } from "@/lib/reservationStatus";
import { cn } from "@/lib/utils";
import {
  getVendorProfile,
  listVendorCostumes,
  listVendorReservations,
  type Reservation,
  type VendorCostume,
  type VendorProfile,
} from "@/lib/vendor";

const HOUSE_CUES = [
  {
    step: "1",
    title: "Apply",
    copy: "Share your shop details and an identity document for review.",
  },
  {
    step: "2",
    title: "Prepare listings",
    copy: "Build listings in private while your application is under review.",
  },
  {
    step: "3",
    title: "Go live",
    copy: "Once approved, publish listings and start receiving requests.",
  },
] as const;

function StatChip({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "coral" | "gold" | "emerald" | "amber";
}) {
  return (
    <div
      className={cn(
        "vendor-stat-chip flex min-w-[7.5rem] flex-col gap-1 rounded-xl border px-4 py-4",
        tone === "coral" && "border-primary/25 bg-brand-coral-soft",
        tone === "gold" && "border-accent/30 bg-brand-gold-soft",
        tone === "emerald" && "border-emerald-400/40 bg-emerald-50/50 dark:bg-emerald-950/20",
        tone === "amber" && "border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20",
        tone === "default" && "border-border bg-card"
      )}
    >
      <span className="font-display text-3xl font-semibold tabular-nums leading-none text-foreground">
        {value}
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

const OPEN_REQUEST_STATUSES = new Set<ReservationStatus>([
  "PENDING_PAYMENT",
  "PENDING_VENDOR_REVIEW",
  "AWAITING_SURCHARGE_PAYMENT",
]);

function formatBoardDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function costumeImageUrl(costume?: VendorCostume) {
  const images = costume?.CostumeImages || [];
  return images.find((image) => image.is_primary)?.image_url || images[0]?.image_url || "";
}

function costumeStatusMeta(status: VendorCostume["status"]): {
  label: string;
  tone: "live" | "draft" | "flagged" | "hidden";
} {
  if (status === "ACTIVE") return { label: "Live", tone: "live" };
  if (status === "DRAFT") return { label: "Draft", tone: "draft" };
  if (status === "FLAGGED") return { label: "Flagged", tone: "flagged" };
  return { label: "Hidden", tone: "hidden" };
}

function boardStatusMeta(reservation: Reservation) {
  const initialPayment = reservation.payments?.find(
    (payment) => payment.payment_purpose === "INITIAL_RESERVATION" && payment.proof_url
  );

  if (reservation.status === "PENDING_PAYMENT" && initialPayment?.status === "PENDING") {
    return {
      label: "Payment Verification",
      className: "border-amber-400/40 text-amber-700 dark:text-amber-400",
    };
  }

  return getReservationStatusMeta(reservation.status, {
    outboundMethod: reservation.fulfillment?.outbound_method,
  });
}

function hasPendingPaymentProof(reservation: Reservation) {
  return (
    reservation.payments?.some(
      (payment) => Boolean(payment.proof_url) && payment.status === "PENDING"
    ) ?? false
  );
}

export default function VendorOverviewPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [costumes, setCostumes] = useState<VendorCostume[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submissionPreviewOpen, setSubmissionPreviewOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    async function fetchData() {
      try {
        const [vendorData, costumeData, reservationData] = await Promise.allSettled([
          getVendorProfile(),
          listVendorCostumes(),
          listVendorReservations(),
        ]);

        if (vendorData.status === "fulfilled") {
          setProfile(vendorData.value);
        }

        if (costumeData.status === "fulfilled") {
          setCostumes(costumeData.value);
        } else {
          setCostumes([]);
        }

        if (reservationData.status === "fulfilled") {
          setReservations(reservationData.value);
        } else {
          setReservations([]);
        }
      } finally {
        setLoading(false);
      }
    }

    void fetchData();
  }, [user]);

  const counts = useMemo(() => {
    return costumes.reduce(
      (acc, costume) => {
        acc.total += 1;
        if (costume.status === "DRAFT") acc.drafts += 1;
        if (costume.status === "ACTIVE") acc.active += 1;
        if (costume.status === "HIDDEN" || costume.status === "FLAGGED") acc.moderated += 1;
        return acc;
      },
      { total: 0, drafts: 0, active: 0, moderated: 0 }
    );
  }, [costumes]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="space-y-4">
          <Skeleton className="h-4 w-40 rounded-xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const vendorStatus = profile?.vendorStatus ?? "NONE";
  const storeName = profile?.profile?.business_name || user?.name || "Your shop";
  const needsPayment = profile?.blockingReasons.includes("PAYMENT_DETAILS_REQUIRED") ?? false;

  if (vendorStatus === "NONE") {
    return <ProspectOverview />;
  }

  if (vendorStatus === "PENDING") {
    return (
      <>
        <PendingOverview
          storeName={storeName}
          counts={counts}
          onViewSubmission={() => setSubmissionPreviewOpen(true)}
        />
        <VendorApplicationPreviewDialog
          open={submissionPreviewOpen}
          onOpenChange={setSubmissionPreviewOpen}
          profile={profile?.profile ?? null}
          status={vendorStatus}
        />
      </>
    );
  }

  if (vendorStatus === "REJECTED") {
    return <RejectedOverview reviewNote={profile?.profile?.review_note} />;
  }

  return (
    <ApprovedOverview
      counts={counts}
      needsPayment={needsPayment}
      costumes={costumes}
      reservations={reservations}
    />
  );
}

function ProspectOverview() {
  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="mb-8 rounded-lg border border-border bg-card px-6 py-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Open your shop
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Apply once, prepare private drafts, and publish listings after approval.
            </p>
            <div className="animate-fade-up-delay-3 flex flex-wrap gap-3 pt-2">
              <Link
                href="/vendor/apply"
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Start application
              </Link>
              <Link
                href="/vendor/subscription"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                View plans
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-3" role="list" aria-label="Application steps">
            <StatChip label="Apply" value="1" />
            <StatChip label="Drafts" value="2" />
            <StatChip label="Live" value="3" />
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-3 rounded-lg border border-border bg-card p-6">
          <p className="text-lg font-semibold text-foreground">
            How approval works
          </p>
          <p className="max-w-prose text-sm leading-6 text-muted-foreground">
            Apply, prepare drafts while you wait, then publish after approval.
          </p>
        </div>

        <ol className="animate-fade-up-delay-1 space-y-3">
          {HOUSE_CUES.map((cue, index) => (
            <li
              key={cue.step}
              className="subscription-cue flex gap-4 rounded-xl border border-border bg-card p-5"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <span className="font-display text-3xl font-semibold leading-none text-primary/80">
                {cue.step}
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold text-foreground">{cue.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{cue.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function PendingOverview({
  storeName,
  counts,
  onViewSubmission,
}: {
  storeName: string;
  counts: { drafts: number; active: number; moderated: number };
  onViewSubmission: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="mb-8 rounded-lg border border-border bg-card px-6 py-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {storeName} is under review
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Your application is in. Prepare private drafts so listings are ready when approval lands.
            </p>
            <div className="animate-fade-up-delay-3 flex flex-wrap gap-3 pt-2">
              <Link
                href="/vendor/inventory"
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Prepare drafts
              </Link>
              <button
                type="button"
                onClick={onViewSubmission}
                className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                View submission
              </button>
            </div>
          </div>

          <div className="animate-fade-up-delay-3 flex flex-wrap gap-3" role="list" aria-label="Collection pulse">
            <StatChip label="Drafts" value={counts.drafts} tone="coral" />
            <StatChip label="Live" value={counts.active} tone="amber" />
            <StatChip label="Moderated" value={counts.moderated} />
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="animate-fade-up rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
            <RocketIcon className="size-3.5" />
            While you wait
          </p>
          <p className="mt-3 text-lg font-semibold text-foreground">
            Prepare listings in private
          </p>
          <p className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground">
            Drafts stay private. Customers only see published listings after your shop is approved.
          </p>
        </div>

        <aside className="animate-fade-up-delay-1 space-y-4 rounded-2xl border border-border bg-muted/30 p-6">
          <p className="text-sm font-medium text-muted-foreground">
            Next step
          </p>
          <p className="text-lg font-semibold text-foreground">
            {counts.drafts > 0
              ? "Finish your strongest draft."
              : "Create your first listing."}
          </p>
          <Link
            href="/vendor/inventory"
            className="hover-snap inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
          >
            Open inventory
          </Link>
        </aside>
      </div>
    </div>
  );
}

function RejectedOverview({ reviewNote }: { reviewNote?: string | null }) {
  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="relative mb-10 overflow-hidden rounded-2xl border border-border bg-card px-6 py-8 sm:px-8 sm:py-10">
        <div className="vendor-hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative max-w-2xl space-y-4">
          <p className="animate-fade-up flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-destructive">
            <ExclamationTriangleIcon className="size-3.5" />
            Application update
          </p>
          <h1 className="animate-fade-up-delay-1 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-6xl">
            Your application needs an update.
          </h1>
          <p className="animate-fade-up-delay-2 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
            Read the note, refresh your identity document if needed, and resubmit.
          </p>
          <div className="animate-fade-up-delay-3 pt-2">
            <Link
              href="/vendor/apply"
              className="hover-snap inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
            >
              Resubmit application
            </Link>
          </div>
        </div>
      </header>

      {reviewNote ? (
        <div className="animate-fade-up max-w-3xl rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-destructive">
            Review note
          </p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{reviewNote}</p>
        </div>
      ) : null}
    </div>
  );
}

function ApprovedOverview({
  counts,
  needsPayment,
  costumes,
  reservations,
}: {
  counts: { total: number; drafts: number; active: number; moderated: number };
  needsPayment: boolean;
  costumes: VendorCostume[];
  reservations: Reservation[];
}) {
  const { inbox } = useMessenger();
  const unreadMessages = inbox.reduce((sum, row) => sum + (row.unread_count || 0), 0);
  const openRequests = reservations.filter((reservation) =>
    OPEN_REQUEST_STATUSES.has(reservation.status)
  ).length;
  const pendingPaymentReviews = reservations.filter(hasPendingPaymentProof);
  const board = reservations.filter((reservation) => reservation.status !== "CART").slice(0, 3);
  const showcase = costumes.slice(0, 3);
  const costumesById = useMemo(
    () => new Map(costumes.map((costume) => [costume.id, costume])),
    [costumes]
  );

  const nextStep = needsPayment
    ? {
        title: "Add payment details",
        copy: "Add at least one active payment method before you can publish listings or accept reservations.",
        href: "/vendor/settings",
        cta: "Add payment details",
      }
    : pendingPaymentReviews.length > 0
      ? {
          title: `Review ${pendingPaymentReviews.length} payment proof${pendingPaymentReviews.length === 1 ? "" : "s"}`,
          copy: "Renter payments are waiting for your review.",
          href: "/vendor/reservations",
          cta: "Review payment proofs",
        }
      : {
          title: "Keep your best pieces live.",
          copy: "Your shop is live. Keep listings updated so renters can find them.",
          href: "/vendor/inventory",
          cta: "Open inventory",
        };

  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Overview
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {counts.active} live listings, {openRequests} requests waiting.
          </p>
        </div>
        <Link
          href="/vendor/inventory"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <PlusIcon className="size-3.5" />
          Add listing
        </Link>
      </header>

      <div
        className="mb-10 flex flex-wrap gap-3"
        role="list"
        aria-label="House pulse"
      >
        <StatChip label="Live listings" value={counts.active} tone="coral" />
        <StatChip label="Drafts" value={counts.drafts} tone="gold" />
        <StatChip label="Open requests" value={openRequests} />
        {unreadMessages > 0 ? (
          <Link
            href="/vendor/messages"
            className="inline-flex items-center rounded-full border border-primary/30 bg-brand-coral-soft px-4 py-2 text-sm font-semibold text-foreground"
          >
            {unreadMessages} unread message{unreadMessages === 1 ? "" : "s"}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Today&apos;s reservations</h2>
            <Link
              href="/vendor/reservations"
              className="text-[10px] font-semibold uppercase tracking-widest text-primary"
            >
              View all reservations →
            </Link>
          </div>

          {board.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reservations due today.</p>
          ) : (
            <ul className="space-y-3">
              {board.map((reservation) => {
                const firstItem = reservation.items?.[0];
                const costume =
                  costumesById.get(firstItem?.costume_id ?? firstItem?.Costume?.id ?? -1) ??
                  undefined;
                const thumb = costumeImageUrl(costume);
                const status = boardStatusMeta(reservation);
                const costumeName =
                  firstItem?.Costume?.name || costume?.name || `Reservation #${reservation.id}`;
                const renterName = reservation.User?.name?.trim() || "Renter";

                return (
                  <li
                    key={reservation.id}
                    className="flex items-center gap-4 rounded-xl border border-border bg-card p-3"
                  >
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {thumb ? (
                        <img
                          src={resolveApiAsset(thumb)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/30">
                          <ImageIcon className="size-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-semibold text-foreground">
                        {costumeName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        Renter: {renterName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatBoardDate(reservation.start_date)} – {formatBoardDate(reservation.end_date)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 rounded-xl border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                        status.className
                      )}
                    >
                      {status.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Next step</p>
          <p className="mt-4 font-display text-2xl font-semibold text-foreground">{nextStep.title}</p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{nextStep.copy}</p>
          {needsPayment || pendingPaymentReviews.length > 0 ? (
            <p className="mt-3 text-sm leading-7 text-muted-foreground">Keep your best pieces live.</p>
          ) : null}
          <Link
            href={nextStep.href}
            className="hover-snap mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
          >
            {nextStep.cta}
          </Link>
        </aside>
      </div>

      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-foreground">From your inventory</h2>
          <Link
            href="/vendor/inventory"
            className="text-[10px] font-semibold uppercase tracking-widest text-primary"
          >
            View inventory →
          </Link>
        </div>
        {showcase.length === 0 ? (
          <p className="text-sm text-muted-foreground">No listings yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.map((costume) => {
              const status = costumeStatusMeta(costume.status);
              return (
                <CostumeCard
                  key={costume.id}
                  costume={costume}
                  statusLabel={status.label}
                  statusTone={status.tone}
                  showOwnBadge={false}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
