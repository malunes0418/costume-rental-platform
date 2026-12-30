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

export function requireCostumeId(costumeId: number | null | undefined): number {
  const n = Number(costumeId);
  if (costumeId == null || !Number.isFinite(n) || n <= 0) {
    throw new Error("costume_id is required");
  }
  return n;
}

export type ReservationCostumeItem = {
  costume_id?: number | null;
  Costume?: { id?: number | null; owner_id?: number | null } | null;
};

export type ReservationCostumeAccess = {
  user_id: number;
  items?: ReservationCostumeItem[];
};

function itemCostumeId(item: ReservationCostumeItem): number {
  return Number(item.costume_id ?? item.Costume?.id);
}

function itemOwnerId(item: ReservationCostumeItem): number {
  return Number(item.Costume?.owner_id);
}

export function vendorHasCostumeOnReservation(
  reservation: ReservationCostumeAccess | null,
  renterUserId: number,
  vendorUserId: number,
  costumeId: number
) {
  if (!reservation) return false;
  if (Number(reservation.user_id) !== Number(renterUserId)) return false;
  return (reservation.items ?? []).some(
    (item) =>
      itemCostumeId(item) === Number(costumeId) &&
      itemOwnerId(item) === Number(vendorUserId)
  );
}

export function firstVendorOwnedCostumeId(
  reservation: ReservationCostumeAccess | null,
  vendorUserId: number
): number | null {
  return vendorOwnedCostumeIds(reservation, vendorUserId)[0] ?? null;
}

export function vendorOwnedCostumeIds(
  reservation: ReservationCostumeAccess | null,
  vendorUserId: number
): number[] {
  if (!reservation) return [];
  const ids: number[] = [];
  for (const item of reservation.items ?? []) {
    if (itemOwnerId(item) !== Number(vendorUserId)) continue;
    const id = itemCostumeId(item);
    if (!Number.isFinite(id) || id <= 0) continue;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

export type ExistingCostumeConversation = {
  costume_id?: number | string | null;
  updated_at?: Date | string | number | null;
};

export function preferExistingOrFirstCostumeId(
  vendorOwnedIds: number[],
  existingConversations: ExistingCostumeConversation[] = []
): number | null {
  if (vendorOwnedIds.length === 0) return null;
  if (vendorOwnedIds.length === 1) return vendorOwnedIds[0];
  const owned = new Set(vendorOwnedIds.map(Number));
  const matching = existingConversations.filter((conversation) => {
    const id = Number(conversation.costume_id);
    return Number.isFinite(id) && owned.has(id);
  });
  matching.sort((a, b) => {
    const ta = new Date(a.updated_at ?? 0).getTime();
    const tb = new Date(b.updated_at ?? 0).getTime();
    return tb - ta;
  });
  const preferred = Number(matching[0]?.costume_id);
  if (Number.isFinite(preferred) && preferred > 0) return preferred;
  return vendorOwnedIds[0];
}

export function isPublicCostumeListing(
  costume: { status?: string | null; is_active?: boolean | number | null } | null | undefined
): boolean {
  if (!costume) return false;
  return costume.status === "ACTIVE" && Boolean(costume.is_active);
}

export type ConversationCostumeSummary = {
  id: number;
  name: string;
  primary_image: string | null;
  price_or_status: string;
  detail_url: string | null;
};

export type CostumeForSummary = {
  id: number;
  name: string;
  status: string;
  is_active: boolean;
  pricing_mode?: string | null;
  base_price_per_day?: number | string | null;
  package_price?: number | string | null;
};

export type CostumeImageForSummary = {
  image_url: string;
  is_primary?: boolean;
};

function compactPrice(value: number | string | null | undefined): string | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return String(n);
}

export function toCostumeSummary(
  costume: CostumeForSummary | null | undefined,
  images: CostumeImageForSummary[] = []
): ConversationCostumeSummary | null {
  if (!costume) return null;
  const primary = images.find((image) => image.is_primary) ?? images[0];
  const viewable = costume.status === "ACTIVE" && Boolean(costume.is_active);
  let price_or_status = "Unavailable";
  if (viewable) {
    if (costume.pricing_mode === "PACKAGE") {
      const packagePrice = compactPrice(costume.package_price);
      price_or_status = packagePrice ? `₱${packagePrice} package` : "Unavailable";
    } else {
      const perDay = compactPrice(costume.base_price_per_day);
      price_or_status = perDay ? `₱${perDay} / day` : "Unavailable";
    }
  }
  return {
    id: Number(costume.id),
    name: costume.name,
    primary_image: primary?.image_url ?? null,
    price_or_status,
    detail_url: viewable ? `/costumes/${Number(costume.id)}` : null
  };
}

export type ConversationCounterpart = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  profile_type: "vendor" | "renter";
  profile_url: string;
  last_active_at: string | Date | null;
  is_online: boolean;
};

export function toCounterpart(
  user: {
    id?: number | string | null;
    name?: string | null;
    avatar_url?: string | null;
    last_active_at?: string | Date | null;
    VendorProfile?: { business_name?: string | null } | null;
  } | null | undefined,
  fallbackId: number,
  profileType: "vendor" | "renter",
  isOnline = false
): ConversationCounterpart {
  const id = Number(user?.id ?? fallbackId);
  return {
    id,
    // Renters know a shop by its trading name, not by whoever runs it.
    name: (profileType === "vendor" && user?.VendorProfile?.business_name?.trim()) || user?.name || null,
    avatar_url: user?.avatar_url ?? null,
    profile_type: profileType,
    profile_url: profileType === "vendor" ? `/vendors/${id}` : `/users/${id}`,
    last_active_at: user?.last_active_at ?? null,
    is_online: isOnline
  };
}
