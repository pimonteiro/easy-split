import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Download, Moon, Plus, Receipt, RotateCcw, Sparkles, Sun, Upload } from "lucide-react";
import { ExpenseList } from "./components/ExpenseList.tsx";
import { FriendsPanel } from "./components/FriendsPanel.tsx";
import { GeneralExpenseForm } from "./components/GeneralExpenseForm.tsx";
import { ItemizedExpenseForm } from "./components/ItemizedExpenseForm.tsx";
import { ResultsPanel } from "./components/ResultsPanel.tsx";
import { calculateSplit } from "./core/calculator.ts";
import { getTranslations } from "./core/i18n.ts";
import {
  clearDraftFromStorage,
  createEmptySplit,
  createExampleSplit,
  decodeStateFromHash,
  encodeStateToHash,
  exportSplitJson,
  importSplitJson,
  loadDraftFromStorage,
  saveDraftToStorage,
} from "./core/stateCodec.ts";
import type { Expense, Language, SettlementMode, SplitInput } from "./core/types.ts";

type ActiveEditor =
  | { mode: "none" }
  | { mode: "new-general" }
  | { mode: "new-itemized" }
  | { mode: "edit"; expense: Expense };

type Theme = "light" | "dark";

const LANG_STORAGE_KEY = "easy-split:lang:v1";
const THEME_STORAGE_KEY = "easy-split:theme:v1";

function detectDefaultTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage access errors.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function detectDefaultLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "pt" || saved === "en") return saved;
  } catch {
    // Ignore storage access errors.
  }
  return window.navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

function getInitialSplit(): SplitInput {
  if (typeof window !== "undefined") {
    try {
      const fromHash = decodeStateFromHash(window.location.hash);
      if (fromHash) {
        return {
          ...fromHash,
          language: fromHash.language ?? detectDefaultLanguage(),
        };
      }
    } catch {
      // Ignore malformed URL hashes and fall back to localStorage/default.
    }
    const fromStorage = loadDraftFromStorage();
    if (fromStorage) {
      return {
        ...fromStorage,
        language: fromStorage.language ?? detectDefaultLanguage(),
      };
    }
  }
  return createEmptySplit(detectDefaultLanguage());
}

