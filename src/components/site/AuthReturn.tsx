import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useApp } from "@/lib/store-context";
import { accountRoleError, clearPendingGoogleRole, homeFor, readPendingGoogleRole } from "@/lib/account-auth";

/** Finishes a full-page Google return on the public site root, including locally. */
export function AuthReturn() {
  const { user, authLoading, signOut } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (authLoading) return;
    const selected = readPendingGoogleRole();
    if (!selected) return;
    clearPendingGoogleRole();
    if (!user) return;
    const mismatch = accountRoleError(user, selected);
    if (mismatch) {
      toast.error(mismatch);
      void signOut();
      return;
    }
    void navigate({ to: homeFor(user.role, user.isAdmin), replace: true });
  }, [user, authLoading, signOut, navigate]);
  return null;
}
