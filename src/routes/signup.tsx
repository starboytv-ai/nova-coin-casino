import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Header } from "@/components/Header";

export const Route = createFileRoute("/signup")({ component: SignupPage });

function SignupPage() {
  const { signUp, signIn, user } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) { navigate({ to: "/" }); return null; }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp(username, password);
    if (error) { setBusy(false); toast.error(error); return; }
    // auto-confirm is on, so we can sign in right away
    const { error: e2 } = await signIn(username, password);
    setBusy(false);
    if (e2) { toast.error(e2); return; }
    toast.success("Welcome to Lucky Nova! 🎰 You got 1,000 starter coins.");
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="glass rounded-2xl p-8 shadow-neon-cyan">
          <div className="text-center mb-6">
            <div className="text-5xl mb-2 animate-float">🎁</div>
            <h1 className="font-display text-2xl bg-gradient-neon bg-clip-text text-transparent">Create Your Account</h1>
            <p className="text-sm text-muted-foreground mt-1">Get 1,000 free coins to start playing</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Username" value={username} onChange={setUsername} autoFocus
              hint="3–20 characters, letters/numbers/underscore" />
            <Field label="Password" value={password} onChange={setPassword} type="password"
              hint="At least 6 characters" />
            <button disabled={busy}
              className="w-full py-3 rounded-lg bg-gradient-neon text-background font-bold shadow-neon-pink disabled:opacity-50">
              {busy ? "Creating..." : "Create Account & Play"}
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account? <Link to="/login" className="text-neon-cyan hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", autoFocus, hint }: any) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        type={type} value={value} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-4 py-3 rounded-lg bg-input border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
        required
      />
      {hint && <span className="text-[11px] text-muted-foreground mt-1 block">{hint}</span>}
    </label>
  );
}
