"use client";

import { useState } from "react";
import { useChatStore } from "@/store/chatStore";
import ChatHeader from "./chatHeader";
import MessageInput from "./messageInput";
import MessageList from "./messageList";
import EmptyChat from "./emptyChat";
import { useSocket } from "@/hooks/socket/useSocket";
import { useReceiverMessage } from "@/hooks/socket/useReceiverMessage";
import { useTyping } from "@/hooks/socket/useTyping";

export default function ChatSection() {
  const { selectedConversation } = useChatStore();
  const conversationId = selectedConversation?._id;
  const [search, setSearch] = useState<{
    conversationId: string | null;
    query: string;
  }>({ conversationId: null, query: "" });
  const searchQuery =
    search.conversationId === conversationId ? search.query : "";
  useSocket();
  useReceiverMessage();
  useTyping();

  if (!selectedConversation) {
    return <EmptyChat />;
  }
  return (
    <div className="chat-canvas-bg flex h-full flex-col">
      <ChatHeader
        searchQuery={searchQuery}
        onSearchQueryChange={(query) =>
          setSearch({ conversationId: conversationId ?? null, query })
        }
      />

      <MessageList searchQuery={searchQuery} />

      <MessageInput key={selectedConversation._id} />
    </div>
  );
}
