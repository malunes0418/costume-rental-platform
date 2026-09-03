export function parsePositiveInt(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export function otherParticipant(
  conversation: { renter_user_id: number | string; vendor_user_id: number | string },
  userId: number
): number {
  const renter = Number(conversation.renter_user_id);
  const vendor = Number(conversation.vendor_user_id);
  const me = Number(userId);
  if (me === renter) return vendor;
  if (me === vendor) return renter;
  throw new Error("Not a participant");
}

type ConversationParties = {
  renter_user_id: number | string;
  vendor_user_id: number | string;
};

export async function assertCanRelayTyping(
  getForUser: (conversationId: number, userId: number) => Promise<ConversationParties>,
  conversationId: number,
  userId: number
): Promise<{ conversationId: number; otherUserId: number } | null> {
  try {
    const conversation = await getForUser(conversationId, userId);
    return {
      conversationId: Number(conversationId),
      otherUserId: otherParticipant(conversation, userId)
    };
  } catch {
    return null;
  }
}

type TypingTimeoutEntry = {
  timeout: ReturnType<typeof setTimeout>;
  conversationId: number;
  userId: number;
  otherUserId: number;
};

export class TypingTimeouts {
  private readonly timeouts = new Map<string, TypingTimeoutEntry>();

  schedule(
    conversationId: number,
    userId: number,
    onExpire: () => void,
    otherUserId = 0,
    ms = 5000
  ): void {
    this.clear(conversationId, userId);
    const key = this.key(conversationId, userId);
    const entry: TypingTimeoutEntry = {
      conversationId: Number(conversationId),
      userId: Number(userId),
      otherUserId: Number(otherUserId),
      timeout: setTimeout(() => {
        this.timeouts.delete(key);
        onExpire();
      }, ms)
    };
    this.timeouts.set(key, entry);
  }

  clear(conversationId: number, userId: number): void {
    const key = this.key(conversationId, userId);
    const entry = this.timeouts.get(key);
    if (!entry) return;
    clearTimeout(entry.timeout);
    this.timeouts.delete(key);
  }

  clearUser(userId: number): Array<{ conversationId: number; userId: number; otherUserId: number }> {
    const me = Number(userId);
    const stopped: Array<{ conversationId: number; userId: number; otherUserId: number }> = [];
    for (const [key, entry] of this.timeouts) {
      if (entry.userId !== me) continue;
      clearTimeout(entry.timeout);
      this.timeouts.delete(key);
      stopped.push({
        conversationId: entry.conversationId,
        userId: entry.userId,
        otherUserId: entry.otherUserId
      });
    }
    return stopped;
  }

  private key(conversationId: number, userId: number): string {
    return `${Number(conversationId)}:${Number(userId)}`;
  }
}

export type TypingPayload = {
  conversation_id: number;
  user_id: number;
  typing: boolean;
};

export async function relayTypingEvent(params: {
  payload: unknown;
  userId: number;
  typing: boolean;
  getForUser: (conversationId: number, userId: number) => Promise<ConversationParties>;
  emitTyping: (otherUserId: number, payload: TypingPayload) => void;
  timeouts: TypingTimeouts;
}): Promise<void> {
  const conversationId = parsePositiveInt(
    params.payload && typeof params.payload === "object"
      ? (params.payload as { conversation_id?: unknown }).conversation_id
      : undefined
  );
  if (conversationId == null) return;

  const relay = await assertCanRelayTyping(params.getForUser, conversationId, params.userId);
  if (!relay) return;

  const event: TypingPayload = {
    conversation_id: relay.conversationId,
    user_id: Number(params.userId),
    typing: params.typing
  };
  params.emitTyping(relay.otherUserId, event);

  if (params.typing) {
    params.timeouts.schedule(
      relay.conversationId,
      Number(params.userId),
      () => {
        params.emitTyping(relay.otherUserId, { ...event, typing: false });
      },
      relay.otherUserId
    );
  } else {
    params.timeouts.clear(relay.conversationId, Number(params.userId));
  }
}

export function stopTypingOnDisconnect(
  timeouts: TypingTimeouts,
  userId: number,
  emitTyping: (otherUserId: number, payload: TypingPayload) => void
): void {
  for (const entry of timeouts.clearUser(userId)) {
    emitTyping(entry.otherUserId, {
      conversation_id: entry.conversationId,
      user_id: Number(userId),
      typing: false
    });
  }
}
