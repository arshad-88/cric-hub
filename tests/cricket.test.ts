import { describe, expect, it } from "vitest";
import {
  aggregateBatterStats,
  aggregateBowlerStats,
  aggregatePartnerships,
  ballLabel,
  bowlerCredited,
  computeMatchResult,
  computeMvpScore,
  computeSuperOverResult,
  countWickets,
  dlsParScore,
  isBallFaced,
  isFreeHitNext,
  isLegalDelivery,
  matchWinnerTeamId,
  maxBowlerOvers,
  replayCrease,
  validateWicketExtra,
  type DeliveryLike,
} from "../src/convex/cricket";

const id = (s: string) => s as never;
function ball(partial: Partial<DeliveryLike>): DeliveryLike {
  const runsScored = partial.runsScored ?? 0;
  const extraRuns = partial.extraRuns ?? 0;
  return {
    overNumber: 1,
    ballNumber: 1,
    bowlerId: id("B1"),
    batsmanId: id("A1"),
    nonStrikerId: id("A2"),
    runsScored,
    extraType: "none",
    extraRuns,
    totalRuns: runsScored + extraRuns,
    isWicket: false,
    inningsId: id("inn1"),
    ...partial,
  } as DeliveryLike;
}

describe("labels", () => {
  it("4th ball of 10th over is 9.4, extras distinct", () => {
    expect(ballLabel(ball({ overNumber: 10, ballNumber: 4 }))).toBe("9.4");
    expect(ballLabel(ball({ overNumber: 10, ballNumber: 4, extraType: "wide" }))).toBe("9.4wd");
    expect(ballLabel(ball({ overNumber: 1, ballNumber: 1 }))).toBe("0.1");
  });
});

describe("extras over scenario", () => {
  const deliveries = [
    ball({ ballNumber: 1, runsScored: 1 }),
    ball({ ballNumber: 2, batsmanId: id("A2"), nonStrikerId: id("A1"), runsScored: 4 }),
    ball({ ballNumber: 3, batsmanId: id("A2"), extraType: "wide", extraRuns: 1 }),
    ball({ ballNumber: 3, batsmanId: id("A2"), extraType: "noball", extraRuns: 1, runsScored: 2 }),
    ball({ ballNumber: 3, batsmanId: id("A2"), runsScored: 6 }),
    ball({ ballNumber: 4, batsmanId: id("A2"), isWicket: true, wicketType: "Bowled", dismissedBatterId: id("A2"), newBatsmanId: id("A3") }),
    ball({ ballNumber: 5, batsmanId: id("A3"), nonStrikerId: id("A1"), extraType: "bye", extraRuns: 1 }),
    ball({ ballNumber: 6, batsmanId: id("A1"), nonStrikerId: id("A3"), runsScored: 0 }),
  ];
  it("total, wickets, legal balls", () => {
    expect(deliveries.reduce((s, d) => s + d.totalRuns, 0)).toBe(16);
    expect(countWickets(deliveries)).toBe(1);
    expect(deliveries.filter(isLegalDelivery)).toHaveLength(6);
  });
  it("bowler charged excludes bye; balls faced includes no-ball", () => {
    const bowlers = aggregateBowlerStats(deliveries);
    expect(bowlers.get(id("B1"))?.runs).toBe(15);
    const batters = aggregateBatterStats(deliveries);
    // A2 faced: 4, wide(no), noball+2, 6, bowled = 4 balls
    expect(batters.get(id("A2"))?.balls).toBe(4);
    expect(batters.get(id("A2"))?.runs).toBe(12);
  });
  it("partnership includes extras", () => {
    const parts = aggregatePartnerships(deliveries, id("A1"), id("A2"));
    expect(parts.list[0].runs).toBe(15); // includes wd + nb extras
  });
});

describe("wicket x extra matrix", () => {
  it("stumping off wide legal, bowled off no-ball illegal", () => {
    expect(validateWicketExtra("Stumped", "wide", false)).toBeNull();
    expect(validateWicketExtra("Bowled", "noball", false)).not.toBeNull();
    expect(validateWicketExtra("Caught", "wide", false)).not.toBeNull();
    expect(validateWicketExtra("Run out", "noball", true)).toBeNull();
    expect(validateWicketExtra("Bowled", "none", true)).not.toBeNull();
  });
  it("stumping off wide: bowler credited, not legal, no ball faced", () => {
    const d = ball({ extraType: "wide", extraRuns: 1, isWicket: true, wicketType: "Stumped", dismissedBatterId: id("A1"), fielderId: id("B2"), newBatsmanId: id("A3") });
    expect(bowlerCredited(d)).toBe(true);
    expect(isLegalDelivery(d)).toBe(false);
    expect(isBallFaced(d)).toBe(false);
  });
});

describe("free hit", () => {
  it("survives a wide, ends after legal ball", () => {
    expect(isFreeHitNext([ball({ extraType: "noball", extraRuns: 1 })])).toBe(true);
    expect(isFreeHitNext([ball({ extraType: "noball", extraRuns: 1 }), ball({ extraType: "wide", extraRuns: 1 })])).toBe(true);
    expect(isFreeHitNext([ball({ extraType: "noball", extraRuns: 1 }), ball({ runsScored: 1 })])).toBe(false);
  });
});

