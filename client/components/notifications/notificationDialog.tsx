"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Check, LoaderCircle, User } from "lucide-react";
import { toast } from "sonner";


import {
    useMarkAllNotificationsAsRead,
    useClearAllNotifications,
    useDeleteNotification,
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
import { formatTime } from "@/utils/formatTime";

export default function NotificationDialog() {
    const [open, setOpen] = useState(false);
    const [clearAllConfirmationOpen, setClearAllConfirmationOpen] = useState(false);
    const queryClient = useQueryClient();
    const { notifications, unreadCount } = useNotifications();
    const markAsRead = useMarkNotificationAsRead();
    const markAllAsRead = useMarkAllNotificationsAsRead();
    const deleteOne = useDeleteNotification();
    const clearAll = useClearAllNotifications();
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

            setSelectedConversation(conversation);
            setOpen(false);
        } catch {
            toast.error("Failed to open the conversation");
        }
    };

    const handleMarkAllAsRead = () => {
        markAllAsRead.mutate();
    };

    const handleDeleteNotification = (notificationId: string) => {
        deleteOne.mutate(notificationId);
    };

    const handleClearAll = () => {
        setClearAllConfirmationOpen(true);
    };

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
                    <div className="flex items-center justify-between gap-4 pr-8">
                        <div className="space-y-2">
                            <DialogTitle>Notifications</DialogTitle>
                            <DialogDescription>
                                New messages and activity from your conversations.
                            </DialogDescription>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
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
                            <Button
                                variant="ghost"
                                size="sm"
                                title="Clear all notifications"
                                className="cursor-pointer bg-gray-200 text-destructive hover:text-destructive"
                                disabled={
                                    totalNotifications === 0 || clearAll.isPending
                                }
                                onClick={handleClearAll}
                            >
                                Clear all
                            </Button>
                        </div>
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


                    {notificationItems.map((notification) => {
                        const isUnread = !notification.isRead;

                        return (
                            <div
                                key={notification._id}
                                className={`group flex w-full items-center gap-1 rounded-xl border p-3
  transition-all duration-200 cursor-pointer
  ${isUnread
                                        ? "border-primary/20 bg-primary/6 hover:bg-primary/10"
                                        : "border-transparent bg-background hover:bg-muted/60"
                                    }
  `}
                            >
                                <button
                                    type="button"
                                    disabled={markAsRead.isPending || deleteOne.isPending}
                                    onClick={() => void openConversation(notification)}
                                    className="min-w-0 flex-1 text-left disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                <span className="flex items-start gap-3">
                                    {/* Sender Avatar */}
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

                                    {/* Notification Content */}
                                    <span className="min-w-0 flex-1">
                                        {/* Title and Status Indicator */}
                                        <span className="flex items-center justify-between gap-2">
                                            <span
                                                className={`font-medium ${isUnread
                                                    ? "text-foreground"
                                                    : "text-muted-foreground"
                                                    }`}
                                            >
                                                {notification.title}
                                            </span>

                                            {isUnread && (
                                                <span className="size-2 shrink-0 rounded-full bg-primary" />
                                            )}
                                        </span>

                                        {/* Message */}
                                        <span
                                            className={`mt-1 block truncate text-sm ${isUnread
                                                    ? "text-foreground/80"
                                                    : "text-muted-foreground"
                                                }`}
                                        >
                                            {notification.body}
                                        </span>

                                        {/* Timestamp and Status Chip */}
                                        <span className="mt-2 flex flex-wrap items-center gap-2">
                                            <span className="text-xs text-muted-foreground">
                                                {formatTime(notification.createdAt)}
                                            </span>

                                            <span
                                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${isUnread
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
                                    title="Clear notification"
                                    className="shrink-0 cursor-pointer bg-primary/10 text-primary hover:text-destructive"
                                    disabled={deleteOne.isPending}
                                    onClick={() => handleDeleteNotification(notification._id)}
                                >
                                    {deleteOne.isPending &&
                                    deleteOne.variables === notification._id ? (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    ) : (
                                        "Clear"
                                    )}
                                </Button>
                            </div>
                        );
                    })}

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
        <Dialog
            open={clearAllConfirmationOpen}
            onOpenChange={(nextOpen) => {
                if (!clearAll.isPending) {
                    setClearAllConfirmationOpen(nextOpen);
                }
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Clear all notifications?</DialogTitle>
                    <DialogDescription>
                        This will permanently remove all of your notifications. This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        disabled={clearAll.isPending}
                        className="cursor-pointer"
                        onClick={() => setClearAllConfirmationOpen(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        disabled={clearAll.isPending}
                        className="cursor-pointer"
                        onClick={handleConfirmClearAll}
                    >
                        {clearAll.isPending && (
                            <LoaderCircle className="size-4 animate-spin" />
                        )}
                        Clear all
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
        </>
    );
}
