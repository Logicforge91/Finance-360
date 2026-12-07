import type { Transaction } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";

export type TransactionDraft = Partial<Transaction> & {
  amount: number;
  date: string;
  type: Transaction["type"];
};

type IdFactory = () => string;

export function createTransactionId() {
  return `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function validateTransactionDraft(draft: TransactionDraft) {
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) throw new Error("Transaction amount must be positive.");
  if (!draft.date) throw new Error("Choose a transaction date.");
  if (draft.type === "transfer" && (!draft.account || !draft.destinationAccount || draft.account === draft.destinationAccount)) throw new Error("Transfers need different source and destination accounts.");
}

function transactionVisuals(type: Transaction["type"]) {
  return {
    icon: type === "transfer" ? "split" : type === "income" || type === "refund" ? "briefcase" : "receipt",
    color: type === "income" || type === "refund" ? "blue" : type === "transfer" ? "purple" : "mint",
  };
}

export function buildTransactionRecords(draft: TransactionDraft, idFactory: IdFactory = createTransactionId): Transaction[] {
  validateTransactionDraft(draft);
  const merchant = draft.description || draft.merchant || "Account transfer";
  const visuals = transactionVisuals(draft.type);
  const base = {
    merchant,
    category: draft.category || (draft.type === "transfer" ? "Transfer" : "Other"),
    date: draft.date,
    type: draft.type,
    icon: visuals.icon,
    color: visuals.color,
    member: draft.member || draft.owner || "Alex Morgan",
    owner: draft.owner || draft.member || "Alex Morgan",
    visibility: draft.visibility || "shared",
    status: "posted" as const,
    description: draft.description || merchant,
    notes: draft.notes,
    receiptName: draft.receiptName,
  };
  const formattedAmount = formatCurrency(Math.abs(draft.amount));

  if (draft.type === "transfer") {
    const outgoingId = idFactory();
    const incomingId = idFactory();
    return [
      { ...base, id: outgoingId, amount: `-${formattedAmount}`, account: draft.account, destinationAccount: draft.destinationAccount, linkedTransactionId: incomingId },
      { ...base, id: incomingId, amount: `+${formattedAmount}`, account: draft.destinationAccount, destinationAccount: draft.account, linkedTransactionId: outgoingId },
    ];
  }

  const sign = draft.type === "income" || draft.type === "refund" ? "+" : "-";
  return [{ ...base, id: idFactory(), amount: sign + formattedAmount, account: draft.account }];
}

export function updateTransactionRecords(current: Transaction[], editingTransaction: Transaction, draft: TransactionDraft): Transaction[] {
  validateTransactionDraft(draft);
  const sign = draft.type === "transfer"
    ? (editingTransaction.amount.trim().startsWith("+") ? "+" : "-")
    : draft.type === "income" || draft.type === "refund" ? "+" : "-";
  const formattedAmount = formatCurrency(Math.abs(draft.amount));
  const updated: Transaction = {
    ...editingTransaction,
    ...draft,
    merchant: draft.description || editingTransaction.merchant,
    amount: sign + formattedAmount,
    status: "posted",
    linkedTransactionId: draft.type === "transfer" ? editingTransaction.linkedTransactionId : undefined,
  };

  return current
    .filter((transaction) => !(transaction.id === editingTransaction.linkedTransactionId && draft.type !== "transfer"))
    .map((transaction) => {
      if (transaction.id === editingTransaction.id) return updated;
      if (draft.type === "transfer" && transaction.id === editingTransaction.linkedTransactionId) {
        return {
          ...updated,
          id: transaction.id,
          account: draft.destinationAccount,
          destinationAccount: draft.account,
          amount: (sign === "+" ? "-" : "+") + formattedAmount,
          linkedTransactionId: editingTransaction.id,
        };
      }
      return transaction;
    });
}

export function deleteTransactionRecords(current: Transaction[], transaction: Transaction) {
  const linkedIds = [transaction.id, transaction.linkedTransactionId].filter(Boolean);
  return current.filter((record) => !linkedIds.includes(record.id));
}

export function buildImportedTransactionRecords(rows: TransactionDraft[], idFactory: IdFactory = createTransactionId) {
  return rows.flatMap((row) => buildTransactionRecords({
    ...row,
    description: row.merchant || row.description || "Imported transaction",
    merchant: row.merchant || row.description || "Imported transaction",
  }, idFactory));
}
