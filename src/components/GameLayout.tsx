import { Link, useLocation } from "@tanstack/react-router";
import { Header } from "./Header";
import { useAuth } from "@/lib/auth";
import { Coins } from "lucide-react";
import type { ReactNode } from "react";

const GAMES = [
  { to: "/games/slots", label: "Slots", icon: "🎰" },
  { to: "/games/blackjack", label: "Blackjack", icon: "🃏" },
  { to: "/games/roulette", label: "Roulette", icon: "🎡" },
  { to: "/games/poker", label: "Video Poker", icon: "🂡" },
  { to: "/games/coinflip", label: "Coin Flip", icon: "🪙" },
  { to: "/games/dice", label: "Dice", icon: "🎲" },
  { to: "/games/mines", label: "Mines", icon: "💣" },
  { to: "/games/higherlower", label: "Hi-Lo", icon: "🔼" },
];

export function GameLayout({ title, children }: { title: string; children: ReactNode }) {
  const { profile, user } = useAuth();
  const loc = useLocation();

  if (!user) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="max-w-md mx-auto mt-24 glass p-8 rounded-2xl text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="font-display text-2xl mb-2">Sign in to play</h1>
          <p className="text-muted-foreground mb-6">Create a free account to get 1,000 starter coins.</p>
          <div className="flex gap-3 justify-center">
            <Link to="/login" className="px-5 py-2 rounded-md bg-secondary">Sign In</Link>
            <Link to="/signup" className="px-5 py-2 rounded-md bg-gradient-neon text-background font-bold">Play Free</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          <aside className="md:w-56 shrink-0">
            <div className="glass rounded-xl p-3 mb-4">
              <div className="text-xs uppercase text-muted-foreground mb-1">Balance</div>
              <div className="flex items-center gap-2 text-2xl font-bold text-neon-gold">
                <Coins className="h-5 w-5" />
                {profile?.coins.toLocaleString() ?? "—"}
              </div>
            </div>
            <nav className="glass rounded-xl p-2 flex md:flex-col gap-1 overflow-x-auto">
              {GAMES.map((g) => {
                const active = loc.pathname === g.to;
                return (
                  <Link key={g.to} to={g.to}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${active ? "bg-gradient-neon text-background" : "hover:bg-secondary/60"}`}>
                    <span className="text-lg">{g.icon}</span>{g.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
          <main className="flex-1 min-w-0">
            <h1 className="font-display text-3xl md:text-4xl mb-4 bg-gradient-neon bg-clip-text text-transparent">{title}</h1>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
