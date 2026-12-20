import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { BallChip, MicroLabel } from "@/components/swiss";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";
import { useSoundEnabled } from "@/hooks/use-sound";
import { formatOvers } from "@/lib/format";
import { BarChart3, Home, LogIn, Plus, Trophy, User, Volleyball, Volume2, VolumeX } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";

// ---- live ticker (LED departure-board marquee) -----------------------------

export function LiveTicker() {
  const liveMatches = useQuery(api.matches.list, { status: "LIVE" });
  const liveMatch = liveMatches?.[0];
  const scorecard = useQuery(
    api.scorecard.get,
    liveMatch ? { matchId: liveMatch.id as Id<"matches"> } : "skip",
  );

  const items: string[] = [];
  if (scorecard) {
    for (const inn of scorecard.innings) {
      items.push(
        `${inn.battingTeam.shortCode} ${inn.totalRuns}/${inn.wickets} (${formatOvers(inn.ballsBowled)})`,
      );
    }
    const latest = scorecard.currentInnings?.commentary[0];
    if (latest) items.push(latest.text);
    if (scorecard.match.streamUrl) items.push("LIVE STREAM: ON AIR");
  }

  if (items.length === 0) return null;

  const loop = [...items, ...items];
  return (
    <div className="overflow-hidden border-b border-border bg-[#b91c1c] text-white">
      <div className="ticker-track py-1.5">
        {loop.map((item, i) => (
          <span key={i} aria-hidden={i >= items.length} className="flex shrink-0 items-center gap-3 px-4">
            <span className="size-1.5 rounded-full bg-white/70" aria-hidden />
            <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-widest">
              {item}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ---- header ----------------------------------------------------------------

const NAV = [
  { to: "/matches", label: "Matches" },
  { to: "/tournaments", label: "Tournaments" },
  { to: "/leaderboard", label: "Points & Stats" },
  { to: "/teams", label: "Teams" },
  { to: "/auction", label: "Auction" },
];

export function SiteHeader() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-panel/95 backdrop-blur">
      <div className="h-0.5 bg-gradient-to-r from-[#22c55e] via-[#facc15] to-[#22d3ee]" aria-hidden />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="group flex items-center gap-2.5">
          <img src="/icon-192.png" alt="" className="size-9 rounded-[10px]" />
          <span className="text-lg font-black uppercase leading-none tracking-tight text-white sm:text-xl">
            Cric<span className="text-[#22c55e] led-green">Pulse</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => cn("micro-label border-b-2 pb-1 transition-colors hover:text-white", isActive ? "border-[#22c55e] text-white" : "border-transparent text-slate-400")}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <span className="hidden min-[420px]:inline-flex"><SoundToggle /></span>
          <NotificationBell />
          {isLoading ? <span className="h-9 w-16 animate-pulse rounded-lg bg-card sm:w-24" aria-hidden /> :
            (isAuthenticated ? (
              <>
                <span className="micro-label hidden max-w-36 truncate text-slate-500 md:inline">
                  {user?.name ?? "Signed in"}
                </span>
                <Link
                  to="/dashboard"
                  className="hidden items-center gap-1.5 bg-[#22c55e] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#052e16] transition-colors hover:bg-[#facc15] hover:text-[#422006] sm:inline-flex"
                >
                  <Plus className="size-3.5" />
                  My Hub
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/auth")}
                  className="inline-flex items-center gap-1.5 border border-border bg-card px-2 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-300 transition-colors hover:border-[#22c55e] hover:text-white sm:px-3"
                >
                  <LogIn className="size-3.5" />
                  <span className="hidden sm:inline">Sign in</span>
                </button>
                <Link
                  to="/auth"
                  className="hidden items-center gap-1.5 bg-[#22c55e] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#052e16] transition-colors hover:bg-[#facc15] hover:text-[#422006] sm:inline-flex"
                >
                  <Plus className="size-3.5" />
                  Start a tournament
                </Link>
              </>
            ))}
        </div>
      </div>


      <LiveTicker />
    </header>
  );
}

/** Mute/unmute toggle for match sound effects. */
function SoundToggle() {
  const { enabled, toggle } = useSoundEnabled();
  return (
    <button
      type="button"
      onClick={toggle}
      title={enabled ? "Mute match sounds" : "Unmute match sounds"}
      aria-label={enabled ? "Mute match sounds" : "Unmute match sounds"}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full border transition-colors",
        enabled
          ? "border-border bg-card text-slate-300 hover:border-[#22c55e] hover:text-[#22c55e]"
          : "border-border bg-card text-slate-600 hover:border-[#ef4444] hover:text-[#ef4444]",
      )}
    >
      {enabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
    </button>
  );
}

// ---- footer ----------------------------------------------------------------

export function MobileBottomNav() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (location.pathname.startsWith("/scorer/") || location.pathname.startsWith("/auction/")) return null;
  const items = [
    { to: "/", label: "Home", icon: Home, end: true },
    { to: "/matches", label: "Matches", icon: Volleyball, end: false },
    { to: "/tournaments", label: "Leagues", icon: Trophy, end: false },
    { to: "/leaderboard", label: "Stats", icon: BarChart3, end: false },
    { to: isAuthenticated ? "/dashboard" : "/auth", label: "My Hub", icon: User, end: false },
  ];
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-5">
        {items.map((item) => (
          <NavLink key={item.label} to={item.to} end={item.end}
            className={({ isActive }) => cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-bold", isActive ? "text-[#22c55e]" : "text-slate-400")}>
            <item.icon className="size-5" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <>
    <MobileBottomNav />
    <footer className="mt-16 border-t border-border bg-panel">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <img src="/icon-192.png" alt="" className="size-8 rounded-lg" />
            <span className="text-base font-black uppercase tracking-tight text-white">
              Cric<span className="text-[#22c55e]">Pulse</span>
            </span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-500">
            The community cricket broadcast platform — every league, scored
            ball by ball and streamed live to every phone in the crowd.
          </p>
        </div>
        <div>
          <MicroLabel className="text-slate-500">Spectators</MicroLabel>
          <ul className="mt-3 space-y-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/matches">Live scores</Link></li>
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/tournaments">Tournaments</Link></li>
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/leaderboard">Points &amp; caps</Link></li>
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/teams">Teams &amp; squads</Link></li>
          </ul>
        </div>
        <div>
          <MicroLabel className="text-slate-500">Organizers</MicroLabel>
          <ul className="mt-3 space-y-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/auth">Sign in with your Gmail</Link></li>
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/dashboard">Start a tournament</Link></li>
            <li><Link className="transition-colors hover:text-[#22c55e]" to="/tournaments">Find a league to score</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-600">
          <span>© 2026 CricPulse · <Link className="hover:text-[#22c55e]" to="/privacy">Privacy</Link> · <Link className="hover:text-[#22c55e]" to="/terms">Terms</Link></span>
          <span className="flex items-center gap-1.5">
            <BallChip symbol="6" kind="boundary" size="sm" />
            Community cricket. Broadcast live.
          </span>
        </div>
      </div>
      <div className="h-16 md:hidden" aria-hidden />
    </footer>
    </>
  );
}
