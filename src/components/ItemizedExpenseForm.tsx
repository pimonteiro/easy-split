import { useState, type FormEvent } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import type { Translations } from "../core/i18n.ts";
import { centsToInputString, formatCents, parseToCents } from "../core/money.ts";
import type { ExpenseItem, ItemPricingMode, ItemizedExpense } from "../core/types.ts";

interface DraftItem {
  id: string;
  name: string;
  pricingMode: ItemPricingMode;
  priceStr: string;
  shares: Record<string, number>;
}

interface ItemizedExpenseFormProps {
  participants: string[];
  currency: string;
  t: Translations;
  initialExpense?: ItemizedExpense;
  onSave: (expense: ItemizedExpense) => void;
  onCancel: () => void;
}

function createDraftItem(participants: string[]): DraftItem {
  const shares: Record<string, number> = {};
  for (const p of participants) {
    shares[p] = 1;
  }
  return {
    id: `item-${crypto.randomUUID()}`,
    name: "",
    pricingMode: "total",
    priceStr: "",
    shares,
  };
}

function toDraftItem(item: ExpenseItem): DraftItem {
  return {
    id: item.id,
    name: item.name,
    pricingMode: item.pricingMode,
    priceStr:
      item.pricingMode === "unit"
        ? centsToInputString(item.unitPriceCents)
        : centsToInputString(item.amountCents),
    shares: { ...item.shares },
  };
}

function computeDraftSubtotalCents(item: DraftItem): number | null {
  if (!item.priceStr.trim()) return null;
  try {
    const price = parseToCents(item.priceStr);
    if (item.pricingMode === "unit") {
      const totalQty = Object.values(item.shares).reduce((sum, q) => sum + q, 0);
      return price * totalQty;
    }
    return price;
  } catch {
    return null;
  }
}

export function ItemizedExpenseForm({
  participants,
  currency,
  t,
  initialExpense,
  onSave,
  onCancel,
}: ItemizedExpenseFormProps) {
  const [title, setTitle] = useState(initialExpense?.title ?? "");
  const [paidBy, setPaidBy] = useState(initialExpense?.paidBy ?? participants[0] ?? "");
  const [items, setItems] = useState<DraftItem[]>(
    initialExpense
      ? initialExpense.items.map(toDraftItem)
      : [createDraftItem(participants)],
  );
  const [error, setError] = useState<string | null>(null);

  const updateItem = (id: string, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const toggleConsumer = (itemId: string, person: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const current = it.shares[person] ?? 0;
        const nextShares = { ...it.shares };
        if (current > 0) {
          delete nextShares[person];
        } else {
          nextShares[person] = 1;
        }
        return { ...it, shares: nextShares };
      }),
    );
  };

  const adjustQty = (itemId: string, person: string, delta: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const current = it.shares[person] ?? 0;
        const next = current + delta;
        const nextShares = { ...it.shares };
        if (next <= 0) {
          delete nextShares[person];
        } else {
          nextShares[person] = next;
        }
        return { ...it, shares: nextShares };
      }),
    );
  };

  const receiptTotalCents = items.reduce((sum, it) => {
    const sub = computeDraftSubtotalCents(it);
    return sum + (sub ?? 0);
  }, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!paidBy || !participants.includes(paidBy)) {
      setError(t.errSelectReceiptPayer);
      return;
    }
    if (items.length === 0) {
      setError(t.errAddReceiptItem);
      return;
    }

    const parsedItems: ExpenseItem[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const draft = items[i]!;
      const label = draft.name.trim() || `Item #${i + 1}`;
      let parsedPrice: number;
      try {
        parsedPrice = parseToCents(draft.priceStr);
      } catch (err) {
        setError(`${label}: ${err instanceof Error ? err.message : "Invalid price."}`);
        return;
      }

      const activeShares: Record<string, number> = {};
      let qtySum = 0;
      for (const person of participants) {
        const q = draft.shares[person] ?? 0;
        if (q > 0) {
          activeShares[person] = q;
          qtySum += q;
        }
      }
      if (qtySum === 0) {
        setError(t.errItemMissingConsumer(label));
        return;
      }

      const isUnit = draft.pricingMode === "unit";
      parsedItems.push({
        id: draft.id,
        name: label,
        pricingMode: draft.pricingMode,
        unitPriceCents: isUnit ? parsedPrice : 0,
        amountCents: isUnit ? parsedPrice * qtySum : parsedPrice,
        shares: activeShares,
      });
    }

    onSave({
      id: initialExpense?.id ?? `exp-${crypto.randomUUID()}`,
      kind: "itemized",
      title: title.trim() || t.defaultReceiptTitle,
      paidBy,
      items: parsedItems,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 shadow-xs dark:border-emerald-900/70 dark:bg-emerald-950/20"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {initialExpense ? t.editItemizedReceipt : t.newItemizedReceipt}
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

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.receiptTitleLabel}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.receiptTitlePlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.paidByLabel}
          </label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {participants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const subtotal = computeDraftSubtotalCents(item);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  placeholder={t.itemPlaceholder(idx + 1)}
                  className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />

                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { pricingMode: "total" })}
                    className={`rounded-md px-2 py-1 font-medium transition ${
                      item.pricingMode === "total"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-100"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    {t.modeTotal}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { pricingMode: "unit" })}
                    className={`rounded-md px-2 py-1 font-medium transition ${
                      item.pricingMode === "unit"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-100"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    {t.modeUnitQty}
                  </button>
                </div>

                <div className="relative w-28">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    {currency}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.priceStr}
                    onChange={(e) => updateItem(item.id, { priceStr: e.target.value })}
                    placeholder={item.pricingMode === "unit" ? t.unitPlaceholder : "0.00"}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-6 pr-2 text-right text-sm text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                  />
                </div>

                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                    aria-label="Remove item"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {participants.map((person) => {
                    const qty = item.shares[person] ?? 0;
                    const active = qty > 0;
                    if (item.pricingMode === "total") {
                      return (
                        <button
                          key={person}
                          type="button"
                          onClick={() => toggleConsumer(item.id, person)}
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                            active
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600"
                          }`}
                        >
                          {person}
                        </button>
                      );
                    }

                    return (
                      <div
                        key={person}
                        className={`inline-flex items-center overflow-hidden rounded-full border text-xs font-medium transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200"
                            : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, person, -1)}
                          aria-label={`Decrease ${person} quantity`}
                          className="px-1.5 py-0.5 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleConsumer(item.id, person)}
                          className="px-1.5 py-0.5"
                        >
                          {person}
                          {active ? ` ×${qty}` : ""}
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.id, person, 1)}
                          aria-label={`Increase ${person} quantity`}
                          className="px-1.5 py-0.5 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <span className="text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                  {subtotal !== null ? formatCents(subtotal, currency) : "—"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setItems((prev) => [...prev, createDraftItem(participants)])}
          className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addItemBtn}
        </button>

        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.receiptSubtotal}{" "}
          <span className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {formatCents(receiptTotalCents, currency)}
          </span>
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
          className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
        >
          {initialExpense ? t.saveReceiptBtn : t.addReceiptBtn}
        </button>
      </div>
    </form>
  );
}
