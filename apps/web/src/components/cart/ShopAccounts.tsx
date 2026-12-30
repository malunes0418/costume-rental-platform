"use client";

import { PaymentMethodCard } from "@/components/cart/PaymentMethodCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoaded } from "@/lib/useLoaded";
import { getVendorPaymentMethods } from "@/lib/vendor";

/** Where a shop wants its money, for paying it directly. */
export function ShopAccounts({ shopId, shop }: { shopId: number; shop: string }) {
  const accounts = useLoaded(String(shopId), () => getVendorPaymentMethods(shopId));

  if (accounts.failed) {
    return (
      <div role="alert" className="grid justify-items-start gap-3 rounded-2xl bg-cream px-5 py-4">
        <p className="m-0">
          We couldn&apos;t load where to pay {shop}. Don&apos;t send money until you can see the account here.
        </p>
        <Button type="button" variant="ink" onClick={accounts.reload}>
          Try again
        </Button>
      </div>
    );
  }
  if (!accounts.data) return <Skeleton className="h-40 rounded-2xl" />;
  if (!accounts.data.length) {
    return (
      <p className="m-0 rounded-2xl bg-cream px-5 py-4">
        This shop hasn&apos;t added an account to pay into yet. Message them before you send any money.
      </p>
    );
  }
  return accounts.data.map((method) => <PaymentMethodCard key={method.id} method={method} />);
}
