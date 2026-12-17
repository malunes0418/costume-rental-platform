"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { PayMongoReturnStage, type PayMongoReturnView } from "@/components/payments/PayMongoReturnStage";
import { syncSubscriptionCheckout } from "@/lib/vendor";

type View = PayMongoReturnView;

const PREVIEW_VIEWS: View[] = ["confirming", "paid", "failed", "pending", "cancelled"];

function readPreview(value: string | null): View | null {
  if (process.env.NODE_ENV !== "development") return null;
  return PREVIEW_VIEWS.find((view) => view === value) ?? null;
}

function SubscriptionReturnFallback() {
  const copy = viewCopy("confirming");
  return (
    <PayMongoReturnStage
      view="confirming"
      eyebrow="Pro Vendor"
      title={copy.title}
      body={copy.body}
      href="/vendor/subscription"
      actionLabel="Back to membership"
      settlesLabel="Membership updates"
    />
  );
}

function SubscriptionReturnContent() {
  const searchParams = useSearchParams();
  const result = searchParams.get("result");
  const reference = searchParams.get("ref");
  const preview = readPreview(searchParams.get("preview"));
  const [view, setView] = useState<View>(preview ?? (result === "cancel" ? "cancelled" : "confirming"));

  useEffect(() => {
    if (preview) return;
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
  }, [preview, reference, result]);

  const shown = preview ?? view;
  const copy = viewCopy(shown);

  return (
    <PayMongoReturnStage
      view={shown}
      eyebrow="Pro Vendor"
      title={copy.title}
      body={copy.body}
      href="/vendor/subscription"
      actionLabel="Back to membership"
      settlesLabel="Membership updates"
      reference={reference}
    />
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
    body: "PayMongo has the ₱29 charge. Keep this page open while the house listens for the answer."
  };
}
