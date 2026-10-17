import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "@/data/types";
import { useApp } from "@/lib/store-context";
import { Logo } from "./Header";

const base = {
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
};
const loginSchema = z.object(base);
const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  ...base,
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export function AuthForm({ mode, initialRole = "customer" }: { mode: "login" | "register"; initialRole?: Role }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const { signIn } = useApp();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const r = (mode === "login" ? loginSchema : registerSchema).safeParse(data);
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => { errs[String(i.path[0])] ??= i.message; });
      return setErrors(errs);
    }
    setErrors({});
    setBusy(true);
    await new Promise((res) => setTimeout(res, 400));
    // Demo session only — replace with real auth API call.
    const email = data["email"] ?? "";
    signIn({ name: data["name"] || email.split("@")[0] || "User", email, role, storeId: role === "seller" ? "demo-electronics" : undefined });
    setBusy(false);
    toast.success(mode === "login" ? "Welcome back" : "Account created");
    navigate({ to: role === "seller" ? "/seller" : "/account" });
  };

  const input = (name: string, label: string, type = "text", auto?: string) => (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id={name} name={name} type={type === "password" && show ? "text" : type} autoComplete={auto} aria-invalid={!!errors[name]}
          className={`h-11 w-full rounded-lg border bg-card px-3 pr-11 text-sm ${errors[name] ? "border-destructive" : "border-input"}`} />
        {type === "password" && (
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {errors[name] && <p className="mt-1 text-xs text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-semibold">{mode === "login" ? "Log in to your account" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{mode === "login" ? "Shop, track orders, or manage your store." : "Join as a shopper or open your own store."}</p>
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1" role="radiogroup" aria-label="Account type">
          {(["customer", "seller"] as const).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)} className={`h-9 rounded-md text-sm font-medium capitalize ${role === r ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{r}</button>
          ))}
        </div>
        <button type="button" onClick={() => toast.info("Google sign-in is not connected yet")} className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium hover:bg-secondary">
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6c-.3 1.4-1 2.5-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8C3.9 20.5 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.7 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7.1H2.1C1.4 8.6 1 10.3 1 12s.4 3.4 1.1 4.9l3.6-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.5 2.1 15 1 12 1 7.7 1 3.9 3.5 2.1 7.1l3.6 2.8C6.6 7.4 9.1 5.4 12 5.4z"/></svg>
          Continue with Google
        </button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={submit} noValidate className="space-y-4">
          {mode === "register" && input("name", role === "seller" ? "Your name / business owner" : "Full name", "text", "name")}
          {input("email", "Email", "email", "email")}
          {input("password", "Password", "password", mode === "login" ? "current-password" : "new-password")}
          {mode === "register" && input("confirm", "Confirm password", "password", "new-password")}
          {mode === "login" && <div className="text-right"><a href="#" className="text-xs text-primary hover:underline">Forgot password?</a></div>}
          <button disabled={busy} className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60">
            {busy ? "Please wait…" : mode === "login" ? "Log in" : role === "seller" ? "Create seller account" : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          {mode === "login" ? <>New to MultiMart? <Link to="/register" className="font-medium text-primary hover:underline">Create an account</Link></> : <>Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link></>}
        </p>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Demo mode: accounts are stored only in this browser until sign-in is connected.</p>
    </div>
  );
}
