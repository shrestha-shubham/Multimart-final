import type { Store } from "@/data/types";
import { cn } from "@/lib/utils";

export function StoreLogo({ store, size = 56 }: { store: Store; size?: number }) {
  const radius = store.shape === "circle" ? "9999px" : store.shape === "square" ? "8px" : "30%";
  return (
    <div
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center font-display font-bold tracking-tight")}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `oklch(0.93 0.05 ${store.hue})`,
        color: `oklch(0.38 0.12 ${store.hue})`,
        border: `1.5px solid oklch(0.75 0.09 ${store.hue})`,
        fontSize: size * 0.34,
      }}
    >
      {store.initials}
    </div>
  );
}
