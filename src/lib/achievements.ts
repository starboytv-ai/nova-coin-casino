import { supabase } from "@/integrations/supabase/client";

export type Achievement = {
  code: string;
  title: string;
  description: string;
  icon: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  { code: "first_spin", title: "First Spin", description: "Play your first game", icon: "🎰" },
  { code: "high_roller", title: "High Roller", description: "Place a bet of 500+ coins", icon: "💎" },
  { code: "lucky_seven", title: "Lucky Seven", description: "Win 7 games", icon: "7️⃣" },
  { code: "jackpot", title: "Jackpot!", description: "Win 5,000+ coins in one game", icon: "🏆" },
  { code: "streak_3", title: "On Fire", description: "Reach a 3-day login streak", icon: "🔥" },
  { code: "streak_7", title: "Unstoppable", description: "Reach a 7-day login streak", icon: "⚡" },
  { code: "millionaire", title: "Millionaire", description: "Reach 100,000 coins", icon: "💰" },
];

export async function unlock(code: string) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return false;
  const { error } = await supabase
    .from("achievements")
    .insert({ user_id: u.user.id, code });
  return !error;
}