export function App() {
  const [split, setSplit] = useState<SplitInput>(getInitialSplit);
  const [theme, setTheme] = useState<Theme>(detectDefaultTheme);
  const [editor, setEditor] = useState<ActiveEditor>({ mode: "none" });
  const [bannerError, setBannerError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const language: Language = split.language ?? "en";
  const t = useMemo(() => getTranslations(language), [language]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Ignore storage access errors.
      }
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, language);
      } catch {
        // Ignore storage access errors.
      }
    }
  }, [language]);

  useEffect(() => {
    const isCompletelyEmpty =
      split.participants.length === 0 &&
      split.expenses.length === 0 &&
      (split.settlementMode ?? "simple") === "simple";
    if (isCompletelyEmpty) {
      clearDraftFromStorage();
    } else {
      saveDraftToStorage(split);
    }
  }, [split]);

  const { result, calcError } = useMemo(() => {
    if (split.participants.length === 0) {
      return { result: null, calcError: null };
    }
    try {
      return { result: calculateSplit(split), calcError: null };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : "Failed to calculate split.",
      };
    }
  }, [split]);

  const handleAddParticipant = (name: string) => {
    setSplit((prev) => ({
      ...prev,
      participants: [...prev.participants, name],
    }));
  };

  const handleRemoveParticipant = (name: string) => {
    setSplit((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p !== name),
    }));
  };

  const handleSaveExpense = (saved: Expense) => {
    setSplit((prev) => {
      const exists = prev.expenses.some((e) => e.id === saved.id);
      return {
        ...prev,
        expenses: exists
          ? prev.expenses.map((e) => (e.id === saved.id ? saved : e))
          : [...prev.expenses, saved],
      };
    });
    setEditor({ mode: "none" });
  };

  const handleDeleteExpense = (id: string) => {
    setSplit((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    if (editor.mode === "edit" && editor.expense.id === id) {
      setEditor({ mode: "none" });
    }
  };

  const handleExportJson = () => {
    const json = exportSplitJson(split);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "easy-split.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importSplitJson(text);
      setSplit({ ...imported, language: imported.language ?? language });
      setEditor({ mode: "none" });
      setBannerError(null);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Invalid JSON file.");
    }
  };

  const handleCopyShareLink = async () => {
    const hash = encodeStateToHash(split);
    window.history.replaceState(null, "", hash);
    await navigator.clipboard.writeText(window.location.href);
  };

  const handleReset = () => {
    clearDraftFromStorage();
    setSplit(createEmptySplit(language));
    setEditor({ mode: "none" });
    setBannerError(null);
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  const handleChangeSettlementMode = (settlementMode: SettlementMode) => {
    setSplit((prev) => ({ ...prev, settlementMode }));
  };

  const handleChangeCollector = (collectorName: string) => {
    setSplit((prev) => ({ ...prev, collectorName }));
  };

  const handleChangeLanguage = (nextLang: Language) => {
    setSplit((prev) => ({ ...prev, language: nextLang }));
  };

  const hasFriends = split.participants.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              easy-split
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.appSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              aria-label={theme === "dark" ? t.switchToLight : t.switchToDark}
              title={theme === "dark" ? t.switchToLight : t.switchToDark}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(["en", "pt"] as const).map((langOption) => (
                <button
                  key={langOption}
                  type="button"
                  onClick={() => handleChangeLanguage(langOption)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition ${
                    language === langOption
                      ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {langOption}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSplit(createExampleSplit(language));
                setEditor({ mode: "none" });
                setBannerError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.loadExample}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.importBtn}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              {t.exportBtn}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.resetBtn}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {bannerError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {bannerError}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            <FriendsPanel
              participants={split.participants}
              currency={split.currency}
              expenses={split.expenses}
              t={t}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onChangeCurrency={(currency) => setSplit((prev) => ({ ...prev, currency }))}
            />

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.expensesTitle(split.expenses.length)}
                </h2>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!hasFriends}
                    onClick={() => setEditor({ mode: "new-general" })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.sharedExpenseBtn}
                  </button>
                  <button
                    type="button"
                    disabled={!hasFriends}
                    onClick={() => setEditor({ mode: "new-itemized" })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    {t.itemizedReceiptBtn}
                  </button>
                </div>
              </div>

              {editor.mode === "new-general" && (
                <GeneralExpenseForm
                  participants={split.participants}
                  currency={split.currency}
                  t={t}
                  onSave={handleSaveExpense}
                  onCancel={() => setEditor({ mode: "none" })}
                />
              )}

              {editor.mode === "new-itemized" && (
                <ItemizedExpenseForm
                  participants={split.participants}
                  currency={split.currency}
                  t={t}
                  onSave={handleSaveExpense}
                  onCancel={() => setEditor({ mode: "none" })}
                />
              )}

              {editor.mode === "edit" && editor.expense.kind === "general" && (
                <GeneralExpenseForm
                  key={editor.expense.id}
                  participants={split.participants}
                  currency={split.currency}
                  t={t}
                  initialExpense={editor.expense}
                  onSave={handleSaveExpense}
                  onCancel={() => setEditor({ mode: "none" })}
                />
              )}

              {editor.mode === "edit" && editor.expense.kind === "itemized" && (
                <ItemizedExpenseForm
                  key={editor.expense.id}
                  participants={split.participants}
                  currency={split.currency}
                  t={t}
                  initialExpense={editor.expense}
                  onSave={handleSaveExpense}
                  onCancel={() => setEditor({ mode: "none" })}
                />
              )}

              <ExpenseList
                expenses={split.expenses}
                currency={split.currency}
                t={t}
                onEdit={(expense) => setEditor({ mode: "edit", expense })}
                onDelete={handleDeleteExpense}
              />
            </section>
          </div>

          <div className="lg:sticky lg:top-6 lg:col-span-5">
            <ResultsPanel
              result={result}
              error={calcError}
              participants={split.participants}
              settlementMode={split.settlementMode ?? "simple"}
              collectorName={split.collectorName}
              language={language}
              t={t}
              onChangeSettlementMode={handleChangeSettlementMode}
              onChangeCollector={handleChangeCollector}
              onCopyShareLink={handleCopyShareLink}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
