// ---------------------------------------------------------------------------
// career.ts — career stats across ALL tournaments, keyed by phone number.
//
// A player can appear in many tournament rosters (one `players` doc per team).
// Because every roster entry stores the same canonical phone number, we can
// aggregate deliveries across all of those docs to build a true career line:
// runs, balls, fours/sixes, wickets, matches, innings — and a "recent form"
// slice (last N completed matches) used by the auction's best-squad logic.
//
// The exported `*FromDeliveries` helpers are pure aggregators that operate on
// an already-loaded deliveries snapshot, so hot paths (like building a custom
// auction pool) can fetch the table once and reuse it for every player instead
// of scanning `deliveries` once per player.
// ---------------------------------------------------------------------------

import type { Id } from "./_generated/dataModel";
import { bowlerCredited, bowlerRunsConceded, isBallFaced, isDismissal, isLegalDelivery } from "./cricket";
import type { Ctx } from "./helpers";

export interface CareerLine {
  matches: number;
  innings: number;
  dismissals: number;
  maidens: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  wickets: number;
  ballsBowled: number;
  runsConceded: number;
}

/** Empty line used before any data exists. */
export const emptyCareer = (): CareerLine => ({
  matches: 0,
  innings: 0,
  dismissals: 0,
  maidens: 0,
  runs: 0,
  balls: 0,
  fours: 0,
  sixes: 0,
  wickets: 0,
  ballsBowled: 0,
  runsConceded: 0,
});

/** Minimal deliveries shape the aggregators need (matches the table). */
export type DeliveriesRow = {
  matchId: Id<"matches">;
  inningsId: Id<"innings">;
  batsmanId: Id<"players">;
  bowlerId: Id<"players">;
  overNumber: number;
  ballNumber: number;
  runsScored: number;
  extraType: "none" | "wide" | "noball" | "bye" | "legbye";
  extraRuns: number;
  totalRuns: number;
  isWicket: boolean;
  wicketType?: string;
  dismissedBatterId?: Id<"players">;
  isRetirement?: boolean;
  _creationTime: number;
};

function aggregateRows(
  rows: DeliveriesRow[],
  ids: Set<string>,
): CareerLine {
  const out = emptyCareer();
  const matches = new Set<string>();
  const innings = new Set<string>();
  for (const d of rows) {
    // Only deliveries this player was involved in count toward their match /
    // innings totals — otherwise every player would inherit the whole
    // database's match count from the shared snapshot.
    const isBatter = ids.has(d.batsmanId);
    const isBowler = ids.has(d.bowlerId);
    if (!isBatter && !isBowler) continue;
    matches.add(d.matchId);
    if (isBatter) innings.add(d.inningsId);
    if (isBatter) {
      if (isBallFaced(d as never)) out.balls += 1;
      out.runs += d.runsScored;
      if (d.runsScored === 4) out.fours += 1;
      if (d.runsScored === 6) out.sixes += 1;
    }
    if (isBowler) {
      if (isLegalDelivery(d as never)) out.ballsBowled += 1;
      out.runsConceded += bowlerRunsConceded(d as never);
      if (bowlerCredited(d as never)) out.wickets += 1;
    }
    if (d.dismissedBatterId && ids.has(d.dismissedBatterId) && isDismissal(d as never)) out.dismissals += 1;
  }
  const overMap = new Map<string,{balls:number;runs:number}>();
  for (const d of rows) {
    if (!ids.has(d.bowlerId)) continue;
    const k = `${d.inningsId}:${d.overNumber}`;
    const o = overMap.get(k) ?? {balls:0,runs:0};
    if (isLegalDelivery(d as never)) o.balls += 1;
    o.runs += bowlerRunsConceded(d as never);
    overMap.set(k,o);
  }
  out.maidens = [...overMap.values()].filter((o)=>o.balls===6&&o.runs===0).length;
  out.matches = matches.size;
  out.innings = innings.size;
  return out;
}

/** Full career line from an already-loaded deliveries snapshot. */
export function careerFromDeliveries(
  rows: readonly DeliveriesRow[],
  ids: Set<string>,
): CareerLine {
  return aggregateRows(rows as DeliveriesRow[], ids);
}

/** Recent-form line (last `recentMatches` matches) from a loaded snapshot. */
export function formFromDeliveries(
  rows: readonly DeliveriesRow[],
  ids: Set<string>,
  recentMatches = 3,
): CareerLine {
  const sorted = [...rows].sort((a, b) => b._creationTime - a._creationTime);
  const seenMatches = new Set<string>();
  const mine: DeliveriesRow[] = [];
  for (const d of sorted) {
    if (!ids.has(d.batsmanId) && !ids.has(d.bowlerId)) continue;
    if (!seenMatches.has(d.matchId)) {
      if (seenMatches.size >= recentMatches) break;
      seenMatches.add(d.matchId);
    }
    mine.push(d);
  }
  return aggregateRows(mine, ids);
}


