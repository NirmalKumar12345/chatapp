"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Check, LoaderCircle, User } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";


import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
  addIncomingNotification,
} from "@/hooks/notifications/useNotifications";
import { getConversations } from "@/services/conversation.service";
import { socket } from "@/lib/socket";
import { useChatStore } from "@/store/chatStore";
import Image from "next/image";
import { ConversationResponse } from "@/types/conversation";
import { Notification } from "@/types/notification";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function NotificationDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { notifications, unreadCount } = useNotifications();
  const markAsRead = useMarkNotificationAsRead();
  const markAllAsRead = useMarkAllNotificationsAsRead();
  const setSelectedConversation = useChatStore(
    (state) => state.setSelectedConversation
  );

  useEffect(() => {
    const handleNewNotification = (notification: Notification) => {
      addIncomingNotification(queryClient, notification);
    };

    socket.on("newNotification", handleNewNotification);
    return () => {
      socket.off("newNotification", handleNewNotification);
    };
  }, [queryClient]);

  const notificationItems =
    notifications.data?.pages.flatMap((page) => page.notifications) ?? [];
  const unread = unreadCount.data?.unreadCount ?? 0;

  const openConversation = async (notification: Notification) => {
    try {
      if (!notification.isRead) {
        await markAsRead.mutateAsync(notification._id);
      }
    } catch {
      return;
    }

    try {
      let conversation = queryClient
        .getQueryData<ConversationResponse>(["conversations"])
        ?.conversations.find(
          ({ _id }) => _id === notification.conversation._id
        );

      if (!conversation) {
        const conversations = await queryClient.fetchQuery({
          queryKey: ["conversations"],
          queryFn: getConversations,
        });
        conversation = conversations.conversations.find(
          ({ _id }) => _id === notification.conversation._id
        );
      }

      if (!conversation) {
        toast.error("This conversation is no longer available");
        return;
      }

      setSelectedConversation(conversation);
      setOpen(false);
    } catch {
      toast.error("Failed to open the conversation");
    }
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative cursor-pointer"
            aria-label={
              unread > 0
                ? `Notifications, ${unread} unread`
                : "Notifications"
            }
          />
        }
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between gap-8 pr-8">
            <div className="space-y-2">
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>
                New messages and activity from your conversations.
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="cursor-pointer"
              disabled={unread === 0 || markAllAsRead.isPending}
              onClick={handleMarkAllAsRead}
            >
              {markAllAsRead.isPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              Mark all read
            </Button>
          </div>
        </DialogHeader>

        <div className="max-h-[min(60dvh,28rem)] space-y-1 overflow-y-auto">
          {notifications.isPending && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading notifications...
            </p>
          )}

          {notifications.isError && (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-destructive">
                Failed to load notifications.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void notifications.refetch()}
              >
                Try again
              </Button>
            </div>
          )}

          {!notifications.isPending &&
            !notifications.isError &&
            notificationItems.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                You&apos;re all caught up.
              </p>
            )}

          {notificationItems.map((notification) => (
            <button
              key={notification._id}
              type="button"
              disabled={markAsRead.isPending}
              onClick={() => void openConversation(notification)}
              className={`w-full rounded-lg p-3 text-left transition-colors hover:bg-muted disabled:opacity-60 cursor-pointer ${
                notification.isRead ? "" : "bg-primary/5"
              }`}
            >
              <span className="flex items-start gap-3">
                <span className="flex cursor-pointer size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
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
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-medium">{notification.title}</span>
                    {!notification.isRead && (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </span>
                  <span className="mt-1 block truncate text-sm text-muted-foreground">
                    {notification.body}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {format(new Date(notification.createdAt), "MMM d, h:mm a")}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>

        {notifications.hasNextPage && (
          <div className="flex justify-center border-t pt-3">
            <Button
              variant="ghost"
              size="sm"
              disabled={notifications.isFetchingNextPage}
              onClick={() => void notifications.fetchNextPage()}
            >
              {notifications.isFetchingNextPage
                ? "Loading..."
                : "Load older notifications"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
