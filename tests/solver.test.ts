import { describe, expect, it } from "vitest";
import {
  solveCollectorHub,
  solveDirectPairwise,
  solveMinimumTransfers,
} from "../src/core/solver.ts";

function verifySettles(balances: Record<string, number>, transfers: ReturnType<typeof solveMinimumTransfers>["transfers"]) {
  const state: Record<string, number> = { ...balances };
  for (const t of transfers) {
    expect(t.amountCents).toBeGreaterThan(0);
    state[t.from] = (state[t.from] ?? 0) + t.amountCents;
    state[t.to] = (state[t.to] ?? 0) - t.amountCents;
  }
  for (const val of Object.values(state)) {
    expect(val).toBe(0);
  }
}

describe("solveMinimumTransfers", () => {
  it("returns 0 transfers when all balances are already settled", () => {
    const out = solveMinimumTransfers({ Alice: 0, Bob: 0, Charlie: 0 });
    expect(out.transfers).toEqual([]);
    expect(out.solverMode).toBe("exact");
  });

  it("cancels exact-opposite pairs optimally", () => {
    const balances = { A: 500, B: -500, C: 1200, D: -1200 };
    const out = solveMinimumTransfers(balances);
    expect(out.transfers).toHaveLength(2);
    expect(out.solverMode).toBe("exact");
    verifySettles(balances, out.transfers);
  });

  it("finds strictly fewer transfers than naive greedy matching via zero-sum subset DP", () => {
    // Subset 1: A(+10), B(-6), C(-4) -> 2 transfers
    // Subset 2: D(+8), E(+5), F(-13) -> 2 transfers
    // Total = 4 transfers optimal (greedy across all 6 matches F(-13) to A(+10) and E(+5), taking 5 transfers!).
    const balances = {
      A: 1000,
      B: -600,
      C: -400,
      D: 800,
      E: 500,
      F: -1300,
    };
    const out = solveMinimumTransfers(balances);
    expect(out.solverMode).toBe("exact");
    expect(out.transfers).toHaveLength(4);
    verifySettles(balances, out.transfers);
  });

  it("falls back to greedy solver when remaining non-zero balances exceed DP limit", () => {
    const balances: Record<string, number> = {};
    // Create 16 unique non-zero balances with no exact opposite pairs
    let sum = 0;
    for (let i = 1; i <= 15; i += 1) {
      const val = i * 100 + (i % 2 === 0 ? 17 : -31);
      balances[`P${i}`] = val;
      sum += val;
    }
    balances["P16"] = -sum;

    const out = solveMinimumTransfers(balances);
    expect(out.solverMode).toBe("greedy_fallback");
    expect(out.transfers.length).toBeLessThanOrEqual(15);
    verifySettles(balances, out.transfers);
  });
});

describe("solveDirectPairwise & solveCollectorHub", () => {
  it("nets only direct pairwise debts and settles to zero", () => {
    const balances = { Filipe: 7180, Vilaça: 1580, Julia: -2920, Marcia: -2920, Lira: -2920 };
    const pairwiseGross = {
      Filipe: { Vilaça: 900 },
      Vilaça: { Filipe: 2020 },
      Julia: { Filipe: 2020, Vilaça: 900 },
      Marcia: { Filipe: 2020, Vilaça: 900 },
      Lira: { Filipe: 2020, Vilaça: 900 },
    };

    const out = solveDirectPairwise(pairwiseGross, balances);
    expect(out.solverMode).toBe("direct_pairwise");
    expect(out.transfers).toHaveLength(7);
    expect(out.transfers).toContainEqual({ from: "Vilaça", to: "Filipe", amountCents: 1120 });
    verifySettles(balances, out.transfers);
  });

  it("routes all settlements through the chosen organizer in collector mode", () => {
    const balances = { Filipe: 7180, Vilaça: 1580, Julia: -2920, Marcia: -2920, Lira: -2920 };
    const out = solveCollectorHub(balances, "Filipe");
    expect(out.solverMode).toBe("collector_hub");
    expect(out.transfers).toEqual([
      { from: "Filipe", to: "Vilaça", amountCents: 1580 },
      { from: "Julia", to: "Filipe", amountCents: 2920 },
      { from: "Lira", to: "Filipe", amountCents: 2920 },
      { from: "Marcia", to: "Filipe", amountCents: 2920 },
    ]);
    verifySettles(balances, out.transfers);
  });
});
