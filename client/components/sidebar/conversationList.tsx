
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, MessageSquarePlus } from "lucide-react";

import { useConversations } from "@/hooks/conversations/useConversations";
import { useChatStore } from "@/store/chatStore";
import { Skeleton } from "@/components/ui/skeleton";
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
      <div
        className="space-y-2 p-2"
        role="status"
        aria-label="Loading conversations"
      >
        {Array.from({ length: 7 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-xl p-3"
          >
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <Skeleton className="h-3 w-10" />
              {index % 3 === 0 && (
                <Skeleton className="h-4 w-5 rounded-full" />
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center"
        role="alert"
      >
        <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" />
        </div>
        <p className="text-sm font-medium text-destructive">
          Failed to load conversations
        </p>
        <p className="text-xs text-muted-foreground">
          Check your connection and try refreshing the page.
        </p>
      </div>
    );
  }

  if (!data?.conversations?.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <MessageSquarePlus className="size-6" />
        </div>
        <p className="text-sm font-medium">No conversations yet</p>
        <p className="max-w-xs text-xs text-muted-foreground">
          Search for a user above or start a new chat to begin messaging.
        </p>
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
