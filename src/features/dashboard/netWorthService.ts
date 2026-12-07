import type { Account, Asset, Loan, Transaction } from "../../types/finance.ts";
import { calculateAccountBalance } from "../accounts/accountService.ts";
import { assetMetrics } from "../investments/assetService.ts";
import { loanMetrics } from "../loans/loanService.ts";

export type NetWorthBreakdown = {
  cash: number;
  creditCardDebt: number;
  valuedAssets: number;
  unavailableAssets: number;
  loanDebt: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  assetsByType: Array<{ type: Asset["assetType"]; value: number }>;
};

export function summarizeNetWorth(accounts: Account[], transactions: Transaction[], assets: Asset[], loans: Loan[], canViewPrivate = true): NetWorthBreakdown {
  const visibleAccounts = accounts.filter((account) => !account.archived && (canViewPrivate || account.visibility !== "private"));
  const balances = visibleAccounts.map((account) => ({ account, balance: calculateAccountBalance(account, transactions, canViewPrivate) }));
  const cash = balances.filter(({ account }) => account.type !== "credit_card").reduce((total, item) => total + item.balance, 0);
  const creditCardDebt = balances.filter(({ account }) => account.type === "credit_card").reduce((total, item) => total + Math.max(0, item.balance), 0);
  const visibleAssets = assets.filter((asset) => canViewPrivate || asset.visibility !== "private");
  const assetRows = visibleAssets.map((asset) => ({ asset, metrics: assetMetrics(asset) }));
  const valuedAssets = assetRows.reduce((total, item) => total + (item.metrics.currentValue ?? 0), 0);
  const assetsByType = [...assetRows.reduce((groups, item) => {
    if (item.metrics.currentValue === null) return groups;
    groups.set(item.asset.assetType, (groups.get(item.asset.assetType) || 0) + item.metrics.currentValue);
    return groups;
  }, new Map<Asset["assetType"], number>())].map(([type, value]) => ({ type, value })).sort((left, right) => right.value - left.value);
  const loanDebt = loans.filter((loan) => canViewPrivate || loan.visibility !== "private").reduce((total, loan) => total + loanMetrics(loan).outstandingPrincipal, 0);
  const totalAssets = cash + valuedAssets;
  const totalLiabilities = creditCardDebt + loanDebt;

  return {
    cash,
    creditCardDebt,
    valuedAssets,
    unavailableAssets: assetRows.filter((item) => !item.metrics.valuationAvailable).length,
    loanDebt,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
    assetsByType,
  };
}
