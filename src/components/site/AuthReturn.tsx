import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useApp } from "@/lib/store-context";
import { accountRoleError, clearPendingGoogleRole, homeFor, readPendingGoogleRole } from "@/lib/account-auth";

/** Finishes a full-page Google return on the public site root, including locally. */
export function AuthReturn() {
  const { user, authLoading, signOut } = useApp();
  const navigate = useNavigate();
  const handling = useRef(false);
  useEffect(() => {
    if (authLoading || !user || handling.current) return;
    const selected = readPendingGoogleRole();
    if (!selected) return;
    handling.current = true;
    const mismatch = accountRoleError(user, selected);
    if (mismatch) {
      toast.error(mismatch);
      void signOut().then(() => { clearPendingGoogleRole(); }).catch(() => {
        toast.error("Unable to sign out. Please try again.");
      }).finally(() => { handling.current = false; });
      return;
    }
    void navigate({ to: homeFor(user.role, user.isAdmin), replace: true }).finally(() => {
      clearPendingGoogleRole(); handling.current = false;
    });
  }, [user, authLoading, signOut, navigate]);
  return null;
}
