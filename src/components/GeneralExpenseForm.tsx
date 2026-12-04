import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { Translations } from "../core/i18n.ts";
import { centsToInputString, formatCents, parseToCents } from "../core/money.ts";
import type { GeneralExpense } from "../core/types.ts";

interface GeneralExpenseFormProps {
  participants: string[];
  currency: string;
  t: Translations;
  initialExpense?: GeneralExpense;
  onSave: (expense: GeneralExpense) => void;
  onCancel: () => void;
}

export function GeneralExpenseForm({
  participants,
  currency,
  t,
  initialExpense,
  onSave,
  onCancel,
}: GeneralExpenseFormProps) {
  const [title, setTitle] = useState(initialExpense?.title ?? "");
  const [paidBy, setPaidBy] = useState(initialExpense?.paidBy ?? participants[0] ?? "");
  const [amountStr, setAmountStr] = useState(
    initialExpense ? centsToInputString(initialExpense.amountCents) : "",
  );
  const [splitAmong, setSplitAmong] = useState<string[]>(
    initialExpense?.splitAmong ?? [...participants],
  );
  const [error, setError] = useState<string | null>(null);

  const togglePerson = (name: string) => {
    setSplitAmong((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name],
    );
  };

  let perPersonPreview: string | null = null;
  if (amountStr.trim() && splitAmong.length > 0) {
    try {
      const cents = parseToCents(amountStr);
      const approx = Math.round(cents / splitAmong.length);
      perPersonPreview = `~${formatCents(approx, currency)} ${t.perPersonSuffix}`;
    } catch {
      perPersonPreview = null;
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!paidBy || !participants.includes(paidBy)) {
      setError(t.errSelectPayer);
      return;
    }
    let amountCents: number;
    try {
      amountCents = parseToCents(amountStr);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid amount.");
      return;
    }
    if (splitAmong.length === 0) {
      setError(t.errSelectSplitFriend);
      return;
    }

    const orderedSplit = participants.filter((p) => splitAmong.includes(p));
    onSave({
      id: initialExpense?.id ?? `exp-${crypto.randomUUID()}`,
      kind: "general",
      title: title.trim() || t.defaultSharedTitle,
      paidBy,
      amountCents,
      splitAmong: orderedSplit,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-xs dark:border-indigo-900/70 dark:bg-indigo-950/30"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {initialExpense ? t.editSharedExpense : t.newSharedExpense}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label={t.cancelBtn}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.descriptionLabel}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.paidByLabel}
          </label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {participants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>{t.amountLabel(currency)}</span>
            {perPersonPreview && (
              <span className="text-indigo-600 dark:text-indigo-400">{perPersonPreview}</span>
            )}
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.splitEquallyAmong(splitAmong.length, participants.length)}
          </span>
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSplitAmong([...participants])}
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t.allBtn}
            </button>
            <button
              type="button"
              onClick={() => setSplitAmong([])}
              className="font-medium text-slate-500 hover:underline dark:text-slate-400"
            >
              {t.noneBtn}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {participants.map((name) => {
            const selected = splitAmong.includes(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => togglePerson(name)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  selected
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600"
                }`}
              >
                {selected && <Check className="h-3 w-3" />}
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="mt-2.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {t.cancelBtn}
        </button>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          {initialExpense ? t.saveExpenseBtn : t.addExpenseBtn}
        </button>
      </div>
    </form>
  );
}
