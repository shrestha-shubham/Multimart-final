import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/data/types";
const mocks = vi.hoisted(() => ({ user: null as SessionUser | null, navigate: vi.fn(), signOut: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/lib/store-context", () => ({ useApp: () => ({ user: mocks.user, authLoading: false, signOut: mocks.signOut }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
import { AuthReturn } from "@/components/site/AuthReturn";
import { readPendingGoogleRole, setPendingGoogleRole } from "@/lib/account-auth";
const seller: SessionUser = { id: "seller-1", name: "Seller", email: "seller@example.com", phone: "", role: "seller", isAdmin: false };
describe("Google session return", () => {
  beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); mocks.user = null; mocks.navigate.mockResolvedValue(undefined); mocks.signOut.mockResolvedValue(undefined); });
  afterEach(cleanup);
  it("keeps seller selection until identity arrives and then opens the seller dashboard", async () => {
    setPendingGoogleRole("seller");
    const view = render(<AuthReturn />);
    expect(readPendingGoogleRole()).toBe("seller");
    mocks.user = seller;
    view.rerender(<AuthReturn />);
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/seller", replace: true }));
    await waitFor(() => expect(readPendingGoogleRole()).toBeNull());
  });
  it("opens the admin dashboard only for a protected admin identity", async () => {
    setPendingGoogleRole("admin"); mocks.user = { ...seller, isAdmin: true };
    render(<AuthReturn />);
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/admin", replace: true }));
  });
  it("signs out non-admins selecting Admin instead of opening the admin dashboard", async () => {
    setPendingGoogleRole("admin"); mocks.user = seller;
    render(<AuthReturn />);
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledOnce());
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
