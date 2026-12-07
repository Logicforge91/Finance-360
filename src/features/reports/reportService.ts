import type { Budget, Goal, Transaction, TransactionType, WorkspaceMember } from "../../types/finance.ts";
import { canViewRecord } from "../../services/accessControl.ts";

export type ReportScope = "authorized" | "mine" | "shared";
export type ReportTransactionType = "all" | TransactionType;

export type ReportFilters = {
  startDate: string;
  endDate: string;
  account: string;
  category: string;
  member: string;
  transactionType: ReportTransactionType;
  scope: ReportScope;
};

export type ReportTotals = {
  income: number;
  expenseGross: number;
  refunds: number;
  expenses: number;
  transfers: number;
  cashFlow: number;
};

export type MonthlyReportRow = {
  key: string;
  label: string;
  income: number;
  expenses: number;
  cashFlow: number;
};

export type CategoryReportRow = {
  category: string;
  expenses: number;
  share: number;
};

export type BudgetReportRow = {
  id: string;
  name: string;
  period: string;
  allocated: number;
  spent: number;
  remaining: number;
  utilization: number;
};

export type SavingsReportRow = {
  id: string;
  name: string;
  target: number;
  contributions: number;
  withdrawals: number;
  net: number;
  progress: number;
};

export function selectReportTransactions(transactions: Transaction[], filters: ReportFilters, member?: WorkspaceMember) {
  return transactions.filter((transaction) => {
    if (!isAuthorizedTransaction(transaction, member, filters.scope)) return false;
    const transactionDate = parseReportDate(transaction.date);
    if (!transactionDate || transactionDate < filters.startDate || transactionDate > filters.endDate) return false;
    if (filters.account !== "All accounts" && transaction.account !== filters.account) return false;
    if (filters.category !== "All categories" && transaction.category !== filters.category) return false;
    if (filters.member !== "Everyone" && transaction.member !== filters.member) return false;
    if (filters.transactionType !== "all" && transaction.type !== filters.transactionType) return false;
    return true;
  });
}

export function selectReportBudgets(budgets: Budget[], member?: WorkspaceMember) {
  if (!member || member.status !== "active" || !member.access.viewReports) return [];
  return budgets.filter((budget) => budget.scope === "Family" ? member.access.viewSharedRecords : member.access.manageOwnRecords && budget.scope === member.name);
}

export function selectReportGoals(goals: Goal[], member?: WorkspaceMember) {
  if (!member || member.status !== "active" || !member.access.viewReports) return [];
  return goals.filter((goal) => canViewRecord(member, goal.visibility, goal.owner));
}

export function summarizeReportTransactions(transactions: Transaction[]): ReportTotals {
  return transactions.reduce((totals, transaction) => {
    const amount = Math.abs(parseTransactionAmount(transaction.amount));
    if (transaction.type === "income") return { ...totals, income: totals.income + amount };
    if (transaction.type === "expense") return { ...totals, expenseGross: totals.expenseGross + amount };
    if (transaction.type === "refund") return { ...totals, refunds: totals.refunds + amount };
    if (transaction.type === "transfer") return { ...totals, transfers: totals.transfers + amount };
    return totals;
  }, { income: 0, expenseGross: 0, refunds: 0, expenses: 0, transfers: 0, cashFlow: 0 });
}

export function finalizeReportTotals(totals: ReportTotals): ReportTotals {
  const expenses = Math.max(0, totals.expenseGross - totals.refunds);
  return { ...totals, expenses, cashFlow: totals.income - expenses };
}

export function buildMonthlyReportRows(transactions: Transaction[], startDate: string, endDate: string) {
  const rows = new Map<string, MonthlyReportRow>();
  for (const transaction of transactions) {
    const date = parseReportDate(transaction.date);
    if (!date || date < startDate || date > endDate || transaction.type === "transfer") continue;
    const key = date.slice(0, 7);
    const current = rows.get(key) || { key, label: formatMonthLabel(key), income: 0, expenses: 0, cashFlow: 0 };
    const amount = Math.abs(parseTransactionAmount(transaction.amount));
    if (transaction.type === "income") current.income += amount;
    if (transaction.type === "expense") current.expenses += amount;
    if (transaction.type === "refund") current.expenses -= amount;
    current.cashFlow = current.income - current.expenses;
    rows.set(key, current);
  }
  return [...rows.values()].sort((left, right) => left.key.localeCompare(right.key));
}

