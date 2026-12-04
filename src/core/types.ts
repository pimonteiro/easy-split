export interface GeneralExpense {
  id: string;
  kind: "general";
  title: string;
  paidBy: string;
  amountCents: number;
  splitAmong: string[];
}

export type ItemPricingMode = "total" | "unit";

export interface ExpenseItem {
  id: string;
  name: string;
  pricingMode: ItemPricingMode;
  unitPriceCents: number;
  amountCents: number;
  shares: Record<string, number>;
}

export interface ItemizedExpense {
  id: string;
  kind: "itemized";
  title: string;
  paidBy: string;
  items: ExpenseItem[];
}

export type Expense = GeneralExpense | ItemizedExpense;

export type SettlementMode = "simple" | "minimal" | "collector";

export type Language = "en" | "pt";

export interface SplitInput {
  currency: string;
  participants: string[];
  expenses: Expense[];
  settlementMode?: SettlementMode;
  collectorName?: string;
  language?: Language;
}

export interface ConsumptionLine {
  expenseId: string;
  expenseTitle: string;
  itemName: string | null;
  shareCents: number;
}

export interface PersonSummary {
  name: string;
  totalPaidCents: number;
  totalConsumedCents: number;
  netBalanceCents: number;
  breakdown: ConsumptionLine[];
}

export interface Transfer {
  from: string;
  to: string;
  amountCents: number;
}

export type SolverMode = "exact" | "greedy_fallback" | "direct_pairwise" | "collector_hub";

export interface SplitResult {
  currency: string;
  totalSpentCents: number;
  settlementMode: SettlementMode;
  collectorName: string | null;
  transfers: Transfer[];
  summaries: PersonSummary[];
  solverMode: SolverMode;
  shareableText: string;
}
