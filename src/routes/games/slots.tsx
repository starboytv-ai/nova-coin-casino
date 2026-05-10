import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState, useRef } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { unlock } from "@/lib/achievements";
import { toast } from "sonner";

export const Route = createFileRoute("/games/slots")({ component: SlotsPage });

const SYMBOLS = ["🍒", "🍋", "🍊", "🔔", "⭐", "💎", "7️⃣"];
// payout multipliers when 3 of a kind
const PAYOUT: Record<string, number> = { "🍒": 4, "🍋": 6, "🍊": 8, "🔔": 12, "⭐": 20, "💎": 50, "7️⃣": 100 };

function randomSymbol() { return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]; }

function SlotsPage() {
  const { profile, refreshProfile } = useAuth();
  const [reels, setReels] = useState(["🍒", "🍋", "🍊"]);
  const [bet, setBet] = useState(10);
  const [spinning, setSpinning] = useState(false);
  const [last, setLast] = useState<{ payout: number; result: string } | null>(null);
  const intervals = useRef<number[]>([]);

  const spin = async () => {
    if (spinning) return;
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    setSpinning(true);
    setLast(null);
    sfx.spin();

    // Animate reels
    const finalReels = [randomSymbol(), randomSymbol(), randomSymbol()];
    intervals.current.forEach(clearInterval);
    intervals.current = [0, 1, 2].map((i) =>
      window.setInterval(() => {
        setReels((r) => { const c = [...r]; c[i] = randomSymbol(); return c; })
      }, 70)
    );

    // Stop reels one by one
    [600, 900, 1200].forEach((t, i) => {
      setTimeout(() => {
        clearInterval(intervals.current[i]);
        setReels((r) => { const c = [...r]; c[i] = finalReels[i]; return c; });
        sfx.click();
      }, t);
    });

    setTimeout(async () => {
      // Compute payout
      let payout = 0; let result = "no win";
      if (finalReels[0] === finalReels[1] && finalReels[1] === finalReels[2]) {
        payout = bet * PAYOUT[finalReels[0]];
        result = `3× ${finalReels[0]}`;
      } else if (finalReels[0] === finalReels[1] || finalReels[1] === finalReels[2] || finalReels[0] === finalReels[2]) {
        payout = bet * 2;
        result = "pair";
      }
      try {
        await applyGameResult("slots", bet, payout, result);
        if (payout > 0) { sfx.win(); toast.success(`+${(payout - bet).toLocaleString()} coins! ${result}`); }
        else { sfx.lose(); }
        setLast({ payout, result });
        await refreshProfile();
        // Achievements
        unlock("first_spin");
        if (bet >= 500) unlock("high_roller");
        if (payout - bet >= 5000) unlock("jackpot");
      } catch (e: any) {
        toast.error(e.message);
      }
      setSpinning(false);
    }, 1350);
  };

  return (
    <GameLayout title="🎰 Neon Slots">
      <div className="glass rounded-3xl p-8 shadow-neon-pink max-w-2xl mx-auto">
        <div className="bg-gradient-to-b from-black/60 to-black/30 rounded-2xl p-6 mb-6 border border-primary/30">
          <div className="flex justify-center gap-3">
            {reels.map((s, i) => (
              <div key={i} className="h-32 w-28 rounded-xl bg-gradient-card border-2 border-primary/40 flex items-center justify-center text-7xl shadow-neon-pink">
                {s}
              </div>
            ))}
          </div>
          {last && (
            <div className={`text-center mt-4 font-display text-xl ${last.payout > 0 ? "text-neon-gold animate-coin-pop" : "text-muted-foreground"}`}>
              {last.payout > 0 ? `WIN! +${(last.payout - bet).toLocaleString()} coins (${last.result})` : "Try again"}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 justify-center">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Bet:</span>
            {[10, 50, 100, 500].map((v) => (
              <button key={v} onClick={() => { setBet(v); sfx.click(); }}
                className={`px-3 py-2 rounded-lg font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
            ))}
          </div>
          <button onClick={spin} disabled={spinning}
            className="px-8 py-3 rounded-lg bg-gradient-gold text-background font-display text-lg font-black shadow-neon-pink hover:scale-105 disabled:opacity-50 transition">
            {spinning ? "Spinning..." : "SPIN"}
          </button>
        </div>

        <div className="mt-6 text-xs text-muted-foreground text-center">
          3-of-a-kind: 🍒×4 · 🍋×6 · 🍊×8 · 🔔×12 · ⭐×20 · 💎×50 · 7️⃣×100 &nbsp;·&nbsp; Pair pays ×2
        </div>
      </div>
    </GameLayout>
  );
}
