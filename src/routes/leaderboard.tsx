import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Trophy, Crown } from "lucide-react";

export const Route = createFileRoute("/leaderboard")({ component: LeaderboardPage });

type Row = { username: string; coins: number; biggest_win: number; games_played: number };

function LeaderboardPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("profiles")
      .select("username, coins, biggest_win, games_played")
      .order("coins", { ascending: false }).limit(50)
      .then(({ data }) => { setRows((data as Row[]) ?? []); setLoading(false); });
  }, []);

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="text-center mb-8">
          <Crown className="h-12 w-12 mx-auto text-neon-gold animate-pulse-glow" />
          <h1 className="font-display text-4xl mt-2 bg-gradient-neon bg-clip-text text-transparent">Leaderboard</h1>
          <p className="text-muted-foreground">Top 50 players by coin balance</p>
        </div>

        {loading ? (
          <div className="text-center text-muted-foreground py-20">Loading...</div>
        ) : rows.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center text-muted-foreground">No players yet.</div>
        ) : (
          <div className="glass rounded-2xl overflow-hidden">
            <div className="grid grid-cols-12 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              <div className="col-span-1">#</div>
              <div className="col-span-5">Player</div>
              <div className="col-span-2 text-right">Games</div>
              <div className="col-span-2 text-right">Best Win</div>
              <div className="col-span-2 text-right">Coins</div>
            </div>
            {rows.map((r, i) => (
              <div key={r.username} className={`grid grid-cols-12 px-6 py-3 items-center border-b border-border last:border-0 ${i<3?"bg-gradient-card":""}`}>
                <div className="col-span-1 font-bold">
                  {i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}
                </div>
                <div className="col-span-5 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gradient-neon flex items-center justify-center font-bold text-sm">
                    {r.username[0].toUpperCase()}
                  </div>
                  <span className="font-semibold">{r.username}</span>
                </div>
                <div className="col-span-2 text-right tabular-nums text-muted-foreground">{r.games_played}</div>
                <div className="col-span-2 text-right tabular-nums text-neon-cyan">{r.biggest_win.toLocaleString()}</div>
                <div className="col-span-2 text-right tabular-nums font-bold text-neon-gold">{r.coins.toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
