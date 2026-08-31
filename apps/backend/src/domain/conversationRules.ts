export type OpenConversationRequest = {
  as: "renter" | "vendor";
  vendor_user_id?: number;
  renter_user_id?: number;
  costume_id?: number;
  reservation_id?: number;
};

function optionalPositiveInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

export function parseOpenConversationRequest(body: unknown): OpenConversationRequest {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid conversation request");
  }
  const raw = body as Record<string, unknown>;
  if (raw.as !== "renter" && raw.as !== "vendor") {
    throw new Error("as must be renter or vendor");
  }
  return {
    as: raw.as,
    vendor_user_id: optionalPositiveInt(raw.vendor_user_id),
    renter_user_id: optionalPositiveInt(raw.renter_user_id),
    costume_id: optionalPositiveInt(raw.costume_id),
    reservation_id: optionalPositiveInt(raw.reservation_id)
  };
}

export function assertNotSelf(renterUserId: number, vendorUserId: number) {
  if (renterUserId === vendorUserId) {
    throw new Error("You cannot message yourself");
  }
}

export function isParticipant(
  conversation: { renter_user_id: number; vendor_user_id: number },
  userId: number
) {
  return conversation.renter_user_id === userId || conversation.vendor_user_id === userId;
}

export function unreadCount(
  messages: Array<{ id: number; sender_id: number }>,
  userId: number,
  lastReadMessageId: number | null
) {
  return messages.filter((message) => {
    if (message.sender_id === userId) return false;
    if (lastReadMessageId == null) return true;
    return message.id > lastReadMessageId;
  }).length;
}

export function keepCostumeTag(
  costume: { owner_id: number } | null,
  vendorUserId: number
) {
  return Boolean(costume && costume.owner_id === vendorUserId);
}

export function keepReservationTag(
  reservation: { user_id: number; vendor_owner_ids: number[] } | null,
  renterUserId: number,
  vendorUserId: number
) {
  if (!reservation) return false;
  if (reservation.user_id !== renterUserId) return false;
  return reservation.vendor_owner_ids.includes(vendorUserId);
}
