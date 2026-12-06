import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useSession, useIsAdmin } from "@/lib/use-auth";
import { toast } from "sonner";
import { Loader2, Lock, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Owner Sign In — Samarth Jain" },
      { name: "description", content: "Private sign in for the portfolio owner." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useSession();
  const { data: isAdmin, error: adminError } = useIsAdmin(user);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user && isAdmin) navigate({ to: "/admin" });
  }, [user, isAdmin, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Signed in.");
    navigate({ to: "/admin" });
  }

  async function signInWithGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      return toast.error("Google sign-in failed. Try again.");
    }
    if (result.redirected) return;
    setBusy(false);
    navigate({ to: "/admin" });
  }

  async function forgotPassword() {
    if (!email) return toast.error("Enter your email first.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success("Reset link sent — check your inbox.");
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-md glass rounded-3xl p-8">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary">← Back</Link>
        <div className="mt-4 grid place-items-center h-12 w-12 rounded-2xl bg-primary/20 text-primary mx-auto">
          <Lock className="size-5" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-center">
          {user ? "Signed in" : "Owner sign in"}
        </h1>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          This area is private. Visitors never need an account.
        </p>

        {user ? (
          <div className="mt-6 text-center space-y-4">
            <p className="text-sm text-muted-foreground">{user.email}</p>
            {adminError ? (
              <p className="text-sm text-destructive">Unable to verify admin access: {adminError.message}</p>
            ) : isAdmin ? (
              <button
                onClick={() => navigate({ to: "/admin" })}
                className="inline-flex h-11 items-center justify-center px-5 rounded-xl bg-primary text-primary-foreground"
              >
                Open editor
              </button>
            ) : (
              <p className="text-sm text-muted-foreground">
                This account can't edit the site.
              </p>
            )}
            <div>
              <button
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={async () => {
                  await supabase.auth.signOut();
                  toast.success("Signed out.");
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="mt-6 w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-glass-border bg-transparent text-sm font-medium hover:bg-primary/10 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z" />
                <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
              <span className="h-px flex-1 bg-glass-border" /> or <span className="h-px flex-1 bg-glass-border" />
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full h-11 rounded-xl bg-transparent border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground">Password</label>
                <div className="mt-1 relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full h-11 rounded-xl bg-transparent border border-glass-border pl-4 pr-12 outline-none focus:ring-2 ring-primary/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <button
                disabled={busy}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : "Sign in"}
              </button>
              <button
                type="button"
                onClick={forgotPassword}
                className="w-full text-xs text-muted-foreground hover:text-foreground"
              >
                Forgot password?
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
