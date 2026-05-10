import { createFileRoute } from "@tanstack/react-router";
import { GameLayout } from "@/components/GameLayout";
import { useState } from "react";
import { useAuth, applyGameResult } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import { toast } from "sonner";
import { unlock } from "@/lib/achievements";

export const Route = createFileRoute("/games/blackjack")({ component: BlackjackPage });

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
type Card = { rank: string; suit: string };

function newDeck(): Card[] {
  const d: Card[] = [];
  for (const s of SUITS) for (const r of RANKS) d.push({ rank: r, suit: s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function handValue(hand: Card[]) {
  let total = 0, aces = 0;
  for (const c of hand) {
    if (c.rank === "A") { aces++; total += 11; }
    else if (["J", "Q", "K"].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function BlackjackPage() {
  const { profile, refreshProfile } = useAuth();
  const [bet, setBet] = useState(50);
  const [deck, setDeck] = useState<Card[]>([]);
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [phase, setPhase] = useState<"idle" | "player" | "dealer" | "done">("idle");
  const [message, setMessage] = useState("");

  const startGame = () => {
    if (!profile || profile.coins < bet) { toast.error("Not enough coins"); return; }
    const d = newDeck();
    const p = [d.pop()!, d.pop()!];
    const dl = [d.pop()!, d.pop()!];
    setDeck(d); setPlayer(p); setDealer(dl); setPhase("player"); setMessage("");
    sfx.card();
    if (handValue(p) === 21) finish(p, dl, d, true);
  };

  const hit = () => {
    if (phase !== "player") return;
    const d = [...deck]; const p = [...player, d.pop()!];
    setDeck(d); setPlayer(p); sfx.card();
    if (handValue(p) > 21) finish(p, dealer, d, false);
  };

  const stand = async () => {
    if (phase !== "player") return;
    setPhase("dealer");
    let d = [...deck]; let dl = [...dealer];
    while (handValue(dl) < 17) { dl.push(d.pop()!); }
    setDeck(d); setDealer(dl);
    finish(player, dl, d, false);
  };

  const finish = async (p: Card[], dl: Card[], _d: Card[], isBlackjack: boolean) => {
    const pv = handValue(p), dv = handValue(dl);
    let payout = 0, msg = "";
    if (pv > 21) { msg = `Bust! (${pv})`; payout = 0; }
    else if (isBlackjack && pv === 21 && p.length === 2 && !(dv === 21 && dl.length === 2)) {
      msg = "Blackjack! Pays 2.5×"; payout = Math.floor(bet * 2.5);
    }
    else if (dv > 21) { msg = `Dealer busts (${dv}). You win!`; payout = bet * 2; }
    else if (pv > dv) { msg = `You win ${pv} vs ${dv}`; payout = bet * 2; }
    else if (pv === dv) { msg = `Push (${pv})`; payout = bet; }
    else { msg = `Dealer wins ${dv} vs ${pv}`; payout = 0; }
    setMessage(msg); setPhase("done");
    try {
      await applyGameResult("blackjack", bet, payout, msg);
      if (payout > bet) sfx.win(); else if (payout < bet) sfx.lose();
      await refreshProfile();
      unlock("first_spin");
      if (bet >= 500) unlock("high_roller");
      if (payout - bet >= 5000) unlock("jackpot");
    } catch (e: any) { toast.error(e.message); }
  };

  const showDealer = phase === "done" || phase === "dealer";

  return (
    <GameLayout title="🃏 Blackjack">
      <div className="glass rounded-3xl p-6 md:p-8 shadow-neon-cyan max-w-3xl mx-auto">
        {/* Dealer */}
        <div className="mb-6">
          <div className="text-sm uppercase tracking-wider text-muted-foreground mb-2">
            Dealer {showDealer && dealer.length > 0 && `· ${handValue(dealer)}`}
          </div>
          <div className="flex gap-2 min-h-[7rem]">
            {dealer.map((c, i) => (
              <CardView key={i} card={c} hidden={!showDealer && i === 1} />
            ))}
          </div>
        </div>

        {/* Player */}
        <div className="mb-6">
          <div className="text-sm uppercase tracking-wider text-muted-foreground mb-2">
            You {player.length > 0 && `· ${handValue(player)}`}
          </div>
          <div className="flex gap-2 min-h-[7rem]">
            {player.map((c, i) => <CardView key={i} card={c} />)}
          </div>
        </div>

        {message && <div className="text-center font-display text-xl mb-4 text-neon-gold">{message}</div>}

        <div className="flex flex-wrap items-center gap-3 justify-center">
          {phase === "idle" || phase === "done" ? (
            <>
              <div className="flex gap-2">
                {[10, 50, 100, 500].map((v) => (
                  <button key={v} onClick={() => { setBet(v); sfx.click(); }}
                    className={`px-3 py-2 rounded-lg font-bold text-sm ${bet===v?"bg-gradient-neon text-background":"bg-secondary"}`}>{v}</button>
                ))}
              </div>
              <button onClick={startGame}
                className="px-8 py-3 rounded-lg bg-gradient-gold text-background font-display font-black shadow-neon-pink">
                DEAL
              </button>
            </>
          ) : (
            <>
              <button onClick={hit} className="px-6 py-3 rounded-lg bg-gradient-neon text-background font-bold">HIT</button>
              <button onClick={stand} className="px-6 py-3 rounded-lg bg-secondary font-bold">STAND</button>
            </>
          )}
        </div>
      </div>
    </GameLayout>
  );
}

function CardView({ card, hidden }: { card: Card; hidden?: boolean }) {
  const red = card.suit === "♥" || card.suit === "♦";
  if (hidden) {
    return <div className="h-28 w-20 rounded-lg bg-gradient-neon border-2 border-primary/60 shadow-neon-pink animate-shimmer" />;
  }
  return (
    <div className={`h-28 w-20 rounded-lg bg-white text-black flex flex-col items-center justify-center shadow-card border-2 border-white/80 ${red ? "text-red-600" : ""}`}>
      <div className="text-2xl font-bold">{card.rank}</div>
      <div className="text-3xl">{card.suit}</div>
    </div>
  );
}
