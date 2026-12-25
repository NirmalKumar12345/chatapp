"use client";

import { Lock, MessageCircleMore, Search, CornerDownLeft } from "lucide-react";

export default function EmptyChat() {
  return (
    <div className="chat-canvas-bg flex h-full flex-1 items-center justify-center px-6 py-10">
      <div className="flex max-w-md flex-col items-center rounded-3xl border border-border/70 bg-card/85 p-8 text-center shadow-lg shadow-black/5 backdrop-blur-sm dark:shadow-black/25">
        <div className="mb-5 flex size-20 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
          <MessageCircleMore className="size-10" />
        </div>

        <h2 className="text-xl font-bold tracking-tight md:text-2xl">
          Welcome to ChatApp
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          Select a conversation from the sidebar or search for a person to
          start messaging in real time.
        </p>

        <div className="mt-6 grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Search className="size-3.5 text-primary" />
              Unified Search
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Find people &amp; jump to past messages
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <CornerDownLeft className="size-3.5 text-primary" />
              Quick Send
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Press Enter to send, Shift+Enter for newline
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-2 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0 text-primary" />
          <span>Your personal messages are securely stored.</span>
        </div>
      </div>
    </div>
  );
}
