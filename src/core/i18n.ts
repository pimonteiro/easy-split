import type { Language, SettlementMode } from "./types.ts";

export interface Translations {
  appSubtitle: string;
  switchToDark: string;
  switchToLight: string;
  loadExample: string;
  importBtn: string;
  exportBtn: string;
  resetBtn: string;

  groupCurrencyTitle: string;
  groupCurrencySubtitle: string;
  currencyLabel: string;
  addFriendPlaceholder: string;
  addBtn: string;
  noFriendsYet: string;
  errFriendNameRequired: string;
  errFriendDuplicate: (name: string) => string;
  errFriendUsedInExpense: (name: string, expenseTitle: string) => string;

  expensesTitle: (count: number) => string;
  sharedExpenseBtn: string;
  itemizedReceiptBtn: string;
  noExpensesTitle: string;
  noExpensesHint: string;
  sharedTag: (count: number) => string;
  itemizedTag: (count: number) => string;
  paidByLabel: string;
  splitLabel: string;

  newSharedExpense: string;
  editSharedExpense: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  amountLabel: (currency: string) => string;
  perPersonSuffix: string;
  splitEquallyAmong: (selected: number, total: number) => string;
  allBtn: string;
  noneBtn: string;
  cancelBtn: string;
  addExpenseBtn: string;
  saveExpenseBtn: string;
  defaultSharedTitle: string;
  errSelectPayer: string;
  errSelectSplitFriend: string;

  newItemizedReceipt: string;
  editItemizedReceipt: string;
  receiptTitleLabel: string;
  receiptTitlePlaceholder: string;
  itemPlaceholder: (index: number) => string;
  modeTotal: string;
  modeUnitQty: string;
  unitPlaceholder: string;
  addItemBtn: string;
  receiptSubtotal: string;
  addReceiptBtn: string;
  saveReceiptBtn: string;
  defaultReceiptTitle: string;
  errSelectReceiptPayer: string;
  errAddReceiptItem: string;
  errItemMissingConsumer: (label: string) => string;

  unableToCompute: string;
  addFriendsToSeeResults: string;
  settlementTransfers: string;
  totalSpent: string;
  transferCount: (count: number) => string;
  listView: string;
  matrixView: string;
  modeSimpleLabel: string;
  modeSimpleHint: string;
  modeMinimalLabel: string;
  modeMinimalHint: string;
  modeCollectorLabel: string;
  modeCollectorHint: string;
  organizerLabel: string;
  allSettledBanner: string;
  matrixCornerHeader: string;
  matrixTotalOut: string;
  matrixTotalIn: string;
  includeItemDetails: string;
  shareLink: string;
  linkCopied: string;
  copySummary: string;
  copied: string;
  perPersonBreakdown: string;
  paidWord: string;
  consumedWord: string;
  noItemsConsumed: string;

  summaryHeader: (totalFormatted: string, count: number) => string;
  summaryModeLine: (modeText: string) => string;
  summaryModeMinimal: string;
  summaryModeCollector: (collectorName: string | null | undefined) => string;
  summaryModeSimple: string;
  summaryAllSettled: string;
  summaryTransfersHeader: (count: number) => string;
  summaryBreakdownHeader: string;
  summaryPersonLine: (name: string, paid: string, consumed: string, net: string) => string;
}

