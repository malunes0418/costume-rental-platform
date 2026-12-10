import { formatDistanceStrict } from "date-fns";

import { apiFetch } from "./api";

export const MESSAGE_MAX_LENGTH = 2000;

export type ConversationMessage = {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  costume_id: number | null;
  reservation_id: number | null;
  created_at: string;
};

export type OpenConversationRequest =
  | { as: "renter"; vendor_user_id: number; costume_id?: number; reservation_id?: number }
  | { as: "vendor"; renter_user_id: number; reservation_id: number; costume_id?: number };

export type ConversationCostumeSummary = {
  id: number;
  name: string;
  primary_image: string | null;
  price_or_status: string;
  detail_url: string | null;
};

export type ConversationCounterpart = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  profile_type: "vendor" | "renter";
  profile_url: string;
  last_active_at: string | null;
  is_online: boolean;
};

export type ConversationDto = {
  id: number;
  renter_user_id: number;
  vendor_user_id: number;
  costume_id: number | null;
};

export type ConversationOpened = {
  conversation: ConversationDto;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
  costume_id: number | null;
  reservation_id: number | null;
};

export type ConversationHeader = {
  conversation: ConversationDto;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
};

export type InboxRow = {
  id: number;
  costume_id: number | null;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
  last_message: {
    id: number;
    content: string;
    created_at: string;
    sender_id: number;
  } | null;
  unread_count: number;
  updated_at: string;
};

export type VendorPublicProfile = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  business_name: string | null;
  bio: string | null;
  last_active_at: string | null;
  is_online: boolean;
  profile_url: string;
  costumes: ConversationCostumeSummary[];
};

export type RenterPublicProfile = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  last_active_at: string | null;
  is_online: boolean;
  profile_url: string;
  placeholder: true;
};

export type TypingPayload = {
  conversation_id: number;
  user_id: number;
  typing: boolean;
};

export type PresencePayload = {
  user_id: number;
  is_online: boolean;
  last_active_at: string | null;
};

export type ActivityStatus = {
  is_online: boolean;
  last_active_at: string | Date | null | undefined;
};

export function counterpartDisplayName(
  counterpart: { name?: string | null } | null | undefined,
  fallback = "Conversation"
): string {
  const name = counterpart?.name?.trim();
  return name || fallback;
}

export function formatActivityStatus(status: ActivityStatus, now: Date = new Date()): string {
  if (status.is_online) return "Active now";
  if (status.last_active_at == null || status.last_active_at === "") return "Offline";

  const at =
    status.last_active_at instanceof Date ? status.last_active_at : new Date(status.last_active_at);
  if (Number.isNaN(at.getTime())) return "Offline";

  const from = at.getTime() > now.getTime() ? now : at;
  if (now.getTime() - from.getTime() < 60_000) return "Active now";
  return `Last active ${formatDistanceStrict(from, now, { addSuffix: true })}`;
}

export function openConversation(body: OpenConversationRequest) {
  return apiFetch<ConversationOpened>("/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

export function listConversations() {
  return apiFetch<InboxRow[]>("/api/conversations");
}

export function getConversation(id: number) {
  return apiFetch<ConversationHeader>(`/api/conversations/${id}`);
}

export function listConversationMessages(id: number) {
  return apiFetch<ConversationMessage[]>(`/api/conversations/${id}/messages`);
}

export function createConversationMessage(
  id: number,
  body: { content: string; costume_id?: number | null; reservation_id?: number | null }
) {
  return apiFetch<ConversationMessage>(`/api/conversations/${id}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

export function markConversationRead(id: number) {
  return apiFetch<{ unread_count: number }>(`/api/conversations/${id}/read`, {
    method: "POST"
  });
}

export function getVendorPublicProfile(userId: number) {
  return apiFetch<VendorPublicProfile>(`/api/profiles/vendors/${userId}`);
}

export function getRenterPublicProfile(userId: number) {
  return apiFetch<RenterPublicProfile>(`/api/profiles/users/${userId}`);
}

export const conversationEvents = new EventTarget();
