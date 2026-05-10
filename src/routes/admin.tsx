import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Shield, Terminal } from "lucide-react";
import { sfx } from "@/lib/sound";

export const Route = createFileRoute("/admin")({
  component: AdminConsole,
});

type LogEntry = { kind: "in" | "ok" | "err" | "info"; text: string };

const HELP = `Available commands:
  help                              Show this help
  whoami                            Show current admin
  lookup <username>                 Inspect a player
  setcoins <username> <amount>      Set a player's coin balance
  addcoins <username> <delta>       Add (or subtract) coins
  resetstats <username>             Reset a player's stats
  ban <username> [reason...]        Ban a player
  unban <username>                  Unban a player
  grant <username> <role>           Grant role (admin|moderator|user)
  revoke <username> <role>          Revoke role
  clear                             Clear console`;

function AdminConsole() {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [log, setLog] = useState<LogEntry[]>([
    { kind: "info", text: "Lucky Nova Admin Console v1.0" },
    { kind: "info", text: 'Type "help" for available commands.' },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate({ to: "/" });
  }, [loading, user, isAdmin, navigate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log]);

  const append = (e: LogEntry) => setLog((l) => [...l, e]);

  async function run(raw: string) {
    const line = raw.trim();
    if (!line) return;
    append({ kind: "in", text: `> ${line}` });
    const [cmd, ...args] = line.split(/\s+/);

    try {
      switch (cmd.toLowerCase()) {
        case "help":
          append({ kind: "info", text: HELP });
          break;
        case "clear":
          setLog([]);
          break;
        case "whoami":
          append({ kind: "ok", text: `${profile?.username} (admin)` });
          break;
        case "lookup": {
          const [name] = args;
          if (!name) throw new Error("Usage: lookup <username>");
          const { data, error } = await supabase
            .from("profiles")
            .select("username, coins, total_wagered, total_won, games_played, biggest_win, banned, ban_reason")
            .eq("username", name).maybeSingle();
          if (error) throw error;
          if (!data) throw new Error("User not found");
          append({ kind: "ok", text: JSON.stringify(data, null, 2) });
          break;
        }
        case "setcoins": {
          const [name, amt] = args;
          const n = Number(amt);
          if (!name || !Number.isFinite(n)) throw new Error("Usage: setcoins <username> <amount>");
          const { data, error } = await supabase.rpc("admin_set_coins", { p_username: name, p_coins: n });
          if (error) throw error;
          append({ kind: "ok", text: `✓ ${name} now has ${(data as any).coins.toLocaleString()} coins` });
          sfx.win?.();
          break;
        }
        case "addcoins": {
          const [name, amt] = args;
          const n = Number(amt);
          if (!name || !Number.isFinite(n)) throw new Error("Usage: addcoins <username> <delta>");
          const { data, error } = await supabase.rpc("admin_add_coins", { p_username: name, p_delta: n });
          if (error) throw error;
          append({ kind: "ok", text: `✓ ${name} balance: ${(data as any).coins.toLocaleString()} coins` });
          break;
        }
        case "resetstats": {
          const [name] = args;
          if (!name) throw new Error("Usage: resetstats <username>");
          const { error } = await supabase.rpc("admin_reset_stats", { p_username: name });
          if (error) throw error;
          append({ kind: "ok", text: `✓ Stats reset for ${name}` });
          break;
        }
        case "ban": {
          const [name, ...reason] = args;
          if (!name) throw new Error("Usage: ban <username> [reason...]");
          const { error } = await supabase.rpc("admin_set_ban", {
            p_username: name, p_banned: true, p_reason: reason.join(" ") || "Banned by admin",
          });
          if (error) throw error;
          append({ kind: "ok", text: `✓ ${name} has been banned` });
          break;
        }
        case "unban": {
          const [name] = args;
          if (!name) throw new Error("Usage: unban <username>");
          const { error } = await supabase.rpc("admin_set_ban", {
            p_username: name, p_banned: false, p_reason: undefined as any,
          });
          if (error) throw error;
          append({ kind: "ok", text: `✓ ${name} has been unbanned` });
          break;
        }
        case "grant": {
          const [name, role] = args;
          if (!name || !["admin", "moderator", "user"].includes(role))
            throw new Error("Usage: grant <username> <admin|moderator|user>");
          const { error } = await supabase.rpc("admin_grant_role", { p_username: name, p_role: role as any });
          if (error) throw error;
          append({ kind: "ok", text: `✓ Granted ${role} to ${name}` });
          break;
        }
        case "revoke": {
          const [name, role] = args;
          if (!name || !["admin", "moderator", "user"].includes(role))
            throw new Error("Usage: revoke <username> <admin|moderator|user>");
          const { error } = await supabase.rpc("admin_revoke_role", { p_username: name, p_role: role as any });
          if (error) throw error;
          append({ kind: "ok", text: `✓ Revoked ${role} from ${name}` });
          break;
        }
        default:
          throw new Error(`Unknown command: ${cmd}. Type "help" for a list.`);
      }
    } catch (e: any) {
      append({ kind: "err", text: `✗ ${e.message ?? String(e)}` });
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const v = input;
    setInput("");
    await run(v);
    setBusy(false);
  }

  if (loading || !isAdmin) return null;

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="h-7 w-7 text-neon-pink" />
          <div>
            <h1 className="text-2xl font-bold">Admin Console</h1>
            <p className="text-sm text-muted-foreground">Privileged commands — use responsibly.</p>
          </div>
        </div>

        <div className="glass border border-border/60 rounded-lg overflow-hidden shadow-neon-pink/20 shadow-2xl">
          <div className="flex items-center gap-2 px-4 py-2 border-b border-border/60 bg-background/40">
            <Terminal className="h-4 w-4 text-neon-cyan" />
            <span className="font-mono text-xs text-muted-foreground">luckynova://admin</span>
          </div>
          <div className="p-4 h-[60vh] overflow-y-auto font-mono text-sm bg-background/60">
            {log.map((l, i) => (
              <pre
                key={i}
                className={
                  l.kind === "in" ? "text-neon-cyan whitespace-pre-wrap" :
                  l.kind === "ok" ? "text-emerald-400 whitespace-pre-wrap" :
                  l.kind === "err" ? "text-red-400 whitespace-pre-wrap" :
                  "text-muted-foreground whitespace-pre-wrap"
                }
              >{l.text}</pre>
            ))}
            <div ref={endRef} />
          </div>
          <form onSubmit={onSubmit} className="flex items-center gap-2 px-4 py-3 border-t border-border/60 bg-background/40">
            <span className="font-mono text-neon-pink">{profile?.username}@nova:~$</span>
            <input
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={busy}
              spellCheck={false}
              className="flex-1 bg-transparent outline-none font-mono text-sm"
              placeholder='Type a command, e.g. "addcoins Player_1 5000"'
            />
          </form>
        </div>
      </main>
    </div>
  );
}
