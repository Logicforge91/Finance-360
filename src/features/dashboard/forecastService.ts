import type { Bill, Loan, Transaction } from "../../types/finance.ts";
import { getBillOccurrences, todayKey } from "../bills/billService.ts";
import { parseTransactionAmount } from "./dashboardSelectors.ts";

export type CashFlowForecast = {
  horizonDays: number;
  expectedIncome: number;
  expectedExpenses: number;
  scheduledBills: number;
  scheduledDebt: number;
  projectedBalance: number;
  confidence: "Low" | "Medium" | "High";
};

export function buildCashFlowForecast({ balance, transactions, bills, loans, today = todayKey() }: { balance: number; transactions: Transaction[]; bills: Bill[]; loans: Loan[]; today?: string }): CashFlowForecast {
  const horizonDays = 30;
  const recentStart = shiftDate(today, -90);
  const recent = transactions.filter((transaction) => transaction.date >= recentStart && transaction.date <= today);
  const income = recent.filter((transaction) => transaction.type === "income" || transaction.type === "refund").reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const expenses = recent.filter((transaction) => transaction.type === "expense").reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const monthlyFactor = horizonDays / 30;
  const expectedIncome = income / 3 * monthlyFactor;
  const expectedExpenses = expenses / 3 * monthlyFactor;
  const end = shiftDate(today, horizonDays);
  const scheduledBills = getBillOccurrences(bills, today, end, today).filter((occurrence) => occurrence.status !== "paid" && occurrence.status !== "skipped").reduce((total, occurrence) => total + occurrence.amount, 0);
  const scheduledDebt = loans.filter((loan) => loan.status === "active" && loan.dueDate >= today && loan.dueDate <= end).reduce((total, loan) => total + loan.emi, 0);

  return {
    horizonDays,
    expectedIncome,
    expectedExpenses,
    scheduledBills,
    scheduledDebt,
    projectedBalance: balance + expectedIncome - expectedExpenses - scheduledBills - scheduledDebt,
    confidence: recent.length >= 12 ? "High" : recent.length >= 4 ? "Medium" : "Low",
  };
}

function shiftDate(value: string, days: number) {
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}
