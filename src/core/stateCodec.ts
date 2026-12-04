import type { Expense, ExpenseItem, Language, SettlementMode, SplitInput } from "./types.ts";

export const STORAGE_KEY = "easy-split:draft:v1";
const HASH_PREFIX = "#s=";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateItem(raw: unknown): ExpenseItem {
  if (!isRecord(raw)) {
    throw new Error("Invalid item entry.");
  }
  if (typeof raw.id !== "string" || typeof raw.name !== "string") {
    throw new Error("Item missing id or name.");
  }
  const pricingMode = raw.pricingMode === "unit" ? "unit" : "total";
  if (
    typeof raw.unitPriceCents !== "number" ||
    !Number.isSafeInteger(raw.unitPriceCents) ||
    raw.unitPriceCents < 0
  ) {
    throw new Error("Item has invalid unitPriceCents.");
  }
  if (
    typeof raw.amountCents !== "number" ||
    !Number.isSafeInteger(raw.amountCents) ||
    raw.amountCents < 0
  ) {
    throw new Error("Item has invalid amountCents.");
  }
  if (!isRecord(raw.shares)) {
    throw new Error("Item shares must be an object.");
  }
  const shares: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw.shares)) {
    if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0) {
      throw new Error(`Invalid share quantity for "${k}".`);
    }
    if (v > 0) {
      shares[k] = v;
    }
  }

  return {
    id: raw.id,
    name: raw.name,
    pricingMode,
    unitPriceCents: raw.unitPriceCents,
    amountCents: raw.amountCents,
    shares,
  };
}

function validateExpense(raw: unknown): Expense {
  if (!isRecord(raw)) {
    throw new Error("Invalid expense entry.");
  }
  if (
    typeof raw.id !== "string" ||
    typeof raw.title !== "string" ||
    typeof raw.paidBy !== "string"
  ) {
    throw new Error("Expense missing required fields.");
  }

  if (raw.kind === "general") {
    if (
      typeof raw.amountCents !== "number" ||
      !Number.isSafeInteger(raw.amountCents) ||
      raw.amountCents <= 0
    ) {
      throw new Error("General expense must have a positive integer amountCents.");
    }
    if (!Array.isArray(raw.splitAmong) || !raw.splitAmong.every((x) => typeof x === "string")) {
      throw new Error("General expense splitAmong must be a string array.");
    }
    return {
      id: raw.id,
      kind: "general",
      title: raw.title,
      paidBy: raw.paidBy,
      amountCents: raw.amountCents,
      splitAmong: raw.splitAmong,
    };
  }

  if (raw.kind === "itemized") {
    if (!Array.isArray(raw.items)) {
      throw new Error("Itemized expense items must be an array.");
    }
    return {
      id: raw.id,
      kind: "itemized",
      title: raw.title,
      paidBy: raw.paidBy,
      items: raw.items.map(validateItem),
    };
  }

  throw new Error("Unknown expense kind.");
}

/**
 * Validates and normalizes parsed JSON into a SplitInput object.
 */
