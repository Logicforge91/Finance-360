import type { Transaction, WorkspaceMember } from "../../types/finance.ts";
import { canViewRecord } from "../../services/accessControl.ts";

export type DashboardFilters = {
  member: string;
  account: string;
  view: string;
};

export function parseTransactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

export function selectDashboardTransactions(transactions: Transaction[], filters: DashboardFilters, member?: WorkspaceMember, period = "This month", selectedMonth?: string, today = new Date()) {
  const range = dashboardDateRange(period, selectedMonth, today);
  return transactions.filter((transaction) => {
    const owner = transaction.owner || transaction.member;
    if (member && !canViewRecord(member, transaction.visibility || "shared", owner)) return false;
    const memberMatches = filters.member === "Everyone" || transaction.member === filters.member;
    const accountMatches = filters.account === "All accounts" || transaction.account === filters.account;
    const viewMatches = filters.view === "Shared view" ? transaction.visibility !== "private" : transaction.visibility === "private";
    const date = parseDashboardDate(transaction.date, today);
    const dateMatches = Boolean(date && date >= range.start && date <= range.end);
    return memberMatches && accountMatches && viewMatches && dateMatches;
  });
}

export function shiftDashboardMonth(value: string, offset: number) {
  const parsed = new Date(`${value} 1`);
  if (Number.isNaN(parsed.getTime())) return value;
  parsed.setMonth(parsed.getMonth() + offset);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(parsed);
}

export function currentDashboardMonth(today = new Date()) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(today);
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

function dashboardDateRange(period: string, selectedMonth: string | undefined, today: Date) {
  const selected = new Date(`${selectedMonth || currentDashboardMonth(today)} 1`);
  const anchor = Number.isNaN(selected.getTime()) ? new Date(today.getFullYear(), today.getMonth(), 1) : selected;
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const monthEnd = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  if (period === "This year") return { start: dateKey(new Date(anchor.getFullYear(), 0, 1)), end: dateKey(new Date(anchor.getFullYear(), 11, 31)) };
  if (period === "Last 30 days") {
    const start = new Date(monthEnd);
    start.setDate(start.getDate() - 29);
    return { start: dateKey(start), end: dateKey(monthEnd) };
  }
  return { start: dateKey(monthStart), end: dateKey(monthEnd) };
}

function parseDashboardDate(value: string, today: Date) {
  if (/^today/i.test(value)) return dateKey(today);
  if (/^yesterday/i.test(value)) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return dateKey(yesterday);
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : dateKey(new Date(timestamp));
}

function dateKey(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}
