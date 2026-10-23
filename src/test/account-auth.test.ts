import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser }, from: mocks.from } }));
import { getAccount, saveProfile, homeFor } from "@/lib/account-auth";

describe("Saved user profiles and login identity", () => {
  beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); });
  it("loads saved names and customer account types from authenticated records", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "customer-1", email: "customer@example.com", user_metadata: { account_type: "seller" } } }, error: null });
    mocks.from.mockImplementation(table => ({ select: () => ({ eq: () => ({ single: async () => ({ data: table === "profiles" ? { name: "Sita", phone: "9800000000" } : { role: "customer" }, error: null }) }) }) }));
    expect(await getAccount()).toEqual({ id: "customer-1", email: "customer@example.com", name: "Sita", phone: "9800000000", role: "customer" });
  });
  it("does not accept a demo browser session as a real login", async () => {
    localStorage.setItem("mm_user", JSON.stringify({ role: "seller", name: "Fake" }));
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { name: "AuthSessionMissingError" } });
    expect(await getAccount()).toBeNull();
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("saves profile fields only for the specified authenticated user", async () => {
    const eq = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn(() => ({ eq }));
    mocks.from.mockReturnValue({ update });
    await saveProfile("customer-1", "Sita Sharma", "9811111111");
    expect(update).toHaveBeenCalledWith({ name: "Sita Sharma", phone: "9811111111" });
    expect(eq).toHaveBeenCalledWith("id", "customer-1");
  });
  it("sends customers and sellers to their own home after sign-in", () => {
    expect(homeFor("customer")).toBe("/account");
    expect(homeFor("seller")).toBe("/seller");
  });
});