
"use client";

import { useState } from "react";
import { Bell, BellRing, Check, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { urlBase64ToUint8Array } from "@/utils/urlBase64ToUint8Array";
import { Button } from "@/components/ui/button";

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
  const [permission, setPermission] = useState<PermissionStatus>(
    getNotificationPermission
  );
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [serviceWorkerRegistered, setServiceWorkerRegistered] =
    useState(false);

  const [isRegistering, setIsRegistering] = useState(false);

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      toast.error("Your browser does not support desktop notifications");
      setPermission("unsupported");
      return;
    }

    try {
      const result = await Notification.requestPermission();

      setPermission(result);

      if (result === "granted") {
        toast.success("Desktop notifications enabled!");
      } else if (result === "denied") {
        toast.error(
          "Notifications are blocked. Please enable them in browser settings."
        );
      }
    } catch {
      toast.error("Failed to request notification permission");
    }
  };

  const subscribeToPushNotifications = async () => {
    try {
      setIsSubscribing(true);

      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        toast.error("Push notifications are not supported");
        return;
      }

      if (Notification.permission !== "granted") {
        toast.error("Please enable desktop notifications first");
        return;
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        toast.error("VAPID public key is missing");
        return;
      }

      // Get the registered Service Worker.
      const registration = await navigator.serviceWorker.ready;

      // Check whether a subscription already exists.
      let subscription =
        await registration.pushManager.getSubscription();

      // Create a new subscription if one doesn't exist.
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      console.log(
        "Browser Push Subscription:",
        subscription.toJSON()
      );

      toast.success("Browser push subscription created!");
    } catch (error) {
      console.error("Push subscription error:", error);
      toast.error("Failed to create push subscription");
    } finally {
      setIsSubscribing(false);
    }
  };

  const registerServiceWorker = async () => {
    if (!("serviceWorker" in navigator)) {
      toast.error("Service Workers are not supported");
      return;
    }

    try {
      setIsRegistering(true);

      const registration = await navigator.serviceWorker.register("/sw.js");

      await navigator.serviceWorker.ready;

      setServiceWorkerRegistered(true);

      console.log("Service Worker registered:", registration);

      toast.success("Push notification service registered!");
    } catch (error) {
      console.error("Service Worker registration failed:", error);
      toast.error("Failed to register Service Worker");
    } finally {
      setIsRegistering(false);
    }
  };

  const testNotification = () => {
    if (
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      toast.error("Please enable desktop notifications first");
      return;
    }

    const notification = new Notification("MERN ChatApp", {
      body: "Desktop notifications are working successfully!",
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {permission === "unsupported" ? (
        <p className="text-sm text-muted-foreground">
          Desktop notifications are not supported by this browser.
        </p>
      ) : permission === "granted" ? (
        <>
          <span className="flex items-center gap-2 text-sm text-green-600">
            <BellRing className="size-4" />
            Desktop notifications enabled
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={testNotification}
          >
            Test notification
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={registerServiceWorker}
            disabled={isRegistering || serviceWorkerRegistered}
          >
            {isRegistering ? (
              <>
                <LoaderCircle className="mr-2 size-4 animate-spin" />
                Registering...
              </>
            ) : serviceWorkerRegistered ? (
              <>
                <Check className="mr-2 size-4" />
                Service Worker registered
              </>
            ) : (
              "Register Push Service"
            )}
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={enableNotifications}
        >
          <Bell className="mr-2 size-4" />
          Enable desktop notifications
        </Button>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={subscribeToPushNotifications}
        disabled={isSubscribing}
      >
        {isSubscribing ? (
          <>
            <LoaderCircle className="mr-2 size-4 animate-spin" />
            Subscribing...
          </>
        ) : (
          "Subscribe to Push Notifications"
        )}
      </Button>
    </div>
  );
}
