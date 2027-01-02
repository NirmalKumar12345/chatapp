import axiosInstance from "@/lib/axios";
import {
  MarkAllReadResponse,
  NotificationResponse,
  SingleNotificationResponse,
  UnreadCountResponse,
} from "@/types/notification";
import { PushSubscriptionPayload, PushSubscriptionResponse } from "@/types/pushSucription";

export const getNotifications = async (
  page = 1
): Promise<NotificationResponse> => {
  const response = await axiosInstance.get(`/notifications?page=${page}`);
  return response.data;
};

export const getUnreadNotificationCount =
  async (): Promise<UnreadCountResponse> => {
    const response = await axiosInstance.get("/notifications/unread-count");
    return response.data;
  };

export const markNotificationAsRead = async (
  notificationId: string
): Promise<SingleNotificationResponse> => {
  const response = await axiosInstance.patch(
    `/notifications/${notificationId}/read`
  );
  return response.data;
};

export const markAllNotificationsAsRead =
  async (): Promise<MarkAllReadResponse> => {
    const response = await axiosInstance.patch("/notifications/read-all");
    return response.data;
  };

export const deleteNotification = async (
  notificationId: string
): Promise<MarkAllReadResponse> => {
  const response = await axiosInstance.delete(
    `/notifications/${notificationId}`
  );
  return response.data;
};

export const clearAllNotifications =
  async (): Promise<MarkAllReadResponse> => {
    const response = await axiosInstance.delete("/notifications/clear-all");
    return response.data;
  };

export const clearConversationNotifications = async (
  conversationId: string
): Promise<MarkAllReadResponse> => {
  const response = await axiosInstance.delete(
    `/notifications/conversation/${conversationId}`
  );
  return response.data;
};

export const subscribeToPushNotifications = async (
  subscription: PushSubscriptionPayload
): Promise<PushSubscriptionResponse> => {
  const response = await axiosInstance.post(
    "/notifications/subscribe",
    subscription
  );
  return response.data;
};

export const unSubscribeFromPushNotifications = async (
  endpoint: string
): Promise<{ success: boolean; message: string }> => {
  const response = await axiosInstance.delete(
    "/notifications/unsubscribe",
    {
      data: { endpoint },
    }
  );

  return response.data;
};
