export interface PushSubscriptionPayload {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export interface PushSubscriptionResponse {
  success: boolean;
  message: string;
  subscriptionId: string;
}