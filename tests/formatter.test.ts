import { describe, expect, it } from "vitest";
import { calculateSplit } from "../src/core/calculator.ts";
import { formatShareableSummary } from "../src/core/formatter.ts";
import { createExampleSplit } from "../src/core/stateCodec.ts";

describe("formatShareableSummary", () => {
  it("formats transfers and per-person breakdown with optional item details", () => {
    const result = calculateSplit(createExampleSplit());

    const compact = formatShareableSummary({
      currency: result.currency,
      totalSpentCents: result.totalSpentCents,
      transfers: result.transfers,
      summaries: result.summaries,
      includeBreakdown: false,
    });
    expect(compact).toContain("easy-split Summary");
    expect(compact).toContain("Transfers");
    expect(compact).not.toContain("Weekend Cabin");

    const detailed = formatShareableSummary({
      currency: result.currency,
      totalSpentCents: result.totalSpentCents,
      transfers: result.transfers,
      summaries: result.summaries,
      includeBreakdown: true,
    });
    expect(detailed).toContain("Weekend Cabin");
    expect(detailed).toContain("Friday Dinner & Drinks (Craft Beer)");

    const portuguese = formatShareableSummary({
      currency: "€",
      totalSpentCents: result.totalSpentCents,
      settlementMode: "simple",
      language: "pt",
      transfers: result.transfers,
      summaries: result.summaries,
      includeBreakdown: false,
    });
    expect(portuguese).toContain("Resumo easy-split");
    expect(portuguese).toContain("Modo: Simples (direto por conta)");
    expect(portuguese).toContain("Resumo por pessoa:");
  });
});
