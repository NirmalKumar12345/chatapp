import LoginForm from "@/components/auth/LoginForm";
import ThemeToggle from "@/components/theme/themeToggle";
import { MessageCircleMore, ShieldCheck, Sparkles, Zap } from "lucide-react";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 pt-16 pb-10 sm:py-10">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-primary/8 blur-3xl"
      />

      {/* Theme toggle in top-right */}
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center gap-8 lg:grid lg:max-w-4xl lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12">
        {/* Brand showcase (hidden on small screens, visible on lg+) */}
        <div className="hidden flex-col gap-6 lg:flex">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border bg-card/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-sm">
            <Sparkles className="size-3.5 text-primary" />
            <span>Fast, real-time messaging</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25">
                <MessageCircleMore className="size-6" />
              </div>
              <span className="text-2xl font-bold tracking-tight">ChatApp</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
              Conversations that feel effortless.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Connect instantly with live typing indicators, reply threads, message search, and desktop push notifications.
            </p>
          </div>

          <div className="grid gap-3 pt-2">
            <div className="flex items-center gap-3 rounded-xl border bg-card/70 p-3.5 shadow-xs backdrop-blur-sm">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Zap className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">Instant Delivery</p>
                <p className="text-xs text-muted-foreground">
                  Real-time Socket.IO sync with read receipts &amp; live presence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-card/70 p-3.5 shadow-xs backdrop-blur-sm">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">Private &amp; Secure</p>
                <p className="text-xs text-muted-foreground">
                  Protected sessions and seamless cross-device access
                </p>
              </div>
            </div>
          </div>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}