export type PresencePayload = {
  user_id: number;
  is_online: boolean;
  last_active_at: Date | string | null;
};

export async function emitPresenceToCounterparts(params: {
  userId: number;
  isOnline: boolean;
  lastActiveAt: Date | string | null;
  listCounterpartIds: (userId: number) => Promise<number[]>;
  emitToUser: (userId: number, payload: PresencePayload) => void;
}): Promise<void> {
  const userId = Number(params.userId);
  const counterpartIds = await params.listCounterpartIds(userId);
  const payload: PresencePayload = {
    user_id: userId,
    is_online: params.isOnline,
    last_active_at: params.lastActiveAt
  };
  for (const counterpartId of counterpartIds) {
    const id = Number(counterpartId);
    if (!Number.isFinite(id) || id === userId) continue;
    params.emitToUser(id, payload);
  }
}
