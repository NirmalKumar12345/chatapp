"use client";

import { Lock, MessageCircleMore } from "lucide-react";

export default function EmptyChat() {
  return (
    <div className="flex h-full flex-1 items-center justify-center bg-muted/20 px-6 py-10">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 md:h-24 md:w-24">
          <MessageCircleMore className="h-10 w-10 text-primary md:h-12 md:w-12" />
        </div>

        <h2 className="text-xl font-semibold md:text-2xl">
          Welcome to ChatApp
        </h2>

        <p className="mt-3 text-sm text-muted-foreground">
          Select a conversation from the sidebar or search for a user
          to start chatting.
        </p>

        <div className="mt-8 flex items-center gap-2 rounded-lg border bg-background px-4 py-2.5 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0 text-primary" />
          <span>Your personal messages are securely stored.</span>
        </div>
      </div>
    </div>
  );
}
