import { Marker, MarkerContent } from "@/components/ui/marker";

interface DateSeparatorProps {
  label: string;
}

export default function DateSeparator({ label }: DateSeparatorProps) {
  return (
    <Marker variant="separator" className="py-3">
      <MarkerContent className="rounded-full border border-border/70 bg-card/90 px-3.5 py-1 text-[11px] font-medium text-muted-foreground shadow-xs backdrop-blur-xs">
        {label}
      </MarkerContent>
    </Marker>
  );
}
