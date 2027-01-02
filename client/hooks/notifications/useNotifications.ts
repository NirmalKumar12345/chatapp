import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import {
  getNotifications,
  getUnreadNotificationCount,
  clearAllNotifications,
  clearConversationNotifications,
  deleteNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/services/notification.service";
import {
  Notification,
  NotificationResponse,
  UnreadCountResponse,
} from "@/types/notification";
import { useAuthStore } from "@/store/authStore";

export const notificationQueryKeys = {
  all: ["notifications"] as const,
  list: ["notifications", "list"] as const,
  unreadCount: ["notifications", "unread-count"] as const,
};

export const useNotifications = () => {
  const { user } = useAuthStore();
  const enabled = Boolean(user?._id);

  const notifications = useInfiniteQuery({
    queryKey: notificationQueryKeys.list,
    queryFn: ({ pageParam }) => getNotifications(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled,
  });

  const unreadCount = useQuery({
    queryKey: notificationQueryKeys.unreadCount,
    queryFn: getUnreadNotificationCount,
    enabled,
  });

  return { notifications, unreadCount };
};

const invalidateNotificationQueries = (
  queryClient: ReturnType<typeof useQueryClient>
) => {
  void queryClient.invalidateQueries({
    queryKey: notificationQueryKeys.all,
  });
};

const showNotificationError = (error: unknown, fallback: string) => {
  const responseMessage =
    error instanceof AxiosError
      ? (error.response?.data as { message?: string } | undefined)?.message
      : undefined;
  toast.error(responseMessage ?? fallback);
};

export const useMarkNotificationAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: () => invalidateNotificationQueries(queryClient),
    onError: (error) =>
      showNotificationError(error, "Failed to mark notification as read"),
  });
};

export const useMarkAllNotificationsAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: (response) => {
      invalidateNotificationQueries(queryClient);
      toast.success(response.message);
    },
    onError: (error) =>
      showNotificationError(error, "Failed to mark notifications as read"),
  });
};

export const useDeleteNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteNotification,
    onSuccess: () => invalidateNotificationQueries(queryClient),
    onError: (error) =>
      showNotificationError(error, "Failed to clear notification"),
  });
};

export const useClearConversationNotifications = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearConversationNotifications,
    onSuccess: () => invalidateNotificationQueries(queryClient),
    onError: (error) =>
      showNotificationError(error, "Failed to clear notifications"),
  });
};

export const useClearAllNotifications = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearAllNotifications,
    onSuccess: (response) => {
      queryClient.setQueryData<InfiniteData<NotificationResponse>>(
        notificationQueryKeys.list,
        (previous) => {
          if (!previous?.pages.length) return previous;
          const firstPage = previous.pages[0];
          return {
            pages: [
              {
                ...firstPage,
                page: 1,
                totalNotifications: 0,
                totalPages: 0,
                unreadCount: 0,
                notifications: [],
              },
            ],
            pageParams: [previous.pageParams[0] ?? 1],
          };
        }
      );
      queryClient.setQueryData<UnreadCountResponse>(
        notificationQueryKeys.unreadCount,
        (previous) =>
          previous ? { ...previous, unreadCount: 0 } : { success: true, unreadCount: 0 }
      );
      toast.success(response.message);
    },
    onError: (error) =>
      showNotificationError(error, "Failed to clear notifications"),
  });
};

export const addIncomingNotification = (
  queryClient: ReturnType<typeof useQueryClient>,
  notification: Notification
) => {
  const cachedNotifications =
    queryClient.getQueryData<InfiniteData<NotificationResponse>>(
      notificationQueryKeys.list
    );
  if (
    cachedNotifications?.pages.some((page) =>
      page.notifications.some(({ _id }) => _id === notification._id)
    )
  ) {
    return;
  }

  queryClient.setQueryData<InfiniteData<NotificationResponse>>(
    notificationQueryKeys.list,
    (previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        pages: previous.pages.map((page, index) =>
          index === 0
            ? {
                ...page,
                notifications: [notification, ...page.notifications],
                totalNotifications: page.totalNotifications + 1,
                unreadCount: page.unreadCount + 1,
              }
            : page
        ),
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationQueryKeys.unreadCount,
    (previous) =>
      previous
        ? { ...previous, unreadCount: previous.unreadCount + 1 }
        : previous
  );
};