export function parseSplitInput(raw: unknown): SplitInput {
  if (!isRecord(raw)) {
    throw new Error("Split data must be a JSON object.");
  }
  const currency = typeof raw.currency === "string" && raw.currency.trim() ? raw.currency : "$";
  if (!Array.isArray(raw.participants) || !raw.participants.every((p) => typeof p === "string")) {
    throw new Error("Split data must contain a participants string array.");
  }
  if (!Array.isArray(raw.expenses)) {
    throw new Error("Split data must contain an expenses array.");
  }

  const settlementMode: SettlementMode =
    raw.settlementMode === "minimal" ||
    raw.settlementMode === "collector" ||
    raw.settlementMode === "simple"
      ? raw.settlementMode
      : "simple";

  const collectorName =
    typeof raw.collectorName === "string" && raw.collectorName.trim()
      ? raw.collectorName
      : undefined;

  const language: Language | undefined =
    raw.language === "pt" || raw.language === "en" ? raw.language : undefined;

  return {
    currency,
    participants: raw.participants,
    expenses: raw.expenses.map(validateExpense),
    settlementMode,
    ...(collectorName ? { collectorName } : {}),
    ...(language ? { language } : {}),
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeStateToHash(input: SplitInput): string {
  const json = JSON.stringify(input);
  const bytes = new TextEncoder().encode(json);
  return `${HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function decodeStateFromHash(hash: string): SplitInput | null {
  if (!hash.startsWith(HASH_PREFIX)) {
    return null;
  }
  const payload = hash.slice(HASH_PREFIX.length);
  if (!payload) {
    return null;
  }
  const bytes = base64UrlToBytes(payload);
  const json = new TextDecoder().decode(bytes);
  return parseSplitInput(JSON.parse(json));
}

export function exportSplitJson(input: SplitInput): string {
  return JSON.stringify(input, null, 2);
}

export function importSplitJson(jsonText: string): SplitInput {
  const parsed: unknown = JSON.parse(jsonText);
  return parseSplitInput(parsed);
}

export function saveDraftToStorage(input: SplitInput): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

export function loadDraftFromStorage(): SplitInput | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseSplitInput(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearDraftFromStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function createEmptySplit(language: Language = "en"): SplitInput {
  return {
    currency: language === "pt" ? "€" : "$",
    participants: [],
    expenses: [],
    settlementMode: "simple",
    language,
  };
}

export function createExampleSplit(language: Language = "en"): SplitInput {
  if (language === "pt") {
    return {
      currency: "€",
      participants: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
      settlementMode: "simple",
      language: "pt",
      expenses: [
        {
          id: "exp-comida",
          kind: "general",
          title: "Comida",
          paidBy: "Filipe",
          amountCents: 10100,
          splitAmong: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
        },
        {
          id: "exp-bebidas",
          kind: "general",
          title: "Bebidas",
          paidBy: "Vilaça",
          amountCents: 4500,
          splitAmong: ["Filipe", "Julia", "Vilaça", "Marcia", "Lira"],
        },
      ],
    };
  }

  return {
    currency: "$",
    participants: ["Alice", "Bob", "Charlie", "Dana"],
    settlementMode: "simple",
    language: "en",
    expenses: [
      {
        id: "exp-airbnb",
        kind: "general",
        title: "Weekend Cabin",
        paidBy: "Alice",
        amountCents: 32000,
        splitAmong: ["Alice", "Bob", "Charlie", "Dana"],
      },
      {
        id: "exp-uber",
        kind: "general",
        title: "Airport Taxi",
        paidBy: "Charlie",
        amountCents: 4500,
        splitAmong: ["Alice", "Bob", "Charlie"],
      },
      {
        id: "exp-dinner",
        kind: "itemized",
        title: "Friday Dinner & Drinks",
        paidBy: "Bob",
        items: [
          {
            id: "item-nachos",
            name: "Shared Nachos",
            pricingMode: "total",
            unitPriceCents: 0,
            amountCents: 1800,
            shares: { Alice: 1, Bob: 1, Charlie: 1, Dana: 1 },
          },
          {
            id: "item-burger",
            name: "Craft Burger",
            pricingMode: "unit",
            unitPriceCents: 1650,
            amountCents: 4950,
            shares: { Alice: 1, Bob: 1, Dana: 1 },
          },
          {
            id: "item-pasta",
            name: "Truffle Pasta",
            pricingMode: "total",
            unitPriceCents: 0,
            amountCents: 2100,
            shares: { Charlie: 1 },
          },
          {
            id: "item-beer",
            name: "Craft Beer",
            pricingMode: "unit",
            unitPriceCents: 700,
            amountCents: 3500,
            shares: { Bob: 2, Charlie: 2, Dana: 1 },
          },
        ],
      },
    ],
  };
}
