import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => { const b: any = { middleware: () => b, inputValidator: () => b, handler: () => b }; return b; } }));
import { cleanPicks } from "@/lib/recommend.functions";
import { products } from "@/data/catalog";

describe("AI recommendation picks", () => {
  const inStock = products.filter((p) => p.stock > 0);
  it("drops ids not in the catalog", () => expect(cleanPicks([{ id: "fake", reason: "" }])).toEqual([]));
  it("drops out-of-stock products", () => {
    const out = products.find((p) => p.stock <= 0);
    if (out) expect(cleanPicks([{ id: out.id, reason: "" }])).toEqual([]);
  });
  it("removes duplicates and caps at 6", () => {
    const picks = [inStock[0]!, ...inStock.slice(0, 8)].map((p) => ({ id: p.id, reason: "" }));
    const r = cleanPicks(picks);
    expect(r).toHaveLength(6);
    expect(new Set(r.map((p) => p.id)).size).toBe(6);
  });
});

import { cleanHistory } from "@/lib/recommend.functions";
describe("follow-up history", () => {
  it("keeps only the last 6 turns", () => {
    const h = Array.from({ length: 9 }, (_, i) => ({ need: `n${i}`, summary: "", ids: [] }));
    expect(cleanHistory(h).map((t) => t.need)).toEqual(["n3", "n4", "n5", "n6", "n7", "n8"]);
  });
  it("ignores non-array input", () => expect(cleanHistory("x")).toEqual([]));
});
