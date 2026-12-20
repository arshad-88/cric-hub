/* eslint-disable react-refresh/only-export-components */
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { NotificationAlerts } from "@/components/NotificationAlerts";
import { SoundEngine } from "@/hooks/use-sound";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router";
import "./index.css";
import { initNative } from "@/lib/native";

void initNative();

// Lazy load route components for better code splitting
const Landing = lazy(() => import("./pages/Landing.tsx"));
const AuthPage = lazy(() => import("./pages/Auth.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Scorer = lazy(() => import("./pages/Scorer.tsx"));
const Matches = lazy(() => import("./pages/Matches.tsx"));
const MatchDetail = lazy(() => import("./pages/MatchDetail.tsx"));
const Leaderboard = lazy(() => import("./pages/Leaderboard.tsx"));
const Teams = lazy(() => import("./pages/Teams.tsx"));
const TeamDetail = lazy(() => import("./pages/TeamDetail.tsx"));
const PlayerProfile = lazy(() => import("./pages/PlayerProfile.tsx"));
const Tournaments = lazy(() => import("./pages/Tournaments.tsx"));
const Auction = lazy(() => import("./pages/Auction.tsx"));
const AuctionRoom = lazy(() => import("./pages/AuctionRoom.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const PrivacyPage = lazy(() => import("./pages/Legal.tsx").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("./pages/Legal.tsx").then((m) => ({ default: m.TermsPage })));

/** Legacy /admin/scorer/:matchId → /scorer/:matchId (scoring lives with the match now). */
function OldAdminScorerRedirect() {
  const { matchId } = useParams<{ matchId: string }>();
  return <Navigate to={`/scorer/${matchId ?? ""}`} replace />;
}

// Simple loading fallback for route transitions
function RouteLoading() {
  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-card" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="h-40 animate-pulse rounded-2xl bg-card" />
        <div className="h-40 animate-pulse rounded-2xl bg-card" />
      </div>
      <div className="mt-4 h-64 animate-pulse rounded-2xl bg-card" />
    </div>
  );
}

/** Optional watcher boundary — NotificationAlerts is a nice-to-have; if it ever
 *  throws (e.g. a hook-context issue) the app must keep running. */
class AlertsBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.warn("[NotificationAlerts] Disabled after error:", err.message);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/** Hard guard so runtime errors never leave the preview as a blank page. */
class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string; stack: string }
> {
  state = { hasError: false, message: "", stack: "" };
  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Unknown runtime error",
      stack: error.stack || "",
    };
  }
  componentDidCatch(err: Error) {
    console.error("[WebContainer preview] Root crash:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-lg text-center">
            <p className="text-sm font-semibold">Something went wrong</p>
            <p className="mt-2 text-xs text-muted-foreground break-words">
              {this.state.message}
            </p>
            {this.state.stack && (
              <pre className="mt-3 text-left text-[10px] leading-4 text-muted-foreground/80 max-h-40 overflow-auto rounded border border-border/60 p-2">
                {this.state.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);



const TITLES: Record<string, string> = {
  "/": "CricPulse — Live Community Cricket",
  "/matches": "Matches · CricPulse",
  "/leaderboard": "Leaderboard · CricPulse",
  "/teams": "Teams · CricPulse",
  "/tournaments": "Tournaments · CricPulse",
  "/dashboard": "My Hub · CricPulse",
  "/auction": "Auction Rooms · CricPulse",
  "/auth": "Sign in · CricPulse",
  "/privacy": "Privacy Policy · CricPulse",
  "/terms": "Terms of Use · CricPulse",
};

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const base = "/" + (location.pathname.split("/")[1] ?? "");
    document.title =
      TITLES[location.pathname] ??
      (location.pathname.startsWith("/matches/")
        ? "Match Centre · CricPulse"
        : location.pathname.startsWith("/scorer/")
          ? "Scorer · CricPulse"
          : TITLES[base] ?? "CricPulse — Live Community Cricket");
  }, [location.pathname]);
  return null;
}


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ConvexAuthProvider client={convex}>
        <BrowserRouter>
          <RouteEffects />
          <AlertsBoundary>
            <NotificationAlerts />
            <SoundEngine />
          </AlertsBoundary>
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/dashboard" />}
              />
              <Route path="/matches" element={<Matches />} />
              <Route path="/matches/:id" element={<MatchDetail />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/teams/:id" element={<TeamDetail />} />
              <Route path="/players/:id" element={<PlayerProfile />} />
              <Route path="/tournaments" element={<Tournaments />} />
              {/* signed-in hub — create + manage your own tournaments */}
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              {/* signed-in scorer — organizers only (enforced server-side) */}
              <Route
                path="/scorer/:matchId"
                element={
                  <RequireAuth>
                    <Scorer />
                  </RequireAuth>
                }
              />
              {/* signed-in auction house — create/join auction rooms */}
              <Route
                path="/auction"
                element={
                  <RequireAuth>
                    <Auction />
                  </RequireAuth>
                }
              />
              <Route
                path="/auction/:id"
                element={
                  <RequireAuth>
                    <AuctionRoom />
                  </RequireAuth>
                }
              />
              {/* legacy redirects */}
              <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/admin/scorer/:matchId"
                element={<OldAdminScorerRedirect />}
              />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster />
      </ConvexAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
