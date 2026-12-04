import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Grid3x3,
  Link2,
  List,
  Sparkles,
} from "lucide-react";
import { formatShareableSummary } from "../core/formatter.ts";
import type { Translations } from "../core/i18n.ts";
import { formatCents } from "../core/money.ts";
import type { Language, SettlementMode, SplitResult } from "../core/types.ts";

interface ResultsPanelProps {
  result: SplitResult | null;
  error: string | null;
  participants: string[];
  settlementMode: SettlementMode;
  collectorName?: string;
  language: Language;
  t: Translations;
  onChangeSettlementMode: (mode: SettlementMode) => void;
  onChangeCollector: (name: string) => void;
  onCopyShareLink: () => Promise<void>;
}

export function ResultsPanel({
  result,
  error,
  participants,
  settlementMode,
  collectorName,
  language,
  t,
  onChangeSettlementMode,
  onChangeCollector,
  onCopyShareLink,
}: ResultsPanelProps) {
  const [expandedPerson, setExpandedPerson] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "matrix">("list");
  const [includeDetails, setIncludeDetails] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const modeOptions: Array<{ value: SettlementMode; label: string; hint: string }> = [
    { value: "simple", label: t.modeSimpleLabel, hint: t.modeSimpleHint },
    { value: "minimal", label: t.modeMinimalLabel, hint: t.modeMinimalHint },
    { value: "collector", label: t.modeCollectorLabel, hint: t.modeCollectorHint },
  ];

  if (error) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
        <h2 className="font-semibold">{t.unableToCompute}</h2>
        <p className="mt-1 text-xs">{error}</p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {t.addFriendsToSeeResults}
        </p>
      </section>
    );
  }

  const summaryText = formatShareableSummary({
    currency: result.currency,
    totalSpentCents: result.totalSpentCents,
    settlementMode: result.settlementMode,
    collectorName: result.collectorName,
    language,
    transfers: result.transfers,
    summaries: result.summaries,
    includeBreakdown: includeDetails,
  });

  const activeModeMeta = modeOptions.find((m) => m.value === settlementMode) ?? modeOptions[0]!;

  const transferMatrix = new Map<string, number>();
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};
  for (const p of participants) {
    rowTotals[p] = 0;
    colTotals[p] = 0;
  }
  for (const tr of result.transfers) {
    const key = `${tr.from}=>${tr.to}`;
    transferMatrix.set(key, (transferMatrix.get(key) ?? 0) + tr.amountCents);
    rowTotals[tr.from] = (rowTotals[tr.from] ?? 0) + tr.amountCents;
    colTotals[tr.to] = (colTotals[tr.to] ?? 0) + tr.amountCents;
  }

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleCopyLink = async () => {
    await onCopyShareLink();
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.settlementTransfers}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.totalSpent}{" "}
              <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                {formatCents(result.totalSpentCents, result.currency)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              {t.transferCount(result.transfers.length)}
            </span>

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label={t.listView}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  viewMode === "list"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                {t.listView}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                aria-label={t.matrixView}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  viewMode === "matrix"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <Grid3x3 className="h-3.5 w-3.5" />
                {t.matrixView}
              </button>
            </div>
          </div>
        </div>

        <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-800/60">
          <div className="grid grid-cols-3 gap-1">
            {modeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeSettlementMode(opt.value)}
                className={`rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                  settlementMode === opt.value
                    ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeModeMeta.hint}</p>

            {settlementMode === "collector" && participants.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {t.organizerLabel}
                </span>
                <select
                  value={result.collectorName ?? collectorName ?? participants[0]}
                  onChange={(e) => onChangeCollector(e.target.value)}
                  aria-label={t.organizerLabel}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {participants.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {result.transfers.length === 0 ? (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {t.allSettledBanner}
          </div>
        ) : viewMode === "list" ? (
          <div className="space-y-2">
            {result.transfers.map((tr) => (
              <div
                key={`${tr.from}->${tr.to}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                  <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                    {tr.from}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {tr.to}
                  </span>
                </div>
                <span className="text-base font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCents(tr.amountCents, result.currency)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
                  <th className="sticky left-0 bg-slate-50 px-2.5 py-2 font-semibold dark:bg-slate-800">
                    {t.matrixCornerHeader}
                  </th>
                  {participants.map((col) => (
                    <th key={col} className="px-2.5 py-2 text-right font-semibold">
                      {col}
                    </th>
                  ))}
                  <th className="border-l border-slate-200 px-2.5 py-2 text-right font-semibold text-rose-700 dark:border-slate-700 dark:text-rose-400">
                    {t.matrixTotalOut}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {participants.map((row) => (
                  <tr key={row} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="sticky left-0 bg-white px-2.5 py-2 font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                      {row}
                    </td>
                    {participants.map((col) => {
                      if (row === col) {
                        return (
                          <td
                            key={col}
                            className="px-2.5 py-2 text-right text-slate-300 dark:text-slate-600"
                          >
                            —
                          </td>
                        );
                      }
                      const amt = transferMatrix.get(`${row}=>${col}`) ?? 0;
                      return (
                        <td key={col} className="px-2.5 py-2 text-right tabular-nums">
                          {amt > 0 ? (
                            <span className="inline-block rounded-md bg-indigo-50 px-1.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
                              {formatCents(amt, result.currency)}
                            </span>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600">
                              {formatCents(0, result.currency)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border-l border-slate-200 px-2.5 py-2 text-right font-semibold text-rose-700 tabular-nums dark:border-slate-800 dark:text-rose-400">
                      {formatCents(rowTotals[row] ?? 0, result.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/80">
                  <td className="sticky left-0 bg-slate-50 px-2.5 py-2 font-semibold text-emerald-700 dark:bg-slate-800 dark:text-emerald-400">
                    {t.matrixTotalIn}
                  </td>
                  {participants.map((col) => (
                    <td
                      key={col}
                      className="px-2.5 py-2 text-right font-semibold text-emerald-700 tabular-nums dark:text-emerald-400"
                    >
                      {formatCents(colTotals[col] ?? 0, result.currency)}
                    </td>
                  ))}
                  <td className="border-l border-slate-200 px-2.5 py-2 text-right font-bold text-slate-900 tabular-nums dark:border-slate-700 dark:text-slate-100">
                    {formatCents(
                      result.transfers.reduce((sum, tr) => sum + tr.amountCents, 0),
                      result.currency,
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={includeDetails}
                onChange={(e) => setIncludeDetails(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
              />
              {t.includeItemDetails}
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    {t.linkCopied}
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    {t.shareLink}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {t.copySummary}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.perPersonBreakdown}
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {result.summaries.map((person) => {
            const isExpanded = expandedPerson === person.name;
            const netClass =
              person.netBalanceCents > 0
                ? "text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/70"
                : person.netBalanceCents < 0
                  ? "text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/70"
                  : "text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800";

            return (
              <div key={person.name} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setExpandedPerson(isExpanded ? null : person.name)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {person.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {t.paidWord} {formatCents(person.totalPaidCents, result.currency)} ·{" "}
                      {t.consumedWord} {formatCents(person.totalConsumedCents, result.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${netClass}`}
                    >
                      {formatCents(person.netBalanceCents, result.currency, { signed: true })}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    {person.breakdown.length === 0 ? (
                      <p className="text-slate-400 dark:text-slate-500">{t.noItemsConsumed}</p>
                    ) : (
                      <ul className="space-y-1">
                        {person.breakdown.map((line, i) => (
                          <li
                            key={`${line.expenseId}-${i}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {line.itemName
                                ? `${line.expenseTitle} — ${line.itemName}`
                                : line.expenseTitle}
                            </span>
                            <span className="shrink-0 font-medium text-slate-800 tabular-nums dark:text-slate-100">
                              {formatCents(line.shareCents, result.currency)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
