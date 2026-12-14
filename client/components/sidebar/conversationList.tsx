
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useConversations } from "@/hooks/conversations/useConversations";
import { useChatStore } from "@/store/chatStore";
import ConversationItem from "../chat/conversationItem";

export default function ConversationList() {
  const { data, isLoading, isError } = useConversations();

  const setSelectedConversation = useChatStore(
    (state) => state.setSelectedConversation
  );

  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || !data?.conversations?.length) return;

    // Read the conversation ID from the notification URL.
    const currentUrl = new URL(window.location.href);
    const conversationId = currentUrl.searchParams.get("conversationId");

    if (!conversationId) return;

    // Find the matching conversation.
    const conversation = data.conversations.find(
      (item) => item._id === conversationId
    );

    if (!conversation) return;

    // Open the selected conversation.
    setSelectedConversation(conversation);

    // Remove conversationId from the URL.
    currentUrl.searchParams.delete("conversationId");

    const cleanUrl = `${pathname}${currentUrl.search}${currentUrl.hash}`;

    router.replace(cleanUrl, { scroll: false });
  }, [
    data?.conversations,
    isLoading,
    pathname,
    router,
    setSelectedConversation,
  ]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-10 text-sm text-muted-foreground">
        Loading conversations...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex justify-center py-10 text-sm text-red-500">
        Failed to load conversations.
      </div>
    );
  }

  if (!data?.conversations?.length) {
    return (
      <div className="flex justify-center py-10 text-sm text-muted-foreground">
        No conversations yet.
      </div>
    );
  }

  return (
    <div className="space-y-2 p-2">
      {data.conversations.map((conversation) => (
        <ConversationItem
          key={conversation._id}
          conversation={conversation}
        />
      ))}
    </div>
  );
}
