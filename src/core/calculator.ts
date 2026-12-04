import { formatShareableSummary } from "./formatter.ts";
import { splitCentsByWeights } from "./money.ts";
import {
  solveCollectorHub,
  solveDirectPairwise,
  solveMinimumTransfers,
} from "./solver.ts";
import type {
  ConsumptionLine,
  ExpenseItem,
  PersonSummary,
  SettlementMode,
  SplitInput,
  SplitResult,
} from "./types.ts";

/**
 * Computes an item's total price in cents according to its pricing mode.
 */
export function getItemTotalCents(item: ExpenseItem): number {
  if (item.pricingMode === "unit") {
    const qtySum = Object.values(item.shares).reduce((sum, q) => sum + q, 0);
    return item.unitPriceCents * qtySum;
  }
  return item.amountCents;
}

/**
 * Validates all participants and expenses, aggregates paid/consumed totals,
 * computes exact minimum transfers, and generates the shareable summary.
 */
export function calculateSplit(input: SplitInput): SplitResult {
  const currency = input.currency.trim() || "$";
  const participants = input.participants.map((p) => p.trim());

  if (participants.length === 0) {
    throw new Error("Add at least one friend to calculate a split.");
  }

  const participantSet = new Set<string>();
  for (const name of participants) {
    if (!name) {
      throw new Error("Friend names cannot be empty.");
    }
    if (participantSet.has(name)) {
      throw new Error(`Duplicate friend name: "${name}".`);
    }
    participantSet.add(name);
  }

  const paidByPerson: Record<string, number> = {};
  const consumedByPerson: Record<string, number> = {};
  const breakdownByPerson: Record<string, ConsumptionLine[]> = {};
  const pairwiseGross: Record<string, Record<string, number>> = {};

  for (const name of participants) {
    paidByPerson[name] = 0;
    consumedByPerson[name] = 0;
    breakdownByPerson[name] = [];
    pairwiseGross[name] = {};
  }

  let totalSpentCents = 0;

  for (const expense of input.expenses) {
    const title = expense.title.trim() || "Untitled expense";
    if (!participantSet.has(expense.paidBy)) {
      throw new Error(`Expense "${title}" references unknown payer "${expense.paidBy}".`);
    }

    if (expense.kind === "general") {
      if (!Number.isSafeInteger(expense.amountCents) || expense.amountCents <= 0) {
        throw new Error(`Expense "${title}" must have a positive amount.`);
      }
      if (expense.splitAmong.length === 0) {
        throw new Error(`Expense "${title}" must be split among at least one friend.`);
      }

      const uniqueConsumers: string[] = [];
      const seenConsumers = new Set<string>();
      for (const person of expense.splitAmong) {
        if (!participantSet.has(person)) {
          throw new Error(`Expense "${title}" references unknown friend "${person}".`);
        }
        if (!seenConsumers.has(person)) {
          seenConsumers.add(person);
          uniqueConsumers.push(person);
        }
      }

      paidByPerson[expense.paidBy]! += expense.amountCents;
      totalSpentCents += expense.amountCents;

      const weights = uniqueConsumers.map(() => 1);
      const shares = splitCentsByWeights(expense.amountCents, weights);

      for (let i = 0; i < uniqueConsumers.length; i += 1) {
        const consumer = uniqueConsumers[i]!;
        const shareCents = shares[i]!;
        consumedByPerson[consumer]! += shareCents;
        if (consumer !== expense.paidBy) {
          pairwiseGross[consumer]![expense.paidBy] =
            (pairwiseGross[consumer]![expense.paidBy] ?? 0) + shareCents;
        }
        breakdownByPerson[consumer]!.push({
          expenseId: expense.id,
          expenseTitle: title,
          itemName: null,
          shareCents,
        });
      }
    } else {
      if (expense.items.length === 0) {
        throw new Error(`Receipt "${title}" must contain at least one item.`);
      }

      let receiptTotalCents = 0;

      for (const item of expense.items) {
        const itemName = item.name.trim() || "Unnamed item";
        const consumerEntries = Object.entries(item.shares).filter(([, qty]) => qty > 0);
        if (consumerEntries.length === 0) {
          throw new Error(`Item "${itemName}" in "${title}" must be assigned to at least one friend.`);
        }

        for (const [consumer, qty] of consumerEntries) {
          if (!participantSet.has(consumer)) {
            throw new Error(`Item "${itemName}" in "${title}" references unknown friend "${consumer}".`);
          }
          if (!Number.isSafeInteger(qty) || qty <= 0) {
            throw new Error(`Item "${itemName}" in "${title}" has an invalid quantity for "${consumer}".`);
          }
        }

        const itemTotalCents = getItemTotalCents(item);
        if (!Number.isSafeInteger(itemTotalCents) || itemTotalCents <= 0) {
          throw new Error(`Item "${itemName}" in "${title}" must have a positive price.`);
        }

        receiptTotalCents += itemTotalCents;

        const consumers = consumerEntries.map(([name]) => name);
        const weights = consumerEntries.map(([, qty]) => qty);
        const allocated = splitCentsByWeights(itemTotalCents, weights);

        for (let i = 0; i < consumers.length; i += 1) {
          const consumer = consumers[i]!;
          const shareCents = allocated[i]!;
          consumedByPerson[consumer]! += shareCents;
          if (consumer !== expense.paidBy) {
            pairwiseGross[consumer]![expense.paidBy] =
              (pairwiseGross[consumer]![expense.paidBy] ?? 0) + shareCents;
          }
          breakdownByPerson[consumer]!.push({
            expenseId: expense.id,
            expenseTitle: title,
            itemName,
            shareCents,
          });
        }
      }

      paidByPerson[expense.paidBy]! += receiptTotalCents;
      totalSpentCents += receiptTotalCents;
    }
  }

  const netBalances: Record<string, number> = {};
  const summaries: PersonSummary[] = participants.map((name) => {
    const totalPaidCents = paidByPerson[name]!;
    const totalConsumedCents = consumedByPerson[name]!;
    const netBalanceCents = totalPaidCents - totalConsumedCents;
    netBalances[name] = netBalanceCents;
    return {
      name,
      totalPaidCents,
      totalConsumedCents,
      netBalanceCents,
      breakdown: breakdownByPerson[name]!,
    };
  });

  const settlementMode: SettlementMode = input.settlementMode ?? "simple";
  let resolvedCollector: string | null = null;

  const solved = (() => {
    if (settlementMode === "minimal") {
      return solveMinimumTransfers(netBalances);
    }
    if (settlementMode === "collector") {
      const candidate =
        input.collectorName && participantSet.has(input.collectorName)
          ? input.collectorName
          : [...summaries].sort(
              (a, b) => b.netBalanceCents - a.netBalanceCents || a.name.localeCompare(b.name),
            )[0]!.name;
      resolvedCollector = candidate;
      return solveCollectorHub(netBalances, candidate);
    }
    return solveDirectPairwise(pairwiseGross, netBalances);
  })();

  const shareableText = formatShareableSummary({
    currency,
    totalSpentCents,
    settlementMode,
    collectorName: resolvedCollector,
    language: input.language ?? "en",
    transfers: solved.transfers,
    summaries,
    includeBreakdown: false,
  });

  return {
    currency,
    totalSpentCents,
    settlementMode,
    collectorName: resolvedCollector,
    transfers: solved.transfers,
    summaries,
    solverMode: solved.solverMode,
    shareableText,
  };
}
