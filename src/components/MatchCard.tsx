import { StatusPill, TeamMark } from "@/components/swiss";
import { formatDate, formatTime, type MatchRow, type TeamLite } from "@/lib/format";
import { Link } from "react-router";
import { Calendar, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

function TeamRow({ team, score, winner, dimmed }: { team?: TeamLite | null; score?: string; winner?: boolean; dimmed?: boolean }) {
  if (!team) return null;
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <TeamMark shortCode={team.shortCode} color={team.color} />
      <span className={cn("min-w-0 flex-1 truncate text-sm", winner ? "font-extrabold text-foreground" : dimmed ? "font-medium text-muted-foreground" : "font-bold text-foreground")}>
        {team.name}
      </span>
      {score && <span className={cn("score-nums text-sm", winner ? "font-extrabold text-foreground" : "font-bold text-muted-foreground")}>{score}</span>}
    </div>
  );
}

export function MatchCard({ match }: { match: MatchRow }) {
  const live = match.status === "LIVE";
  const winnerId = match.winnerTeamId ?? null;
  return (
    <Link
      to={`/matches/${match.id}`}
      className={cn(
        "group block rounded-2xl border border-border bg-card shadow-sm transition-all hover:border-[#22c55e]/70 hover:shadow-md",
        live && "border-l-4 border-l-[#b91c1c]",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
        <span className="micro-label text-muted-foreground">
          {match.stage ?? "Match"} · {formatDate(match.startTime)}
          {match.staleLive && <span className="ml-2 text-[#facc15]">· started {formatDate(match.startTime)} — may be stale</span>}
        </span>
        <StatusPill status={match.status} />
      </div>
      <div className="px-4 py-2">
        <TeamRow team={match.teamA} score={match.teamA ? match.teamScores?.[match.teamA._id] : undefined} winner={!!winnerId && winnerId === match.teamA?._id} dimmed={!!winnerId && winnerId !== match.teamA?._id} />
        <TeamRow team={match.teamB} score={match.teamB ? match.teamScores?.[match.teamB._id] : undefined} winner={!!winnerId && winnerId === match.teamB?._id} dimmed={!!winnerId && winnerId !== match.teamB?._id} />
      </div>
      <div className="border-t border-border px-4 py-2.5">
        {match.result ? (
          <p className="truncate text-xs font-bold text-[#22c55e]">{match.result}</p>
        ) : live && match.inningsSummary ? (
          <p className="score-nums truncate text-xs font-bold text-muted-foreground">{match.inningsSummary}</p>
        ) : (
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Calendar className="size-3.5" />
            {formatDate(match.startTime)} · {formatTime(match.startTime)}
            {match.venue && (<><span aria-hidden>|</span><MapPin className="size-3.5" />{match.venue}</>)}
          </p>
        )}
      </div>
    </Link>
  );
}
