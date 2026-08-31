import { apiFetch } from "./api";

export { MESSAGE_MAX_LENGTH } from "./conversations";

export type Message = {
  id: number;
  reservation_id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

export function listReservationMessages(id: number) {
  return apiFetch<Message[]>(`/api/reservations/${id}/messages`);
}

export function createReservationMessage(id: number, content: string) {
  return apiFetch<Message>(`/api/reservations/${id}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content })
  });
}
