import { Suspense } from "react";

import { MembershipPaymentReturn } from "@/components/payments/MembershipPaymentReturn";
import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Your payment", "shop");

export default function SubscriptionReturnPage() {
  return (
    <Suspense>
      <MembershipPaymentReturn />
    </Suspense>
  );
}
