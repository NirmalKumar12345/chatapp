"use client";

import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Notification } from "@/types/notification";
import NotificationItem from "@/components/notifications/notificationItem";

interface NotificationListProps {
  items: Notification[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenNotification: (notification: Notification) => void;
  onClearNotification: (notificationId: string) => void;
  deletingNotificationId?: string;
  isDeleting: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}

export default function NotificationList({
  items,
  isLoading,
  isError,
  onRetry,
  onOpenNotification,
  onClearNotification,
  deletingNotificationId,
  isDeleting,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: NotificationListProps) {
  return (
    <>
      <div className="max-h-[min(60dvh,28rem)] space-y-1 overflow-y-auto">
        {isLoading && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading notifications...
          </p>
        )}

        {isError && (
          <div className="space-y-3 py-8 text-center">
            <p className="text-sm text-destructive">
              Failed to load notifications.
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            You&apos;re all caught up.
          </p>
        )}

        {items.map((notification) => (
          <NotificationItem
            key={notification._id}
            notification={notification}
            isDeleting={
              isDeleting && deletingNotificationId === notification._id
            }
            onOpen={() => onOpenNotification(notification)}
            onClear={() => onClearNotification(notification._id)}
          />
        ))}
      </div>

      {hasNextPage && (
        <div className="flex justify-center border-t pt-3">
          <Button
            variant="ghost"
            size="sm"
            className="cursor-pointer"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
          >
            {isFetchingNextPage ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                Loading...
              </>
            ) : (
              "Load older notifications"
            )}
          </Button>
        </div>
      )}
    </>
  );
}
