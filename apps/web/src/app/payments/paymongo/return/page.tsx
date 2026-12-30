import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingPaymentReturn } from "@/components/payments/BookingPaymentReturn";

export const metadata: Metadata = { title: "Your payment" };

export default function PayMongoReturnPage() {
  return (
    <Suspense>
      <BookingPaymentReturn />
    </Suspense>
  );
}
