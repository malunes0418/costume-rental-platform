"use client";

import { ConversationInbox } from "@/components/chat/ConversationInbox";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { useAuth } from "@/lib/auth";

export default function MessagesPage() {
  const { user, isLoading } = useAuth();
  if (!user && !isLoading) {
    // Only reached in the browser, once the account check is done, so the link keeps ?reservation=12.
    return <LoginFirst title="Log in to see your messages" next={`/messages${window.location.search}`} />;
  }
  return <ConversationInbox basePath="/messages" />;
}
