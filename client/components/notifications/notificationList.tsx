"use client";

import { BellOff, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
          <div
            className="space-y-2 py-2"
            role="status"
            aria-label="Loading notifications"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-lg p-2.5"
              >
                <Skeleton className="size-9 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-52 max-w-full" />
                </div>
                <Skeleton className="h-3 w-12 shrink-0" />
              </div>
            ))}
          </div>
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
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BellOff className="size-5" />
            </div>
            <p className="text-sm font-medium">You&apos;re all caught up</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              New message notifications will appear here.
            </p>
          </div>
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
