import { Skeleton } from "@/components/ui/skeleton";

export default function SearchUserSkeleton() {
  return (
    <div
      className="space-y-3"
      role="status"
      aria-label="Searching users"
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-12 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