const EN: Translations = {
  appSubtitle: "Fair splits from shared bills & itemized receipts",
  switchToDark: "Switch to dark mode",
  switchToLight: "Switch to light mode",
  loadExample: "Load Example",
  importBtn: "Import",
  exportBtn: "Export",
  resetBtn: "Reset",

  groupCurrencyTitle: "Group & Currency",
  groupCurrencySubtitle: "Add everyone participating in this split",
  currencyLabel: "Currency",
  addFriendPlaceholder: "Add friend (e.g. Elena)",
  addBtn: "Add",
  noFriendsYet: "No friends added yet.",
  errFriendNameRequired: "Enter a friend's name.",
  errFriendDuplicate: (name) => `"${name}" is already in the group.`,
  errFriendUsedInExpense: (name, title) =>
    `Cannot remove ${name} while used in "${title}". Edit or delete that expense first.`,

  expensesTitle: (count) => `Expenses (${count})`,
  sharedExpenseBtn: "Shared Expense",
  itemizedReceiptBtn: "Itemized Receipt",
  noExpensesTitle: "No expenses added yet",
  noExpensesHint: "Add a shared expense or an itemized receipt above to calculate the split.",
  sharedTag: (count) => `Shared (${count})`,
  itemizedTag: (count) => `Itemized (${count} items)`,
  paidByLabel: "Paid by",
  splitLabel: "Split",

  newSharedExpense: "New Shared Expense",
  editSharedExpense: "Edit Shared Expense",
  descriptionLabel: "Description",
  descriptionPlaceholder: "e.g. Airbnb, Taxi",
  amountLabel: (currency) => `Amount (${currency})`,
  perPersonSuffix: "/ person",
  splitEquallyAmong: (selected, total) => `Split equally among (${selected}/${total})`,
  allBtn: "All",
  noneBtn: "None",
  cancelBtn: "Cancel",
  addExpenseBtn: "Add Expense",
  saveExpenseBtn: "Save Expense",
  defaultSharedTitle: "Shared Expense",
  errSelectPayer: "Select who paid for this expense.",
  errSelectSplitFriend: "Select at least one friend to split with.",

  newItemizedReceipt: "New Itemized Receipt",
  editItemizedReceipt: "Edit Itemized Receipt",
  receiptTitleLabel: "Receipt Title",
  receiptTitlePlaceholder: "e.g. Friday Dinner, Supermarket",
  itemPlaceholder: (idx) => `Item #${idx} (e.g. Burger, Beer)`,
  modeTotal: "Total",
  modeUnitQty: "Unit × Qty",
  unitPlaceholder: "Unit",
  addItemBtn: "Add Item",
  receiptSubtotal: "Receipt subtotal:",
  addReceiptBtn: "Add Receipt",
  saveReceiptBtn: "Save Receipt",
  defaultReceiptTitle: "Itemized Receipt",
  errSelectReceiptPayer: "Select who paid for this receipt.",
  errAddReceiptItem: "Add at least one item to the receipt.",
  errItemMissingConsumer: (label) =>
    `${label}: select at least one friend who consumed this item.`,

  unableToCompute: "Unable to compute split",
  addFriendsToSeeResults: "Add friends and expenses to see results",
  settlementTransfers: "Settlement Transfers",
  totalSpent: "Total spent:",
  transferCount: (count) => `${count} ${count === 1 ? "transfer" : "transfers"}`,
  listView: "List",
  matrixView: "Matrix",
  modeSimpleLabel: "Simple",
  modeSimpleHint: "Pay each person whose bills you shared (direct pairs netted).",
  modeMinimalLabel: "Min Transfers",
  modeMinimalHint: "Fewest total transfers across the whole group.",
  modeCollectorLabel: "Organizer Pool",
  modeCollectorHint: "Everyone settles through one chosen organizer.",
  organizerLabel: "Organizer:",
  allSettledBanner: "All settled — nobody owes anything!",
  matrixCornerHeader: "Pays ↓ / To →",
  matrixTotalOut: "Total Out",
  matrixTotalIn: "Total In",
  includeItemDetails: "Include item details in summary",
  shareLink: "Share Link",
  linkCopied: "Link Copied",
  copySummary: "Copy Summary for Chat",
  copied: "Copied!",
  perPersonBreakdown: "Per-Person Breakdown",
  paidWord: "Paid",
  consumedWord: "Consumed",
  noItemsConsumed: "No items consumed.",

  summaryHeader: (total, count) => `easy-split Summary — Total: ${total} (${count} people)`,
  summaryModeLine: (mode) => `Mode: ${mode}`,
  summaryModeMinimal: "Minimum transfers",
  summaryModeCollector: (name) => (name ? `Organizer pool (${name})` : "Organizer pool"),
  summaryModeSimple: "Simple (direct per bill)",
  summaryAllSettled: "Transfers: All settled — no transfers needed!",
  summaryTransfersHeader: (count) => `Transfers (${count}):`,
  summaryBreakdownHeader: "Per-person breakdown:",
  summaryPersonLine: (name, paid, consumed, net) =>
    `• ${name}: paid ${paid} | consumed ${consumed} | net ${net}`,
};

