import { describe, expect, it } from "vitest";
import { calculateSplit } from "../src/core/calculator.ts";
import { createExampleSplit } from "../src/core/stateCodec.ts";
import type { SplitInput } from "../src/core/types.ts";

describe("calculateSplit", () => {
  it("computes general shared expenses accurately", () => {
    const input: SplitInput = {
      currency: "$",
      participants: ["Alice", "Bob", "Charlie"],
      expenses: [
        {
          id: "e1",
          kind: "general",
          title: "Dinner",
          paidBy: "Alice",
          amountCents: 1000,
          splitAmong: ["Alice", "Bob", "Charlie"],
        },
      ],
    };

    const result = calculateSplit(input);
    expect(result.totalSpentCents).toBe(1000);

    const byName = Object.fromEntries(result.summaries.map((s) => [s.name, s]));
    expect(byName.Alice?.totalPaidCents).toBe(1000);
    expect(byName.Alice?.totalConsumedCents).toBe(334);
    expect(byName.Alice?.netBalanceCents).toBe(666);
    expect(byName.Bob?.netBalanceCents).toBe(-333);
    expect(byName.Charlie?.netBalanceCents).toBe(-333);

    expect(result.transfers).toEqual([
      { from: "Bob", to: "Alice", amountCents: 333 },
      { from: "Charlie", to: "Alice", amountCents: 333 },
    ]);
  });

  it("computes itemized receipts with unit prices and quantities", () => {
    const input: SplitInput = {
      currency: "€",
      participants: ["Alice", "Bob", "Charlie"],
      expenses: [
        {
          id: "r1",
          kind: "itemized",
          title: "Pub Night",
          paidBy: "Bob",
          items: [
            {
              id: "i1",
              name: "Pint",
              pricingMode: "unit",
              unitPriceCents: 600,
              amountCents: 1800,
              shares: { Alice: 1, Bob: 2 },
            },
            {
              id: "i2",
              name: "Fries",
              pricingMode: "total",
              unitPriceCents: 0,
              amountCents: 900,
              shares: { Alice: 1, Bob: 1, Charlie: 1 },
            },
          ],
        },
      ],
    };

    const result = calculateSplit(input);
    expect(result.totalSpentCents).toBe(2700);
    const byName = Object.fromEntries(result.summaries.map((s) => [s.name, s]));

    // Alice: 600 (1 pint) + 300 (fries) = 900
    expect(byName.Alice?.totalConsumedCents).toBe(900);
    expect(byName.Alice?.breakdown).toHaveLength(2);
    // Bob: 1200 (2 pints) + 300 (fries) = 1500; paid 2700 -> net +1200
    expect(byName.Bob?.totalConsumedCents).toBe(1500);
    expect(byName.Bob?.netBalanceCents).toBe(1200);
    // Charlie: 300 (fries)
    expect(byName.Charlie?.totalConsumedCents).toBe(300);

    expect(result.transfers).toEqual([
      { from: "Alice", to: "Bob", amountCents: 900 },
      { from: "Charlie", to: "Bob", amountCents: 300 },
    ]);
  });

  it("maintains zero-sum balance invariant on the built-in example split", () => {
    const result = calculateSplit(createExampleSplit());
    const netSum = result.summaries.reduce((acc, s) => acc + s.netBalanceCents, 0);
    const paidSum = result.summaries.reduce((acc, s) => acc + s.totalPaidCents, 0);
    const consumedSum = result.summaries.reduce((acc, s) => acc + s.totalConsumedCents, 0);

    expect(netSum).toBe(0);
    expect(paidSum).toBe(result.totalSpentCents);
    expect(consumedSum).toBe(result.totalSpentCents);
  });

  it("throws descriptive errors on invalid inputs", () => {
    expect(() =>
      calculateSplit({ currency: "$", participants: [], expenses: [] }),
    ).toThrow();
    expect(() =>
      calculateSplit({ currency: "$", participants: ["Alice", "Alice"], expenses: [] }),
    ).toThrow();
    expect(() =>
      calculateSplit({
        currency: "$",
        participants: ["Alice"],
        expenses: [
          {
            id: "bad",
            kind: "general",
            title: "Ghost payer",
            paidBy: "Bob",
            amountCents: 500,
            splitAmong: ["Alice"],
          },
        ],
      }),
    ).toThrow(/unknown payer/i);
  });

  it("supports simple, minimal, and collector modes on the 5-person Comida + Bebidas case", () => {
    const base: SplitInput = {
      currency: "€",
      participants: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
      expenses: [
        {
          id: "e1",
          kind: "general",
          title: "Comida",
          paidBy: "Filipe",
          amountCents: 10100,
          splitAmong: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
        },
        {
          id: "e2",
          kind: "general",
          title: "Bebidas",
          paidBy: "Vilaça",
          amountCents: 4500,
          splitAmong: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
        },
      ],
    };

    const simple = calculateSplit({ ...base, settlementMode: "simple" });
    expect(simple.settlementMode).toBe("simple");
    expect(simple.transfers).toHaveLength(7);
    expect(simple.transfers).toContainEqual({ from: "Vilaça", to: "Filipe", amountCents: 1120 });

    const minimal = calculateSplit({ ...base, settlementMode: "minimal" });
    expect(minimal.settlementMode).toBe("minimal");
    expect(minimal.transfers).toHaveLength(4);
    expect(minimal.transfers).toContainEqual({ from: "Marcia", to: "Vilaça", amountCents: 1580 });

    const collector = calculateSplit({
      ...base,
      settlementMode: "collector",
      collectorName: "Filipe",
    });
    expect(collector.settlementMode).toBe("collector");
    expect(collector.collectorName).toBe("Filipe");
    expect(collector.transfers).toEqual([
      { from: "Filipe", to: "Vilaça", amountCents: 1580 },
      { from: "Julia", to: "Filipe", amountCents: 2920 },
      { from: "Lira", to: "Filipe", amountCents: 2920 },
      { from: "Marcia", to: "Filipe", amountCents: 2920 },
    ]);
  });
});
