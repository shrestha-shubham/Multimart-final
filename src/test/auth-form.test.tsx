import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  refreshUser: vi.fn(),
  supabaseOAuth: vi.fn(),
  lovableOAuth: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({ Link: () => null, useNavigate: () => mocks.navigate }));
vi.mock("@/lib/store-context", () => ({
  useApp: () => ({ user: null, authLoading: false, refreshUser: mocks.refreshUser }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithOAuth: mocks.supabaseOAuth } },
}));
vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth: mocks.lovableOAuth } },
}));
vi.mock("@/components/site/Header", () => ({ Logo: () => null }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { AuthForm } from "@/components/site/AuthForm";
import { readPendingGoogleRole } from "@/lib/account-auth";

describe("Google sign-in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mocks.supabaseOAuth.mockResolvedValue({ error: null });
    mocks.lovableOAuth.mockResolvedValue({ error: null, redirected: true });
  });
  afterEach(cleanup);

  it("uses Supabase OAuth locally and retains the selected role for the return", async () => {
    render(<AuthForm mode="login" />);

    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    await waitFor(() =>
      expect(mocks.supabaseOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: { redirectTo: window.location.origin },
      }),
    );
    expect(mocks.lovableOAuth).not.toHaveBeenCalled();
    expect(readPendingGoogleRole()).toBe("customer");
  });
});
