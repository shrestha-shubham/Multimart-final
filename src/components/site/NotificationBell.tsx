import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Note { id: string; title: string; body: string; read_at: string | null; created_at: string }

export function NotificationBell({ userId }: { userId: string }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    supabase.from("notifications").select("id, title, body, read_at, created_at").order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => { if (alive && data) setNotes(data); });
    const ch = supabase.channel(`notes-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => {
        const n = p.new as Note;
        setNotes((l) => [n, ...l].slice(0, 20));
        toast(n.title, { description: n.body });
      }).subscribe();
    return () => { alive = false; void supabase.removeChannel(ch); };
  }, [userId]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", close); return () => document.removeEventListener("click", close);
  }, []);

  const unread = notes.filter((n) => !n.read_at).length;
  const markAll = async () => {
    const ids = notes.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    const now = new Date().toISOString();
    setNotes((l) => l.map((n) => (n.read_at ? n : { ...n, read_at: now })));
    await supabase.from("notifications").update({ read_at: now }).in("id", ids);
  };

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Notifications, ${unread} unread`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-secondary">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-foreground">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-2 shadow-lg">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && <button onClick={markAll} className="text-xs text-primary underline">Mark all read</button>}
          </div>
          {!notes.length ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">No notifications yet.</p> : (
            <ul className="max-h-96 overflow-y-auto">
              {notes.map((n) => (
                <li key={n.id}>
                  <Link to="/seller" onClick={() => setOpen(false)} className={`block rounded-lg px-2 py-2 hover:bg-secondary ${n.read_at ? "" : "bg-secondary/60"}`}>
                    <p className="text-sm font-medium">{!n.read_at && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-accent" />}{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.body} · {new Date(n.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
