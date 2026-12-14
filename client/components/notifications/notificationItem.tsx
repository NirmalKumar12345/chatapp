"use client";

import Image from "next/image";
import { LoaderCircle, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Notification } from "@/types/notification";
import { formatTime } from "@/utils/formatTime";

interface NotificationItemProps {
  notification: Notification;
  isDeleting: boolean;
  onOpen: () => void;
  onClear: () => void;
}

export default function NotificationItem({
  notification,
  isDeleting,
  onOpen,
  onClear,
}: NotificationItemProps) {
  const isUnread = !notification.isRead;

  return (
    <div
      className={`group flex w-full items-center gap-1 rounded-xl border p-3 transition-all duration-200 ${
        isUnread
          ? "border-primary/20 bg-primary/6 hover:bg-primary/10"
          : "border-transparent bg-background hover:bg-muted/60"
      }`}
    >
      <button
        type="button"
        disabled={isDeleting}
        onClick={onOpen}
        className="min-w-0 flex-1 text-left disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        <span className="flex items-start gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
            {notification.sender.profilePic ? (
              <Image
                src={notification.sender.profilePic}
                alt=""
                width={48}
                height={48}
                className="size-full object-cover"
              />
            ) : (
              <User className="size-6 text-muted-foreground" />
            )}
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span
                className={`font-medium ${
                  isUnread ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {notification.title}
              </span>
              {isUnread && (
                <span className="size-2 shrink-0 rounded-full bg-primary" />
              )}
            </span>

            <span
              className={`mt-1 block truncate text-sm ${
                isUnread ? "text-foreground/80" : "text-muted-foreground"
              }`}
            >
              {notification.body}
            </span>

            <span className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {formatTime(notification.createdAt)}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isUnread
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {isUnread ? "Unread" : "Read"}
              </span>
            </span>
          </span>
        </span>
      </button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="shrink-0 cursor-pointer bg-primary/10 text-primary hover:text-destructive"
        disabled={isDeleting}
        onClick={onClear}
      >
        {isDeleting ? <LoaderCircle className="size-4 animate-spin" /> : "Clear"}
      </Button>
    </div>
  );
}
