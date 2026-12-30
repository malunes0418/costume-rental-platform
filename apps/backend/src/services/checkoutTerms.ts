import type { CheckoutMethod } from "../domain/bookingMoney";
import { roundMoney } from "../domain/bookingMoney";
import { VendorProfile } from "../models/VendorProfile";
import { readPayMongoConfig } from "./paymongo/payMongoConfig";
import { platformSettingsService } from "./PlatformSettingsService";

/** Without a PayMongo key nobody can pay online, so every shop falls back to receipts. */
export function effectiveCheckoutMethod(chosen: CheckoutMethod | null | undefined): CheckoutMethod {
  return readPayMongoConfig().enabled && chosen !== "RECEIPT" ? "PAYMONGO" : "RECEIPT";
}

export async function checkoutMethodForShop(shopId: number): Promise<CheckoutMethod> {
  const profile = await VendorProfile.findOne({ where: { user_id: shopId }, attributes: ["checkout_method"] });
  return effectiveCheckoutMethod(profile?.checkout_method);
}

type DepositLine = { quantity?: number; Costume?: { deposit_amount?: number | string | null } | null };

export async function depositDue(items: DepositLine[]): Promise<number> {
  if (!(await platformSettingsService.areDepositsEnabled())) return 0;
  return roundMoney(
    items.reduce((sum, item) => sum + Number(item.Costume?.deposit_amount ?? 0) * Number(item.quantity ?? 1), 0)
  );
}
