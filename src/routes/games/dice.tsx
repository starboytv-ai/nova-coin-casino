import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/dice")({ component: DicePage });

function DicePage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [target, setTarget] = useState(50);          // 2..98
  const [mode, setMode] = useState<"over" | "under">("over");
  const [rolling, setRolling] = useState(false);
  const [roll, setRoll] = useState<number | null>(null);
  const [last, setLast] = useState("");

  // Win chance + payout (1% house edge)
  const winChance = mode === "over" ? (99 - target) : (target - 1);
  const mult = winChance > 0 ? +(99 / winChance).toFixed(4) : 0;

  const play = async () => {
    if (rolling) return;
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    if (winChance <= 0) { toast.error("Pick a target with a chance to win"); return; }
    setRolling(true); setLast(""); sfx.spin();

    let i = 0;
    const id = window.setInterval(() => { setRoll(Math.floor(Math.random() * 100) + 1); i++; }, 60);
    setTimeout(async () => {
      clearInterval(id);
      const r = Math.floor(Math.random() * 10000) / 100; // 0.00 - 99.99
      const shown = Math.round(r);
      setRoll(shown);
      const win = mode === "over" ? r > target : r < target;
      const payout = win ? Math.floor(bet * mult) : 0;
      try {
        await applyGameResult("dice", bet, payout, `${mode} ${target} → ${r.toFixed(2)}`);
        if (win) { sfx.win(); toast.success(`+${(payout - bet).toLocaleString()} coins!`); setLast(`WIN ${r.toFixed(2)}`); }
        else { sfx.lose(); setLast(`LOSE ${r.toFixed(2)}`); }
        await refreshProfile();
        unlock("first_spin");
        if (bet >= 500) unlock("high_roller");
        if (payout - bet >= 5000) unlock("jackpot");
      } catch (e: any) { toast.error(e.message); }
      setRolling(false);
    }, 900);
  };

  return (
    <GameLayout title="🎲 Dice">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-cyan max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <div className={`mx-auto h-32 w-32 rounded-2xl bg-gradient-card border-2 border-primary/40 flex items-center justify-center font-display text-5xl shadow-neon-pink ${rolling ? "animate-pulse" : ""}`}>
            {roll ?? "?"}
          </div>
          {last && <div className={`mt-3 font-display text-xl ${last.startsWith("WIN") ? "text-neon-gold animate-coin-pop" : "text-muted-foreground"}`}>{last}</div>}
        </div>

        <div className="flex justify-center gap-2 mb-4">
          {(["under", "over"] as const).map((m) => (
            <button key={m} onClick={() => { setMode(m); sfx.click(); }}
              className={`px-6 py-2 rounded-lg font-bold uppercase tracking-wider ${mode===m?"bg-gradient-neon text-background":"bg-secondary"}`}>
              Roll {m}
            </button>
          ))}
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-sm text-muted-foreground mb-1">
            <span>Target: <span className="text-neon-cyan font-bold">{target}</span></span>
            <span>Win chance: <span className="text-neon-gold font-bold">{winChance}%</span></span>
            <span>Payout: <span className="text-neon-gold font-bold">×{mult.toFixed(2)}</span></span>
          </div>
          <input type="range" min={2} max={98} value={target}
            onChange={(e) => setTarget(parseInt(e.target.value))}
            className="w-full accent-pink-500" />
        </div>

        <div className="flex flex-wrap items-center gap-3 justify-center">
          <div className="flex gap-2">
            {[10, 50, 100, 500, 1000].map((v) => (
              <button key={v} onClick={() => { setBet(v); sfx.click(); }}
                className={`px-3 py-2 rounded-lg font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
            ))}
          </div>
          <button onClick={play} disabled={rolling}
            className="px-8 py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink disabled:opacity-50">
            {rolling ? "Rolling..." : `ROLL · win ${(bet * mult).toFixed(0)}`}
          </button>
        </div>
      </div>
    </GameLayout>
  );
}
