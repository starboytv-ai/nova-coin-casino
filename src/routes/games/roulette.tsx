import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/roulette")({ component: RoulettePage });

// European roulette: 0..36
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

type BetType =
  | { kind: "color"; value: "red" | "black" }
  | { kind: "parity"; value: "even" | "odd" }
  | { kind: "range"; value: "low" | "high" }
  | { kind: "dozen"; value: 1 | 2 | 3 }
  | { kind: "number"; value: number };

function payoutFor(bet: BetType, n: number, amount: number): number {
  if (n === 0) return bet.kind === "number" && bet.value === 0 ? amount * 36 : 0;
  switch (bet.kind) {
    case "color": return (bet.value === "red" ? RED.has(n) : !RED.has(n)) ? amount * 2 : 0;
    case "parity": return (bet.value === "even" ? n % 2 === 0 : n % 2 === 1) ? amount * 2 : 0;
    case "range": return (bet.value === "low" ? n <= 18 : n >= 19) ? amount * 2 : 0;
    case "dozen": {
      const lo = (bet.value - 1) * 12 + 1;
      return n >= lo && n <= lo + 11 ? amount * 3 : 0;
    }
    case "number": return n === bet.value ? amount * 36 : 0;
  }
}

function describe(b: BetType) {
  switch (b.kind) {
    case "color": return b.value;
    case "parity": return b.value;
    case "range": return b.value === "low" ? "1–18" : "19–36";
    case "dozen": return ["1st 12","2nd 12","3rd 12"][b.value - 1];
    case "number": return `#${b.value}`;
  }
}

function RoulettePage() {
  const { profile, refreshProfile } = useAuth();
  const [amount, setAmount] = useState(50);
  const [bet, setBet] = useState<BetType>({ kind: "color", value: "red" });
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [last, setLast] = useState<string>("");
  const [angle, setAngle] = useState(0);

  const spin = async () => {
    if (spinning) return;
    if (!profile || profile.coins < amount) { toast.error("Not enough coins"); return; }
    setSpinning(true); setLast(""); sfx.spin();
    const n = Math.floor(Math.random() * 37);
    // Animate wheel rotation
    const rotations = 5 + Math.random() * 3;
    setAngle((a) => a + rotations * 360 + (n * (360/37)));

    setTimeout(async () => {
      setResult(n);
      const payout = payoutFor(bet, n, amount);
      try {
        await applyGameResult("roulette", amount, payout, `${describe(bet)} → ${n}`);
        if (payout > 0) { sfx.win(); toast.success(`+${(payout - amount).toLocaleString()} coins!`); setLast(`WIN! Number ${n}`); }
        else { sfx.lose(); setLast(`LOSE — Number ${n}`); }
        await refreshProfile();
        unlock("first_spin");
        if (amount >= 500) unlock("high_roller");
        if (payout - amount >= 5000) unlock("jackpot");
      } catch (e: any) { toast.error(e.message); }
      setSpinning(false);
    }, 2200);
  };

  const color = result == null ? "" : result === 0 ? "bg-green-600" : RED.has(result) ? "bg-red-600" : "bg-black";

  return (
    <GameLayout title="🎡 Roulette">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-pink max-w-3xl mx-auto">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="h-48 w-48 rounded-full bg-gradient-conic from-red-600 via-black to-red-600 border-4 border-neon-gold shadow-neon-pink flex items-center justify-center transition-transform duration-[2200ms] ease-out"
              style={{ transform: `rotate(${angle}deg)`, background: "conic-gradient(from 0deg, #dc2626, #000, #dc2626, #000, #dc2626, #000, #16a34a 0 4%, #dc2626, #000)" }}>
              <div className={`h-20 w-20 rounded-full ${color || "bg-card"} border-4 border-neon-gold flex items-center justify-center text-3xl font-black text-white`}>
                {result ?? "?"}
              </div>
            </div>
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-2xl">▼</div>
          </div>
        </div>

        {last && <div className={`text-center font-display text-xl mb-4 ${last.startsWith("WIN") ? "text-neon-gold animate-coin-pop" : "text-muted-foreground"}`}>{last}</div>}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">
          <BetButton active={bet.kind==="color"&&bet.value==="red"} onClick={() => setBet({kind:"color",value:"red"})} label="Red" pay="2×" cls="bg-red-600/30 border-red-500" />
          <BetButton active={bet.kind==="color"&&bet.value==="black"} onClick={() => setBet({kind:"color",value:"black"})} label="Black" pay="2×" cls="bg-black/40 border-white/30" />
          <BetButton active={bet.kind==="parity"&&bet.value==="even"} onClick={() => setBet({kind:"parity",value:"even"})} label="Even" pay="2×" />
          <BetButton active={bet.kind==="parity"&&bet.value==="odd"} onClick={() => setBet({kind:"parity",value:"odd"})} label="Odd" pay="2×" />
          <BetButton active={bet.kind==="range"&&bet.value==="low"} onClick={() => setBet({kind:"range",value:"low"})} label="1–18" pay="2×" />
          <BetButton active={bet.kind==="range"&&bet.value==="high"} onClick={() => setBet({kind:"range",value:"high"})} label="19–36" pay="2×" />
          <BetButton active={bet.kind==="dozen"&&bet.value===1} onClick={() => setBet({kind:"dozen",value:1})} label="1st 12" pay="3×" />
          <BetButton active={bet.kind==="dozen"&&bet.value===2} onClick={() => setBet({kind:"dozen",value:2})} label="2nd 12" pay="3×" />
          <BetButton active={bet.kind==="dozen"&&bet.value===3} onClick={() => setBet({kind:"dozen",value:3})} label="3rd 12" pay="3×" />
        </div>

        <details className="mb-4">
          <summary className="cursor-pointer text-sm text-neon-cyan">Bet on a single number (36×)</summary>
          <div className="grid grid-cols-9 gap-1 mt-2">
            {Array.from({ length: 37 }, (_, i) => (
              <button key={i} onClick={() => setBet({kind:"number",value:i})}
                className={`p-1 text-xs rounded font-bold ${bet.kind==="number"&&bet.value===i?"ring-2 ring-neon-gold":""} ${i===0?"bg-green-600":RED.has(i)?"bg-red-600":"bg-black"}`}>
                {i}
              </button>
            ))}
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-3 justify-center">
          <div className="flex gap-2">
            {[10, 50, 100, 500].map((v) => (
              <button key={v} onClick={() => { setAmount(v); sfx.click(); }}
                className={`px-3 py-2 rounded-lg font-bold text-sm ${amount===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
            ))}
          </div>
          <button onClick={spin} disabled={spinning}
            className="px-8 py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink disabled:opacity-50">
            {spinning ? "Spinning..." : `SPIN · ${describe(bet)}`}
          </button>
        </div>
      </div>
    </GameLayout>
  );
}

function BetButton({ active, onClick, label, pay, cls = "bg-secondary" }: any) {
  return (
    <button onClick={onClick}
      className={`p-3 rounded-lg border font-bold text-sm transition ${cls} ${active ? "ring-2 ring-neon-gold scale-105" : "border-border"}`}>
      <div>{label}</div>
      <div className="text-xs text-muted-foreground">{pay}</div>
    </button>
  );
}
