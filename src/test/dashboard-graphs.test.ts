import { describe, expect, it } from "vitest";
import { recentOrderValues } from "@/lib/dashboard-graphs";

describe("Actual dashboard order values", () => {
  const now = new Date("2026-12-29T10:00:00Z");
  it("shows seven dates with zero values when no orders exist", () => {
    const bars = recentOrderValues([], now);
    expect(bars).toHaveLength(7);
    expect(bars.every(bar => bar.value === 0)).toBe(true);
    expect(bars.at(-1)?.label).toBe("29 Dec");
  });
  it("sums actual orders by Nepal calendar day and excludes cancelled and older orders", () => {
    const bars = recentOrderValues([
      { createdAt: "2026-12-28T19:00:00Z", total: 100, status: "pending" },
      { createdAt: "2026-12-29T04:00:00Z", total: 200, status: "delivered" },
      { createdAt: "2026-12-29T04:00:00Z", total: 900, status: "cancelled" },
      { createdAt: "2026-12-20T04:00:00Z", total: 500, status: "delivered" },
    ], now);
    expect(bars.at(-1)?.value).toBe(300);
    expect(bars.reduce((sum, bar) => sum + bar.value, 0)).toBe(300);
  });
});