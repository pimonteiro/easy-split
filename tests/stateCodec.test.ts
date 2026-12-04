import { describe, expect, it } from "vitest";
import {
  createEmptySplit,
  createExampleSplit,
  decodeStateFromHash,
  encodeStateToHash,
  exportSplitJson,
  importSplitJson,
} from "../src/core/stateCodec.ts";

describe("stateCodec", () => {
  it("returns an empty split with no participants or expenses on reset", () => {
    expect(createEmptySplit()).toEqual({
      currency: "$",
      participants: [],
      expenses: [],
      settlementMode: "simple",
      language: "en",
    });
    expect(createEmptySplit("pt")).toEqual({
      currency: "€",
      participants: [],
      expenses: [],
      settlementMode: "simple",
      language: "pt",
    });
  });

  it("round-trips Unicode currency and participant names through URL hash", () => {
    const input = createExampleSplit();
    input.currency = "€";
    input.participants[0] = "Álvaro";
    input.expenses[0]!.paidBy = "Álvaro";
    if (input.expenses[0]!.kind === "general") {
      input.expenses[0]!.splitAmong[0] = "Álvaro";
    }
    if (input.expenses[1]!.kind === "general") {
      input.expenses[1]!.splitAmong[0] = "Álvaro";
    }
    if (input.expenses[2]!.kind === "itemized") {
      for (const item of input.expenses[2]!.items) {
        if (item.shares.Alice !== undefined) {
          item.shares["Álvaro"] = item.shares.Alice;
          delete item.shares.Alice;
        }
      }
    }

    const hash = encodeStateToHash(input);
    expect(hash.startsWith("#s=")).toBe(true);
    const decoded = decodeStateFromHash(hash);
    expect(decoded).toEqual({
      ...input,
      language: "en",
    });
  });

  it("preserves settlementMode, collectorName, and language across URL hash round-trips", () => {
    const input = createExampleSplit("pt");
    input.settlementMode = "collector";
    input.collectorName = "Filipe";
    const decoded = decodeStateFromHash(encodeStateToHash(input));
    expect(decoded).toEqual(input);
  });

  it("round-trips JSON export/import and rejects malformed payloads", () => {
    const example = createExampleSplit();
    const json = exportSplitJson(example);
    expect(importSplitJson(json)).toEqual(example);

    expect(() => importSplitJson("{}")).toThrow();
    expect(() => importSplitJson('{"currency":"$","participants":["A"],"expenses":[{"kind":"bad"}]}')).toThrow();
  });
});