export function buildCategoryReportRows(transactions: Transaction[]) {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== "expense" && transaction.type !== "refund") continue;
    const amount = Math.abs(parseTransactionAmount(transaction.amount)) * (transaction.type === "refund" ? -1 : 1);
    totals.set(transaction.category, Math.max(0, (totals.get(transaction.category) || 0) + amount));
  }
  const total = [...totals.values()].reduce((sum, amount) => sum + amount, 0);
  return [...totals.entries()].map(([category, expenses]) => ({ category, expenses, share: total > 0 ? (expenses / total) * 100 : 0 })).sort((left, right) => right.expenses - left.expenses);
}

export function buildBudgetReportRows(budgets: Budget[], transactions: Transaction[]) {
  return budgets.map((budget) => {
    const allocations = budget.allocations.map((allocation) => {
      const spent = transactions.filter((transaction) => transaction.category === allocation.category && (transaction.type === "expense" || transaction.type === "refund")).reduce((total, transaction) => total + (transaction.type === "refund" ? -Math.abs(parseTransactionAmount(transaction.amount)) : Math.abs(parseTransactionAmount(transaction.amount))), 0);
      return { limit: allocation.limit, spent: Math.max(0, spent) };
    });
    const allocated = allocations.reduce((total, allocation) => total + allocation.limit, 0);
    const spent = allocations.reduce((total, allocation) => total + allocation.spent, 0);
    return { id: budget.id, name: budget.name, period: budget.period, allocated, spent, remaining: allocated - spent, utilization: allocated > 0 ? (spent / allocated) * 100 : 0 };
  });
}

export function buildSavingsReportRows(goals: Goal[], startDate: string, endDate: string) {
  return goals.map((goal) => {
    const contributions = goal.contributions.filter((contribution) => contribution.date >= startDate && contribution.date <= endDate && contribution.type !== "withdrawal").reduce((total, contribution) => total + contribution.amount, 0);
    const withdrawals = goal.contributions.filter((contribution) => contribution.date >= startDate && contribution.date <= endDate && contribution.type === "withdrawal").reduce((total, contribution) => total + contribution.amount, 0);
    const allTimeNet = goal.contributions.reduce((total, contribution) => total + (contribution.type === "withdrawal" ? -contribution.amount : contribution.amount), 0);
    return { id: goal.id, name: goal.name, target: goal.target, contributions, withdrawals, net: contributions - withdrawals, progress: goal.target > 0 ? Math.min(100, Math.max(0, (allTimeNet / goal.target) * 100)) : 0 };
  }).filter((row) => row.contributions > 0 || row.withdrawals > 0 || row.target > 0);
}

export function buildExportRows(transactions: Transaction[]) {
  return transactions.map((transaction) => ({ date: parseReportDate(transaction.date) || transaction.date, description: transaction.description || transaction.merchant, type: transaction.type, amount: transaction.amount, category: transaction.category, account: transaction.account || "—", member: transaction.member || transaction.owner || "—", visibility: transaction.visibility === "private" ? "Private" : "Shared" }));
}

export function parseTransactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

export function parseReportDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  if (value.toLowerCase().startsWith("today")) return todayKey();
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  const date = new Date(timestamp);
  return todayKey(date);
}

export function formatMonthLabel(key: string) {
  const date = new Date(`${key}-01T00:00:00`);
  return Number.isNaN(date.getTime()) ? key : new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
}

function isAuthorizedTransaction(transaction: Transaction, member: WorkspaceMember | undefined, scope: ReportScope) {
  if (!member || member.status !== "active" || !member.access.viewReports) return false;
  const isMine = (transaction.owner || transaction.member) === member.name;
  if (!canViewRecord(member, transaction.visibility || "shared", transaction.owner || transaction.member)) return false;
  const isShared = transaction.visibility !== "private" && member.access.viewSharedRecords;
  if (scope === "mine") return isMine;
  if (scope === "shared") return isShared;
  return isMine || isShared;
}

function todayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
