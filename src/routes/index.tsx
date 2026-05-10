import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { useAuth, claimDaily } from "@/lib/auth";
import { Coins, Trophy, Flame, Gift, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { sfx } from "@/lib/sound";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({ component: Home });

const FEATURED = [
  { to: "/games/slots", title: "Neon Slots", desc: "5-reel jackpot machine", icon: "🎰", color: "from-pink-500 to-purple-600" },
  { to: "/games/blackjack", title: "Blackjack", desc: "Beat the dealer to 21", icon: "🃏", color: "from-emerald-500 to-cyan-600" },
  { to: "/games/roulette", title: "Roulette", desc: "Red, black, or your number", icon: "🎡", color: "from-red-500 to-orange-600" },
  { to: "/games/poker", title: "Video Poker", desc: "Jacks or Better", icon: "🂡", color: "from-blue-500 to-indigo-600" },
  { to: "/games/coinflip", title: "Coin Flip", desc: "50/50, double or nothing", icon: "🪙", color: "from-yellow-500 to-amber-600" },
  { to: "/games/dice", title: "Dice", desc: "Pick your odds, roll over/under", icon: "🎲", color: "from-fuchsia-500 to-rose-600" },
  { to: "/games/mines", title: "Mines", desc: "Reveal gems, dodge bombs, cash out", icon: "💣", color: "from-emerald-500 to-teal-600" },
  { to: "/games/higherlower", title: "Higher / Lower", desc: "Predict the next card, build a streak", icon: "🔼", color: "from-indigo-500 to-violet-600" },
];

function Home() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [topPlayers, setTopPlayers] = useState<{ username: string; coins: number }[]>([]);

  useEffect(() => {
    supabase.from("profiles").select("username, coins").order("coins", { ascending: false }).limit(5)
      .then(({ data }) => { if (data) setTopPlayers(data as any); });
  }, [profile?.coins]);

  const dailyReady = !profile?.last_daily_claim ||
    (Date.now() - new Date(profile.last_daily_claim).getTime()) / 36e5 >= 20;

  const claim = async () => {
    try {
      await claimDaily();
      sfx.win();
      toast.success("Daily reward claimed! 🎁");
      refreshProfile();
    } catch (e: any) {
      toast.error(e.message ?? "Could not claim");
    }
  };

  return (
    <div className="min-h-screen">
      <Header />

      {/* Hero */}
      <section className="relative bg-gradient-hero overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 left-10 text-9xl animate-float">🎰</div>
          <div className="absolute top-32 right-20 text-8xl animate-float" style={{ animationDelay: "1s" }}>♠️</div>
          <div className="absolute bottom-20 left-1/3 text-7xl animate-float" style={{ animationDelay: "2s" }}>💎</div>
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:py-28 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs uppercase tracking-widest text-neon-cyan mb-6">
            <Sparkles className="h-3 w-3" /> Virtual coins • No real money
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-black mb-4">
            <span className="bg-gradient-neon bg-clip-text text-transparent">LUCKY NOVA</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Spin the reels, beat the dealer, and chase the leaderboard. Pure entertainment — every coin is virtual.
          </p>
          {user ? (
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/games/slots" onClick={() => sfx.click()} className="px-6 py-3 rounded-lg bg-gradient-neon text-background font-bold shadow-neon-pink hover:scale-105 transition">
                Play Now <ArrowRight className="inline h-4 w-4 ml-1" />
              </Link>
              {dailyReady && (
                <button onClick={claim} className="px-6 py-3 rounded-lg bg-gradient-gold text-background font-bold animate-pulse-glow">
                  <Gift className="inline h-4 w-4 mr-1" /> Claim Daily Reward
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => navigate({ to: "/signup" })} className="px-6 py-3 rounded-lg bg-gradient-neon text-background font-bold shadow-neon-pink hover:scale-105 transition">
                Get 1,000 Free Coins
              </button>
              <Link to="/login" className="px-6 py-3 rounded-lg glass font-medium hover:bg-secondary/60">Sign In</Link>
            </div>
          )}
        </div>
      </section>

      {/* Stats / streak */}
      {user && profile && (
        <section className="mx-auto max-w-7xl px-4 -mt-10 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard icon={<Coins className="h-5 w-5" />} label="Coins" value={profile.coins.toLocaleString()} />
            <StatCard icon={<Trophy className="h-5 w-5" />} label="Biggest Win" value={profile.biggest_win.toLocaleString()} />
            <StatCard icon={<Flame className="h-5 w-5" />} label="Daily Streak" value={`${profile.current_streak} 🔥`} />
            <StatCard icon={<Sparkles className="h-5 w-5" />} label="Games Played" value={profile.games_played.toString()} />
          </div>
        </section>
      )}

      {/* Featured games */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="font-display text-3xl mb-6">Featured Games</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED.map((g) => (
            <Link key={g.to} to={g.to} onClick={() => sfx.click()}
              className="group relative overflow-hidden rounded-2xl bg-gradient-card border border-border p-6 hover:scale-[1.02] hover:border-primary transition">
              <div className={`absolute -right-6 -top-6 h-32 w-32 rounded-full bg-gradient-to-br ${g.color} opacity-30 blur-2xl group-hover:opacity-60 transition`} />
              <div className="text-6xl mb-3 animate-float">{g.icon}</div>
              <h3 className="font-display text-xl font-bold">{g.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{g.desc}</p>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-neon-cyan">
                Play <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Leaderboard preview */}
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display text-3xl">Top Players</h2>
          <Link to="/leaderboard" className="text-sm text-neon-cyan hover:underline">View all →</Link>
        </div>
        <div className="glass rounded-2xl overflow-hidden">
          {topPlayers.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No players yet — be the first!</div>
          ) : (
            topPlayers.map((p, i) => (
              <div key={p.username} className="flex items-center justify-between px-6 py-4 border-b border-border last:border-0">
                <div className="flex items-center gap-4">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold ${i===0?"bg-gradient-gold text-background":i===1?"bg-secondary":i===2?"bg-orange-900/40":"bg-muted"}`}>
                    {i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}
                  </div>
                  <div className="font-semibold">{p.username}</div>
                </div>
                <div className="font-bold text-neon-gold tabular-nums">{p.coins.toLocaleString()} 🪙</div>
              </div>
            ))
          )}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Lucky Nova is a free social casino for entertainment only. All coins are virtual and have no monetary value.
      </footer>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-1">
        {icon}{label}
      </div>
      <div className="text-2xl font-bold font-display">{value}</div>
    </div>
  );
}
