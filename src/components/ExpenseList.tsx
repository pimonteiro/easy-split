import { Pencil, Receipt, Trash2, Users } from "lucide-react";
import { getItemTotalCents } from "../core/calculator.ts";
import type { Translations } from "../core/i18n.ts";
import { formatCents } from "../core/money.ts";
import type { Expense } from "../core/types.ts";

interface ExpenseListProps {
  expenses: Expense[];
  currency: string;
  t: Translations;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

function getExpenseTotalCents(expense: Expense): number {
  if (expense.kind === "general") {
    return expense.amountCents;
  }
  return expense.items.reduce((sum, item) => sum + getItemTotalCents(item), 0);
}

export function ExpenseList({ expenses, currency, t, onEdit, onDelete }: ExpenseListProps) {
  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {t.noExpensesTitle}
        </p>
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{t.noExpensesHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {expenses.map((expense) => {
        const total = getExpenseTotalCents(expense);
        const isGeneral = expense.kind === "general";

        return (
          <div
            key={expense.id}
            className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isGeneral
                    ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400"
                    : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                }`}
              >
                {isGeneral ? <Users className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {expense.title}
                  </h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isGeneral
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                    }`}
                  >
                    {isGeneral
                      ? t.sharedTag(expense.splitAmong.length)
                      : t.itemizedTag(expense.items.length)}
                  </span>
                </div>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t.paidByLabel}{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {expense.paidBy}
                  </span>
                  {" · "}
                  {isGeneral
                    ? `${t.splitLabel}: ${expense.splitAmong.join(", ")}`
                    : expense.items.map((it) => it.name).join(", ")}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {formatCents(total, currency)}
              </span>
              <button
                type="button"
                onClick={() => onEdit(expense)}
                aria-label={`Edit ${expense.title}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(expense.id)}
                aria-label={`Delete ${expense.title}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
