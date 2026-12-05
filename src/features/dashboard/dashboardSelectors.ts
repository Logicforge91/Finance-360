import type { Transaction } from "../../types/finance.ts";

export type DashboardFilters = {
  member: string;
  account: string;
  view: string;
};

export function parseTransactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

export function selectDashboardTransactions(transactions: Transaction[], filters: DashboardFilters) {
  return transactions.filter((transaction) => {
    const memberMatches = filters.member === "Everyone" || transaction.member === filters.member;
    const accountMatches = filters.account === "All accounts" || transaction.account === filters.account;
    const viewMatches = filters.view === "Shared view" ? transaction.visibility !== "private" : transaction.visibility === "private";
    return memberMatches && accountMatches && viewMatches;
  });
}

export function selectDashboardTotals(transactions: Transaction[]) {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const expenseTotal = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const refundTotal = transactions
    .filter((transaction) => transaction.type === "refund")
    .reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const expenses = Math.max(0, expenseTotal - refundTotal);

  return { income, expenses, surplus: income - expenses };
}
