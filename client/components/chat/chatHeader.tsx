"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { format, isToday, isYesterday } from "date-fns";
import {
  AlignLeft,
  ArrowLeft,
  AtSign,
  Mail,
  Phone,
  Search,
  User,
  X,
} from "lucide-react";

import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { useConversations } from "@/hooks/conversations/useConversations";
import { useUserProfileById } from "@/hooks/users/useUserProfile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

interface ChatHeaderProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
}

const formatLastSeen = (lastSeen?: string | Date | null) => {
  if (!lastSeen) return "Offline";

  const date = lastSeen instanceof Date ? lastSeen : new Date(lastSeen);
  if (Number.isNaN(date.getTime())) return "Offline";

  const time = format(date, "h:mm a");

  if (isToday(date)) return `Last seen today at ${time}`;
  if (isYesterday(date)) return `Last seen yesterday at ${time}`;

  return `Last seen ${format(date, "MMM d, yyyy")} at ${time}`;
};

export default function ChatHeader({
  searchQuery,
  onSearchQueryChange,
}: ChatHeaderProps) {
  const { selectedConversation, setSelectedConversation, isTyping } =
    useChatStore();
  const { user, onlineUsers } = useAuthStore();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    if (!selectedConversation) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedConversation]);

  const { data: conversationsData } = useConversations();
  const conversation =
    conversationsData?.conversations.find(
      (item) => item._id === selectedConversation?._id
    ) ?? selectedConversation;

  const participant = conversation?.participants?.find(
    (p) => p._id !== user?._id
  );
  const isOnline = onlineUsers.includes(participant?._id || "");
  const {
    data: profileData,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useUserProfileById(participant?._id, isProfileOpen);

  if (!selectedConversation || !participant) return null;

  const profile = profileData?.user;

  return (
    <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-sidebar/95 px-3 backdrop-blur-md md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 md:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 cursor-pointer md:hidden"
            aria-label="Back to conversations"
            onClick={() => setSelectedConversation(null)}
          >
            <ArrowLeft className="size-5" />
          </Button>
          <button
            type="button"
            className={`min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-1 py-0.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring md:gap-3 ${
              isSearchOpen ? "hidden sm:flex" : "flex"
            }`}
            onClick={() => setIsProfileOpen(true)}
            aria-label={`View ${participant.name}'s profile`}
          >
            <div className="relative shrink-0">
              <div className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-border/70">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span className="flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-muted">
                        {participant.profilePic ? (
                          <Image
                            src={participant.profilePic}
                            alt=""
                            width={44}
                            height={44}
                            className="size-full object-cover"
                          />
                        ) : (
                          <User className="size-5 text-muted-foreground md:size-5" />
                        )}
                      </span>
                    }
                  />
                  <TooltipContent>
                    <p>View profile</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              {isOnline && (
                <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-emerald-500" />
              )}
            </div>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold md:text-[15px]">
                {participant.name}
              </span>
              <span
                className={`block truncate text-xs transition-colors ${
                  isTyping
                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                    : isOnline
                      ? "text-emerald-600/90 dark:text-emerald-400/90"
                      : "text-muted-foreground"
                }`}
              >
                {isTyping
                  ? "Typing..."
                  : isOnline
                    ? "Online"
                    : formatLastSeen(participant.lastSeen)}
              </span>
            </span>
          </button>
        </div>
        <div
          className={`flex shrink-0 items-center gap-1.5 ${
            isSearchOpen ? "flex-1 sm:flex-initial" : ""
          }`}
        >
          {isSearchOpen && (
            <Input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  onSearchQueryChange("");
                  setIsSearchOpen(false);
                }
              }}
              placeholder="Search in chat..."
              aria-label="Search messages in this conversation"
              autoFocus
              className="h-8 w-full min-w-0 rounded-lg bg-muted/50 px-2.5 text-sm sm:w-52"
            />
          )}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="cursor-pointer rounded-xl"
                  aria-label={
                    isSearchOpen ? "Close message search" : "Search messages"
                  }
                  onClick={() => {
                    if (isSearchOpen) onSearchQueryChange("");
                    setIsSearchOpen(!isSearchOpen);
                  }}
                >
                  {isSearchOpen ? (
                    <X className="size-4" />
                  ) : (
                    <Search className="size-4" />
                  )}
                </Button>
              }
            />
            <TooltipContent>
              <p>{isSearchOpen ? "Close search" : "Search messages"}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Contact Profile</DialogTitle>
          <DialogDescription>
            Contact information for {participant.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-2 py-1">
          <div className="flex size-20 items-center justify-center overflow-hidden rounded-full bg-muted ring-4 ring-primary/10">
            {profile?.profilePic || participant.profilePic ? (
              <Image
                src={profile?.profilePic || participant.profilePic}
                alt={profile?.name || participant.name}
                width={80}
                height={80}
                className="size-full object-cover"
              />
            ) : (
              <User className="size-10 text-muted-foreground" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold">
              {profile?.name || participant.name}
            </h3>
            <Badge variant={isOnline ? "success" : "secondary"}>
              {isOnline ? "Online" : "Offline"}
            </Badge>
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <AtSign className="size-3.5" />
            {profile?.username || participant.username}
          </p>
        </div>

        {isProfileLoading ? (
          <div
            className="grid gap-2"
            role="status"
            aria-label="Loading profile details"
          >
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-xl bg-muted/60 p-3"
              >
                <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-4 w-40" />
                </div>
              </div>
            ))}
          </div>
        ) : isProfileError ? (
          <p className="text-center text-sm text-destructive" role="alert">
            Could not load profile details.
          </p>
        ) : profile ? (
          <div className="grid gap-2">
            <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="break-words text-sm font-medium">
                  {profile.email || "Not added"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Mobile</p>
                <p className="break-words text-sm font-medium">
                  {profile.mobile || "Not added"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
              <AlignLeft className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">About</p>
                <p className="break-words text-sm font-medium">
                  {profile.bio?.trim() || "Not added"}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
