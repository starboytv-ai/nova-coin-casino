import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { useAuth, claimDaily } from "@/lib/auth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { Coins, Trophy, Flame, Gift, Gamepad2 } from "lucide-react";
import { toast } from "sonner";
import { sfx } from "@/lib/sound";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    supabase.from("game_history").select("*").order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setHistory(data ?? []));
    supabase.from("achievements").select("code")
      .then(({ data }) => setUnlocked(new Set((data ?? []).map((a: any) => a.code))));
  }, [user, profile?.coins]);

  if (!user) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="max-w-md mx-auto mt-24 glass p-8 rounded-2xl text-center">
          <h1 className="text-xl mb-4">Sign in to view your profile</h1>
          <Link to="/login" className="px-5 py-2 rounded-md bg-gradient-neon text-background font-bold">Sign In</Link>
        </div>
      </div>
    );
  }
  if (!profile) return <div className="min-h-screen"><Header /><div className="text-center py-20 text-muted-foreground">Loading...</div></div>;

  const dailyReady = !profile.last_daily_claim ||
    (Date.now() - new Date(profile.last_daily_claim).getTime()) / 36e5 >= 20;

  const claim = async () => {
    try { await claimDaily(); sfx.win(); toast.success("Daily reward claimed!"); refreshProfile(); }
    catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-5xl px-4 py-10">
        {/* Profile header */}
        <div className="glass rounded-2xl p-6 md:p-8 mb-6 flex flex-col md:flex-row gap-6 items-center md:items-start">
          <div className="h-24 w-24 rounded-2xl bg-gradient-neon flex items-center justify-center text-4xl font-bold shadow-neon-pink">
            {profile.username[0].toUpperCase()}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="font-display text-3xl">{profile.username}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-3 text-sm">
              <Stat icon={<Coins className="h-4 w-4" />} label="Coins" value={profile.coins.toLocaleString()} accent="text-neon-gold" />
              <Stat icon={<Trophy className="h-4 w-4" />} label="Best win" value={profile.biggest_win.toLocaleString()} accent="text-neon-cyan" />
              <Stat icon={<Flame className="h-4 w-4" />} label="Streak" value={`${profile.current_streak}🔥`} />
              <Stat icon={<Gamepad2 className="h-4 w-4" />} label="Games" value={profile.games_played.toString()} />
            </div>
          </div>
          <button onClick={claim} disabled={!dailyReady}
            className={`px-5 py-3 rounded-lg font-bold transition ${dailyReady ? "bg-gradient-gold text-background animate-pulse-glow" : "bg-secondary text-muted-foreground cursor-not-allowed"}`}>
            <Gift className="inline h-4 w-4 mr-2" />
            {dailyReady ? "Claim Daily" : "Daily Claimed"}
          </button>
        </div>

        {/* Achievements */}
        <h2 className="font-display text-2xl mb-3">Achievements</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {ACHIEVEMENTS.map((a) => {
            const has = unlocked.has(a.code);
            return (
              <div key={a.code} className={`p-4 rounded-xl border ${has ? "bg-gradient-card border-primary shadow-neon-pink" : "bg-muted/40 border-border opacity-50"}`}>
                <div className="text-3xl mb-1">{a.icon}</div>
                <div className="font-bold text-sm">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.description}</div>
              </div>
            );
          })}
        </div>

        {/* History */}
        <h2 className="font-display text-2xl mb-3">Recent Activity</h2>
        <div className="glass rounded-2xl overflow-hidden">
          {history.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground text-sm">No games yet — go play one!</div>
          ) : (
            history.map((h) => {
              const net = h.payout - h.bet;
              return (
                <div key={h.id} className="flex items-center justify-between px-5 py-3 border-b border-border last:border-0 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="capitalize font-medium">{h.game}</div>
                    <span className="text-xs text-muted-foreground">{h.result}</span>
                  </div>
                  <div className={`font-bold tabular-nums ${net > 0 ? "text-green-400" : net < 0 ? "text-red-400" : "text-muted-foreground"}`}>
                    {net > 0 ? "+" : ""}{net.toLocaleString()}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, accent = "" }: any) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1">{icon}{label}</div>
      <div className={`text-xl font-bold font-display ${accent}`}>{value}</div>
    </div>
  );
}
