import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/lib/store-context";
import type { Role } from "@/data/types";

export interface Tab { id: string; label: string; icon: LucideIcon }

export function DashboardShell({ title, tabs, active, onChange, children }: { title: string; tabs: Tab[]; active: string; onChange: (id: string) => void; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Dashboard" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:block lg:space-y-1 lg:self-start lg:rounded-xl lg:border lg:border-border lg:bg-card lg:p-2">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => onChange(t.id)} aria-current={active === t.id ? "page" : undefined}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium lg:w-full ${active === t.id ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function RequireRole({ role, children }: { role: Role | "buyer"; children: ReactNode }) {
  const { user, authLoading, authError } = useApp();
  if (authLoading) return <p role="status" className="py-20 text-center text-muted-foreground">Loading your account…</p>;
  if (authError) return <p role="alert" className="py-20 text-center text-destructive">{authError}</p>;
  if (!user || (role === "buyer" ? !["customer", "seller"].includes(user.role) : user.role !== role))
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-xl font-semibold">{role === "seller" ? "Seller access only" : "Please log in"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{user ? `You're signed in as a ${user.role}. ` : ""}Log in with a {role} account to view this dashboard.</p>
        <Link to={user ? (user.role === "seller" ? "/seller" : "/account") : "/login"} className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground">{user ? "Go to your dashboard" : "Log in"}</Link>
      </div>
    );
  return <>{children}</>;
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-border bg-card p-5 ${className}`}>{children}</section>
);
