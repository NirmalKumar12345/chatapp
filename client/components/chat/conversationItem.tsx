"use client";

import { User } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import Image from "next/image";

import { Conversation } from "@/types/conversation";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

interface ConversationItemProps {
  conversation: Conversation;
}

export default function ConversationItem({
  conversation,
}: ConversationItemProps) {
  const formattedTime = conversation.lastMessageAt
    ? isToday(new Date(conversation.lastMessageAt))
      ? format(new Date(conversation.lastMessageAt), "hh:mm a")
      : isYesterday(new Date(conversation.lastMessageAt))
        ? "Yesterday"
        : format(new Date(conversation.lastMessageAt), "dd/MM/yy")
    : "";

  const { selectedConversation, setSelectedConversation } = useChatStore();
  const queryClient = useQueryClient();
  const isActive = selectedConversation?._id === conversation._id;
  const { user, onlineUsers } = useAuthStore();
  const participant = conversation.participants.find(
    (p) => p._id !== user?._id
  );
  const isOnline = participant ? onlineUsers.includes(participant._id) : false;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <button
      type="button"
      onClick={() => {
        if (!isActive) {
          queryClient.removeQueries({
            queryKey: ["messages", conversation._id],
          });
        }
        setSelectedConversation(conversation);
      }}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        isActive
          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs ring-1 ring-primary/15"
          : "hover:bg-sidebar-accent/55"
      )}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div
          className={cn(
            "flex size-11 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-border/60 transition-transform duration-150 group-hover:scale-[1.02]",
            isActive && "ring-primary/30"
          )}
        >
          {participant?.profilePic ? (
            <Image
              src={participant.profilePic}
              alt={participant.name}
              width={44}
              height={44}
              className="size-full object-cover"
            />
          ) : (
            <User className="size-5 text-muted-foreground" />
          )}
        </div>

        {isOnline && (
          <span
            aria-label="Online"
            className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-sidebar bg-emerald-500 shadow-xs"
          />
        )}
      </div>

      {/* User Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3
            className={cn(
              "truncate text-sm",
              hasUnread || isActive ? "font-semibold" : "font-medium"
            )}
          >
            {participant?.name}
          </h3>
          <span
            className={cn(
              "shrink-0 text-[11px]",
              hasUnread
                ? "font-semibold text-primary"
                : "text-muted-foreground"
            )}
          >
            {formattedTime}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-xs",
              hasUnread
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            )}
          >
            {conversation.lastMessage ?? "No messages yet"}
          </p>

          {hasUnread && (
            <Badge className="h-5 min-w-5 px-1.5 text-[11px] font-semibold shadow-xs">
              {conversation.unreadCount > 999
                ? "999+"
                : conversation.unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}
