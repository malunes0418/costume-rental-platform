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
  | { as: "vendor"; renter_user_id: number; reservation_id?: number };

export type ConversationOpened = {
  conversation: { id: number; renter_user_id: number; vendor_user_id: number };
  costume_id: number | null;
  reservation_id: number | null;
};

export type InboxRow = {
  id: number;
  counterpart: { id: number; name: string | null };
  last_message: {
    id: number;
    content: string;
    created_at: string;
    sender_id: number;
  } | null;
  unread_count: number;
  updated_at: string;
};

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

export const conversationEvents = new EventTarget();
