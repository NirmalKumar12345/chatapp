
"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Bell,
  BellRing,
  LoaderCircle,
  Power,
  Settings,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { urlBase64ToUint8Array } from "@/utils/urlBase64ToUint8Array";
import { setDesktopNotificationsDisabled } from "@/lib/desktopNotificationPreference";
import {
  subscribeToPushNotifications,
  unSubscribeFromPushNotifications,
} from "@/services/notification.service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type PermissionStatus = NotificationPermission | "unsupported";

const getNotificationPermission = (): PermissionStatus => {
  if (
    typeof window === "undefined" ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }

  return Notification.permission;
};

export default function DesktopNotificationSettings() {
  const [permission, setPermission] =
    useState<PermissionStatus>(getNotificationPermission);

  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isCheckingPush, setIsCheckingPush] = useState(true);
  const [isUpdatingPush, setIsUpdatingPush] = useState(false);

  // Check existing browser push subscription on page load.
  useEffect(() => {
    const checkPushSubscription = async () => {
      try {
        if (
          !("serviceWorker" in navigator) ||
          !("PushManager" in window)
        ) {
          return;
        }

        const registration =
          await navigator.serviceWorker.getRegistration();

        if (!registration) return;

        const subscription =
          await registration.pushManager.getSubscription();

        setIsPushEnabled(!!subscription);
      } catch (error) {
        console.error("Checking push subscription failed:", error);
      } finally {
        setIsCheckingPush(false);
      }
    };

    checkPushSubscription();
  }, []);

  // Enable push notifications.
  const enablePushNotifications = async () => {
    try {
      setIsUpdatingPush(true);

      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        toast.error("Push notifications are not supported");
        return;
      }

      let currentPermission = Notification.permission;

      if (currentPermission !== "granted") {
        currentPermission = await Notification.requestPermission();
        setPermission(currentPermission);
      }

      if (currentPermission !== "granted") {
        toast.error(
          currentPermission === "denied"
            ? "Notifications are blocked. Enable them in browser settings."
            : "Please allow notification permission."
        );
        return;
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        toast.error("VAPID public key is missing");
        return;
      }

      // Register Service Worker.
      await navigator.serviceWorker.register("/sw.js");

      const registration = await navigator.serviceWorker.ready;

      // Check existing subscription.
      let subscription =
        await registration.pushManager.getSubscription();

      // Create subscription if it doesn't exist.
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const subscriptionData = subscription.toJSON();

      const endpoint = subscriptionData.endpoint;
      const p256dh = subscriptionData.keys?.p256dh;
      const auth = subscriptionData.keys?.auth;

      if (!endpoint || !p256dh || !auth) {
        throw new Error("Invalid push subscription data");
      }

      // Save subscription in backend.
      const response = await subscribeToPushNotifications({
        endpoint,
        expirationTime: subscriptionData.expirationTime ?? null,
        keys: {
          p256dh,
          auth,
        },
      });

      await setDesktopNotificationsDisabled(false);
      setIsPushEnabled(true);

      toast.success(
        response.message || "Push notifications enabled!"
      );
    } catch (error) {
      console.error("Enable push notifications failed:", error);
      toast.error("Failed to enable push notifications");
    } finally {
      setIsUpdatingPush(false);
    }
  };

  // Disable push notifications.
  const disablePushNotifications = async () => {
    try {
      setIsUpdatingPush(true);
      await setDesktopNotificationsDisabled(true);

      const registration =
        await navigator.serviceWorker.getRegistration();

      const subscription =
        await registration?.pushManager.getSubscription();

      if (!subscription) {
        setIsPushEnabled(false);
        toast.info("No active browser push subscription found");
        return;
      }

      const endpoint = subscription.endpoint;
      const [serverResult, browserResult] = await Promise.allSettled([
        unSubscribeFromPushNotifications(endpoint),
        subscription.unsubscribe(),
      ]);

      const browserUnsubscribed =
        browserResult.status === "fulfilled" && browserResult.value;
      setIsPushEnabled(!browserUnsubscribed);

      if (
        serverResult.status === "rejected" ||
        browserResult.status === "rejected" ||
        !browserUnsubscribed
      ) {
        console.error("Push notification disable did not fully complete:", {
          serverError:
            serverResult.status === "rejected"
              ? serverResult.reason
              : undefined,
          browserError:
            browserResult.status === "rejected"
              ? browserResult.reason
              : undefined,
        });
        toast.error(
          "Desktop alerts are muted in this app, but push could not be fully disabled. Please try again."
        );
        return;
      }

      toast.success(
        serverResult.value.message || "Push notifications disabled!"
      );
    } catch (error) {
      console.error("Disable push notifications failed:", error);
      toast.error("Failed to disable push notifications");
    } finally {
      setIsUpdatingPush(false);
    }
  };

  // Test browser notification.
  const testNotification = () => {
    if (
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      toast.error("Please enable notification permission first");
      return;
    }

    const notification = new Notification("MERN ChatApp", {
      body: "Desktop notifications are working successfully!",
      icon: "/favicon.ico",
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  };

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-pointer"
            aria-label="Notification preferences"
          />
        }
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="flex size-full items-center justify-center">
                <Settings className="size-5" />
              </span>
            }
          />
          <TooltipContent>
            <p>Notification settings</p>
          </TooltipContent>
        </Tooltip>
      </DialogTrigger>

      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b px-6 py-5 pr-12">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <BellRing className="size-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg">
                Notification settings
              </DialogTitle>
              <DialogDescription>
                Choose whether ChatApp can send desktop alerts on this browser.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 p-6">
          {isCheckingPush ? (
            <div
              className="flex items-center gap-3 rounded-lg border p-4 text-sm text-muted-foreground"
              role="status"
            >
              <LoaderCircle className="size-4 animate-spin" />
              Checking this browser&apos;s notification settings...
            </div>
          ) : permission === "unsupported" ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground">
              Desktop notifications are not supported by this browser.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 rounded-xl border p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
                      isPushEnabled
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isPushEnabled ? (
                      <Check className="size-4" />
                    ) : (
                      <Bell className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">
                        Desktop notifications
                      </p>
                      <Badge variant={isPushEnabled ? "success" : "secondary"}>
                        {isPushEnabled ? "On" : "Off"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {isPushEnabled
                        ? "Enabled for this browser."
                        : "Disabled for this browser."}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={isPushEnabled}
                  disabled={isUpdatingPush || permission === "denied"}
                  aria-label="Toggle desktop notifications"
                  onCheckedChange={(checked) => {
                    if (checked) {
                      void enablePushNotifications();
                    } else {
                      void disablePushNotifications();
                    }
                  }}
                />
              </div>

              {permission === "denied" ? (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-muted-foreground">
                  Notifications are blocked in browser settings. Allow them
                  for this site, then reload ChatApp to enable desktop alerts.
                </p>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row">
                {isPushEnabled ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 cursor-pointer"
                      onClick={testNotification}
                    >
                      <BellRing className="size-4" />
                      Send test notification
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 cursor-pointer"
                      onClick={disablePushNotifications}
                      disabled={isUpdatingPush}
                    >
                      {isUpdatingPush ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Power className="size-4" />
                      )}
                      Disable notifications
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    className="w-full cursor-pointer"
                    onClick={enablePushNotifications}
                    disabled={isUpdatingPush || permission === "denied"}
                  >
                    {isUpdatingPush ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <Bell className="size-4" />
                    )}
                    Enable desktop notifications
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
