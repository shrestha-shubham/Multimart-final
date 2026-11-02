import { createServerFn } from "@tanstack/react-start";
import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText } from "ai";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { categoryName, products, storeById } from "@/data/catalog";

const MODEL = "openai/gpt-6-astra";

const schema = z.object({
  summary: z.string().describe("One or two friendly sentences about the picks."),
  picks: z.array(z.object({ id: z.string(), reason: z.string() })).describe("Up to 6 products, best first."),
});

export type Recommendation = { summary: string; picks: { id: string; reason: string }[]; error?: string };
export type Turn = { need: string; summary: string; ids: string[] };

/** Keeps the last 6 earlier turns, trimmed, so follow-ups stay small and safe. */
export function cleanHistory(history: unknown): Turn[] {
  if (!Array.isArray(history)) return [];
  return history.slice(-6).map((t) => ({
    need: String(t?.need ?? "").trim().slice(0, 500),
    summary: String(t?.summary ?? "").slice(0, 500),
    ids: Array.isArray(t?.ids) ? t.ids.map(String).slice(0, 6) : [],
  })).filter((t) => t.need.length > 0);
}

/** Keeps only real, in-stock catalog products, without duplicates, max 6. */
export function cleanPicks(picks: { id: string; reason: string }[]) {
  const seen = new Set<string>();
  return picks.filter((p) => {
    const product = products.find((x) => x.id === p.id);
    if (!product || product.stock <= 0 || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  }).slice(0, 6);
}

export const recommendProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { need: string; history?: Turn[] }) => {
    const need = String(input?.need ?? "").trim();
    if (need.length < 3 || need.length > 500) throw new Error("Describe what you need in 3–500 characters.");
    return { need, history: cleanHistory(input?.history) };
  })
  .handler(async ({ data }): Promise<Recommendation> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { summary: "", picks: [], error: "Recommendations aren't set up yet." };

    const catalog = products.filter((p) => p.stock > 0).map((p) =>
      `${p.id} | ${p.name} | ${categoryName(p.category)} | Rs.${p.price} | ${storeById(p.storeId)?.name ?? ""} | ${p.description.slice(0, 120)}`,
    ).join("\n");

    let runId: string | undefined;
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: async (input, init) => {
        const headers = new Headers(init?.headers);
        if (runId) headers.set("X-Lovable-AIG-Run-ID", runId);
        const res = await fetch(input, { ...init, headers });
        runId ??= res.headers.get("X-Lovable-AIG-Run-ID") ?? undefined;
        return res;
      },
    });

    try {
      const result = streamText({
        model: provider.responses(MODEL),
        maxRetries: 0,
        system: "You are MultiMart's shopping assistant for a Nepalese multi-vendor marketplace. Recommend only products from the catalog below, using their exact ids. Respect budgets (prices are NPR). The customer may refine earlier requests (e.g. lower budget, different category, a preferred store): treat follow-ups as changes to the earlier need, keep earlier constraints unless replaced, and honor store and category preferences strictly. If nothing fits, return no picks and say so kindly.\nCatalog (id | name | category | price | store | description):\n" + catalog,
        messages: data.history.flatMap((t) => [
          { role: "user" as const, content: t.need },
          { role: "assistant" as const, content: `${t.summary}\nPicked ids: ${t.ids.join(", ") || "none"}` },
        ]).concat([{ role: "user" as const, content: data.need }]),
        output: Output.object({ schema }),
        providerOptions: { openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] } },
      });
      const out = await result.output;
      return { summary: out.summary, picks: cleanPicks(out.picks) };
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode;
      console.error("recommendProducts failed", status, err);
      if (status === 429) return { summary: "", picks: [], error: "Too many requests right now. Please try again in a minute." };
      if (status === 402) return { summary: "", picks: [], error: "AI recommendations are paused because AI credits have run out." };
      return { summary: "", picks: [], error: "Couldn't get recommendations right now. Please try again." };
    }
  });