const PT: Translations = {
  appSubtitle: "Divisões justas de despesas partilhadas e talões por item",
  switchToDark: "Mudar para modo escuro",
  switchToLight: "Mudar para modo claro",
  loadExample: "Carregar Exemplo",
  importBtn: "Importar",
  exportBtn: "Exportar",
  resetBtn: "Limpar",

  groupCurrencyTitle: "Grupo e Moeda",
  groupCurrencySubtitle: "Adiciona todas as pessoas que participam na divisão",
  currencyLabel: "Moeda",
  addFriendPlaceholder: "Adicionar amigo (ex.: Sofia)",
  addBtn: "Adicionar",
  noFriendsYet: "Ainda não há amigos adicionados.",
  errFriendNameRequired: "Introduz o nome do amigo.",
  errFriendDuplicate: (name) => `"${name}" já está no grupo.`,
  errFriendUsedInExpense: (name, title) =>
    `Não é possível remover ${name} enquanto estiver em "${title}". Edita ou apaga essa despesa primeiro.`,

  expensesTitle: (count) => `Despesas (${count})`,
  sharedExpenseBtn: "Despesa Partilhada",
  itemizedReceiptBtn: "Talão por Item",
  noExpensesTitle: "Ainda não há despesas",
  noExpensesHint: "Adiciona uma despesa partilhada ou um talão por item acima para calcular.",
  sharedTag: (count) => `Partilhada (${count})`,
  itemizedTag: (count) => `Por item (${count} itens)`,
  paidByLabel: "Pago por",
  splitLabel: "Divisão",

  newSharedExpense: "Nova Despesa Partilhada",
  editSharedExpense: "Editar Despesa Partilhada",
  descriptionLabel: "Descrição",
  descriptionPlaceholder: "ex.: Alojamento, Táxi",
  amountLabel: (currency) => `Valor (${currency})`,
  perPersonSuffix: "/ pessoa",
  splitEquallyAmong: (selected, total) => `Dividir igualmente por (${selected}/${total})`,
  allBtn: "Todos",
  noneBtn: "Nenhum",
  cancelBtn: "Cancelar",
  addExpenseBtn: "Adicionar Despesa",
  saveExpenseBtn: "Guardar Despesa",
  defaultSharedTitle: "Despesa Partilhada",
  errSelectPayer: "Seleciona quem pagou esta despesa.",
  errSelectSplitFriend: "Seleciona pelo menos uma pessoa para dividir.",

  newItemizedReceipt: "Novo Talão por Item",
  editItemizedReceipt: "Editar Talão por Item",
  receiptTitleLabel: "Título do Talão",
  receiptTitlePlaceholder: "ex.: Jantar de Sexta, Supermercado",
  itemPlaceholder: (idx) => `Item #${idx} (ex.: Hambúrguer, Cerveja)`,
  modeTotal: "Total",
  modeUnitQty: "Unit. × Qtd.",
  unitPlaceholder: "Unit.",
  addItemBtn: "Adicionar Item",
  receiptSubtotal: "Subtotal do talão:",
  addReceiptBtn: "Adicionar Talão",
  saveReceiptBtn: "Guardar Talão",
  defaultReceiptTitle: "Talão por Item",
  errSelectReceiptPayer: "Seleciona quem pagou este talão.",
  errAddReceiptItem: "Adiciona pelo menos um item ao talão.",
  errItemMissingConsumer: (label) =>
    `${label}: seleciona pelo menos uma pessoa que consumiu este item.`,

  unableToCompute: "Não foi possível calcular a divisão",
  addFriendsToSeeResults: "Adiciona amigos e despesas para ver os resultados",
  settlementTransfers: "Transferências de Acerto",
  totalSpent: "Total gasto:",
  transferCount: (count) => `${count} ${count === 1 ? "transferência" : "transferências"}`,
  listView: "Lista",
  matrixView: "Matriz",
  modeSimpleLabel: "Simples",
  modeSimpleHint: "Pagar diretamente a quem pagou as contas em que participaste.",
  modeMinimalLabel: "Mín. Transf.",
  modeMinimalHint: "Menor número possível de transferências no grupo.",
  modeCollectorLabel: "Organizador",
  modeCollectorHint: "Todos acertam contas através de um único organizador.",
  organizerLabel: "Organizador:",
  allSettledBanner: "Tudo acertado — ninguém deve nada!",
  matrixCornerHeader: "Paga ↓ / Para →",
  matrixTotalOut: "Total Pago",
  matrixTotalIn: "Total Recebido",
  includeItemDetails: "Incluir detalhe dos itens no resumo",
  shareLink: "Partilhar Link",
  linkCopied: "Link Copiado",
  copySummary: "Copiar Resumo para o Chat",
  copied: "Copiado!",
  perPersonBreakdown: "Resumo por Pessoa",
  paidWord: "Pagou",
  consumedWord: "Consumiu",
  noItemsConsumed: "Nenhum item consumido.",

  summaryHeader: (total, count) => `Resumo easy-split — Total: ${total} (${count} pessoas)`,
  summaryModeLine: (mode) => `Modo: ${mode}`,
  summaryModeMinimal: "Transferências mínimas",
  summaryModeCollector: (name) => (name ? `Organizador (${name})` : "Organizador"),
  summaryModeSimple: "Simples (direto por conta)",
  summaryAllSettled: "Transferências: Tudo acertado — sem transferências necessárias!",
  summaryTransfersHeader: (count) => `Transferências (${count}):`,
  summaryBreakdownHeader: "Resumo por pessoa:",
  summaryPersonLine: (name, paid, consumed, net) =>
    `• ${name}: pagou ${paid} | consumiu ${consumed} | saldo ${net}`,
};

export function getTranslations(language: Language = "en"): Translations {
  return language === "pt" ? PT : EN;
}

export function getModeLabel(
  language: Language,
  mode: SettlementMode | undefined,
  collectorName: string | null | undefined,
): string {
  const t = getTranslations(language);
  if (mode === "minimal") return t.summaryModeMinimal;
  if (mode === "collector") return t.summaryModeCollector(collectorName);
  return t.summaryModeSimple;
}
