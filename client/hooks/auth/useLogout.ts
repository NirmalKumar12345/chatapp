"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { socket } from "@/lib/socket";
import { logout } from "@/services/auth.service";
import { unSubscribeFromPushNotifications } from "@/services/notification.service";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";

const clearPushSubscription = async () => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
        return;
    }
    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) return;
        await unSubscribeFromPushNotifications(subscription.endpoint).catch(() => {});
        await subscription.unsubscribe().catch(() => {});
    } catch {
        // best-effort — never let push teardown block logout
    }
};

export const useLogout = () => {
    const router = useRouter();
    const logoutFromStore = useAuthStore((state) => state.logout);
    const setSelectedConversation = useChatStore((state) => state.setSelectedConversation);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logout,
        onSettled: () => {
            logoutFromStore(true);
            setSelectedConversation(null);
            queryClient.clear();
            socket.disconnect();
            void clearPushSubscription();
            router.replace("/login");
        },
    });
};
