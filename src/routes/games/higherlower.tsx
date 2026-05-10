import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/higherlower")({ component: HiLoPage });

const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const SUITS = ["♠","♥","♦","♣"];
type Card = { rank: string; suit: string; v: number };

function rand(): Card {
  const i = Math.floor(Math.random() * RANKS.length);
  return { rank: RANKS[i], suit: SUITS[Math.floor(Math.random() * 4)], v: i + 2 };
}

function HiLoPage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [current, setCurrent] = useState<Card>(rand());
  const [next, setNext] = useState<Card | null>(null);
  const [streak, setStreak] = useState(0);
  const [active, setActive] = useState(false);
  const [last, setLast] = useState("");

  const mult = +(Math.pow(1.6, streak)).toFixed(2);
  const value = Math.floor(bet * mult);

  const start = () => {
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    setCurrent(rand()); setNext(null); setStreak(0); setActive(true); setLast("");
    sfx.card();
  };

  const guess = async (dir: "higher" | "lower") => {
    if (!active) return;
    let n = rand();
    while (n.v === current.v) n = rand(); // no ties (force a result)
    setNext(n); sfx.card();
    const ok = dir === "higher" ? n.v > current.v : n.v < current.v;
    if (ok) {
      sfx.coin();
      setStreak((s) => s + 1);
      setTimeout(() => { setCurrent(n); setNext(null); }, 700);
    } else {
      setActive(false);
      sfx.lose();
      setLast(`Wrong — busted at streak ${streak}`);
      try {
        await applyGameResult("higherlower", bet, 0, `bust @ ${streak}`);
        await refreshProfile();
        unlock("first_spin");
        if (bet >= 500) unlock("high_roller");
      } catch (e: any) { toast.error(e.message); }
    }
  };

  const cashout = async () => {
    if (!active || streak === 0) return;
    setActive(false);
    try {
      await applyGameResult("higherlower", bet, value, `cashout streak ${streak}`);
      sfx.win();
      toast.success(`+${(value - bet).toLocaleString()} coins!`);
      setLast(`Cashed out ×${mult}`);
      await refreshProfile();
      unlock("first_spin");
      if (bet >= 500) unlock("high_roller");
      if (value - bet >= 5000) unlock("jackpot");
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <GameLayout title="🃏 Higher or Lower">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-cyan max-w-md mx-auto text-center">
        <div className="flex justify-center gap-3 mb-6">
          <CardView card={current} />
          {next && <CardView card={next} />}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
          <div className="glass rounded-lg p-3">
            <div className="text-xs uppercase text-muted-foreground">Streak</div>
            <div className="font-bold text-neon-cyan text-lg">{streak} 🔥</div>
          </div>
          <div className="glass rounded-lg p-3">
            <div className="text-xs uppercase text-muted-foreground">Cashout</div>
            <div className="font-bold text-neon-gold text-lg">×{mult} = {value.toLocaleString()}</div>
          </div>
        </div>

        {last && <div className="mb-3 font-display text-lg text-muted-foreground">{last}</div>}

        {active ? (
          <>
            <div className="flex gap-2 mb-3">
              <button onClick={() => guess("lower")}
                className="flex-1 py-3 rounded-lg bg-secondary font-bold">⬇ LOWER</button>
              <button onClick={() => guess("higher")}
                className="flex-1 py-3 rounded-lg bg-secondary font-bold">⬆ HIGHER</button>
            </div>
            <button onClick={cashout} disabled={streak === 0}
              className="w-full py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink disabled:opacity-40">
              CASH OUT {value.toLocaleString()}
            </button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 mb-3 justify-center">
              {[10, 50, 100, 500].map((v) => (
                <button key={v} onClick={() => setBet(v)}
                  className={`px-3 py-1 rounded font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
              ))}
            </div>
            <button onClick={start}
              className="w-full py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink">
              START
            </button>
          </>
        )}
        <p className="text-xs text-muted-foreground mt-3">A = low, K = high. Each correct guess multiplies ×1.6.</p>
      </div>
    </GameLayout>
  );
}

function CardView({ card }: { card: Card }) {
  const red = card.suit === "♥" || card.suit === "♦";
  return (
    <div className={`h-36 w-28 rounded-xl bg-white text-black flex flex-col items-center justify-center shadow-card border-2 border-white/80 ${red ? "text-red-600" : ""}`}>
      <div className="text-3xl font-bold">{card.rank}</div>
      <div className="text-4xl">{card.suit}</div>
    </div>
  );
}
