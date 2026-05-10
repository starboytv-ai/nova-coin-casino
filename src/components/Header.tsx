import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Coins, LogOut, User as UserIcon, Trophy, Home, Gamepad2, Volume2, VolumeX, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { isMuted, setMuted, sfx } from "@/lib/sound";

export function Header() {
  const { user, profile, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [muted, setMutedState] = useState(false);

  useEffect(() => { setMutedState(isMuted()); }, []);

  const toggleMute = () => {
    const v = !muted;
    setMuted(v); setMutedState(v);
    if (!v) sfx.click();
  };

  return (
    <header className="sticky top-0 z-50 glass border-b border-border/50">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 group" onClick={() => sfx.click()}>
          <div className="text-3xl animate-pulse-glow">🎰</div>
          <div>
            <div className="bg-gradient-neon bg-clip-text text-slate-50">
              LUCKY NOVA
            </div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground -mt-1">
              Social Casino
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" icon={<Home className="h-4 w-4" />}>Home</NavLink>
          <NavLink to="/games/slots" icon={<Gamepad2 className="h-4 w-4" />}>Games</NavLink>
          <NavLink to="/leaderboard" icon={<Trophy className="h-4 w-4" />}>Leaderboard</NavLink>
          {user && <NavLink to="/profile" icon={<UserIcon className="h-4 w-4" />}>Profile</NavLink>}
          {isAdmin && <NavLink to="/admin" icon={<Shield className="h-4 w-4" />}>Admin</NavLink>}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="p-2 rounded-md hover:bg-secondary/60 transition"
            aria-label="Toggle sound"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-neon-cyan" />}
          </button>

          {user && profile ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-gold text-background font-bold shadow-neon-pink">
                <Coins className="h-4 w-4" />
                <span className="tabular-nums">{profile.coins.toLocaleString()}</span>
              </div>
              <Link to="/profile" className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/60 hover:bg-secondary transition">
                <div className="h-6 w-6 rounded-full bg-gradient-neon flex items-center justify-center text-xs font-bold">
                  {profile.username[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium">{profile.username}</span>
              </Link>
              <button
                onClick={async () => { await signOut(); navigate({ to: "/" }); }}
                className="p-2 rounded-md hover:bg-destructive/20 transition"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 rounded-md text-sm font-medium hover:bg-secondary/60 transition">
                Sign In
              </Link>
              <Link to="/signup" className="px-4 py-2 rounded-md text-sm font-bold bg-gradient-neon text-background shadow-neon-pink hover:opacity-90 transition">
                Play Free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function NavLink({ to, icon, children }: { to: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      activeProps={{ className: "bg-secondary text-neon-cyan" }}
      className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition"
    >
      {icon}{children}
    </Link>
  );
}
