import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/poker")({ component: PokerPage });

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
type Card = { rank: string; suit: string };
const RVAL: Record<string, number> = { A: 14, K: 13, Q: 12, J: 11, "10": 10, "9": 9, "8": 8, "7": 7, "6": 6, "5": 5, "4": 4, "3": 3, "2": 2 };

function deck(): Card[] {
  const d: Card[] = [];
  for (const s of SUITS) for (const r of RANKS) d.push({ rank: r, suit: s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// Returns multiplier for Jacks-or-Better video poker
function evaluate(hand: Card[]): { name: string; mult: number } {
  const ranks = hand.map((c) => RVAL[c.rank]).sort((a, b) => a - b);
  const suits = hand.map((c) => c.suit);
  const counts: Record<number, number> = {};
  for (const r of ranks) counts[r] = (counts[r] || 0) + 1;
  const cv = Object.values(counts).sort((a, b) => b - a);
  const flush = suits.every((s) => s === suits[0]);
  // straight (handle A-2-3-4-5)
  const uniq = [...new Set(ranks)];
  let straight = uniq.length === 5 && uniq[4] - uniq[0] === 4;
  if (!straight && JSON.stringify(uniq) === JSON.stringify([2, 3, 4, 5, 14])) straight = true;
  const isRoyal = flush && JSON.stringify(uniq) === JSON.stringify([10, 11, 12, 13, 14]);

  if (isRoyal) return { name: "Royal Flush", mult: 250 };
  if (flush && straight) return { name: "Straight Flush", mult: 50 };
  if (cv[0] === 4) return { name: "Four of a Kind", mult: 25 };
  if (cv[0] === 3 && cv[1] === 2) return { name: "Full House", mult: 9 };
  if (flush) return { name: "Flush", mult: 6 };
  if (straight) return { name: "Straight", mult: 4 };
  if (cv[0] === 3) return { name: "Three of a Kind", mult: 3 };
  if (cv[0] === 2 && cv[1] === 2) return { name: "Two Pair", mult: 2 };
  if (cv[0] === 2) {
    const pairRank = Number(Object.entries(counts).find(([_, c]) => c === 2)![0]);
    if (pairRank >= 11) return { name: "Jacks or Better", mult: 1 };
  }
  return { name: "No Win", mult: 0 };
}

function PokerPage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [d, setD] = useState<Card[]>([]);
  const [hand, setHand] = useState<Card[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [phase, setPhase] = useState<"idle" | "hold" | "done">("idle");
  const [result, setResult] = useState<string>("");

  const startDeal = () => {
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    const nd = deck();
    const h = [nd.pop()!, nd.pop()!, nd.pop()!, nd.pop()!, nd.pop()!];
    setD(nd); setHand(h); setHeld([false, false, false, false, false]);
    setPhase("hold"); setResult(""); sfx.card();
  };

  const draw = async () => {
    const nd = [...d];
    const next = hand.map((c, i) => held[i] ? c : nd.pop()!);
    setD(nd); setHand(next);
    const ev = evaluate(next);
    const payout = bet * ev.mult;
    setResult(`${ev.name}${ev.mult ? ` — ×${ev.mult}` : ""}`);
    setPhase("done");
    try {
      await applyGameResult("poker", bet, payout, ev.name);
      if (payout > bet) sfx.win(); else sfx.lose();
      await refreshProfile();
      unlock("first_spin");
      if (bet >= 500) unlock("high_roller");
      if (payout - bet >= 5000) unlock("jackpot");
    } catch (e: any) { toast.error(e.message); }
  };

  const toggle = (i: number) => {
    if (phase !== "hold") return;
    setHeld((h) => h.map((v, idx) => idx === i ? !v : v));
    sfx.click();
  };

  return (
    <GameLayout title="🂡 Video Poker">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-cyan max-w-3xl mx-auto">
        <div className="flex justify-center gap-2 mb-2 min-h-[8rem]">
          {hand.length === 0 ? (
            <div className="text-muted-foreground self-center">Press DEAL to start</div>
          ) : hand.map((c, i) => (
            <button key={i} onClick={() => toggle(i)} disabled={phase !== "hold"}
              className={`flex flex-col items-center transition ${held[i] ? "translate-y-2" : ""}`}>
              <CardView card={c} />
              <div className={`mt-2 px-2 py-0.5 rounded text-[10px] uppercase font-bold ${held[i] ? "bg-neon-gold text-background" : "bg-secondary text-muted-foreground"}`}>
                {held[i] ? "HOLD" : phase === "hold" ? "tap" : ""}
              </div>
            </button>
          ))}
        </div>

        {result && <div className={`text-center font-display text-xl my-4 ${result.includes("×") ? "text-neon-gold animate-coin-pop" : "text-muted-foreground"}`}>{result}</div>}

        <div className="flex flex-wrap justify-center items-center gap-3 mt-4">
          {phase !== "hold" ? (
            <>
              <div className="flex gap-2">
                {[10, 50, 100, 500].map((v) => (
                  <button key={v} onClick={() => { setBet(v); sfx.click(); }}
                    className={`px-3 py-2 rounded-lg font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
                ))}
              </div>
              <button onClick={startDeal}
                className="px-8 py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink">DEAL</button>
            </>
          ) : (
            <button onClick={draw}
              className="px-8 py-3 rounded-lg bg-gradient-neon text-background font-display font-black">DRAW</button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {[
            ["Royal Flush", 250], ["Straight Flush", 50], ["Four of a Kind", 25],
            ["Full House", 9], ["Flush", 6], ["Straight", 4],
            ["Three of a Kind", 3], ["Two Pair", 2], ["Jacks or Better", 1],
          ].map(([n, m]) => (
            <div key={n as string} className="flex justify-between px-3 py-1.5 rounded bg-secondary/40">
              <span>{n}</span><span className="text-neon-gold font-bold">×{m}</span>
            </div>
          ))}
        </div>
      </div>
    </GameLayout>
  );
}

function CardView({ card }: { card: Card }) {
  const red = card.suit === "♥" || card.suit === "♦";
  return (
    <div className={`h-28 w-20 rounded-lg bg-white text-black flex flex-col items-center justify-center shadow-card border-2 border-white/80 ${red ? "text-red-600" : ""}`}>
      <div className="text-2xl font-bold">{card.rank}</div>
      <div className="text-3xl">{card.suit}</div>
    </div>
  );
}
