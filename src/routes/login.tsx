import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Header } from "@/components/Header";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) { navigate({ to: "/" }); return null; }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(username, password);
    setBusy(false);
    if (error) toast.error(error);
    else { toast.success("Welcome back!"); navigate({ to: "/" }); }
  };

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="glass rounded-2xl p-8 shadow-neon-pink">
          <div className="text-center mb-6">
            <div className="text-5xl mb-2">🎰</div>
            <h1 className="font-display text-2xl bg-gradient-neon bg-clip-text text-transparent">Welcome Back</h1>
            <p className="text-sm text-muted-foreground mt-1">Sign in to continue playing</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Username" value={username} onChange={setUsername} autoFocus />
            <Field label="Password" value={password} onChange={setPassword} type="password" />
            <button disabled={busy}
              className="w-full py-3 rounded-lg bg-gradient-neon text-background font-bold shadow-neon-pink disabled:opacity-50">
              {busy ? "Signing in..." : "Sign In"}
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-6">
            New here? <Link to="/signup" className="text-neon-cyan hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", autoFocus }: any) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        type={type} value={value} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-4 py-3 rounded-lg bg-input border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
        required
      />
    </label>
  );
}
