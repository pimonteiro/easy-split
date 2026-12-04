import { useState, type FormEvent } from "react";
import { Plus, Users, X } from "lucide-react";
import type { Translations } from "../core/i18n.ts";
import type { Expense } from "../core/types.ts";

interface FriendsPanelProps {
  participants: string[];
  currency: string;
  expenses: Expense[];
  t: Translations;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (name: string) => void;
  onChangeCurrency: (currency: string) => void;
}

const CURRENCY_PRESETS = ["$", "€", "£", "CHF"];

function isParticipantUsed(name: string, expenses: Expense[]): string | null {
  for (const exp of expenses) {
    if (exp.paidBy === name) {
      return exp.title || "expense";
    }
    if (exp.kind === "general" && exp.splitAmong.includes(name)) {
      return exp.title || "expense";
    }
    if (exp.kind === "itemized") {
      for (const item of exp.items) {
        if ((item.shares[name] ?? 0) > 0) {
          return exp.title || "receipt";
        }
      }
    }
  }
  return null;
}

export function FriendsPanel({
  participants,
  currency,
  expenses,
  t,
  onAddParticipant,
  onRemoveParticipant,
  onChangeCurrency,
}: FriendsPanelProps) {
  const [nameInput, setNameInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError(t.errFriendNameRequired);
      return;
    }
    if (participants.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setError(t.errFriendDuplicate(trimmed));
      return;
    }
    setError(null);
    onAddParticipant(trimmed);
    setNameInput("");
  };

  const handleRemove = (name: string) => {
    const usedIn = isParticipantUsed(name, expenses);
    if (usedIn) {
      setError(t.errFriendUsedInExpense(name, usedIn));
      return;
    }
    setError(null);
    onRemoveParticipant(name);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.groupCurrencyTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.groupCurrencySubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.currencyLabel}
          </span>
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {CURRENCY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeCurrency(preset)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                  currency === preset
                    ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {preset}
              </button>
            ))}
            <input
              type="text"
              value={currency}
              maxLength={4}
              aria-label={t.currencyLabel}
              onChange={(e) => onChangeCurrency(e.target.value)}
              className="w-10 bg-transparent px-1.5 py-1 text-center text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200"
              placeholder="$"
            />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={nameInput}
          onChange={(e) => {
            setNameInput(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t.addFriendPlaceholder}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          {t.addBtn}
        </button>
      </form>

      {error && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-3.5 flex flex-wrap gap-2">
        {participants.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500">{t.noFriendsYet}</p>
        ) : (
          participants.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {name}
              <button
                type="button"
                onClick={() => handleRemove(name)}
                aria-label={`Remove ${name}`}
                className="rounded-full p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))
        )}
      </div>
    </section>
  );
}
