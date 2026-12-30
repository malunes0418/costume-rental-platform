import type { Metadata } from "next";
import { Suspense } from "react";

import { MembershipPaymentReturn } from "@/components/payments/MembershipPaymentReturn";

export const metadata: Metadata = { title: "Your payment" };

export default function SubscriptionReturnPage() {
  return (
    <Suspense>
      <MembershipPaymentReturn />
    </Suspense>
  );
}
