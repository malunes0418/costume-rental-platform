"use client";

import { PaymentReturn } from "@/components/payments/PaymentReturn";
import { syncSubscriptionCheckout } from "@/lib/vendor";

const membership = { href: "/vendor/subscription", action: "Back to membership" };

const COPY = {
  confirming: { title: "Checking your payment", body: "Usually a few seconds.", ...membership },
  paid: { title: "You're a Pro shop", body: "It lasts 30 days. Pay again before then to add another month.", ...membership },
  failed: { title: "That payment didn't go through", body: "You can try again.", ...membership },
  pending: {
    title: "Still waiting on PayMongo",
    body: "You can leave this page. Pro starts when the payment clears.",
    ...membership
  },
  cancelled: { title: "You haven't paid yet", body: "You left before paying.", ...membership }
};

export function MembershipPaymentReturn() {
  return <PaymentReturn tone="ink" check={syncSubscriptionCheckout} copy={COPY} />;
}
