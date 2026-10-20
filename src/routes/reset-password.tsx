import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/account-auth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset Your Password — MultiMart" },
    { name: "description", content: "Set a new password for your MultiMart account using your secure recovery link." },
    { property: "og:title", content: "Reset Your Password — MultiMart" },
    { property: "og:description", content: "Recover access to your MultiMart account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [valid, setValid] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const search = new URLSearchParams(window.location.search);
    // Capture recovery intent before the SDK consumes the URL credentials.
    const recovery = hash.get("type") === "recovery";
    if (recovery) sessionStorage.setItem("mm_recovery", "true");
    let active = true;
    const check = async () => {
      try {
        if (search.get("code")) {
          const { error } = await supabase.auth.exchangeCodeForSession(search.get("code") ?? "");
          if (error) throw error;
          sessionStorage.setItem("mm_recovery", "true");
        }
        const { data } = await supabase.auth.getUser();
        if (active) setValid(Boolean(data.user) && sessionStorage.getItem("mm_recovery") === "true");
      } catch (e) { if (active) setError(authErrorMessage(e)); }
      finally { if (active) setReady(true); }
    };
    void check();
    return () => { active = false; };
  }, []);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password.length < 8 || password.length > 72) { setError("Use a password between 8 and 72 characters."); return; }
    if (password !== data.get("confirm")) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      sessionStorage.removeItem("mm_recovery"); setDone(true);
    } catch (e) { setError(authErrorMessage(e)); } finally { setBusy(false); }
  };
  return <div className="mx-auto max-w-md px-4 py-12"><h1 className="font-display text-2xl font-semibold">{done ? "Password updated" : "Set a new password"}</h1>
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    {!ready ? <p role="status" className="mt-4 text-muted-foreground">Checking your reset link…</p> : done ? <><p className="mt-4 text-sm">Your new password is ready to use.</p><Button asChild className="mt-5"><Link to="/auth">Continue to your account</Link></Button></> : !valid ? <><p className="mt-4 text-sm text-muted-foreground">This reset link is invalid or expired. Request a new one from the login page.</p><Button asChild className="mt-5"><Link to="/login">Back to log in</Link></Button></> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">New password<input name="password" type="password" autoComplete="new-password" required className="mt-1 h-11 w-full rounded-lg border border-input bg-card px-3" /></label>
      <label className="block text-sm font-medium">Confirm password<input name="confirm" type="password" autoComplete="new-password" required className="mt-1 h-11 w-full rounded-lg border border-input bg-card px-3" /></label>
      <Button disabled={busy} className="h-11 w-full">{busy ? "Saving…" : "Save new password"}</Button>
    </form>}
  </div>;
}