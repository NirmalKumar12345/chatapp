"use client";

import { useChatStore } from "@/store/chatStore";
import { cn } from "@/lib/utils";
import Sidebar from "../sidebar/sidebar";
import ChatSection from "./chatSection";

export default function ChatLayout() {
  const selectedConversation = useChatStore(
    (state) => state.selectedConversation
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Sidebar: full width on mobile when no conversation is selected */}
      <aside
        className={cn(
          "h-full w-full shrink-0 border-r border-sidebar-border md:w-80 lg:w-96",
          selectedConversation ? "hidden md:block" : "block"
        )}
      >
        <Sidebar />
      </aside>

      {/* Chat Area: full width on mobile when a conversation is selected */}
      <main
        className={cn(
          "h-full min-w-0 flex-1",
          selectedConversation ? "block" : "hidden md:block"
        )}
      >
        <ChatSection />
      </main>
    </div>
  );
}
