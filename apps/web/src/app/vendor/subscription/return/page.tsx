"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { buttonVariants } from "@/components/ui/button";
import { syncSubscriptionCheckout } from "@/lib/vendor";
import { cn } from "@/lib/utils";

type View = "confirming" | "paid" | "failed" | "pending" | "cancelled";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

function SubscriptionReturnFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <p className={cn(actionLabelClass, "text-muted-foreground")}>Confirming with PayMongo</p>
    </div>
  );
}

function SubscriptionReturnContent() {
  const searchParams = useSearchParams();
  const result = searchParams.get("result");
  const reference = searchParams.get("ref");
  const [view, setView] = useState<View>(result === "cancel" ? "cancelled" : "confirming");

  useEffect(() => {
    if (!reference) {
      setView(result === "cancel" ? "cancelled" : "pending");
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer = 0;

    const retry = () => {
      attempts += 1;
      if (attempts < 5) {
        timer = window.setTimeout(confirm, 2000);
        return true;
      }
      return false;
    };

    const confirm = () => {
      syncSubscriptionCheckout(reference)
        .then((response) => {
          if (cancelled) return;
          if (response.status === "PAID") {
            setView("paid");
            return;
          }
          if (response.status === "FAILED") {
            setView(result === "cancel" ? "cancelled" : "failed");
            return;
          }
          if (!retry()) setView("pending");
        })
        .catch(() => {
          if (cancelled) return;
          if (!retry()) setView(result === "cancel" ? "cancelled" : "pending");
        });
    };

    confirm();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [reference, result]);

  const copy = viewCopy(view);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-16 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card px-8 py-10 text-center shadow-sm">
        <BrandLogo size="md" />
        <p className={cn(actionLabelClass, "mt-8 text-primary")}>Pro Vendor</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-foreground">{copy.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
        <Link
          href="/vendor/subscription"
          className={cn(buttonVariants({ size: "lg" }), actionLabelClass, "mt-8 inline-flex h-11 px-6")}
        >
          Back to membership
        </Link>
      </div>
    </div>
  );
}

export default function SubscriptionReturnPage() {
  return (
    <Suspense fallback={<SubscriptionReturnFallback />}>
      <SubscriptionReturnContent />
    </Suspense>
  );
}

function viewCopy(view: View) {
  if (view === "paid") {
    return {
      title: "Membership confirmed",
      body: "PayMongo received ₱29. Pro Vendor stays active for 30 days. Pay again before it ends to add another month."
    };
  }
  if (view === "failed") {
    return {
      title: "Payment didn't go through",
      body: "PayMongo didn't complete the membership charge. You can try again from the subscription page."
    };
  }
  if (view === "cancelled") {
    return {
      title: "Checkout cancelled",
      body: "No charge was made. Membership starts after PayMongo confirms the ₱29 payment."
    };
  }
  if (view === "pending") {
    return {
      title: "We're confirming your payment",
      body: "If you finished paying, membership will update as soon as PayMongo confirms it. You can leave this page."
    };
  }
  return {
    title: "Confirming with PayMongo",
    body: "This usually takes a moment. Keep this page open."
  };
}
