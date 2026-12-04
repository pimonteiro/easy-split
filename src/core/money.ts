export interface ParseCentsOptions {
  allowZero?: boolean;
}

export interface FormatCentsOptions {
  signed?: boolean;
}

/**
 * Parses a decimal money string into exact integer cents without IEEE-754 float math.
 * Accepts "." or unambiguous single "," as the decimal separator (up to 2 decimal places).
 */
export function parseToCents(raw: string, options: ParseCentsOptions = {}): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Amount is required.");
  }
  if (trimmed.startsWith("-")) {
    throw new Error("Amount cannot be negative.");
  }

  let normalized = trimmed;
  const commaCount = (normalized.match(/,/g) ?? []).length;
  const dotCount = (normalized.match(/\./g) ?? []).length;

  if (commaCount === 1 && dotCount === 0) {
    normalized = normalized.replace(",", ".");
  } else if (commaCount > 0) {
    throw new Error("Invalid amount format. Use digits with at most 2 decimal places.");
  }

  if (normalized.startsWith(".")) {
    normalized = `0${normalized}`;
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) {
    throw new Error("Invalid amount format. Use up to 2 decimal places (e.g. 12.50).");
  }

  const wholePart = Number.parseInt(match[1] ?? "0", 10);
  const fracDigits = (match[2] ?? "").padEnd(2, "0");
  const fracPart = Number.parseInt(fracDigits, 10);
  const cents = wholePart * 100 + fracPart;

  if (!Number.isSafeInteger(cents)) {
    throw new Error("Amount is too large.");
  }
  if (!options.allowZero && cents === 0) {
    throw new Error("Amount must be greater than zero.");
  }

  return cents;
}

/**
 * Converts non-negative integer cents to an editable decimal string (e.g. 1250 -> "12.50").
 */
export function centsToInputString(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}

/**
 * Formats integer cents with a currency prefix and optional leading + / - sign.
 */
export function formatCents(
  cents: number,
  currency: string = "$",
  options: FormatCentsOptions = {},
): string {
  const safeCurrency = currency.trim() || "$";
  const rounded = Math.trunc(cents);
  const abs = Math.abs(rounded);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  const wholeFormatted = whole.toLocaleString("en-US");

  let prefix = "";
  if (rounded < 0) {
    prefix = "-";
  } else if (options.signed && rounded > 0) {
    prefix = "+";
  }

  return `${prefix}${safeCurrency}${wholeFormatted}.${frac}`;
}

/**
 * Splits totalCents across positive integer weights using the largest-remainder method.
 * Guarantees that the returned shares sum exactly to totalCents.
 */
export function splitCentsByWeights(totalCents: number, weights: number[]): number[] {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new Error("Total cents must be a non-negative integer.");
  }
  if (weights.length === 0) {
    throw new Error("At least one consumer weight is required.");
  }

  let totalWeight = 0;
  for (const w of weights) {
    if (!Number.isSafeInteger(w) || w <= 0) {
      throw new Error("All consumer weights must be positive integers.");
    }
    totalWeight += w;
  }

  const totalBig = BigInt(totalCents);
  const weightSumBig = BigInt(totalWeight);

  const shares = new Array<number>(weights.length);
  const remainders: Array<{ index: number; rem: bigint }> = [];
  let allocated = 0;

  for (let i = 0; i < weights.length; i += 1) {
    const numerator = totalBig * BigInt(weights[i]!);
    const base = Number(numerator / weightSumBig);
    const rem = numerator % weightSumBig;
    shares[i] = base;
    allocated += base;
    remainders.push({ index: i, rem });
  }

  let leftover = totalCents - allocated;
  remainders.sort((a, b) => {
    if (b.rem > a.rem) return 1;
    if (b.rem < a.rem) return -1;
    return a.index - b.index;
  });

  for (let i = 0; i < leftover; i += 1) {
    const targetIndex = remainders[i]!.index;
    shares[targetIndex] = shares[targetIndex]! + 1;
  }

  return shares;
}
