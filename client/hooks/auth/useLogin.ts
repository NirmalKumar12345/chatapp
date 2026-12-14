"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { login } from "@/services/auth.service";
import { useAuthStore } from "@/store/authStore";


export const useLogin = () => {
  const router = useRouter();

  const { setUser, setAccessToken, setIsLoggedOut } = useAuthStore();
  const isSafeChatUrl = (value: string | null): boolean => {
    if (!value || !value.startsWith("/") || value.startsWith("//")) {
      return false;
    }

    try {
      const url = new URL(value, window.location.origin);

      return (
        url.origin === window.location.origin &&
        (url.pathname === "/chat" || url.pathname.startsWith("/chat/"))
      );
    } catch {
      return false;
    }
  };

  return useMutation({
    mutationFn: login,

    onSuccess: (data) => {
      setUser(data.user);
      setAccessToken(data.accessToken);
      setIsLoggedOut(false);

      toast.success(data.message);

      const returnTo = new URLSearchParams(
        window.location.search
      ).get("returnTo");

      const safeReturnTo = isSafeChatUrl(returnTo)
        ? returnTo!
        : "/chat";

      router.replace(safeReturnTo);
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Login failed"
      );
    },
  });
};