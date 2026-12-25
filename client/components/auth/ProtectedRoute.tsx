"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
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
      <div
        className="flex h-dvh overflow-hidden bg-background"
        role="status"
        aria-label="Loading application"
      >
        <aside className="flex h-full w-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:w-80 lg:w-96">
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-12 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          </div>
          <div className="space-y-3 p-4">
            <Skeleton className="h-9 w-full rounded-md" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          <div className="flex-1 space-y-2 p-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 p-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-44 max-w-full" />
                </div>
              </div>
            ))}
          </div>
        </aside>
        <main className="chat-canvas-bg hidden flex-1 items-center justify-center md:flex">
          <div className="flex flex-col items-center gap-4">
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </main>
      </div>
    );
  }

  if (!user || !accessToken) {
    return null;
  }

  return children;
}