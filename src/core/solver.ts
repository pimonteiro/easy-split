import type { SolverMode, Transfer } from "./types.ts";

export interface SolverOutput {
  transfers: Transfer[];
  solverMode: SolverMode;
}

interface BalanceEntry {
  name: string;
  amount: number;
}

const EXACT_DP_LIMIT = 14;

/**
 * Greedily matches largest debtor with largest creditor inside a zero-sum group.
 */
function settleGroupGreedy(entries: BalanceEntry[]): Transfer[] {
  const debtors = entries
    .filter((e) => e.amount < 0)
    .map((e) => ({ name: e.name, debt: -e.amount }));
  const creditors = entries
    .filter((e) => e.amount > 0)
    .map((e) => ({ name: e.name, credit: e.amount }));

  debtors.sort((a, b) => b.debt - a.debt || a.name.localeCompare(b.name));
  creditors.sort((a, b) => b.credit - a.credit || a.name.localeCompare(b.name));

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]!;
    const creditor = creditors[j]!;
    const amount = Math.min(debtor.debt, creditor.credit);

    if (amount > 0) {
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amountCents: amount,
      });
    }

    debtor.debt -= amount;
    creditor.credit -= amount;

    if (debtor.debt === 0) i += 1;
    if (creditor.credit === 0) j += 1;
  }

  return transfers;
}

/**
 * Exact minimum-transfer solver for small remaining sets via bitmask DP over minimal zero-sum subsets.
 * Partitioning k balances into the maximum number m of zero-sum subsets yields exactly k - m transfers.
 */
function solveExactSubsetDP(entries: BalanceEntry[]): Transfer[] {
  const k = entries.length;
  const fullMask = (1 << k) - 1;
  const subsetSum = new Int32Array(1 << k);

  for (let mask = 1; mask <= fullMask; mask += 1) {
    const lsb = mask & -mask;
    const bit = Math.clz32(lsb) ^ 31;
    subsetSum[mask] = subsetSum[mask ^ lsb]! + entries[bit]!.amount;
  }

  // Collect minimal non-empty zero-sum subsets (no proper non-empty zero-sum submask).
  const minimalZeroMasks: number[] = [];
  const zeroMasks: number[] = [];

  for (let mask = 1; mask <= fullMask; mask += 1) {
    if (subsetSum[mask] !== 0) continue;
    zeroMasks.push(mask);
    let isMinimal = true;
    for (const z of minimalZeroMasks) {
      if ((mask & z) === z) {
        isMinimal = false;
        break;
      }
    }
    if (isMinimal) {
      minimalZeroMasks.push(mask);
    }
  }

  const dp = new Int16Array(1 << k).fill(-1);
  const choice = new Int32Array(1 << k);
  dp[0] = 0;

  for (const mask of zeroMasks) {
    for (const z of minimalZeroMasks) {
      if ((mask & z) !== z) continue;
      const prev = mask ^ z;
      if (dp[prev]! >= 0 && dp[prev]! + 1 > dp[mask]!) {
        dp[mask] = dp[prev]! + 1;
        choice[mask] = z;
      }
    }
  }

  const transfers: Transfer[] = [];
  let cur = fullMask;

  while (cur > 0) {
    const groupMask = choice[cur]!;
    if (groupMask === 0) {
      // Defensive fallback; mathematically unreachable when sum(entries) === 0.
      const rest: BalanceEntry[] = [];
      for (let bit = 0; bit < k; bit += 1) {
        if ((cur & (1 << bit)) !== 0) {
          rest.push(entries[bit]!);
        }
      }
      transfers.push(...settleGroupGreedy(rest));
      break;
    }

    const group: BalanceEntry[] = [];
    for (let bit = 0; bit < k; bit += 1) {
      if ((groupMask & (1 << bit)) !== 0) {
        group.push(entries[bit]!);
      }
    }
    transfers.push(...settleGroupGreedy(group));
    cur ^= groupMask;
  }

  return transfers;
}

