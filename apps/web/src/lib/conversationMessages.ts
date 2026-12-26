import type { ConversationMessage } from "./conversations";

function isPending(message: ConversationMessage) {
  return Number(message.id) < 0;
}

function sameOutgoing(pending: ConversationMessage, server: ConversationMessage) {
  return (
    isPending(pending) &&
    Number(pending.sender_id) === Number(server.sender_id) &&
    pending.content === server.content
  );
}

/** Keep one copy when the socket echo arrives before the send response. */
export function mergeIncomingMessage(
  current: ConversationMessage[],
  incoming: ConversationMessage
): ConversationMessage[] {
  const incomingId = Number(incoming.id);
  if (current.some((message) => Number(message.id) === incomingId)) return current;

  let droppedPending = false;
  const kept = current.filter((message) => {
    if (!droppedPending && sameOutgoing(message, incoming)) {
      droppedPending = true;
      return false;
    }
    return true;
  });
  return [...kept, { ...incoming, id: incomingId }];
}

/** Replace optimistic rows with the matching server messages from a reload. */
export function mergeLoadedMessages(
  current: ConversationMessage[],
  loaded: ConversationMessage[]
): ConversationMessage[] {
  const loadedIds = new Set(loaded.map((message) => Number(message.id)));
  const knownIds = new Set(
    current.filter((message) => Number(message.id) >= 0).map((message) => Number(message.id))
  );
  const newcomers = loaded.filter((message) => !knownIds.has(Number(message.id)));
  const claimed = new Set<number>();
  const unmatchedPending: ConversationMessage[] = [];

  for (const local of current) {
    if (!isPending(local)) continue;
    const matchIndex = newcomers.findIndex(
      (server, index) => !claimed.has(index) && sameOutgoing(local, server)
    );
    if (matchIndex >= 0) {
      claimed.add(matchIndex);
      continue;
    }
    unmatchedPending.push(local);
  }

  const extras = current.filter((message) => {
    const id = Number(message.id);
    return id >= 0 && !loadedIds.has(id);
  });

  return [...loaded, ...extras, ...unmatchedPending];
}
