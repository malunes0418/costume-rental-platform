export const CHECKOUT_METHODS = ["PAYMONGO", "RECEIPT"] as const;
/** PAYMONGO: SnapCos collects the money. RECEIPT: the renter pays the shop directly and uploads a receipt. */
export type CheckoutMethod = (typeof CHECKOUT_METHODS)[number];

export const DEPOSIT_STATUSES = ["NONE", "HELD", "RETURNING", "RETURNED", "PARTLY_KEPT", "KEPT"] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

export function isCheckoutMethod(value: unknown): value is CheckoutMethod {
  return CHECKOUT_METHODS.includes(value as CheckoutMethod);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

type Money = number | string | null | undefined;

/** What the renter pays up front: the rental, the courier and the refundable deposit. */
export function amountDue(reservation: { total_price: Money; deposit_amount?: Money }): number {
  return roundMoney(Number(reservation.total_price ?? 0) + Number(reservation.deposit_amount ?? 0));
}

export interface ShopShareInput {
  totalPrice: Money;
  outboundFee?: Money;
  returnFee?: Money;
  /** Legs that SnapCos booked and paid Lalamove for. */
  snapCosCourier?: { outbound: boolean; back: boolean };
  extras?: Money;
  rentalRefund?: Money;
  depositAward?: Money;
  feeRate: number;
}

/** Splits a finished booking. SnapCos's fee is on the rental and extras, never on the courier or deposit. */
export function shopShare(input: ShopShareInput) {
  const outbound = Number(input.outboundFee ?? 0);
  const back = Number(input.returnFee ?? 0);
  const platformCourier = roundMoney(
    (input.snapCosCourier?.outbound ? outbound : 0) + (input.snapCosCourier?.back ? back : 0)
  );
  const courier = roundMoney(outbound + back - platformCourier);
  const extras = roundMoney(Number(input.extras ?? 0));
  const refunded = Number(input.rentalRefund ?? 0);
  // A refund can take back the extras and the shop's courier money too, but never more than the shop earned.
  const rental = roundMoney(
    Math.max(-(extras + courier), Number(input.totalPrice ?? 0) - outbound - back - refunded)
  );
  const depositAward = roundMoney(Number(input.depositAward ?? 0));
  const fee = roundMoney(Math.max(0, rental + extras) * input.feeRate);
  const gross = roundMoney(rental + extras + courier + depositAward);
  return { rental, extras, courier, platformCourier, depositAward, gross, fee, net: roundMoney(gross - fee) };
}