/** Deliveries involving these players, via by_batsman/by_bowler indexes. */
async function deliveriesForPlayers(ctx: Ctx, playerDocs: { _id: Id<"players"> }[]) {
  const byId = new Map<string, unknown>();
  for (const doc of playerDocs) {
    const [batting, bowling] = await Promise.all([
      ctx.db.query("deliveries").withIndex("by_batsman", (q) => q.eq("batsmanId", doc._id)).collect(),
      ctx.db.query("deliveries").withIndex("by_bowler", (q) => q.eq("bowlerId", doc._id)).collect(),
    ]);
    for (const d of [...batting, ...bowling]) byId.set(String(d._id), d);
  }
  return [...byId.values()];
}

/** Full career line across every tournament the player docs appear in. */
export async function careerForPlayerDocs(
  ctx: Ctx,
  playerDocs: { _id: Id<"players"> }[],
): Promise<CareerLine> {
  if (playerDocs.length === 0) return emptyCareer();
  const ids = new Set(playerDocs.map((p) => String(p._id)));
  const deliveries = await deliveriesForPlayers(ctx, playerDocs);
  return careerFromDeliveries(deliveries as never, ids);
}

/** Recent-form line: the last `recentMatches` matches with data, newest first. */
export async function formForPlayerDocs(
  ctx: Ctx,
  playerDocs: { _id: Id<"players"> }[],
  recentMatches = 3,
): Promise<CareerLine> {
  if (playerDocs.length === 0) return emptyCareer();
  const ids = new Set(playerDocs.map((p) => String(p._id)));
  const deliveries = await deliveriesForPlayers(ctx, playerDocs);
  return formFromDeliveries(deliveries as never, ids, recentMatches);
}

/**
 * All player docs across all tournaments that carry this canonical phone
 * number (used by phone-based identity lookups).
 */
export async function playerDocsByPhone(
  ctx: Ctx,
  phone: string,
): Promise<{ _id: Id<"players">; teamId: Id<"teams">; name: string }[]> {
  const players = await ctx.db.query("players").withIndex("by_phone",(q)=>q.eq("phone",phone)).collect();
  return players
    .map((p) => ({ _id: p._id, teamId: p.teamId, name: p.name }));
}

/** Distinct tournament ids a phone-linked player has appeared in. */
export async function tournamentIdsForPlayerDocs(
  ctx: Ctx,
  playerDocs: { teamId: Id<"teams"> }[],
): Promise<string[]> {
  const ids = new Set<string>();
  for (const teamId of new Set(playerDocs.map((p) => p.teamId))) {
    const t = await ctx.db.get(teamId);
    if (t) ids.add(String(t.tournamentId));
  }
  return [...ids];
}

/** Shared: map playerIds → aggregate per-phone group across all tournaments. */
export async function careerPerPlayerId(
  ctx: Ctx,
): Promise<Map<string, CareerLine>> {
  const deliveries = await ctx.db.query("deliveries").collect();
  const map = new Map<string, CareerLine>();
  const matches = new Map<string, Set<string>>();
  const innings = new Map<string, Set<string>>();
  for (const d of deliveries) {
    for (const pid of [d.batsmanId, d.bowlerId]) {
      let line = map.get(pid);
      if (!line) {
        line = emptyCareer();
        map.set(pid, line);
        matches.set(pid, new Set());
        innings.set(pid, new Set());
      }
      matches.get(pid)!.add(d.matchId);
      if (pid === d.batsmanId) innings.get(pid)!.add(d.inningsId);
    }
    const bLine = map.get(d.batsmanId);
    if (bLine) {
      if (isBallFaced(d)) bLine.balls += 1;
      bLine.runs += d.runsScored;
      if (d.runsScored === 4) bLine.fours += 1;
      if (d.runsScored === 6) bLine.sixes += 1;
    }
    const wLine = map.get(d.bowlerId);
    if (wLine) {
      if (isLegalDelivery(d)) wLine.ballsBowled += 1;
      wLine.runsConceded += bowlerRunsConceded(d);
      if (bowlerCredited(d)) wLine.wickets += 1;
    }
    if (d.dismissedBatterId && isDismissal(d)) {
      const dl = map.get(d.dismissedBatterId);
      if (dl) dl.dismissals += 1;
    }
  }
  for (const [pid, line] of map) {
    line.matches = matches.get(pid)?.size ?? 0;
    line.innings = innings.get(pid)?.size ?? 0;
  }
  return map;
}
