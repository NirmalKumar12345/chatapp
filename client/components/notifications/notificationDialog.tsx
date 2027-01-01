"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Check, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import {
  addIncomingNotification,
  useClearAllNotifications,
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
} from "@/hooks/notifications/useNotifications";
import { getConversations } from "@/services/conversation.service";
import { getMessage } from "@/services/message.service";
import { socket } from "@/lib/socket";
import { areDesktopNotificationsDisabled } from "@/lib/desktopNotificationPreference";
import { useChatStore } from "@/store/chatStore";
import { MessagesResponse } from "@/types/message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConversationResponse } from "@/types/conversation";
import type { Notification } from "@/types/notification";
import ClearAllNotificationsDialog from "@/components/notifications/clearAllNotificationsDialog";
import NotificationList from "@/components/notifications/notificationList";

export default function NotificationDialog() {
  const [open, setOpen] = useState(false);
  const [clearAllConfirmationOpen, setClearAllConfirmationOpen] =
    useState(false);
  const queryClient = useQueryClient();
  const { notifications, unreadCount } = useNotifications();
  const markAsRead = useMarkNotificationAsRead();
  const markAllAsRead = useMarkAllNotificationsAsRead();
  const deleteOne = useDeleteNotification();
  const clearAll = useClearAllNotifications();
  const setSelectedConversation = useChatStore(
    (state) => state.setSelectedConversation
  );

  
  const notificationItems = useMemo<Notification[]>(() => {
    const seen = new Set<string>();
    return (
      notifications.data?.pages
        .flatMap((page) => page.notifications)
        .filter((item) => {
          if (!item?._id || seen.has(item._id)) return false;
          seen.add(item._id);
          return true;
        }) ?? []
    );
  }, [notifications.data]);
  const unread = unreadCount.data?.unreadCount ?? 0;
  const totalNotifications =
    notifications.data?.pages[0]?.totalNotifications ?? 0;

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

      const messageId = notification.message?._id;
      const messageCreatedAt = notification.message?.createdAt;

      if (messageId && messageCreatedAt) {
        const before = new Date(
          new Date(messageCreatedAt).getTime() + 1
        ).toISOString();
        try {
          const seedPage = await queryClient.fetchQuery<MessagesResponse>({
            queryKey: ["messages", conversation._id, "jump", messageId],
            queryFn: () => getMessage(conversation._id, 1, before),
          });
          queryClient.setQueryData(["messages", conversation._id], {
            pages: [seedPage],
            pageParams: [{ direction: "older", cursor: before }],
          });
        } catch {
          toast.error("Could not load that message.");
          return;
        }
        setSelectedConversation(conversation, messageId);
      } else {
        setSelectedConversation(conversation);
      }
      setOpen(false);
    } catch {
      toast.error("Failed to open the conversation");
    }
  };

useEffect(() => {
  const handleNewNotification = (notification: Notification) => {
    // Keep your existing in-app notification behavior.
    addIncomingNotification(queryClient, notification);

    // Show desktop notification only when the tab is hidden.
    if (document.visibilityState === "visible") {
      return;
    }

    if (areDesktopNotificationsDisabled()) {
      return;
    }

    // Check browser support and permission.
    if (
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return;
    }

    const desktopNotification = new Notification(
      notification.title || "New message",
      {
        body: notification.body,
        icon: notification.sender.profilePic,
        tag: `notification-${notification._id}`,
      }
    );

    // Focus ChatApp and jump to the referenced message.
    desktopNotification.onclick = () => {
      window.focus();
      desktopNotification.close();
      void openConversation(notification);
    };

  };

  socket.on("newNotification", handleNewNotification);

  return () => {
    socket.off("newNotification", handleNewNotification);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [queryClient]);

  const handleConfirmClearAll = () => {
    clearAll.mutate(undefined, {
      onSuccess: () => setClearAllConfirmationOpen(false),
    });
  };

  return (
    <>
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
            <div className="flex flex-col gap-3 pr-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pr-8">
              <div className="space-y-1">
                <DialogTitle>Notifications</DialogTitle>
                <DialogDescription>
                  New messages and activity from your conversations.
                </DialogDescription>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer"
                  disabled={unread === 0 || markAllAsRead.isPending}
                  onClick={() => markAllAsRead.mutate()}
                >
                  {markAllAsRead.isPending ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  Mark all read
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="cursor-pointer hover:bg-destructive/15 hover:text-destructive"
                  disabled={totalNotifications === 0 || clearAll.isPending}
                  onClick={() => setClearAllConfirmationOpen(true)}
                >
                  Clear all
                </Button>
              </div>
            </div>
          </DialogHeader>

          <NotificationList
            items={notificationItems}
            isLoading={notifications.isPending}
            isError={notifications.isError}
            onRetry={() => void notifications.refetch()}
            onOpenNotification={(notification) =>
              void openConversation(notification)
            }
            onClearNotification={(notificationId) =>
              deleteOne.mutate(notificationId)
            }
            deletingNotificationId={deleteOne.variables}
            isDeleting={deleteOne.isPending}
            hasNextPage={notifications.hasNextPage}
            isFetchingNextPage={notifications.isFetchingNextPage}
            onLoadMore={() => void notifications.fetchNextPage()}
          />
        </DialogContent>
      </Dialog>

      <ClearAllNotificationsDialog
        open={clearAllConfirmationOpen}
        isPending={clearAll.isPending}
        onOpenChange={setClearAllConfirmationOpen}
        onConfirm={handleConfirmClearAll}
      />
    </>
  );
}
