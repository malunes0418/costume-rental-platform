export type PricingMode = "PER_DAY" | "PACKAGE";

export interface CostumePricingDetails {
  pricing_mode?: PricingMode | null;
  base_price_per_day?: number | null;
  package_price?: number | null;
  package_included_days?: number | null;
  package_unused_day_discount?: number | null;
  package_extra_day_charge?: number | null;
}

export interface CalculatedCostumePrice {
  pricingMode: PricingMode;
  rentalDays: number;
  quantity: number;
  unitSubtotal: number;
  subtotal: number;
}

function toNumber(value: unknown) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function calculateCostumePrice(
  pricing: CostumePricingDetails,
  rentalDays: number,
  quantity = 1
): CalculatedCostumePrice {
  const pricingMode = pricing.pricing_mode === "PACKAGE" ? "PACKAGE" : "PER_DAY";
  const safeDays = Math.max(1, rentalDays);
  const safeQuantity = Math.max(1, quantity);

  if (pricingMode === "PER_DAY") {
    const basePricePerDay = toNumber(pricing.base_price_per_day);
    const unitSubtotal = basePricePerDay * safeDays;
    return {
      pricingMode,
      rentalDays: safeDays,
      quantity: safeQuantity,
      unitSubtotal,
      subtotal: unitSubtotal * safeQuantity
    };
  }

  const packagePrice = toNumber(pricing.package_price);
  const includedDays = Math.max(1, toNumber(pricing.package_included_days));
  const unusedDayDiscount = toNumber(pricing.package_unused_day_discount);
  const extraDayCharge = toNumber(pricing.package_extra_day_charge);
  const unusedIncludedDays = Math.max(includedDays - safeDays, 0);
  const extraDays = Math.max(safeDays - includedDays, 0);
  const unitSubtotal = packagePrice - unusedIncludedDays * unusedDayDiscount + extraDays * extraDayCharge;

  return {
    pricingMode,
    rentalDays: safeDays,
    quantity: safeQuantity,
    unitSubtotal,
    subtotal: unitSubtotal * safeQuantity
  };
}

export function getCostumePricingSummary(pricing: CostumePricingDetails) {
  if (pricing.pricing_mode === "PACKAGE") {
    const includedDays = Math.max(1, toNumber(pricing.package_included_days));
    return {
      amount: toNumber(pricing.package_price),
      label: `package / ${includedDays} day${includedDays === 1 ? "" : "s"}`,
      detail: `-${toNumber(pricing.package_unused_day_discount)} per unused day, +${toNumber(pricing.package_extra_day_charge)} per extra day`
    };
  }

  return {
    amount: toNumber(pricing.base_price_per_day),
    label: "per day",
    detail: null as string | null
  };
}