function verifySettlement(balances: Record<string, number>, transfers: Transfer[]): void {
  const settled: Record<string, number> = { ...balances };
  for (const t of transfers) {
    if (t.amountCents <= 0) {
      throw new Error("Solver produced a non-positive transfer.");
    }
    settled[t.from] = (settled[t.from] ?? 0) + t.amountCents;
    settled[t.to] = (settled[t.to] ?? 0) - t.amountCents;
  }
  for (const [person, rem] of Object.entries(settled)) {
    if (rem !== 0) {
      throw new Error(`Settlement verification failed for ${person}: remaining ${rem} cents.`);
    }
  }
}

function sortTransfers(transfers: Transfer[]): Transfer[] {
  return transfers.sort(
    (a, b) =>
      a.from.localeCompare(b.from) ||
      a.to.localeCompare(b.to) ||
      b.amountCents - a.amountCents,
  );
}

/**
 * Computes settlement transfers that bring all net balances to zero while minimizing transfer count.
 */
export function solveMinimumTransfers(balances: Record<string, number>): SolverOutput {
  const entries = Object.entries(balances)
    .filter(([, amount]) => amount !== 0)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const totalBalance = entries.reduce((sum, entry) => sum + entry.amount, 0);
  if (totalBalance !== 0) {
    throw new Error(`Net balances must sum to zero (got ${totalBalance} cents).`);
  }

  if (entries.length === 0) {
    return { transfers: [], solverMode: "exact" };
  }

  // Step 1: Cancel exact-opposite (+x / -x) pairs immediately (always preserves optimality).
  const transfers: Transfer[] = [];
  const used = new Set<number>();

  for (let i = 0; i < entries.length; i += 1) {
    if (used.has(i)) continue;
    const a = entries[i]!;
    if (a.amount <= 0) continue;

    for (let j = 0; j < entries.length; j += 1) {
      if (used.has(j)) continue;
      const b = entries[j]!;
      if (b.amount === -a.amount) {
        used.add(i);
        used.add(j);
        transfers.push({
          from: b.name,
          to: a.name,
          amountCents: a.amount,
        });
        break;
      }
    }
  }

  const remaining = entries.filter((_, idx) => !used.has(idx));
  let solverMode: SolverMode = "exact";

  if (remaining.length > 0) {
    if (remaining.length <= EXACT_DP_LIMIT) {
      transfers.push(...solveExactSubsetDP(remaining));
    } else {
      solverMode = "greedy_fallback";
      transfers.push(...settleGroupGreedy(remaining));
    }
  }

  sortTransfers(transfers);
  verifySettlement(balances, transfers);

  return { transfers, solverMode };
}

/**
 * Simple (Direct) mode: nets only direct two-way debts between each pair of friends
 * based on who consumed from whose bills, without redirecting debts across third parties.
 */
export function solveDirectPairwise(
  pairwiseGross: Record<string, Record<string, number>>,
  balances: Record<string, number>,
): SolverOutput {
  const names = Object.keys(balances).sort((a, b) => a.localeCompare(b));
  const transfers: Transfer[] = [];

  for (let i = 0; i < names.length; i += 1) {
    const a = names[i]!;
    for (let j = i + 1; j < names.length; j += 1) {
      const b = names[j]!;
      const aOwesB = pairwiseGross[a]?.[b] ?? 0;
      const bOwesA = pairwiseGross[b]?.[a] ?? 0;
      const net = aOwesB - bOwesA;

      if (net > 0) {
        transfers.push({ from: a, to: b, amountCents: net });
      } else if (net < 0) {
        transfers.push({ from: b, to: a, amountCents: -net });
      }
    }
  }

  sortTransfers(transfers);
  verifySettlement(balances, transfers);

  return { transfers, solverMode: "direct_pairwise" };
}

/**
 * Central Organizer mode: every debtor pays the collector and the collector pays every other creditor.
 */
export function solveCollectorHub(
  balances: Record<string, number>,
  collector: string,
): SolverOutput {
  if (!(collector in balances)) {
    throw new Error(`Unknown collector "${collector}".`);
  }

  const transfers: Transfer[] = [];
  for (const [person, net] of Object.entries(balances)) {
    if (person === collector || net === 0) continue;
    if (net < 0) {
      transfers.push({ from: person, to: collector, amountCents: -net });
    } else {
      transfers.push({ from: collector, to: person, amountCents: net });
    }
  }

  sortTransfers(transfers);
  verifySettlement(balances, transfers);

  return { transfers, solverMode: "collector_hub" };
}
