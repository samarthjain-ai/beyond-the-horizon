import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — Samarth Jain" },
      { name: "description", content: "Set a new password for the portfolio owner account." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) return toast.error("Passwords don't match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated.");
    navigate({ to: "/admin" });
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-md glass rounded-3xl p-8">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary">← Back</Link>
        <div className="mt-4 grid place-items-center h-12 w-12 rounded-2xl bg-primary/20 text-primary mx-auto">
          <KeyRound className="size-5" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-center">Set a new password</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">New password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1 w-full h-11 rounded-xl bg-transparent border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">Confirm password</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              className="mt-1 w-full h-11 rounded-xl bg-transparent border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
            />
          </div>
          <button
            disabled={busy}
            className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}
