import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// Username-only auth: synthesize an internal email so Supabase is happy
// while keeping the UX strictly username + password.
const EMAIL_DOMAIN = "luckynova.local";
const toEmail = (u: string) => `${u.trim().toLowerCase()}@${EMAIL_DOMAIN}`;

export type Profile = {
  id: string;
  username: string;
  coins: number;
  total_won: number;
  total_wagered: number;
  games_played: number;
  biggest_win: number;
  current_streak: number;
  last_daily_claim: string | null;
};

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signUp: (username: string, password: string) => Promise<{ error?: string }>;
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadProfile(uid: string) {
    const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (data) setProfile(data as Profile);
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", uid);
    setIsAdmin(!!roles?.some((r: any) => r.role === "admin"));
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        setTimeout(() => loadProfile(s.user.id), 0);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) loadProfile(data.session.user.id);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Realtime balance sync
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`profile:${user.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
        (p) => setProfile(p.new as Profile),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const signUp: AuthCtx["signUp"] = async (username, password) => {
    const u = username.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(u))
      return { error: "Username must be 3-20 chars (letters, numbers, underscore)" };
    if (password.length < 6) return { error: "Password must be at least 6 characters" };

    // Check username availability up-front for a clean message
    const { data: existing } = await supabase
      .from("profiles").select("id").eq("username", u).maybeSingle();
    if (existing) return { error: "That username is already taken" };

    const { error } = await supabase.auth.signUp({
      email: toEmail(u),
      password,
      options: { data: { username: u }, emailRedirectTo: window.location.origin },
    });
    if (error) return { error: error.message };
    return {};
  };

  const signIn: AuthCtx["signIn"] = async (username, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: toEmail(username),
      password,
    });
    if (error) return { error: "Invalid username or password" };
    return {};
  };

  const signOut = async () => { await supabase.auth.signOut(); };
  const refreshProfile = async () => { if (user) await loadProfile(user.id); };

  return (
    <Ctx.Provider value={{ user, session, profile, isAdmin, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
}

export async function applyGameResult(game: string, bet: number, payout: number, result: string) {
  const { data, error } = await supabase.rpc("apply_game_result", {
    p_game: game, p_bet: bet, p_payout: payout, p_result: result,
  });
  if (error) throw error;
  return data as Profile;
}

export async function claimDaily() {
  const { data, error } = await supabase.rpc("claim_daily_reward");
  if (error) throw error;
  return data as Profile;
}
