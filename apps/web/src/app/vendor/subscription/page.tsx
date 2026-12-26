"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@radix-ui/react-icons";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import { getPlatformFeeRate } from "@/lib/admin";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  getMySubscription,
  getVendorProfile,
  createSubscriptionCheckout,
  type Subscription,
  type VendorStatus,
} from "@/lib/vendor";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const DEFAULT_PLATFORM_FEE_RATE = 0.1;

function feePercentLabel(rate: number) {
  const percent = Math.round(rate * 1000) / 10;
  return Number.isInteger(percent) ? String(percent) : percent.toFixed(1);
}

function planCues(feeLabel: string) {
  return [
    {
      step: "01",
      title: `${feeLabel}% platform fee`,
      copy: "Completed rentals pay this rate. Your shop keeps the rest. The number matches admin settings and the earnings ledger."
    },
    { step: "02", title: "Unlimited listings", copy: "List as many costumes as you want. There is no cap." },
    {
      step: "03",
      title: "Storefront placement",
      copy: "Approved costumes appear in search with every other shop. Membership does not change ranking."
    },
    { step: "04", title: "Direct messaging", copy: "Message renters from your dashboard." },
    {
      step: "05",
      title: "Earnings ledger",
      copy: "See available, held, and paid totals for completed rentals."
    },
    {
      step: "06",
      title: "Email support",
      copy: "Write support@snapcos.com when a booking needs a person."
    }
  ];
}

function isSubscribed(subscription: Subscription | null) {
  return subscription?.status === "ACTIVE" || subscription?.status === "TRIALING";
}