describe("retired hurt + crease events", () => {
  it("no wicket, no ball; return survives replay via crease event", () => {
    const deliveries = [
      ball({ ballNumber: 1, runsScored: 1 }),
      ball({ ballNumber: 2, batsmanId: id("A2"), nonStrikerId: id("A1"), isRetirement: true, wicketType: "Retired hurt", dismissedBatterId: id("A2"), newBatsmanId: id("A3") }),
      ball({ ballNumber: 2, batsmanId: id("A3"), nonStrikerId: id("A1"), runsScored: 0 }),
    ];
    expect(countWickets(deliveries)).toBe(0);
    expect(deliveries.filter(isLegalDelivery)).toHaveLength(2);
    const crease = replayCrease(deliveries, id("A1"), id("A2"), [
      { afterCount: 3, strikerId: id("A2"), nonStrikerId: id("A1") },
    ]);
    expect(crease.strikerId).toBe("A2");
  });
  it("run-out with 1 completed: replacement at dismissed end", () => {
    const deliveries = [
      ball({ ballNumber: 1, runsScored: 1, isWicket: true, wicketType: "Run out", dismissedBatterId: id("A1"), newBatsmanId: id("A3") }),
    ];
    const crease = replayCrease(deliveries, id("A1"), id("A2"));
    // crossed once: A2 striker, new batter A3 at non-striker end
    expect(crease.strikerId).toBe("A2");
    expect(crease.nonStrikerId).toBe("A3");
  });
  it("over-end swap", () => {
    const deliveries = Array.from({ length: 6 }, (_, i) =>
      ball({ ballNumber: i + 1, runsScored: 0 }),
    );
    deliveries.push(ball({ overNumber: 2, ballNumber: 1, batsmanId: id("A2"), nonStrikerId: id("A1"), runsScored: 0 }));
    const crease = replayCrease(deliveries, id("A1"), id("A2"));
    expect(crease.strikerId).toBe("A2");
  });
});

describe("result / DLS", () => {
  const in1 = { battingTeamId: id("TA"), totalRuns: 150, wickets: 8, ballsBowled: 120 };
  it("DLS tie at target-1, margin from target", () => {
    const tie = { battingTeamId: id("TB"), totalRuns: 99, wickets: 5, ballsBowled: 60, target: 100 };
    expect(matchWinnerTeamId(in1, tie)).toBeNull();
    expect(computeMatchResult({ batting1: "A", batting2: "B" }, in1, tie)).toBe("Match tied");
    const loss = { ...tie, totalRuns: 90 };
    expect(computeMatchResult({ batting1: "A", batting2: "B" }, in1, loss)).toBe("A won by 9 runs");
  });
  it("par normalised for 10-over format and all-out", () => {
    const par = dlsParScore(
      { totalRuns: 100, ballsBowled: 60, wickets: 10 },
      { ballsBowled: 30, wickets: 0 },
      10,
    );
    expect(par).not.toBeNull();
    expect(par!).toBeGreaterThan(30);
    expect(par!).toBeLessThan(80);
  });
  it("super over boundary count-back text", () => {
    expect(computeSuperOverResult({ batting3: "A", batting4: "B" },
      { totalRuns: 12, wickets: 1, boundaries: 1 },
      { totalRuns: 12, wickets: 0, boundaries: 2 })).toContain("B won the Super Over on boundary");
  });
});

describe("stats traps", () => {
  it("dismissals counted per event (avg 50 from 300/6)", () => {
    const deliveries: DeliveryLike[] = [];
    for (let i = 0; i < 6; i++) {
      deliveries.push(ball({ inningsId: id(`inn${i}`), runsScored: 50, isWicket: true, wicketType: "Bowled", dismissedBatterId: id("A1"), newBatsmanId: id("A3") }));
    }
    const agg = aggregateBatterStats(deliveries).get(id("A1"))!;
    expect(agg.dismissals).toBe(6);
    expect(agg.runs / agg.dismissals).toBe(50);
  });
  it("maidens keyed by innings+over; byes do not break maiden", () => {
    const mk = (inn: string) => Array.from({ length: 6 }, (_, i) =>
      ball({ inningsId: id(inn), ballNumber: i + 1, ...(i === 0 ? { extraType: "bye" as const, extraRuns: 1 } : {}) }));
    const agg = aggregateBowlerStats([...mk("i1"), ...mk("i2")]).get(id("B1"))!;
    expect(agg.maidens).toBe(2);
    expect(agg.runs).toBe(0);
  });
  it("MVP cameo ranks below fifty and 4-for", () => {
    const base = { runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, runsConceded: 0, ballsBowled: 0, maidens: 0, catches: 0, runOuts: 0, stumpings: 0, teamWon: false };
    const cameo = computeMvpScore({ ...base, runs: 6, balls: 1, sixes: 1, ballsBowled: 1 });
    const fifty = computeMvpScore({ ...base, runs: 50, balls: 30, fours: 6, sixes: 1 });
    const fourFor = computeMvpScore({ ...base, wickets: 4, ballsBowled: 24, runsConceded: 20 });
    expect(cameo).toBeLessThan(fifty);
    expect(cameo).toBeLessThan(fourFor);
  });
  it("bowler cap ceil(overs/5)", () => {
    expect(maxBowlerOvers(20)).toBe(4);
    expect(maxBowlerOvers(10)).toBe(2);
    expect(maxBowlerOvers(10, 3)).toBe(3);
  });
});
