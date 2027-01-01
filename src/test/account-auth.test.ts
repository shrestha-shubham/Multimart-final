import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser }, from: mocks.from } }));
import { accountRoleError, clearPendingGoogleRole, getAccount, googleOAuthRedirectUri, homeFor, readPendingGoogleRole, saveProfile, setPendingGoogleRole } from "@/lib/account-auth";
import { requireRole } from "@/lib/route-guards";

/** Serves one row per table: a missing key means "no row", "error" makes the read fail. */
const serveTables = (rows: Record<string, unknown>) =>
  mocks.from.mockImplementation((table: string) => {
    const row = rows[table];
    const failed = row === "error";
    return {
      select: () => ({
        eq: () => ({
          single: async () => (row && !failed ? { data: row, error: null } : { data: null, error: { message: "no rows" } }),
          maybeSingle: async () => (failed ? { data: null, error: { message: "read blocked" } } : { data: row ?? null, error: null }),
        }),
      }),
    };
  });

const signedIn = (id: string, email: string) =>
  mocks.getUser.mockResolvedValue({ data: { user: { id, email, user_metadata: { account_type: "seller" } } }, error: null });

describe("Saved user profiles and login identity", () => {
  beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); });
  it("loads saved names and customer account types from authenticated records", async () => {
    signedIn("customer-1", "customer@example.com");
    serveTables({ profiles: { name: "Sita", phone: "9800000000" }, user_roles: { role: "customer" } });
    expect(await getAccount()).toEqual({ id: "customer-1", email: "customer@example.com", name: "Sita", phone: "9800000000", role: "customer", isAdmin: false });
  });
  it("reports admin status only when the protected admin table holds a row for the account", async () => {
    signedIn("admin-1", "admin@example.com");
    serveTables({ profiles: { name: "Sita", phone: "9800000000" }, user_roles: { role: "customer" }, admin_users: { user_id: "admin-1" } });
    expect(await getAccount()).toMatchObject({ isAdmin: true });
  });
  it("treats a blocked admin read as not an admin", async () => {
    signedIn("customer-1", "customer@example.com");
    serveTables({ profiles: { name: "Sita", phone: "9800000000" }, user_roles: { role: "customer" }, admin_users: "error" });
    expect(await getAccount()).toMatchObject({ isAdmin: false });
  });
  it("does not accept a demo browser session as a real login", async () => {
    localStorage.setItem("mm_user", JSON.stringify({ role: "seller", name: "Fake" }));
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { name: "AuthSessionMissingError" } });
    expect(await getAccount()).toBeNull();
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("does not hide a rejected Google session as an ordinary signed-out state", async () => {
    const error = { name: "AuthApiError", status: 403, message: "invalid JWT: unrecognized JWT kid" };
    mocks.getUser.mockResolvedValue({ data: { user: null }, error });
    await expect(getAccount()).rejects.toEqual(error);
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

  it("lets sellers reach buyer checkout and order pages", async () => {
    asRole("seller");
    await expect(requireRole("buyer")).resolves.toBeUndefined();
  });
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
describe("Customer, seller and admin login selection", () => {
  beforeEach(() => { sessionStorage.clear(); });
  const customer = { id: "user-1", email: "user@example.com", name: "Sita", phone: "", role: "customer" as const, isAdmin: false };

  it("sends admins to their own dashboard", () => {
    expect(homeFor("customer", true)).toBe("/admin");
  });
  it("accepts matching seller and admin login selections", () => {
    expect(accountRoleError({ ...customer, role: "seller" as const }, "seller")).toBeNull();
    expect(accountRoleError({ ...customer, isAdmin: true }, "admin")).toBeNull();
  });
  it("rejects mismatched account types instead of granting access", () => {
    expect(accountRoleError(customer, "admin")).toMatch(/not registered as an admin/);
    expect(accountRoleError({ ...customer, isAdmin: true }, "customer")).toMatch(/admin account/);
    expect(accountRoleError(customer, "seller")).toMatch(/customer account/);
  });
  it("keeps the selected account type across a full-page Google return", () => {
    setPendingGoogleRole("seller");
    expect(readPendingGoogleRole()).toBe("seller");
    clearPendingGoogleRole();
    expect(readPendingGoogleRole()).toBeNull();
  });
  it("returns Google sign-in to the allowed site root rather than a local /auth path", () => {
    expect(googleOAuthRedirectUri()).toBe(window.location.origin);
  });
});
