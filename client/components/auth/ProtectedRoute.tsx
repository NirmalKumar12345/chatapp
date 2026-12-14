"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/store/authStore";

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const router = useRouter();

  const {
    user,
    accessToken,
    isLoading,
    hasCheckedAuth,
    isManualLogout,
  } = useAuthStore();

  useEffect(() => {
    if (!hasCheckedAuth || isLoading) return;

    if (!user || !accessToken) {
      if (isManualLogout) {
        router.replace("/login");
        return;
      }

      const currentUrl =
        typeof window === "undefined"
          ? "/chat"
          : `${window.location.pathname}${window.location.search}${window.location.hash}`;

      router.replace(
        `/login?returnTo=${encodeURIComponent(currentUrl)}`
      );
    }
  }, [user, accessToken, isLoading, hasCheckedAuth, isManualLogout, router]);

  if (isLoading || !hasCheckedAuth) {
    return (
      <div className="flex h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  if (!user || !accessToken) {
    return null;
  }

  return children;
}