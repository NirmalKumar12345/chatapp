
export interface NotificationSender {
  _id: string;
  name: string;
  username?: string;
  profilePic?: string;
}

export interface NotificationConversation {
  _id: string;
}

export interface NotificationMessage {
  _id: string;
  text: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  recipient: string;
  sender: NotificationSender;
  conversation: NotificationConversation;
  message: NotificationMessage;
  type: "new_message";
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationResponse {
  success: boolean;
  page: number;
  limit: number;
  totalNotifications: number;
  totalPages: number;
  unreadCount: number;
  notifications: Notification[];
}

export interface UnreadCountResponse {
  success: boolean;
  unreadCount: number;
}

export interface SingleNotificationResponse {
  success: boolean;
  message: string;
  notification: Notification;
}

export interface MarkAllReadResponse {
  success: boolean;
  message: string;
}
