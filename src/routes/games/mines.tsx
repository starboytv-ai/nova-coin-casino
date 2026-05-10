import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/mines")({ component: MinesPage });

const SIZE = 25; // 5x5

function pickMines(count: number): Set<number> {
  const s = new Set<number>();
  while (s.size < count) s.add(Math.floor(Math.random() * SIZE));
  return s;
}

// Multiplier after revealing k safe tiles, with `mines` mines.
// Fair payout = product of (safe_remaining / total_remaining) inversed, * 0.99 house edge.
function multiplier(k: number, mines: number) {
  if (k === 0) return 1;
  let m = 1;
  for (let i = 0; i < k; i++) {
    m *= (SIZE - i) / (SIZE - mines - i);
  }
  return +(m * 0.99).toFixed(4);
}

function MinesPage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [mineCount, setMineCount] = useState(3);
  const [active, setActive] = useState(false);
  const [mines, setMines] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [exploded, setExploded] = useState<number | null>(null);

  const safeRevealed = revealed.size;
  const currentMult = multiplier(safeRevealed, mineCount);
  const cashoutValue = Math.floor(bet * currentMult);
  const nextMult = multiplier(safeRevealed + 1, mineCount);

  const start = () => {
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    setMines(pickMines(mineCount));
    setRevealed(new Set());
    setExploded(null);
    setActive(true);
    sfx.click();
  };

  const click = async (i: number) => {
    if (!active || revealed.has(i)) return;
    if (mines.has(i)) {
      setExploded(i);
      setActive(false);
      sfx.lose();
      try {
        await applyGameResult("mines", bet, 0, `boom @ ${safeRevealed} picks`);
        await refreshProfile();
        unlock("first_spin");
        if (bet >= 500) unlock("high_roller");
      } catch (e: any) { toast.error(e.message); }
      return;
    }
    sfx.coin();
    setRevealed((r) => new Set(r).add(i));
  };

  const cashout = async () => {
    if (!active || safeRevealed === 0) return;
    setActive(false);
    try {
      await applyGameResult("mines", bet, cashoutValue, `${safeRevealed} picks · ×${currentMult}`);
      sfx.win();
      toast.success(`Cashed out +${(cashoutValue - bet).toLocaleString()} coins!`);
      await refreshProfile();
      unlock("first_spin");
      if (bet >= 500) unlock("high_roller");
      if (cashoutValue - bet >= 5000) unlock("jackpot");
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <GameLayout title="💣 Mines">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-pink max-w-md mx-auto">
        <div className="grid grid-cols-5 gap-2 mb-4">
          {Array.from({ length: SIZE }, (_, i) => {
            const isRev = revealed.has(i);
            const isMine = mines.has(i);
            const showMine = !active && isMine;
            const isExp = exploded === i;
            return (
              <button key={i} onClick={() => click(i)} disabled={!active || isRev}
                className={`aspect-square rounded-lg text-2xl font-bold flex items-center justify-center transition
                  ${isRev ? "bg-gradient-card border-2 border-emerald-400 text-emerald-400 shadow-neon-cyan" :
                    isExp ? "bg-red-600 text-white animate-pulse" :
                    showMine ? "bg-secondary/60 text-red-400" :
                    "bg-secondary hover:bg-secondary/70 border border-border"}`}>
                {isRev ? "💎" : showMine ? "💣" : ""}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
          <div className="glass rounded-lg p-3">
            <div className="text-xs uppercase text-muted-foreground">Current</div>
            <div className="font-bold text-neon-gold text-lg">×{currentMult} = {cashoutValue.toLocaleString()}</div>
          </div>
          <div className="glass rounded-lg p-3">
            <div className="text-xs uppercase text-muted-foreground">Next pick</div>
            <div className="font-bold text-neon-cyan text-lg">×{nextMult.toFixed(2)}</div>
          </div>
        </div>

        {active ? (
          <button onClick={cashout} disabled={safeRevealed === 0}
            className="w-full py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink disabled:opacity-40">
            CASH OUT {cashoutValue.toLocaleString()}
          </button>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-muted-foreground">Mines:</span>
              {[1, 3, 5, 10].map((m) => (
                <button key={m} onClick={() => setMineCount(m)}
                  className={`px-3 py-1 rounded font-bold text-sm ${mineCount===m?"bg-gradient-neon text-background":"bg-secondary"}`}>{m}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-sm text-muted-foreground">Bet:</span>
              {[10, 50, 100, 500].map((v) => (
                <button key={v} onClick={() => setBet(v)}
                  className={`px-3 py-1 rounded font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
              ))}
            </div>
            <button onClick={start}
              className="w-full py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink">
              START GAME
            </button>
          </>
        )}
      </div>
    </GameLayout>
  );
}
