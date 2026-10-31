import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/site/DashboardShell";
import { useApp } from "@/lib/store-context";
import { changePassword, validateNewPassword, authErrorMessage } from "@/lib/account-auth";

const inp = "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

export function AccountSettings() {
  const { user, updateProfile } = useApp();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [show, setShow] = useState(false);
  const [pwError, setPwError] = useState("");
  if (!user) return null;

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-semibold">Profile details</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const name = String(f.get("name") ?? "").trim();
          const phone = String(f.get("phone") ?? "").trim();
          if (name.length < 2) { toast.error("Enter a valid name"); return; }
          if (phone && !/^9\d{9}$/.test(phone)) { toast.error("Enter a 10-digit Nepali mobile number starting with 9"); return; }
          setSavingProfile(true);
          try { await updateProfile(name, phone); toast.success("Profile updated"); }
          catch { toast.error("Unable to save your profile. Please try again."); }
          finally { setSavingProfile(false); }
        }}>
          <div><label className="mb-1 block text-sm font-medium" htmlFor="set-name">Full name</label><input id="set-name" name="name" defaultValue={user.name} autoComplete="name" className={inp} /></div>
          <div><label className="mb-1 block text-sm font-medium" htmlFor="set-email">Email</label><input id="set-email" value={user.email} disabled className={`${inp} opacity-60`} /></div>
          <div><label className="mb-1 block text-sm font-medium" htmlFor="set-phone">Phone</label><input id="set-phone" name="phone" defaultValue={user.phone} placeholder="98XXXXXXXX" inputMode="tel" autoComplete="tel" className={inp} /></div>
          <div><span className="mb-1 block text-sm font-medium">Account type</span><p className="flex h-11 items-center rounded-lg border border-border bg-secondary px-3 text-sm capitalize">{user.role}</p></div>
          <div><button disabled={savingProfile} className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">{savingProfile ? "Saving…" : "Save changes"}</button></div>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold">Change password</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const current = String(f.get("current") ?? "");
          const next = String(f.get("next") ?? "");
          const confirm = String(f.get("confirm") ?? "");
          const problem = !current ? "Enter your current password." : validateNewPassword(current, next, confirm);
          setPwError(problem ?? "");
          if (problem) return;
          setSavingPw(true);
          try { await changePassword(user.email, current, next); form.reset(); toast.success("Password changed"); }
          catch (err) { setPwError(authErrorMessage(err) === "The email or password is incorrect." ? "Your current password is incorrect." : authErrorMessage(err)); }
          finally { setSavingPw(false); }
        }}>
          <div className="sm:col-span-2"><label className="mb-1 block text-sm font-medium" htmlFor="pw-current">Current password</label><input id="pw-current" name="current" type={show ? "text" : "password"} autoComplete="current-password" className={inp} /></div>
          <div><label className="mb-1 block text-sm font-medium" htmlFor="pw-next">New password</label><input id="pw-next" name="next" type={show ? "text" : "password"} autoComplete="new-password" className={inp} /></div>
          <div><label className="mb-1 block text-sm font-medium" htmlFor="pw-confirm">Confirm new password</label><input id="pw-confirm" name="confirm" type={show ? "text" : "password"} autoComplete="new-password" className={inp} /></div>
          <p className="text-xs text-muted-foreground sm:col-span-2">At least 8 characters, with a letter and a number.</p>
          {pwError && <p role="alert" className="text-sm text-destructive sm:col-span-2">{pwError}</p>}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button disabled={savingPw} className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">{savingPw ? "Updating…" : "Update password"}</button>
            <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-secondary">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{show ? "Hide passwords" : "Show passwords"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
