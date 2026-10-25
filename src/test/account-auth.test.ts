import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser }, from: mocks.from } }));
import { getAccount, saveProfile, homeFor } from "@/lib/account-auth";
import { requireRole } from "@/lib/route-guards";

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

describe("Role-based route guards", () => {
  beforeEach(() => { vi.resetAllMocks(); });

  const asRole = (role: "customer" | "seller") => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1", email: "u@example.com" } }, error: null });
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ single: async () => ({ data: { role }, error: null }) }) }) });
  };

  it("lets a seller open the seller dashboard", async () => {
    asRole("seller");
    await expect(requireRole("seller")).resolves.toBeUndefined();
  });
  it("redirects a customer away from the seller dashboard to their own home", async () => {
    asRole("customer");
    await expect(requireRole("seller")).rejects.toMatchObject({ options: { to: "/account" } });
  });
  it("redirects a seller away from the customer account page to their own home", async () => {
    asRole("seller");
    await expect(requireRole("customer")).rejects.toMatchObject({ options: { to: "/seller" } });
  });
  it("sends signed-out visitors to the sign-in page", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { name: "AuthSessionMissingError" } });
    await expect(requireRole("customer")).rejects.toMatchObject({ options: { to: "/auth" } });
    expect(mocks.from).not.toHaveBeenCalled();
  });
});