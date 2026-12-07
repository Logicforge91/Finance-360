import type { Account, AccountDraft, AccountTransferDraft, Transaction } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";

export function createAccountId() {
  return `acct-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function upsertAccount(accounts: Account[], draft: AccountDraft, existingId?: string) {
  if (existingId) return accounts.map((account) => account.id === existingId ? { ...account, ...draft } : account);
  return [{ ...draft, id: createAccountId(), archived: false }, ...accounts];
}

export function toggleAccountArchived(accounts: Account[], accountId: string) {
  return accounts.map((account) => account.id === accountId ? { ...account, archived: !account.archived } : account);
}

export function reconcileAccount(accounts: Account[], accountId: string, statementBalance: number) {
  return accounts.map((account) => account.id === accountId
    ? { ...account, reconciledBalance: statementBalance, lastReconciledAt: "Just now" }
    : account);
}

export function transactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

export function calculateAccountBalance(account: Account, transactions: Transaction[], canViewPrivate = true) {
  return transactions.reduce((balance, transaction) => {
    if (!canViewPrivate && transaction.visibility === "private") return balance;
    if (transaction.account !== account.name) return balance;
    const amount = transactionAmount(transaction.amount);
    if (account.type !== "credit_card") return balance + amount;
    if (transaction.type === "expense") return balance + Math.abs(amount);
    if (transaction.type === "refund") return balance - Math.abs(amount);
    if (transaction.type === "transfer") return balance + (amount > 0 ? -Math.abs(amount) : Math.abs(amount));
    return balance - amount;
  }, account.openingBalance);
}

export function buildAccountTransferTransactions(draft: AccountTransferDraft): Transaction[] {
  if (!draft.sourceAccount || !draft.destinationAccount || draft.sourceAccount === draft.destinationAccount) throw new Error("Choose different source and destination accounts.");
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) throw new Error("Transfer amount must be positive.");
  const formattedAmount = formatCurrency(Math.abs(draft.amount));
  const outgoingId = `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const incomingId = `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const base = {
    merchant: draft.description || "Account transfer",
    category: "Transfer",
    date: draft.date,
    type: "transfer" as const,
    icon: "split",
    color: "purple",
    member: draft.owner || "Alex Morgan",
    owner: draft.owner || "Alex Morgan",
    visibility: "shared" as const,
    status: "posted" as const,
    description: draft.description || "Account transfer",
  };

  return [
    { ...base, id: outgoingId, amount: `-${formattedAmount}`, account: draft.sourceAccount, destinationAccount: draft.destinationAccount, linkedTransactionId: incomingId },
    { ...base, id: incomingId, amount: `+${formattedAmount}`, account: draft.destinationAccount, destinationAccount: draft.sourceAccount, linkedTransactionId: outgoingId },
  ];
}