export default function SubscriptionPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [vendorStatus, setVendorStatus] = useState<VendorStatus>("NONE");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feeRate, setFeeRate] = useState(DEFAULT_PLATFORM_FEE_RATE);

  useEffect(() => {
    if (!user) {
      router.replace("/login");
      return;
    }

    async function load() {
      try {
        const [sub, profile, fee] = await Promise.allSettled([
          getMySubscription(),
          getVendorProfile(),
          getPlatformFeeRate(),
        ]);

        if (sub.status === "fulfilled") {
          setSubscription(sub.value || null);
        }
        if (profile.status === "fulfilled") {
          setVendorStatus(profile.value.vendorStatus);
        }
        if (
          fee.status === "fulfilled" &&
          typeof fee.value.platform_fee_rate === "number" &&
          Number.isFinite(fee.value.platform_fee_rate)
        ) {
          setFeeRate(fee.value.platform_fee_rate);
        }
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [user, router]);

  async function handleSubscribe() {
    if (!user) return;
    setSubmitting(true);
    try {
      const session = await createSubscriptionCheckout("PRO");
      window.location.assign(session.checkoutUrl);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to subscribe. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const active = isSubscribed(subscription);
  const isApprovedVendor = vendorStatus === "APPROVED";
  const isApplicant = !isApprovedVendor;
  const feeLabel = feePercentLabel(feeRate);
  const cues = planCues(feeLabel);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="space-y-4">
          <Skeleton className="h-4 w-40 rounded-xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="mb-8 rounded-lg border border-border bg-card px-6 py-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-4">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {active ? "Subscription" : isApplicant ? "Plans" : "Subscription"}
            </h1>
            <p className="animate-fade-up-delay-2 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              {active
                ? `Your Pro Vendor membership is live. List freely and accept reservations. Completed rentals pay a ${feeLabel}% platform fee.`
                : isApplicant
                  ? `Pro Vendor is the membership for shop owners, whether you are applying or already under review. Completed rentals pay a ${feeLabel}% platform fee.`
                  : `Pro Vendor unlocks unlimited listings. Completed rentals pay a ${feeLabel}% platform fee.`}
            </p>
          </div>

          <div className="animate-fade-up-delay-3 flex flex-wrap gap-3" role="list" aria-label="Plan status">
            <div
              className={cn(
                "flex min-w-[8rem] flex-col gap-0.5 rounded-xl border px-4 py-3",
                active
                  ? "border-emerald-400/40 bg-emerald-50/50 dark:bg-emerald-950/20"
                  : "border-primary/25 bg-brand-coral-soft"
              )}
            >
              <span className="font-display text-2xl font-semibold text-foreground">
                {active ? "Live" : "₱29"}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {active ? subscription!.plan_name : "Per month"}
              </span>
            </div>
            <div
              className={cn(
                "flex min-w-[8rem] flex-col gap-0.5 rounded-xl border px-4 py-3",
                isApprovedVendor
                  ? "border-accent/30 bg-brand-gold-soft"
                  : "border-border bg-card"
              )}
            >
              <span className="font-display text-2xl font-semibold text-foreground">
                {vendorStatus === "NONE"
                  ? "Apply"
                  : vendorStatus === "PENDING"
                    ? "Review"
                    : vendorStatus === "REJECTED"
                      ? "Resubmit"
                      : "Approved"}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Vendor status
              </span>
            </div>
            <div className="flex min-w-[8rem] flex-col gap-0.5 rounded-xl border border-border bg-card px-4 py-3">
              <span className="font-display text-2xl font-semibold text-foreground">{feeLabel}%</span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Platform fee
              </span>
            </div>
          </div>
        </div>
      </header>

      {active ? (
        <ActiveMembership
          subscription={subscription!}
          isApplicant={isApplicant}
          vendorStatus={vendorStatus}
          cues={cues}
          feeLabel={feeLabel}
        />
      ) : (
        <PlanUpsell
          isApplicant={isApplicant}
          vendorStatus={vendorStatus}
          submitting={submitting}
          onSubscribe={() => void handleSubscribe()}
          cues={cues}
          feeLabel={feeLabel}
        />
      )}
    </div>
  );
}

function PlanUpsell({
  isApplicant,
  vendorStatus,
  submitting,
  onSubscribe,
  cues,
  feeLabel,
}: {
  isApplicant: boolean;
  vendorStatus: VendorStatus;
  submitting: boolean;
  onSubscribe: () => void;
  cues: ReturnType<typeof planCues>;
  feeLabel: string;
}) {
  const secondaryHref =
    vendorStatus === "NONE"
      ? "/vendor/apply"
      : vendorStatus === "REJECTED"
        ? "/vendor/apply"
        : isApplicant
          ? "/vendor"
          : "/vendor/inventory";

  const secondaryLabel =
    vendorStatus === "NONE"
      ? "Start application"
      : vendorStatus === "REJECTED"
        ? "Resubmit application"
        : isApplicant
          ? "Back to overview"
          : "Manage inventory";

  return (
    <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="animate-fade-up space-y-4">
        <div className="rounded-xl border border-border bg-muted/30 p-6">
          <p className="text-lg font-semibold text-foreground">
            What the plan includes
          </p>
          <p className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground">
            List costumes and accept reservations. Completed rentals pay a {feeLabel}% platform fee.
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {cues.map((cue, index) => (
            <li
              key={cue.step}
              className="subscription-cue rounded-xl border border-border bg-card p-5"
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                {cue.step}
              </p>
              <p className="mt-2 font-display text-xl font-semibold text-foreground">{cue.title}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{cue.copy}</p>
            </li>
          ))}
        </ul>
      </div>

      <aside className="subscription-price-stage relative overflow-hidden rounded-lg border border-border bg-card p-6 lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm font-medium text-muted-foreground">
          Pro Vendor
        </p>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-4xl font-semibold tracking-tight text-foreground">
            ₱29
          </span>
          <span className="text-sm font-medium text-muted-foreground">/ month</span>
        </div>
        <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
          Unlimited listings and direct messages with renters. Completed rentals pay a {feeLabel}% platform fee.
        </p>

        <ul className="mt-8 space-y-3 border-t border-primary/15 pt-8">
          {cues.map((cue) => (
            <li key={cue.step} className="flex items-start gap-3 text-sm text-foreground">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <CheckIcon className="size-2.5" />
              </span>
              <span className="leading-6">{cue.title}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 space-y-3 border-t border-primary/15 pt-8">
          <button
            type="button"
            onClick={onSubscribe}
            disabled={submitting}
            className="hover-snap flex h-12 w-full items-center justify-center gap-2.5 rounded-md bg-primary text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CreditCard className="size-3.5" />
            {submitting ? "Opening PayMongo…" : "Subscribe with PayMongo"}
          </button>
          <Link
            href={secondaryHref}
            className="flex h-11 w-full items-center justify-center rounded-xl border border-border bg-card/70 px-6 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
          >
            {secondaryLabel}
          </Link>
          <p className="text-center text-xs leading-6 text-muted-foreground">
            {isApplicant
              ? "Membership and application are separate. Subscribe anytime, then finish shop review."
              : "₱29 on PayMongo covers 30 days. Pay again before it ends to add another month."}
          </p>
        </div>
      </aside>
    </div>
  );
}

function ActiveMembership({
  subscription,
  isApplicant,
  vendorStatus,
  cues,
  feeLabel,
}: {
  subscription: Subscription;
  isApplicant: boolean;
  vendorStatus: VendorStatus;
  cues: ReturnType<typeof planCues>;
  feeLabel: string;
}) {
  const primaryHref =
    vendorStatus === "NONE" || vendorStatus === "REJECTED"
      ? "/vendor/apply"
      : vendorStatus === "PENDING"
        ? "/vendor/inventory"
        : "/vendor/inventory";

  const primaryLabel =
    vendorStatus === "NONE"
      ? "Start application"
      : vendorStatus === "REJECTED"
        ? "Resubmit application"
        : vendorStatus === "PENDING"
          ? "Prepare drafts"
          : "Manage inventory";

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="animate-fade-up space-y-6">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Current plan
              </p>
              <p className="mt-3 font-display text-4xl font-semibold text-foreground md:text-5xl">
                {subscription.plan_name}
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest",
                subscription.status === "ACTIVE"
                  ? "border-emerald-400/40 text-emerald-700 dark:text-emerald-400"
                  : "border-amber-400/40 text-amber-700 dark:text-amber-400"
              )}
            >
              <CheckIcon className="size-3" />
              {subscription.status === "ACTIVE" ? "Plan active" : "Trialing"}
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/30 bg-brand-gold-soft p-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Start date
              </p>
              <p className="mt-3 font-display text-2xl font-semibold text-foreground">
                {formatDate(subscription.start_date)}
              </p>
            </div>
            <div className="rounded-xl border border-primary/25 bg-brand-coral-soft p-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Renewal date
              </p>
              <p className="mt-3 font-display text-2xl font-semibold text-foreground">
                {formatDate(subscription.end_date)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            What&apos;s included
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {cues.map((cue) => (
              <li key={cue.step} className="flex items-start gap-3 text-sm leading-7 text-muted-foreground">
                <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 text-emerald-700 dark:text-emerald-400">
                  <CheckIcon className="size-2.5" />
                </span>
                {cue.title}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Need a change?
          </p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            To modify or cancel, contact{" "}
            <a
              href="mailto:support@snapcos.com"
              className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
            >
              support@snapcos.com
            </a>
            . Changes take effect at the end of your billing period.
          </p>
        </div>
      </div>

      <aside className="animate-fade-up-delay-1 space-y-4 rounded-2xl border border-border bg-muted/30 p-6 lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm font-medium text-muted-foreground">
          Next step
        </p>
        <p className="text-lg font-semibold text-foreground">
          {isApplicant
            ? "Membership is set. Finish shop setup."
            : "You're all set. Keep listings up to date."}
        </p>
        <p className="text-sm leading-7 text-muted-foreground">
          {isApplicant
            ? "Your plan is active. Complete shop review so renters can find your costumes."
            : `List unlimited costumes and accept reservations. Completed rentals pay a ${feeLabel}% platform fee.`}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={primaryHref}
            className="hover-snap inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
          >
            {primaryLabel}
          </Link>
          <Link
            href="/vendor"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-6 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
          >
            Go to overview
          </Link>
        </div>
      </aside>
    </div>
  );
}
