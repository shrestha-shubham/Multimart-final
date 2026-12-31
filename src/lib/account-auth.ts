import { supabase } from "@/integrations/supabase/client";
import type { LoginRole, Role, SessionUser } from "@/data/types";

/** Where each account type lands right after signing in. */
export function homeFor(role: Role, isAdmin = false): "/seller" | "/account" | "/admin" {
  if (isAdmin) return "/admin";
  return role === "seller" ? "/seller" : "/account";
}

/** Google returns to the allowed site root, including http://127.0.0.1:8080 locally. */
export function googleOAuthRedirectUri() {
  return window.location.origin;
}

const LOVABLE_PREVIEW_HOSTS = [
  "lovableproject.com",
  "lovableproject-dev.com",
  "lovable.app",
  "gpt-eng.com",
  "gptengineer.run",
];

export function usesLovableOAuthBroker(hostname: string): boolean {
  return LOVABLE_PREVIEW_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

const GOOGLE_ROLE_KEY = "mm_google_role";

/** The selected login type survives the full-page Google redirect. */
export function setPendingGoogleRole(role: LoginRole) {
  try { sessionStorage.setItem(GOOGLE_ROLE_KEY, role); } catch { /* Storage may be blocked. */ }
}

export function readPendingGoogleRole(): LoginRole | null {
  try {
    const role = sessionStorage.getItem(GOOGLE_ROLE_KEY);
    return role === "customer" || role === "seller" || role === "admin" ? role : null;
  } catch { return null; }
}

export function clearPendingGoogleRole() {
  try { sessionStorage.removeItem(GOOGLE_ROLE_KEY); } catch { /* Storage may be blocked. */ }
}

/** A login may never turn a customer, seller or admin into a different account type. */
export function accountRoleError(account: SessionUser, selected: LoginRole): string | null {
  if (selected === "admin") return account.isAdmin ? null : "This email is not registered as an admin account.";
  if (account.isAdmin) return 'This email is registered as an admin account. Switch to "Admin" above to log in.';
  return account.role === selected ? null : `This email is registered as a ${account.role} account. Switch to "${account.role}" above to log in.`;
}

/** Always revalidate identity and read the immutable account type through RLS. */
export async function getAccount(): Promise<SessionUser | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    if (error && error.name !== "AuthSessionMissingError" && error.status !== 401 && error.status !== 403) throw error;
    return null;
  }
  const [profile, accountType, owner, adminRow] = await Promise.all([
    supabase.from("profiles").select("name, phone").eq("id", data.user.id).single(),
    supabase.from("user_roles").select("role").eq("user_id", data.user.id).single(),
    supabase.from("store_owners").select("store_id").eq("user_id", data.user.id).maybeSingle(),
    supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  if (accountType.error) throw accountType.error;
  // A failed or empty admin_users read means "not an admin" — never a grant.
  return { id: data.user.id, email: data.user.email ?? "", name: profile.data.name, phone: profile.data.phone, role: accountType.data.role, storeId: owner.data?.store_id ?? undefined, isAdmin: !adminRow.error && !!adminRow.data };
}

export async function saveProfile(id: string, name: string, phone: string) {
  const { error } = await supabase.from("profiles").update({ name, phone }).eq("id", id);
  if (error) throw error;
}

/** Returns an error message, or null when the new password is acceptable. */
export function validateNewPassword(current: string, next: string, confirm: string): string | null {
  if (next.length < 8) return "New password must be at least 8 characters.";
  if (!/[a-z]/i.test(next) || !/\d/.test(next)) return "New password must include a letter and a number.";
  if (next === current) return "New password must be different from your current password.";
  if (next !== confirm) return "New passwords don't match.";
  return null;
}

/** Re-verifies the current password before setting a new one. */
export async function changePassword(email: string, current: string, next: string) {
  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) throw check.error;
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) throw error;
}

export function authErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String(error.message) : "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(message)) return "The email or password is incorrect.";
  if (/email not confirmed/i.test(message)) return "Confirm your email before logging in. Check your inbox or resend the confirmation below.";
  if (/rate limit|too many requests|security purposes/i.test(message)) return "Please wait a moment before trying again.";
  if (/already registered/i.test(message)) return "This email already has an account. Please log in instead.";
  if (/fetch|network/i.test(message)) return "Unable to connect. Check your internet connection and try again.";
  return message;
}