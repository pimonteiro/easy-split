import { getModeLabel, getTranslations } from "./i18n.ts";
import { formatCents } from "./money.ts";
import type { Language, PersonSummary, SettlementMode, Transfer } from "./types.ts";

export interface FormatSummaryOptions {
  currency: string;
  totalSpentCents: number;
  settlementMode?: SettlementMode;
  collectorName?: string | null;
  language?: Language;
  transfers: Transfer[];
  summaries: PersonSummary[];
  includeBreakdown?: boolean;
}

/**
 * Generates a plain-text, group-chat-friendly settlement summary.
 */
export function formatShareableSummary(options: FormatSummaryOptions): string {
  const {
    currency,
    totalSpentCents,
    settlementMode,
    collectorName,
    language = "en",
    transfers,
    summaries,
    includeBreakdown = false,
  } = options;
  const t = getTranslations(language);
  const lines: string[] = [];

  lines.push(t.summaryHeader(formatCents(totalSpentCents, currency), summaries.length));
  lines.push(t.summaryModeLine(getModeLabel(language, settlementMode, collectorName)));
  lines.push("");

  if (transfers.length === 0) {
    lines.push(t.summaryAllSettled);
  } else {
    lines.push(t.summaryTransfersHeader(transfers.length));
    for (const tr of transfers) {
      lines.push(`• ${tr.from} -> ${tr.to}: ${formatCents(tr.amountCents, currency)}`);
    }
  }

  lines.push("");
  lines.push(t.summaryBreakdownHeader);
  for (const s of summaries) {
    const paid = formatCents(s.totalPaidCents, currency);
    const consumed = formatCents(s.totalConsumedCents, currency);
    const net = formatCents(s.netBalanceCents, currency, { signed: true });
    lines.push(t.summaryPersonLine(s.name, paid, consumed, net));

    if (includeBreakdown && s.breakdown.length > 0) {
      for (const item of s.breakdown) {
        const label = item.itemName
          ? `${item.expenseTitle} (${item.itemName})`
          : item.expenseTitle;
        lines.push(`   - ${label}: ${formatCents(item.shareCents, currency)}`);
      }
    }
  }

  return lines.join("\n");
}
