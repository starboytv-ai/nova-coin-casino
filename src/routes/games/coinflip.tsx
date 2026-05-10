import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/coinflip")({ component: CoinFlipPage });

function CoinFlipPage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [choice, setChoice] = useState<"heads" | "tails">("heads");
  const [flipping, setFlipping] = useState(false);
  const [face, setFace] = useState<"heads" | "tails">("heads");
  const [last, setLast] = useState<string>("");

  const play = async () => {
    if (flipping) return;
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    setFlipping(true); setLast(""); sfx.spin();

    // Animate spin
    let i = 0;
    const id = window.setInterval(() => { setFace((i++ % 2 === 0) ? "heads" : "tails"); }, 80);

    setTimeout(async () => {
      clearInterval(id);
      const result: "heads" | "tails" = Math.random() < 0.5 ? "heads" : "tails";
      setFace(result);
      const win = result === choice;
      const payout = win ? bet * 2 : 0;
      try {
        await applyGameResult("coinflip", bet, payout, `${choice} → ${result}`);
        if (win) { sfx.win(); toast.success(`+${bet.toLocaleString()} coins!`); }
        else { sfx.lose(); }
        setLast(win ? `WIN — ${result.toUpperCase()}` : `LOSE — ${result.toUpperCase()}`);
        await refreshProfile();
        unlock("first_spin");
        if (bet >= 500) unlock("high_roller");
      } catch (e: any) { toast.error(e.message); }
      setFlipping(false);
    }, 1200);
  };

  return (
    <GameLayout title="🪙 Coin Flip">
      <div className="glass rounded-3xl p-8 shadow-neon-cyan max-w-md mx-auto text-center">
        <div className="my-6">
          <div className={`mx-auto h-40 w-40 rounded-full bg-gradient-gold flex items-center justify-center text-7xl font-black text-background shadow-neon-pink ${flipping ? "animate-spin-slow" : ""}`}>
            {face === "heads" ? "H" : "T"}
          </div>
          {last && <div className={`mt-4 font-display text-xl ${last.startsWith("WIN") ? "text-neon-gold" : "text-muted-foreground"}`}>{last}</div>}
        </div>

        <div className="flex justify-center gap-3 mb-4">
          {(["heads", "tails"] as const).map((c) => (
            <button key={c} onClick={() => { setChoice(c); sfx.click(); }}
              className={`px-6 py-3 rounded-lg font-bold uppercase tracking-wider ${choice===c?"bg-gradient-neon text-background":"bg-secondary"}`}>
              {c}
            </button>
          ))}
        </div>

        <div className="flex justify-center gap-2 mb-4 flex-wrap">
          {[10, 50, 100, 500, 1000].map((v) => (
            <button key={v} onClick={() => { setBet(v); sfx.click(); }}
              className={`px-3 py-2 rounded-lg font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
          ))}
        </div>

        <button onClick={play} disabled={flipping}
          className="w-full py-3 rounded-lg bg-gradient-gold text-background font-display text-lg font-black shadow-neon-pink disabled:opacity-50">
          {flipping ? "Flipping..." : `FLIP for ${bet}`}
        </button>
        <p className="text-xs text-muted-foreground mt-4">Win pays 2× your bet</p>
      </div>
    </GameLayout>
  );
}
