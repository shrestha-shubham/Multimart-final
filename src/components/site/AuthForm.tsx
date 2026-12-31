import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { z } from "zod";
import { Eye, EyeOff, Mail, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import type { LoginRole, Role } from "@/data/types";
import { useApp } from "@/lib/store-context";
import { accountRoleError, authErrorMessage, clearPendingGoogleRole, getAccount, googleOAuthRedirectUri, homeFor, readPendingGoogleRole, setPendingGoogleRole, usesLovableOAuthBroker } from "@/lib/account-auth";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Logo } from "./Header";

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password") });
const registerSchema = z.object({ name: z.string().trim().min(2, "Enter your name").max(80), email: emailSchema, password: z.string().min(8, "Password must be at least 8 characters").max(72), confirm: z.string() }).refine(d => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export function AuthForm({ mode, initialRole = "customer" }: { mode: "login" | "register"; initialRole?: Role }) {
  const [role, setRole] = useState<LoginRole>(initialRole);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [email, setEmail] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  const { user, authLoading, refreshUser } = useApp();
  const navigate = useNavigate();
  useEffect(() => { if (!busy && !authLoading && user && !readPendingGoogleRole()) void navigate({ to: homeFor(user.role, user.isAdmin), replace: true }); }, [user, authLoading, busy, navigate]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const result = (forgot ? z.object({ email: emailSchema }) : mode === "login" ? loginSchema : registerSchema).safeParse(data);
    if (!result.success) {
      const errs: Record<string, string> = {};
      result.error.issues.forEach(i => { errs[String(i.path[0])] ??= i.message; });
      setErrors(errs); return;
    }
    setErrors({}); setFailure(""); setBusy(true); clearPendingGoogleRole();
    const address = (data["email"] ?? "").trim(); setEmail(address);
    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent(true); return;
      }
      if (mode === "register") {
        const { data: account, error } = await supabase.auth.signUp({ email: address, password: data["password"] ?? "", options: { emailRedirectTo: `${window.location.origin}/auth`, data: { name: data["name"]?.trim(), account_type: role === "seller" ? "seller" : "customer" } } });
        if (error) throw error;
        if (!account.session) { setConfirmation(true); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password: data["password"] ?? "" });
        if (error) throw error;
        const account = await getAccount();
        if (!account) throw new Error("Unable to load your account. Please try again.");
        const mismatch = accountRoleError(account, role);
        if (mismatch) {
          await supabase.auth.signOut();
          setFailure(mismatch);
          return;
        }
      }
      await refreshUser(); toast.success(mode === "login" ? "Welcome back" : "Account created");
    } catch (error) { setFailure(authErrorMessage(error)); }
    finally { setBusy(false); }
  };

  const resend = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { setFailure("Enter your email above first."); return; }
    setBusy(true); setFailure("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: parsed.data, options: { emailRedirectTo: `${window.location.origin}/auth` } });
      if (error) throw error;
      toast.success("Confirmation email sent. Check your inbox.");
    } catch (error) { setFailure(authErrorMessage(error)); } finally { setBusy(false); }
  };

  const social = async (provider: "google") => {
    setBusy(true); setFailure(""); setPendingGoogleRole(role);
    try {
      if (usesLovableOAuthBroker(window.location.hostname)) {
        const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: googleOAuthRedirectUri() });
        if (result.error) throw result.error;
        if (result.redirected) return;
        await refreshUser();
      } else {
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: googleOAuthRedirectUri() },
        });
        if (error) throw error;
      }
    } catch (error) { clearPendingGoogleRole(); setFailure(authErrorMessage(error)); } finally { setBusy(false); }
  };

  const showGoogle = !forgot && (mode === "login" || role === "customer");
  const loginRoles: LoginRole[] = mode === "login" ? ["customer", "seller", "admin"] : ["customer", "seller"];

  const input = (name: string, label: string, type = "text", auto?: string) => (
    <div><label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <div className="relative"><input id={name} name={name} type={type === "password" && show ? "text" : type} autoComplete={auto} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...(name === "email" ? { value: email, onChange: (e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value) } : {})}
        className={`h-11 w-full rounded-lg border bg-card px-3 pr-11 text-sm ${errors[name] ? "border-destructive" : "border-input"}`} />
        {type === "password" && <Button variant="ghost" size="icon" type="button" title={show ? "Hide password" : "Show password"} onClick={() => setShow(v => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-0 top-0 h-11 w-11 text-muted-foreground">{show ? <EyeOff /> : <Eye />}</Button>}
      </div>{errors[name] && <p id={`${name}-error`} className="mt-1 text-xs text-destructive">{errors[name]}</p>}
    </div>
  );

  return <div className="mx-auto flex max-w-md flex-col px-4 py-12"><div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
    <Logo />
    <h1 className="mt-6 font-display text-2xl font-semibold">{confirmation ? "Check your email" : sent ? "Reset email sent" : forgot ? "Reset your password" : mode === "login" ? "Log in to your account" : "Create your account"}</h1>
    <p className="mt-1 text-sm text-muted-foreground">{confirmation ? `We sent a confirmation link to ${email}. Confirm your email, then log in.` : sent ? `If an account exists for ${email}, you'll receive a password reset link.` : forgot ? "Enter the email linked to your account." : mode === "login" ? "Welcome back to MultiMart." : "Join as a shopper or open your own store."}</p>
    {failure && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{failure}</p>}
    {confirmation || sent ? <div className="mt-5 space-y-3"><Mail className="h-8 w-8 text-primary" />{confirmation && <Button type="button" variant="outline" disabled={busy} onClick={resend} className="w-full">Resend confirmation</Button>}<Button asChild className="w-full"><Link to="/login">Back to log in</Link></Button></div> : <>
      {!forgot && <div className={`mt-5 grid ${mode === "login" ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-lg bg-secondary p-1`} role="radiogroup" aria-label="Account type">{loginRoles.map(r => <Button variant="ghost" key={r} type="button" role="radio" aria-checked={role === r} disabled={busy} onClick={() => { setRole(r); setFailure(""); }} className={`capitalize ${role === r ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{r}</Button>)}</div>}
      {showGoogle && <div className="mt-5 space-y-3"><Button type="button" variant="outline" disabled={busy} onClick={() => social("google")} className="h-11 w-full gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"><GoogleIcon />{mode === "register" ? "Sign up with Google" : "Continue with Google"}</Button></div>}
      {showGoogle && <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>}
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">{mode === "register" && !forgot && input("name", "Full name", "text", "name")}{input("email", "Email", "email", "email")}{!forgot && input("password", "Password", "password", mode === "login" ? "current-password" : "new-password")}{mode === "register" && !forgot && input("confirm", "Confirm password", "password", "new-password")}
        {mode === "login" && !forgot && <div className="text-right"><Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => { setForgot(true); setFailure(""); setErrors({}); }}>Forgot password?</Button></div>}
        <Button disabled={busy} className="h-11 w-full">{busy && <LoaderCircle className="animate-spin" />}{busy ? "Please wait…" : forgot ? "Send reset link" : mode === "login" ? "Log in" : role === "seller" ? "Create seller account" : "Create account"}</Button>
      </form>
      {forgot ? <Button variant="link" className="mt-4 w-full" onClick={() => { setForgot(false); setFailure(""); }}>Back to log in</Button> : <p className="mt-5 text-center text-sm text-muted-foreground">{mode === "login" ? <>New to MultiMart? <Link to="/register" className="font-medium text-primary hover:underline">Create an account</Link></> : <>Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link></>}</p>}
      {mode === "login" && !forgot && <Button type="button" variant="link" disabled={busy} onClick={resend} className="mt-2 h-auto w-full text-xs">Resend confirmation email</Button>}
    </>}
  </div></div>;
}

function GoogleIcon() {
  return <svg aria-hidden="true" className="h-[18px] w-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}
