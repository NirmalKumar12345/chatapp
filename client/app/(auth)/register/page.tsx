import RegisterForm from "@/components/auth/RegisterForm";
import ThemeToggle from "@/components/theme/themeToggle";
import { MessageCircleMore, Sparkles } from "lucide-react";

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 pt-16 pb-10 sm:py-10">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-primary/8 blur-3xl"
      />

      {/* Theme toggle in top-right */}
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-5">
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
            <MessageCircleMore className="size-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">ChatApp</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
            <Sparkles className="size-3" />
            Beta
          </span>
        </div>

        <RegisterForm />
      </div>
    </main>
  );
}
